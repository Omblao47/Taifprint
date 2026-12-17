// تقرير دراسة الجدوى (صورة + نص) لإرساله عبر واتساب
import { waBtn, waIcon, waHead, WLINE } from './waicon.js';
import { sb, S, t, esc, addText } from './core.js';
import { waLink } from './share.js';
import { checkFeasibility } from './feasibility.js';
import { parseSize } from './autoprep.js';
addText({
ar:{rp2_title:'دراسة الجدوى',rp2_no:'رقم الطلبية',rp2_cus:'الزبون',rp2_due:'التسليم',rp2_qty:'كمية السحب (التيراج)',rp2_paper:'نوع الورق',rp2_rem:'♻ يُستعمل فائض المخزون أولاً',rp2_waste:'الهدر',rp2_type:'نوع الطباعة',rp2_g_impression:'الطباعة',rp2_g_plates:'الصفائح / القالب',rp2_g_lamination:'البيريكيلاج',rp2_g_finishing:'التشطيب',rp2_g_others:'أخرى',rp2_die:'رقم القالب',rp2_lam:'البيريكيلاج',rp2_fin:'التشطيب',rp2_cut:'القص',rp2_cutok:'ممكن ✔',rp2_cutno:'غير ممكن ✘ (القطعة أكبر من الورقة)',rp2_cutunk:'غير محدد — أكمل المقاسات',rp2_devis:'📝 المطلوب: إعداد الدوفي (Devis)',rp2_att:'📎 صورة الطراسي (Illustrator)',rp2_note:'ملاحظة للدوفي (نوع الكوشي، تفاصيل…)',rp2_layout:'الطراسي مرفق في الصور',rp2_sheet:'الورقة الكبيرة',rp2_pps:'القطع في الورقة',rp2_sheets:'أوراق لازمة',rp2_have:'المتوفر',rp2_left:'يتبقى',rp2_notes:'ملاحظات',rp2_ok:'✔ المخزون كافٍ',rp2_short:'⚠ المخزون ناقص — ينقص',rp2_low:'⚠ سينخفض المخزون دون الحد الأدنى',rp2_nop:'⚠ الورق غير موجود في المخزون',rp2_big:'⚠ القطعة أكبر من الورقة',rp2_unk:'يلزم إكمال المقاسات',rp2_sh:'ورقة',rp2_img:'① إرسال صورة الطراسي مع التفاصيل',rp2_txt:'② إرسال التفاصيل (نص) فقط',rp2_pick:'اختر صورة الطراسي أولاً (📎)',rp2_close:'إغلاق',rp2_dl:'تعذّر مشاركة الصورة تلقائياً. افتح واتساب وأرفقها بنفسك.',rp2_load:'جارٍ إعداد التقرير…',rp2_head:'دراسة الجدوى'},
fr:{rp2_title:'Étude de faisabilité',rp2_no:'N° commande',rp2_cus:'Client',rp2_due:'Livraison',rp2_qty:'Quantité tirage',rp2_paper:'Papier',rp2_rem:'♻ Utilise d’abord le reste en stock',rp2_waste:'Chute',rp2_type:'Type d’impression',rp2_g_impression:'Impression',rp2_g_plates:'Plaques / Outil',rp2_g_lamination:'Pelliculage',rp2_g_finishing:'Finition',rp2_g_others:'Autres',rp2_die:'N° de forme',rp2_lam:'Pelliculage',rp2_fin:'Finition',rp2_cut:'Découpe',rp2_cutok:'possible ✔',rp2_cutno:'impossible ✘ (pièce plus grande que la feuille)',rp2_cutunk:'indéterminé — complétez les formats',rp2_devis:'📝 À faire : le devis',rp2_att:'📎 Image du tracé (Illustrator)',rp2_note:'Remarque pour le devis (type de couché, détails…)',rp2_layout:'Tracé en pièce jointe',rp2_sheet:'Grande feuille',rp2_pps:'Pièces/feuille',rp2_sheets:'Feuilles nécessaires',rp2_have:'Disponible',rp2_left:'Reste',rp2_notes:'Remarques',rp2_ok:'✔ Stock suffisant',rp2_short:'⚠ Stock insuffisant — manque',rp2_low:'⚠ Le stock passera sous le minimum',rp2_nop:'⚠ Papier absent du stock',rp2_big:'⚠ Pièce plus grande que la feuille',rp2_unk:'Formats à compléter',rp2_sh:'feuilles',rp2_img:'① Envoyer le tracé + détails',rp2_txt:'② Envoyer les détails (texte)',rp2_pick:'Choisissez d’abord l’image du tracé (📎)',rp2_close:'Fermer',rp2_dl:'Partage de l’image impossible, elle a été téléchargée : joignez-la dans WhatsApp.',rp2_load:'Préparation du rapport…',rp2_head:'Étude de faisabilité'}});

const fmt = n => Number(n).toLocaleString('fr-FR');
const n0 = v => (v == null || v === '' ? 0 : Number(v));

export function buildRows(order, items, fz, cname, extra = {}) {
  return items.map((i, k) => {
    const r = fz[k] || {};
    const pps = n0(i.pieces_per_sheet) || n0(r.pps) || 0;
    const sheets = pps ? Math.ceil(n0(i.quantity) / pps) : (r.sheets || 0);
    const sw = n0(i.sheet_w_cm) || (r.paper ? Number(r.paper.width_cm) : 0), sl = n0(i.sheet_l_cm) || (r.paper ? Number(r.paper.length_cm) : 0);
    let status = '', color = '#0B7A4B';
    if (r.status === 'ok') status = (r.remnant ? t('rp2_rem') + ' — ' : '') + t('rp2_ok');
    else if (r.status === 'short') { status = `${t('rp2_short')} ${fmt(r.lack)} ${t('rp2_sh')}`; color = '#C62828'; }
    else if (r.status === 'low') { status = t('rp2_low'); color = '#B26A00'; }
    else if (r.status === 'nopaper') { status = t('rp2_nop'); color = '#C62828'; }
    else if (r.status === 'toobig') { status = t('rp2_big'); color = '#C62828'; }
    else { status = t('rp2_unk'); color = '#555'; }
    const spec = [i.paper && `${t('rp2_paper')}: ${i.paper}`, i.grammage && i.grammage + ' g', i.size].filter(Boolean).join(' · ');
    const ps = parseSize(i.size), pw = n0(i.piece_w_cm) || (ps ? ps.w : 0), pl = n0(i.piece_l_cm) || (ps ? ps.l : 0);
    const wst = sw && sl && pw && pl && pps ? Math.max(0, 100 * (1 - (pps * pw * pl) / (sw * sl))) : null;
    const cut = [sw && sl ? `${t('rp2_sheet')}: ${sw}×${sl}` : '', pps ? `${t('rp2_pps')}: ${pps}` : '', sheets ? `${t('rp2_sheets')}: ${fmt(sheets)}` : '', wst != null ? `${t('rp2_waste')}: ${wst.toFixed(1)}%` : ''].filter(Boolean).join('  ·  ');
    const stock = r.label ? `${t('rp2_have')}: ${fmt(r.have)}  ·  ${t('rp2_left')}: ${fmt(r.left)}` : '';
    const fins = (extra.fin && extra.fin[i.id]) || [];
    const byG = g => fins.filter(f => f.group === g).map(f => f.name);
    const impr = [extra.pt && extra.pt[i.print_type_id], ...byG('impression'), i.colors].filter(Boolean).join(' · ');
    const canCut = r.status === 'toobig' ? false : (pps > 0 ? true : null);
    const lines = [
      impr && `${t('rp2_g_impression')}: ${impr}`,
      byG('plates').length || i.die_number ? `${t('rp2_g_plates')}: ${[...byG('plates'), i.die_number && `${t('rp2_die')} ${i.die_number}`].filter(Boolean).join(' · ')}` : '',
      byG('lamination').length ? `${t('rp2_g_lamination')}: ${byG('lamination').join(' · ')}` : '',
      byG('finishing').length ? `${t('rp2_g_finishing')}: ${byG('finishing').join(' · ')}` : '',
      byG('others').length ? `${t('rp2_g_others')}: ${byG('others').join(' · ')}` : '',
      `${t('rp2_cut')}: ${canCut === true ? t('rp2_cutok') : canCut === false ? t('rp2_cutno') : t('rp2_cutunk')}`
    ].filter(Boolean);
    return { title: `${i.product_name} — ${t('rp2_qty')}: ${fmt(i.quantity)}`, spec, extra: lines, cut, stock, status, color, notes: i.finishing_notes || '' };
  });
}

export function buildText(order, cname, rows) {
  const L = [waHead('🖨️ *TAIF PRINT*', `📊 *${t('rp2_head')}*`), t('rp2_devis'), `🔖 ${t('rp2_no')}: ${order.order_number}`];
  if (cname) L.push(`👤 ${t('rp2_cus')}: ${cname}`);
  if (order.due_date) L.push(`📅 ${t('rp2_due')}: ${String(order.due_date).slice(0, 10)}`);
  rows.forEach(r => {
    L.push('', `📦 *${r.title}*`);
    [r.spec && `📄 ${r.spec}`, ...(r.extra || []).map(x => `🔸 ${x}`), r.cut && `📐 ${r.cut}`, r.stock && `🏷️ ${r.stock}`, r.status, r.notes && `📝 ${t('rp2_notes')}: ${r.notes}`].filter(Boolean).forEach(x => L.push(`   ${x}`));
  });
  L.push(WLINE);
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
    const keepLang = S.lang; S.lang = 'fr';
    let fz, rows, text;
    try {
    fz = await checkFeasibility(items);
    const ids = items.map(i => i.id).filter(Boolean);
    const [ptR, fiR, foR] = await Promise.all([
      sb.from('print_types').select('id,name_ar,name_fr'),
      ids.length ? sb.from('order_item_finishing').select('order_item_id,finishing_option_id').in('order_item_id', ids) : { data: [] },
      sb.from('finishing_options').select('id,name_ar,name_fr,option_group')
    ]);
    const L = x => (S.lang === 'ar' ? x.name_ar : x.name_fr) || x.name_ar || x.name_fr;
    const pt = Object.fromEntries((ptR.data || []).map(x => [x.id, L(x)]));
    const fo = Object.fromEntries((foR.data || []).map(x => [x.id, { name: L(x), group: x.option_group }]));
    const fin = {};
    (fiR.data || []).forEach(x => { if (fo[x.finishing_option_id]) (fin[x.order_item_id] ||= []).push(fo[x.finishing_option_id]); });
    rows = buildRows(order, items, fz, cname, { pt, fin });
    text = buildText(order, cname, rows);
    } finally { S.lang = keepLang; }
    box.innerHTML = `<b style="font-size:18px">📊 ${t('rp2_title')}</b>
      <label class="btn out" for="rp_f" style="min-height:52px;display:flex;align-items:center;justify-content:center;cursor:pointer">${t('rp2_att')}</label><input id="rp_f" type="file" accept="image/*" multiple hidden>
      <div id="rp_p" style="display:flex;gap:8px;flex-wrap:wrap"></div>
      <input id="rp_n" placeholder="${t('rp2_note')}" style="font-size:16px">
      <textarea id="rp_t" rows="6" style="width:100%;font-size:16px">${esc(text)}</textarea><div class="err" id="rp_e" role="alert"></div>
      <div style="position:sticky;bottom:0;background:#fff;padding:8px 0;display:flex;flex-direction:column;gap:8px">
      ${waBtn('id="rp_i"', t('rp2_img'))}${waBtn('id="rp_x"', t('rp2_txt'), 52)}<button class="btn out" id="rp_c" style="min-height:48px">${t('rp2_close')}</button></div>`;
    let layout = [];
    box.querySelector('#rp_f').onchange = e => {
      layout = [...e.target.files];
      box.querySelector('#rp_p').innerHTML = layout.map(f => `<img src="${URL.createObjectURL(f)}" alt="" style="height:72px;border-radius:8px;border:1px solid var(--line)">`).join('');
    };
    const cur = () => {
      const nt = box.querySelector('#rp_n').value.trim();
      const kl = S.lang; S.lang = 'fr';
      try { return box.querySelector('#rp_t').value + (nt ? `\n📝 ${t('rp2_notes')}: ${nt}` : '') + (layout.length ? `\n🖼️ ${t('rp2_layout')}` : ''); } finally { S.lang = kl; }
    };
    box.querySelector('#rp_c').onclick = close;
    box.querySelector('#rp_x').onclick = () => window.open(waLink(cur()), '_blank');
    box.querySelector('#rp_i').onclick = async () => {
      if (!layout.length) { box.querySelector('#rp_e').textContent = t('rp2_pick'); return; }
      try {
        if (navigator.canShare && navigator.canShare({ files: layout })) { await navigator.share({ files: layout, text: cur() }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; console.warn('share', e); }
      box.querySelector('#rp_e').textContent = t('rp2_dl');
      window.open(waLink(cur()), '_blank');
    };
  } catch (e) {
    console.error(e);
    box.innerHTML = `<div class="err">${t('err')}: ${esc(e.message || e)}</div><button class="btn out" id="rp_c">${t('rp2_close')}</button>`;
    box.querySelector('#rp_c').onclick = close;
  }
}
