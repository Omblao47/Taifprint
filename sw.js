// طيف للطباعة: العمل دون إنترنت (المرحلة 1)
// فتح التطبيق دون إنترنت وعرض آخر بيانات محفوظة للقراءة. الكتابة تبقى بالإنترنت حاليًا.
const V = 'taif-offline-v1';
const SHELL = V + '-shell';
const DATA = V + '-data';
const SB_HOST = 'rierymzwgjdxccgfxitl.supabase.co';
const MODULES = ['home', 'production', 'orders', 'office', 'stock', 'archive', 'tasks', 'chiefhome', 'neworder', 'orderedit', 'reorder', 'share', 'jobtype', 'filmstock', 'paperadd', 'papercount', 'othermat', 'waicon', 'offline'];
const PRE = ['./', 'index.html', 'chief.html', 'app.js', 'core.js', 'logo.png', 'manifest.webmanifest', 'chief.webmanifest',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm', ...MODULES.map(m => m + '.js')];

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
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === SB_HOST) {
    if (url.pathname.startsWith('/rest/v1/')) e.respondWith(apiFirst(req));
    return;
  }
  if (url.origin === self.location.origin || /(^|\.)jsdelivr\.net$/.test(url.hostname) || /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(shellFirst(req, url));
  }
});
