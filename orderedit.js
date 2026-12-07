import { sb, S, t, $, esc, addText } from './core.js';
import { prepOrderItems } from './autoprep.js';
addText({
ar:{e_title:'تعديل الطلبية',e_order:'بيانات الطلبية',e_desc:'تسمية الطلبية',e_due:'تاريخ التسليم',e_dm:'طريقة التسليم',e_pick:'التسليم في المحل',e_home:'توصيل',e_addr:'عنوان التسليم',e_ds:'التصميم',e_in:'داخل المطبعة',e_out:'خارج المطبعة',e_notes:'ملاحظات',e_items:'المنتجات',e_pn:'التسمية',e_size:'المقاس (Format)',e_paper:'نوع الورق',e_gr:'الوزن',e_qty:'الكمية للسحب',e_pcs:'عدد القطع',e_sheets:'عدد الأوراق',e_ff:'المقاس النهائي',e_pk:'التغليف بواسطة',e_die:'رقم القالب',e_fn:'ملاحظات المنتج',e_save:'حفظ التعديلات',e_back:'رجوع',e_saved:'تم الحفظ',e_req:'التسمية والكمية مطلوبتان'},
fr:{e_title:'Modifier la commande',e_order:'Commande',e_desc:'Désignation',e_due:'Date de livraison',e_dm:'Mode de livraison',e_pick:'Retrait en magasin',e_home:'Livraison',e_addr:'Adresse',e_ds:'Design',e_in:'Dans l’imprimerie',e_out:'À l’extérieur',e_notes:'Remarques',e_items:'Produits',e_pn:'Désignation',e_size:'Format',e_paper:'Papier',e_gr:'Grammage',e_qty:'QNT tirage',e_pcs:'QNT pcs',e_sheets:'Nbr feuilles',e_ff:'Format fini',e_pk:'Emballage par',e_die:'N° moule',e_fn:'Notes du produit',e_save:'Enregistrer',e_back:'Retour',e_saved:'Enregistré',e_req:'Désignation et quantité requises'}});

const FIELDS = [['product_name','e_pn','text'],['size','e_size','text'],['paper','e_paper','text'],['grammage','e_gr','text'],['quantity','e_qty','number'],['qty_pcs','e_pcs','number'],['sheets_count','e_sheets','number'],['finished_format','e_ff','text'],['packaging_by','e_pk','text'],['die_number','e_die','text'],['finishing_notes','e_fn','text']];
const AUTO_KEYS = ['size', 'paper', 'grammage', 'quantity'];

export async function render(m, back, id) {
  const [o, it] = await Promise.all([
    sb.from('orders').select('*').eq('id', id).single(),
    sb.from('order_items').select('*').eq('order_id', id).order('line_no')
  ]);
  if (o.error) throw o.error;
  if (it.error) throw it.error;
  const ord = o.data, items = it.data || [];
  m.innerHTML = `<h2>${t('e_title')}: ${esc(ord.order_number)}</h2><div class="f">
  <b>${t('e_order')}</b>
  <label><small>${t('e_desc')}</small><input id="eo_desc" value="${esc(ord.description || '')}"></label>
  <label><small>${t('e_due')}</small><input id="eo_due" type="date" value="${esc(ord.due_date || '')}"></label>
  <label><small>${t('e_ds')}</small><select id="eo_ds"><option value="inhouse" ${ord.design_source !== 'external' ? 'selected' : ''}>${t('e_in')}</option><option value="external" ${ord.design_source === 'external' ? 'selected' : ''}>${t('e_out')}</option></select></label>
  <label><small>${t('e_dm')}</small><select id="eo_dm"><option value="pickup" ${ord.delivery_method !== 'delivery' ? 'selected' : ''}>${t('e_pick')}</option><option value="delivery" ${ord.delivery_method === 'delivery' ? 'selected' : ''}>${t('e_home')}</option></select></label>
  <label><small>${t('e_addr')}</small><input id="eo_addr" value="${esc(ord.delivery_address || '')}"></label>
  <label><small>${t('e_notes')}</small><input id="eo_notes" value="${esc(ord.internal_notes || '')}"></label>
  <b>${t('e_items')}</b>
  ${items.map(i => `<div class="card f" data-item="${i.id}">${FIELDS.map(([k, l, ty]) => `<label><small>${t(l)}</small><input data-k="${k}" type="${ty}" ${ty === 'number' ? 'inputmode="decimal" step="any" min="0"' : ''} value="${esc(i[k] ?? '')}"></label>`).join('')}</div>`).join('')}
  <div class="err" id="ee" role="alert"></div>
  <button class="btn" id="es">${t('e_save')}</button><button class="btn out" id="eb">${t('e_back')}</button></div>`;
  $('#eb').onclick = back;
  $('#es').onclick = async () => {
    const btn = $('#es'), err = x => ($('#ee').textContent = x);
    err(''); btn.disabled = true;
    try {
      const ou = { description: $('#eo_desc').value.trim() || null, due_date: $('#eo_due').value || null, design_source: $('#eo_ds').value, delivery_method: $('#eo_dm').value, delivery_address: $('#eo_dm').value === 'delivery' ? ($('#eo_addr').value.trim() || null) : null, internal_notes: $('#eo_notes').value.trim() || null };
      const r0 = await sb.from('orders').update(ou).eq('id', id);
      if (r0.error) throw r0.error;
      for (const card of document.querySelectorAll('[data-item]')) {
        const old = items.find(x => x.id === card.dataset.item), upd = {};
        for (const [k, , ty] of FIELDS) {
          const v = card.querySelector(`[data-k=${k}]`).value.trim();
          upd[k] = v === '' ? null : (ty === 'number' ? Number(v) : v);
        }
        if (!upd.product_name || !(upd.quantity > 0)) throw new Error(t('e_req'));
        if (AUTO_KEYS.some(k => String(upd[k] ?? '') !== String(old[k] ?? ''))) Object.assign(upd, { piece_w_cm: null, piece_l_cm: null, sheet_w_cm: null, sheet_l_cm: null, pieces_per_sheet: null });
        const r = await sb.from('order_items').update(upd).eq('id', card.dataset.item);
        if (r.error) throw r.error;
      }
      try { await prepOrderItems(id); } catch (e) { console.warn(e); }
      back();
    } catch (e) { console.error(e); err(t('err') + ': ' + (e.message || e)); btn.disabled = false; }
  };
}
