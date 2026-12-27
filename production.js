import { sb, S, t, $, esc, addText } from './core.js';
import { waBtn, waIcon } from './waicon.js';
import { loadCtx, parseSize, calcPieces, findPaperBySheet, matchPapers } from './autoprep.js';
const REM_PCT = 25;
addText({
ar:{p_start:'ابدأ',p_finish:'أنهِ',p_details:'تفاصيل',p_today:'مهام اليوم',p_allo:'كل الطلبيات',p_leg:'🔴 متأخر · 🟡 قريب (يومان) · 🟢 في الموعد',p_notask:'لا توجد مهام',p_pending:'بالانتظار',p_in_progress:'قيد العمل',p_completed:'منتهية',p_skipped:'متخطاة',p_nomc:'اختر الآلة',p_workers:'العمال',p_qty:'الكمية المنجزة',p_valid:'تم التحقق (Validation)',p_note:'ملاحظة',p_poste:'إضافة طباعة (تيراج جديد)',p_edit:'تحديث',p_none:'لا توجد طلبيات قيد الإنتاج',p_st:'الحالة',p_paper:'صنف الورق الكبير',p_pps:'عدد القطع في الورقة الكبيرة',p_waste:'هدر وتلف (أوراق)',p_needpaper:'اختر صنف الورق وعدد القطع في الورقة',p_ded:'خُصم من المخزون (أوراق)',p_short:'تنبيه: المخزون ناقص بمقدار',p_ok:'حسناً',p_nedit:'تعديل',p_ipaper:'الورق',p_igr:'الوزن',p_iqty:'العدد',p_isheet:'الورقة الكبيرة',p_ipiece:'القطعة',p_ipps:'القطع في الورقة',p_isheets:'أوراق لازمة',p_isize:'المقاس',p_done:'منجزة',p_sh:'ورقة',p_all:'الكل',p_next:'التالية',o_save:'حفظ',o_cancel:'إلغاء',p_nopaper:'لم يُحدَّد الورق في المكتب، فلم يُخصم من المخزون. حدّده في المكتب.',p_rem:'أُضيف إلى المخزون فائض',p_fault:'عطل ماكينة'},
fr:{p_start:'Démarrer',p_finish:'Terminer',p_details:'Détails',p_today:'Tâches du jour',p_allo:'Toutes les commandes',p_leg:'🔴 En retard · 🟡 Bientôt (2 jours) · 🟢 À l’heure',p_notask:'Aucune tâche',p_pending:'En attente',p_in_progress:'En cours',p_completed:'Terminée',p_skipped:'Ignorée',p_nomc:'Choisir la machine',p_workers:'Opérateurs',p_qty:'Quantité réalisée',p_valid:'Validation',p_note:'Remarque',p_poste:'Ajouter un tirage',p_edit:'Mettre à jour',p_none:'Aucune commande en production',p_st:'Statut',p_paper:'Papier grand format',p_pps:'Pièces par grande feuille',p_waste:'Gâche (feuilles)',p_needpaper:'Choisissez le papier et le nombre de pièces par feuille',p_ded:'Déduit du stock (feuilles)',p_short:'Alerte : stock insuffisant, manque',p_ok:'OK',p_nedit:'Modifier',p_ipaper:'Papier',p_igr:'Grammage',p_iqty:'Quantité',p_isheet:'Grande feuille',p_ipiece:'Pièce',p_ipps:'Pièces/feuille',p_isheets:'Feuilles nécessaires',p_isize:'Format',p_done:'Terminée',p_sh:'feuilles',p_all:'Tout',p_next:'Suivante',o_save:'Enregistrer',o_cancel:'Annuler',p_nopaper:'Papier non défini au bureau : stock non déduit.',p_rem:'Reste ajouté au stock',p_fault:'Panne machine'}});

const openSet = new Set();
let pView = 'today';
const STY = { completed: 'background:#E6F4F1;color:#0B5F58', in_progress: 'background:#E8EEFA;color:#1D4ED8' };

export async function render(m) {
  const bid = S.profile.branch_id, today = new Date().toISOString().slice(0, 10), hide = S.profile.role === 'production_manager';
  const R = await Promise.all([
    sb.from('orders').select('id,order_number,status,due_date,customer_id').eq('hidden', false).not('status', 'in', '(delivered,cancelled)').eq('released', true).order('due_date', { ascending: true, nullsFirst: false }),
    sb.from('order_items').select('id,order_id,line_no,product_name,quantity,paper_item_id,pieces_per_sheet,paper,grammage,size,qty_pcs,sheets_count,sheet_w_cm,sheet_l_cm,piece_w_cm,piece_l_cm,finished_format,finishing_notes,pieces_per_format'),
    sb.from('order_item_stages').select('id,order_item_id,stage_id,sort_order,poste,status,machine_id,done_quantity,validated,notes,started_at,production_stages(code,name_ar,name_fr,is_office)'),
    sb.from('machines').select('id,name,active').order('code'),
    sb.from('workers').select('id,full_name,active').order('full_name'),
    sb.from('stage_assignments').select('item_stage_id,worker_id'),
    sb.from('customers').select('id,name'),
    sb.from('paper_stock_view').select('id,name_ar,name_fr,gsm,width_cm,length_cm,sheets_on_hand').eq('active', true).order('name_ar').order('gsm')
  ]);
  for (const r of R) if (r.error) throw r.error;
  const [or, it, st, mc, wk, as, cu, pp] = R.map(r => r.data || []);
  const fBy = {};
  try { const fr = await sb.from('order_print_files').select('id,order_id,name,mime').limit(300); (fr.data || []).forEach(f => (fBy[f.order_id] ||= []).push(f)); } catch (e) { /* الجدول غير جاهز */ }
  if (or.length === 1 && !openSet.size) openSet.add(or[0].id);
  const cusN = Object.fromEntries(cu.map(c => [c.id, c.name]));
  const wkN = Object.fromEntries(wk.map(w => [w.id, w.full_name]));
  const mcN = Object.fromEntries(mc.map(x => [x.id, x.name]));
  const asBy = {}, stBy = {}, itBy = {}, stById = {}, ordOf = {};
  as.forEach(a => (asBy[a.item_stage_id] ||= []).push(a.worker_id));
  st.filter(s => !s.production_stages?.is_office).forEach(s => { (stBy[s.order_item_id] ||= []).push(s); stById[s.id] = s; });
  it.forEach(i => { (itBy[i.order_id] ||= []).push(i); ordOf[i.id] = i.order_id; });
  const nmx = ps => (S.lang === 'ar' ? ps?.name_ar : ps?.name_fr) || '';
  const label = s => (s.production_stages?.code === 'printing' ? (S.lang === 'ar' ? `${nmx(s.production_stages)} ${s.poste || 1}` : `${nmx(s.production_stages)} · Tirage ${s.poste || 1}`) : nmx(s.production_stages));
  const prog = items => {
    // التقدم = كل المراحل؛ المرحلة المنتهية 100%، والجارية بحسب الكمية المنجزة من كمية البند
    let sum = 0, n = 0;
    for (const i of items) for (const s of (stBy[i.id] || [])) {
      if (s.status === 'skipped') continue;
      n++;
      if (s.status === 'completed') sum += 1;
      else if (Number(s.done_quantity) > 0 && Number(i.quantity) > 0) sum += Math.min(0.99, Number(s.done_quantity) / Number(i.quantity));
    }
    return n ? Math.round(sum / n * 100) : 0;
  };

  const actBtn = s => (s.status === 'pending' ? `<button class="btn" data-start="${s.id}" style="min-height:52px;padding:0 18px;font-size:17px">▶ ${t('p_start')}</button>` : s.status === 'in_progress' ? `<button class="btn" data-fin="${s.id}" style="min-height:52px;padding:0 18px;font-size:17px;background:#1B7F3B;border-color:#1B7F3B">✔ ${t('p_finish')}</button>` : '');
  const dueCol = o => { if (!o.due_date) return '#8A94A6'; if (o.due_date < today) return '#C62828'; const lim = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10); return o.due_date <= lim ? '#E0A100' : '#1B7F3B'; };
  const stageRow = (s, isNext) => {
    const ws = (asBy[s.id] || []).map(id => wkN[id]).filter(Boolean).join('، ');
    const info = [mcN[s.machine_id], ws, s.done_quantity ? `${s.done_quantity}` : '', s.validated ? '✔' : ''].filter(Boolean).join(' · ');
    const hl = isNext ? 'border:2px solid var(--accent,#1D4ED8);border-radius:14px;padding:8px;margin:6px 0;' : '';
    const done = s.status === 'completed';
    return `<div class="row" style="${hl}"><span><b style="font-size:17px">${esc(label(s))}</b>${isNext ? ` <span class="badge" style="background:var(--accent,#1D4ED8);color:#fff">${t('p_next')}</span>` : ''}<br><small style="color:var(--mute)">${esc(info)}</small></span>
    <span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end"><span class="badge" style="${STY[s.status] || ''}">${t('p_' + s.status)}</span>
    ${actBtn(s)}<button class="btn out" data-edit="${s.id}" style="min-height:52px;padding:0 14px;font-size:16px">${t('p_details')}</button></span></div>`;
  };
  const kv = (k, v) => (v ? `<div class="row" style="padding:6px 0"><span>${k}</span><b>${esc(v)}</b></div>` : '');
  const infoBlock = i => {
    const sheet = i.sheet_w_cm && i.sheet_l_cm ? `${Number(i.sheet_w_cm)}×${Number(i.sheet_l_cm)}` : '';
    const piece = i.piece_w_cm && i.piece_l_cm ? `${Number(i.piece_w_cm)}×${Number(i.piece_l_cm)}` : '';
    return `<div class="card" style="background:var(--tint,#f4f6fa);box-shadow:none;margin:8px 0">${kv(t('p_ipaper'), i.paper)}${kv(t('p_igr'), i.grammage)}${kv(t('p_iqty'), i.quantity)}${kv(t('p_isize'), i.size)}${kv(t('p_isheet'), sheet)}${kv(t('p_ipiece'), piece)}${kv(t('p_ipps'), i.pieces_per_sheet)}${kv(t('p_isheets'), i.pieces_per_sheet ? Math.ceil(i.quantity / i.pieces_per_sheet) : '')}${kv(t('p_note'), i.finishing_notes)}</div>`;
  };
  const itemBlock = i => `<div style="margin-top:10px"><b>${esc(i.product_name)}</b> <small>· ${i.quantity}</small>${infoBlock(i)}
    ${(fBy[i.order_id] || []).length ? `<button class="btn" data-rgb="${i.id}" style="min-height:56px;width:100%;font-size:17px">🎨 RGB2CMYK (${fBy[i.order_id].length})</button>` : ''}
    ${(() => { const L = (stBy[i.id] || []).filter(s => s.status !== 'skipped').sort((a, b) => a.sort_order - b.sort_order || a.poste - b.poste); const nx = L.find(s => s.status !== 'completed'); return L.map(s => stageRow(s, nx && nx.id === s.id)).join(''); })()}</div>`;
  const orderCard = o => {
    const items = (itBy[o.id] || []).sort((a, b) => a.line_no - b.line_no);
    const p = prog(items), late = o.due_date && o.due_date < today;
    const names = items.map(i => i.product_name).join(' + ');
    return `<details class="card" data-oid="${o.id}" style="border-inline-start:8px solid ${dueCol(o)}" ${openSet.has(o.id) ? 'open' : ''}>
    <summary style="cursor:pointer;display:flex;flex-direction:column;gap:6px;list-style:none">
    <div class="row" style="border:0;padding:0"><b>${esc(names)}</b><span class="badge ${late ? 'late' : ''}" style="border:2px solid ${dueCol(o)}">${esc(o.due_date || '—')}</span></div>
    ${hide ? '' : `<small style="color:var(--mute)">${esc(o.order_number)} · ${esc(cusN[o.customer_id] || '')}</small>`}
    <div style="display:flex;align-items:center;gap:10px"><div style="flex:1;height:8px;background:#E3E8F0;border-radius:4px"><div style="width:${p}%;height:8px;background:var(--green);border-radius:4px"></div></div><b>${p}%</b></div></summary>
    ${items.map(itemBlock).join('')}${hide ? '' : (() => { const L = items.flatMap(i => (stBy[i.id] || []).filter(x => x.status !== 'skipped' && x.production_stages?.code !== 'delivery')); return L.length && L.every(x => x.status === 'completed') ? waBtn(`data-wa="${o.id}"`) : ''; })()}</details>`;
  };

  const todayView = () => {
    const rows = [];
    for (const o of [...or].sort((a, b) => String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')))) {
      for (const i of (itBy[o.id] || []).sort((a, b) => a.line_no - b.line_no)) {
        const L = (stBy[i.id] || []).filter(x => x.status !== 'skipped').sort((a, b) => a.sort_order - b.sort_order || a.poste - b.poste);
        const nx = L.find(x => x.status !== 'completed');
        if (!nx) continue;
        rows.push(`<div class="card f" style="border-inline-start:8px solid ${dueCol(o)}"><div class="row" style="border:0;padding:0"><b>${esc(i.product_name)}</b><span class="badge" style="border:2px solid ${dueCol(o)}">${esc(o.due_date || '—')}</span></div>${hide ? '' : `<small style="color:var(--mute)">${esc(o.order_number)} · ${esc(cusN[o.customer_id] || '')}</small>`}
        <div class="row" style="border:0;padding:0"><span><b style="font-size:18px">${esc(label(nx))}</b> <small>· ${i.quantity}</small></span><span style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">${actBtn(nx)}<button class="btn out" data-edit="${nx.id}" style="min-height:52px;padding:0 14px;font-size:16px">${t('p_details')}</button></span></div></div>`);
      }
    }
    return rows.join('') || `<div class="muted">${t('p_notask')}</div>`;
  };
  const viewBar = `<div class="grid"><button class="btn ${pView === 'today' ? '' : 'out'}" data-pv="today">${t('p_today')}</button><button class="btn ${pView === 'all' ? '' : 'out'}" data-pv="all">${t('p_allo')}</button></div><small style="color:var(--mute)">${t('p_leg')}</small>`;

  m.innerHTML = `<style>.chip{border:1px solid var(--line);background:#fff;border-radius:16px;padding:8px 16px;min-height:48px;font-size:16px;cursor:pointer}.chip.on{background:#E8EEFA;border-color:var(--navy);color:var(--navy);font-weight:700}</style>
  <button class="btn out" id="flt" style="min-height:56px;font-size:17px;border-color:#D32F2F;color:#B71C1C">🔧 ${t('p_fault')}</button>
  <button class="btn out" id="msgm" style="min-height:56px;font-size:17px">📨 ${S.lang === 'ar' ? 'رسالة للمدير' : 'Message au directeur'}</button>
  <small style="color:var(--mute)">${t('p_leg')}</small>
  ${or.length ? or.map(orderCard).join('') : `<div class="muted">${t('p_none')}</div>`}`;
  m.querySelector('#flt').onclick = async () => { try { const mod = await import(`./fault.js?v=${Date.now()}`); await mod.faultDialog(); } catch (e) { console.error(e); } };
  m.querySelector('#msgm').onclick = () => msgDialog();
  m.querySelectorAll('[data-rgb]').forEach(b => (b.onclick = async () => {
    const item = it.find(x => x.id === b.dataset.rgb); if (!item) return;
    try { const mod = await import(`./rgbhand.js?v=${Date.now()}`); await mod.openRgb(item, fBy[item.order_id] || []); } catch (e) { console.error(e); showAlert(esc(String(e.message || e))); }
  }));
  m.querySelectorAll('details').forEach(d => (d.ontoggle = () => (d.open ? openSet.add(d.dataset.oid) : openSet.delete(d.dataset.oid))));
  m.querySelectorAll('[data-pv]').forEach(b => (b.onclick = () => { pView = b.dataset.pv; render(m); }));
  m.querySelectorAll('[data-start]').forEach(b => (b.onclick = async () => {
    const st = stById[b.dataset.start]; b.disabled = true;
    const now = new Date().toISOString();
    const r = await sb.from('order_item_stages').update({ status: 'in_progress', started_at: st.started_at || now }).eq('id', st.id);
    if (r.error) { b.disabled = false; return await showAlert(esc(t('err') + ': ' + r.error.message)); }
    await sb.from('stage_events').insert({ branch_id: bid, item_stage_id: st.id, event_type: 'started' });
    try { await syncOrder(ordOf[st.order_item_id]); } catch (e) { console.warn(e); }
    openSet.add(ordOf[st.order_item_id]); render(m);
  }));
  m.querySelectorAll('[data-fin]').forEach(b => (b.onclick = () => edit(stById[b.dataset.fin], false, true)));
  m.querySelectorAll('[data-wa]').forEach(b => (b.onclick = async () => { try { const sh = await import('./share.js?v=' + Date.now()); await sh.shareDialog(b.dataset.wa, 'ready'); } catch (e) { console.error(e); } }));
  m.querySelectorAll('[data-edit]').forEach(b => (b.onclick = () => edit(stById[b.dataset.edit])));
  m.querySelectorAll('[data-nedit]').forEach(b => (b.onclick = () => edit(stById[b.dataset.nedit], true)));

  // الورق يُحدَّد مرة واحدة في المكتب؛ هنا يُستنتج تلقائياً
  // القطع في الورقة الكبيرة = فورمات × قطع الفورمة؛ إن كان المحفوظ ناقصاً/خاطئاً تُحسب الفورمات من المقاسات
  const kOf = oi => (Number(oi.pieces_per_format) > 1 ? Math.floor(Number(oi.pieces_per_format)) : 1); // قطع الفورمة
  const fixPps = oi => {
    const ppf = Math.floor(Number(oi.pieces_per_format) || 0); let pps = Math.floor(Number(oi.pieces_per_sheet) || 0);
    if (ppf > 1 && (pps <= ppf || pps % ppf)) {
      const sw = Number(oi.sheet_w_cm), sl = Number(oi.sheet_l_cm), pw = Number(oi.piece_w_cm), pl = Number(oi.piece_l_cm), e = 1e-9;
      if (sw > 0 && sl > 0 && pw > 0 && pl > 0) { const f = Math.max(Math.floor(sw / pw + e) * Math.floor(sl / pl + e), Math.floor(sw / pl + e) * Math.floor(sl / pw + e)); if (f > 0) pps = f * ppf; }
    }
    return pps;
  };
  async function resolvePaper(oi) {
    try {
      let item = oi.paper_item_id || '';
      const sw = Number(oi.sheet_w_cm), sl = Number(oi.sheet_l_cm);
      if (!item && sw > 0 && sl > 0) { const f = findPaperBySheet(oi.paper, oi.grammage, pp, sw, sl); if (f) item = f.id; }
      if (!item) {
        const c = matchPapers(oi.paper, oi.grammage, pp);
        if (c.length === 1) item = c[0].id;
        else if (c.length > 1) {
          // عدة مقاسات: اعرض اقتراحات مرتبة (الأقل هدراً أولاً) ليختار المستخدم
          const ps0 = oi.piece_w_cm > 0 && oi.piece_l_cm > 0 ? { w: Number(oi.piece_w_cm), l: Number(oi.piece_l_cm) } : parseSize(oi.size);
          if (ps0) {
            const ctx0 = await loadCtx(); const list = [];
            for (const p of c) {
              const b = await calcPieces({ w: Number(p.width_cm), l: Number(p.length_cm) }, ps0, Number(oi.quantity || 1), ctx0.params);
              if (!b || !(b.pieces_per_sheet > 0)) continue;
              list.push({ p, pps: b.pieces_per_sheet * kOf(oi), waste: 100 * (1 - b.pieces_per_sheet * ps0.w * ps0.l / (Number(p.width_cm) * Number(p.length_cm))) });
            }
            list.sort((x, y) => (Number(y.p.sheets_on_hand) > 0) - (Number(x.p.sheets_on_hand) > 0) || x.waste - y.waste);
            if (list.length) return { choices: list };
          }
        }
      }
      let pps = fixPps(oi);
      if (item && !pps) {
        const paper = pp.find(x => x.id === item);
        const ps = oi.piece_w_cm > 0 && oi.piece_l_cm > 0 ? { w: Number(oi.piece_w_cm), l: Number(oi.piece_l_cm) } : parseSize(oi.size);
        if (paper && ps) { const ctx = await loadCtx(); const b = await calcPieces({ w: Number(paper.width_cm), l: Number(paper.length_cm) }, ps, Number(oi.quantity || 1), ctx.params); pps = b ? b.pieces_per_sheet * kOf(oi) : 0; }
      }
      return item && pps > 0 ? { item, pps } : null;
    } catch (e) { console.warn('resolvePaper', e); return null; }
  }

  async function addRemnants(s, oi, itemId, pps) {
    try {
      const paper = pp.find(x => x.id === itemId);
      const ps = oi.piece_w_cm > 0 && oi.piece_l_cm > 0 ? { w: Number(oi.piece_w_cm), l: Number(oi.piece_l_cm) } : parseSize(oi.size);
      if (!paper) return { msg: 'ورق غير معروف' };
      if (!ps) return { msg: 'مقاس القطعة غير محدد، لا يمكن حساب الفائض' };
      const sw = Number(paper.width_cm), sl = Number(paper.length_cm);
      const geo = 100 * (1 - (pps * ps.w * ps.l) / (sw * sl));
      if (!(geo > REM_PCT)) return { msg: `الفائض ${geo.toFixed(0)}% فقط (ورقة ${sw}×${sl}، قطعة ${ps.w}×${ps.l}، ${pps}/ورقة) — أقل من 25%` };
      const ctx = await loadCtx();
      const best = await calcPieces({ w: sw, l: sl }, ps, Number(oi.quantity || pps), ctx.params);
      const all = ((best && best.remnant_candidates) || []).map(r => ({ w: r.w, l: r.l, qty: r.qty })).sort((a, b) => b.w * b.l - a.w * a.l);
      const list = all.slice(0, 1); // الفائض الأكبر فقط
      if (!list.length) return { msg: `الفائض ${geo.toFixed(0)}% لكن لا توجد قطعة قابلة للاستعمال (أصغر من الحد الأدنى)` };
      const r = await sb.rpc('paper_add_remnants', { p_stage: s.id, p_item: itemId, p_list: list });
      if (r.error) return { msg: 'خطأ الفائض: ' + r.error.message };
      return r.data && r.data.added > 0 ? r.data : (r.data && r.data.skipped ? null : { msg: 'لم يُضف فائض' });
    } catch (e) { console.warn('remnants', e); return { msg: 'خطأ الفائض: ' + (e.message || e) }; }
  }

  async function syncOrder(orderId) {
    const ids = (itBy[orderId] || []).map(i => i.id);
    if (!ids.length) return;
    const { data } = await sb.from('order_item_stages').select('status,production_stages(code,is_office)').in('order_item_id', ids);
    const all = (data || []).filter(x => !x.production_stages?.is_office);
    const dl = all.filter(x => x.production_stages?.code === 'delivery');
    const rest = all.filter(x => x.production_stages?.code !== 'delivery');
    const done = x => ['completed', 'skipped'].includes(x.status);
    let upd = null;
    if (dl.length && dl.every(x => x.status === 'completed')) upd = { status: 'delivered', delivered_at: new Date().toISOString(), delivered_by: S.profile.user_id };
    else if (rest.length && rest.every(done)) upd = { status: 'ready' };
    else if (all.some(x => x.status !== 'pending')) upd = { status: 'production' };
    if (upd) await sb.from('orders').update(upd).eq('id', orderId);
    return Boolean(upd && upd.status === 'ready' && or.find(x => x.id === orderId)?.status !== 'ready');
  }

  const ppLabel = i => `${S.lang === 'ar' ? i.name_ar : i.name_fr} · ${i.gsm} g · ${Number(i.width_cm)}×${Number(i.length_cm)} (${i.sheets_on_hand})`;
  const showAlert = msg => new Promise(res => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:70;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:420px;border:2px solid #C62828"><b style="color:#C62828">${msg}</b><button class="btn" id="al_ok">${t('p_ok')}</button></div>`;
    document.body.appendChild(d);
    d.querySelector('#al_ok').onclick = () => { d.remove(); res(); };
  });

  const toast = txt => {
    const d = document.createElement('div');
    d.textContent = txt;
    d.style.cssText = 'position:fixed;bottom:96px;left:50%;transform:translateX(-50%);background:#0B0D12;color:#fff;padding:12px 18px;border-radius:12px;z-index:80;font-weight:800;max-width:90%;text-align:center';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 3500);
  };

  // رسالة من مسؤول الإنتاج إلى المدير (بلا اسم زبون ولا سعر)
  function msgDialog() {
    const ar = S.lang === 'ar';
    const kinds = [['ready', ar ? '✅ جاهزة للتسليم' : '✅ Prête'], ['paper', ar ? '📄 نقص ورق' : '📄 Manque de papier'], ['fault', ar ? '🔧 عطل ماكينة' : '🔧 Panne machine'], ['late', ar ? '⏰ تأخير' : '⏰ Retard'], ['note', ar ? '💬 أخرى' : '💬 Autre']];
    let kind = 'note';
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;z-index:60';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:720px;max-height:90vh;overflow:auto;border-radius:16px 16px 0 0">
      <b>📨 ${ar ? 'رسالة للمدير' : 'Message au directeur'}</b>
      <select id="mo" aria-label="order"><option value="">${ar ? 'بخصوص طلبية (اختياري)' : 'À propos d’une commande (facultatif)'}</option>${or.map(o => `<option value="${o.id}">${esc((itBy[o.id] || []).map(i => i.product_name).join(' + ') || '—')} · ${esc(o.due_date || '')}</option>`).join('')}</select>
      <div style="display:flex;flex-wrap:wrap;gap:8px">${kinds.map(k => `<button type="button" class="chip" data-k="${k[0]}">${k[1]}</button>`).join('')}</div>
      <textarea id="mt" rows="4" placeholder="${ar ? 'اكتب الرسالة…' : 'Écrivez le message…'}" style="width:100%;font-size:18px;padding:12px;border-radius:14px;border:1px solid var(--line)"></textarea>
      <div class="err" id="me" role="alert"></div>
      <button class="btn" id="ms" style="min-height:56px">${ar ? 'إرسال' : 'Envoyer'}</button><button class="btn out" id="mc">${t('o_cancel')}</button></div>`;
    document.body.appendChild(d);
    const ta = d.querySelector('#mt');
    d.querySelector('#mc').onclick = () => d.remove();
    d.querySelectorAll('[data-k]').forEach(b => (b.onclick = () => {
      kind = b.dataset.k;
      d.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b));
      const cur = ta.value.trim();
      if (!cur || kinds.some(x => x[1] === cur)) ta.value = kinds.find(x => x[0] === kind)[1];
    }));
    d.querySelector('#ms').onclick = async () => {
      const body = ta.value.trim();
      if (!body) return (d.querySelector('#me').textContent = ar ? 'اكتب الرسالة أو اختر عبارة' : 'Écrivez un message');
      const btn = d.querySelector('#ms');
      btn.disabled = true;
      const r = await sb.from('manager_messages').insert({ branch_id: bid, order_id: d.querySelector('#mo').value || null, kind, body });
      if (r.error) { d.querySelector('#me').textContent = t('err') + ': ' + r.error.message; btn.disabled = false; return; }
      d.remove();
      toast(ar ? '✅ أُرسلت الرسالة إلى المدير' : '✅ Message envoyé');
    };
  }

  const chooseSheet = (choices, oi) => new Promise(res => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:70;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:420px;max-height:85vh;overflow:auto"><b>${S.lang === 'ar' ? 'اختر مقاس الورق الكبير (مرة واحدة لهذه الطلبية)' : 'Choisissez la grande feuille (une seule fois)'}</b>${choices.map((c, k) => `<button class="btn ${k ? 'out' : ''}" data-k="${k}" style="min-height:52px;text-align:start">${k === 0 ? '⭐ ' : (k + 1) + '. '}${Number(c.p.width_cm)}×${Number(c.p.length_cm)} · ${c.pps}/${S.lang === 'ar' ? 'ورقة' : 'feuille'} · ${S.lang === 'ar' ? 'هدر' : 'chute'} ${c.waste.toFixed(1)}% · ${S.lang === 'ar' ? 'مخزون' : 'stock'} ${Number(c.p.sheets_on_hand)}${Number(c.p.sheets_on_hand) <= 0 ? ' ⚠' : ''}</button>`).join('')}<button class="btn out" id="ch_x">${t('o_cancel')}</button></div>`;
    document.body.appendChild(d);
    d.querySelectorAll('[data-k]').forEach(b => (b.onclick = () => { d.remove(); res(choices[Number(b.dataset.k)]); }));
    d.querySelector('#ch_x').onclick = () => { d.remove(); res(null); };
  });

  function edit(s, nOnly, finish) {
    const oi = it.find(x => x.id === s.order_item_id) || {};
    const isP = s.production_stages?.code === 'printing' && (s.poste || 1) === 1;
    // الطباعة: يُدخل العامل عدد التيراج، وكل تيراج = (قطع في الفورمة) قطعة نهائية
    const P = s.production_stages?.code === 'printing' && Number(oi.pieces_per_format) > 1 ? Math.floor(Number(oi.pieces_per_format)) : 1;
    const initQ = P > 1 ? (Number(s.done_quantity) ? Math.round(Number(s.done_quantity) / P) : (finish && oi.quantity ? Math.ceil(Number(oi.quantity) / P) : '')) : (s.done_quantity || (finish ? oi.quantity || '' : '') || '');
    const cur = asBy[s.id] || [], sel = new Set(cur);
    const lwKey = 'lastw_' + (s.production_stages?.code || '');
    if (!nOnly && !cur.length) { try { JSON.parse(localStorage.getItem(lwKey) || '[]').forEach(id => { if (wk.some(w => w.id === id && w.active)) sel.add(id); }); } catch (e) {} }
    let done = s.status === 'completed' || Boolean(finish);
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.4);display:flex;align-items:flex-end;justify-content:center;z-index:50';
    o.innerHTML = `<div class="card f" style="width:100%;max-width:720px;max-height:90vh;overflow:auto;border-radius:16px 16px 0 0">
    <b>${esc(label(s))}</b>
    ${nOnly ? '<div id="e_w" hidden></div>' : `<small>${t('p_workers')}</small>
    <div id="e_w" style="display:flex;flex-wrap:wrap;gap:6px">${wk.filter(w => w.active || sel.has(w.id)).map(w => `<button type="button" class="chip ${sel.has(w.id) ? 'on' : ''}" data-w="${w.id}">${esc(w.full_name)}</button>`).join('')}</div>`}
    ${P > 1 ? `<small style="font-weight:700">🔁 ${S.lang === 'ar' ? `أدخل عدد التيراج (كل تيراج = ${P} قطعة)` : `Saisissez le nombre de tirages (1 tirage = ${P} pièces)`}</small>` : ''}
    <input id="e_q" type="number" inputmode="decimal" min="0" value="${initQ}" placeholder="${t('p_qty')}" style="font-size:24px;font-weight:700;min-height:60px;text-align:center">
    <div style="display:flex;flex-wrap:wrap;gap:8px">${[10, 50, 100, 500, 1000].map(n => `<button type="button" class="chip" data-add="${n}">+${n}</button>`).join('')}${oi.quantity ? `<button type="button" class="chip" id="e_all">${t('p_all')} ${P > 1 ? Math.ceil(Number(oi.quantity) / P) : oi.quantity}</button>` : ''}</div>
    ${nOnly ? '<span id="e_d" hidden></span>' : `<button type="button" class="chip ${done ? 'on' : ''}" id="e_d">${t('p_done')}</button>`}
    ${isP ? `<small>${P > 1 ? (S.lang === 'ar' ? 'الهدر (عدد التيراج التالف)' : 'Gâche (nombre de tirages)') : (S.lang === 'ar' ? 'الهدر (عدد القطع التالفة)' : 'Gâche (nombre de pièces)')}</small>
    <input id="e_wa" type="number" inputmode="numeric" min="0" step="1" placeholder="0" style="font-size:20px;min-height:52px;text-align:center">
    <div id="e_sh" class="muted" style="font-weight:700"></div>` : ''}
    <div class="err" id="e_e" role="alert"></div>
    <div style="position:sticky;bottom:0;background:#fff;padding:8px 0;display:flex;flex-direction:column;gap:8px">
    <button class="btn" id="e_s" style="min-height:56px;font-size:18px">${t('o_save')}</button>
    ${!nOnly && s.production_stages?.code === 'printing' ? `<button class="btn out" id="e_p">${t('p_poste')}</button>` : ''}
    <button class="btn out" id="e_c" style="min-height:52px">${t('o_cancel')}</button></div></div>`;
    document.body.appendChild(o);
    const close = () => o.remove();
    const q = x => o.querySelector(x);
    q('#e_c').onclick = close;
    o.querySelectorAll('[data-add]').forEach(b => (b.onclick = () => { q('#e_q').value = Number(q('#e_q').value || 0) + Number(b.dataset.add); }));
    const upSh = () => { const el = q('#e_sh'); if (!el) return; const pps = fixPps(oi), n = (Number(q('#e_q').value || 0) + Math.floor(Number(q('#e_wa').value || 0))) * P; el.textContent = pps > 0 && n > 0 ? (S.lang === 'ar' ? `سيُنقص من المخزون: ${Math.ceil(n / pps)} ورقة` : `Sera déduit du stock : ${Math.ceil(n / pps)} feuilles`) : ''; };
    ['#e_q', '#e_wa'].forEach(i => q(i) && q(i).addEventListener('input', upSh));
    o.querySelectorAll('[data-add],#e_all').forEach(b => b.addEventListener('click', upSh));
    upSh();
    if (q('#e_all')) q('#e_all').onclick = () => { q('#e_q').value = P > 1 ? Math.ceil(Number(oi.quantity) / P) : oi.quantity; };
    if (nOnly || sel.size) setTimeout(() => { try { q('#e_q').focus(); q('#e_q').select(); } catch (e) {} }, 50);
    q('#e_w').onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; sel.has(b.dataset.w) ? sel.delete(b.dataset.w) : sel.add(b.dataset.w); b.classList.toggle('on'); };
    q('#e_d').onclick = e => { done = !done; e.target.classList.toggle('on', done); };
    if (q('#e_p')) q('#e_p').onclick = async () => {
      const max = Math.max(...(stBy[s.order_item_id] || []).filter(x => x.stage_id === s.stage_id).map(x => x.poste || 0), 0);
      const { error } = await sb.from('order_item_stages').insert({ branch_id: bid, order_item_id: s.order_item_id, stage_id: s.stage_id, sort_order: s.sort_order, poste: max + 1 });
      if (error) return (q('#e_e').textContent = t('err') + ': ' + error.message);
      openSet.add(ordOf[s.order_item_id]); close(); render(m);
    };
    q('#e_s').onclick = async () => {
      const err = x => (q('#e_e').textContent = x);
      const btn = q('#e_s'); btn.disabled = true;
      try {
        const qn = Number(q('#e_q').value || 0) * P, now = new Date().toISOString();
        const full = qn > 0 && Number(oi.quantity) > 0 && qn >= Number(oi.quantity);
        const status = full ? 'completed' : nOnly ? (s.status === 'pending' && qn > 0 ? 'in_progress' : s.status) : done ? 'completed' : (qn > 0 || sel.size ? 'in_progress' : (s.status === 'completed' ? 'in_progress' : s.status));
        let pick = null;
        if (isP) {
          const wastePcs = Math.max(0, Math.floor(Number(q('#e_wa').value || 0))) * P;
          let rs = await resolvePaper(oi);
          if (rs && rs.choices) {
            const ch = await chooseSheet(rs.choices, oi);
            if (!ch) { btn.disabled = false; return; }
            const up = { paper_item_id: ch.p.id, sheet_w_cm: Number(ch.p.width_cm), sheet_l_cm: Number(ch.p.length_cm), pieces_per_sheet: ch.pps };
            const ru = await sb.from('order_items').update(up).eq('id', oi.id);
            if (ru.error) throw ru.error;
            Object.assign(oi, up);
            rs = { item: ch.p.id, pps: ch.pps };
          }
          if (rs) {
            // الورق المسحوب = (المنجز + الهدر) ÷ القطع في الورقة، مقرَّباً للأعلى
            const wSheets = Math.ceil((qn + wastePcs) / rs.pps) - Math.ceil(qn / rs.pps);
            pick = { item: rs.item, pps: rs.pps, waste: wSheets };
          } else if (qn > 0) pick = { none: true };
        }
        let note = '';
        const upd = { status, done_quantity: qn };
        if (status === 'in_progress' && !s.started_at) upd.started_at = now;
        if (status === 'completed') { upd.finished_at = now; if (!s.started_at) upd.started_at = now; }
        const r1 = await sb.from('order_item_stages').update(upd).eq('id', s.id);
        if (r1.error) throw r1.error;
        if (pick && pick.none) note = { text: t('p_nopaper'), red: true };
        if (pick && pick.item && pick.pps >= 1 && upd.done_quantity > 0) {
          const rr = await sb.rpc('paper_auto_deduct', { p_stage: s.id, p_item: pick.item, p_pps: pick.pps, p_waste: Math.max(0, pick.waste) });
          if (rr.error) {
            if (/insufficient stock/i.test(rr.error.message || '')) { note = { text: (S.lang === 'ar' ? 'المخزون لا يكفي: لم يُخصم شيء. أضف كمية أو اجرِ جرداً ثم أعد التسجيل' : 'Stock insuffisant : rien n’a été déduit. Ajoutez du papier puis réenregistrez'), red: true }; pick = null; }
            else throw rr.error;
          }
          const d = rr.error ? {} : (rr.data || {});
          if (d.deducted > 0) note += `${t('p_ded')}: ${d.deducted}`;
          if (d.short > 0) note += `${note ? '<br>' : ''}${t('p_short')} ${d.short} ${t('p_sh')}`;
          const ad = pick ? await addRemnants(s, oi, pick.item, Math.max(1, Math.round(pick.pps / kOf(oi)))) : null;
          if (ad) note += `${note ? '<br>' : ''}${ad.msg ? '♻ ' + ad.msg : '♻ ' + t('p_rem') + ': ' + (ad.items || []).map(x => `${x.w}×${x.l} (${x.qty})`).join('، ')}`;
          if (pick) note = { text: note, red: d.short > 0 };
        }
        const ev = [];
        if (status !== s.status && status === 'in_progress') ev.push({ event_type: 'started' });
        if (status !== s.status && status === 'completed') ev.push({ event_type: 'completed' });
        if ([...sel].sort().join() !== [...cur].sort().join()) {
          const d = await sb.from('stage_assignments').delete().eq('item_stage_id', s.id);
          if (d.error) throw d.error;
          if (sel.size) { const i = await sb.from('stage_assignments').insert([...sel].map(w => ({ item_stage_id: s.id, worker_id: w, branch_id: bid }))); if (i.error) throw i.error; }
          ev.push({ event_type: 'assigned', note: [...sel].map(w => wkN[w]).join('، ') });
        }
        if (upd.done_quantity !== Number(s.done_quantity || 0)) ev.push({ event_type: 'quantity', quantity: upd.done_quantity });
        if (ev.length) await sb.from('stage_events').insert(ev.map(e => ({ branch_id: bid, item_stage_id: s.id, ...e })));
        if (sel.size && !nOnly) { try { localStorage.setItem(lwKey, JSON.stringify([...sel])); } catch (e) {} }
        const becameReady = await syncOrder(ordOf[s.order_item_id]);
        openSet.add(ordOf[s.order_item_id]); close();
        if (note && note.text && (note.red || note.text.includes('♻'))) await showAlert(note.text);
        if (becameReady && S.profile.role === 'manager') { try { const sh = await import('./share.js?v=' + Date.now()); await sh.shareDialog(ordOf[s.order_item_id], 'ready'); } catch (e) { console.warn(e); } }
        else if (becameReady) toast(S.lang === 'ar' ? '✅ اكتملت الطلبية، وتم إبلاغ المدير تلقائيًا' : '✅ Commande terminée, le directeur est informé');
        render(m);
      } catch (e) { console.error(e); err(t('err') + ': ' + (e.message || e)); btn.disabled = false; }
    };
  }
}
