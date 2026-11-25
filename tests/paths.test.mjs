import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';
import { root, read, json, files } from './helpers.mjs';

export function localReferences() {
  const refs = [];
  const add = (source, value, base = '.') => {
    if (/^(?:https?:|data:|#)/.test(value) || value.includes('${')) return;
    const clean = value.split(/[?#]/)[0];
    const normalized = path.posix.normalize(path.posix.join(base, clean));
    refs.push({ source, url: value, file: normalized === './' ? '.' : normalized });
  };
  for (const p of ['index.html', 'assets/js/app.js', 'assets/js/admin/admin.js']) {
    const text = read(p).toString();
    for (const m of text.matchAll(/(?:src|href)="([^"<>]+)"/g)) add(p, m[1]);
    for (const m of text.matchAll(/(?:new Worker|serviceWorker\.register)\('([^']+)'/g)) add(p, m[1]);
  }
  for (const m of read('assets/css/style.css').toString().matchAll(/url\(['"]?([^)'"\s]+)/g)) {
    add('assets/css/style.css', m[1], 'assets/css');
  }
  const manifest = json('manifest.webmanifest');
  for (const entry of manifest.icons) add('manifest.webmanifest', entry.src);
  add('manifest.webmanifest', manifest.start_url);
  add('manifest.webmanifest', manifest.scope);
  const context = vm.createContext({ self: { addEventListener() {} } });
  vm.runInContext(read('sw.js').toString() + '\nself.files=FILES;', context);
  for (const entry of context.self.files) add('sw.js', entry);
  return refs;
}

test('all literal runtime references exist with exact case; script order is retained', () => {
  const inventory = new Set(files());
  for (const ref of localReferences()) {
    assert.ok(ref.file === '.' || inventory.has(ref.file), `${ref.source}: ${ref.file}`);
  }
  const scripts = [...read('index.html').toString().matchAll(/<script src="([^"]+)"/g)].map(m => m[1].split('?')[0]);
  assert.deepEqual(scripts, ['assets/js/data/prayers.js', 'assets/js/data/calendar/saints.js',
    'assets/js/data/calendar/saints-additional.js', 'assets/js/data/calendar/saints-bulk.js',
    'assets/js/data/calendar/saints-rubrics.js', 'assets/js/data/calendar/saints-editorial.js', 'assets/js/data/events.js',
    'assets/js/data/recordings.js', 'assets/js/recordings/recording-views.js', 'assets/js/admin/admin.js', 'assets/js/app.js']);
  assert.ok(read('assets/js/app.js').toString().includes("register('./sw.js')"));
  assert.equal(json('manifest.webmanifest').start_url, './');
  assert.equal(json('manifest.webmanifest').scope, './');
});

test('every runtime asset is served byte-for-byte over HTTP, including versioned URLs', async () => {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const p = path.join(root, decodeURIComponent(url.pathname));
    const target = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p;
    if (!target.startsWith(root + path.sep) || !fs.existsSync(target)) { res.writeHead(404); res.end(); return; }
    res.end(fs.readFileSync(target));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    for (const ref of localReferences()) {
      const response = await fetch(`http://127.0.0.1:${server.address().port}/${ref.file === '.' ? '' : ref.file}${ref.url.includes('?') ? '?' + ref.url.split('?')[1] : ''}`);
      assert.equal(response.status, 200, ref.file);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), read(ref.file === '.' ? 'index.html' : ref.file));
    }
  } finally { await new Promise(resolve => server.close(resolve)); }
});
