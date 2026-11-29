'use strict';

const crypto = require('crypto');
const { WebSocketServer, WebSocket } = require('ws');
const settings = require('../settings');
const auth = require('../auth');

const WS_PATHS = new Set(['/api/danmaku/ws', '/ws', '/danmaku/ws']);
const MAX_RECENT = 80;
const MAX_CONNECTIONS = 200;
const MAX_BUFFERED_BYTES = 256 * 1024;

const rooms = new Map();
const recent = [];

function getRoom(channel) {
  let room = rooms.get(channel);
  if (!room) {
    room = new Set();
    rooms.set(channel, room);
  }
  return room;
}

function send(ws, data) {
  if (ws.readyState !== WebSocket.OPEN) return;
  try {
    if (ws.bufferedAmount > MAX_BUFFERED_BYTES) return ws.terminate();
    ws.send(data, (error) => {
      if (error) ws.terminate();
    });
  } catch {
    ws.terminate();
  }
}

function broadcast(channel, payload) {
  const room = rooms.get(channel);
  if (!room) return;
  const data = JSON.stringify(payload);
  room.forEach((client) => send(client, data));
}

function normalizeChannel(value) {
  const channel = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64);
  return channel || 'default';
}

function normalizeText(value, maxLength) {
  let text = String(value == null ? '' : value)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  const chars = Array.from(text);
  if (chars.length > maxLength) text = chars.slice(0, maxLength).join('');
  return text;
}

function normalizeForMatch(value) {
  return String(value == null ? '' : value)
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '');
}

function findBannedWord(text, words) {
  if (!Array.isArray(words) || !words.length) return '';
  const normalized = normalizeForMatch(text);
  for (const word of words) {
    const needle = normalizeForMatch(word);
    if (needle && normalized.includes(needle)) return word;
  }
  return '';
}

function pushRecent(message) {
  recent.push(message);
  if (recent.length > MAX_RECENT) recent.splice(0, recent.length - MAX_RECENT);
}

function mount(httpServer, app) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  const rates = new Map();

  function reject(socket, status, message) {
    socket.on('error', () => socket.destroy());
    socket.end(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  }

  httpServer.on('upgrade', (request, socket, head) => {
    let pathname = '';
    try {
      pathname = new URL(request.url, 'http://localhost').pathname;
    } catch {
      reject(socket, 400, 'Bad Request');
      return;
    }
    if (!WS_PATHS.has(pathname)) {
      reject(socket, 404, 'Not Found');
      return;
    }
    const token = auth.sessionToken(request.headers.cookie);
    if (!auth.validateSession(token)) {
      reject(socket, 401, 'Unauthorized');
      return;
    }
    if (wss.clients.size >= MAX_CONNECTIONS) {
      reject(socket, 503, 'Service Unavailable');
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      ws.sessionToken = token;
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws, request) => {
    const reply = (payload) => send(ws, JSON.stringify(payload));
    const config = settings.danmaku();
    let channel = 'default';
    try {
      const url = new URL(request.url, 'http://localhost');
      channel = normalizeChannel(url.searchParams.get('channel'));
    } catch {
      channel = 'default';
    }

    const room = getRoom(channel);
    room.add(ws);
    ws.isAlive = true;
    ws.on('error', () => ws.terminate());

    reply({ type: 'welcome', channel, online: room.size, maxLength: config.maxTextLength });
    if (recent.length) {
      reply({ type: 'history', messages: recent.filter((item) => item.channel === channel).slice(-30) });
    }
    broadcast(channel, { type: 'online', count: room.size });

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (raw) => {
      if (!auth.validateSession(ws.sessionToken)) return ws.close(1008);
      let payload;
      try {
        payload = JSON.parse(raw.toString());
      } catch {
        reply({ type: 'error', message: '弹幕格式不正确' });
        return;
      }
      if (!payload || typeof payload !== 'object') return;

      if (payload.type === 'ping') {
        reply({ type: 'pong', at: Date.now() });
        return;
      }
      if (payload.type !== 'danmaku') return;

      const live = settings.danmaku();
      const text = normalizeText(payload.text, Math.max(1, Number(live.maxTextLength) || 80));
      if (!text) {
        reply({ type: 'error', message: '弹幕内容不能为空' });
        return;
      }

      const now = Date.now();
      let rate = rates.get(ws.sessionToken);
      if (!rate) {
        rate = { lastMessageAt: 0, windowStart: now, count: 0 };
        rates.set(ws.sessionToken, rate);
      }
      if (now - rate.lastMessageAt < (live.cooldownMs ?? 1200)) {
        reply({ type: 'error', message: '发送太快了，请稍后再试' });
        return;
      }
      if (now - rate.windowStart >= (Number(live.rateWindowMs) || 10000)) {
        rate.windowStart = now;
        rate.count = 0;
      }
      if (rate.count >= (Number(live.rateWindowLimit) || 8)) {
        reply({ type: 'error', message: '弹幕发送过于频繁，请稍后再试' });
        return;
      }
      rate.lastMessageAt = now;
      rate.count += 1;

      if (findBannedWord(text, live.bannedWords)) {
        reply({ type: 'error', message: '弹幕包含违禁词，请修改后重试' });
        return;
      }

      const message = {
        type: 'danmaku',
        id: crypto.randomUUID(),
        channel,
        text,
        at: now,
        from: 'viewer'
      };
      pushRecent(message);
      broadcast(channel, message);
    });

    ws.on('close', () => {
      const current = rooms.get(channel);
      if (!current) return;
      current.delete(ws);
      if (current.size === 0) {
        rooms.delete(channel);
        return;
      }
      broadcast(channel, { type: 'online', count: current.size });
    });
  });

  const heartbeat = setInterval(() => {
    const cutoff = Date.now() - 120000;
    for (const [token, rate] of rates) {
      if (rate.lastMessageAt <= cutoff || !auth.validateSession(token)) rates.delete(token);
    }
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false || !auth.validateSession(ws.sessionToken)) {
        ws.terminate();
        return;
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);
  if (typeof heartbeat.unref === 'function') heartbeat.unref();
  httpServer.once('close', () => clearInterval(heartbeat));

  app.get(['/health', '/api/danmaku/health'], (req, res) => {
    res.json({ ok: true, rooms: rooms.size, clients: wss.clients.size, uptime: Math.round(process.uptime()) });
  });

  return {
    state() {
      const online = {};
      rooms.forEach((room, channel) => {
        online[channel] = room.size;
      });
      return {
        rooms: rooms.size,
        clients: wss.clients.size,
        online,
        recent: recent.slice(-30).reverse()
      };
    },
    sendSystem(channelValue, textValue) {
      const config = settings.danmaku();
      const channel = normalizeChannel(channelValue);
      const text = normalizeText(textValue, Math.max(1, Number(config.maxTextLength) || 80));
      if (!text) return { ok: false, error: '内容不能为空' };
      const message = {
        type: 'danmaku',
        id: crypto.randomUUID(),
        channel,
        text,
        at: Date.now(),
        from: 'system'
      };
      pushRecent(message);
      broadcast(channel, message);
      return { ok: true, message };
    }
  };
}

module.exports = { mount };
