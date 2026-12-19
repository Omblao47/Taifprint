// طيف للطباعة: العمل دون إنترنت
// المرحلة 1: فتح التطبيق وعرض آخر بيانات محفوظة.
// المرحلة 2: حفظ عمليات الإنتاج دون إنترنت وإرسالها تلقائيًا عند عودة الاتصال.
const V = 'taif-offline-v1';
const SHELL = V + '-shell';
const DATA = V + '-data';
const SB_HOST = 'rierymzwgjdxccgfxitl.supabase.co';
const MODULES = ['home', 'production', 'orders', 'office', 'stock', 'archive', 'tasks', 'chiefhome', 'neworder', 'orderedit', 'reorder', 'share', 'jobtype', 'filmstock', 'paperadd', 'papercount', 'othermat', 'waicon', 'offline', 'autoprep', 'fault'];
const PRE = ['./', 'index.html', 'chief.html', 'app.js', 'core.js', 'logo.png', 'manifest.webmanifest', 'chief.webmanifest',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm', ...MODULES.map(m => m + '.js')];

// العمليات المسموح حفظها دون إنترنت (إنتاج فقط). غيرها يبقى بالإنترنت.
const Q_RPC = ['paper_auto_deduct', 'paper_add_remnants'];

const keyOf = url => (url.origin === self.location.origin ? url.origin + url.pathname : url.href);
const withTimeout = (p, ms) => new Promise((ok, no) => {
  const t = setTimeout(() => no(new Error('timeout')), ms);
  p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); });
});
// بيانات كل حساب تُحفظ منفصلة: لا يرى حساب بيانات حساب آخر دون إنترنت
const userOf = req => {
  try {
    const p = (req.headers.get('authorization') || '').split('.')[1];
    if (!p) return 'anon';
    return JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/'))).sub || 'anon';
  } catch (_) { return 'anon'; }
};

// ===== قائمة العمليات المنتظرة (IndexedDB) =====
const idb = () => new Promise((ok, no) => {
  const r = indexedDB.open('taif-offline', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('queue', { autoIncrement: true }); r.result.createObjectStore('failed', { autoIncrement: true }); };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
const idbAdd = async (store, v) => {
  const d = await idb();
  return new Promise((ok, no) => { const t = d.transaction(store, 'readwrite'); t.objectStore(store).add(v); t.oncomplete = () => ok(); t.onerror = () => no(t.error); });
};

// تعديل الصفوف المحفوظة محليًا ليرى المستخدم نتيجة عمله فورًا
function mutateRows(method, params, body, rows) {
  const eq = {};
  for (const [k, v] of Object.entries(params)) {
    if (['select', 'order', 'limit', 'offset', 'columns'].includes(k)) continue;
    if (!/^eq\./.test(v)) return false; // فلتر غير مدعوم: لا نغيّر شيئًا
    eq[k] = v.slice(3);
  }
  const keys = Object.keys(eq);
  const match = r => keys.length > 0 && keys.every(k => String(r[k]) === eq[k]);
  if (method === 'PATCH') { let ch = false; for (const r of rows) if (match(r)) { Object.assign(r, body); ch = true; } return ch; }
  if (method === 'DELETE') { const keep = rows.filter(r => !match(r)); const ch = keep.length !== rows.length; rows.length = 0; rows.push(...keep); return ch; }
  if (method === 'POST') { const add = Array.isArray(body) ? body : [body]; rows.push(...add); return add.length > 0; }
  return false;
}

async function applyToCache(rec) {
  try {
    const u = new URL(rec.url);
    const name = u.pathname.slice('/rest/v1/'.length);
    if (name.startsWith('rpc/')) return;
    let body = null;
    try { body = rec.body ? JSON.parse(rec.body) : null; } catch (_) { return; }
    const params = Object.fromEntries(u.searchParams.entries());
    const c = await caches.open(DATA);
    const prefix = 'https://offline.taif.local/' + rec.sub + '/';
    for (const k of await c.keys()) {
      if (!k.url.startsWith(prefix)) continue;
      const orig = new URL(decodeURIComponent(k.url.slice(prefix.length)));
      if (orig.pathname !== u.pathname) continue;
      const res = await c.match(k);
      if (!res) continue;
      let rows;
      try { rows = await res.clone().json(); } catch (_) { continue; }
      if (!Array.isArray(rows)) continue;
      if (mutateRows(rec.method, params, body, rows)) {
        const h = new Headers({ 'Content-Type': 'application/json' });
        const cr = res.headers.get('content-range');
        if (cr) h.set('Content-Range', cr);
        await c.put(k, new Response(JSON.stringify(rows), { status: 200, headers: h }));
      }
    }
  } catch (_) { /* لا نكسر العملية بسبب الذاكرة المحلية */ }
}

function queueable(req, url) {
  const name = url.pathname.slice('/rest/v1/'.length);
  if (/return=representation/.test(req.headers.get('prefer') || '')) return false; // نحتاج بيانات من الخادم: بالإنترنت فقط
  if (name.startsWith('rpc/')) return req.method === 'POST' && Q_RPC.includes(name.slice(4));
  if (name === 'order_item_stages' || name === 'orders' || name === 'order_items') return req.method === 'PATCH';
  if (name === 'stage_assignments' || name === 'stage_events') return req.method === 'POST' || req.method === 'DELETE';
  if (name === 'manager_messages') return req.method === 'POST' || req.method === 'PATCH';
  return false;
}

function syntheticFor(rec) {
  const name = new URL(rec.url).pathname.slice('/rest/v1/'.length);
  if (name.startsWith('rpc/')) {
    const body = name === 'rpc/paper_add_remnants' ? { skipped: true } : {};
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  return new Response(null, { status: 204 });
}

async function notify() {
  try { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ type: 'taif-queue' }); } catch (_) {}
}

async function apiWrite(req, url) {
  const copy = req.clone();
  try {
    return await fetch(req);
  } catch (err) {
    if (!queueable(copy, url)) return Response.error();
    const rec = { t: Date.now(), method: copy.method, url: copy.url, headers: [...copy.headers].filter(h => h[0].toLowerCase() !== 'authorization'), body: await copy.text(), sub: userOf(copy) };
    await idbAdd('queue', rec);
    await applyToCache(rec);
    notify();
    return syntheticFor(rec);
  }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await Promise.allSettled(PRE.map(async u => {
      const url = new URL(u, self.registration.scope);
      const r = await fetch(new Request(url, { cache: 'reload' }));
      if (r.ok) await c.put(keyOf(url), r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (!k.startsWith(V)) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function shellFirst(req, url) {
  const c = await caches.open(SHELL);
  const key = keyOf(url);
  try {
    const res = await withTimeout(fetch(req), 5000);
    if (res && (res.ok || res.type === 'opaque')) c.put(key, res.clone()).catch(() => {});
    return res;
  } catch (_) {
    const hit = await c.match(key);
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const idx = await c.match(keyOf(new URL('index.html', self.registration.scope)));
      if (idx) return idx;
    }
    return Response.error();
  }
}

async function apiFirst(req) {
  const c = await caches.open(DATA);
  const key = 'https://offline.taif.local/' + userOf(req) + '/' + encodeURIComponent(req.url);
  try {
    const res = await withTimeout(fetch(req), 8000);
    if (res.status === 200) c.put(key, res.clone()).catch(() => {});
    return res;
  } catch (_) {
    const hit = await c.match(key);
    return hit || Response.error();
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET') {
    // إعادة الإرسال من الصفحة تحمل هذه العلامة فتمرّ مباشرة ولا تُحفظ مرة ثانية
    if (url.hostname === SB_HOST && url.pathname.startsWith('/rest/v1/') && ['POST', 'PATCH', 'DELETE'].includes(req.method) && req.headers.get('x-client-info') !== 'taif-replay') {
      e.respondWith(apiWrite(req, url));
    }
    return;
  }
  if (url.hostname === SB_HOST) {
    if (url.pathname.startsWith('/rest/v1/')) e.respondWith(apiFirst(req));
    return;
  }
  if (url.origin === self.location.origin || /(^|\.)jsdelivr\.net$/.test(url.hostname) || /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(shellFirst(req, url));
  }
});
