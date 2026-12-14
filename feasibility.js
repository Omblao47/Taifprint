// دراسة الجدوى: مقارنة الورق اللازم للطلبية بالمخزون قبل إنشائها
import { sb, S, t, esc, addText } from './core.js';
import { parseSize, matchPapers, calcPieces, isRemnant } from './autoprep.js';
addText({
ar:{fz_title:'دراسة الجدوى والمخزون',fz_short:'المخزون ناقص',fz_low:'سينخفض المخزون إلى ما دون الحد الأدنى',fz_nop:'هذا الورق غير موجود في المخزون',fz_big:'القطعة أكبر من الورقة',fz_need:'يلزم',fz_have:'المتوفر',fz_left:'يتبقى',fz_min:'الحد الأدنى',fz_go:'متابعة وإنشاء الطلبية',fz_back:'رجوع للتعديل',fz_sh:'ورقة',fz_pps:'قطع في الورقة',fz_lack:'ينقص'},
fr:{fz_title:'Faisabilité et stock',fz_short:'Stock insuffisant',fz_low:'Le stock passera sous le minimum',fz_nop:'Ce papier n’est pas en stock',fz_big:'La pièce dépasse la feuille',fz_need:'Nécessaire',fz_have:'Disponible',fz_left:'Reste',fz_min:'Minimum',fz_go:'Continuer et créer la commande',fz_back:'Retour',fz_sh:'feuilles',fz_pps:'pièces/feuille',fz_lack:'Manque'}});

const num = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };

export async function checkFeasibility(items) {
  const [pp, cp] = await Promise.all([
    sb.from('paper_stock_view').select('id,name_ar,name_fr,gsm,width_cm,length_cm,sheets_on_hand,min_sheets').eq('active', true),
    sb.from('cutting_parameters').select('*').eq('active', true)
  ]);
  const papers = pp.data || [], params = (cp.data || [])[0] || {};
  const nm = p => (S.lang === 'ar' ? p.name_ar : p.name_fr) || p.name_ar || p.name_fr;
  const out = [], need = {};
  for (const it of items) {
    const r = { name: it.product_name, status: 'unknown', alert: false, ptxt: `${it.paper || ''}${it.grammage ? ' / ' + it.grammage : ''}` };
    out.push(r);
    const piece = parseSize(it.size), qty = num(it.quantity);
    const cands = matchPapers(it.paper, it.grammage, papers);
    if (!String(it.paper || '').trim()) continue;
    if (!cands.length) { r.status = 'nopaper'; r.alert = true; continue; }
    if (!piece || !(qty > 0)) continue;
    let best = null, bestRem = null;
    for (const c of cands) {
      try {
        const pl = await calcPieces({ w: Number(c.width_cm), l: Number(c.length_cm) }, { w: piece.w, l: piece.l }, qty, params);
        if (pl && pl.pieces_per_sheet > 0) {
          const sheets = Math.ceil(qty / pl.pieces_per_sheet), e = { c, pps: pl.pieces_per_sheet, sheets };
          if (isRemnant(c)) { if (Number(c.sheets_on_hand) >= sheets && (!bestRem || sheets < bestRem.sheets)) bestRem = e; }
          else if (!best || sheets < best.sheets) best = e;
        }
      } catch (e) { console.warn('fz calc', e); }
    }
    if (bestRem) { best = bestRem; r.remnant = true; }
    if (!best) { r.status = 'toobig'; r.alert = true; continue; }
    r.paper = best.c; r.pps = best.pps; r.sheets = best.sheets;
    need[best.c.id] = (need[best.c.id] || 0) + best.sheets;
  }
  out.forEach(r => {
    if (!r.paper) return;
    const have = Number(r.paper.sheets_on_hand || 0), total = need[r.paper.id], left = have - total, min = Number(r.paper.min_sheets || 0);
    Object.assign(r, { label: `${nm(r.paper)} · ${r.paper.gsm} g · ${Number(r.paper.width_cm)}×${Number(r.paper.length_cm)}`, have, left, min, total, lack: Math.max(0, -left) });
    if (left < 0) { r.status = 'short'; r.alert = true; }
    else if (min > 0 && left < min) { r.status = 'low'; r.alert = true; }
    else r.status = 'ok';
  });
  return out;
}

export function feasibilityDialog(results) {
  return new Promise(resolve => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:90;padding:16px';
    const fmt = n => Number(n).toLocaleString('fr-FR');
    const rows = results.filter(r => r.status !== 'unknown').map(r => {
      const bad = r.status === 'short' || r.status === 'toobig' || r.status === 'nopaper', warn = r.status === 'low';
      const col = bad ? '#C62828' : warn ? '#B26A00' : '#0B7A4B', bg = bad ? '#FDECEA' : warn ? '#FFF4E0' : '#E8F6EF';
      const msg = r.status === 'nopaper' ? `${t('fz_nop')} («${esc(r.ptxt)}»)` : r.status === 'toobig' ? t('fz_big') : r.status === 'short' ? `${t('fz_short')} — ${t('fz_lack')} ${fmt(r.lack)} ${t('fz_sh')}` : r.status === 'low' ? t('fz_low') : '✔';
      const det = r.label ? `<br><small>${esc(r.label)}<br>${t('fz_need')}: ${fmt(r.total)} ${t('fz_sh')} · ${t('fz_have')}: ${fmt(r.have)} · ${t('fz_left')}: ${fmt(r.left)}${r.min ? ` · ${t('fz_min')}: ${fmt(r.min)}` : ''}<br>${fmt(r.pps)} ${t('fz_pps')}</small>` : '';
      return `<div style="background:${bg};border:2px solid ${col};border-radius:12px;padding:10px;color:${col}"><b>${esc(r.name)}</b><br><b>${esc(msg)}</b>${det}</div>`;
    }).join('');
    d.innerHTML = `<div class="card f" style="width:100%;max-width:460px;max-height:90vh;overflow:auto"><b style="font-size:18px">⚠ ${t('fz_title')}</b>${rows}
      <button class="btn" id="fz_go" style="min-height:56px">${t('fz_go')}</button><button class="btn out" id="fz_back" style="min-height:52px">${t('fz_back')}</button></div>`;
    document.body.appendChild(d);
    d.querySelector('#fz_go').onclick = () => { d.remove(); resolve(true); };
    d.querySelector('#fz_back').onclick = () => { d.remove(); resolve(false); };
  });
}
