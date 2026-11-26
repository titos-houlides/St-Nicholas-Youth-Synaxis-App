import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { read } from './helpers.mjs';

test('service worker installs all relocated entries, activates and retains existing fetch semantics', async () => {
  const handlers = {}, stores = new Map();
  let offline = false, skipped = false, claimed = false;
  const absolute = value => new URL(typeof value === 'string' ? value : value.url, 'http://localhost/').href;
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const entries = stores.get(name);
      return {
        async addAll(urls) { for (const url of urls) entries.set(absolute(url), new Response('precache:' + url)); },
        async put(request, response) { entries.set(absolute(request), response); }
      };
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
    async match(request) {
      for (const entries of stores.values()) if (entries.has(absolute(request))) return entries.get(absolute(request)).clone();
    }
  };
  const self = { location: { origin: 'http://localhost' },
    addEventListener(name, fn) { handlers[name] = fn; },
    skipWaiting() { skipped = true; }, clients: { claim() { claimed = true; } } };
  const context = vm.createContext({ self, caches, URL, fetch: async () => {
    if (offline) throw Error('offline');
    return new Response('network');
  } });
  vm.runInContext(read('sw.js').toString(), context);
  let pending;
  handlers.install({ waitUntil(promise) { pending = promise; } }); await pending;
  assert.ok(skipped);
  assert.ok([...stores.values()][0].has('http://localhost/assets/js/data/prayers.js'));
  assert.ok([...stores.values()][0].has('http://localhost/assets/js/data/calendar/saints-editorial.js'));
  assert.ok(stores.has('synaxis-pwa-v65-1-prayer-header-82a502a'));
  stores.set('synaxis-pwa-v65-1-no-page-zoom-structure-1',new Map());
  handlers.activate({ waitUntil(promise) { pending = promise; } }); await pending;
  assert.ok(claimed);
  assert.ok(!stores.has('synaxis-pwa-v65-1-no-page-zoom-structure-1'));
  async function request(url, method = 'GET') {
    let response;
    handlers.fetch({ request: { url, method }, respondWith(promise) { response = promise; } });
    return response && await response;
  }
  const versioned = 'http://localhost/assets/js/app.js?v=64';
  assert.equal(await (await request(versioned)).text(), 'network');
  await Promise.resolve(); offline = true;
  assert.equal(await (await request(versioned)).text(), 'network');
  assert.ok(await request('http://localhost/assets/js/data/prayers.js'));
  assert.equal(await request('http://localhost/assets/js/data/prayers.js?v=never-fetched'), undefined,
    'existing query-string precache gap is documented, not silently changed');
  assert.equal(await request('https://example.com/audio.mp3'), undefined);
  assert.equal(await request('http://localhost/api', 'POST'), undefined);
});
