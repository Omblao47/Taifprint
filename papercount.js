// جرد المخزون: عدّ فعلي لكل صنف، ثم تأكيد يصحّح الفروق كحركات «جرد» لا تُمسح
import { sb, S, t, $, esc, addText } from './core.js';
addText({
ar:{c_title:'جرد المخزون',c_hint:'اكتب العدد الفعلي للأصناف التي عددتها فقط. ما تتركه فارغاً لا يتغيّر.',c_sys:'في النظام',c_cnt:'العدد الفعلي',c_search:'ابحث بالنوع أو الوزن أو المقاس',c_note:'ملاحظة الجرد (اختياري)',c_review:'مراجعة الفروق',c_confirm:'تأكيد الجرد وتصحيح المخزون',c_none:'لم تُدخل أي عدد',c_nodiff:'كل الأعداد مطابقة للنظام، لا يوجد ما يُصحَّح',c_diff:'الفروق',c_reason:'سبب الفرق (مطلوب)',c_defr:'جرد فعلي',c_needr:'اكتب سبب الفرق لكل صنف',c_back:'رجوع',c_done:'تم الجرد وصُحّح المخزون',c_sh:'ورقة',c_bad:'عدد غير صحيح'},
fr:{c_title:'Inventaire du stock',c_hint:'Saisissez le nombre réel seulement pour les articles comptés. Les champs vides ne changent pas.',c_sys:'Système',c_cnt:'Compté',c_search:'Rechercher par type, grammage ou format',c_note:'Note d’inventaire (facultatif)',c_review:'Vérifier les écarts',c_confirm:'Confirmer et corriger le stock',c_none:'Aucune quantité saisie',c_nodiff:'Tout correspond, rien à corriger',c_diff:'Écarts',c_reason:'Motif de l’écart (obligatoire)',c_defr:'Inventaire réel',c_needr:'Indiquez le motif de chaque écart',c_back:'Retour',c_done:'Inventaire terminé, stock corrigé',c_sh:'feuilles',c_bad:'Nombre invalide'}});

export async function render(m, back) {
  const { data, error } = await sb.from('paper_stock_view').select('id,name_ar,name_fr,gsm,width_cm,length_cm,sheets_on_hand').eq('active', true).order('name_ar').order('gsm');
  if (error) throw error;
  const items = data || [];
  const nm = i => (S.lang === 'ar' ? i.name_ar : i.name_fr);
  const lab = i => `${nm(i)} · ${i.gsm} g · ${Number(i.width_cm)}×${Number(i.length_cm)}`;
  const vals = {}, reasons = {};
  let q = '', stage = 'edit';

  const row = i => `<div class="card f" data-row="${i.id}"><div class="row" style="border:0;padding:0"><b>${esc(lab(i))}</b><span class="badge ${i.sheets_on_hand < 0 ? 'late' : ''}">${t('c_sys')}: ${i.sheets_on_hand}</span></div>
    <input data-c="${i.id}" type="number" inputmode="numeric" step="1" placeholder="${t('c_cnt')}" value="${vals[i.id] ?? ''}" style="min-height:52px;font-size:18px"></div>`;

  let cT = null, cG = null;
  const nTyped = list => list.filter(i => vals[i.id] !== undefined && vals[i.id] !== '').length;
  const navBtn = (lbl, sub, attr) => `<button type="button" class="btn out" ${attr} style="min-height:56px;display:flex;justify-content:space-between;width:100%"><b>${esc(lbl)}</b><span>${sub}</span></button>`;

  function draw() {
    const ql = q.trim().toLowerCase();
    const box = $('#cl');
    let html = '';
    if (ql) {
      html = items.filter(i => `${i.name_ar} ${i.name_fr || ''} ${i.gsm} ${Number(i.width_cm)}x${Number(i.length_cm)} ${Number(i.width_cm)}×${Number(i.length_cm)}`.toLowerCase().includes(ql)).map(row).join('') || `<div class="muted">—</div>`;
    } else if (!cT) {
      const types = [...new Set(items.map(nm))];
      html = types.map(n => { const l = items.filter(i => nm(i) === n), k = nTyped(l); return navBtn(n, `${l.length}${k ? ` · ✓${k}` : ''}`, `data-t="${esc(n)}"`); }).join('');
    } else if (!cG) {
      html = `<button type="button" class="btn out" data-up="0" style="min-height:52px">← ${S.lang === 'ar' ? 'رجوع إلى الأنواع' : 'Retour aux types'} <small>(${esc(cT)})</small></button>`;
      const gs = [...new Set(items.filter(i => nm(i) === cT).map(i => i.gsm))].sort((x, y) => x - y);
      html += gs.map(g => { const l = items.filter(i => nm(i) === cT && i.gsm === g), k = nTyped(l); return navBtn(`${g} g`, `${l.length}${k ? ` · ✓${k}` : ''}`, `data-g="${g}"`); }).join('');
    } else {
      html = `<button type="button" class="btn out" data-up="1" style="min-height:52px">← ${S.lang === 'ar' ? 'رجوع إلى الأوزان' : 'Retour aux grammages'} <small>(${esc(cT)} · ${cG} g)</small></button>`;
      html += items.filter(i => nm(i) === cT && String(i.gsm) === String(cG)).map(row).join('');
    }
    box.innerHTML = html;
    box.querySelectorAll('[data-t]').forEach(b => (b.onclick = () => { cT = b.dataset.t; cG = null; draw(); }));
    box.querySelectorAll('[data-g]').forEach(b => (b.onclick = () => { cG = b.dataset.g; draw(); }));
    box.querySelectorAll('[data-up]').forEach(b => (b.onclick = () => { if (b.dataset.up === '1') cG = null; else cT = null; draw(); }));
    m.querySelectorAll('[data-c]').forEach(inp => (inp.oninput = () => { vals[inp.dataset.c] = inp.value; }));
  }

  m.innerHTML = `<h2>${t('c_title')}</h2><div class="f"><div class="muted">${t('c_hint')}</div>
  <input id="cs" placeholder="${t('c_search')}"><input id="cn" placeholder="${t('c_note')}">
  <div id="cl" class="f"></div><div class="err" id="ce" role="alert"></div>
  <button class="btn" id="cr">${t('c_review')}</button><button class="btn out" id="cb">${t('c_back')}</button></div>`;
  draw();
  $('#cs').oninput = e => { q = e.target.value; draw(); };
  $('#cb').onclick = back;

  const changes = () => {
    const out = [];
    for (const i of items) {
      const v = vals[i.id];
      if (v === undefined || v === '') continue;
      const n = Number(v);
      if (!Number.isInteger(n) || n < 0) return { bad: i };
      if (n !== i.sheets_on_hand) out.push({ i, n, d: n - i.sheets_on_hand });
    }
    return { out };
  };

  $('#cr').onclick = () => {
    const err = x => ($('#ce').textContent = x);
    err('');
    if (stage === 'edit') {
      const r = changes();
      if (r.bad) return err(`${t('c_bad')}: ${lab(r.bad)}`);
      if (!Object.values(vals).some(v => v !== '' && v !== undefined)) return err(t('c_none'));
      if (!r.out.length) return err(t('c_nodiff'));
      stage = 'review';
      $('#cl').innerHTML = `<b>${t('c_diff')}</b>` + r.out.map(c => `<div class="card f"><div class="row" style="border:0;padding:0"><b>${esc(lab(c.i))}</b><span class="badge ${c.d < 0 ? 'late' : ''}">${c.d > 0 ? '+' : ''}${c.d}</span></div><small>${c.i.sheets_on_hand} → ${c.n} ${t('c_sh')}</small><input data-r="${c.i.id}" placeholder="${t('c_reason')}" value="${t('c_defr')}"></div>`).join('');
      r.out.forEach(c => (reasons[c.i.id] = t('c_defr')));
      m.querySelectorAll('[data-r]').forEach(inp => (inp.oninput = () => { reasons[inp.dataset.r] = inp.value; }));
      $('#cs').hidden = true; $('#cr').textContent = t('c_confirm');
      return;
    }
    confirmAll();
  };

  async function confirmAll() {
    const btn = $('#cr'), err = x => ($('#ce').textContent = x);
    btn.disabled = true;
    try {
      const r = changes();
      if (r.out.some(c => !(reasons[c.i.id] || '').trim())) { err(t('c_needr')); btn.disabled = false; return; }
      const open = await sb.rpc('paper_count_open', { p_note: $('#cn').value.trim() || null });
      if (open.error) throw open.error;
      for (const c of r.out) {
        const s = await sb.rpc('paper_count_set', { p_count: open.data, p_item: c.i.id, p_counted: c.n, p_reason: reasons[c.i.id].trim() });
        if (s.error) throw s.error;
      }
      const f = await sb.rpc('paper_count_confirm', { p_count: open.data });
      if (f.error) throw f.error;
      m.innerHTML = `<h2>${t('c_title')}</h2><div class="card" role="status">${t('c_done')}</div><button class="btn" id="cb2">${t('c_back')}</button>`;
      $('#cb2').onclick = back;
    } catch (e) { console.error(e); err(t('err') + ': ' + (e.message || e)); btn.disabled = false; }
  }
}
