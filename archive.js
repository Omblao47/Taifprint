import { sb, S, t, $, esc, addText } from './core.js';
addText({
ar:{r_search:'ابحث بالمنتج أو الرقم أو الزبون',r_none:'الأرشيف فارغ',r_info:'معلومات الطلبية',r_cust:'الزبون',r_no:'رقم الطلبية',r_odate:'تاريخ الطلب',r_due:'تاريخ التسليم',r_deliv:'تم التسليم',r_dm:'طريقة التسليم',r_notes:'ملاحظات الطلبية',r_items:'المنتجات والمراحل',r_started:'بدأت',r_finished:'انتهت',r_workers:'العمال',r_machine:'الآلة',r_qty:'الكمية',r_note:'ملاحظة',r_log:'سجل ما حدث',r_paper:'الورق المصروف',r_sheets:'ورقة',r_loading:'جارٍ التحميل…',r_none2:'لا يوجد',r_cancelled:'ملغاة',r_delivered:'مُسلَّمة',ev_started:'بدأت المرحلة',ev_completed:'اكتملت المرحلة',ev_assigned:'تعيين',ev_quantity:'تسجيل كمية',ev_other:'حدث',r_spec:'المواصفات',r_perm:'دائم',r_temp:'مؤقت'},
fr:{r_search:'Rechercher produit, numéro ou client',r_none:'Archive vide',r_info:'Informations',r_cust:'Client',r_no:'N° commande',r_odate:'Date de commande',r_due:'Date de livraison',r_deliv:'Livrée le',r_dm:'Mode de livraison',r_notes:'Remarques',r_items:'Produits et étapes',r_started:'Début',r_finished:'Fin',r_workers:'Opérateurs',r_machine:'Machine',r_qty:'Quantité',r_note:'Remarque',r_log:'Historique',r_paper:'Papier sorti',r_sheets:'feuilles',r_loading:'Chargement…',r_none2:'Aucun',r_cancelled:'Annulée',r_delivered:'Livrée',ev_started:'Étape démarrée',ev_completed:'Étape terminée',ev_assigned:'Affectation',ev_quantity:'Quantité saisie',ev_other:'Événement',r_spec:'Spécifications',r_perm:'Permanent',r_temp:'Temporaire'}});

let q = '';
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
    <small style="color:var(--mute)">${esc(o.order_number)} · ${esc(cName[o.customer_id] || '')} · ${dd(o.delivered_at || o.due_date)}</small></div>`;

  const list = () => {
    const ql = q.trim().toLowerCase();
    const rows = orders.filter(o => !ql || hay(o).includes(ql)).map(card).join('');
    $('#al').innerHTML = rows || `<div class="muted">${t('r_none')}</div>`;
    document.querySelectorAll('#al [data-oid]').forEach(d => { d.onclick = () => openPage(orders.find(x => x.id === d.dataset.oid)); });
  };
  m.innerHTML = `<div class="f"><input id="aq" type="search" placeholder="${t('r_search')}" value="${esc(q)}"></div><div id="al" class="f"></div>`;
  $('#aq').oninput = e => { q = e.target.value; list(); };
  list();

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
      const sLab = s => sName(s) + (s.production_stages?.code === 'printing' ? ` · Poste ${s.poste || 1}` : '');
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
        <h2>${t('r_log')}</h2>${evHtml || `<div class="muted">${t('r_none2')}</div>`}${pHtml ? `<h2>${t('r_paper')}</h2>${pHtml}` : ''}`;
    } catch (e) { console.error(e); body.innerHTML = `<div class="err">${t('err')}: ${esc(e.message || e)}</div>`; }
  }
}
