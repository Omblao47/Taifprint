// شريط حالة الاتصال + إرسال العمليات المحفوظة تلقائيًا عند عودة الإنترنت
import { sb, S } from './core.js';

const AR = S.lang !== 'fr';
const L = () => (document.documentElement.lang === 'fr' ? 'fr' : 'ar');
const TXT = {
  ar: {
    off: '📴 بدون إنترنت: تُعرض آخر بيانات محفوظة. تحديث مراحل الإنتاج يُحفظ ويُرسَل لاحقًا',
    q: n => `📤 ${n} عملية محفوظة، تُرسَل تلقائيًا عند عودة الإنترنت`,
    ok: n => `✅ تمت مزامنة ${n} عملية`,
    bad: n => `⚠ تعذّر إرسال ${n} عملية، اضغط للتفاصيل`,
    title: 'عمليات لم تُقبل من الخادم',
    clear: 'تم، احذف القائمة',
    close: 'إغلاق'
  },
  fr: {
    off: '📴 Hors ligne : dernières données affichées. Les mises à jour de production sont enregistrées puis envoyées plus tard',
    q: n => `📤 ${n} opération(s) enregistrée(s), envoi automatique au retour d’Internet`,
    ok: n => `✅ ${n} opération(s) synchronisée(s)`,
    bad: n => `⚠ ${n} opération(s) refusée(s), touchez pour les détails`,
    title: 'Opérations refusées par le serveur',
    clear: 'Compris, vider la liste',
    close: 'Fermer'
  }
};

// ===== IndexedDB (نفس قاعدة sw.js) =====
const idb = () => new Promise((ok, no) => {
  const r = indexedDB.open('taif-offline', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('queue', { autoIncrement: true }); r.result.createObjectStore('failed', { autoIncrement: true }); };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
const run = async (store, mode, fn) => {
  const d = await idb();
  return new Promise((ok, no) => {
    const t = d.transaction(store, mode);
    const r = fn(t.objectStore(store));
    t.oncomplete = () => ok(r && r.result);
    t.onerror = () => no(t.error);
  });
};
const count = s => run(s, 'readonly', o => o.count());
const add = (s, v) => run(s, 'readwrite', o => o.add(v));
const del = (s, k) => run(s, 'readwrite', o => o.delete(k));
const clear = s => run(s, 'readwrite', o => o.clear());
const all = s => run(s, 'readonly', o => o.getAll());
const first = async s => {
  const d = await idb();
  return new Promise((ok, no) => {
    const r = d.transaction(s).objectStore(s).openCursor();
    r.onsuccess = () => ok(r.result ? { key: r.result.key, value: r.result.value } : null);
    r.onerror = () => no(r.error);
  });
};

// ===== الشريط =====
let bar = null, spacer = null, flash = '', flashTimer = null;
const ensure = () => {
  if (bar) return;
  spacer = document.createElement('div');
  bar = document.createElement('div');
  bar.setAttribute('role', 'status');
  bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:200;color:#0B0D12;padding:7px 12px;text-align:center;font-weight:800;font-size:14.5px;line-height:1.4;box-shadow:0 2px 8px rgba(0,0,0,.2)';
  document.body.prepend(spacer);
  document.body.appendChild(bar);
};
const drop = () => { if (bar) { bar.remove(); spacer.remove(); bar = null; spacer = null; } };

async function refresh() {
  const tx = TXT[L()];
  let nq = 0, nf = 0;
  try { nq = await count('queue'); nf = await count('failed'); } catch (_) {}
  const lines = [];
  let bg = '#FACC15';
  if (flash) { lines.push(flash); bg = '#86EFAC'; }
  if (nq > 0) lines.push(tx.q(nq));
  else if (!navigator.onLine && !flash) lines.push(tx.off);
  if (nf > 0) { lines.push(null); bg = '#FCA5A5'; }
  if (!lines.length) return drop();
  ensure();
  bar.style.background = bg;
  bar.textContent = '';
  for (const ln of lines) {
    const d = document.createElement('div');
    if (ln === null) { d.textContent = tx.bad(nf); d.style.cursor = 'pointer'; d.onclick = showFailed; } else d.textContent = ln;
    bar.appendChild(d);
  }
  spacer.style.height = bar.offsetHeight + 'px';
}

async function showFailed() {
  const tx = TXT[L()];
  const rows = await all('failed');
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:300;padding:16px';
  const box = document.createElement('div');
  box.className = 'card f';
  box.style.cssText = 'width:100%;max-width:440px;max-height:85vh;overflow:auto;border:2px solid #C62828';
  const h = document.createElement('b'); h.textContent = tx.title; box.appendChild(h);
  rows.forEach(r => {
    const p = document.createElement('div');
    p.style.cssText = 'padding:8px 0;border-bottom:1px solid #DDE3EC;direction:ltr;text-align:left;font-size:14px;word-break:break-word';
    p.textContent = `${r.method} ${new URL(r.url).pathname.replace('/rest/v1/', '')} → ${r.status}: ${r.error || ''}`;
    box.appendChild(p);
  });
  const b1 = document.createElement('button'); b1.className = 'btn'; b1.textContent = tx.clear;
  b1.onclick = async () => { await clear('failed'); d.remove(); refresh(); };
  const b2 = document.createElement('button'); b2.className = 'btn out'; b2.textContent = tx.close;
  b2.onclick = () => d.remove();
  box.append(b1, b2); d.appendChild(box); document.body.appendChild(d);
}

// ===== إعادة الإرسال بالترتيب =====
let busy = false;
async function replay() {
  if (busy) return;
  busy = true;
  let n = 0;
  try {
    for (;;) {
      const it = await first('queue');
      if (!it) break;
      const { data: { session } } = await sb.auth.getSession();
      if (!session) break;
      const r = it.value;
      const headers = Object.fromEntries(r.headers);
      headers.Authorization = 'Bearer ' + session.access_token;
      headers['X-Client-Info'] = 'taif-replay';
      let res;
      try { res = await fetch(r.url, { method: r.method, headers, body: r.body || undefined }); } catch (_) { break; }
      if (res.ok) { await del('queue', it.key); n++; continue; }
      let msg = '';
      try { msg = (await res.text()).slice(0, 300); } catch (_) {}
      await add('failed', { ...r, status: res.status, error: msg });
      await del('queue', it.key);
    }
  } catch (e) { console.warn('replay', e); } finally { busy = false; }
  if (n > 0) {
    flash = TXT[L()].ok(n);
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { flash = ''; refresh(); }, 4500);
    // تحديث الشاشة الحالية لتظهر البيانات من الخادم
    try { if (!document.querySelector('[style*="position:fixed"][style*="z-index:50"],[style*="position:fixed"][style*="z-index:60"],[style*="position:fixed"][style*="z-index:70"]')) document.querySelector('.nav button.on')?.click(); } catch (_) {}
  }
  refresh();
}

const tick = async () => { try { if (await count('queue')) await replay(); } catch (_) {} refresh(); };
window.addEventListener('online', tick);
window.addEventListener('offline', refresh);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.type === 'taif-queue') refresh(); });
setInterval(tick, 20000);
tick();
refresh();
