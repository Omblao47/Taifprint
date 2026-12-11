import { sb, S, t, $, esc, addText } from './core.js';
addText({
ar:{r_search:'ابحث بالمنتج أو الرقم أو الزبون',r_none:'الأرشيف فارغ',r_info:'معلومات الطلبية',r_cust:'الزبون',r_no:'رقم الطلبية',r_odate:'تاريخ الطلب',r_due:'تاريخ التسليم',r_deliv:'تم التسليم',r_dm:'طريقة التسليم',r_notes:'ملاحظات الطلبية',r_items:'المنتجات والمراحل',r_started:'بدأت',r_finished:'انتهت',r_workers:'العمال',r_machine:'الآلة',r_qty:'الكمية',r_note:'ملاحظة',r_log:'سجل ما حدث',r_paper:'الورق المصروف',r_sheets:'ورقة',r_loading:'جارٍ التحميل…',r_none2:'لا يوجد',r_cancelled:'ملغاة',r_delivered:'مُسلَّمة',ev_started:'بدأت المرحلة',ev_completed:'اكتملت المرحلة',ev_assigned:'تعيين',ev_quantity:'تسجيل كمية',ev_other:'حدث',r_spec:'المواصفات',r_perm:'دائم',r_temp:'مؤقت',a_unset:'غير محدد',a_qtyn:'الكمية الجديدة',a_reorder:'تكرار العملية',a_date:'تاريخ التسليم الجديد',a_ok:'تأكيد',a_del:'حذف',a_delq:'حذف هذه الطلبية نهائياً مع كل ما يخصها؟',a_yes:'نعم، احذف',a_done:'تم إنشاء الطلبية',o_cancel:'إلغاء',r_jt:'نوع العمل'},
fr:{r_search:'Rechercher produit, numéro ou client',r_none:'Archive vide',r_info:'Informations',r_cust:'Client',r_no:'N° commande',r_odate:'Date de commande',r_due:'Date de livraison',r_deliv:'Livrée le',r_dm:'Mode de livraison',r_notes:'Remarques',r_items:'Produits et étapes',r_started:'Début',r_finished:'Fin',r_workers:'Opérateurs',r_machine:'Machine',r_qty:'Quantité',r_note:'Remarque',r_log:'Historique',r_paper:'Papier sorti',r_sheets:'feuilles',r_loading:'Chargement…',r_none2:'Aucun',r_cancelled:'Annulée',r_delivered:'Livrée',ev_started:'Étape démarrée',ev_completed:'Étape terminée',ev_assigned:'Affectation',ev_quantity:'Quantité saisie',ev_other:'Événement',r_spec:'Spécifications',r_perm:'Permanent',r_temp:'Temporaire',a_unset:'Non défini',a_qtyn:'Nouvelle quantité',a_reorder:'Répéter la commande',a_date:'Nouvelle date de livraison',a_ok:'Confirmer',a_del:'Supprimer',a_delq:'Supprimer définitivement cette commande et tout ce qui la concerne ?',a_yes:'Oui, supprimer',a_done:'Commande créée',o_cancel:'Annuler',r_jt:'Type de travail'}});

let q = '', flash = '';
const dt = v => (v ? String(v).replace('T', ' ').slice(0, 16) : '—');
const dd = v => (v ? String(v).slice(0, 10) : '—');

export async function render(m) {
  const R = await Promise.all([
    sb.from('orders').select('*').in('status', ['delivered', 'cancelled']).order('delivered_at', { ascending: false, nullsFirst: false }).limit(300),
    sb.from('customers').select('id,name'),
    sb.from('order_items').select('id,order_id,line_no,product_name')
  ]);
  for (const r of R) if (r.error) throw r.error;
  const [orders, cu, items] = R.map(r => r.data || []);
  const cName = Object.fromEntries(cu.map(c => [c.id, c.name]));
  const names = {};
  items.sort((a, b) => a.line_no - b.line_no).forEach(i => (names[i.order_id] ||= []).push(i.product_name));
  const title = o => (names[o.id] || []).join(' + ') || o.description || o.order_number;
  const hay = o => `${title(o)} ${o.order_number} ${cName[o.customer_id] || ''}`.toLowerCase();

  const card = o => `<div class="card" data-oid="${o.id}" style="cursor:pointer">
    <div class="row" style="border:0;padding:0"><b>${esc(title(o))}</b><span class="badge ${o.status === 'cancelled' ? 'late' : ''}">${t(o.status === 'cancelled' ? 'r_cancelled' : 'r_delivered')}</span></div>
    <small style="color:var(--mute)">${esc(o.order_number)} · ${esc(cName[o.customer_id] || '')} · ${dd(o.delivered_at || o.due_date)}</small>
    ${o.status === 'delivered' ? `<button class="btn out" data-rep="${o.id}" style="margin-top:8px;min-height:48px">${t('a_reorder')}</button>` : ''}</div>`;

  const list = () => {
    const ql = q.trim().toLowerCase();
    const rows = orders.filter(o => !ql || hay(o).includes(ql)).map(card).join('');
    $('#al').innerHTML = rows || `<div class="muted">${t('r_none')}</div>`;
    document.querySelectorAll('#al [data-oid]').forEach(d => { d.onclick = () => openPage(orders.find(x => x.id === d.dataset.oid)); });
    document.querySelectorAll('#al [data-rep]').forEach(b => { b.onclick = e => { e.stopPropagation(); reorder(orders.find(x => x.id === b.dataset.rep)); }; });
  };
  m.innerHTML = `${flash ? `<div class="card" role="status">${esc(flash)}</div>` : ''}<div class="f"><input id="aq" type="search" placeholder="${t('r_search')}" value="${esc(q)}"></div><div id="al" class="f"></div>`;
  flash = '';
  $('#aq').oninput = e => { q = e.target.value; list(); };
  list();


  const bid = S.profile.branch_id;
  async function reorder(o) {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:60;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:420px;max-height:90vh;overflow:auto"><b>${esc(title(o))}</b><div id="rl" class="muted">${t('r_loading')}</div></div>`;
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
    } catch (e) { box.innerHTML = `<div class="err">${t('err')}: ${esc(e.message || e)}</div><button class="btn out" id="rc">${t('o_cancel')}</button>`; box.querySelector('#rc').onclick = () => d.remove(); return; }
    box.innerHTML = `<b>${esc(title(o))}</b>
      ${src.items.map(i => `<label><small>${esc(i.product_name)} — ${t('a_qtyn')}</small><input type="number" inputmode="numeric" min="1" step="1" data-q="${i.id}" value="${i.quantity ?? ''}" style="font-size:22px;font-weight:700;min-height:56px;text-align:center"></label>`).join('')}
      <label><small>${t('a_date')}</small><input id="rd" type="date"></label>
      <div class="err" id="re" role="alert"></div><button class="btn" id="ro" style="min-height:56px">${t('a_ok')}</button><button class="btn out" id="rc">${t('o_cancel')}</button>`;
    box.querySelector('#rc').onclick = () => d.remove();
    box.querySelector('#ro').onclick = async () => {
      const btn = box.querySelector('#ro'), err = x => (box.querySelector('#re').textContent = x);
      btn.disabled = true;
      try {
        const qty = {};
        for (const i of src.items) {
          const v = Math.floor(Number(box.querySelector(`[data-q="${i.id}"]`).value || 0));
          if (!(v >= 1)) throw new Error(t('a_qtyn'));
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
          return r;
        });
        const { data: ni, error: e2 } = await sb.from('order_items').insert(rows).select('id,line_no');
        if (e2) throw e2;
        const map = {};
        src.items.forEach(i => { map[i.id] = ni.find(x => x.line_no === i.line_no)?.id; });
        if (fn.data.length) { const { error } = await sb.from('order_item_finishing').insert(fn.data.map(f => ({ order_item_id: map[f.order_item_id], finishing_option_id: f.finishing_option_id, branch_id: bid }))); if (error) throw error; }
        if (src.files.length) { const { error } = await sb.from('order_files').insert(src.files.map(f => ({ branch_id: bid, order_id: no.id, order_item_id: f.order_item_id ? map[f.order_item_id] : null, kind: f.kind, storage_path: f.storage_path, file_name: f.file_name, uploaded_by: S.profile.user_id }))); if (error) throw error; }
        d.remove();
        flash = `${t('a_done')}: ${no.order_number}`;
        render(m);
      } catch (e) { console.error(e); err(t('err') + ': ' + (e.message || e)); btn.disabled = false; }
    };
  }

  function del(o) {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:60;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:420px"><b>${esc(title(o))}</b><div>${t('a_delq')}</div>
    <div class="err" id="de" role="alert"></div><button class="btn" id="dy" style="background:var(--red)">${t('a_yes')}</button><button class="btn out" id="dc">${t('o_cancel')}</button></div>`;
    document.body.appendChild(d);
    d.querySelector('#dc').onclick = () => d.remove();
    d.querySelector('#dy').onclick = async () => {
      const btn = d.querySelector('#dy');
      btn.disabled = true;
      try {
        const p = await sb.from('payments').delete().eq('order_id', o.id);
        if (p.error) throw p.error;
        const r = await sb.from('orders').delete().eq('id', o.id);
        if (r.error) throw r.error;
        d.remove();
        render(m);
      } catch (e) { console.error(e); d.querySelector('#de').textContent = t('err') + ': ' + (e.message || e); btn.disabled = false; }
    };
  }


  async function openPage(o) {
    window.scrollTo(0, 0);
    m.innerHTML = `<button class="btn out" id="ab">${S.lang === 'ar' ? '← رجوع إلى الأرشيف' : '← Retour à l’archive'}</button><h2>${esc(title(o))}</h2><div class="f" id="abody">${t('r_loading')}</div>`;
    $('#ab').onclick = () => render(m);
    const body = $('#abody');
    try {
      const its = (await sb.from('order_items').select('*').eq('order_id', o.id).order('line_no')).data || [];
      const ids = its.map(i => i.id);
      const sts = ids.length ? (await sb.from('order_item_stages').select('*,production_stages(code,name_ar,name_fr)').in('order_item_id', ids)).data || [] : [];
      const sids = sts.map(s => s.id);
      const [as, ev, mc, wk, pi] = await Promise.all([
        sids.length ? sb.from('stage_assignments').select('item_stage_id,worker_id').in('item_stage_id', sids) : { data: [] },
        sids.length ? sb.from('stage_events').select('*').in('item_stage_id', sids) : { data: [] },
        sb.from('machines').select('id,name'),
        sb.from('workers').select('id,full_name'),
        sb.from('paper_issues').select('sheets,issue_date,created_at,paper_item_id,order_item_id').eq('order_id', o.id)
      ]);
      const wkN = Object.fromEntries((wk.data || []).map(w => [w.id, w.full_name])), mcN = Object.fromEntries((mc.data || []).map(x => [x.id, x.name]));
      const asBy = {}; (as.data || []).forEach(a => (asBy[a.item_stage_id] ||= []).push(wkN[a.worker_id]));
      const sName = s => (S.lang === 'ar' ? s.production_stages?.name_ar : s.production_stages?.name_fr) || '';
      const sLab = s => sName(s) + (s.production_stages?.code === 'printing' ? (S.lang === 'ar' ? ` ${s.poste || 1}` : ` · Tirage ${s.poste || 1}`) : '');
      const stById = Object.fromEntries(sts.map(s => [s.id, s]));
      const itById = Object.fromEntries(its.map(i => [i.id, i]));
      const line = (k, v) => v ? `<div class="row"><span>${k}</span><b style="text-align:end">${esc(v)}</b></div>` : '';
      const info = [
        line(t('r_cust'), cName[o.customer_id]), line(t('r_no'), o.order_number), line(t('r_odate'), dd(o.order_date || o.created_at)),
        line(t('r_due'), dd(o.due_date)), line(t('r_deliv'), o.delivered_at ? dt(o.delivered_at) : ''), line(t('r_dm'), o.delivery_method),
        line(t('r_notes'), [o.description, o.specifications, o.internal_notes].filter(Boolean).join(' — '))
      ].join('');
      const itemHtml = its.map(i => {
        const spec = [i.size, i.paper, i.grammage && i.grammage + ' g', i.colors, i.finished_format, i.finishing_notes].filter(Boolean).join(' · ');
        const ss = sts.filter(s => s.order_item_id === i.id && s.status !== 'skipped').sort((a, b) => a.sort_order - b.sort_order || (a.poste || 0) - (b.poste || 0));
        return `<div style="margin-top:8px"><b>${esc(i.product_name)}</b> <small>· ${t('r_qty')}: ${i.quantity ?? ''}</small>${spec ? `<br><small style="color:var(--mute)">${esc(spec)}</small>` : ''}
        ${ss.map(s => `<div class="row"><span><b>${esc(sLab(s))}</b><br><small style="color:var(--mute)">${[
          `${t('r_started')}: ${dt(s.started_at)}`, `${t('r_finished')}: ${dt(s.finished_at)}`,
          s.machine_id && `${t('r_machine')}: ${mcN[s.machine_id] || ''}`, (asBy[s.id] || []).length && `${t('r_workers')}: ${asBy[s.id].join('، ')}`,
          s.done_quantity && `${t('r_qty')}: ${s.done_quantity}`, s.notes && `${t('r_note')}: ${s.notes}`
        ].filter(Boolean).map(esc).join('<br>')}</small></span></div>`).join('')}</div>`;
      }).join('');
      const evs = (ev.data || []).slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
      const evHtml = evs.map(e => {
        const s = stById[e.item_stage_id], it = s && itById[s.order_item_id];
        const what = t('ev_' + e.event_type) !== 'ev_' + e.event_type ? t('ev_' + e.event_type) : t('ev_other');
        const extra = [e.quantity != null && e.quantity !== '' ? `${t('r_qty')}: ${e.quantity}` : '', e.note].filter(Boolean).join(' · ');
        return `<div class="row"><span><b>${esc(what)}</b> — ${esc(s ? sLab(s) : '')}${it ? ` (${esc(it.product_name)})` : ''}${extra ? `<br><small>${esc(extra)}</small>` : ''}</span><small style="color:var(--mute);white-space:nowrap">${dt(e.created_at)}</small></div>`;
      }).join('');
      const pHtml = (pi.data || []).map(p => `<div class="row"><span>${Number(p.sheets).toLocaleString('fr-FR')} ${t('r_sheets')}</span><small style="color:var(--mute)">${dt(p.created_at)}</small></div>`).join('');
      body.innerHTML = `<h2>${t('r_info')}</h2>${info}<h2>${t('r_items')}</h2>${itemHtml || `<div class="muted">${t('r_none2')}</div>`}
        <h2>${t('r_jt')}</h2><div class="grid"><button class="btn ${o.job_type === 'permanent' ? '' : 'out'}" data-jt="permanent">${t('r_perm')}</button><button class="btn ${o.job_type === 'temporary' ? '' : 'out'}" data-jt="temporary">${t('r_temp')}</button></div>
        ${o.status === 'delivered' ? `<button class="btn" id="rr">${t('a_reorder')}</button>` : ''}<button class="btn out" id="rd" style="border-color:var(--magenta)">${t('a_del')}</button>
        <h2>${t('r_log')}</h2>${evHtml || `<div class="muted">${t('r_none2')}</div>`}${pHtml ? `<h2>${t('r_paper')}</h2>${pHtml}` : ''}`;
      body.querySelectorAll('[data-jt]').forEach(b => (b.onclick = async () => { const r = await sb.from('orders').update({ job_type: b.dataset.jt }).eq('id', o.id); if (r.error) return alert(r.error.message); o.job_type = b.dataset.jt; openPage(o); }));
      if (body.querySelector('#rr')) body.querySelector('#rr').onclick = () => reorder(o);
      body.querySelector('#rd').onclick = () => del(o);
    } catch (e) { console.error(e); body.innerHTML = `<div class="err">${t('err')}: ${esc(e.message || e)}</div>`; }
  }
}
