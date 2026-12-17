// مخزون أفلام التغليف الحراري (لامع / مطفي) بالرولو
import { waBtn, waIcon, waHead, waFoot } from './waicon.js';
import { sb, S, t, $, esc, addText } from './core.js';
addText({
ar:{f_title:'أفلام التغليف الحراري',f_gloss:'لامع',f_matte:'مطفي',f_roll:'رولو',f_rolls:'رولو',f_width:'العرض (سم)',f_len:'طول الرولو (متر)',f_init:'عدد الرولوات الحالي',f_min:'الحد الأدنى (رولو)',f_add:'إضافة مقاس رولو',f_save:'حفظ',f_buy:'+ شراء',f_use:'− استهلاك',f_qty:'عدد الرولوات',f_note:'ملاحظة (اختياري)',f_ok:'تأكيد',f_cancel:'إلغاء',f_back:'رجوع',f_none:'لا توجد أقلام بعد، أضف أول مقاس',f_req:'أدخل العرض والطول',f_bad:'أدخل عدداً صحيحاً أكبر من صفر',f_short:'الرصيد لا يكفي',f_low:'تحت الحد الأدنى',f_wa:'طلب شراء عبر واتساب',f_hist:'السجل',f_hnone:'لا توجد حركات',f_close:'إغلاق',f_editmin:'الحد الأدنى',f_dup:'هذا المقاس موجود مسبقاً',f_k_purchase:'شراء',f_k_use:'استهلاك',f_k_adjust:'تصحيح',f_orderh:'طلب شراء أفلام تغليف'},
fr:{f_title:'Films de pelliculage',f_gloss:'Brillant',f_matte:'Mat',f_roll:'rouleau',f_rolls:'rouleaux',f_width:'Largeur (cm)',f_len:'Longueur du rouleau (m)',f_init:'Rouleaux actuels',f_min:'Minimum (rouleaux)',f_add:'Ajouter un format de rouleau',f_save:'Enregistrer',f_buy:'+ Achat',f_use:'− Consommation',f_qty:'Nombre de rouleaux',f_note:'Remarque (facultatif)',f_ok:'Confirmer',f_cancel:'Annuler',f_back:'Retour',f_none:'Aucun film, ajoutez le premier format',f_req:'Saisissez largeur et longueur',f_bad:'Entier supérieur à zéro',f_short:'Stock insuffisant',f_low:'Sous le minimum',f_wa:'Commande WhatsApp',f_hist:'Historique',f_hnone:'Aucun mouvement',f_close:'Fermer',f_editmin:'Minimum',f_dup:'Ce format existe déjà',f_k_purchase:'Achat',f_k_use:'Consommation',f_k_adjust:'Correction',f_orderh:'Commande de films de pelliculage'}});

export async function render(m, back) {
  const bid = S.profile.branch_id, canW = ['manager', 'storekeeper'].includes(S.profile.role);
  const { data, error } = await sb.from('film_items').select('*').eq('active', true).order('finish').order('width_cm');
  if (error) throw error;
  const items = data || [];
  const fl = f => (f === 'gloss' ? t('f_gloss') : t('f_matte'));
  const lab = i => `${fl(i.finish)} · ${Number(i.width_cm)} cm × ${Number(i.length_m)} m`;
  const lows = items.filter(i => i.rolls_on_hand <= i.min_rolls && i.min_rolls > 0);

  const card = i => `<div class="card f"><div class="row" style="border:0;padding:0"><b>${esc(lab(i))}</b><span class="badge ${i.rolls_on_hand <= i.min_rolls && i.min_rolls > 0 ? 'late' : ''}">${i.rolls_on_hand} ${t('f_rolls')}</span></div>
    <small style="color:var(--mute)">${t('f_min')}: ${i.min_rolls}</small>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${canW ? `<button class="btn" data-buy="${i.id}" style="min-height:44px">${t('f_buy')}</button><button class="btn out" data-use="${i.id}" style="min-height:44px">${t('f_use')}</button><button class="btn out" data-min="${i.id}" style="min-height:44px">${t('f_editmin')}</button>` : ''}<button class="btn out" data-h="${i.id}" style="min-height:44px">📜 ${t('f_hist')}</button></div></div>`;

  const sec = f => { const l = items.filter(i => i.finish === f); return l.length ? `<h3>${fl(f)}</h3>${l.map(card).join('')}` : ''; };

  m.innerHTML = `<h2>${t('f_title')}</h2><div class="f">
  ${lows.length ? `<div class="card" role="alert" style="border:2px solid #C62828;color:#C62828;box-shadow:none"><b>⚠ ${lows.length} ${t('f_low')}</b>${canW ? `${waBtn('id="fw"')}` : ''}</div>` : ''}
  ${canW ? `<button class="btn" id="fa">${t('f_add')}</button>` : ''}
  <div id="fm" class="f"></div>
  ${items.length ? sec('gloss') + sec('matte') : `<div class="muted">${t('f_none')}</div>`}
  <button class="btn out" id="fb">${t('f_back')}</button></div>`;
  $('#fb').onclick = back;

  const dlg = html => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:70;padding:16px'; d.innerHTML = `<div class="card f" style="width:100%;max-width:440px;max-height:85vh;overflow:auto">${html}</div>`; document.body.appendChild(d); return d; };

  if ($('#fw')) $('#fw').onclick = () => {
    const lines = lows.map(i => `${i.finish === 'matte' ? '🌫️' : '✨'} *${lab(i)}*\n   📉 ${i.rolls_on_hand} / min ${i.min_rolls} ${t('f_rolls')}\n   ➕ ${Math.max(1, i.min_rolls * 2 - i.rolls_on_hand)} ${t('f_rolls')}`);
    window.open('https://wa.me/?text=' + encodeURIComponent([waHead(`🎞️ *${t('f_orderh')}*`), lines.join('\n'), waFoot()].join('\n')), '_blank');
  };

  if ($('#fa')) $('#fa').onclick = () => {
    const d = dlg(`<b>${t('f_add')}</b>
      <select id="a_f"><option value="gloss">${t('f_gloss')}</option><option value="matte">${t('f_matte')}</option></select>
      <input id="a_w" type="number" inputmode="decimal" step="any" min="0" placeholder="${t('f_width')}">
      <input id="a_l" type="number" inputmode="decimal" step="any" min="0" placeholder="${t('f_len')}">
      <input id="a_i" type="number" inputmode="numeric" min="0" step="1" placeholder="${t('f_init')}">
      <input id="a_m" type="number" inputmode="numeric" min="0" step="1" placeholder="${t('f_min')}">
      <div class="err" id="a_e" role="alert"></div><button class="btn" id="a_s">${t('f_save')}</button><button class="btn out" id="a_c">${t('f_cancel')}</button>`);
    d.querySelector('#a_c').onclick = () => d.remove();
    d.querySelector('#a_s').onclick = async () => {
      const e = d.querySelector('#a_e'), w = Number(d.querySelector('#a_w').value), l = Number(d.querySelector('#a_l').value), ini = Math.floor(Number(d.querySelector('#a_i').value || 0)), mn = Math.floor(Number(d.querySelector('#a_m').value || 0));
      if (!(w > 0 && l > 0)) return (e.textContent = t('f_req'));
      const b = d.querySelector('#a_s'); b.disabled = true;
      const r = await sb.from('film_items').insert({ branch_id: bid, finish: d.querySelector('#a_f').value, width_cm: w, length_m: l, min_rolls: mn }).select('id').single();
      if (r.error) { e.textContent = /duplicate|unique/i.test(r.error.message) ? t('f_dup') : t('err') + ': ' + r.error.message; b.disabled = false; return; }
      if (ini > 0) { const mv = await sb.from('film_movements').insert({ branch_id: bid, film_item_id: r.data.id, kind: 'purchase', rolls: ini, note: 'initial' }); if (mv.error) { e.textContent = t('err') + ': ' + mv.error.message; b.disabled = false; return; } }
      d.remove(); render(m, back);
    };
  };

  const move = (id, sign) => {
    const it = items.find(x => x.id === id);
    const d = dlg(`<b>${esc(lab(it))}</b><input id="m_q" type="number" inputmode="numeric" min="1" step="1" placeholder="${t('f_qty')}"><input id="m_n" placeholder="${t('f_note')}"><div class="err" id="m_e" role="alert"></div><button class="btn" id="m_s">${t('f_ok')}</button><button class="btn out" id="m_c">${t('f_cancel')}</button>`);
    d.querySelector('#m_c').onclick = () => d.remove();
    d.querySelector('#m_s').onclick = async () => {
      const e = d.querySelector('#m_e'), q = Number(d.querySelector('#m_q').value);
      if (!Number.isInteger(q) || q <= 0) return (e.textContent = t('f_bad'));
      const b = d.querySelector('#m_s'); b.disabled = true;
      const r = await sb.from('film_movements').insert({ branch_id: bid, film_item_id: id, kind: sign > 0 ? 'purchase' : 'use', rolls: sign * q, note: d.querySelector('#m_n').value.trim() || null });
      if (r.error) { e.textContent = /insufficient film/i.test(r.error.message) ? t('f_short') : t('err') + ': ' + r.error.message; b.disabled = false; return; }
      d.remove(); render(m, back);
    };
  };
  m.querySelectorAll('[data-buy]').forEach(b => (b.onclick = () => move(b.dataset.buy, 1)));
  m.querySelectorAll('[data-use]').forEach(b => (b.onclick = () => move(b.dataset.use, -1)));

  m.querySelectorAll('[data-min]').forEach(b => (b.onclick = () => {
    const it = items.find(x => x.id === b.dataset.min);
    const d = dlg(`<b>${esc(lab(it))}</b><input id="n_v" type="number" inputmode="numeric" min="0" step="1" value="${it.min_rolls}"><div class="err" id="n_e" role="alert"></div><button class="btn" id="n_s">${t('f_save')}</button><button class="btn out" id="n_c">${t('f_cancel')}</button>`);
    d.querySelector('#n_c').onclick = () => d.remove();
    d.querySelector('#n_s').onclick = async () => {
      const v = Math.floor(Number(d.querySelector('#n_v').value));
      if (!(v >= 0)) return (d.querySelector('#n_e').textContent = t('f_bad'));
      const r = await sb.from('film_items').update({ min_rolls: v }).eq('id', it.id);
      if (r.error) return (d.querySelector('#n_e').textContent = t('err') + ': ' + r.error.message);
      d.remove(); render(m, back);
    };
  }));

  m.querySelectorAll('[data-h]').forEach(b => (b.onclick = async () => {
    const it = items.find(x => x.id === b.dataset.h);
    const d = dlg(`<b>${esc(lab(it))}</b><div id="h_b" class="muted">…</div><button class="btn out" id="h_x">${t('f_close')}</button>`);
    d.querySelector('#h_x').onclick = () => d.remove();
    const r = await sb.from('film_movements').select('kind,rolls,note,created_at').eq('film_item_id', it.id).order('created_at', { ascending: false }).limit(40);
    const box = d.querySelector('#h_b');
    if (r.error) { box.textContent = t('err') + ': ' + r.error.message; return; }
    box.className = '';
    box.innerHTML = (r.data || []).map(x => `<div class="row"><span>${t('f_k_' + x.kind)}<br><small style="color:var(--mute)">${esc(String(x.created_at).slice(0, 16).replace('T', ' '))}${x.note ? ' · ' + esc(x.note) : ''}</small></span><b style="color:${x.rolls < 0 ? '#C62828' : '#1B7F3B'}">${x.rolls > 0 ? '+' : ''}${x.rolls}</b></div>`).join('') || `<div class="muted">${t('f_hnone')}</div>`;
  }));
}
