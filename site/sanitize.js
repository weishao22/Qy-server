'use strict';

const cheerio = require('cheerio');
const VOID_TAGS = new Set(['br', 'col', 'hr', 'img', 'wbr']);
const ALLOWED_TAGS = new Set([
  'a', 'abbr', 'b', 'blockquote', 'br', 'caption', 'cite', 'code', 'col', 'colgroup', 'dd', 'del', 'dfn', 'div', 'dl', 'dt', 'em',
  'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'ins', 'kbd', 'li', 'mark', 'ol', 'p', 'pre', 'q',
  'rp', 'rt', 'ruby', 's', 'samp', 'section', 'small', 'span', 'strike', 'strong', 'sub', 'summary', 'sup', 'table', 'tbody', 'td',
  'tfoot', 'th', 'thead', 'time', 'tr', 'tt', 'u', 'ul', 'var', 'wbr'
]);
const ALLOWED_ATTRS = {
  a: ['href', 'title', 'target', 'rel'],
  abbr: ['title'],
  b: [],
  blockquote: ['cite'],
  br: [],
  caption: [],
  cite: [],
  code: [],
  col: ['span'],
  colgroup: ['span'],
  dd: [],
  del: ['datetime'],
  dfn: [],
  div: ['align', 'class'],
  dl: [],
  dt: [],
  em: [],
  figcaption: [],
  figure: [],
  h1: ['align'], h2: ['align'], h3: ['align'], h4: ['align'], h5: ['align'], h6: ['align'],
  hr: [],
  i: [],
  img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
  ins: ['datetime'],
  kbd: [],
  li: [],
  mark: [],
  ol: ['start', 'reversed', 'type'],
  p: ['align'],
  pre: [],
  q: ['cite'],
  rp: [], rt: [], ruby: [],
  s: [], samp: [], section: [], small: [], span: ['class'],
  strike: [], strong: [], sub: [], summary: [], sup: [],
  table: ['align', 'border', 'cellpadding', 'cellspacing', 'width'],
  tbody: [], td: ['colspan', 'rowspan', 'headers', 'width', 'height', 'align', 'valign'],
  tfoot: [], th: ['colspan', 'rowspan', 'headers', 'width', 'height', 'align', 'valign', 'scope', 'abbr'],
  thead: [], time: ['datetime'], tr: ['align', 'valign'],
  tt: [], u: [], ul: [], var: [], wbr: []
};

const URL_ATTRS = new Set(['href', 'src', 'cite']);

function escAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function sanitizeHtml(html) {
  if (!html || typeof html !== 'string') return '';
  const $ = cheerio.load(html, {}, false);
  const result = [];
  const stack = $.root().contents().toArray().reverse();
  while (stack.length) {
    const node = stack.pop();
    if (typeof node === 'string') {
      result.push(node);
    } else if (node.type === 'text') {
      result.push(escAttr(node.data));
    } else if (node.type === 'tag' && node.namespace === 'http://www.w3.org/1999/xhtml') {
      const tag = node.name;
      if (ALLOWED_TAGS.has(tag)) {
        result.push(`<${tag}`);
        for (const attr of ALLOWED_ATTRS[tag]) {
          const value = node.attribs[attr];
          if (value === undefined) continue;
          if (URL_ATTRS.has(attr)) {
            try {
              const protocol = new URL(value, 'https://localhost/').protocol;
              if (!['http:', 'https:'].includes(protocol) && !(tag === 'a' && ['mailto:', 'tel:'].includes(protocol))) continue;
            } catch {
              continue;
            }
          }
          result.push(` ${attr}="${escAttr(value)}"`);
        }
        result.push('>');
        if (VOID_TAGS.has(tag)) continue;
        stack.push(`</${tag}>`);
      }
      for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
    }
  }
  return result.join('');
}

module.exports = { sanitizeHtml };
