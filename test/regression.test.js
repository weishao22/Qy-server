'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { Readable } = require('node:stream');
const { once } = require('node:events');
const { Script } = require('node:vm');
const { WebSocket } = require('ws');
const auth = require('../site/auth');
const { readSseData } = require('../site/services/sse');
const { sanitizeHtml } = require('../site/sanitize');
const scripts = require('../site/scripts');

test('session cookies only accept the issued token format', () => {
  const token = auth.createSession();
  try {
    assert.equal(auth.sessionToken(`other=value; qy_admin=${token}`), token);
    assert.equal(auth.sessionToken('qy_admin=not-a-session'), '');
    assert.equal(auth.sessionToken(`other=${token}`), '');
  } finally {
    auth.destroySession(token);
  }
});

test('SSE carries UTF-8 and event boundaries across individual bytes', async () => {
  const json = '{"text":"\u6d4b\u8bd5"\n,"ok":true}';
  const event = `: heartbeat\r\ndata: ${json.replace('\n', '\r\ndata: ')}\r\n\r\ndata: [DONE]`;
  const source = Readable.from(Array.from(Buffer.from(event), (byte) => Buffer.from([byte])));
  const data = [];
  for await (const value of readSseData(source)) data.push(value);
  assert.deepEqual(data, [json, '[DONE]']);
});

test('HTML sanitizer preserves quoted punctuation and valid URL entities', () => {
  const html = '<a href="/?a=1&amp;b=2" title=\'A "quote" > B\'>A &amp; B</a>';
  assert.equal(sanitizeHtml(html), '<a href="/?a=1&amp;b=2" title="A &quot;quote&quot; &gt; B">A &amp; B</a>');
  assert.equal(sanitizeHtml('<p>One<br>Two</p>'), '<p>One<br>Two</p>');
});

test('editable template text stays literal in the served JavaScript and HTML', () => {
  const route = '/web/lib/AllComponents.js';
  const store = { entries: {} };
  const [entry] = scripts.listEntries(route, store);
  store.entries[entry.key] = { source: entry.source, value: '` ${price} \\ <3 & text' };
  const source = scripts.patchRoute('/lib/AllComponents.js', store);
  assert.doesNotThrow(() => new Script(source));
  assert.ok(source.includes('\\` \\${price} \\\\ &lt;3 &amp; text'));
});

test('isolated site regressions', { timeout: 30000 }, async (t) => {
  const project = path.resolve(__dirname, '..');
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'qy-site-test-'));
  try {
    await fs.copyFile(path.join(project, 'server.js'), path.join(directory, 'server.js'));
    await fs.cp(path.join(project, 'site'), path.join(directory, 'site'), { recursive: true });
    await fs.mkdir(path.join(directory, 'web', 'lib'), { recursive: true });
    await fs.copyFile(path.join(project, 'web', 'lib', 'marked.min.js'), path.join(directory, 'web', 'lib', 'marked.min.js'));
    const index = path.join(directory, 'index.html');
    await fs.writeFile(index, '<!doctype html><title>Original</title><main id="content"><div><section><h2>Nested</h2></section></div></main>');
    await fs.mkdir(path.join(directory, 'data'));
    await fs.writeFile(path.join(directory, 'data', 'settings.json'), JSON.stringify({ mc: { host: '127.0.0.1', port: 1, srv: false, type: 'java' } }));
    const statusMock = path.join(directory, 'node_modules', 'minecraft-server-util');
    await fs.mkdir(statusMock, { recursive: true });
    await fs.writeFile(path.join(statusMock, 'index.js'), `
      const fs = require('node:fs');
      exports.statusBedrock = async () => { throw new Error('Expected Java'); };
      exports.status = async (host, port, options) => {
        if (options.enableSRV !== false) throw new Error('Expected SRV to be disabled');
        if (fs.existsSync('offline')) throw new Error('Offline');
        return { players: { online: 3, max: 10 } };
      };
    `);

    // Remove one input before startup to verify that the other seed files still import.
    await fs.writeFile(path.join(directory, 'site', '.seed', 'commands.json'), '{');
    const initial = 'InitialTestPassword';
    const password = 'UpdatedTestPassword';
    const child = spawn(process.execPath, ['server.js'], {
      cwd: directory,
      env: { ...process.env, NODE_ENV: 'test', NODE_PATH: path.join(project, 'node_modules'), HOST: '127.0.0.1', PORT: '0', ADMIN_PASSWORD: initial, ADMIN_COOKIE_SECURE: '0', TRUST_PROXY: '' }
    });
    let output = '';
    child.stderr.on('data', (chunk) => { output += chunk; });
    const closed = once(child, 'close');
    let base;
    let cookie;
    try {
      base = await new Promise((resolve, reject) => {
        let stdout = '';
        child.stdout.on('data', (chunk) => {
          stdout += chunk;
          const match = /http:\/\/localhost:(\d+)\//.exec(stdout);
          if (match) resolve(`http://127.0.0.1:${match[1]}`);
        });
        closed.then(([code]) => reject(new Error(`Site stopped (${code}): ${output}`)), reject);
      });
      async function request(url, { method = 'GET', body, authenticated = true } = {}) {
        const headers = {};
        if (cookie && authenticated) headers.Cookie = cookie;
        if (body !== undefined) headers['Content-Type'] = 'application/json';
        return fetch(base + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      }
      async function login(value) {
        const res = await request('/api/admin/login', { method: 'POST', body: { password: value } });
        assert.equal(res.status, 200, await res.text());
        cookie = res.headers.get('set-cookie').split(';')[0];
      }
      await login(initial);
      assert.equal((await request('/api/admin/password', { method: 'POST', body: { current: initial, next: password } })).status, 200);
      await login(password);

      await t.test('seed errors are isolated and reported', async () => {
        assert.match(output, /Skipped commands.json/);
        const result = await (await request('/api/content/changelog_entry')).json();
        assert.ok(result.items.length > 0);
        const seeded = await (await request('/api/admin/content/seed', { method: 'POST' })).json();
        assert.deepEqual(seeded.skipped, ['commands.json']);
        assert.equal(seeded.inserted, 0);
      });

      await t.test('manual Java probe replaces cached online status with offline status', async () => {
        const before = await (await request('/api/status')).json();
        assert.equal(before.online, true);
        assert.equal(before.players.online, 3);
        await fs.writeFile(path.join(directory, 'offline'), '');
        const fresh = await (await request('/api/admin/status/refresh', { method: 'POST' })).json();
        assert.equal(fresh.online, false);
        const cached = await (await request('/api/status')).json();
        assert.deepEqual(cached, fresh);
      });

      await t.test('WS connections with the same session share their send cooldown', async () => {
        const connect = async () => {
          const ws = new WebSocket(base.replace(/^http/, 'ws') + '/api/danmaku/ws', { headers: { Cookie: cookie } });
          await once(ws, 'open');
          return ws;
        };
        const sockets = [];
        const waitFor = (ws, type) => new Promise((resolve) => {
          const listener = (raw) => {
            const value = JSON.parse(raw);
            if (value.type !== type) return;
            ws.off('message', listener);
            resolve(value);
          };
          ws.on('message', listener);
        });
        try {
          sockets.push(await connect(), await connect());
          const [first, second] = sockets;
          const sent = waitFor(second, 'danmaku');
          first.send(JSON.stringify({ type: 'danmaku', text: 'First' }));
          assert.equal((await sent).text, 'First');
          const rejected = waitFor(second, 'error');
          second.send(JSON.stringify({ type: 'danmaku', text: 'Second' }));
          assert.ok((await rejected).message);
        } finally {
          sockets.forEach((ws) => ws.terminate());
        }
      });

      await t.test('layout revisions reject stale saves and unpublishing keeps a draft', async () => {
        const created = await request('/api/admin/pages', { method: 'POST', body: { slug: 'draft', title: 'Draft' } });
        assert.equal(created.status, 201, await created.text());
        const page = '/pages/draft/';
        const draft = await (await request('/api/site/layout?path=' + page)).json();
        const body = { path: page, revision: draft.revision, blocks: [{ id: 'heading', type: 'heading', props: {} }] };
        const publish = await request('/api/site/layout', { method: 'PUT', body });
        assert.equal(publish.status, 200);
        const { revision } = await publish.json();
        assert.equal((await request(page, { authenticated: false })).status, 200);
        assert.equal((await request('/api/site/layout', { method: 'PUT', body })).status, 409);
        const unpublish = await request('/api/site/layout', { method: 'PATCH', body: { path: page, revision } });
        assert.equal(unpublish.status, 200);
        assert.equal((await request(page, { authenticated: false })).status, 404);
        const kept = await (await request('/api/site/layout?path=' + page)).json();
        assert.equal(kept.published, false);
        assert.equal(kept.blocks[0].id, 'heading');
        const original = await (await request('/api/site/layout?path=/')).json();
        assert.equal(original.originals[1].ancestors[0], original.originals[0].id);
      });

      await t.test('CMS rejects stale revisions and stale source text', async () => {
        const { entries } = await (await request('/api/admin/entries?page=/')).json();
        const entry = entries.find(({ source }) => source === 'Original');
        assert.ok(entry);
        const save = (change) => request('/api/admin/save', { method: 'POST', body: { changes: [change] } });
        const first = await save({ ...entry, value: 'Updated' });
        assert.equal(first.status, 200, await first.text());
        assert.equal((await save({ ...entry, value: 'Other' })).status, 409);
        const [current] = (await (await request('/api/admin/entries?page=/')).json()).entries.filter(({ key }) => key === entry.key);
        await fs.writeFile(index, (await fs.readFile(index, 'utf8')).replace('Original', 'New source'));
        const second = await save({ ...current, value: 'Other' });
        assert.equal(second.status, 409);
        assert.match((await second.json()).error, /源文字/);
      });

      await t.test('corrupt stores fail closed and remain untouched', async () => {
        const data = path.join(directory, 'data');
        const layout = path.join(data, 'pages-layout.json');
        await fs.writeFile(layout, '{');
        assert.equal((await request('/api/site/layout?path=/')).status, 500);
        assert.equal(await fs.readFile(layout, 'utf8'), '{');
        const content = path.join(data, 'content.json');
        await fs.writeFile(content, '{');
        assert.equal((await request('/api/admin/entries?page=/')).status, 500);
        assert.equal(await fs.readFile(content, 'utf8'), '{');
      });
    } finally {
      child.kill();
      await closed;
    }
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});
