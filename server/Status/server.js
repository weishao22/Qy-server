// Node.js 后端示例：基岩版服务器状态记录与查询
// 依赖：express、node-cron、minecraft-server-util、cors
// 安装：npm install express node-cron minecraft-server-util cors

const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');
const cron = require('node-cron');
const cors = require('cors');
const { statusBedrock, status: statusJava } = require('minecraft-server-util');

// ================== 配置区域 ==================
const apiHost = process.env.HOST || '0.0.0.0';
const apiPort = Number(process.env.PORT) || 3000;
const statusPath = '/api/status';
const historyPath = '/api/history';
const historyFile = path.resolve(
  process.env.HISTORY_FILE || path.join(__dirname, 'status-history.json')
);
const historyRetentionMs = 2 * 60 * 60 * 1000;
const historyMaxRecords = Number(process.env.HISTORY_MAX_RECORDS) || 1000;
const defaultRecordCron = '*/2 * * * *';
const configuredCron = process.env.RECORD_CRON || defaultRecordCron;
const recordCron = cron.validate(configuredCron) ? configuredCron : defaultRecordCron;
if (recordCron !== configuredCron) console.warn(`Invalid RECORD_CRON; using ${defaultRecordCron}`);

// 服务器信息
const serverHost = process.env.MC_HOST || 'mc.qyserver.top';
const serverType = String(process.env.MC_TYPE || '').toLowerCase();
const queryStatus = serverType === 'java' ? statusJava : statusBedrock;
const serverPort = Number(process.env.MC_PORT) || (serverType === 'java' ? 25565 : 41657);
// =================================================

// 创建 Express 应用
const app = express();

// 启用 CORS（网页跨域访问 API 必须）
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));

// ========== 服务器状态检查函数 ==========
async function checkServerStatus() {
  try {
    const result = await queryStatus(serverHost, serverPort, {
      timeout: 10000,
      enableSRV: process.env.MC_SRV !== 'false'
    });
    return { success: true, data: result };
  } catch (err) {
    console.error('服务器状态检查失败:', err.message);
    return { success: false, error: err.message };
  }
}

// ========== 本地历史记录 ==========
let history = [];
let saveQueue = Promise.resolve();
let statusCache = null;
let checking = null;
const CACHE_TTL = 5000;

function getStatus({ fresh = false } = {}) {
  if (checking) return checking;
  if (!fresh && statusCache && Date.now() - statusCache.at < CACHE_TTL) return Promise.resolve(statusCache.result);
  checking = checkServerStatus().then((result) => {
    statusCache = { at: Date.now(), result };
    return result;
  }).finally(() => { checking = null; });
  return checking;
}

function createRecord(statusResult) {
  const time = new Date().toISOString();
  if (statusResult.success) {
    return {
      time: time,
      online: statusResult.data.players?.online || 0,
      max: statusResult.data.players?.max || 0,
      status: 1
    };
  }
  return {
    time: time,
    online: 0,
    max: 0,
    status: 0
  };
}

function pruneHistory() {
  const cutoff = Date.now() - historyRetentionMs;
  history = history.filter((item) => {
    const time = Date.parse(item.time);
    return Number.isFinite(time) && time >= cutoff;
  });
  if (history.length > historyMaxRecords) {
    history = history.slice(-historyMaxRecords);
  }
}

function loadHistory() {
  try {
    const raw = fs.readFileSync(historyFile, 'utf8').replace(/^\uFEFF/, '');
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
      pruneHistory();
      console.log('已加载历史记录:', history.length);
    }
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn('读取历史记录失败:', err.message);
    }
  }
}

function saveHistory() {
  const snapshot = JSON.stringify(history, null, 2);
  saveQueue = saveQueue
    .then(() => fs.promises.mkdir(path.dirname(historyFile), { recursive: true }))
    .then(() => fs.promises.writeFile(historyFile + '.tmp', snapshot, 'utf8'))
    .then(() => fs.promises.rename(historyFile + '.tmp', historyFile))
    .catch((err) => {
      console.error('保存历史记录失败:', err.message);
    });
  return saveQueue;
}

async function recordStatus() {
  const statusResult = await getStatus({ fresh: true });
  const record = createRecord(statusResult);
  history.push(record);
  pruneHistory();
  await saveHistory();

  if (statusResult.success) {
    console.log('记录成功:', record.time, `在线 ${record.online}/${record.max}`);
  } else {
    console.error('记录失败:', record.time, statusResult.error);
  }
}

function start() {
  loadHistory();

  let task;
  let recording;
  let stopping = false;

  // ========== API：获取最近 2 小时记录 ==========
  app.get(historyPath, (req, res) => {
    pruneHistory();
    const rows = history
      .slice()
      .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
      .map((item) => ({
        time: item.time,
        online: item.online,
        status: item.status
      }));
    res.json(rows);
  });

  // ========== API：实时获取服务器状态（带 5 秒缓存） ==========
  app.get(statusPath, async (req, res) => {
    const statusResult = await getStatus();
    if (statusResult.success) {
      res.json({
        online: true,
        players: {
          online: statusResult.data.players?.online || 0,
          max: statusResult.data.players?.max || 0
        },
        motd: statusResult.data.motd?.clean || 'Unknown',
        version: statusResult.data.version
      });
    } else {
      res.json({
        online: false,
        error: statusResult.error
      });
    }
  });

  // ========== 启动服务 ==========
  const server = http.createServer(app);
  async function shutdown(code = 0) {
    if (stopping) return;
    stopping = true;
    process.exitCode = code;
    const timeout = setTimeout(() => process.exit(1), 15000);
    timeout.unref();
    await task?.destroy();
    await Promise.all([new Promise((resolve) => server.close(resolve)), recording]);
    await saveQueue;
    clearTimeout(timeout);
  }
  const stop = () => shutdown().catch((error) => { console.error(error); process.exitCode = 1; });
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  server.on('error', (error) => {
    console.error(`[status] ${apiHost}:${apiPort}: ${error.message}`);
    shutdown(1).catch(console.error);
  });
  server.listen(apiPort, apiHost, () => {
    task = cron.schedule(recordCron, () => {
      if (stopping || recording) return;
      recording = recordStatus().catch((err) => console.error('记录任务失败:', err)).finally(() => { recording = null; });
      return recording;
    });
    console.log(`MC 状态服务已启动: http://${apiHost}:${apiPort}`);
    console.log('历史记录文件:', historyFile);
  });
}

start();
