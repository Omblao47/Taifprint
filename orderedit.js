import { sb, S, t, $, esc, addText } from './core.js';
import { prepOrderItems } from './autoprep.js';
addText({
ar:{e_title:'تعديل الطلبية',e_order:'بيانات الطلبية',e_desc:'تسمية الطلبية',e_due:'تاريخ التسليم',e_dm:'طريقة التسليم',e_pick:'التسليم في المحل',e_home:'توصيل',e_addr:'عنوان التسليم',e_ds:'التصميم',e_in:'داخل المطبعة',e_out:'خارج المطبعة',e_notes:'ملاحظات',e_items:'المنتجات',e_pn:'التسمية',e_size:'المقاس (Format)',e_paper:'نوع الورق',e_gr:'الوزن',e_qty:'الكمية للسحب',e_pcs:'عدد القطع',e_sheets:'عدد الأوراق',e_ff:'المقاس النهائي',e_pk:'التغليف بواسطة',e_die:'رقم القالب',e_fn:'ملاحظات المنتج',e_save:'حفظ التعديلات',e_back:'رجوع',e_saved:'تم الحفظ',e_req:'التسمية والكمية مطلوبتان',e_cust:'الزبون',e_pps:'عدد القطع في الورقة',e_lam:'نوع التغليف الحراري',e_imp:'الطباعة (رباعي / مونو ...)',e_dav:'فورم ديكوب',e_pav:'الألواح (CTP)',e_av:'موجود ✓',e_na:'غير موجود',e_alert:'⚠ غير موجود: ستبقى الطلبية معلّقة في المكتب',e_sel:'اختر'},
fr:{e_title:'Modifier la commande',e_order:'Commande',e_desc:'Désignation',e_due:'Date de livraison',e_dm:'Mode de livraison',e_pick:'Retrait en magasin',e_home:'Livraison',e_addr:'Adresse',e_ds:'Design',e_in:'Dans l’imprimerie',e_out:'À l’extérieur',e_notes:'Remarques',e_items:'Produits',e_pn:'Désignation',e_size:'Format',e_paper:'Papier',e_gr:'Grammage',e_qty:'QNT tirage',e_pcs:'QNT pcs',e_sheets:'Nbr feuilles',e_ff:'Format fini',e_pk:'Emballage par',e_die:'N° moule',e_fn:'Notes du produit',e_save:'Enregistrer',e_back:'Retour',e_saved:'Enregistré',e_req:'Désignation et quantité requises',e_cust:'Client',e_pps:'Pièces par feuille',e_lam:'Pelliculage',e_imp:'Impression (Quadri / Mono ...)',e_dav:'Moule de découpe',e_pav:'Plaques (CTP)',e_av:'Disponible ✓',e_na:'Non disponible',e_alert:'⚠ Non disponible : la commande reste bloquée au bureau',e_sel:'Choisir'}});

const FIELDS = [['product_name','e_pn','text'],['size','e_size','text'],['paper','e_paper','text'],['grammage','e_gr','text'],['quantity','e_qty','number'],['qty_pcs','e_pcs','number'],['pieces_per_sheet','e_pps','number'],['sheets_count','e_sheets','number'],['finished_format','e_ff','text'],['packaging_by','e_pk','text'],['die_number','e_die','text'],['finishing_notes','e_fn','text']];
const AUTO_KEYS = ['size', 'paper', 'grammage', 'quantity'];

export async function render(m, back, id) {
  const [o, it, cu, ps, fo] = await Promise.all([
    sb.from('orders').select('*').eq('id', id).single(),
    sb.from('order_items').select('*').eq('order_id', id).order('line_no'),
    sb.from('customers').select('id,name,customer_code').order('name'),
    sb.from('paper_stock_view').select('name_ar,name_fr,gsm,active'),
    sb.from('finishing_options').select('id,name_ar,name_fr,option_group').eq('active', true).in('option_group', ['impression', 'lamination']).order('sort_order')
  ]);
  if (o.error) throw o.error;
  if (it.error) throw it.error;
  const ord = o.data, items = it.data || [];
  const itIds = items.map(i => i.id);
  const [fz, sg] = await Promise.all([
    itIds.length ? sb.from('order_item_finishing').select('id,order_item_id,finishing_option_id').in('order_item_id', itIds) : { data: [] },
    itIds.length ? sb.from('order_item_stages').select('id,order_item_id,status,production_stages(code)').in('order_item_id', itIds) : { data: [] }
  ]);
  const PP = {};
  for (const x of (ps.data || [])) { if (x.active === false || /\((فائض|reste)\)/i.test(`${x.name_ar} ${x.name_fr}`)) continue; (PP[x.name_ar] ||= new Set()).add(Number(x.gsm)); }
  const ptypes = Object.keys(PP).sort();
  const imps = (fo.data || []).filter(x => x.option_group === 'impression'), lams = (fo.data || []).filter(x => x.option_group === 'lamination'), nmo = x => (S.lang === 'ar' ? x.name_ar : x.name_fr);
  const stOf = (iid, code) => (sg.data || []).find(s => s.order_item_id === iid && s.production_stages?.code === code);
  const opts = (arr, cur) => arr.map(v => `<option ${String(v) === String(cur ?? '') ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const field = (i, k, l, ty) => {
    if (k === 'paper') { const cur = i.paper || ''; const list = cur && !ptypes.includes(cur) ? [cur, ...ptypes] : ptypes; return `<label><small>${t(l)}</small><select data-k="paper"><option value="">${t('e_sel')}</option>${opts(list, cur)}</select></label>`; }
    if (k === 'grammage') { const cur = String(i.grammage || '').replace(/[^\d]/g, ''); const g = [...(PP[i.paper] || [])].sort((a, b) => a - b); const list = cur && !g.includes(Number(cur)) ? [cur, ...g] : g; return `<label><small>${t(l)}</small><select data-k="grammage"><option value="">${t('e_sel')}</option>${opts(list, cur)}</select></label>`; }
    return `<label><small>${t(l)}</small><input data-k="${k}" type="${ty}" ${ty === 'number' ? 'inputmode="decimal" step="any" min="0"' : ''} value="${esc(i[k] ?? '')}"></label>`;
  };
  const availSel = (iid, code, key, lbl) => { const s = stOf(iid, code); return s ? `<label><small>${t(lbl)}</small><select data-av="${key}" data-sid="${s.id}"><option value="completed" ${s.status === 'completed' ? 'selected' : ''}>${t('e_av')}</option><option value="pending" ${s.status !== 'completed' ? 'selected' : ''}>${t('e_na')}</option></select></label>` : ''; };
  m.innerHTML = `<h2>${t('e_title')}: ${esc(ord.order_number)}</h2><div class="f">
  <b>${t('e_order')}</b>
  <label><small>${t('e_cust')}</small><select id="eo_cu">${(cu.data || []).map(c => `<option value="${c.id}" ${c.id === ord.customer_id ? 'selected' : ''}>${esc(c.name)} · ${esc(c.customer_code || '')}</option>`).join('')}</select></label>
  <label><small>${t('e_desc')}</small><input id="eo_desc" value="${esc(ord.description || '')}"></label>
  <label><small>${t('e_due')}</small><input id="eo_due" type="date" value="${esc(ord.due_date || '')}"></label>
  <label><small>${t('e_ds')}</small><select id="eo_ds"><option value="inhouse" ${ord.design_source !== 'external' ? 'selected' : ''}>${t('e_in')}</option><option value="external" ${ord.design_source === 'external' ? 'selected' : ''}>${t('e_out')}</option></select></label>
  <label><small>${t('e_dm')}</small><select id="eo_dm"><option value="pickup" ${ord.delivery_method !== 'delivery' ? 'selected' : ''}>${t('e_pick')}</option><option value="delivery" ${ord.delivery_method === 'delivery' ? 'selected' : ''}>${t('e_home')}</option></select></label>
  <label><small>${t('e_addr')}</small><input id="eo_addr" value="${esc(ord.delivery_address || '')}"></label>
  <label><small>${t('e_notes')}</small><input id="eo_notes" value="${esc(ord.internal_notes || '')}"></label>
  <b>${t('e_items')}</b>
  ${items.map(i => `<div class="card f" data-item="${i.id}">${FIELDS.map(([k, l, ty]) => field(i, k, l, ty)).join('')}
  ${imps.length ? `<div><small>${t('e_imp')}</small><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${imps.map(x => `<button type="button" class="chip ${(fz.data || []).some(f => f.order_item_id === i.id && f.finishing_option_id === x.id) ? 'on' : ''}" data-lam="${x.id}" data-main="${['quadri', 'bichromie', 'mono'].includes(String(x.name_fr).toLowerCase()) ? 1 : 0}" aria-pressed="false">${esc(nmo(x))}</button>`).join('')}</div></div>` : ''}
  ${lams.length ? `<div><small>${t('e_lam')}</small><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${lams.map(x => `<button type="button" class="chip ${(fz.data || []).some(f => f.order_item_id === i.id && f.finishing_option_id === x.id) ? 'on' : ''}" data-lam="${x.id}" aria-pressed="false">${esc(nmo(x))}</button>`).join('')}</div></div>` : ''}
  ${availSel(i.id, 'die_check', 'die', 'e_dav')}${availSel(i.id, 'plates', 'plt', 'e_pav')}</div>`).join('')}
  <div class="err" id="ee" role="alert"></div>
  <button class="btn" id="es">${t('e_save')}</button><button class="btn out" id="eb">${t('e_back')}</button></div>`;
  const chipCss = document.createElement('style'); chipCss.textContent = '.chip{border:1px solid var(--line);background:#fff;border-radius:16px;padding:6px 12px;min-height:40px;cursor:pointer}.chip.on{background:#E8EEFA;border-color:var(--navy);color:var(--navy);font-weight:700}'; m.prepend(chipCss);
  m.querySelectorAll('[data-lam]').forEach(b => (b.onclick = () => {
    const was = b.classList.contains('on');
    if (b.dataset.main === '1' && !was) b.closest('[data-item]').querySelectorAll('[data-lam][data-main="1"]').forEach(x => x.classList.remove('on'));
    b.classList.toggle('on', !was);
  }));
  m.querySelectorAll('select[data-k=paper]').forEach(sel => (sel.onchange = () => {
    const g = sel.closest('[data-item]').querySelector('select[data-k=grammage]');
    g.innerHTML = `<option value="">${t('e_sel')}</option>` + [...(PP[sel.value] || [])].sort((a, b) => a - b).map(x => `<option>${x}</option>`).join('');
    if (g.options.length === 2) g.selectedIndex = 1;
  }));
  const warn = () => { const bad = [...m.querySelectorAll('[data-av]')].some(x => x.value !== 'completed'); $('#ee').textContent = bad ? t('e_alert') : ''; };
  m.querySelectorAll('[data-av]').forEach(x => (x.onchange = warn)); warn();
  $('#eb').onclick = back;
  $('#es').onclick = async () => {
    const btn = $('#es'), err = x => ($('#ee').textContent = x);
    err(''); btn.disabled = true;
    try {
      const ou = { customer_id: $('#eo_cu').value, description: $('#eo_desc').value.trim() || null, due_date: $('#eo_due').value || null, design_source: $('#eo_ds').value, delivery_method: $('#eo_dm').value, delivery_address: $('#eo_dm').value === 'delivery' ? ($('#eo_addr').value.trim() || null) : null, internal_notes: $('#eo_notes').value.trim() || null };
      const r0 = await sb.from('orders').update(ou).eq('id', id);
      if (r0.error) throw r0.error;
      for (const card of document.querySelectorAll('[data-item]')) {
        const old = items.find(x => x.id === card.dataset.item), upd = {};
        for (const [k, , ty] of FIELDS) {
          const v = card.querySelector(`[data-k=${k}]`).value.trim();
          upd[k] = v === '' ? null : (ty === 'number' ? Number(v) : v);
          if (k === 'pieces_per_sheet' && upd[k] != null) upd[k] = Math.floor(upd[k]);
        }
        if (!upd.product_name || !(upd.quantity > 0)) throw new Error(t('e_req'));
        if (AUTO_KEYS.some(k => String(upd[k] ?? '') !== String(old[k] ?? ''))) Object.assign(upd, { piece_w_cm: null, piece_l_cm: null, sheet_w_cm: null, sheet_l_cm: null, pieces_per_sheet: String(upd.pieces_per_sheet ?? '') !== String(old.pieces_per_sheet ?? '') ? upd.pieces_per_sheet : null });
        const r = await sb.from('order_items').update(upd).eq('id', card.dataset.item);
        if (r.error) throw r.error;
        // الألواح وفورم ديكوب: موجود ✓ = منتهية، غير موجود = معلّقة في المكتب
        for (const av of card.querySelectorAll('[data-av]')) {
          const ra = await sb.from('order_item_stages').update({ status: av.value }).eq('id', av.dataset.sid);
          if (ra.error) throw ra.error;
        }
        // التغليف الحراري
        const have = (fz.data || []).filter(f => f.order_item_id === card.dataset.item);
        for (const b of card.querySelectorAll('[data-lam]')) {
          const on = b.classList.contains('on'), row = have.find(f => f.finishing_option_id === b.dataset.lam);
          if (on && !row) { const ri = await sb.from('order_item_finishing').insert({ order_item_id: card.dataset.item, finishing_option_id: b.dataset.lam, branch_id: old.branch_id }); if (ri.error) throw ri.error; }
          if (!on && row) { const rd = await sb.from('order_item_finishing').delete().eq('id', row.id); if (rd.error) throw rd.error; }
        }
      }
      try { await prepOrderItems(id); } catch (e) { console.warn(e); }
      back();
    } catch (e) { console.error(e); err(t('err') + ': ' + (e.message || e)); btn.disabled = false; }
  };
}
