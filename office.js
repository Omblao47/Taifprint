import { sb, S, t, $, esc, addText } from './core.js';
addText({
ar:{f_none:'لا توجد طلبيات في المكتب',f_cust:'الزبون',f_due:'التسليم',f_pending:'لم تبدأ',f_in_progress:'جارية',f_completed:'منتهية',f_feas:'دراسة الجدوى',f_paper:'صنف الورق الكبير',f_pw:'عرض القطعة (سم)',f_pl:'طول القطعة (سم)',f_machine:'الآلة (لإعدادات القص)',f_nomc:'بدون آلة',f_pps:'عدد القطع في الورقة الكبيرة',f_calc:'احسب تلقائياً',f_save:'حفظ دراسة الجدوى',f_res:'النتيجة',f_sheets:'أوراق لازمة',f_waste:'هدر',f_saved:'تم الحفظ',f_needall:'اختر الورق وأدخل مقاس القطعة',f_calcerr:'تعذّر الحساب',f_dates:'تواريخ الإنتاج',f_start:'البداية',f_end:'النهاية',f_send:'إرسال إلى الإنتاج',f_force:'تأكيد الإرسال رغم ذلك',f_unfin:'مراحل لم تكتمل:',f_sent:'تم إرسال الطلبية إلى الإنتاج',f_qty:'الكمية'},
fr:{f_none:'Aucune commande au bureau',f_cust:'Client',f_due:'Livraison',f_pending:'Non commencée',f_in_progress:'En cours',f_completed:'Terminée',f_feas:'Étude de faisabilité',f_paper:'Papier grand format',f_pw:'Largeur pièce (cm)',f_pl:'Longueur pièce (cm)',f_machine:'Machine (réglages de coupe)',f_nomc:'Sans machine',f_pps:'Pièces par grande feuille',f_calc:'Calculer',f_save:'Enregistrer l’étude',f_res:'Résultat',f_sheets:'Feuilles nécessaires',f_waste:'Chute',f_saved:'Enregistré',f_needall:'Choisissez le papier et la taille de la pièce',f_calcerr:'Calcul impossible',f_dates:'Dates de production',f_start:'Début',f_end:'Fin',f_send:'Envoyer en production',f_force:'Envoyer quand même',f_unfin:'Étapes non terminées :',f_sent:'Commande envoyée en production',f_qty:'Quantité'}});

const OFFICE = ['feasibility', 'design', 'montage', 'client_approval'];
const open = new Set(), forced = new Set();

export async function render(m) {
  const R = await Promise.all([
    sb.from('orders').select('id,order_number,customer_id,due_date,design_source,status').eq('released', false).not('status', 'in', '(delivered,cancelled)').order('due_date', { ascending: true, nullsFirst: false }),
    sb.from('customers').select('id,name'),
    sb.from('paper_stock_view').select('id,name_ar,name_fr,gsm,width_cm,length_cm').eq('active', true).order('name_ar').order('gsm'),
    sb.from('machines').select('id,name,active'),
    sb.from('cutting_parameters').select('*')
  ]);
  for (const r of R) if (r.error) throw r.error;
  const [orders, cu, pp, mc, cp] = R.map(r => r.data || []);
  const cName = Object.fromEntries(cu.map(c => [c.id, c.name]));
  for (const o of orders) { const { error } = await sb.rpc('office_prepare', { p_order: o.id }); if (error) throw error; }
  const ids = orders.map(o => o.id);
  const its = ids.length ? (await sb.from('order_items').select('*').in('order_id', ids).order('line_no')).data || [] : [];
  const sts = its.length ? (await sb.from('order_item_stages').select('id,order_item_id,status,production_stages(code,name_ar,name_fr,is_office)').in('order_item_id', its.map(i => i.id))).data || [] : [];
  const office = sts.filter(s => s.production_stages?.is_office);
  const nm = s => (S.lang === 'ar' ? s.production_stages?.name_ar : s.production_stages?.name_fr);
  const ppL = x => `${S.lang === 'ar' ? x.name_ar : x.name_fr} · ${x.gsm} g · ${Number(x.width_cm)}×${Number(x.length_cm)}`;

  const stageRow = s => `<div class="row"><b>${esc(nm(s))}</b><span style="display:flex;gap:4px">${['pending', 'in_progress', 'completed'].map(k => `<button class="btn ${s.status === k ? '' : 'out'}" data-st="${s.id}" data-v="${k}" style="min-height:36px;padding:0 8px;font-size:13px">${t('f_' + k)}</button>`).join('')}</span></div>`;
  const itemBlock = i => {
    const ss = office.filter(s => s.order_item_id === i.id && s.status !== 'skipped').sort((a, b) => OFFICE.indexOf(a.production_stages.code) - OFFICE.indexOf(b.production_stages.code));
    return `<div class="card f" data-item="${i.id}"><b>${esc(i.product_name)}</b> <small>· ${t('f_qty')}: ${i.quantity}</small>
    ${ss.map(stageRow).join('')}
    <b style="margin-top:6px">${t('f_feas')}</b>
    <select data-k="paper"><option value="">${t('f_paper')}</option>${pp.map(x => `<option value="${x.id}" ${i.paper_item_id === x.id ? 'selected' : ''}>${esc(ppL(x))}</option>`).join('')}</select>
    <div class="grid"><input data-k="pw" type="number" inputmode="decimal" step="any" min="0" placeholder="${t('f_pw')}" value="${i.piece_w_cm ?? ''}"><input data-k="pl" type="number" inputmode="decimal" step="any" min="0" placeholder="${t('f_pl')}" value="${i.piece_l_cm ?? ''}"></div>
    <select data-k="mc"><option value="">${t('f_nomc')}</option>${mc.filter(x => x.active).map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select>
    <div class="grid"><input data-k="pps" type="number" inputmode="numeric" min="1" step="1" placeholder="${t('f_pps')}" value="${i.pieces_per_sheet ?? ''}"><button class="btn out" data-calc="${i.id}">${t('f_calc')}</button></div>
    <div data-res class="muted"></div><div class="err" data-e role="alert"></div>
    <button class="btn" data-fs="${i.id}">${t('f_save')}</button></div>`;
  };
  const orderCard = o => {
    const mine = its.filter(i => i.order_id === o.id).sort((a, b) => a.line_no - b.line_no);
    return `<details class="card" data-oid="${o.id}" ${open.has(o.id) ? 'open' : ''}><summary style="cursor:pointer;list-style:none">
      <div class="row" style="border:0;padding:0"><b>${esc(mine.map(i => i.product_name).join(' + '))}</b><span class="badge">${esc(o.due_date || '—')}</span></div>
      <small style="color:var(--mute)">${esc(o.order_number)} · ${esc(cName[o.customer_id] || '')}</small></summary>
      ${mine.map(itemBlock).join('')}
      <div class="card f"><b>${t('f_dates')}</b><div class="grid"><label><small>${t('f_start')}</small><input type="date" data-k="ps"></label><label><small>${t('f_end')}</small><input type="date" data-k="pe"></label></div>
      <div class="err" data-oe role="alert"></div><button class="btn" data-send="${o.id}">${t('f_send')}</button></div></details>`;
  };
  m.innerHTML = orders.length ? orders.map(orderCard).join('') : `<div class="muted">${t('f_none')}</div>`;
  m.querySelectorAll('details').forEach(d => (d.ontoggle = () => (d.open ? open.add(d.dataset.oid) : open.delete(d.dataset.oid))));

  m.querySelectorAll('[data-st]').forEach(b => (b.onclick = async () => {
    const v = b.dataset.v, now = new Date().toISOString();
    const upd = { status: v };
    if (v === 'in_progress') upd.started_at = now;
    if (v === 'completed') upd.finished_at = now;
    const { error } = await sb.from('order_item_stages').update(upd).eq('id', b.dataset.st);
    if (error) return alert(t('err') + ': ' + error.message);
    render(m);
  }));
  const val = (c, k) => c.querySelector(`[data-k=${k}]`);
  m.querySelectorAll('[data-calc]').forEach(b => (b.onclick = async () => {
    const c = b.closest('[data-item]'), i = its.find(x => x.id === b.dataset.calc), e = c.querySelector('[data-e]'), r = c.querySelector('[data-res]');
    e.textContent = '';
    const paper = pp.find(x => x.id === val(c, 'paper').value), pw = Number(val(c, 'pw').value), pl = Number(val(c, 'pl').value);
    if (!paper || !(pw > 0) || !(pl > 0)) return (e.textContent = t('f_needall'));
    try {
      const { plan } = await import(`./cutengine.js?v=${Date.now()}`);
      const row = cp.find(x => x.machine_id === val(c, 'mc').value) || {};
      const res = plan({ sheet: { w: Number(paper.width_cm), l: Number(paper.length_cm) }, piece: { w: pw, l: pl }, qty: Number(i.quantity), params: { trim_margin_cm: row.trim_margin_cm || 0, print_margin_cm: row.print_margin_cm || 0, gutter_cm: row.gutter_cm || 0, gripper_cm: row.gripper_cm || 0, allow_rotation: row.allow_rotation !== false, grain_mode: row.grain_mode || 'ignore', min_remnant_w_cm: row.min_remnant_w_cm || 10, min_remnant_l_cm: row.min_remnant_l_cm || 10 } });
      const best = (res.plans || []).find(x => x.is_recommended) || (res.plans || [])[0];
      if (!best) return (e.textContent = t('f_calcerr') + ': ' + (res.notes || []).join(' '));
      val(c, 'pps').value = best.pieces_per_sheet;
      r.textContent = `${t('f_res')}: ${best.pieces_per_sheet} / ${t('f_sheets')}: ${best.sheets_needed} / ${t('f_waste')}: ${best.waste_pct}%`;
    } catch (x) { console.error(x); e.textContent = t('f_calcerr') + ': ' + (x.message || x); }
  }));
  m.querySelectorAll('[data-fs]').forEach(b => (b.onclick = async () => {
    const c = b.closest('[data-item]'), e = c.querySelector('[data-e]');
    const upd = { paper_item_id: val(c, 'paper').value || null, piece_w_cm: val(c, 'pw').value === '' ? null : Number(val(c, 'pw').value), piece_l_cm: val(c, 'pl').value === '' ? null : Number(val(c, 'pl').value), pieces_per_sheet: val(c, 'pps').value === '' ? null : Math.floor(Number(val(c, 'pps').value)) };
    const { error } = await sb.from('order_items').update(upd).eq('id', b.dataset.fs);
    e.textContent = error ? t('err') + ': ' + error.message : t('f_saved');
  }));
  m.querySelectorAll('[data-send]').forEach(b => (b.onclick = async () => {
    const d = b.closest('details'), e = d.querySelector('[data-oe]'), id = b.dataset.send;
    const unfin = office.filter(s => its.find(i => i.id === s.order_item_id)?.order_id === id && !['completed', 'skipped'].includes(s.status));
    if (unfin.length && !forced.has(id)) {
      forced.add(id);
      e.textContent = t('f_unfin') + ' ' + [...new Set(unfin.map(nm))].join('، ');
      b.textContent = t('f_force');
      return;
    }
    const { error } = await sb.rpc('order_release', { p_order: id, p_start: val(d, 'ps').value || null, p_end: val(d, 'pe').value || null });
    if (error) return (e.textContent = t('err') + ': ' + error.message);
    forced.delete(id);
    render(m);
  }));
}
