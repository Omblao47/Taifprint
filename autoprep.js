// تجهيز تلقائي لمنتج الطلبية: مقاس القطعة + الورق الكبير + عدد القطع في الورقة
import { sb } from './core.js';

export function parseSize(txt) {
  if (!txt) return null;
  const m = String(txt).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g, '.').match(/(\d+(?:\.\d+)?)\s*(?:x|X|×|\*|\/|-)\s*(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const a = Number(m[1]), b = Number(m[2]);
  return a > 0 && b > 0 ? { w: a, l: b } : null;
}

export const isRemnant = x => /\((فائض|reste)\)/i.test(`${x.name_ar || ''} ${x.name_fr || ''}`);
const AR = {'أ':'ا','إ':'ا','آ':'ا','ى':'ي','ئ':'ي','ؤ':'و','ة':'ه','ک':'ك','ڨ':'ق','گ':'ك','پ':'ب','ڤ':'ف'};
export const norm = s => String(s || '').toLowerCase()
  .replace(/[\u064B-\u0652\u0640]/g, '')
  .replace(/[أإآىئؤةکڨگپڤ]/g, c => AR[c])
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\(.*?\)/g, '')
  .replace(/[^a-z0-9\u0600-\u06FF]/g, '');
const stripAl = s => s.replace(/^ال/, '');
const skel = s => s.replace(/[اويeaiouy]/g, '');

// يجد الأوراق الكبيرة المطابقة للنوع والوزن (قد يوجد أكثر من قياس) — مطابقة متسامحة
export function matchPapers(paperTxt, gsmTxt, papers) {
  const p = stripAl(norm(paperTxt));
  let g = parseInt(String(gsmTxt || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, ''), 10);
  if (!p) return [];
  const byName = papers.filter(x => {
    const names = [x.name_ar, x.name_fr].map(n => stripAl(norm(n))).filter(Boolean);
    return names.some(n => n === p || n.includes(p) || p.includes(n) || (skel(p).length > 2 && skel(n) === skel(p)));
  });
  if (!g) return byName;
  const exact = byName.filter(x => Number(x.gsm) === g);
  return exact.length ? exact : [];
}

// يطابق الصنف بالأبعاد؛ يعيد الصنف إن كان مطابقاً تماماً
export function findPaperBySheet(paperTxt, gsmTxt, papers, w, l) {
  return matchPapers(paperTxt, gsmTxt, papers).find(x => (Number(x.width_cm) === Number(w) && Number(x.length_cm) === Number(l)) || (Number(x.width_cm) === Number(l) && Number(x.length_cm) === Number(w))) || null;
}

export async function loadCtx() {
  const [pp, cp] = await Promise.all([
    sb.from('paper_stock_view').select('id,name_ar,name_fr,gsm,width_cm,length_cm,sheets_on_hand').eq('active', true),
    sb.from('cutting_parameters').select('*').eq('active', true)
  ]);
  return { papers: pp.data || [], params: (cp.data || [])[0] || {} };
}

export async function calcPieces(sheet, piece, qty, params) {
  const { plan } = await import(`./cutengine.js?v=${Date.now()}`);
  const row = params || {};
  const res = plan({ sheet, piece, qty, params: { trim_margin_cm: row.trim_margin_cm || 0, print_margin_cm: row.print_margin_cm || 0, gutter_cm: row.gutter_cm || 0, gripper_cm: row.gripper_cm || 0, allow_rotation: row.allow_rotation !== false, grain_mode: row.grain_mode || 'ignore', min_remnant_w_cm: row.min_remnant_w_cm || 10, min_remnant_l_cm: row.min_remnant_l_cm || 10 } });
  return (res.plans || []).find(x => x.is_recommended) || (res.plans || [])[0] || null;
}

// يحسب ما يمكن حسابه تلقائياً ويعيد حقول التحديث (لا يكتب فوق ما أدخله المستخدم)
export async function prepItem(item, ctx) {
  const upd = {};
  let pw = item.piece_w_cm, pl = item.piece_l_cm;
  if (!(pw > 0) || !(pl > 0)) {
    const s = parseSize(item.size);
    if (s) { pw = upd.piece_w_cm = s.w; pl = upd.piece_l_cm = s.l; }
  }
  let sw = item.sheet_w_cm, sl = item.sheet_l_cm;
  if (!(sw > 0) || !(sl > 0)) {
    const c = matchPapers(item.paper, item.grammage, ctx.papers);
    const rem = c.filter(isRemnant), main = c.filter(x => !isRemnant(x));
    let pick = null;
    // الأولوية للفائض إن كان يلبي النوع والوزن والمقاس والكمية كاملة
    if (pw > 0 && pl > 0 && item.quantity > 0) {
      for (const r of rem) {
        if (!(Number(r.sheets_on_hand) > 0)) continue;
        try {
          const b = await calcPieces({ w: Number(r.width_cm), l: Number(r.length_cm) }, { w: Number(pw), l: Number(pl) }, Number(item.quantity), ctx.params);
          if (b && b.pieces_per_sheet > 0 && Math.ceil(item.quantity / b.pieces_per_sheet) <= Number(r.sheets_on_hand)) { pick = r; break; }
        } catch (e) { console.warn('remnant calc', e); }
      }
    }
    if (!pick && main.length === 1) pick = main[0];
    if (pick) { sw = upd.sheet_w_cm = Number(pick.width_cm); sl = upd.sheet_l_cm = Number(pick.length_cm); upd.paper_item_id = pick.id; }
  }
  if (sw > 0 && sl > 0 && !item.paper_item_id && !upd.paper_item_id) {
    const f = findPaperBySheet(item.paper, item.grammage, ctx.papers, sw, sl);
    if (f) upd.paper_item_id = f.id;
  }
  if (!item.pieces_per_sheet && sw > 0 && sl > 0 && pw > 0 && pl > 0 && item.quantity > 0) {
    try {
      const best = await calcPieces({ w: Number(sw), l: Number(sl) }, { w: Number(pw), l: Number(pl) }, Number(item.quantity), ctx.params);
      if (best && best.pieces_per_sheet > 0) upd.pieces_per_sheet = best.pieces_per_sheet;
    } catch (e) { console.warn('auto calc failed', e); }
  }
  return upd;
}

export async function prepOrderItems(orderId) {
  const ctx = await loadCtx();
  const { data } = await sb.from('order_items').select('*').eq('order_id', orderId);
  for (const it of data || []) {
    const upd = await prepItem(it, ctx);
    if (Object.keys(upd).length) await sb.from('order_items').update(upd).eq('id', it.id);
  }
}
