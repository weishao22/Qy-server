(function () {
    'use strict';
    if (window.__qyBlocks) return;
    window.__qyBlocks = true;

    var EDIT_CSS = [
        '#qy-blocks-editorbar{position:fixed;top:0;left:0;right:0;height:52px;z-index:4000;display:flex;align-items:center;gap:10px;',
        'padding:0 16px;background:rgba(255,255,255,.97);border-bottom:1px solid #f1dbe6;box-shadow:0 6px 20px rgba(180,140,170,.16);',
        'font-family:"微软雅黑","Microsoft YaHei",sans-serif;font-size:13px;color:#6a5f6d;}',
        '#qy-blocks-editorbar .qy-eb-path{font-weight:700;color:#c25a7f;}',
        '#qy-blocks-editorbar .qy-eb-tip{color:#a99fae;font-size:12px;}',
        '#qy-blocks-editorbar .qy-eb-actions{margin-left:auto;display:flex;gap:8px;}',
        '#qy-blocks-editorbar button{border:none;border-radius:8px;padding:7px 14px;cursor:pointer;font-family:inherit;font-size:12.5px;}',
        '#qy-blocks-editorbar .qy-primary{background:linear-gradient(135deg,#f8a5c2,#f0789d);color:#fff;}',
        '#qy-blocks-editorbar .qy-ghost{background:#f7eef3;color:#a15a78;}',
        '#qy-blocks-editorbar .qy-danger{background:#fdecef;color:#d9536f;}',
        '#qy-blocks-editorbar .qy-preview-actions{display:flex;align-items:center;gap:8px;margin-left:auto;}',
        '#qy-blocks-editorbar .qy-preview-actions[hidden],#qy-blocks-editorbar .qy-eb-actions[hidden]{display:none;}',
        'body.qy-block-preview #qy-blocks-editorbar .qy-eb-tip{display:none;}',
        '#qy-blocks-editorbar [aria-pressed="true"]{background:#a34770;color:#fff;}',
        '.qy-preview-shade{position:fixed;inset:0;background:#f0e4ec;z-index:3990;}',
        'body.qy-block-preview{overflow:hidden;}',
        'body.qy-block-preview #qy-blocks-page[data-qy-preview]{position:fixed;inset:calc(var(--qy-editorbar-height,52px) + 12px) 12px 14px;margin:0 auto;',
        'z-index:3991;box-sizing:border-box;overflow:auto;border:0;background:#fff;padding:24px 20px 40px;align-content:start;}',
        'body.qy-block-preview #qy-blocks-page[data-qy-preview="mobile"]{width:min(390px,calc(100% - 24px));padding-inline:14px;grid-template-columns:minmax(0,1fr);gap:22px;}',
        '#qy-blocks-page[data-qy-preview="mobile"] > *{grid-column:1 / -1;}',
        '#qy-blocks-page[data-qy-preview="desktop"] > *{grid-column:span var(--qy-span,12);}',
        '@media(max-width:820px){#qy-blocks-page[data-qy-preview="desktop"]{grid-template-columns:repeat(12,minmax(40px,1fr));}}',
        '#qy-blocks-page[data-qy-preview] .qy-block-edit-wrap{outline:none;}',
        '#qy-blocks-page[data-qy-preview] .qy-block-tools,#qy-blocks-page[data-qy-preview] .qy-block-empty{display:none;}',
        '#qy-blocks-page[data-qy-preview] .qy-block-edit-wrap:has(> .qy-block-empty){display:none;}',
        '#qy-blocks-page[data-qy-preview] #qy-blocks-empty-canvas{background:none;border:0;}',
        '#qy-blocks-library{position:fixed;top:calc(var(--qy-editorbar-height,52px) + 12px);left:16px;width:260px;max-height:calc(100vh - var(--qy-editorbar-height,52px) - 32px);overflow:auto;z-index:3900;',
        'background:rgba(255,255,255,.98);border:1px solid #f1dbe6;border-radius:14px;box-shadow:0 16px 40px rgba(180,140,170,.22);',
        'padding:12px;font-family:"微软雅黑","Microsoft YaHei",sans-serif;font-size:12.5px;color:#5b5560;}',
        '#qy-blocks-library h4{margin:0 0 8px;font-size:14px;color:#c25a7f;}',
        '#qy-blocks-library .qy-lib-group{margin-bottom:10px;}',
        '#qy-blocks-library .qy-lib-group>span{display:block;font-size:11.5px;color:#b3a7bb;margin:6px 0 5px;}',
        '#qy-blocks-library .qy-lib-item{display:flex;align-items:center;gap:8px;padding:7px 9px;margin-bottom:5px;border-radius:9px;',
        'background:#faf4f8;border:1px solid #f2e2eb;cursor:grab;transition:.15s;}',
        '#qy-blocks-library .qy-lib-item:hover{background:#f8dbe8;border-color:#efb9d0;}',
        '#qy-blocks-library .qy-lib-item i{color:#e08aad;width:14px;text-align:center;}',
        '#qy-blocks-library .qy-lib-hint{font-size:11.5px;color:#b3a7bb;line-height:1.6;}',
        'html:has(body.qy-block-editing){scroll-padding-top:calc(var(--qy-editorbar-height,52px) + 12px);}',
        'body.qy-block-editing{padding-top:var(--qy-editorbar-height,52px);}',
        'body.qy-block-editing #menu-box{display:none!important;}',
        'body.qy-block-editing #qy-blocks-page{padding-top:24px;}',
        '@media(min-width:1000px){body.qy-block-editing:not(.qy-block-preview):has(#qy-blocks-library:not([hidden])) #qy-blocks-page{margin-left:max(292px,calc((100% - 1200px)/2));margin-right:16px;}}',
        '#qy-blocks-page[data-qy-block-editor]{border:1px dashed #e4bed3;border-radius:12px;background:#fff9fc;}',
        '.qy-block-edit-wrap{position:relative;display:flex;flex-direction:column;gap:6px;outline:1px solid #eddae5;border-radius:8px;}',
        '.qy-block-tools{order:-1;display:flex;align-items:center;flex-wrap:wrap;gap:4px;padding:5px;background:#faf0f6;border-radius:8px 8px 0 0;}',
        '.qy-block-tools .qy-block-grip{cursor:grab;font-size:12px;color:#884a68;flex:1 1 auto;padding:6px 8px;user-select:none;}',
        '.qy-block-tools .qy-block-grip::before{content:"\\2630";margin-inline-end:6px;}',
        '.qy-block-tools button,.qy-block-tools select{border:none;border-radius:7px;padding:4px 8px;font-size:11.5px;cursor:pointer;',
        'background:rgba(255,255,255,.94);color:#a15a78;box-shadow:0 3px 10px rgba(160,120,150,.22);font-family:inherit;}',
        '.qy-block-tools button:hover{background:#f8a5c2;color:#fff;}',
        '.qy-block-edit-wrap.qy-block-drag{outline:2px dashed #f8a5c2;outline-offset:4px;}',
        '.qy-block-edit-wrap.qy-block-drag{opacity:.45;}',
        '.qy-drag-active #qy-blocks-page iframe,.qy-drag-active #qy-blocks-page video{pointer-events:none;}',
        '.qy-drop-frame{position:fixed;z-index:3901;pointer-events:none;box-sizing:border-box;border:2px solid #b45c8b;',
        'border-radius:10px;background:rgba(244,153,199,.24);display:grid;place-items:center;color:#743454;font-size:13px;font-weight:700;}',
        '.qy-drop-frame[hidden]{display:none;}',
        '#qy-blocks-empty-canvas{border:2px dashed #efb9d0;border-radius:16px;padding:40px;text-align:center;color:#a15a78;',
        'background:#fdf7fa;margin:20px 0;}',
        '#qy-blocks-empty-canvas button{margin-top:12px;border:none;border-radius:9px;padding:9px 18px;cursor:pointer;',
        'background:linear-gradient(135deg,#f8a5c2,#f0789d);color:#fff;font-family:inherit;}',
        '#qy-block-modal{position:fixed;inset:0;z-index:5000;background:rgba(40,25,40,.42);display:flex;align-items:center;justify-content:center;padding:20px;}',
        '#qy-block-modal .qy-modal-card{background:#fff;border-radius:16px;width:100%;max-width:560px;max-height:86vh;overflow:auto;',
        'padding:22px;font-family:"微软雅黑","Microsoft YaHei",sans-serif;color:#5b5560;}',
        '#qy-block-modal h3{margin:0 0 6px;color:#c25a7f;font-size:16px;}',
        '#qy-block-modal .qy-modal-sub{font-size:12px;color:#a99fae;margin:0 0 16px;}',
        '#qy-block-modal label{display:block;margin-bottom:12px;}',
        '#qy-block-modal label>span{display:block;font-size:12.5px;color:#8a8190;margin-bottom:5px;}',
        '#qy-block-modal input,#qy-block-modal textarea,#qy-block-modal select{width:100%;padding:9px 11px;border:1px solid #f0dce7;',
        'border-radius:9px;font-family:inherit;font-size:13px;color:#4a4450;outline:none;background:#fdfbfd;}',
        '#qy-block-modal input:focus,#qy-block-modal textarea:focus{border-color:#f8a5c2;background:#fff;}',
        '#qy-block-modal textarea{resize:vertical;line-height:1.6;}',
        '#qy-block-modal .qy-upload-btn{margin-top:6px;border:none;border-radius:8px;padding:6px 12px;cursor:pointer;',
        'background:#fbe9f1;color:#c25a7f;font-family:inherit;font-size:12px;}',
        '#qy-block-modal .qy-modal-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:8px;}',
        '#qy-block-modal button{border:none;border-radius:9px;padding:9px 18px;cursor:pointer;font-family:inherit;font-size:13px;}',
        '#qy-block-modal .qy-primary{background:linear-gradient(135deg,#f8a5c2,#f0789d);color:#fff;}',
        '#qy-block-modal .qy-ghost{background:#f6eef3;color:#a15a78;}',
        '#qy-block-modal .qy-live-tip{font-size:11.5px;color:#b3a7bb;margin-top:6px;}',
        '#qy-blocks-library[hidden]{display:none}',
        '#qy-original-panel[hidden]{display:none}',
        '#qy-original-panel{position:fixed;top:calc(var(--qy-editorbar-height,52px) + 12px);right:16px;z-index:3950;width:min(360px,calc(100vw - 32px));',
        'max-height:min(75vh,calc(100vh - var(--qy-editorbar-height,52px) - 32px));overflow:auto;background:#fff;color:#4a4450;border:1px solid #f1dbe6;border-radius:14px;padding:16px;',
        'box-shadow:0 16px 40px rgba(180,140,170,.22);font:14px "Microsoft YaHei",sans-serif}',
        '#qy-original-panel h2{font-size:16px;margin:0 0 6px}#qy-original-panel p{font-size:12px;margin:0 0 8px}',
        '#qy-original-panel div{display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid #f1dbe6;padding:7px 0}',
        '#qy-original-panel button{flex-shrink:0;cursor:pointer;border:0;border-radius:6px;background:#f7eef3;color:#8d391d;padding:6px 9px}',
        '@media(max-width:900px){#qy-blocks-editorbar{height:auto;min-height:52px;flex-wrap:wrap;gap:5px;padding:6px 8px}',
        '#qy-blocks-editorbar .qy-eb-tip{display:none}#qy-blocks-editorbar .qy-eb-actions{flex-wrap:wrap;margin-left:0}',
        '#qy-blocks-library{left:8px;width:min(260px,calc(100vw - 16px));max-height:50vh}',
        '#qy-original-panel{right:8px;max-height:65vh}}'
    ].join('');

    function ensureEditorStyle() {
        if (document.getElementById('qy-blocks-editor-css')) return;
        var style = document.createElement('style');
        style.id = 'qy-blocks-editor-css';
        style.setAttribute('data-qy-global', '1');
        style.textContent = EDIT_CSS;
        document.head.appendChild(style);
    }

    function currentPath() {
        return location.pathname || '/';
    }

    function api(url, options) {
        return fetch(url, Object.assign({ credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } }, options || {}))
            .then(function (r) {
                return r.json().catch(function () { return {}; }).then(function (data) {
                    if (!r.ok) throw new Error(data.error || ('请求失败 ' + r.status));
                    return data;
                });
            });
    }

    function esc(value) {
        return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function toast(message, isError) {
        var node = document.getElementById('qy-blocks-toast');
        if (!node) {
            node = document.createElement('div');
            node.id = 'qy-blocks-toast';
            node.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:6000;' +
                'background:rgba(60,60,60,.94);color:#fff;padding:9px 18px;border-radius:999px;font-size:13px;' +
                'font-family:"微软雅黑",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.18);transition:.2s;';
            document.body.appendChild(node);
        }
        node.textContent = message;
        node.style.background = isError ? 'rgba(224,86,111,.96)' : 'rgba(60,60,60,.94)';
        node.style.opacity = '1';
        clearTimeout(toast.timer);
        toast.timer = setTimeout(function () { node.style.opacity = '0'; }, 2400);
    }

    function removeOldEditor() {
        ['qy-edit-bar', 'qy-hint', 'qy-edit-style'].forEach(function (id) {
            var node = document.getElementById(id);
            if (node && node.parentNode) node.parentNode.removeChild(node);
        });
        document.body.classList.remove('qy-edit-mode');
    }

    /* ---------------- 数据区块（更新日志 / 指令 / 导航 / 历程 / 图廊） ---------------- */

    var dataCache = {};

    function fetchJson(url) {
        if (!dataCache[url]) {
            dataCache[url] = fetch(url + '?t=' + Date.now(), { credentials: 'same-origin' })
                .then(function (r) { return r.json(); });
        }
        return dataCache[url];
    }

    function dataDone(node, html) {
        node.innerHTML = html;
        node.setAttribute('data-qy-data-done', '1');
    }

    function dataFail(node, message) {
        dataDone(node, '<div class="qy-data-empty">' + esc(message) + '</div>');
    }

    function renderChangelog(node, limit) {
        fetchJson('/api/content/changelog_entry').then(function (data) {
            var list = (data.items || []).map(function (item) {
                try { return JSON.parse(item.value || '{}'); } catch { return {}; }
            }).filter(function (item) { return item.date || item.title || item.content; });
            if (!list.length) return dataFail(node, '暂无更新日志');
            var rows = limit > 0 ? list.slice(0, limit) : list;
            dataDone(node, '<div class="qy-changelog">' + rows.map(function (item) {
                var content = Array.isArray(item.content) ? item.content.join('\n') : String(item.content || '');
                var html = content.replace(/\n/g, '<br>');
                return '<div class="qy-changelog-item">' +
                    '<div class="qy-changelog-date">' + esc(item.date || '') + '</div>' +
                    '<div class="qy-changelog-title">' + esc(item.title || '') + '</div>' +
                    '<div class="qy-changelog-content">' + html + '</div></div>';
            }).join('') + '</div>');
        }).catch(function () { dataFail(node, '无法加载更新日志'); });
    }

    function renderCommands(node) {
        fetchJson('/api/content/command').then(function (data) {
            var categories = commandGroups(data.items);
            if (!categories.length) return dataFail(node, '暂无指令数据');
            dataDone(node, categories.map(function (cat) {
                return '<div class="qy-cmd-group"><h4>' + esc(cat.name || '') + '</h4><ul>' +
                    (cat.commands || []).map(function (cmd) {
                        return '<li><code>' + esc(cmd.name || '') + '</code>' +
                            '<span>' + esc(cmd.description || '') + '</span>' +
                            (cmd.usage ? '<em>' + esc(cmd.usage) + '</em>' : '') + '</li>';
                    }).join('') + '</ul></div>';
            }).join(''));
        }).catch(function () { dataFail(node, '无法加载指令数据'); });
    }

    function commandGroups(items) {
        var groups = new Map();
        function add(category, command) {
            if (typeof command?.name !== 'string' || !command.name.trim()) return;
            var label = typeof category === 'string' && category.trim() ? category.trim() : '全部指令';
            if (!groups.has(label)) groups.set(label, new Map());
            groups.get(label).set(command.name, command);
        }
        var records = (Array.isArray(items) ? items : []).flatMap(function (row) {
            try { return [JSON.parse(row.value)]; } catch { return []; }
        });
        var flat = new Set(records.filter(function (record) { return typeof record?.name === 'string'; }).map(function (record) { return record.name; }));
        records.forEach(function (record) {
            if (Array.isArray(record?.categories)) {
                record.categories.forEach(function (category) {
                    var commands = category?.commands || category?.items;
                    if (Array.isArray(commands)) commands.forEach(function (command) {
                        if (!flat.has(command?.name)) add(category.name, command);
                    });
                });
            } else {
                add(record?.category, record);
            }
        });
        return Array.from(groups, function (entry) { return { name: entry[0], commands: Array.from(entry[1].values()) }; });
    }

    function renderNavData(node) {
        fetchJson('/api/content/nav_item').then(function (data) {
            var raw = {};
            if (data.items && data.items.length) {
                try { raw = JSON.parse(data.items[0].value || '{}'); } catch { raw = {}; }
            }
            var categories = (raw && raw.categories) || [];
            if (!categories.length) return dataFail(node, '暂无导航数据');
            dataDone(node, categories.map(function (cat) {
                return '<div class="qy-navdata-group"><h4>' + esc(cat.name || '') + '</h4>' +
                    (cat.subtitle ? '<p>' + esc(cat.subtitle) + '</p>' : '') +
                    '<div class="qy-navdata-grid">' + (cat.items || []).map(function (item) {
                        return '<a class="qy-navdata-item" href="' + esc(item.url || '#') + '">' +
                            '<i class="' + esc(item.icon || 'fas fa-link') + '"></i>' +
                            '<strong>' + esc(item.title || '') + '</strong>' +
                            '<span>' + esc(item.description || '') + '</span></a>';
                    }).join('') + '</div></div>';
            }).join(''));
        }).catch(function () { dataFail(node, '无法加载导航数据'); });
    }

    function renderTimelineData(node) {
        fetchJson('/api/content/timeline_entry').then(function (data) {
            var items = (data.items || []).map(function (item) {
                try { return JSON.parse(item.value || '{}'); } catch { return {}; }
            }).filter(function (item) { return item.date || item.description || item.title; });
            if (!items.length) return dataFail(node, '暂无历程数据');
            dataDone(node, '<div class="qy-timeline">' + items.map(function (item) {
                return '<div class="qy-timeline-item"><div class="qy-timeline-date">' + esc(item.date || '') + '</div>' +
                    '<div class="qy-timeline-body">' + (item.title ? '<h3>' + esc(item.title) + '</h3>' : '') +
                    '<p>' + esc(item.description || item.text || '') + '</p></div></div>';
            }).join('') + '</div>');
        }).catch(function () { dataFail(node, '无法加载历程数据'); });
    }

    function renderGalleryData(node, limit) {
        fetchJson('/api/content/gallery_image').then(function (data) {
            var list = (data.items || []).map(function (item) {
                try { return JSON.parse(item.value || '{}'); } catch { return {}; }
            }).filter(function (img) { return img.imageUrl || img.thumbnailUrl; });
            if (!list.length) return dataFail(node, '暂无图片');
            var rows = limit > 0 ? list.slice(0, limit) : list;
            dataDone(node, '<div class="qy-gallery">' + rows.map(function (img) {
                var src = img.thumbnailUrl || img.imageUrl || '';
                if (!src) return '';
                return '<figure><a href="' + esc(img.imageUrl || src) + '" target="_blank" rel="noopener">' +
                    '<img src="' + esc(src) + '" alt="' + esc(img.title || '') + '" loading="lazy"></a>' +
                    (img.title ? '<figcaption>' + esc(img.title) + '</figcaption>' : '') + '</figure>';
            }).join('') + '</div>');
        }).catch(function () { dataFail(node, '无法加载图片'); });
    }

    /* ---------------- 在线人数图表 ---------------- */

    var chartLibrary;

    function chartMessage(node, message) {
        var notice = document.createElement('div');
        notice.className = 'qy-data-empty';
        notice.textContent = message;
        node.replaceWith(notice);
    }

    function renderChart(node) {
        if (node.getAttribute('data-qy-chart-done') === '1') return;
        var hours = Number(node.getAttribute('data-hours')) || 2;
        node.setAttribute('data-qy-chart-done', '1');
        if (!chartLibrary) {
            chartLibrary = window.Chart ? Promise.resolve() : new Promise(function (resolve, reject) {
                var script = document.createElement('script');
                script.src = '/lib/chart.min.js';
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }
        chartLibrary.then(function () {
            return fetch('/api/history', { cache: 'no-store' }).then(function (response) {
                if (!response.ok) throw new Error('History request failed');
                return response.json();
            });
        }).then(function (rows) {
            if (!node.isConnected) return;
            var cutoff = Date.now() - hours * 60 * 60 * 1000;
            var list = rows.filter(function (row) { return Date.parse(row.time) >= cutoff; }).reverse();
            if (!list.length) return chartMessage(node, '暂无历史记录');
            var ctx = node.getContext('2d');
            var dpr = window.devicePixelRatio || 1;
            var rect = node.getBoundingClientRect();
            node.width = Math.max(200, rect.width * dpr);
            node.height = Math.max(80, rect.height * dpr);
            ctx.scale(dpr, dpr);
            ctx.clearRect(0, 0, node.width / dpr, node.height / dpr);
            var labels = list.map(function (r) { return r.time ? r.time.slice(11, 16) : ''; });
            var values = list.map(function (r) { return Number(r.online) || 0; });
            var max = Math.max(1, Math.max.apply(null, values));
            new window.Chart(ctx, {
                type: 'line',
                data: { labels: labels, datasets: [{ label: '在线人数', data: values, borderColor: '#f0789d', backgroundColor: 'rgba(248,165,194,0.15)', fill: true, tension: 0.3, pointRadius: list.length === 1 ? 3 : 0, borderWidth: 2 }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, title: { display: false } }, scales: { x: { display: false }, y: { beginAtZero: true, max: max, ticks: { stepSize: Math.max(1, Math.round(max / 5)) }, grid: { display: false } } } }
            });
        }).catch(function () { chartMessage(node, '无法加载在线人数'); });
    }

    function enhanceDataBlocks() {
        Array.prototype.forEach.call(document.querySelectorAll('[data-qy-data]'), function (node) {
            if (node.getAttribute('data-qy-data-done') === '1') return;
            var type = node.getAttribute('data-qy-data');
            var limit = Number(node.getAttribute('data-limit')) || 0;
            if (type === 'changelog') renderChangelog(node, limit);
            else if (type === 'commands') renderCommands(node);
            else if (type === 'nav') renderNavData(node);
            else if (type === 'timeline') renderTimelineData(node);
            else if (type === 'gallery') renderGalleryData(node, limit);
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-qy-chart]'), function (node) {
            renderChart(node);
        });
    }

    /* ---------------- 非编辑时的增强 ---------------- */

    function enhanceContent() {
        Array.prototype.forEach.call(document.querySelectorAll('[data-qy-md]'), function (node) {
            if (node.getAttribute('data-qy-md-done') === '1') return;
            node.setAttribute('data-qy-md-done', '1');
            if (window.marked && typeof window.marked.parse === 'function') {
                var text = node.textContent || '';
                try { node.innerHTML = window.marked.parse(text); } catch (e) {}
            }
        });
        enhanceDataBlocks();
        if (window.QYComments) {
            var selector = currentPath() === '/' ? '[data-qy-comments], #tcomment' : '[data-qy-comments]';
            document.querySelectorAll(selector).forEach(function (node) {
                if (node.hasAttribute('data-qy-comments-init')) return;
                window.QYComments.init({ el: node, path: node.getAttribute('data-qy-path') || currentPath() });
            });
        }
    }

    /* ---------------- 编辑器 ---------------- */

    var editor = null;

    function fieldValue(block, field) {
        var props = block.props || {};
        var value = props[field.key];
        if (field.type === 'buttons') {
            return (Array.isArray(value) ? value : []).map(function (b) { return (b.label || '') + '|' + (b.url || ''); }).join('\n');
        }
        if (field.type === 'links') {
            return (Array.isArray(value) ? value : []).map(function (b) { return (b.label || '') + '|' + (b.url || '') + '|' + (b.icon || ''); }).join('\n');
        }
        if (field.type === 'images') {
            return (Array.isArray(value) ? value : []).map(function (b) { return (b.src || '') + '|' + (b.alt || ''); }).join('\n');
        }
        if (field.type === 'lines') {
            var cols = field.columns || 1;
            return (Array.isArray(value) ? value : []).map(function (item) {
                if (typeof item === 'string') return item;
                if (cols === 1) return item.text || item.title || '';
                if (cols === 2) return (item.label || '') + '|' + (item.value || '');
                if (cols === 3) return (item.date || '') + '|' + (item.title || '') + '|' + (item.text || item.desc || '');
                return (item.icon || '') + '|' + (item.title || '') + '|' + (item.text || item.desc || '') + '|' + (item.link || item.url || '');
            }).join('\n');
        }
        return value == null ? '' : String(value);
    }

    function parseLines(text, cols) {
        var rows = String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
        return rows.map(function (line) {
            var parts = line.split('|').map(function (x) { return x.trim(); });
            if (cols === 1) return { text: parts[0] || '' };
            if (cols === 2) return { label: parts[0] || '', value: parts[1] || '' };
            if (cols === 3) return { date: parts[0] || '', title: parts[1] || '', text: parts[2] || '' };
            return { icon: parts[0] || '', title: parts[1] || '', text: parts[2] || '', link: parts[3] || '' };
        });
    }

    function parseFieldValue(field, text) {
        if (field.type === 'buttons') {
            return String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (line) {
                var parts = line.split('|');
                return { label: (parts[0] || '').trim(), url: (parts[1] || '').trim() };
            });
        }
        if (field.type === 'links') {
            return String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (line) {
                var parts = line.split('|');
                return { label: (parts[0] || '').trim(), url: (parts[1] || '').trim(), icon: (parts[2] || '').trim() };
            }).filter(function (l) { return l.url; });
        }
        if (field.type === 'images') {
            return String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (line) {
                var parts = line.split('|');
                return { src: (parts[0] || '').trim(), alt: (parts[1] || '').trim() };
            }).filter(function (i) { return i.src; });
        }
        if (field.type === 'lines') return parseLines(text, field.columns || 1);
        if (field.type === 'number') return Number(text) || 0;
        return text;
    }

    function blockLabel(type) {
        var meta = editor.types.find(function (t) { return t.type === type; });
        return meta ? meta.label : type;
    }

    function canvas() {
        return document.getElementById('qy-blocks-page') || document.getElementById('qy-blocks-canvas');
    }

    function previewHtml(block) {
        return api('/api/admin/block-preview', {
            method: 'POST',
            body: JSON.stringify({ path: editor.path, block: block })
        }).then(function (data) { return data.html || ''; });
    }

    function placeholderHtml(block) {
        return '<section class="qy-block qy-block-empty" data-block-id="' + esc(block.id) +
            '" data-block-type="' + esc(block.type) + '">正在预览：' + esc(blockLabel(block.type)) + '</section>';
    }

    function fillWrap(wrap, html) {
        var tools = wrap.querySelector('.qy-block-tools');
        if (tools) tools.parentNode.removeChild(tools);
        wrap.innerHTML = html || '';
        if (tools) wrap.appendChild(tools);
        enhanceContent();
    }

    function refreshBlockNode(block) {
        var wrap = document.querySelector('.qy-block-edit-wrap[data-block-id="' + block.id + '"]');
        if (!wrap) return Promise.resolve();
        return previewHtml(block).then(function (html) {
            fillWrap(wrap, html || placeholderHtml(block));
        }).catch(function (error) {
            toast(error.message, true);
        });
    }

    function makeWrap(block, content) {
        var wrap = document.createElement('div');
        wrap.className = 'qy-block-edit-wrap';
        wrap.dataset.blockId = block.id;
        wrap.dataset.qySpan = block.span || 12;
        if (content instanceof Element) wrap.appendChild(content);
        else wrap.innerHTML = content || placeholderHtml(block);
        addTools(wrap, block);
        bindDrag(wrap);
        return wrap;
    }

    function openModal(block) {
        var type = editor.types.find(function (t) { return t.type === block.type; });
        if (!type) return;
        var overlay = document.createElement('div');
        overlay.id = 'qy-block-modal';
        var card = document.createElement('div');
        card.className = 'qy-modal-card';
        var h = document.createElement('h3');
        h.textContent = '编辑：' + type.label;
        var sub = document.createElement('p');
        sub.className = 'qy-modal-sub';
        sub.textContent = '此区块只保存在当前页面：' + editor.path;
        card.appendChild(h);
        card.appendChild(sub);

        var inputs = {};
        var previewTimer = null;

        function collect() {
            var props = JSON.parse(JSON.stringify(block.props || {}));
            Object.keys(inputs).forEach(function (key) {
                props[key] = parseFieldValue(inputs[key].field, inputs[key].input.value);
            });
            return props;
        }

        function schedulePreview() {
            clearTimeout(previewTimer);
            previewTimer = setTimeout(function () {
                var temp = { id: block.id, type: block.type, props: collect() };
                var wrap = document.querySelector('.qy-block-edit-wrap[data-block-id="' + block.id + '"]');
                if (!wrap) return;
                previewHtml(temp).then(function (html) {
                    fillWrap(wrap, html || placeholderHtml(block));
                }).catch(function () {});
            }, 320);
        }

        (type.fields || []).forEach(function (field) {
            var label = document.createElement('label');
            var span = document.createElement('span');
            span.textContent = field.label;
            label.appendChild(span);
            var input;
            if (field.type === 'textarea' || field.type === 'buttons' || field.type === 'links' || field.type === 'images' || field.type === 'lines') {
                input = document.createElement('textarea');
                input.rows = field.rows || (field.type === 'lines' ? 5 : 3);
                input.value = fieldValue(block, field);
            } else if (field.type === 'select') {
                input = document.createElement('select');
                (field.options || []).forEach(function (opt) {
                    var o = document.createElement('option');
                    o.value = String(opt.value);
                    o.textContent = opt.label;
                    input.appendChild(o);
                });
                input.value = String(block.props[field.key] != null ? block.props[field.key] : (field.options && field.options[0] ? field.options[0].value : ''));
            } else {
                input = document.createElement('input');
                input.type = field.type === 'number' ? 'number' : (field.type === 'url' ? 'url' : 'text');
                input.value = fieldValue(block, field);
            }
            input.addEventListener('input', schedulePreview);
            input.addEventListener('change', schedulePreview);
            label.appendChild(input);
            inputs[field.key] = { field: field, input: input };

            if (field.type === 'url' || field.type === 'images') {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'qy-upload-btn';
                btn.textContent = '上传图片';
                var file = document.createElement('input');
                file.type = 'file';
                file.accept = 'image/*';
                file.style.display = 'none';
                btn.addEventListener('click', function () { file.click(); });
                file.addEventListener('change', function () {
                    var selected = file.files && file.files[0];
                    if (!selected) return;
                    var reader = new FileReader();
                    reader.onload = function () {
                        btn.textContent = '上传中…';
                        api('/api/admin/upload', {
                            method: 'POST',
                            body: JSON.stringify({ name: selected.name, data: reader.result })
                        }).then(function (data) {
                            if (field.type === 'url') {
                                input.value = data.url;
                            } else {
                                var current = input.value.replace(/\s*$/, '');
                                input.value = (current ? current + '\n' : '') + data.url + '|';
                            }
                            btn.textContent = '上传图片';
                            schedulePreview();
                            toast('图片已上传');
                        }).catch(function (error) {
                            btn.textContent = '上传图片';
                            toast(error.message, true);
                        });
                    };
                    reader.readAsDataURL(selected);
                });
                label.appendChild(btn);
                label.appendChild(file);
            }

            card.appendChild(label);
        });

        var liveTip = document.createElement('p');
        liveTip.className = 'qy-live-tip';
        liveTip.textContent = '修改时会实时更新页面预览（点“确定”后可继续编辑，最后点顶部“保存”写入）';
        card.appendChild(liveTip);

        var actions = document.createElement('div');
        actions.className = 'qy-modal-actions';
        var cancel = document.createElement('button');
        cancel.type = 'button';
        cancel.className = 'qy-ghost';
        cancel.textContent = '取消';
        cancel.addEventListener('click', function () {
            clearTimeout(previewTimer);
            overlay.remove();
            refreshBlockNode(block);
        });
        var save = document.createElement('button');
        save.type = 'button';
        save.className = 'qy-primary';
        save.textContent = '确定';
        save.addEventListener('click', function () {
            clearTimeout(previewTimer);
            Object.keys(inputs).forEach(function (key) {
                var item = inputs[key];
                block.props[key] = parseFieldValue(item.field, item.input.value);
            });
            overlay.remove();
            markDirty();
            refreshBlockNode(block);
            toast('已应用到页面，记得点顶部“保存”');
        });
        actions.appendChild(cancel);
        actions.appendChild(save);
        card.appendChild(actions);
        overlay.appendChild(card);
        overlay.addEventListener('click', function (e) { if (e.target === overlay) { overlay.remove(); refreshBlockNode(block); } });
        document.body.appendChild(overlay);
    }

    function createPlaceholder(block) {
        return makeWrap(block, placeholderHtml(block));
    }

    function markDirty() {
        editor.dirty = true;
        var saveBtn = document.querySelector('#qy-blocks-editorbar [data-act="save"]');
        if (saveBtn) saveBtn.textContent = '发布区块 *';
    }

    function makeBlock(type) {
        var meta = editor.types.find(function (t) { return t.type === type; });
        return {
            id: 'b-' + Math.random().toString(16).slice(2, 10),
            type: type,
            span: 12,
            props: JSON.parse(JSON.stringify((meta && meta.defaults) || {}))
        };
    }

    function wrapExistingBlocks() {
        var root = canvas();
        if (!root) return;
        Array.prototype.slice.call(root.children).forEach(function (blockNode) {
            if (!blockNode.dataset || !blockNode.dataset.blockId) return;
            var block = editor.blocks.find(function (item) { return item.id === blockNode.dataset.blockId; });
            if (!block) return;
            var next = blockNode.nextSibling;
            root.insertBefore(makeWrap(block, blockNode), next);
        });
    }

    function addTools(wrap, block) {
        var tools = document.createElement('div');
        tools.className = 'qy-block-tools';
        var grip = document.createElement('span');
        grip.className = 'qy-block-grip';
        grip.draggable = true;
        grip.textContent = editor.originals.get(block.props?.sectionId)?.label || blockLabel(block.type);
        grip.title = '拖动卡片换位';
        tools.appendChild(grip);
        var width = document.createElement('select');
        width.setAttribute('aria-label', '卡片宽度');
        for (var span = 1; span <= 12; span += 1) {
            width.add(new Option(span === 12 ? '全宽' : span + '/12', span));
        }
        width.value = block.span || 12;
        width.addEventListener('change', function () {
            block.span = Number(width.value);
            wrap.dataset.qySpan = width.value;
            markDirty();
        });
        tools.appendChild(width);
        (block.type === 'original' ? [['up', '↑'], ['down', '↓'], ['del', '放回原位']] :
            [['edit', '编辑'], ['up', '↑'], ['down', '↓'], ['dup', '复制'], ['del', '删除']]).forEach(function (pair) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = pair[1];
            btn.addEventListener('click', function (e) {
                e.stopPropagation();
                handleTool(pair[0], block.id, wrap);
            });
            tools.appendChild(btn);
        });
        wrap.appendChild(tools);
    }

    function handleTool(action, id, wrap) {
        if (editor.saving) return;
        var block = editor.blocks.find(function (b) { return b.id === id; });
        if (!block) return;
        if (action === 'edit') openModal(block);
        else if (action === 'up') {
            var prev = wrap.previousElementSibling;
            if (prev) { wrap.parentNode.insertBefore(wrap, prev); markDirty(); }
        } else if (action === 'down') {
            var next = wrap.nextElementSibling;
            if (next) { wrap.parentNode.insertBefore(next, wrap); markDirty(); }
        } else if (action === 'dup') {
            var clone = makeBlock(block.type);
            clone.span = block.span;
            clone.props = JSON.parse(JSON.stringify(block.props));
            editor.blocks.splice(editor.blocks.indexOf(block) + 1, 0, clone);
            var node = createPlaceholder(clone);
            wrap.parentNode.insertBefore(node, wrap.nextSibling);
            markDirty();
            previewHtml(clone).then(function (html) { fillWrap(node, html || placeholderHtml(clone)); }).catch(function () {});
        } else if (action === 'del') {
            if (block.type === 'original') restoreOriginal(block);
            editor.blocks = editor.blocks.filter(function (b) { return b.id !== id; });
            if (block.type === 'original') editor.updateOriginalPanel();
            wrap.remove();
            markDirty();
            toast(block.type === 'original' ? '已放回原位，发布后生效' : '已删除，发布后生效');
        }
    }

    function bindDrag(wrap) {
        wrap.querySelector('.qy-block-grip').addEventListener('dragstart', function (e) {
            startDrag(e, wrap);
        });
    }

    function renderLibrary() {
        ensureEditorStyle();
        var old = document.getElementById('qy-blocks-library');
        if (old) old.remove();
        var panel = document.createElement('div');
        panel.id = 'qy-blocks-library';
        var h = document.createElement('h4');
        h.textContent = '模块库';
        panel.appendChild(h);
        var hint = document.createElement('p');
        hint.className = 'qy-lib-hint';
        hint.textContent = '点击或拖到页面即可加入，按页面独立保存。';
        panel.appendChild(hint);

        var groups = {};
        editor.types.forEach(function (type) {
            (groups[type.group] = groups[type.group] || []).push(type);
        });
        Object.keys(groups).forEach(function (name) {
            var group = document.createElement('div');
            group.className = 'qy-lib-group';
            var title = document.createElement('span');
            title.textContent = name;
            group.appendChild(title);
            groups[name].forEach(function (type) {
                var item = document.createElement('div');
                item.className = 'qy-lib-item';
                item.draggable = true;
                item.innerHTML = '<i class="fas fa-cube"></i><span>' + esc(type.label) + '</span>';
                item.addEventListener('click', function () { addBlockToCanvas(type.type); });
                item.addEventListener('dragstart', function (e) {
                    startDrag(e, null, type.type);
                });
                group.appendChild(item);
            });
            panel.appendChild(group);
        });
        document.body.appendChild(panel);
    }

    function startBlank() {
        var empty = document.getElementById('qy-blocks-empty-canvas');
        if (empty) empty.remove();
        return canvas();
    }

    function addBlockToCanvas(type, beforeWrap) {
        if (editor.saving) return;
        var block = makeBlock(type);
        var root = startBlank();
        if (!root) return;
        editor.blocks.push(block);
        var wrap = createPlaceholder(block);
        if (beforeWrap && beforeWrap.parentNode === root) root.insertBefore(wrap, beforeWrap);
        else root.appendChild(wrap);
        markDirty();
        previewHtml(block).then(function (html) {
            fillWrap(wrap, html || placeholderHtml(block));
        }).catch(function (error) {
            toast(error.message, true);
        });
    }

    function startDrag(event, source, type) {
        if (editor.saving) { event.preventDefault(); return; }
        event.dataTransfer.setData('text/plain', source ? source.dataset.blockId : type);
        event.dataTransfer.effectAllowed = source ? 'move' : 'copy';
        editor.drag = { source: source, type: type, span: Number(source?.dataset.qySpan) || 12 };
        if (source) source.classList.add('qy-block-drag');
        document.body.classList.add('qy-drag-active');
    }

    function bindCanvasDrop() {
        var root = canvas();
        var frame = document.createElement('div');
        frame.className = 'qy-drop-frame';
        frame.hidden = true;
        frame.setAttribute('aria-hidden', 'true');
        var grid = document.createElement('div');
        grid.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;display:grid;';
        document.body.append(frame, grid);
        function clearDrag() {
            editor.drag?.source?.classList.remove('qy-block-drag');
            editor.drag = null;
            frame.hidden = true;
            grid.replaceChildren();
            document.body.classList.remove('qy-drag-active');
        }
        function placement(event, cards, mobile) {
            var y = event.clientY;
            for (var i = 0; i < cards.length; i += 1) {
                var rect = cards[i].rect;
                if (y < rect.top) return i;
                if (mobile || Number(cards[i].node.dataset.qySpan) === 12) {
                    if (y < rect.top + rect.height / 2) return i;
                } else {
                    var end = i + 1;
                    var bottom = rect.bottom;
                    while (end < cards.length && Math.abs(cards[end].rect.top - rect.top) < 1) {
                        bottom = Math.max(bottom, cards[end].rect.bottom);
                        end += 1;
                    }
                    if (y <= bottom) {
                        while (i < end && event.clientX >= cards[i].rect.left + cards[i].rect.width / 2) i += 1;
                        return i;
                    }
                    i = end - 1;
                }
            }
            return cards.length;
        }
        function locate(event) {
            var mobile = window.matchMedia('(max-width: 700px)').matches;
            var cards = Array.from(root.querySelectorAll(':scope > .qy-block-edit-wrap')).filter(function (node) {
                return node !== editor.drag.source;
            }).map(function (node) { return { node: node, rect: node.getBoundingClientRect() }; });
            var index = placement(event, cards, mobile);
            return { cards: cards, index: index, mobile: mobile };
        }
        root.addEventListener('dragover', function (event) {
            var drag = editor.drag;
            if (!drag || editor.saving) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = drag.source ? 'move' : 'copy';
            var target = locate(event);
            var style = getComputedStyle(root);
            var left = parseFloat(style.paddingLeft);
            var top = parseFloat(style.paddingTop);
            grid.style.width = (root.clientWidth - left - parseFloat(style.paddingRight)) + 'px';
            grid.style.gridTemplateColumns = style.gridTemplateColumns;
            grid.style.gap = style.gap;
            function cell(span, height) {
                var node = document.createElement('div');
                node.style.gridColumn = 'span ' + (target.mobile ? 12 : span);
                node.style.height = height + 'px';
                return node;
            }
            var cells = target.cards.map(function (card) { return cell(card.node.dataset.qySpan, card.rect.height); });
            var slot = cell(drag.span, drag.source?.getBoundingClientRect().height || 96);
            cells.splice(target.index, 0, slot);
            // Measure the proposed grid without moving live cards under the pointer.
            grid.replaceChildren.apply(grid, cells);
            var bounds = root.getBoundingClientRect();
            var box = slot.getBoundingClientRect();
            var previous = slot.previousElementSibling;
            var wraps = !target.mobile && previous && box.top > previous.getBoundingClientRect().top;
            frame.style.left = (bounds.left + root.clientLeft + left + box.left) + 'px';
            frame.style.top = (bounds.top + root.clientTop + top + box.top) + 'px';
            frame.style.width = box.width + 'px';
            frame.style.height = box.height + 'px';
            frame.textContent = (target.mobile ? '全宽' : drag.span + '/12 列') + ' · ' + Math.round(box.width) + ' px' + (wraps ? ' · 下一行' : '');
            frame.hidden = false;
        });
        root.addEventListener('dragleave', function (event) {
            if (!root.contains(event.relatedTarget)) frame.hidden = true;
        });
        root.addEventListener('drop', function (event) {
            var drag = editor.drag;
            if (!drag || editor.saving) return;
            event.preventDefault();
            var target = locate(event);
            var before = target.cards[target.index]?.node || null;
            if (!drag.source) addBlockToCanvas(drag.type, before);
            else if (drag.source.nextElementSibling !== before) {
                root.insertBefore(drag.source, before);
                markDirty();
            }
            clearDrag();
        });
        document.addEventListener('dragend', clearDrag);
    }

    function buildEditorBar() {
        var old = document.getElementById('qy-blocks-editorbar');
        if (old) old.remove();
        var bar = document.createElement('div');
        bar.id = 'qy-blocks-editorbar';
        var pathEl = document.createElement('span');
        pathEl.className = 'qy-eb-path';
        pathEl.textContent = editor.path;
        var tip = document.createElement('span');
        tip.className = 'qy-eb-tip';
        tip.textContent = '可视化区块编辑 · 保留原页面';
        var actions = document.createElement('div');
        actions.className = 'qy-eb-actions';

        var libraryBtn = document.createElement('button');
        libraryBtn.type = 'button';
        libraryBtn.className = 'qy-ghost';
        libraryBtn.textContent = '区块库';
        libraryBtn.setAttribute('aria-controls', 'qy-blocks-library');
        libraryBtn.setAttribute('aria-expanded', String(!document.getElementById('qy-blocks-library').hidden));
        libraryBtn.addEventListener('click', function () {
            var panel = document.getElementById('qy-blocks-library');
            panel.hidden = !panel.hidden;
            libraryBtn.setAttribute('aria-expanded', String(!panel.hidden));
        });

        var originalBtn = document.createElement('button');
        originalBtn.type = 'button';
        originalBtn.className = 'qy-ghost';
        originalBtn.textContent = '原页面内容';
        originalBtn.setAttribute('aria-controls', 'qy-original-panel');
        originalBtn.setAttribute('aria-expanded', 'false');
        originalBtn.addEventListener('click', function () {
            var panel = document.getElementById('qy-original-panel');
            panel.hidden = !panel.hidden;
            originalBtn.setAttribute('aria-expanded', String(!panel.hidden));
        });

        var importBtn = document.createElement('button');
        importBtn.type = 'button';
        importBtn.className = 'qy-ghost';
        importBtn.textContent = '复制原文为区块';
        importBtn.addEventListener('click', importCurrent);

        var resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'qy-danger';
        var managed = editor.published !== undefined;
        resetBtn.textContent = managed ? '清空并取消发布' : '还原原页面';
        resetBtn.addEventListener('click', function () {
            if (editor.saving || !confirm(managed ? '清空此页区块并取消发布？' : '恢复所有原页面内容，并移除此页的附加区块？')) return;
            editor.saving = true;
            api('/api/site/layout?path=' + encodeURIComponent(editor.path) + '&revision=' + encodeURIComponent(editor.revision), { method: 'DELETE' })
                .then(function () { editor.dirty = false; location.reload(); })
                .catch(function (e) { toast(e.message, true); })
                .finally(function () { editor.saving = false; });
        });

        if (managed) {
            var unpublish = document.createElement('button');
            unpublish.type = 'button';
            unpublish.className = 'qy-ghost';
            unpublish.dataset.act = 'unpublish';
            unpublish.textContent = '取消发布';
            unpublish.hidden = !editor.published;
            unpublish.addEventListener('click', function () {
                if (editor.saving || !confirm('取消发布此页？已保存的布局和当前未保存的编辑都将保留。')) return;
                editor.saving = true;
                api('/api/site/layout', {
                    method: 'PATCH',
                    body: JSON.stringify({ path: editor.path, revision: editor.revision })
                }).then(function (result) {
                    editor.published = false;
                    editor.revision = result.revision;
                    unpublish.hidden = true;
                    toast('页面已取消发布，布局已保留');
                }).catch(function (e) { toast(e.message, true); })
                    .finally(function () { editor.saving = false; });
            });
            actions.appendChild(unpublish);
        }

        var saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'qy-primary';
        saveBtn.dataset.act = 'save';
        saveBtn.textContent = '发布区块';
        saveBtn.addEventListener('click', saveLayout);
        var preview = document.createElement('button');
        preview.type = 'button';
        preview.className = 'qy-ghost';
        preview.textContent = '布局预览';
        var exit = document.createElement('button');
        exit.type = 'button';
        exit.className = 'qy-ghost';
        exit.textContent = '退出编辑';
        exit.addEventListener('click', function () {
            if (editor.saving || (editor.dirty && !confirm('放弃未发布的修改？'))) return;
            editor.dirty = false;
            if (editor.published === false) { location.assign('/admin'); return; }
            var url = new URL(location.href);
            url.searchParams.delete('edit');
            location.assign(url);
        });

        actions.appendChild(libraryBtn);
        actions.appendChild(originalBtn);
        actions.appendChild(importBtn);
        actions.appendChild(resetBtn);
        actions.appendChild(preview);
        actions.appendChild(saveBtn);
        actions.appendChild(exit);
        bar.appendChild(pathEl);
        bar.appendChild(tip);
        bar.appendChild(actions);
        bindLayoutPreview(bar, actions, preview);
        document.body.appendChild(bar);
        document.body.classList.add('qy-block-editing');
        function reserveToolbarSpace() {
            document.documentElement.style.setProperty('--qy-editorbar-height', bar.offsetHeight + 'px');
        }
        reserveToolbarSpace();
        new ResizeObserver(reserveToolbarSpace).observe(bar);
    }

    function bindLayoutPreview(bar, actions, opener) {
        var root = canvas();
        var controls = document.createElement('div');
        controls.className = 'qy-preview-actions';
        controls.hidden = true;
        var shade = document.createElement('div');
        shade.className = 'qy-preview-shade';
        var locked = [];
        var devices = [['desktop', '桌面'], ['mobile', '手机']].map(function (device) {
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'qy-ghost';
            button.textContent = device[1];
            button.addEventListener('click', function () { setDevice(device[0]); });
            controls.appendChild(button);
            return button;
        });
        function setDevice(device) {
            root.dataset.qyPreview = device;
            devices[0].setAttribute('aria-pressed', String(device === 'desktop'));
            devices[1].setAttribute('aria-pressed', String(device === 'mobile'));
        }
        function closePreview() {
            if (controls.hidden) return;
            delete root.dataset.qyPreview;
            document.body.classList.remove('qy-block-preview');
            shade.remove();
            locked.forEach(function (node) { node.inert = false; });
            locked = [];
            controls.hidden = true;
            actions.hidden = false;
            opener.focus();
        }
        var back = document.createElement('button');
        back.type = 'button';
        back.className = 'qy-primary';
        back.textContent = '返回编辑';
        back.addEventListener('click', closePreview);
        controls.appendChild(back);
        bar.appendChild(controls);
        opener.addEventListener('click', function () {
            if (editor.saving) return;
            locked = Array.from(document.body.children).filter(function (node) {
                return node !== bar && node !== root && !node.inert;
            }).concat(Array.from(root.children).filter(function (node) { return !node.inert; }));
            locked.forEach(function (node) { node.inert = true; });
            document.body.appendChild(shade);
            document.body.classList.add('qy-block-preview');
            actions.hidden = true;
            controls.hidden = false;
            setDevice(window.matchMedia('(max-width: 700px)').matches ? 'mobile' : 'desktop');
            devices[root.dataset.qyPreview === 'desktop' ? 0 : 1].focus();
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !controls.hidden) {
                event.preventDefault();
                closePreview();
            }
        });
    }

    function moveOriginal(block, card) {
        var section = editor.originals.get(block.props.sectionId);
        if (!section?.node || section.anchor) return;
        section.anchor = document.createComment('qy-original');
        section.node.before(section.anchor);
        section.node.removeAttribute('data-qy-original-hidden');
        card.appendChild(section.node);
    }

    function restoreOriginal(block) {
        var section = editor.originals.get(block.props.sectionId);
        if (!section?.anchor) return;
        section.anchor.replaceWith(section.node);
        section.anchor = null;
    }

    function renderOriginalPanel() {
        var originals = Array.from(editor.originals.values());
        var panel = document.createElement('aside');
        panel.id = 'qy-original-panel';
        panel.setAttribute('aria-label', '原页面内容');
        panel.hidden = true;
        var title = document.createElement('h2');
        title.textContent = '原页面内容';
        var hint = document.createElement('p');
        hint.textContent = originals.length ? '可把原区段加入布局，或移除后再恢复。已加入的区段被移除时也会从布局中取出。发布后生效。' : '此页没有可编辑的原页面区段。';
        panel.append(title, hint);
        var updates = [];
        originals.forEach(function (section) {
            var row = document.createElement('div');
            var label = document.createElement('span');
            label.textContent = section.label;
            var button = document.createElement('button');
            button.type = 'button';
            var add = document.createElement('button');
            add.type = 'button';
            add.textContent = '加入布局';
            add.setAttribute('aria-label', '加入布局：' + section.label);
            function update() {
                var hidden = editor.hiddenOriginals.has(section.id);
                if (section.node) section.node.toggleAttribute('data-qy-original-hidden', hidden);
                var inLayout = Boolean(section.anchor);
                add.disabled = !section.node || inLayout || originals.some(function (other) {
                    return other.anchor && (section.ancestors.includes(other.id) || other.ancestors.includes(section.id));
                });
                add.textContent = inLayout ? '已加入' : '加入布局';
                button.disabled = !section.node;
                button.textContent = hidden ? '恢复' : '移除';
                button.setAttribute('aria-label', button.textContent + '：' + section.label);
            }
            button.addEventListener('click', function () {
                if (editor.saving) return;
                if (editor.hiddenOriginals.has(section.id)) editor.hiddenOriginals.delete(section.id);
                else {
                    var block = editor.blocks.find(function (item) {
                        return item.type === 'original' && item.props.sectionId === section.id;
                    });
                    if (block) {
                        restoreOriginal(block);
                        editor.blocks = editor.blocks.filter(function (item) { return item !== block; });
                        canvas().querySelector('.qy-block-edit-wrap[data-block-id="' + block.id + '"]')?.remove();
                    }
                    editor.hiddenOriginals.add(section.id);
                }
                editor.updateOriginalPanel();
                markDirty();
            });
            add.addEventListener('click', function () {
                if (editor.saving) return;
                var block = makeBlock('original');
                block.props.sectionId = section.id;
                editor.hiddenOriginals.delete(section.id);
                editor.blocks.push(block);
                var card = document.createElement('div');
                card.className = 'qy-original-card';
                moveOriginal(block, card);
                startBlank().appendChild(makeWrap(block, card));
                editor.updateOriginalPanel();
                markDirty();
            });
            updates.push(update);
            row.append(label, add, button);
            panel.appendChild(row);
        });
        editor.updateOriginalPanel = function () { updates.forEach(function (update) { update(); }); };
        editor.updateOriginalPanel();
        document.body.appendChild(panel);
    }

    function saveLayout() {
        if (editor.saving) return;
        var root = canvas();
        var ordered = [];
        if (root) {
            Array.prototype.slice.call(root.children).forEach(function (wrap) {
                if (!wrap.classList || !wrap.classList.contains('qy-block-edit-wrap')) return;
                var block = editor.blocks.find(function (b) { return b.id === wrap.dataset.blockId; });
                if (block) ordered.push(block);
            });
        }
        editor.saving = true;
        if (root) root.inert = true;
        var btn = document.querySelector('#qy-blocks-editorbar [data-act="save"]');
        if (btn) { btn.disabled = true; btn.textContent = '保存中…'; }
        api('/api/site/layout', {
            method: 'PUT',
            body: JSON.stringify({ path: editor.path, revision: editor.revision, blocks: ordered, hiddenOriginals: Array.from(editor.hiddenOriginals) })
        }).then(function (result) {
            editor.blocks = ordered;
            editor.revision = result.revision;
            if (editor.published !== undefined) {
                editor.published = true;
                document.querySelector('#qy-blocks-editorbar [data-act="unpublish"]').hidden = false;
            }
            editor.dirty = false;
            if (btn) btn.textContent = '发布区块';
            toast('区块已发布');
        }).catch(function (e) {
            if (btn) btn.textContent = '发布区块 *';
            toast(e.message, true);
        }).finally(function () {
            editor.saving = false;
            if (root) root.inert = false;
            if (btn) btn.disabled = false;
        });
    }

    function importCurrent() {
        if (editor.saving || !confirm('复制原页面的静态内容作为附加区块草稿？会替换编辑器里的区块，发布前不会修改官网。')) return;
        api('/api/admin/layout/import-static', {
            method: 'POST',
            body: JSON.stringify({ path: editor.path })
        }).then(function (result) {
            if (!result.blocks || !result.blocks.length) {
                toast('原页面没有可导入内容', true);
                return;
            }
            editor.blocks.filter(function (block) { return block.type === 'original'; }).forEach(restoreOriginal);
            startBlank().innerHTML = result.html;
            editor.blocks = result.blocks;
            editor.updateOriginalPanel();
            wrapExistingBlocks();
            enhanceContent();
            markDirty();
        }).catch(function (error) {
            toast(error.message, true);
        });
    }

    var editorLoading = false;

    function startEditor() {
        if (editor || editorLoading || !canvas()?.hasAttribute('data-qy-block-editor')) return;
        editorLoading = true;
        var loading = document.getElementById('qy-editor-loading');
        var signal = AbortSignal.timeout(20000);
        Promise.all([
                api('/api/admin/block-types', { signal: signal }),
                api('/api/site/layout?editor=1&path=' + encodeURIComponent(currentPath()), { signal: signal })
            ]).then(function (results) {
                try {
                    document.documentElement.classList.remove('qy-no-scroll');
                    document.body.classList.remove('qy-no-scroll', 'no-scroll');
                } catch (e) {}
                removeOldEditor();
                editor = {
                    types: results[0].types || [],
                    path: results[1].path || currentPath(),
                    published: results[1].published,
                    revision: results[1].revision,
                    blocks: (results[1].blocks || []).slice(),
                    originals: new Map((results[1].originals || []).map(function (section) {
                        section.node = document.querySelector('[data-qy-original="' + section.id + '"]');
                        return [section.id, section];
                    })),
                    hiddenOriginals: new Set((results[1].hiddenOriginals || []).filter(function (id) {
                        return (results[1].originals || []).some(function (section) { return section.id === id; });
                    })),
                    saving: false,
                    dirty: false,
                    drag: null
                };
                ensureEditorStyle();
                canvas().innerHTML = results[1].html;
                renderLibrary();
                document.getElementById('qy-blocks-library').hidden = window.matchMedia('(max-width: 900px)').matches;
                buildEditorBar();
                editor.blocks.forEach(function (block) {
                    if (block.type !== 'original') return;
                    var card = canvas().querySelector('[data-block-id="' + block.id + '"]');
                    if (card) moveOriginal(block, card);
                });
                renderOriginalPanel();
                bindCanvasDrop();
                if (!editor.blocks.length) {
                    var root = canvas();
                    var empty = document.createElement('div');
                    empty.id = 'qy-blocks-empty-canvas';
                    empty.textContent = '从区块库点击添加，或将区块拖到这里。';
                    root.appendChild(empty);
                } else {
                    wrapExistingBlocks();
                }
                document.documentElement.classList.remove('qy-editor-loading');
                loading?.remove();
                enhanceContent();
                canvas().scrollIntoView({ block: 'start' });
        }).catch(function (error) {
            console.warn('[QYBlocks] 初始化失败：', error);
            if (!loading) return;
            loading.querySelector('p').textContent = error.name === 'TimeoutError' ? '加载布局超时，请重试。' : (error.message || '无法加载布局');
            var retry = loading.querySelector('button');
            retry.hidden = false;
            retry.onclick = function () { location.reload(); };
        });
    }

    function init() {
        removeOldEditor();
        if (canvas()?.hasAttribute('data-qy-block-editor')) startEditor();
        else enhanceContent();
    }

    window.addEventListener('beforeunload', function (event) {
        if (!editor || !editor.dirty) return;
        event.preventDefault();
        event.returnValue = '';
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.QYBlocks = { refresh: init, commandGroups: commandGroups };
})();
