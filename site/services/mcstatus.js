'use strict';

const fs = require('fs');
const path = require('path');
const { statusBedrock, status: statusJava } = require('minecraft-server-util');
const settings = require('../settings');

const HISTORY_FILE = path.join(settings.DATA_DIR, 'status-history.json');
const RETENTION_MS = 2 * 60 * 60 * 1000;
const MAX_RECORDS = 1000;
const CACHE_TTL = 5000;

let history = [];
let saveQueue = Promise.resolve();
let saveTimer = null;
let cache = null;
let pending = null;
let recording = null;

function loadHistory() {
  try {
    const raw = fs.readFileSync(HISTORY_FILE, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      history = parsed
        .filter((item) => item && typeof item.time === 'string' && Number.isFinite(Date.parse(item.time)))
        .map((item) => ({
          time: item.time,
          online: Number(item.online) || 0,
          max: Number(item.max) || 0,
          status: item.status ? 1 : 0
        }))
        .sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
      prune();
    }
  } catch {
    history = [];
  }
}

function prune() {
  const cutoff = Date.now() - RETENTION_MS;
  history = history.filter((item) => Date.parse(item.time) >= cutoff);
  if (history.length > MAX_RECORDS) history = history.slice(-MAX_RECORDS);
}

function saveHistory() {
  const snapshot = JSON.stringify(history, null, 2);
  saveQueue = saveQueue
    .then(() => fs.promises.mkdir(path.dirname(HISTORY_FILE), { recursive: true }))
    .then(() => fs.promises.writeFile(`${HISTORY_FILE}.tmp`, snapshot, 'utf8'))
    .then(() => fs.promises.rename(`${HISTORY_FILE}.tmp`, HISTORY_FILE))
    .catch((error) => {
      console.error('[status] 保存历史记录失败:', error.message);
    });
  return saveQueue;
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveHistory();
  }, 1500);
}

async function queryBedrock(host, port, srv) {
  return statusBedrock(host, port, { timeout: 8000, enableSRV: srv !== false });
}

async function queryJava(host, port, srv) {
  return statusJava(host, port, { timeout: 8000, enableSRV: srv !== false });
}

async function checkServer(host, port, srv, type) {
  const tasks = [];
  const proto = String(type || '').toLowerCase();
  if (proto === 'java') {
    tasks.push(() => queryJava(host, port, srv));
  } else if (proto === 'bedrock') {
    tasks.push(() => queryBedrock(host, port, srv));
  } else {
    // 未指定类型：按端口猜测，失败再换另一种协议
    const n = Number(port) || 0;
    const javaFirst = n === 25565 || n === 25564;
    const first = javaFirst ? () => queryJava(host, port, srv) : () => queryBedrock(host, port, srv);
    const second = javaFirst ? () => queryBedrock(host, port, srv) : () => queryJava(host, port, srv);
    tasks.push(first, second);
  }
  let lastError = null;
  for (const task of tasks) {
    try {
      return { success: true, data: await task() };
    } catch (error) {
      lastError = error;
    }
  }
  return { success: false, error: lastError ? lastError.message : 'unknown' };
}

async function probe(config) {
  const result = await checkServer(config.host, config.port, config.srv, config.type);
  if (!result.success) {
    return { online: false, error: result.error, updatedAt: new Date().toISOString() };
  }
  const data = result.data;
  return {
    online: true,
    players: {
      online: (data.players && data.players.online) || 0,
      max: (data.players && data.players.max) || 0
    },
    motd: (data.motd && data.motd.clean) || 'Unknown',
    version: data.version,
    host: config.host,
    port: config.port,
    updatedAt: new Date().toISOString()
  };
}

function fetchStatus({ fresh = false } = {}) {
  const config = settings.mc();
  const key = JSON.stringify([config.host, config.port, config.type, config.srv]);
  if (pending?.key === key) return pending.result;
  if (!fresh && cache?.key === key && Date.now() - cache.at < CACHE_TTL) return Promise.resolve(cache.data);
  const result = probe(config).then((data) => {
    if (pending?.result === result) cache = { key, at: Date.now(), data };
    return data;
  }).finally(() => {
    if (pending?.result === result) pending = null;
  });
  pending = { key, result };
  return result;
}

function record() {
  if (recording) return recording;
  recording = fetchStatus({ fresh: true }).then((data) => {
    history.push({ time: data.updatedAt, online: data.players?.online || 0, max: data.players?.max || 0, status: Number(data.online) });
    prune();
    scheduleSave();
    return data;
  }).finally(() => { recording = null; });
  return recording;
}

async function cluster() {
  const config = settings.mc();
  const servers = [
    config,
    ...(Array.isArray(config.extraServers) ? config.extraServers : [])
  ].slice(0, 12);
  const results = await Promise.all(
    servers.map(async (server, index) => {
      const data = index === 0 ? await fetchStatus() : await probe(server);
      const name = server.name || (index === 0 ? server.host : `${server.host}:${server.port}`);
      if (!data.online) {
        return {
          server: name,
          status: 'offline',
          error: data.error,
          last_updated: data.updatedAt
        };
      }
      return {
        server: name,
        status: 'online',
        online_players: data.players.online,
        max_players: data.players.max,
        motd: data.motd,
        version: data.version,
        last_updated: data.updatedAt
      };
    })
  );
  return { servers: results };
}

function mount(app) {
  loadHistory();

  app.get('/api/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json(await fetchStatus());
  });

  app.get('/api/history', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    prune();
    res.json(
      history
        .slice()
        .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
        .map((item) => ({ time: item.time, online: item.online, status: item.status }))
    );
  });

  app.get('/api/all', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    try {
      res.json(await cluster());
    } catch (error) {
      res.status(500).json({ error: error.message, servers: [] });
    }
  });

  let interval = null;
  const tick = () => {
    const minutes = Math.max(1, Number(settings.mc().recordCronMinutes) || 2);
    if (interval) clearInterval(interval);
    interval = setInterval(() => {
      record().catch((error) => console.error('[status] 记录失败:', error.message));
    }, minutes * 60 * 1000);
    if (typeof interval.unref === 'function') interval.unref();
  };
  tick();
  record().catch((error) => console.error('[status] 初始记录失败:', error.message));
  return {
    getHistory: () => history.slice(),
    record,
    refreshInterval: tick
  };
}

module.exports = { mount, fetchStatus, record };
