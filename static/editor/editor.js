'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const editor = $('editor');
  const root = editor.dataset.root;
  const fields = ['title', 'slug', 'section', 'date', 'tags', 'summary', 'body', 'cover'];
  const assets = new Map();
  const md = window.markdownit({html: false});
  const routes = new Set([...$('routes').children].map(el => el.textContent));
  const reserved = new Set(['editor', 'search', 'posts', 'portfolio', 'tag', 'page', 'content', 'covers', 'author', 'index', '404']);
  const clean = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').slice(0, 100).replace(/^-|-$/g, '');
  const slug = () => clean($('slug').value.trim() || $('title').value);
  const tags = () => [...new Set($('tags').value.split(',').map(t => t.trim()).filter(Boolean))];
  const choices = Array.from($('topics').querySelectorAll('input'));
  const keyFor = tag => tag.trim().toLowerCase();
  function showTags(values) {
    const selected = new Map();
    for (const value of values) {
      const key = keyFor(value);
      if (!key || selected.has(key)) continue;
      const match = choices.find(input => keyFor(input.value) === key);
      selected.set(key, match ? match.value : value.trim());
    }
    $('tags').value = [...selected.values()].join(', ');
    for (const input of choices) input.checked = selected.has(keyFor(input.value));
    $('chosenTags').replaceChildren();
    for (const tag of selected.values()) {
      const remove = document.createElement('button');
      remove.textContent = tag + ' ×';
      remove.setAttribute('aria-label', 'Remove ' + tag);
      remove.onclick = () => {
        showTags(tags().filter(t => t !== tag));
        change();
      };
      $('chosenTags').append(remove);
    }
  }
  $('topics').onchange = ({target}) => {
    showTags(target.checked ? [...tags(), target.value] : tags().filter(t => t !== target.value));
    change();
  };
  function addTags() {
    if (!$('newTag').value.trim()) return;
    showTags([...tags(), ...$('newTag').value.split(',')]);
    $('newTag').value = '';
    change();
  }
  $('addTag').onclick = () => { addTags(); $('newTag').focus(); };
  $('newTag').onblur = addTags;
  $('newTag').onkeydown = e => {
    if (!e.isComposing && (e.key === 'Enter' || e.key === ',')) {
      e.preventDefault();
      addTags();
    }
  };
  const url = () => root + ($('section').value === 'portfolio' ? 'portfolio/' : '') + slug() + '/';
  const filePath = () => 'content/' + ($('section').value === 'pages' ? '' : $('section').value + '/') + slug() + '.md';
  function notice(message = '') {
    $('notice').textContent = message;
    $('notice').hidden = !message;
  }
  function update() {
    $('path').textContent = slug() ? url() : '';
    $('count').textContent = ($('body').value.match(/\S+/g) || []).length + ' words';
    $('visibility').textContent = $('draft').checked ? 'Hidden from normal Hugo builds.' : 'Published on build once the date is reached.';
    if (!$('rendered').hidden) render();
  }

  // One local workspace, including File blobs. No credentials or remote storage.
  let db, timer, revision = 0;
  function save() {
    clearTimeout(timer);
    timer = null;
    if (!db) return;
    const version = revision;
    try {
      const tx = db.transaction('drafts', 'readwrite');
      const values = Object.fromEntries(fields.map(key => [key, $(key).value]));
      const files = Array.from(assets, ([path, asset]) => [path, asset.file]);
      tx.oncomplete = () => {
        if (revision === version) $('saved').textContent = 'Saved in this browser';
      };
      tx.onabort = unavailable;
      tx.objectStore('drafts').put({values, files, draft: $('draft').checked}, 'current');
    } catch { unavailable(); }
  }
  function unavailable() {
    $('saved').textContent = 'Local save unavailable · download a ZIP to keep your work';
    editor.inert = false;
  }
  function change() {
    revision++;
    notice();
    update();
    if (db) {
      $('saved').textContent = 'Saving…';
      clearTimeout(timer);
      timer = setTimeout(save, 450);
    }
  }
  function initialize(data) {
    for (const asset of assets.values()) URL.revokeObjectURL(asset.url);
    assets.clear();
    for (const [path, file] of data?.files || []) register(path, file);
    listFiles();
    const now = new Date();
    const today = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const defaults = {date: today, section: 'posts'};
    for (const key of fields) $(key).value = data?.values[key] ?? defaults[key] ?? '';
    $('newTag').value = '';
    $('topics').open = false;
    showTags(tags());
    $('draft').checked = data?.draft ?? false;
    mode(false);
    update();
    editor.inert = false;
  }
  initialize();
  try {
    editor.inert = true;
    const open = indexedDB.open('tephra-editor:' + root, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('drafts');
    open.onerror = unavailable;
    open.onsuccess = () => {
      db = open.result;
      const read = db.transaction('drafts').objectStore('drafts').get('current');
      read.onerror = unavailable;
      read.onsuccess = () => {
        initialize(read.result);
        $('saved').textContent = read.result ? 'Restored from this browser' : 'Local autosave on';
      };
    };
  } catch { unavailable(); }
  editor.addEventListener('input', e => {
    if (fields.includes(e.target.id) || e.target.id === 'draft') change();
  });
  window.addEventListener('pagehide', () => { if (timer) save(); });
  $('reset').onclick = () => {
    if (!confirm('Clear the current post and attachments? Download a ZIP first to keep them.')) return;
    initialize();
    change();
    $('title').focus();
  };

  function mode(preview) {
    $('compose').hidden = preview;
    $('rendered').hidden = !preview;
    $('write').setAttribute('aria-pressed', String(!preview));
    $('preview').setAttribute('aria-pressed', String(preview));
    if (preview) render();
  }
  function render() {
    const panel = $('rendered');
    panel.querySelector('h1').textContent = $('title').value || 'Untitled post';
    panel.querySelector('.meta').textContent = [...tags(), $('date').value].join(' · ');
    const img = panel.querySelector('img.cover');
    const cover = assets.get($('cover').value);
    img.hidden = !cover;
    if (cover) img.src = cover.url;
    else img.removeAttribute('src');
    // Resolve media before insertion, so the preview never fetches pasted remote images.
    const template = document.createElement('template');
    template.innerHTML = md.render($('body').value);
    for (const el of template.content.querySelectorAll('img, a')) {
      const attr = el.tagName === 'IMG' ? 'src' : 'href';
      const path = el.getAttribute(attr) || '';
      if (assets.has(path)) el.setAttribute(attr, assets.get(path).url);
      else if (path.startsWith('/content/')) el.setAttribute(attr, root + path.slice(1));
      else if (attr === 'src') el.replaceWith(document.createTextNode(el.alt || '[External image]'));
      if (attr === 'href') { el.target = '_blank'; el.rel = 'noopener noreferrer'; }
    }
    panel.querySelector('.body').replaceChildren(template.content);
  }
  $('write').onclick = () => mode(false);
  $('preview').onclick = () => mode(true);
  function insert(text, offset = text.length, length = 0) {
    mode(false);
    const body = $('body');
    const start = body.selectionStart;
    body.setRangeText(text, start, body.selectionEnd, 'end');
    body.focus();
    body.setSelectionRange(start + offset, start + offset + length);
    change();
  }
  function format(type) {
    const body = $('body');
    const {value, selectionStart: start, selectionEnd: end} = body;
    const selection = value.slice(start, end);
    if (/^(paragraph|h[1-6]|list|number|quote)$/.test(type)) {
      const from = value.slice(0, start).lastIndexOf('\n') + 1;
      const next = value.indexOf('\n', selection.endsWith('\n') ? end - 1 : end);
      const to = next < 0 ? value.length : next;
      const lines = value.slice(from, to).split('\n');
      const prefix = i => {
        if (type.startsWith('h')) return '#'.repeat(Number(type[1])) + ' ';
        return {paragraph: '', list: '- ', number: (i + 1) + '. ', quote: '> '}[type];
      };
      const marker = /^(?:#{1,6}|[-+*>]|\d+[.)])\s+/;
      const formatted = lines.map((line, i) => {
        if (!line && lines.length > 1) return '';
        const content = line.replace(marker, '');
        return prefix(i) + (content || (type.startsWith('h') ? 'Heading' : ''));
      }).join('\n');
      body.setSelectionRange(from, to);
      if (lines.length === 1) insert(formatted, prefix(0).length, formatted.length - prefix(0).length);
      else insert(formatted, 0, formatted.length);
      return;
    }
    const tick = String.fromCharCode(96);
    if (['code', 'table', 'rule'].includes(type)) {
      const before = start && !value.slice(0, start).endsWith('\n\n') ? '\n\n' : '';
      const fence = tick.repeat(Math.max(3, ...Array.from(selection.matchAll(/\x60+/g), m => m[0].length + 1)));
      const code = selection || 'code';
      const table = '| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |';
      if (type === 'code') insert(before + fence + '\n' + code + '\n' + fence + '\n\n', before.length + fence.length + 1, code.length);
      if (type === 'table') insert(before + table + '\n\n' + selection, before.length + 2, 8);
      if (type === 'rule') insert(before + '---\n\n' + selection);
      return;
    }
    if (type === 'link') {
      const text = '[' + (selection || 'Link text') + '](https://)';
      insert(text, text.length - 9, 8);
      return;
    }
    const wrap = {bold: '**', italic: '*', strike: '~~', inline: tick}[type];
    const text = selection || (type === 'inline' ? 'code' : 'text');
    if (selection && value.slice(0, start).endsWith(wrap) && value.slice(end).startsWith(wrap)) {
      body.setSelectionRange(start - wrap.length, end + wrap.length);
      insert(text, 0, text.length);
    } else insert(wrap + text + wrap, wrap.length, text.length);
  }
  $('format').onclick = e => {
    const type = e.target.closest('button')?.dataset.format;
    if (type) format(type);
  };
  $('body').onkeydown = e => {
    const type = {b: 'bold', i: 'italic', k: 'link'}[e.key.toLowerCase()];
    if (type && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      format(type);
    }
  };
  function register(path, file) {
    assets.set(path, {file, url: URL.createObjectURL(file), image: path.startsWith('/content/images/')});
  }
  function insertFile(path) {
    const item = assets.get(path);
    const label = item.file.name.replace(/[\[\]\\\r\n]/g, '');
    insert('\n\n' + (item.image ? '!' : '') + '[' + label + '](' + path + ')\n\n');
  }
  function listFiles() {
    const cover = $('cover').value;
    $('cover').replaceChildren(new Option('No cover', ''));
    $('assets').replaceChildren();
    for (const [path, item] of assets) {
      const row = document.createElement('div');
      row.className = 'attachment';
      if (item.image) {
        const img = new Image();
        img.src = item.url;
        img.alt = '';
        row.append(img);
        $('cover').add(new Option(item.file.name, path));
      }
      const name = document.createElement('span');
      name.textContent = item.file.name + ' · ' + Math.ceil(item.file.size / 1024) + ' KB';
      row.append(name);
      function button(text, action) {
        const b = document.createElement('button');
        b.textContent = text;
        b.onclick = action;
        row.append(b);
      }
      button('Insert', () => insertFile(path));
      button('Remove', () => {
        if ($('body').value.includes(path)) {
          notice('Remove the link from your post before removing this file.');
          $('notice').scrollIntoView({block: 'nearest'});
          return;
        }
        URL.revokeObjectURL(item.url);
        assets.delete(path);
        listFiles();
        change();
      });
      $('assets').append(row);
    }
    if (assets.has(cover)) $('cover').value = cover;
  }
  function add(files, action) {
    const errors = [];
    for (const file of files) {
      const ext = file.name.split('.').pop().toLowerCase();
      const image = /^(png|jpe?g|gif|webp|avif)$/.test(ext);
      if ((!image && action === 'cover') || !/^[a-z0-9]{1,12}$/.test(ext) ||
          /^(html?|js|mjs|svg|xml|css|exe|cmd|bat|ps1|sh|php|shtml|xhtml)$/.test(ext) || file.size >= 100000000) {
        errors.push('Unsupported type or file over 100 MB: ' + file.name);
        continue;
      }
      const folder = image ? 'images' : /^(mp4|webm|mov)$/.test(ext) ? 'media' : 'files';
      const id = crypto.getRandomValues(new Uint32Array(1))[0].toString(16);
      const path = '/content/' + folder + '/' + (clean(file.name.replace(/\.[^.]+$/, '')) || 'file') + '-' + id + '.' + ext;
      register(path, file);
      listFiles();
      if (action === 'cover') $('cover').value = path;
      if (action === 'insert') insertFile(path);
      change();
    }
    if (errors.length) notice(errors.join(' · '));
  }
  function pick(input, action) {
    input.value = '';
    input.onchange = () => add(input.files, action);
    input.click();
  }
  $('attach').onclick = () => pick($('picker'), 'insert');
  $('browse').onclick = () => pick($('picker'), 'add');
  $('choose').onclick = () => pick($('imagePicker'), 'cover');
  editor.ondragover = e => { e.preventDefault(); editor.classList.add('drag'); };
  editor.ondragleave = () => editor.classList.remove('drag');
  editor.ondrop = e => {
    e.preventDefault();
    editor.classList.remove('drag');
    add(e.dataTransfer.files, e.target === $('body') ? 'insert' : 'add');
  };
  $('body').onpaste = e => {
    if (e.clipboardData.files.length) {
      e.preventDefault();
      add(e.clipboardData.files, 'insert');
    }
  };

  function markdown() {
    const meta = {
      title: $('title').value.trim(), slug: slug(), date: $('date').value, draft: $('draft').checked,
      tags: tags(), description: $('summary').value.trim(), cover: $('cover').value
    };
    // JSON scalars and arrays are valid YAML and escape quotes, line breaks and colons.
    const lines = Object.entries(meta).filter(([, v]) => v !== '').map(([k, v]) => k + ': ' + JSON.stringify(v));
    return ['---', ...lines, '---', '', $('body').value, ''].join('\n');
  }
  $('export').onclick = async () => {
    if (!$('title').value.trim() || !slug() || !$('date').value || !$('body').value.trim()) {
      return notice('Enter a title, date, URL slug and post body. A slug can be generated from a title with Latin letters or numbers.');
    }
    if (reserved.has(slug()) || routes.has(url()) || /^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug())) {
      return notice('That URL is already in use or reserved. Choose another slug.');
    }
    const path = filePath();
    const name = slug() + '.zip';
    const entries = {[path]: fflate.strToU8(markdown())};
    const files = Array.from(assets);
    $('export').disabled = true;
    try {
      for (const [key, item] of files) entries['static' + key] = new Uint8Array(await item.file.arrayBuffer());
      const blob = new Blob([fflate.zipSync(entries, {level: 0})], {type: 'application/zip'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      notice('ZIP ready with ' + path + ' and ' + files.length + ' attachment(s). Extract into the repository root, review, commit and push.');
    } catch (error) {
      notice('Could not create the ZIP. ' + error.message);
    } finally { $('export').disabled = false; }
  };
})();
