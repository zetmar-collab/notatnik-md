const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function worker() {
  const handlers = {}, entries = new Map(), removed = [];
  const scope = 'https://example.test/notatnik-md/';
  const cache = { addAll: async assets => { for (const request of assets) { assert.equal(request.cache, 'reload', 'a new offline cache must bypass stale browser HTTP entries'); const asset = new URL(request.url).pathname.replace('/notatnik-md/', '') || 'index.html'; entries.set(request.url, fs.readFileSync(path.join(__dirname,'..',asset))); } }, keys: async () => [...entries.keys()] };
  const caches = {
    open: async () => cache,
    keys: async () => ['other-app-v1','notatnik-md-v1','notatnik-md-v2','notatnik-md-v3','notatnik-md-v4','notatnik-md-v5'],
    delete: async key => removed.push(key),
    match: async request => {
      const url = new URL(typeof request === 'string' ? request : request.url, scope); url.search = '';
      return entries.has(url.href) ? new Response(entries.get(url.href)) : undefined;
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'), {
    self: { registration:{scope}, location:new URL(scope), skipWaiting:async()=>{}, clients:{claim:async()=>{}}, addEventListener:(name,fn)=>handlers[name]=fn },
    caches, URL, Request: class { constructor(asset, options) { this.url = new URL(asset, scope).href; this.cache = options.cache; } }, fetch:async()=>{throw Error('offline');}
  });
  async function lifecycle(name) { let pending; handlers[name]({waitUntil:p=>pending=p}); await pending; }
  async function request(url,mode='same-origin') { let response; handlers.fetch({request:{url,method:'GET',mode},respondWith:p=>response=p}); return response ? await response : undefined; }
  return { handlers, lifecycle, request, entries, removed };
}
test('offline navigation and cached scripts still load with network unavailable', async () => {
  const w = worker(); await w.lifecycle('install');
  assert.match(await (await w.request('https://example.test/notatnik-md/','navigate')).text(), /<title>Notatnik MD/);
  assert.match(await (await w.request('https://example.test/notatnik-md/app.js')).text(), /function render/);
  assert.equal(w.entries.size, 14);
});
test('worker does not intercept sibling apps or external requests', async () => {
  const w = worker(); await w.lifecycle('install');
  assert.equal(await w.request('https://example.test/Resizer/','navigate'), undefined);
  assert.equal(await w.request('https://external.test/a.js'), undefined);
});
test('worker upgrades preserve caches belonging to other apps', async () => {
  const w = worker(); await w.lifecycle('activate');
  assert.deepEqual(w.removed,['notatnik-md-v1','notatnik-md-v2','notatnik-md-v3','notatnik-md-v4']);
});
