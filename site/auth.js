'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;
const sessions = new Map();

function ensureDataDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 64).toString('hex');
}

function writeAdmin(data) {
  ensureDataDir();
  const tmp = `${ADMIN_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, ADMIN_FILE);
}

function initialize() {
  const existing = readAdmin();
  if (existing && hashPassword('admin123', existing.salt) !== existing.hash) return true;
  const initial = process.env.ADMIN_PASSWORD;
  if (typeof initial !== 'string' || initial.trim().length < 12) return false;
  const salt = crypto.randomBytes(16).toString('hex');
  writeAdmin({
    salt,
    hash: hashPassword(initial, salt),
    mustChange: true,
    updatedAt: new Date().toISOString()
  });
  return true;
}

function readAdmin() {
  if (!fs.existsSync(ADMIN_FILE)) return null;
  return JSON.parse(fs.readFileSync(ADMIN_FILE, 'utf8'));
}

function verifyPassword(password) {
  const data = readAdmin();
  if (!data) return false;
  const expected = Buffer.from(data.hash, 'hex');
  const actual = Buffer.from(hashPassword(password, data.salt), 'hex');
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function changePassword(current, next) {
  if (!verifyPassword(current)) {
    return { ok: false, error: '当前密码不正确' };
  }
  if (typeof next !== 'string' || next.trim().length < 12 || current === next) {
    return { ok: false, error: '新密码至少需要 12 个字符，且不能与当前密码相同' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  writeAdmin({
    salt,
    hash: hashPassword(next, salt),
    mustChange: false,
    updatedAt: new Date().toISOString()
  });
  sessions.clear();
  return { ok: true };
}

function mustChangePassword() {
  return Boolean(readAdmin()?.mustChange);
}

function createSession() {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { expiresAt: Date.now() + SESSION_TTL });
  return token;
}

function validateSession(token) {
  if (!token) return false;
  const session = sessions.get(token);
  if (!session) return false;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return false;
  }
  return true;
}

function destroySession(token) {
  if (token) sessions.delete(token);
}

function pruneSessions() {
  const now = Date.now();
  for (const [token, session] of sessions) {
    if (session.expiresAt <= now) sessions.delete(token);
  }
}

function sessionToken(header) {
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0 || part.slice(0, index).trim() !== 'qy_admin') continue;
    try {
      const token = decodeURIComponent(part.slice(index + 1).trim());
      if (/^[a-f0-9]{64}$/.test(token)) return token;
    } catch {
      // Ignore malformed cookie values.
    }
  }
  return '';
}

setInterval(pruneSessions, 60 * 60 * 1000).unref();

module.exports = {
  DATA_DIR,
  initialize,
  verifyPassword,
  changePassword,
  mustChangePassword,
  createSession,
  validateSession,
  sessionToken,
  destroySession,
  pruneSessions,
  SESSION_TTL
};
