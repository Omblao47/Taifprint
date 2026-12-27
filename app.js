// رقم النسخة: ارفعه عند كل تحديث للملفات ليصل التغيير إلى الجميع
const APP_VER = '20261227c';
const CHIEF = window.TAIF_MODE === 'chief';
// مسؤول الإنتاج: الرئيسية + الإنتاج + المخزون (بدون الطلبات)
const navOf = role => (role === 'production_manager' ? ['home', 'production', 'stock'] : NAV[role]);
import { sb, S, t, $, esc, NAV, ic } from './core.js';
import('./anim.js?v=' + APP_VER).catch(() => {});
{ const sp = document.createElement('style'); sp.textContent = '@media (min-width:900px){main{padding-bottom:calc(120px + env(safe-area-inset-bottom))!important}}'; document.head.appendChild(sp); }

function applyLang() {
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
}

function flip(fn) {
  S.lang = S.lang === 'ar' ? 'fr' : 'ar';
  localStorage.setItem('lang', S.lang);
  fn();
}

export function openTab(nextTab, filterKey = '') {
  if (!nextTab) return;
  if (S.tab && S.tab !== nextTab) {
    S.history.push({ tab: S.tab, filter: S.homeFilter || '' });
  }
  S.tab = nextTab;
  S.homeFilter = filterKey;
  syncNav();
  tab();
}

export function goBack() {
  if (!S.history.length) return;
  const prev = S.history.pop();
  S.tab = prev.tab;
  S.homeFilter = prev.filter || '';
  syncNav();
  tab();
}

function syncNav() {
  document.body.dataset.tab = S.tab || 'login';
  const sec = $('#sec');
  if (sec) {
    sec.textContent = t(S.tab);
    sec.style.animation = 'none';
    void sec.offsetWidth;
    sec.style.animation = '';
  }
  document.querySelectorAll('.nav [data-tab]').forEach(b => {
    b.classList.toggle('on', b.dataset.tab === S.tab);
  });
  const backBtn = $('#bk');
  if (backBtn) {
    backBtn.style.display = S.history.length ? '' : 'none';
    backBtn.textContent = S.lang === 'ar' ? '← رجوع' : '← Retour';
  }
}

function login(msg = '') {
  applyLang();
  document.body.dataset.tab = 'login';
  S.history = [];
  S.homeFilter = '';
  $('#app').innerHTML = `
    <form class="login" id="lf">
      <h1>${CHIEF ? (S.lang === 'ar' ? 'طيف للإنتاج' : 'TAIF PRODUCTION') : 'TAIF PRINT ERP'}</h1>
      ${CHIEF && window.TAIF_EMAIL ? `<input id="em" type="hidden" value="${esc(window.TAIF_EMAIL)}" autocomplete="username">` : `<input id="em" type="email" autocomplete="username" placeholder="${t('email')}" required>`}
      <div style="position:relative"><input id="pw" type="password" autocomplete="current-password" placeholder="${t('password')}" required style="width:100%;padding-inline-end:56px"><button type="button" id="pwv" aria-label="show password" style="position:absolute;inset-inline-end:6px;top:50%;transform:translateY(-50%);min-height:44px;min-width:44px;border:0;background:transparent;font-size:22px;cursor:pointer">👁</button></div>
      <div class="err" id="er" role="alert">${esc(msg)}</div>
      <button class="btn" type="submit">${t('login')}</button>
      <button class="ghost" type="button" id="lg" style="color:#12305F;border-color:#C9D6EE">${S.lang === 'ar' ? 'Français' : 'العربية'}</button>
    </form>
  `;
  $('#lg').onclick = () => flip(login);
  $('#pwv').onclick = () => { const p = $('#pw'), show = p.type === 'password'; p.type = show ? 'text' : 'password'; $('#pwv').textContent = show ? '🙈' : '👁'; };
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    const { error } = await sb.auth.signInWithPassword({
      email: $('#em').value.trim(),
      password: $('#pw').value
    });
    if (error) {
      $('#er').textContent = t('loginErr');
      return;
    }
    boot();
  };
}

async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return login();
  const { data: p } = await sb.from('profiles').select('*').eq('user_id', session.user.id).maybeSingle();
  if (!p || !p.active || !NAV[p.role]) {
    await sb.auth.signOut();
    return login(t('noProfile'));
  }
  S.profile = p;
  if (!localStorage.getItem('lang')) S.lang = p.language || 'ar';
  const { data: b } = await sb.from('branches').select('name').eq('id', p.branch_id).maybeSingle();
  S.branch = b?.name || '';
  S.history = [];
  S.homeFilter = '';
  S.tab = navOf(p.role)[0];
  shell();
}

function shell() {
  applyLang();
  const p = S.profile;
  const backLabel = S.lang === 'ar' ? '← رجوع' : '← Retour';
  $('#app').innerHTML = `
    <header class="top">
      <div class="t">
        <small>${t('hello')}، ${esc(p.full_name)} · ${esc(t('role')[p.role])}</small>
        <b>TAIF PRINT</b>
        ${S.branch ? `<small>${esc(S.branch)}</small>` : ''}
      </div>
      <button class="ghost" id="bk" style="${S.history.length ? '' : 'display:none'}">${backLabel}</button>
      <button class="ghost" id="lg" aria-label="language">${S.lang === 'ar' ? 'FR' : 'AR'}</button>
      <button class="ghost" id="lo" aria-label="${t('logout')}">${t('logout')}</button>
    </header>
    <div class="sec" id="sec"></div>
    <main id="main"></main>
    <nav class="nav">
      ${navOf(p.role).map(k => `<button data-tab="${k}" class="${k === S.tab ? 'on' : ''}">${ic(k)}${t(k)}</button>`).join('')}
    </nav>
  `;
  $('#bk').onclick = () => goBack();
  syncNav();
  $('#lg').onclick = () => flip(shell);
  $('#lo').onclick = async () => {
    await sb.auth.signOut();
    login();
  };
  document.querySelectorAll('.nav [data-tab]').forEach(b => {
    b.onclick = () => openTab(b.dataset.tab, '');
  });
  tab();
}

let tabSeq = 0;
async function tab() {
  const m = $('#main');
  const my = ++tabSeq;
  m.innerHTML = `<div class="muted">${t('loading')}</div>`;
  const timer = setTimeout(() => {
    if (my === tabSeq && m.querySelector('.muted') && m.textContent.includes(t('loading'))) {
      m.innerHTML = `<div class="err" style="direction:ltr;text-align:left">Timeout (12s) in: ${esc(S.tab)}<br>Supabase did not answer or a file is stuck. Send a screenshot of this to support.</div>`;
    }
  }, 12000);
  try {
    const file = S.tab === 'home' && S.profile?.role === 'production_manager' ? 'chiefhome' : S.tab;
    const mod = await import(`./${file}.js?v=${APP_VER}`);
    await mod.render(m);
  } catch (e) {
    console.error(e);
    const missing = /dynamically imported|Failed to fetch|Importing a module/i.test(String(e.message));
    m.innerHTML = `<div class="err" style="direction:ltr;text-align:left">${esc(S.tab)}: ${esc(e.message || e)}</div><div class="muted">${t(missing ? 'soon' : 'err')}</div>`;
  } finally {
    clearTimeout(timer);
  }
}

import('./offline.js?v=' + APP_VER).catch(() => {});
boot();
