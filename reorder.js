import { sb, S, t, esc, addText } from './core.js';
addText({
ar:{rp_btn:'تكرار العملية',rp_qty:'الكمية الجديدة',rp_date:'تاريخ التسليم الجديد',rp_ok:'تأكيد',rp_cancel:'إلغاء',rp_load:'جارٍ التحميل…',rp_done:'تم إنشاء الطلبية'},
fr:{rp_btn:'Répéter la commande',rp_qty:'Nouvelle quantité',rp_date:'Nouvelle date de livraison',rp_ok:'Confirmer',rp_cancel:'Annuler',rp_load:'Chargement…',rp_done:'Commande créée'}});

const paperOpts = (PP, cur) => { const l = Object.keys(PP || {}).sort(); if (cur && !l.includes(cur)) l.unshift(cur); return l.map(n => `<option ${n === cur ? 'selected' : ''}>${esc(n)}</option>`).join(''); };
const gramOpts = (PP, p, cur) => { const l = [...(PP?.[p] || [])].sort((a, b) => a - b).map(String); const c = String(cur || '').replace(/[^\d]/g, ''); if (c && !l.includes(c)) l.unshift(c); return l.map(n => `<option ${n === c ? 'selected' : ''}>${n}</option>`).join(''); };

export async function repeatDialog(o, titleText, onDone) {
  const bid = S.profile.branch_id;
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:60;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:420px;max-height:90vh;overflow:auto"><b>${esc(titleText)}</b><div id="rl" class="muted">${t('rp_load')}</div></div>`;
    document.body.appendChild(d);
    const box = d.firstElementChild;
    let src;
    try {
      const [it, fl] = await Promise.all([
        sb.from('order_items').select('*').eq('order_id', o.id).order('line_no'),
        sb.from('order_files').select('*').eq('order_id', o.id)
      ]);
      if (it.error || fl.error) throw (it.error || fl.error);
      src = { items: it.data || [], files: fl.data || [] };
    } catch (e) { box.innerHTML = `<div class="err">${t('err')}: ${esc(e.message || e)}</div><button class="btn out" id="rc">${t('rp_cancel')}</button>`; box.querySelector('#rc').onclick = () => d.remove(); return; }
    box.innerHTML = `<b>${esc(titleText)}</b>
      ${src.items.map(i => `<label><small>${esc(i.product_name)} — ${t('rp_qty')}</small><input type="number" inputmode="numeric" min="1" step="1" data-q="${i.id}" value="${i.quantity ?? ''}" style="font-size:22px;font-weight:700;min-height:56px;text-align:center"></label>
      <div class="grid"><select data-pp="${i.id}" aria-label="paper">${paperOpts(src.PP, i.paper)}</select><select data-gr="${i.id}" aria-label="grammage">${gramOpts(src.PP, i.paper, i.grammage)}</select></div>`).join('')}
      <label><small>${t('rp_date')}</small><input id="rd" type="date"></label>
      <div class="err" id="re" role="alert"></div><button class="btn" id="ro" style="min-height:56px">${t('rp_ok')}</button><button class="btn out" id="rc">${t('rp_cancel')}</button>`;
    box.querySelector('#rc').onclick = () => d.remove();
    box.querySelectorAll('[data-pp]').forEach(sel => (sel.onchange = () => { const g = box.querySelector(`[data-gr="${sel.dataset.pp}"]`); g.innerHTML = gramOpts(src.PP, sel.value, ''); }));
    box.querySelector('#ro').onclick = async () => {
      const btn = box.querySelector('#ro'), err = x => (box.querySelector('#re').textContent = x);
      btn.disabled = true;
      try {
        const qty = {};
        for (const i of src.items) {
          const v = Math.floor(Number(box.querySelector(`[data-q="${i.id}"]`).value || 0));
          if (!(v >= 1)) throw new Error(t('rp_qty'));
          qty[i.id] = v;
        }
        const ids = src.items.map(i => i.id);
        const fn = ids.length ? await sb.from('order_item_finishing').select('order_item_id,finishing_option_id').in('order_item_id', ids) : { data: [] };
        if (fn.error) throw fn.error;
        const { data: no, error: e1 } = await sb.from('orders').insert({ branch_id: bid, customer_id: o.customer_id, description: o.description, total_amount: o.total_amount, deposit_amount: 0, due_date: box.querySelector('#rd').value || null, delivery_method: o.delivery_method, delivery_address: o.delivery_address, design_source: o.design_source, internal_notes: o.internal_notes, job_type: 'permanent' }).select('id,order_number').single();
        if (e1) throw e1;
        const rows = src.items.map(i => {
          const nq = qty[i.id], ratio = i.quantity ? nq / i.quantity : 1;
          const r = { order_id: no.id, branch_id: bid, line_no: i.line_no, print_type_id: i.print_type_id, product_name: i.product_name, size: i.size, paper: i.paper, colors: i.colors, grammage: i.grammage, quantity: nq, qty_pcs: i.qty_pcs ? Math.max(1, Math.round(i.qty_pcs * ratio)) : i.qty_pcs, sheets_count: i.pieces_per_sheet ? Math.ceil(nq / i.pieces_per_sheet) : (i.sheets_count ? Math.max(1, Math.round(i.sheets_count * ratio)) : i.sheets_count), finished_format: i.finished_format, packaging_by: i.packaging_by, unit_price: i.unit_price, die_number: i.die_number, finishing_notes: i.finishing_notes };
          ['paper_item_id', 'pieces_per_sheet', 'sheet_w_cm', 'sheet_l_cm', 'piece_w_cm', 'piece_l_cm'].forEach(k => { if (i[k] != null) r[k] = i[k]; });
          const np = box.querySelector(`[data-pp="${i.id}"]`)?.value, ng = box.querySelector(`[data-gr="${i.id}"]`)?.value;
          if (np && ng && (np !== i.paper || String(ng) !== String(i.grammage || '').replace(/[^\d]/g, ''))) { r.paper = np; r.grammage = ng; ['paper_item_id', 'sheet_w_cm', 'sheet_l_cm', 'pieces_per_sheet'].forEach(k => delete r[k]); }
          return r;
        });
        const { data: ni, error: e2 } = await sb.from('order_items').insert(rows).select('id,line_no');
        if (e2) throw e2;
        const map = {};
        src.items.forEach(i => { map[i.id] = ni.find(x => x.line_no === i.line_no)?.id; });
        if (fn.data.length) { const { error } = await sb.from('order_item_finishing').insert(fn.data.map(f => ({ order_item_id: map[f.order_item_id], finishing_option_id: f.finishing_option_id, branch_id: bid }))); if (error) throw error; }
        if (src.files.length) { const { error } = await sb.from('order_files').insert(src.files.map(f => ({ branch_id: bid, order_id: no.id, order_item_id: f.order_item_id ? map[f.order_item_id] : null, kind: f.kind, storage_path: f.storage_path, file_name: f.file_name, uploaded_by: S.profile.user_id }))); if (error) throw error; }
        d.remove();
        onDone(`${t('rp_done')}: ${no.order_number}`);
      } catch (e) { console.error(e); err(t('err') + ': ' + (e.message || e)); btn.disabled = false; }
    };
  }
