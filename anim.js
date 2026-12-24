// حركات خفيفة لتطبيق طيف: CSS + مراقب DOM واحد. لا مكتبات ولا تأثير على البيانات.
(function () {
  if (window.__taifAnim) return; window.__taifAnim = 1;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = `
@keyframes ta-rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@keyframes ta-pop{0%{opacity:0;transform:scale(.6)}60%{opacity:1;transform:scale(1.08)}100%{transform:scale(1)}}
@keyframes ta-fade{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:none}}
@keyframes ta-dot{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes ta-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-9px)}40%{transform:translateX(9px)}60%{transform:translateX(-6px)}80%{transform:translateX(6px)}}
@keyframes ta-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes ta-slide{from{opacity:0;transform:translateX(var(--ta-dx,24px))}to{opacity:1;transform:none}}
@keyframes ta-out{to{opacity:0;transform:scale(.96)}}
@keyframes ta-ripple{from{transform:scale(0);opacity:.35}to{transform:scale(1);opacity:0}}
@keyframes ta-draw{to{stroke-dashoffset:0}}
@keyframes ta-paper{0%{transform:translateX(-120%)}100%{transform:translateX(220%)}}
@keyframes ta-pulse{0%{box-shadow:0 0 0 0 rgba(245,168,0,.55)}100%{box-shadow:0 0 0 14px rgba(245,168,0,0)}}
.login{animation:ta-rise .7s .35s cubic-bezier(.2,.8,.2,1) both}
.login h1{animation:ta-fade .6s both}
.ta-dots{display:flex;justify-content:center;gap:7px;margin:0 0 2px}
.ta-dots i{width:11px;height:11px;border-radius:50%;display:block;animation:ta-dot 1.5s ease-in-out infinite}
.ta-shake{animation:ta-shake .45s}
.ta-in{animation:ta-in .38s cubic-bezier(.2,.8,.2,1) both}
.ta-pop{animation:ta-pop .45s cubic-bezier(.2,.8,.2,1) both}
.ta-slide{animation:ta-slide .28s ease-out both}
.ta-out{animation:ta-out .22s ease-in forwards;pointer-events:none}
.ta-pulse{animation:ta-pulse 1.1s ease-out 1}
.btn,.ghost,.nav button,button.card{position:relative;overflow:hidden}
.btn:active,.ghost:active,.nav button:active{transform:scale(.96)}
.ta-rp{position:absolute;border-radius:50%;background:currentColor;pointer-events:none;animation:ta-ripple .5s ease-out forwards}
.ta-ok{display:inline-block;vertical-align:middle;margin-inline-end:8px}
.ta-ok circle{fill:rgba(22,163,74,.15);stroke:#16A34A;stroke-width:1.5}
.ta-ok path{fill:none;stroke:#16A34A;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:30;stroke-dashoffset:30;animation:ta-draw .4s .2s forwards}
.ta-load{position:relative;height:34px;width:130px;margin:0 auto 8px;border-bottom:3px solid var(--line,#DDE3EC);overflow:hidden}
.ta-load i{position:absolute;bottom:3px;left:0;width:34px;height:24px;border-radius:3px;background:#fff;border:1.5px solid var(--accent,#009FE3);animation:ta-paper 1.2s ease-in-out infinite}
.ta-load i::after{content:"";position:absolute;left:6px;right:6px;top:7px;height:3px;border-radius:2px;background:var(--accent,#009FE3);box-shadow:0 6px 0 var(--accent,#009FE3)}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  if (reduce) return;

  const LOAD = /جارٍ التحميل|Chargement/;
  const OKSVG = '<svg class="ta-ok" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12"/><path d="M7 13.5l4 4 8-9"/></svg>';

  function countUp(el) {
    const txt = el.textContent.trim();
    if (!/^\d{1,6}$/.test(txt) || el.dataset.taC) return;
    const to = +txt; if (to < 2) return;
    el.dataset.taC = 1; const t0 = performance.now(), d = 650;
    (function f(now) {
      const p = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(to * e));
      if (p < 1) requestAnimationFrame(f); else el.textContent = String(to);
    })(t0);
  }

  function stagger(list) {
    let i = 0;
    for (const n of list) {
      if (i >= 10) break;
      n.classList.add('ta-in'); n.style.animationDelay = (i * 45) + 'ms'; i++;
    }
  }

  function decorateLogin(root) {
    const h = root.querySelector && root.querySelector('.login h1');
    if (h && !root.querySelector('.ta-dots')) {
      const d = document.createElement('div'); d.className = 'ta-dots';
      ['#00AEEF', '#EC008C', '#F7D117', '#444'].forEach((c, k) => { const i = document.createElement('i'); i.style.background = c; i.style.animationDelay = (k * 0.15) + 's'; d.appendChild(i); });
      h.parentNode.insertBefore(d, h);
    }
  }

  function onAdded(n) {
    if (n.nodeType !== 1) return;
    if (n.matches('.login') || n.querySelector('.login')) decorateLogin(n.matches('.login') ? n.parentNode : n);
    if (n.id === 'main' || n.closest('#main') === null) return;
    n.querySelectorAll && n.querySelectorAll('.num').forEach(countUp);
    if (n.matches('.num')) countUp(n);
    if (n.matches('[role=status]') && !n.dataset.taOk) { n.dataset.taOk = 1; n.classList.add('ta-pop'); n.insertAdjacentHTML('afterbegin', OKSVG); }
    if (n.matches('.muted') && LOAD.test(n.textContent) && !n.querySelector('.ta-load')) n.insertAdjacentHTML('afterbegin', '<div class="ta-load"><i></i></div>');
  }

  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'attributes') {
        if (m.target.classList && m.target.classList.contains('err') && m.target.textContent.trim()) { }
        continue;
      }
      if (m.target.id === 'main') {
        const kids = [...m.target.children].filter(x => !x.classList.contains('muted'));
        if (kids.length) stagger(kids);
      }
      if (m.target.id === 'app') { const lg = m.target.querySelector('.login'); if (lg) decorateLogin(m.target); }
      m.addedNodes.forEach(onAdded);
      if (m.target.classList && m.target.classList.contains('err') && m.target.textContent.trim()) {
        const f = m.target.closest('form,.card'); if (f) { f.classList.remove('ta-shake'); void f.offsetWidth; f.classList.add('ta-shake'); }
      }
    }
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });

  // الانتقال بين التبويبات: انزلاق من جهة الاتجاه
  let last = document.body.dataset.tab;
  new MutationObserver(() => {
    const cur = document.body.dataset.tab; if (cur === last) return; last = cur;
    const dx = document.documentElement.dir === 'rtl' ? '-24px' : '24px';
    const m = document.getElementById('main'); if (!m) return;
    m.style.setProperty('--ta-dx', dx); m.classList.remove('ta-slide'); void m.offsetWidth; m.classList.add('ta-slide');
    const nb = document.querySelector('.nav .on svg'); if (nb) { nb.classList.remove('ta-pop'); void nb.getBoundingClientRect(); nb.classList.add('ta-pop'); }
  }).observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });

  // تموّج عند الضغط على الأزرار
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('.btn,.ghost,.nav button');
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 1.6, o = document.createElement('span');
    o.className = 'ta-rp'; o.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    b.appendChild(o); setTimeout(() => o.remove(), 520);
  }, { passive: true });

  // حذف سطر/بطاقة: تختفي بنعومة قبل الإزالة (تُستعمل لاحقاً: window.taifOut(el))
  window.taifOut = el => new Promise(res => { el.classList.add('ta-out'); setTimeout(res, 230); });
  // تنبيه نبضة واحدة (مثلاً مخزون منخفض): window.taifPulse(el)
  window.taifPulse = el => { el.classList.remove('ta-pulse'); void el.offsetWidth; el.classList.add('ta-pulse'); };
})();
