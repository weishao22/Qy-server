'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cheerio = require('cheerio');
const blocksStore = require('./layout');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');
const PAGES_DIR = path.join(DATA_DIR, 'pages');

const SKIP_DIRS = new Set(['node_modules', '.git', '.kilo', 'data', 'site', 'server', '.vscode']);
const SKIP_TAGS = new Set(['script', 'style', 'noscript', 'template', 'code', 'pre']);
const SHELL_IDS = ['menu-box', 'footer', 'page-loader'];

const ATTR_TARGETS = [
  { selector: 'meta[name="description"]', attr: 'content', label: 'description' },
  { selector: 'meta[name="keywords"]', attr: 'content', label: 'keywords' },
  { selector: 'meta[property="og:title"]', attr: 'content', label: 'og:title' },
  { selector: 'meta[property="og:description"]', attr: 'content', label: 'og:description' },
  { selector: 'meta[property="og:site_name"]', attr: 'content', label: 'og:site_name' },
  { selector: 'meta[http-equiv="refresh"]', attr: 'content', label: '页面跳转地址' },
  { selector: '#banner img, .carousel-item img, .welcome-image img, #content img, .content-image img, .about-content img, .gallery img, figure img', attr: 'src', label: '图片地址' },
  { selector: '#banner img, .carousel-item img, .welcome-image img, #content img, .content-image img, .about-content img, .gallery img, figure img', attr: 'alt', label: '图片说明' },
  { selector: '#content a[href], .content-box a[href]', attr: 'href', label: '链接地址' },
  { selector: 'textarea', attr: 'rows', label: '文本域行数' },
  { selector: 'textarea', attr: 'placeholder', label: '文本域提示' },
  { selector: '#content iframe, .content-box iframe', attr: 'src', label: '嵌入地址' },
  { selector: '#content iframe, .content-box iframe', attr: 'height', label: '嵌入高度' }
];

let cache = { stamp: '', data: null };

function blankStore() {
  return { version: 2, updatedAt: null, entries: {} };
}

function loadStore() {
  let stat;
  try {
    stat = fs.statSync(CONTENT_FILE);
  } catch (error) {
    if (error.code === 'ENOENT') return blankStore();
    throw error;
  }
  const stamp = `${stat.ino}:${stat.size}:${stat.mtimeMs}:${stat.ctimeMs}`;
  if (cache.data && cache.stamp === stamp) return cache.data;
  try {
    const raw = JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8'));
    if (!raw?.entries || typeof raw.entries !== 'object' || Array.isArray(raw.entries)) throw new Error('Invalid entries');
    const data = { ...blankStore(), ...raw };
    cache = { stamp, data };
    return data;
  } catch (cause) {
    throw new Error(`Cannot read CMS store: ${CONTENT_FILE}`, { cause });
  }
}

function saveStore(store) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  store.updatedAt = new Date().toISOString();
  const tmp = `${CONTENT_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, CONTENT_FILE);
  const stat = fs.statSync(CONTENT_FILE);
  cache = { stamp: `${stat.ino}:${stat.size}:${stat.mtimeMs}:${stat.ctimeMs}`, data: store };
}

function walkHtml(dir = ROOT, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
      walkHtml(full, out);
    } else if (/\.html?$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function toSitePath(file) {
  const slug = path.relative(PAGES_DIR, file).split(path.sep).join('/').match(/^([a-z0-9-]+)\/index\.html$/);
  if (slug) return `/pages/${slug[1]}/`;
  let rel = path.relative(ROOT, file).split(path.sep).join('/');
  if (rel.startsWith('web/')) rel = rel.slice(4);
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

function managedPageFile(urlPath) {
  const match = /^\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(urlPath);
  return match && match[1].length <= 64 ? path.join(PAGES_DIR, match[1], 'index.html') : null;
}

function pageFiles() {
  return walkHtml().concat(fs.existsSync(PAGES_DIR) ? walkHtml(PAGES_DIR).filter((file) => managedPageFile(toSitePath(file)) === file) : []);
}

function createPage(file, title) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title><link rel="stylesheet" href="/lib/all.css"><script src="/lib/AllComponents.js"></script>
</head><body><script src="/lib/all.js"></script></body></html>`, { flag: 'wx' });
}

function hashKey(value) {
  return crypto.createHash('sha1').update(value).digest('hex').slice(0, 16);
}

function shellRoot(el) {
  let cur = el;
  while (cur && cur.type === 'tag') {
    if (cur.attribs && SHELL_IDS.includes(cur.attribs.id)) return cur;
    cur = cur.parent;
  }
  return null;
}

function segment(el) {
  const tag = el.tagName.toLowerCase();
  if (el.attribs && el.attribs.id) return `${tag}#${el.attribs.id}`;
  const parent = el.parent;
  let index = 0;
  if (parent && parent.children) {
    for (const sibling of parent.children) {
      if (sibling === el) break;
      if (sibling.type === 'tag' && sibling.tagName === el.tagName) index += 1;
    }
  }
  return `${tag}[${index}]`;
}

function relPath(el, stopAt) {
  const parts = [];
  let cur = el;
  while (cur && cur.type === 'tag') {
    parts.unshift(segment(cur));
    if (cur === stopAt) break;
    if (!stopAt && cur.tagName.toLowerCase() === 'html') break;
    cur = cur.parent;
  }
  return parts.join('>');
}

function itemKey(el, sitePath, extra = '') {
  const root = shellRoot(el);
  if (root) return hashKey(`shell:${relPath(el, root)}${extra}`);
  return hashKey(`page:${sitePath}:${relPath(el, null)}${extra}`);
}

function isSkipped(el) {
  let cur = el;
  while (cur && cur.type === 'tag') {
    if (SKIP_TAGS.has(cur.tagName.toLowerCase())) return true;
    if (cur.attribs && cur.attribs['data-no-edit'] !== undefined) return true;
    cur = cur.parent;
  }
  return false;
}

function trimmedRange(text) {
  const start = (/^\s*/.exec(text) || [''])[0].length;
  const end = text.length - (/\s*$/.exec(text) || [''])[0].length;
  return { start, end, value: text.slice(start, end) };
}

function textKeyFor(node, parent, sitePath) {
  const textSiblings = (parent.children || []).filter((child) => child.type === 'text');
  const order = textSiblings.indexOf(node);
  const extra = textSiblings.length > 1 ? `::text${order}` : '::text';
  return itemKey(parent, sitePath, extra);
}

function collectPage(file, store) {
  const html = fs.readFileSync(file, 'utf8');
  const sitePath = toSitePath(file);
  const $ = cheerio.load(html, { sourceCodeLocationInfo: true });
  const items = [];

  const walk = (node) => {
    if (node.type === 'text') {
      const parent = node.parent;
      if (!parent || parent.type !== 'tag' || isSkipped(parent)) return;
      const range = trimmedRange(node.data || '');
      if (!range.value || !node.sourceCodeLocation) return;
      items.push({
        type: 'text',
        key: textKeyFor(node, parent, sitePath),
        tag: parent.tagName.toLowerCase(),
        scope: shellRoot(parent) ? 'shell' : 'page',
        source: range.value
      });
      return;
    }
    if (node.children) for (const child of node.children) walk(child);
  };
  walk($.root()[0]);

  for (const target of ATTR_TARGETS) {
    $(target.selector).each((_, el) => {
      if (!el.attribs || typeof el.attribs[target.attr] !== 'string') return;
      const value = el.attribs[target.attr].trim();
      if (!value) return;
      items.push({
        type: 'attr',
        attr: target.attr,
        key: itemKey(el, sitePath, `@${target.attr}`),
        tag: target.label,
        scope: 'page',
        source: value
      });
    });
  }

  return { file, sitePath, html, items, store };
}

function effectiveValue(entry, source) {
  if (!entry) return { value: source, overridden: false };
  if (!entry.force && entry.source !== source) {
    return { value: source, overridden: false, stale: true, stored: entry.value };
  }
  return { value: entry.value, overridden: true };
}

function listPages() {
  const store = loadStore();
  return pageFiles()
    .map((file) => {
      const page = collectPage(file, store);
      return {
        sitePath: page.sitePath,
        ...(managedPageFile(page.sitePath) === file ? { published: blocksStore.getLayout(page.sitePath, { publishedOnly: true }) !== null } : {}),
        file: path.relative(ROOT, file).split(path.sep).join('/'),
        count: page.items.length,
        editable: page.items.filter((item) => !effectiveValue(store.entries[item.key], item.source).overridden).length
      };
    })
    .sort((a, b) => a.sitePath.localeCompare(b.sitePath));
}

function listEntries({ page, query } = {}) {
  const store = loadStore();
  const scanned = pageFiles().map((file) => collectPage(file, store));

  const usage = new Map();
  const pagesOf = new Map();
  for (const parsed of scanned) {
    for (const item of parsed.items) {
      usage.set(item.key, (usage.get(item.key) || 0) + 1);
      if (!pagesOf.has(item.key)) pagesOf.set(item.key, new Set());
      pagesOf.get(item.key).add(parsed.sitePath);
    }
  }

  const result = [];
  for (const parsed of scanned) {
    if (page && parsed.sitePath !== page) continue;
    parsed.items.forEach((item, index) => {
      const state = effectiveValue(store.entries[item.key], item.source);
      const entry = {
        id: `${parsed.sitePath}#${item.key}`,
        key: item.key,
        type: item.type,
        tag: item.tag,
        scope: item.scope,
        source: item.source,
        value: state.value,
        overridden: state.overridden,
        stale: Boolean(state.stale),
        stored: state.stored,
        shared: (usage.get(item.key) || 1) > 1,
        pages: Array.from(pagesOf.get(item.key) || []),
        index
      };
      if (query) {
        const needle = String(query).toLowerCase();
        const hay = `${entry.source} ${entry.value} ${entry.tag}`.toLowerCase();
        if (!hay.includes(needle)) return;
      }
      result.push(entry);
    });
  }
  return result;
}

function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function applyOverrides(html, sitePath, store, options = {}) {
  const editor = Boolean(options.editor);
  if (!editor && !Object.keys(store.entries).length) return html;
  const $ = cheerio.load(html, { sourceCodeLocationInfo: true });
  const splices = [];
  const injections = [];
  const tagged = new Set();

  const resolve = (key, source) => {
    const entry = store.entries[key];
    if (!entry) return null;
    if (!entry.force && entry.source !== source) return null;
    return entry.value;
  };

  const tagElement = (parent, item) => {
    if (tagged.has(parent)) return;
    tagged.add(parent);
    const loc = parent.sourceCodeLocation && parent.sourceCodeLocation.startTag;
    if (!loc) return;
    const slice = html.slice(loc.startOffset, loc.endOffset);
    const tagName = parent.tagName.toLowerCase();
    const index = slice.toLowerCase().indexOf(tagName);
    if (index < 0) return;
    const insertAt = loc.startOffset + index + tagName.length;
    injections.push({
      at: insertAt,
      text: ` data-qy-key="${item.key}" data-qy-source="${escapeAttr(item.source)}"`
    });
  };

  const walk = (node) => {
    if (node.type === 'text') {
      const parent = node.parent;
      if (!parent || parent.type !== 'tag' || isSkipped(parent)) return;
      const range = trimmedRange(node.data || '');
      if (!range.value || !node.sourceCodeLocation) return;
      const key = textKeyFor(node, parent, sitePath);
      const value = resolve(key, range.value);
      if (value !== null) {
        const loc = node.sourceCodeLocation;
        const rawRange = trimmedRange(html.slice(loc.startOffset, loc.endOffset));
        splices.push({
          start: loc.startOffset + rawRange.start,
          end: loc.startOffset + rawRange.end,
          text: escapeHtml(value)
        });
      }
      if (editor) tagElement(parent, { key, source: range.value });
      return;
    }
    if (node.children) for (const child of node.children) walk(child);
  };
  walk($.root()[0]);

  for (const target of ATTR_TARGETS) {
    $(target.selector).each((_, el) => {
      if (!el.attribs || typeof el.attribs[target.attr] !== 'string') return;
      const value = el.attribs[target.attr].trim();
      if (!value) return;
      const key = itemKey(el, sitePath, `@${target.attr}`);
      if (editor) {
        const loc = el.sourceCodeLocation && el.sourceCodeLocation.startTag;
        if (loc) {
          const slice = html.slice(loc.startOffset, loc.endOffset);
          const tagName = el.tagName.toLowerCase();
          const index = slice.toLowerCase().indexOf(tagName);
          if (index >= 0) {
            injections.push({
              at: loc.startOffset + index + tagName.length,
              text: ` data-qy-attr="${target.attr}" data-qy-key="${key}" data-qy-source="${escapeAttr(value)}"`
            });
          }
        }
      }
      const loc = el.sourceCodeLocation && el.sourceCodeLocation.attrs && el.sourceCodeLocation.attrs[target.attr];
      if (!loc) return;
      const next = resolve(key, value);
      if (next === null) return;
      const refresh = el.attribs['http-equiv']?.toLowerCase() === 'refresh';
      if (target.attr === 'src' || target.attr === 'href' || refresh) {
        const delay = refresh && /^\s*\d+\s*(?:;\s*url\s*=\s*([^"'\s]+)\s*)?$/i.exec(next);
        if (refresh && !delay) return;
        try {
          const { protocol } = new URL(refresh ? delay[1] || '' : next, 'https://localhost/');
          if (protocol !== 'https:' && protocol !== 'http:' &&
              !(target.attr === 'href' && (protocol === 'mailto:' || protocol === 'tel:'))) return;
        } catch { return; }
      }
      splices.push({
        start: loc.startOffset,
        end: loc.endOffset,
        text: `${target.attr}="${escapeAttr(next)}"`
      });
    });
  }

  if (!splices.length && !injections.length) return html;
  const all = [
    ...splices.map((splice) => ({ at: splice.start, removeEnd: splice.end, text: splice.text })),
    ...injections.map((injection) => ({ at: injection.at, removeEnd: injection.at, text: injection.text }))
  ];
  all.sort((a, b) => b.at - a.at);
  let output = html;
  let lastStart = Infinity;
  for (const change of all) {
    if (change.removeEnd > lastStart) continue;
    output = output.slice(0, change.at) + change.text + output.slice(change.removeEnd);
    lastStart = change.at;
  }
  return output;
}

function injectClientRuntime(html, blockEditor) {
  const tags = [
    blockEditor ? '<script>document.documentElement.classList.add("qy-editor-loading")</script>' : '',
    '<link rel="stylesheet" href="/lib/qy-blocks.css?v=20261122-drop-frame" data-qy-global="1">',
    '<script src="/lib/marked.min.js" data-qy-global="1"></script>',
    '<script src="/lib/comments-widget.js?v=20261121-dynamic-blocks" data-qy-global="1"></script>',
    '<script src="/lib/qy-widgets.js" data-qy-global="1"></script>',
    '<script src="/lib/qy-blocks.js?v=20261127-layout-revisions" data-qy-global="1"></script>',
    '<script src="/lib/qy-nav.js?v=20261122-loading" data-qy-global="1"></script>'
  ].join('\n');
  let output = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${tags}\n</head>`) : tags + html;
  const fallback = [
    '<script data-qy-global="1">',
    '(function(){',
    'function hideLoader(){var l=document.getElementById("page-loader");if(l&&l.style.display!=="none"){l.style.opacity="0";setTimeout(function(){if(l&&l.parentNode){l.parentNode.removeChild(l);}},260);}try{document.documentElement.classList.remove("qy-no-scroll");if(document.body)document.body.classList.remove("qy-no-scroll");}catch(e){}}',
    'if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",hideLoader,{once:true});}else{hideLoader();}',
    'window.addEventListener("load",hideLoader,{once:true});',
    'setTimeout(hideLoader,2500);',
    '})();',
    '</script>'
  ].join('');
  if (/<\/body>/i.test(output)) return output.replace(/<\/body>/i, `${fallback}\n</body>`);
  return output + fallback;
}

function injectSiteWidgets(html, sitePath) {
  if (sitePath !== '/') return html;
  let widgets = '';
  try {
    widgets = require('./widgets').siteHtml();
  } catch {
    widgets = '';
  }
  if (!widgets) return html;
  const marker = /(\s*)<div(?: data-qy-original(?:="[a-f\d]+"|-hidden))? class="comments-wrapper">/i;
  if (marker.test(html)) return html.replace(marker, (match, space) => `${space}${widgets}${match}`);
  return html.replace(/<\/body>/i, (end) => `${widgets}\n${end}`);
}

function stripTwikooCdn(html) {
  return html.replace(/<script\b[^>]*\bsrc=["'][^"']*twikoo[^"']*["'][^>]*>\s*<\/script>/gi, '');
}

function originalSections(doc, sitePath) {
  const protectedElements = 'nav, header, footer, #menu-box, #footer, #page-loader, #popupOverlay, [data-no-edit], [data-qy-global]';
  const candidates = [
    'body > section', 'body > main', 'body > article', 'body > div', '#content section', '#content article',
    '.content-box > h2', '.content-section > div', '.video-container', '.container > #tcomment'
  ].join(', ');
  return doc(candidates).toArray().filter((node) => {
    const element = doc(node);
    return !element.closest(protectedElements).length && !element.find(protectedElements).length &&
      Boolean(node.sourceCodeLocation?.startTag);
  }).slice(0, 200).map((node) => {
    const element = doc(node);
    const heading = element.is('h2') ? element : element.find('h1, h2, h3').first();
    const label = node.attribs.id === 'banner' ? '页面横幅' : element.is('.video-container') ? '视频播放器'
      : node.attribs.id === 'tcomment' ? '评论区' : heading.text().trim().replace(/\s+/g, ' ').slice(0, 60);
    return { id: itemKey(node, sitePath, '::original'), label: (element.is('h2') && label ? `标题：${label}` : label) ||
      node.attribs.id || node.attribs.class?.split(/\s+/)[0] || node.tagName, node };
  });
}

function listOriginalSections(file) {
  const sitePath = toSitePath(file);
  const html = applyOverrides(fs.readFileSync(file, 'utf8'), sitePath, loadStore());
  const doc = cheerio.load(html, { sourceCodeLocationInfo: true });
  const sections = originalSections(doc, sitePath);
  const ids = new Map(sections.map(({ node, id }) => [node, id]));
  return sections.map(({ node, id, label }) => {
    const ancestors = [];
    for (let parent = node.parent; parent; parent = parent.parent) {
      // Traverse all DOM ancestors, including containers that are not movable.
      if (ids.has(parent)) ancestors.push(ids.get(parent));
    }
    return { id, label, ancestors };
  });
}

function renderPage(file, { blockEditor = false, canEdit = false } = {}) {
  const sitePath = toSitePath(file);
  let html = applyOverrides(fs.readFileSync(file, 'utf8'), sitePath, loadStore());
  const blocks = blocksStore.getLayout(sitePath, { publishedOnly: !blockEditor });
  const moved = new Set((blocks || []).filter((block) => block.type === 'original').map((block) => block.props.sectionId));
  const hidden = new Set(blocksStore.getHiddenOriginals(sitePath));
  if (blockEditor || (blocks && hidden.size) || moved.size) {
    const doc = cheerio.load(html, { sourceCodeLocationInfo: true });
    for (const { node, id } of originalSections(doc, sitePath).reverse()) {
      if (!blockEditor && !moved.has(id) && !hidden.has(id)) continue;
      const offset = node.sourceCodeLocation.startTag.startOffset + node.tagName.length + 1;
      const attr = blockEditor || moved.has(id) ? ` data-qy-original="${id}"` : ' data-qy-original-hidden';
      html = html.slice(0, offset) + attr + html.slice(offset);
    }
  }
  html = injectSiteWidgets(stripTwikooCdn(html), sitePath);
  if (blockEditor || blocks?.length || canEdit) {
    const doc = cheerio.load(html, { sourceCodeLocationInfo: true });
    const originals = new Map();
    if (!blockEditor && moved.size) {
      doc('[data-qy-original]').each((_i, node) => {
        const element = doc(node);
        const id = element.attr('data-qy-original');
        if (!moved.has(id)) return;
        originals.set(id, doc.html(element.removeAttr('data-qy-original')));
        element.remove();
      });
    }
    const content = blocksStore.renderBlocks(blocks, { sitePath, originals, blockEditor });
    let canvas = blockEditor || content ? `<section id="qy-blocks-page" class="qy-blocks-page"${blockEditor ? ' data-qy-block-editor="1"' : ''}>${content}</section>` : '';
    if (canEdit && !blockEditor) canvas += '<a class="qy-edit-layout-link" href="?edit=1" data-no-spa>编辑布局</a>';
    const body = doc('body')[0];
    const footer = doc('body > #footer, body > footer').first()[0];
    const offset = footer?.sourceCodeLocation?.startOffset ?? body?.sourceCodeLocation?.endTag?.startOffset;
    const last = doc('body').children().last()[0];
    if (originals.size || (!footer && (offset === undefined || last?.sourceCodeLocation?.endOffset > offset))) {
      // Close malformed original markup before adding an independent body child.
      if (footer) doc(footer).before(canvas);
      else doc('body').append(canvas);
      html = doc.html();
    } else {
      html = html.slice(0, offset) + canvas + html.slice(offset);
    }
  }
  if (blockEditor) html = html.replace(/<body\b[^>]*>/i, (body) => body +
    '<div id="qy-editor-loading" role="status"><p>正在加载页面布局…</p><button type="button" hidden>重新加载</button></div>');
  return injectClientRuntime(html, blockEditor);
}

function entryRevision(store, key) {
  const entry = store.entries[key];
  return entry ? crypto.createHash('sha256').update(JSON.stringify(entry)).digest('hex') : null;
}

function saveEntries(changes) {
  const current = loadStore();
  const conflicts = changes.filter((change) => change.revision !== entryRevision(current, change.key));
  if (conflicts.length) return { conflicts: conflicts.map(({ key }) => key) };
  const store = { ...current, entries: { ...current.entries } };
  let updated = 0;
  let removed = 0;

  for (const change of changes || []) {
    if (!change || typeof change.key !== 'string') continue;
    if (change.value === null || change.value === undefined) {
      if (store.entries[change.key]) {
        delete store.entries[change.key];
        removed += 1;
      }
      continue;
    }
    const source = typeof change.source === 'string' ? change.source : '';
    const value = String(change.value);
    if (value === source && !change.force) {
      if (store.entries[change.key]) {
        delete store.entries[change.key];
        removed += 1;
      }
      continue;
    }
    store.entries[change.key] = {
      value,
      source,
      force: Boolean(change.force),
      pages: Array.isArray(change.pages) ? change.pages.slice(0, 40) : [],
      updatedAt: new Date().toISOString()
    };
    updated += 1;
  }

  saveStore(store);
  return { updated, removed, total: Object.keys(store.entries).length };
}

function stats() {
  const store = loadStore();
  return { overrides: Object.keys(store.entries).length, updatedAt: store.updatedAt };
}

module.exports = {
  ROOT,
  DATA_DIR,
  walkHtml,
  toSitePath,
  managedPageFile,
  createPage,
  listPages,
  listEntries,
  listOriginalSections,
  renderPage,
  saveEntries,
  entryRevision,
  stats,
  loadStore
};
