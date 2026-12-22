// يرسل ملف الطلبية إلى تطبيق RGB2CMYK (نفس النطاق) ثم يفتحه. لا اسم زبون ولا أسعار.
import { sb, S, esc } from './core.js';

const RGB_URL = new URL('../RGB2CMYK/?from=taif', location.href).href;

function guessPaper(txt) {
  const s = String(txt || '').toLowerCase();
  if (/auto|أوتو|اوتو|لاصق|adh/.test(s)) return 'auto';
  if (/extra|إكسترا|اكسترا/.test(s)) return 'extra';
  if (/رمادي|gris/.test(s)) return 'gris';
  if (/خشب|bois/.test(s)) return 'bois';
  return 'coated';
}
function pickFile(files) {
  if (files.length === 1) return Promise.resolve(files[0]);
  return new Promise(res => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:95;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:520px"><b>${S.lang === 'ar' ? 'اختر الملف' : 'Choisir le fichier'}</b>${files.map(f => `<button class="btn out" data-f="${f.id}" style="min-height:52px;text-align:start">📎 ${esc(f.name)}</button>`).join('')}<button class="btn out" data-x="1">✕</button></div>`;
    document.body.appendChild(d);
    d.onclick = e => { const b = e.target.closest('button'); if (!b && e.target !== d) return; d.remove(); res(b && b.dataset.f ? files.find(x => x.id === b.dataset.f) : null); };
  });
}
const put = rec => new Promise((ok, no) => {
  const rq = indexedDB.open('taif-handoff', 1);
  rq.onupgradeneeded = () => rq.result.createObjectStore('f');
  rq.onerror = () => no(rq.error);
  rq.onsuccess = () => { const tx = rq.result.transaction('f', 'readwrite'); tx.objectStore('f').put(rec, 'cur'); tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); };
});

export async function openRgb(item, files) {
  const f = await pickFile(files);
  if (!f) return;
  const { data, error } = await sb.from('order_print_files').select('data,mime,name').eq('id', f.id).single();
  if (error || !data) throw new Error(error ? error.message : 'تعذّر تحميل الملف');
  const need = Number(item.pieces_per_sheet) > 0 ? Math.ceil(Number(item.quantity) / Number(item.pieces_per_sheet)) : (Number(item.sheets_count) || '');
  const info = [
    ['المنتج', item.product_name], ['الورق', item.paper], ['الوزن', item.grammage], ['الكمية', item.quantity],
    ['الورقة الكبيرة', item.sheet_w_cm && item.sheet_l_cm ? `${Number(item.sheet_w_cm)}×${Number(item.sheet_l_cm)} سم` : ''],
    ['القطعة', item.piece_w_cm && item.piece_l_cm ? `${Number(item.piece_w_cm)}×${Number(item.piece_l_cm)} سم` : ''],
    ['قطع في الورقة', item.pieces_per_sheet], ['أوراق لازمة', need], ['ملاحظات', item.finishing_notes]
  ].filter(x => x[1] || x[1] === 0).map(x => [x[0], String(x[1])]);
  await put({ name: data.name, mime: data.mime, data: data.data, paper: guessPaper(item.paper), info });
  if (!window.open(RGB_URL, '_blank')) location.href = RGB_URL;
}
