// تقرير دراسة الجدوى (صورة + نص) لإرساله عبر واتساب
import { S, t, esc, addText } from './core.js';
import { waLink } from './share.js';
import { checkFeasibility } from './feasibility.js';
addText({
ar:{rp2_title:'دراسة الجدوى',rp2_no:'رقم الطلبية',rp2_cus:'الزبون',rp2_due:'التسليم',rp2_qty:'الكمية',rp2_sheet:'الورقة الكبيرة',rp2_pps:'القطع في الورقة',rp2_sheets:'أوراق لازمة',rp2_have:'المتوفر',rp2_left:'يتبقى',rp2_notes:'ملاحظات',rp2_ok:'✔ المخزون كافٍ',rp2_short:'⚠ المخزون ناقص — ينقص',rp2_low:'⚠ سينخفض المخزون دون الحد الأدنى',rp2_nop:'⚠ الورق غير موجود في المخزون',rp2_big:'⚠ القطعة أكبر من الورقة',rp2_unk:'يلزم إكمال المقاسات',rp2_sh:'ورقة',rp2_img:'① إرسال الصورة مع الملخص',rp2_txt:'② إرسال الملخص (نص) فقط',rp2_close:'إغلاق',rp2_dl:'تعذّر مشاركة الصورة تلقائياً، تم تنزيلها: أرفقها في واتساب.',rp2_load:'جارٍ إعداد التقرير…',rp2_head:'دراسة الجدوى'},
fr:{rp2_title:'Étude de faisabilité',rp2_no:'N° commande',rp2_cus:'Client',rp2_due:'Livraison',rp2_qty:'Quantité',rp2_sheet:'Grande feuille',rp2_pps:'Pièces/feuille',rp2_sheets:'Feuilles nécessaires',rp2_have:'Disponible',rp2_left:'Reste',rp2_notes:'Remarques',rp2_ok:'✔ Stock suffisant',rp2_short:'⚠ Stock insuffisant — manque',rp2_low:'⚠ Le stock passera sous le minimum',rp2_nop:'⚠ Papier absent du stock',rp2_big:'⚠ Pièce plus grande que la feuille',rp2_unk:'Formats à compléter',rp2_sh:'feuilles',rp2_img:'① Envoyer l’image + résumé',rp2_txt:'② Envoyer le résumé (texte)',rp2_close:'Fermer',rp2_dl:'Partage de l’image impossible, elle a été téléchargée : joignez-la dans WhatsApp.',rp2_load:'Préparation du rapport…',rp2_head:'Étude de faisabilité'}});

const fmt = n => Number(n).toLocaleString('fr-FR');
const n0 = v => (v == null || v === '' ? 0 : Number(v));

export function buildRows(order, items, fz, cname) {
  return items.map((i, k) => {
    const r = fz[k] || {};
    const pps = n0(i.pieces_per_sheet) || n0(r.pps) || 0;
    const sheets = pps ? Math.ceil(n0(i.quantity) / pps) : (r.sheets || 0);
    const sw = n0(i.sheet_w_cm) || (r.paper ? Number(r.paper.width_cm) : 0), sl = n0(i.sheet_l_cm) || (r.paper ? Number(r.paper.length_cm) : 0);
    let status = '', color = '#0B7A4B';
    if (r.status === 'ok') status = t('rp2_ok');
    else if (r.status === 'short') { status = `${t('rp2_short')} ${fmt(r.lack)} ${t('rp2_sh')}`; color = '#C62828'; }
    else if (r.status === 'low') { status = t('rp2_low'); color = '#B26A00'; }
    else if (r.status === 'nopaper') { status = t('rp2_nop'); color = '#C62828'; }
    else if (r.status === 'toobig') { status = t('rp2_big'); color = '#C62828'; }
    else { status = t('rp2_unk'); color = '#555'; }
    const spec = [i.paper, i.grammage && i.grammage + ' g', i.size].filter(Boolean).join(' · ');
    const cut = [sw && sl ? `${t('rp2_sheet')}: ${sw}×${sl}` : '', pps ? `${t('rp2_pps')}: ${pps}` : '', sheets ? `${t('rp2_sheets')}: ${fmt(sheets)}` : ''].filter(Boolean).join('  ·  ');
    const stock = r.label ? `${t('rp2_have')}: ${fmt(r.have)}  ·  ${t('rp2_left')}: ${fmt(r.left)}` : '';
    return { title: `${i.product_name} — ${t('rp2_qty')}: ${fmt(i.quantity)}`, spec, cut, stock, status, color, notes: i.finishing_notes || '' };
  });
}

export function buildText(order, cname, rows) {
  const L = ['*TAIF PRINT*', `📊 ${t('rp2_head')}`, `${t('rp2_no')}: ${order.order_number}`];
  if (cname) L.push(`${t('rp2_cus')}: ${cname}`);
  if (order.due_date) L.push(`${t('rp2_due')}: ${String(order.due_date).slice(0, 10)}`);
  rows.forEach(r => { L.push('', `• ${r.title}`); [r.spec, r.cut, r.stock, r.status, r.notes && `${t('rp2_notes')}: ${r.notes}`].filter(Boolean).forEach(x => L.push(`  ${x}`)); });
  return L.join('\n');
}

async function drawImage(order, cname, rows) {
  try { await document.fonts.load('600 22px "IBM Plex Sans Arabic"'); await document.fonts.load('700 22px "Cairo"'); } catch (e) {}
  const W = 760, P = 28, K = 2, FONT = '"IBM Plex Sans Arabic", Cairo, sans-serif', rtl = S.lang === 'ar';
  const meas = document.createElement('canvas').getContext('2d');
  const wrap = (txt, size, weight, maxW) => {
    meas.font = `${weight} ${size}px ${FONT}`;
    const out = []; let cur = '';
    String(txt).split(/\s+/).forEach(w => { const tryL = cur ? cur + ' ' + w : w; if (meas.measureText(tryL).width > maxW && cur) { out.push(cur); cur = w; } else cur = tryL; });
    if (cur) out.push(cur);
    return out;
  };
  const items = [];
  const add = (txt, size, weight, color, gap = 8) => wrap(txt, size, weight, W - P * 2 - 24).forEach((l, i, a) => items.push({ l, size, weight, color, gap: i === a.length - 1 ? gap : 2 }));
  const blocks = rows.map(r => {
    const s = items.length;
    add(r.title, 24, 700, '#0B0D12', 6); r.spec && add(r.spec, 20, 500, '#2D3748', 4); r.cut && add(r.cut, 20, 500, '#2D3748', 4); r.stock && add(r.stock, 20, 500, '#2D3748', 6);
    add(r.status, 22, 700, r.color, r.notes ? 4 : 0); r.notes && add(`${t('rp2_notes')}: ${r.notes}`, 19, 500, '#2D3748', 0);
    return [s, items.length, r.color];
  });
  const hdr = [`${t('rp2_no')}: ${order.order_number}`, cname && `${t('rp2_cus')}: ${cname}`, order.due_date && `${t('rp2_due')}: ${String(order.due_date).slice(0, 10)}`].filter(Boolean);
  const lh = it => Math.round(it.size * 1.45) + it.gap;
  const blockH = ([a, b]) => items.slice(a, b).reduce((s, it) => s + lh(it), 0) + 28;
  const H = 120 + hdr.length * 34 + 10 + blocks.reduce((s, b) => s + blockH(b) + 14, 0) + 30;
  const cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K;
  const g = cv.getContext('2d'); g.scale(K, K);
  g.fillStyle = '#EEF1F6'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#0B0D12'; g.fillRect(0, 0, W, 92);
  ['#009FE3', '#E6007E', '#FACC15'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * W / 3, 0, W / 3, 8); });
  g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = rtl ? 'right' : 'left'; g.textBaseline = 'top';
  const X = rtl ? W - P : P;
  g.fillStyle = '#fff'; g.font = `700 32px ${FONT}`; g.fillText(`TAIF PRINT · ${t('rp2_title')}`, X, 34);
  let y = 112;
  g.font = `600 22px ${FONT}`; g.fillStyle = '#0B0D12';
  hdr.forEach(h => { g.fillText(h, X, y); y += 34; });
  y += 10;
  blocks.forEach(b => {
    const h = blockH(b);
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(P / 2, y, W - P, h, 14); g.fill();
    g.fillStyle = b[2]; g.fillRect(rtl ? W - P / 2 - 8 : P / 2, y + 6, 8, h - 12);
    let yy = y + 14;
    items.slice(b[0], b[1]).forEach(it => { g.font = `${it.weight} ${it.size}px ${FONT}`; g.fillStyle = it.color; g.fillText(it.l, rtl ? W - P - 20 : P + 20, yy); yy += lh(it); });
    y += h + 14;
  });
  return new Promise(res => cv.toBlob(res, 'image/png'));
}

export async function reportDialog(order, items, cname) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;z-index:90';
  d.innerHTML = `<div class="card f" style="width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:16px 16px 0 0"><b style="font-size:18px">📊 ${t('rp2_title')}</b><div class="muted">${t('rp2_load')}</div></div>`;
  document.body.appendChild(d);
  const box = d.firstElementChild, close = () => d.remove();
  try {
    const fz = await checkFeasibility(items);
    const rows = buildRows(order, items, fz, cname);
    const text = buildText(order, cname, rows);
    const png = await drawImage(order, cname, rows);
    const url = URL.createObjectURL(png);
    box.innerHTML = `<b style="font-size:18px">📊 ${t('rp2_title')}</b><img src="${url}" alt="" style="width:100%;border-radius:12px;border:1px solid var(--line)">
      <textarea id="rp_t" rows="6" style="width:100%;font-size:16px">${esc(text)}</textarea><div class="err" id="rp_e" role="alert"></div>
      <div style="position:sticky;bottom:0;background:#fff;padding:8px 0;display:flex;flex-direction:column;gap:8px">
      <button class="btn" id="rp_i" style="min-height:56px;font-size:17px">${t('rp2_img')}</button><button class="btn out" id="rp_x" style="min-height:52px;font-size:16px">${t('rp2_txt')}</button><button class="btn out" id="rp_c" style="min-height:48px">${t('rp2_close')}</button></div>`;
    const cur = () => box.querySelector('#rp_t').value;
    box.querySelector('#rp_c').onclick = close;
    box.querySelector('#rp_x').onclick = () => window.open(waLink(cur()), '_blank');
    box.querySelector('#rp_i').onclick = async () => {
      const file = new File([png], `etude-${order.order_number}.png`, { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: cur() }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; console.warn('share', e); }
      const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
      box.querySelector('#rp_e').textContent = t('rp2_dl');
      window.open(waLink(cur()), '_blank');
    };
  } catch (e) {
    console.error(e);
    box.innerHTML = `<div class="err">${t('err')}: ${esc(e.message || e)}</div><button class="btn out" id="rp_c">${t('rp2_close')}</button>`;
    box.querySelector('#rp_c').onclick = close;
  }
}
