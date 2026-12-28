import { sb, S, t, $, esc, addText } from './core.js';
import { loadCtx, prepItem, calcPieces, findPaperBySheet, matchPapers } from './autoprep.js';
addText({
ar:{f_none:'لا توجد طلبيات في المكتب',f_pending:'لم تبدأ',f_in_progress:'جارية',f_completed:'منتهية',f_feas:'قص الورق الكبير',f_info:'الورق',f_sw:'عرض الورقة الكبيرة (سم)',f_sl:'طول الورقة الكبيرة (سم)',f_pw:'عرض القطعة (سم)',f_pl:'طول القطعة (سم)',f_pps:'عدد القطع في الورقة الكبيرة',f_calc:'احسب تلقائياً',f_save:'حفظ',f_res:'القطع في الورقة',f_sheets:'أوراق لازمة',f_waste:'هدر',f_saved:'تم الحفظ',f_needall:'أدخل مقاس الورقة الكبيرة ومقاس القطعة',f_calcerr:'تعذّر الحساب',f_send:'إرسال إلى الإنتاج',f_force:'تأكيد الإرسال رغم ذلك',f_unfin:'مراحل لم تكتمل:',f_qty:'الكمية',f_settings:'إعدادات القص',f_warn20:'⚠ الهدر أكبر من 20%',f_report:'دراسة الجدوى — إرسال واتساب'},
fr:{f_none:'Aucune commande au bureau',f_pending:'Non commencée',f_in_progress:'En cours',f_completed:'Terminée',f_feas:'Coupe du grand papier',f_info:'Papier',f_sw:'Largeur grande feuille (cm)',f_sl:'Longueur grande feuille (cm)',f_pw:'Largeur pièce (cm)',f_pl:'Longueur pièce (cm)',f_pps:'Pièces par grande feuille',f_calc:'Calculer',f_save:'Enregistrer',f_res:'Pièces par feuille',f_sheets:'Feuilles nécessaires',f_waste:'Chute',f_saved:'Enregistré',f_needall:'Saisissez la grande feuille et la pièce',f_calcerr:'Calcul impossible',f_send:'Envoyer en production',f_force:'Envoyer quand même',f_unfin:'Étapes non terminées :',f_qty:'Quantité',f_settings:'Réglages de coupe',f_warn20:'⚠ Chute supérieure à 20 %',f_report:'Étude de faisabilité — WhatsApp'}});

// الهدر الحقيقي = المساحة غير المستعملة من الورقة الكبيرة (بما فيها الفائض القابل لإعادة الاستعمال)
const wasteOf = (sw, sl, pw, pl, pps) => (sw > 0 && sl > 0 && pw > 0 && pl > 0 && pps > 0 ? Math.max(0, 100 * (1 - (pps * pw * pl) / (sw * sl))) : null);
const resLine = (i, sw, sl, pw, pl, pps, q, fm) => {
  if (!(pps > 0)) return '';
  const d = fm > 0 ? fm : pps; // الأوراق = كمية السحب ÷ الفورمات في الورقة الكبيرة
  const w = wasteOf(sw, sl, pw, pl, d);
  return `${t('f_res')}: ${pps} · ${t('f_sheets')}: ${Math.ceil(q / d)}${w == null ? '' : ` · ${t('f_waste')}: ${w.toFixed(1)}%${w > 20 ? ' ' + t('f_warn20') : ''}`}`;
};
const OFFICE = ['feasibility', 'design', 'plates', 'die_check', 'montage', 'client_approval'];
const open = new Set(), forced = new Set();

export async function render(m) {
  const R = await Promise.all([
    sb.from('orders').select('id,order_number,customer_id,due_date,design_source,status').eq('hidden', false).eq('released', false).not('status', 'in', '(delivered,cancelled)').order('due_date', { ascending: true, nullsFirst: false }),
    sb.from('customers').select('id,name'),
    loadCtx()
  ]);
  if (R[0].error) throw R[0].error;
  if (R[1].error) throw R[1].error;
  const orders = R[0].data || [], cName = Object.fromEntries((R[1].data || []).map(c => [c.id, c.name])), ctx = R[2];
  for (const o of orders) { const { error } = await sb.rpc('office_prepare', { p_order: o.id }); if (error) throw error; }
  const ids = orders.map(o => o.id);
  const isM = S.profile.role === 'manager', fBy = {};
  if (isM && ids.length) { try { const fr = await sb.from('order_print_files').select('id,order_id,name,mime,size_bytes').in('order_id', ids).order('created_at'); (fr.data || []).forEach(f => (fBy[f.order_id] ||= []).push(f)); } catch (e) { /* الجدول غير جاهز */ } }
  let its = ids.length ? (await sb.from('order_items').select('*').in('order_id', ids).order('line_no')).data || [] : [];
  // تعبئة تلقائية لما لم يُعبَّأ بعد
  for (const i of its) {
    const upd = await prepItem(i, ctx);
    if (Object.keys(upd).length) { const { error } = await sb.from('order_items').update(upd).eq('id', i.id); if (!error) Object.assign(i, upd); }
  }
  const sts = its.length ? (await sb.from('order_item_stages').select('id,order_item_id,status,done_quantity,production_stages(code,name_ar,name_fr,is_office)').in('order_item_id', its.map(i => i.id))).data || [] : [];
  const office = sts.filter(s => s.production_stages?.is_office);
  const nm = s => (S.lang === 'ar' ? s.production_stages?.name_ar : s.production_stages?.name_fr);

  const stageRow = s => `<div class="row"><b>${esc(nm(s))}</b><span style="display:flex;gap:4px">${['pending', 'in_progress', 'completed'].map(k => `<button class="btn ${s.status === k ? '' : 'out'}" data-st="${s.id}" data-v="${k}" style="min-height:40px;padding:0 9px;font-size:14px">${t('f_' + k)}</button>`).join('')}</span></div>`;
  const itemBlock = i => {
    const ss = office.filter(s => s.order_item_id === i.id && s.status !== 'skipped').sort((a, b) => OFFICE.indexOf(a.production_stages.code) - OFFICE.indexOf(b.production_stages.code));
    const info = [i.paper, i.grammage && i.grammage + ' g', i.size].filter(Boolean).join(' · ');
    return `<div class="card f" data-item="${i.id}"><b>${esc(i.product_name)}</b> <small>· ${t('f_qty')}: ${i.quantity}${info ? ' · ' + esc(info) : ''}</small>
    ${ss.map(stageRow).join('')}
    ${ss.some(x => ['plates', 'die_check'].includes(x.production_stages.code) && x.status !== 'completed') ? `<div class="card" role="alert" style="border:2px solid #C62828;color:#C62828;box-shadow:none"><b>⚠ ${S.lang === 'ar' ? 'هل توفّر؟ (الألواح / فورم ديكوب غير مؤكدة)' : 'Disponible ? (plaques / moule non confirmés)'}</b></div>` : ''}
    <b style="margin-top:6px">${t('f_feas')}</b>
    <div class="grid" data-sel><select data-pt aria-label="paper type"></select><select data-gs aria-label="grammage"></select></div>
    <div data-sizes class="f"></div>
    <div class="grid"><label><small>${t('f_sw')}</small><input data-k="sw" type="number" inputmode="decimal" step="any" min="0" value="${i.sheet_w_cm ?? ''}"></label><label><small>${t('f_sl')}</small><input data-k="sl" type="number" inputmode="decimal" step="any" min="0" value="${i.sheet_l_cm ?? ''}"></label></div>
    <div class="grid"><label><small>${t('f_pw')}</small><input data-k="pw" type="number" inputmode="decimal" step="any" min="0" value="${i.piece_w_cm ?? ''}"></label><label><small>${t('f_pl')}</small><input data-k="pl" type="number" inputmode="decimal" step="any" min="0" value="${i.piece_l_cm ?? ''}"></label></div>
    <div class="grid"><label><small>${S.lang === 'ar' ? 'فورمات في الورقة الكبيرة' : 'Formats par grande feuille'}</small><input data-k="fmt" type="number" inputmode="numeric" min="1" step="1" placeholder="4" value="${Number(i.pieces_per_format) > 1 && Number(i.pieces_per_sheet) > 0 && Number(i.pieces_per_sheet) % Number(i.pieces_per_format) === 0 && Number(i.pieces_per_sheet) !== Number(i.pieces_per_format) ? Number(i.pieces_per_sheet) / Number(i.pieces_per_format) : ''}"></label><label><small>${S.lang === 'ar' ? 'قطع في الفورمة (تيراج واحد)' : 'Pièces par format (1 tirage)'}</small><input data-k="ppf" type="number" inputmode="numeric" min="1" step="1" placeholder="10" value="${Number(i.pieces_per_format) > 1 ? Number(i.pieces_per_format) : ''}"></label></div>
    <div class="grid"><label><small>${t('f_pps')}</small><input data-k="pps" type="number" inputmode="numeric" min="1" step="1" readonly style="background:#EEF1F6" value="${i.pieces_per_sheet ?? ''}"></label><button class="btn out" data-calc="${i.id}" style="align-self:end">${t('f_calc')}</button></div>
    <div data-res class="muted">${resLine(i, Number(i.sheet_w_cm), Number(i.sheet_l_cm), Number(i.piece_w_cm), Number(i.piece_l_cm), Number(i.pieces_per_sheet), i.quantity, Number(i.pieces_per_format) > 1 && Number(i.pieces_per_sheet) % Number(i.pieces_per_format) === 0 ? Number(i.pieces_per_sheet) / Number(i.pieces_per_format) : 0)}</div><div class="err" data-e role="alert"></div>
    <button class="btn" data-fs="${i.id}">${t('f_save')}</button></div>`;
  };
  const pct = mine => {
    let n = 0, sum = 0;
    for (const i of mine) for (const x of sts.filter(y => y.order_item_id === i.id && y.status !== 'skipped')) {
      n++;
      if (x.status === 'completed') sum += 1;
      else if (Number(x.done_quantity) > 0 && Number(i.quantity) > 0) sum += Math.min(0.99, Number(x.done_quantity) / Number(i.quantity));
    }
    return n ? Math.round(sum / n * 100) : 0;
  };
  const orderCard = o => {
    const mine = its.filter(i => i.order_id === o.id).sort((a, b) => a.line_no - b.line_no);
    const pc = pct(mine);
    return `<details class="card" data-oid="${o.id}" ${open.has(o.id) ? 'open' : ''}><summary style="cursor:pointer;list-style:none">
      <div class="row" style="border:0;padding:0"><b>${esc(mine.map(i => i.product_name).join(' + '))}</b><span class="badge">${esc(o.due_date || '—')}</span></div>
      <small style="color:var(--mute)">${esc(o.order_number)} · ${esc(cName[o.customer_id] || '')}</small>
      <div style="display:flex;align-items:center;gap:10px;margin-top:6px"><div style="flex:1;height:8px;background:#E3E8F0;border-radius:4px"><div style="width:${pc}%;height:8px;background:var(--green);border-radius:4px"></div></div><b>${pc}%</b></div></summary>
      ${mine.map(itemBlock).join('')}
      ${isM ? `<div class="card f" data-files="${o.id}" style="box-shadow:none"><b>🎨 RGB2CMYK — ${S.lang === 'ar' ? 'ملف للإنتاج (PDF أو PNG، اختياري)' : 'Fichier pour la production (PDF/PNG, facultatif)'}</b>
        ${(fBy[o.id] || []).map(f => `<div class="row"><span>📎 ${esc(f.name)} <small>(${Math.max(1, Math.round(f.size_bytes / 1024))} KB)</small></span><button class="btn out" data-fdel="${f.id}" style="min-height:44px;padding:0 12px">🗑</button></div>`).join('')}
        <input type="file" data-fup="${o.id}" multiple accept="application/pdf,image/png,image/jpeg,.pdf,.png,.jpg,.jpeg">
        <small class="muted">${S.lang === 'ar' ? 'حتى 15 ميغابايت للملف. يُحذف تلقائيًا عند انتهاء مراحل الطباعة.' : '15 Mo max. Supprimé automatiquement à la fin de l’impression.'}</small><div class="err" data-fe role="alert"></div></div>` : ''}
      <div class="f"><div class="err" data-oe role="alert"></div>${S.profile.role === 'manager' ? `<button class="btn out" data-rpt="${o.id}" style="min-height:52px">📊 ${t('f_report')}</button>` : ''}<button class="btn" data-send="${o.id}">${t('f_send')}</button></div></details>`;
  };
  m.innerHTML = `${orders.length ? orders.map(orderCard).join('') : `<div class="muted">${t('f_none')}</div>`}`;
  m.querySelectorAll('details').forEach(d => (d.ontoggle = () => (d.open ? open.add(d.dataset.oid) : open.delete(d.dataset.oid))));

  m.querySelectorAll('[data-fup]').forEach(inp => (inp.onchange = async () => {
    const box = inp.closest('[data-files]'), e = box.querySelector('[data-fe]'); e.textContent = '';
    const rd = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); });
    for (const f of inp.files) {
      const mime = f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : '');
      if (!/^(application\/pdf|image\/png|image\/jpeg)$/.test(mime)) { e.textContent = (S.lang === 'ar' ? 'نوع غير مدعوم: ' : 'Type non pris en charge : ') + f.name; continue; }
      if (f.size > 15 * 1024 * 1024) { e.textContent = (S.lang === 'ar' ? 'أكبر من 15 ميغابايت: ' : 'Plus de 15 Mo : ') + f.name; continue; }
      try {
        const data = await rd(f);
        const { error } = await sb.from('order_print_files').insert({ branch_id: S.profile.branch_id, order_id: inp.dataset.fup, name: f.name, mime, size_bytes: f.size, data });
        if (error) { e.textContent = t('err') + ': ' + error.message; return; }
      } catch (x) { e.textContent = String(x.message || x); return; }
    }
    render(m);
  }));
  m.querySelectorAll('[data-fdel]').forEach(b => (b.onclick = async () => {
    if (!confirm(S.lang === 'ar' ? 'حذف هذا الملف؟' : 'Supprimer ce fichier ?')) return;
    const { error } = await sb.from('order_print_files').delete().eq('id', b.dataset.fdel);
    if (error) return alert(t('err') + ': ' + error.message);
    render(m);
  }));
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
  // فورمات × قطع الفورمة = القطع في الورقة الكبيرة (يُحسب تلقائياً)
  m.querySelectorAll('[data-item]').forEach(c => {
    const upd = () => {
      const f = Number(c.querySelector('[data-k=fmt]').value), p = Number(c.querySelector('[data-k=ppf]').value) || 1;
      if (!(f > 0)) return;
      const tot = Math.floor(f) * Math.floor(p), i = its.find(x => x.id === c.dataset.item);
      c.querySelector('[data-k=pps]').value = tot;
      c.querySelector('[data-res]').textContent = resLine(i, Number(c.querySelector('[data-k=sw]').value), Number(c.querySelector('[data-k=sl]').value), Number(c.querySelector('[data-k=pw]').value), Number(c.querySelector('[data-k=pl]').value), tot, Number(i.quantity), Math.floor(f));
    };
    ['fmt', 'ppf'].forEach(k => (c.querySelector(`[data-k=${k}]`).oninput = upd));
    c._upd = upd;
    // تعبئة تلقائية: فورمات الورقة الكبيرة من المقاسات، وقطع الفورمة من (إجمالي القطع ÷ كمية السحب)
    try {
      const g = k => Number(c.querySelector(`[data-k=${k}]`).value), ii = its.find(x => x.id === c.dataset.item) || {};
      const fe = c.querySelector('[data-k=fmt]'), pe = c.querySelector('[data-k=ppf]');
      if (!pe.value) { const tq = Number(ii.quantity), pc = Number(ii.qty_pcs); if (tq > 0 && pc > tq && pc % tq === 0) pe.value = pc / tq; }
      if (!fe.value && g('sw') > 0 && g('sl') > 0 && g('pw') > 0 && g('pl') > 0) {
        const e = 1e-9, f = Math.max(Math.floor(g('sw') / g('pw') + e) * Math.floor(g('sl') / g('pl') + e), Math.floor(g('sw') / g('pl') + e) * Math.floor(g('sl') / g('pw') + e));
        if (f > 0) fe.value = f;
      }
      upd();
    } catch (x) { console.warn('auto fmt', x); }
  });
  const num = (c, k) => (val(c, k).value === '' ? null : Number(val(c, k).value));

  // ===== اختيار الورق من المخزون: النوع ← الوزن ← المقاسات (الأقل هدراً أولاً) =====
  const ar = S.lang === 'ar';
  const pnm = p => (ar ? p.name_ar : p.name_fr) || p.name_ar || '';
  const typeKeys = [...new Set(ctx.papers.map(pnm))];
  const norm0 = x => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const guessType = i => typeKeys.find(k => norm0(i.paper) && (norm0(k) === norm0(i.paper) || norm0(k).includes(norm0(i.paper)) || norm0(i.paper).includes(norm0(k)))) || '';
  async function fillSizes(c) {
    const i = its.find(x => x.id === c.dataset.item), sel = c.querySelector('[data-pt]'), gsel = c.querySelector('[data-gs]'), box = c.querySelector('[data-sizes]');
    const tp = sel.value, gs = gsel.value;
    const auto = matchPapers(i.paper, i.grammage, ctx.papers);
    c.querySelector('[data-sel]').style.display = auto.length ? 'none' : '';
    const pw = num(c, 'pw'), pl = num(c, 'pl'), q = Number(i.quantity);
    const manual = !auto.length && tp && gs;
    const list = auto.length ? auto : manual ? ctx.papers.filter(p => pnm(p) === tp && String(p.gsm) === gs) : ctx.papers;
    const rows = [];
    for (const p of list) {
      let pps = 0;
      if (pw > 0 && pl > 0) { try { const b = await calcPieces({ w: Number(p.width_cm), l: Number(p.length_cm) }, { w: pw, l: pl }, q, ctx.params); pps = b ? b.pieces_per_sheet : 0; } catch (e) {} }
      rows.push({ p, pps, w: pps > 0 ? wasteOf(Number(p.width_cm), Number(p.length_cm), pw, pl, pps) : null });
    }
    const ok = rows.filter(r => r.pps > 0);
    ok.sort((a, b) => a.w - b.w);
    const bestId = ok.length ? ok[0].p.id : null;
    rows.sort((a, b) => (a.pps > 0 ? 0 : 1) - (b.pps > 0 ? 0 : 1) || (a.w ?? 0) - (b.w ?? 0));
    const shown = auto.length || manual ? rows : rows.slice(0, 8);
    const hint = auto.length ? '' : `<div class="muted">${ar ? 'لم أطابق ورق الطلبية بالمخزون — هذه أقل المقاسات هدراً من كل المخزون (يمكنك التضييق بالنوع والوزن)' : 'Papier non reconnu : meilleurs formats de tout le stock (filtrez par type/grammage)'}</div>`;
    box.innerHTML = hint + shown.map(r => {
      const p = r.p, need = r.pps > 0 ? Math.ceil(q / r.pps) : 0, short = r.pps > 0 && Number(p.sheets_on_hand) < need;
      const line = `${auto.length ? '' : (ar ? p.name_ar : (p.name_fr || p.name_ar)) + ' ' + p.gsm + 'g · '}${Number(p.width_cm)}×${Number(p.length_cm)}${r.pps > 0 ? ` · ${r.pps}/${ar ? 'ورقة' : 'feuille'} · ${ar ? 'هدر' : 'chute'} ${r.w.toFixed(1)}%` : (pw > 0 && pl > 0 ? ` · ${ar ? 'القطعة لا تتسع' : 'ne rentre pas'}` : '')} · ${ar ? 'مخزون' : 'stock'} ${p.sheets_on_hand}${short ? ' ⚠' : ''}`;
      const rem = /\((فائض|reste)\)/i.test(`${p.name_ar || ''} ${p.name_fr || ''}`);
      return `<button type="button" class="btn ${p.id === bestId ? '' : 'out'}" data-pick="${p.id}" data-pps="${r.pps}" style="min-height:52px;text-align:start">${p.id === bestId ? (ar ? '⭐ الأقل هدراً · ' : '⭐ Moins de chute · ') : ''}${rem ? '♻ ' : ''}${esc(line)}</button>`;
    }).join('') || `<div class="muted">${ar ? 'لا توجد مقاسات' : 'Aucun format'}</div>`;
    box.querySelectorAll('[data-pick]').forEach(b => (b.onclick = () => {
      const p = ctx.papers.find(x => x.id === b.dataset.pick);
      val(c, 'sw').value = Number(p.width_cm); val(c, 'sl').value = Number(p.length_cm);
      c.dataset.pid = p.id;
      if (Number(b.dataset.pps) > 0) { val(c, 'pps').value = b.dataset.pps; c.querySelector('[data-res]').textContent = resLine(i, Number(p.width_cm), Number(p.length_cm), pw, pl, Number(b.dataset.pps), q); }
      box.querySelectorAll('[data-pick]').forEach(x => (x.style.outline = x === b ? '3px solid var(--blue, #1d7fe0)' : ''));
    }));
    // لم يُحدَّد مقاس بعد: اقترح الأفضل تلقائياً (يبقى لك التغيير والحفظ)
    if (bestId && (auto.length || manual) && !(num(c, 'sw') > 0) && !c.dataset.auto) { c.dataset.auto = '1'; const bb = box.querySelector(`[data-pick="${bestId}"]`); if (bb) bb.click(); }
  }
  function fillGs(c, keepGs) {
    const tp = c.querySelector('[data-pt]').value, g = c.querySelector('[data-gs]');
    const gs = [...new Set(ctx.papers.filter(p => pnm(p) === tp).map(p => p.gsm))].sort((a, b) => a - b);
    const i = its.find(x => x.id === c.dataset.item), want = String(keepGs ?? '');
    g.innerHTML = `<option value="">${ar ? 'الوزن' : 'Grammage'}</option>` + gs.map(x => `<option value="${x}" ${String(x) === want ? 'selected' : ''}>${x} g</option>`).join('');
    if (!g.value && gs.length === 1) g.value = String(gs[0]);
  }
  m.querySelectorAll('[data-item]').forEach(c => {
    const i = its.find(x => x.id === c.dataset.item), sel = c.querySelector('[data-pt]');
    if (!sel || !i) return;
    const g0 = guessType(i);
    sel.innerHTML = `<option value="">${ar ? 'نوع الورق' : 'Type de papier'}</option>` + typeKeys.map(k => `<option value="${esc(k)}" ${k === g0 ? 'selected' : ''}>${esc(k)}</option>`).join('');
    fillGs(c, i.grammage);
    sel.onchange = () => { fillGs(c); fillSizes(c); };
    c.querySelector('[data-gs]').onchange = () => fillSizes(c);
    ['pw', 'pl'].forEach(k => (val(c, k).onchange = () => fillSizes(c)));
    ['sw', 'sl'].forEach(k => (val(c, k).oninput = () => { delete c.dataset.pid; }));
    fillSizes(c);
  });
  m.querySelectorAll('[data-calc]').forEach(b => (b.onclick = async () => {
    const c = b.closest('[data-item]'), i = its.find(x => x.id === b.dataset.calc), e = c.querySelector('[data-e]'), r = c.querySelector('[data-res]');
    e.textContent = '';
    const sw = num(c, 'sw'), sl = num(c, 'sl'), pw = num(c, 'pw'), pl = num(c, 'pl');
    if (!(sw > 0 && sl > 0 && pw > 0 && pl > 0)) return (e.textContent = t('f_needall'));
    try {
      const best = await calcPieces({ w: sw, l: sl }, { w: pw, l: pl }, Number(i.quantity), ctx.params);
      if (!best) return (e.textContent = t('f_calcerr'));
      val(c, 'fmt').value = best.pieces_per_sheet;
      if (c._upd) c._upd(); else { val(c, 'pps').value = best.pieces_per_sheet; r.textContent = resLine(i, sw, sl, pw, pl, best.pieces_per_sheet, Number(i.quantity)); }
    } catch (x) { console.error(x); e.textContent = t('f_calcerr') + ': ' + (x.message || x); }
  }));
  m.querySelectorAll('[data-fs]').forEach(b => (b.onclick = async () => {
    const c = b.closest('[data-item]'), e = c.querySelector('[data-e]'), i = its.find(x => x.id === b.dataset.fs);
    const sw = num(c, 'sw'), sl = num(c, 'sl');
    const found = sw > 0 && sl > 0 ? findPaperBySheet(i.paper, i.grammage, ctx.papers, sw, sl) : null;
    const upd = { sheet_w_cm: sw, sheet_l_cm: sl, piece_w_cm: num(c, 'pw'), piece_l_cm: num(c, 'pl'), pieces_per_sheet: num(c, 'pps') === null ? null : Math.floor(num(c, 'pps')), pieces_per_format: Math.max(1, Math.floor(num(c, 'ppf') || 1)), paper_item_id: (() => { const ch = ctx.papers.find(x => x.id === c.dataset.pid); return ch && Number(ch.width_cm) === sw && Number(ch.length_cm) === sl ? ch.id : (found ? found.id : i.paper_item_id || null); })() };
    const { error } = await sb.from('order_items').update(upd).eq('id', b.dataset.fs);
    e.textContent = error ? t('err') + ': ' + error.message : t('f_saved');
    if (!error) c.querySelector('[data-res]').textContent = resLine(i, sw, sl, num(c, 'pw'), num(c, 'pl'), num(c, 'pps'), Number(i.quantity));
    if (!error) Object.assign(i, upd);
  }));
  m.querySelectorAll('[data-rpt]').forEach(b => (b.onclick = async () => {
    const o = orders.find(x => x.id === b.dataset.rpt), d = b.closest('details');
    const mine = its.filter(i => i.order_id === o.id).sort((a, c) => a.line_no - c.line_no).map(i => {
      const c = d.querySelector(`[data-item="${i.id}"]`), r = { ...i };
      if (c) { const g = k => (c.querySelector(`[data-k=${k}]`).value === '' ? null : Number(c.querySelector(`[data-k=${k}]`).value)); r.sheet_w_cm = g('sw'); r.sheet_l_cm = g('sl'); r.piece_w_cm = g('pw'); r.piece_l_cm = g('pl'); r.pieces_per_sheet = g('pps'); }
      return r;
    });
    const mod = await import(`./feasreport.js?v=${Date.now()}`);
    mod.reportDialog(o, mine, cName[o.customer_id] || '');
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
    const { error } = await sb.rpc('order_release', { p_order: id, p_start: null, p_end: null });
    if (error) return (e.textContent = t('err') + ': ' + error.message);
    forced.delete(id);
    render(m);
  }));
}
