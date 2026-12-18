import { sb, S, t, $, esc, addText } from './core.js';
import { waBtn, waIcon, waHead, waFoot } from './waicon.js';
addText({
ar:{s_dash:'اللوحة',s_items:'الأصناف',s_total:'إجمالي الأوراق',s_count:'الأصناف',s_low:'منخفضة المخزون',s_value:'قيمة المخزون',s_buy:'شراء',s_issue:'صرف وإرجاع',s_count_btn:'جرد',s_rem:'الفائض ♻',s_hist:'السجل',s_lowwarn:'أصناف تحت الحد الأدنى',s_wa:'طلب شراء عبر واتساب',s_hnone:'لا توجد حركات',s_remnone:'لا يوجد فائض بالمخزون',s_close:'إغلاق',s_k_purchase:'شراء',s_k_issue:'سحب',s_k_return:'إرجاع',s_k_count_adjust:'جرد',s_need:'المطلوب',s_lowlist:'أصناف تحتاج شراء',s_lastbuy:'آخر المشتريات',s_lastiss:'آخر عمليات الصرف',s_add:'إضافة صنف ورق',s_type:'نوع الورق',s_gsm:'الوزن (غرام GSM)',s_w:'العرض (سم)',s_l:'الطول (سم)',s_min:'الحد الأدنى (أوراق)',s_sheets:'ورقة',s_search:'ابحث بالنوع أو الوزن أو القياس',s_all:'الكل',s_dup:'هذا الصنف موجود مسبقاً',s_req:'أكمل النوع والوزن والعرض والطول',s_avg:'متوسط التكلفة',s_val:'القيمة',s_editmin:'تعديل الحد الأدنى',s_none:'لا توجد أصناف بعد',s_noissue:'لا توجد عمليات',s_ream:'رزمة',s_draft:'مسودة',s_confirmed:'مؤكَّد',s_cancelled:'ملغى',s_cur:'د.ج'},
fr:{s_dash:'Tableau',s_items:'Articles',s_total:'Total des feuilles',s_count:'Articles',s_low:'Stock bas',s_value:'Valeur du stock',s_buy:'Achat',s_issue:'Sortie / Retour',s_count_btn:'Inventaire',s_rem:'Chutes ♻',s_hist:'Historique',s_lowwarn:'articles sous le minimum',s_wa:'Commande d’achat WhatsApp',s_hnone:'Aucun mouvement',s_remnone:'Aucune chute en stock',s_close:'Fermer',s_k_purchase:'Achat',s_k_issue:'Sortie',s_k_return:'Retour',s_k_count_adjust:'Inventaire',s_need:'À commander',s_lowlist:'Articles à racheter',s_lastbuy:'Derniers achats',s_lastiss:'Dernières sorties',s_add:'Ajouter un papier',s_type:'Type de papier',s_gsm:'Grammage (GSM)',s_w:'Largeur (cm)',s_l:'Longueur (cm)',s_min:'Minimum (feuilles)',s_sheets:'feuilles',s_search:'Rechercher par type, grammage ou format',s_all:'Tous',s_dup:'Cet article existe déjà',s_req:'Renseignez type, grammage, largeur et longueur',s_avg:'Coût moyen',s_val:'Valeur',s_editmin:'Modifier le minimum',s_none:'Aucun article',s_noissue:'Aucune opération',s_ream:'ramettes',s_draft:'Brouillon',s_confirmed:'Confirmé',s_cancelled:'Annulé',s_cur:'DA'}});

let seg = 'dash', q = '', fT = '', fG = '', fS = '';
// حالة تبويب الشراء (لا تُحفظ: كل مرة من جديد)
let buyAll = false, buyP = {}, buyF = {}, buyO = '';
const nf = n => Number(n || 0).toLocaleString('fr-FR');
const sz = i => `${Number(i.width_cm)}×${Number(i.length_cm)}`;

export async function render(m) {
  const isM = S.profile.role === 'manager', bid = S.profile.branch_id;
  const R = await Promise.all([
    sb.from('paper_stock_view').select('*').eq('active', true).order('name_ar').order('gsm'),
    sb.from('paper_types').select('id,name_ar,name_fr').eq('active', true).order('sort_order'),
    { data: [] },
    { data: [] },
    sb.from('paper_issues').select('id,paper_item_id,order_id,sheets,status,issue_date').order('created_at', { ascending: false }).limit(5)
  ]);
  let films = [];
  try { const fr = await sb.from('film_items').select('id,finish,width_cm,length_m,rolls_on_hand,min_rolls').eq('active', true).order('finish').order('width_cm'); films = fr.data || []; } catch (e) { /* بدون أفلام */ }
  for (const r of R) if (r.error) throw r.error;
  const [items, types, costs, buys, iss] = R.map(r => r.data || []);
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  const cost = Object.fromEntries(costs.map(c => [c.paper_item_id, Number(c.avg_cost_per_sheet)]));
  const oids = [...new Set(iss.map(x => x.order_id))];
  const ords = oids.length ? (await sb.from('orders').select('id,description').in('id', oids)).data || [] : [];
  const oName = Object.fromEntries(ords.map(o => [o.id, o.description]));
  const nm = o => (S.lang === 'ar' ? o.name_ar : o.name_fr);
  const label = i => `${nm(i)} · ${i.gsm} g · ${sz(i)}`;
  const total = items.reduce((a, i) => a + i.sheets_on_hand, 0);
  const lows = items.filter(i => i.is_low);
  const value = items.reduce((a, i) => a + i.sheets_on_hand * (cost[i.id] || 0), 0);
  // 3 بطاقات متساوية في صف واحد، والرقم في سطر واحد دائماً
  const card = (l, n, c, extra = '') => `<div class="card" ${extra} style="padding:12px 10px;display:flex;flex-direction:column;justify-content:space-between;min-height:118px;${extra ? 'cursor:pointer;border:2px solid #C62828;background:#FDECEA;' : ''}"><small style="font-size:14px;line-height:1.3">${l}</small><div class="num" style="color:${c};white-space:nowrap;font-size:clamp(20px,6.4vw,34px);margin-top:8px">${n}</div></div>`;

  const dash = () => `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">${card(t('s_total'), nf(total), 'var(--blue)')}${card(t('s_count'), items.length, 'var(--green)')}${lows.length ? card(`${t('s_low')}${isM ? ' 🛒' : ''}`, lows.length, '#C62828', isM ? 'data-seg="buy" role="button"' : 'role="alert"') : card(t('s_low'), 0, 'var(--amber)')}</div>
  <div style="display:grid;grid-template-columns:${isM ? '1fr 1fr' : '1fr'};gap:10px">
    ${isM ? `<button class="btn" data-open="paperadd">➕ ${S.lang === 'ar' ? 'إضافة كمية' : 'Ajouter'}</button>` : ''}
    ${isM ? `<button class="btn out" data-open="papercount">📋 ${t('s_count_btn')}</button>` : ''}
  </div>
  <h2>${t('s_lowlist')}</h2><div class="card">${lows.map(i => `<div class="row"><span>${esc(label(i))}</span><span class="badge late">${nf(i.sheets_on_hand)} / ${nf(i.min_sheets)}</span></div>`).join('') || `<div class="muted">—</div>`}</div>
  <h2>${t('s_lastiss')}</h2><div class="card">${iss.map(x => `<div class="row"><span>${esc(byId[x.paper_item_id] ? label(byId[x.paper_item_id]) : '')}<br><small style="color:var(--mute)">${esc(oName[x.order_id] || '')} · ${esc(x.issue_date)}</small></span><span><b>${nf(x.sheets)}</b> <span class="badge">${t('s_' + x.status)}</span></span></div>`).join('') || `<div class="muted">${t('s_noissue')}</div>`}</div>`;

  const itemCard = i => `<div class="card f"><div class="row" style="border:0;padding:0"><b>${esc(label(i))}</b><span class="badge ${i.is_low || i.sheets_on_hand < 0 ? 'late' : ''}">${nf(i.sheets_on_hand)} ${t('s_sheets')}</span></div>
      <small style="color:var(--mute)">${t('s_min')}: ${nf(i.min_sheets)}</small>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn out" data-min="${i.id}" style="min-height:40px">${t('s_editmin')}</button><button class="btn out" data-hist="${i.id}" style="min-height:40px">📜 ${t('s_hist')}</button></div></div>`;
  const navBtn = (attr, val, title, sub) => `<button class="btn out" ${attr}="${esc(val)}" style="min-height:64px;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:18px"><b>${esc(title)}</b><span class="badge">${sub}</span></button>`;
  const sum = arr => arr.reduce((a, i) => a + i.sheets_on_hand, 0);
  // الفائض يظهر داخل الأصناف: النوع ← الوزن ← المقاسات ← فائض هذا النوع والوزن
  const isR = i => /\((فائض|reste)\)/i.test(`${i.name_ar} ${i.name_fr || ''}`);
  const baseNm = i => String(i.name_ar || '').replace(/\s*\((فائض|reste)\)\s*/gi, '').trim();
  const remOf = (ty, g) => items.filter(i => isR(i) && i.sheets_on_hand > 0 && String(i.gsm) === String(g) && (i.paper_type_id === ty.id || baseNm(i) === String(ty.name_ar || '').replace(/\s*\((فائض|reste)\)\s*/gi, '').trim()));
  const itemsView = () => {
    const ql = q.trim().toLowerCase();
    const addB = `<button class="btn" data-add="1">${t('s_add')}</button>`;
    const searchB = `<input id="sq" type="search" placeholder="${t('s_search')}" value="${esc(q)}">`;
    let body = '', crumb = '';
    if (ql) {
      const rows = items.filter(i => `${nm(i)} ${i.gsm} ${sz(i)}`.toLowerCase().includes(ql)).map(itemCard).join('');
      body = rows || `<div class="muted">${t('s_none')}</div>`;
    } else if (!fT) {
      body = types.map(x => { const its = items.filter(i => i.paper_type_id === x.id && !isR(i)); return its.length ? navBtn('data-nt', x.id, nm(x), `${nf(sum(its))} ${t('s_sheets')}`) : ''; }).join('') || `<div class="muted">${t('s_none')}</div>`;
    } else if (!fG) {
      const ty = types.find(x => x.id === fT), its = items.filter(i => i.paper_type_id === fT && !isR(i));
      crumb = `<button class="btn out" data-nb="0" style="min-height:52px">← ${S.lang === 'ar' ? 'رجوع إلى الأنواع' : 'Retour aux types'} <small>(${esc(ty ? nm(ty) : '')})</small></button>`;
      const gs = [...new Set(its.map(i => i.gsm))].sort((a, b) => a - b);
      body = gs.map(g => navBtn('data-ng', g, g + ' g', `${nf(sum(its.filter(i => i.gsm === g)))} ${t('s_sheets')}`)).join('') || `<div class="muted">${t('s_none')}</div>`;
    } else {
      const ty = types.find(x => x.id === fT);
      crumb = `<button class="btn out" data-nb="1" style="min-height:52px">← ${S.lang === 'ar' ? 'رجوع إلى الأوزان' : 'Retour aux grammages'} <small>(${esc(ty ? nm(ty) : '')} · ${esc(fG)} g)</small></button>`;
      body = items.filter(i => i.paper_type_id === fT && String(i.gsm) === fG && !isR(i)).sort((a, b) => Number(a.width_cm) * Number(a.length_cm) - Number(b.width_cm) * Number(b.length_cm)).map(itemCard).join('') || `<div class="muted">${t('s_none')}</div>`;
      const rs = ty ? remOf(ty, fG) : [];
      body += `<h2 style="margin-top:10px">♻ ${S.lang === 'ar' ? 'الفائض' : 'Chutes'} <small style="color:var(--mute);font-size:15px">(${esc(ty ? nm(ty) : '')} · ${esc(fG)} g)</small></h2>` + (rs.length ? rs.map(i => `<div class="card f" style="border:2px dashed #16A34A"><div class="row" style="border:0;padding:0"><b>♻ ${esc(sz(i))}</b><span class="badge">${nf(i.sheets_on_hand)} ${t('s_sheets')}</span></div><button class="btn out" data-hist="${i.id}" style="min-height:40px">📜 ${t('s_hist')}</button></div>`).join('') : `<div class="muted">${t('s_remnone')}</div>`);
    }
    return `${addB}<div class="f">${searchB}${crumb}<div id="sl" class="f">${body}</div></div>`;
  };

  const remView = () => {
    const rs = items.filter(i => /\((فائض|reste)\)/i.test(`${i.name_ar} ${i.name_fr || ''}`) && i.sheets_on_hand > 0);
    return rs.length ? rs.map(i => `<div class="card f"><div class="row" style="border:0;padding:0"><b>${esc(label(i))}</b><span class="badge">${nf(i.sheets_on_hand)} ${t('s_sheets')}</span></div><button class="btn out" data-hist="${i.id}" style="min-height:40px">📜 ${t('s_hist')}</button></div>`).join('') : `<div class="muted">${t('s_remnone')}</div>`;
  };
  const waOrder = () => {
    const lines = lows.map(i => `📄 *${label(i)}*\n   📉 ${S.lang === 'ar' ? 'المخزون' : 'Stock'}: ${nf(i.sheets_on_hand)} / min ${nf(i.min_sheets)}\n   ➕ ${t('s_need')}: ${nf(Math.max(0, i.min_sheets * 2 - i.sheets_on_hand))} ${t('s_sheets')}`);
    const txt = [waHead(`🛒 *${S.lang === 'ar' ? 'طلب شراء ورق' : 'Commande de papier'}*`), lines.join('\n'), waFoot()].join('\n');
    window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
  };
  // ===== تبويب الشراء: تعيّن الأصناف، تكتب الكمية، ثم رسالة واتساب =====
  const isRem = i => /\((فائض|reste)\)/i.test(`${i.name_ar} ${i.name_fr || ''}`);
  const fLab = f => `${f.finish === 'gloss' ? (S.lang === 'ar' ? 'لامع' : 'Brillant') : (S.lang === 'ar' ? 'مطفي' : 'Mat')} · ${Number(f.width_cm)} cm × ${Number(f.length_m)} m`;
  const fLow = f => f.min_rolls > 0 && f.rolls_on_hand <= f.min_rolls;
  const BT = S.lang === 'ar'
    ? { paper: '📄 الورق', film: '🎞️ أفلام التغليف', other: '🧰 مواد أخرى', all: 'عرض كل الأصناف', low: 'المنخفضة فقط', ream: 'عدد الرزم', roll: 'عدد الرولوات', rams: 'رزمة', rolls: 'رولو', oph: 'اكتب كل مادة في سطر، مثل: حبر أسود 2 علبة', none: 'لا توجد أصناف منخفضة', empty: 'عيّن صنفاً واحداً على الأقل أو اكتب مادة', noq: 'اكتب الكمية لكل صنف معيَّن', head: 'طلب شراء', hint: 'اضغط على الصنف لتعيينه، ثم اكتب الكمية', sel: 'معيَّن' }
    : { paper: '📄 Papier', film: '🎞️ Films de pelliculage', other: '🧰 Autres matières', all: 'Afficher tous les articles', low: 'Stock bas seulement', ream: 'Nombre de rames', roll: 'Nombre de rouleaux', rams: 'rames', rolls: 'rouleaux', oph: 'Une matière par ligne, ex. : encre noire 2 boîtes', none: 'Aucun article en stock bas', empty: 'Choisissez au moins un article ou écrivez une matière', noq: 'Indiquez la quantité pour chaque article choisi', head: 'Commande d’achat', hint: 'Touchez un article pour le choisir, puis écrivez la quantité', sel: 'choisi' };
  const buyCard = (kind, id, title, sub, low, val) => {
    const on = val !== undefined;
    return `<div class="card" style="padding:12px;border:2px solid ${on ? '#12A150' : (low ? '#F0B4B4' : 'var(--line)')};background:${on ? '#E9F8EF' : '#fff'};box-shadow:none">
      <button type="button" data-bt="${kind}:${id}" style="all:unset;display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;cursor:pointer">
        <span style="min-width:0"><b style="font-size:17px">${on ? '✔ ' : ''}${esc(title)}</b><br><small style="color:${low ? '#C62828' : 'var(--mute)'}">${sub}</small></span>
        <span style="font-size:26px;flex:none">${on ? '☑' : '☐'}</span>
      </button>
      ${on ? `<input type="number" inputmode="numeric" min="1" data-bq="${kind}:${id}" value="${esc(val)}" placeholder="${kind === 'p' ? BT.ream : BT.roll}" style="margin-top:10px;min-height:52px;width:100%;font-size:20px">` : ''}
    </div>`;
  };
  const buyView = () => {
    const ps = items.filter(i => !isRem(i)).filter(i => buyAll || i.is_low || i.sheets_on_hand < 0 || buyP[i.id] !== undefined)
      .sort((a, b) => (b.is_low || b.sheets_on_hand < 0) - (a.is_low || a.sheets_on_hand < 0) || nm(a).localeCompare(nm(b)) || a.gsm - b.gsm);
    const fs = films.filter(f => buyAll || fLow(f) || buyF[f.id] !== undefined);
    return `<div class="muted" style="font-size:16px">${BT.hint}</div>
      <button class="btn out" data-ball="1" style="min-height:48px">${buyAll ? BT.low : BT.all}</button>
      <h2>${BT.paper}</h2>
      ${ps.map(i => buyCard('p', i.id, label(i), `${nf(i.sheets_on_hand)} ${t('s_sheets')} · min ${nf(i.min_sheets)}`, i.is_low || i.sheets_on_hand < 0, buyP[i.id])).join('') || `<div class="muted">${BT.none}</div>`}
      <h2>${BT.film}</h2>
      ${fs.map(f => buyCard('f', f.id, fLab(f), `${f.rolls_on_hand} ${BT.rolls} · min ${f.min_rolls}`, fLow(f), buyF[f.id])).join('') || `<div class="muted">${BT.none}</div>`}
      <h2>${BT.other}</h2>
      <textarea id="bo" rows="4" placeholder="${BT.oph}" style="width:100%;font-size:17px;padding:12px;border-radius:14px;border:1px solid var(--line)">${esc(buyO)}</textarea>
      <div class="err" id="be" role="alert"></div>
      ${waBtn('id="bw"')}`;
  };
  const buySend = () => {
    const pk = Object.keys(buyP), fk = Object.keys(buyF), ol = buyO.split('\n').map(x => x.trim()).filter(Boolean);
    if (!pk.length && !fk.length && !ol.length) return ($('#be').textContent = BT.empty);
    if ([...pk.map(k => buyP[k]), ...fk.map(k => buyF[k])].some(v => !(Number(v) > 0))) return ($('#be').textContent = BT.noq);
    const parts = [];
    if (pk.length) parts.push(`*${BT.paper}*\n` + pk.map(k => `   🔹 ${label(byId[k])} — ➕ *${nf(buyP[k])}* ${BT.rams}`).join('\n'));
    if (fk.length) { const fb = Object.fromEntries(films.map(f => [f.id, f])); parts.push(`*${BT.film}*\n` + fk.map(k => `   ${fb[k].finish === 'matte' ? '🌫️' : '✨'} ${fLab(fb[k])} — ➕ *${buyF[k]}* ${BT.rolls}`).join('\n')); }
    if (ol.length) parts.push(`*${BT.other}*\n` + ol.map(x => `   🔹 ${x}`).join('\n'));
    const txt = [waHead(`🛒 *${BT.head}*`), parts.join('\n\n'), waFoot()].join('\n');
    window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
  };
  const bindBuy = () => {
    const box = $('#sb');
    box.querySelectorAll('[data-bt]').forEach(b => (b.onclick = () => {
      const [k, id] = b.dataset.bt.split(':'), st = k === 'p' ? buyP : buyF;
      if (st[id] !== undefined) delete st[id]; else st[id] = '';
      box.innerHTML = buyView(); bindBuy();
      if (st[id] !== undefined) { const inp = box.querySelector(`[data-bq="${k}:${id}"]`); if (inp) inp.focus(); }
    }));
    box.querySelectorAll('[data-bq]').forEach(i => (i.oninput = () => { const [k, id] = i.dataset.bq.split(':'); (k === 'p' ? buyP : buyF)[id] = i.value; }));
    box.querySelector('[data-ball]').onclick = () => { buyAll = !buyAll; box.innerHTML = buyView(); bindBuy(); };
    box.querySelector('#bo').oninput = e => { buyO = e.target.value; };
    box.querySelector('#bw').onclick = buySend;
  };

  const KL = { purchase: 's_k_purchase', issue: 's_k_issue', return: 's_k_return', count_adjust: 's_k_count_adjust' };
  async function showHist(id) {
    const it = byId[id];
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:70;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:440px;max-height:85vh;overflow:auto"><b>${esc(it ? label(it) : '')}</b><div id="hh" class="muted">…</div><button class="btn out" id="hx">${t('s_close')}</button></div>`;
    document.body.appendChild(d);
    d.querySelector('#hx').onclick = () => d.remove();
    const { data, error } = await sb.from('paper_movements').select('kind,sheets,note,order_id,created_at').eq('paper_item_id', id).order('created_at', { ascending: false }).limit(40);
    const box = d.querySelector('#hh');
    if (error) { box.textContent = t('err') + ': ' + error.message; return; }
    const ids = [...new Set((data || []).map(x => x.order_id).filter(Boolean))];
    const on = ids.length ? Object.fromEntries(((await sb.from('orders').select('id,order_number').in('id', ids)).data || []).map(o => [o.id, o.order_number])) : {};
    box.className = '';
    box.innerHTML = (data || []).map(x => `<div class="row"><span>${t(KL[x.kind] || 's_hist')}${x.order_id && on[x.order_id] ? ' · ' + esc(on[x.order_id]) : ''}<br><small style="color:var(--mute)">${esc(String(x.created_at).slice(0, 16).replace('T', ' '))}${x.note ? ' · ' + esc(x.note) : ''}</small></span><b style="color:${x.sheets < 0 ? '#C62828' : '#1B7F3B'}">${x.sheets > 0 ? '+' : ''}${nf(x.sheets)}</b></div>`).join('') || `<div class="muted">${t('s_hnone')}</div>`;
  }

  const draw = () => {
    if ((seg === 'buy' && !isM) || seg === 'rem') seg = 'dash';
    const tabs = [['dash', t('s_dash')], ['items', t('s_items')], ['film', S.lang === 'ar' ? 'الأفلام' : 'Films'], ...(isM ? [['buy', S.lang === 'ar' ? '🛒 شراء' : '🛒 Achat']] : [])];
    const sg = (k, l) => `<button class="btn ${seg === k ? '' : 'out'}" data-seg="${k}" style="min-height:52px;padding:0 4px;font-size:15.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${l}</button>`;
    m.innerHTML = `<div style="display:grid;grid-template-columns:repeat(${tabs.length},minmax(0,1fr));gap:6px">${tabs.map(x => sg(x[0], x[1])).join('')}</div><div id="sb" class="f">${seg === 'dash' ? dash() : seg === 'rem' ? remView() : seg === 'buy' ? buyView() : seg === 'film' ? '' : itemsView()}</div>`;
    if (seg === 'buy') bindBuy();
    if (seg === 'film') import(`./filmstock.js?v=${Date.now()}`).then(fm => fm.render($('#sb'), () => { seg = 'dash'; draw(); })).catch(e => { $('#sb').innerHTML = `<div class="err">${esc(e.message || e)}</div>`; });
    m.querySelectorAll('[data-wa]').forEach(b => (b.onclick = waOrder));
    m.querySelectorAll('[data-hist]').forEach(b => (b.onclick = () => showHist(b.dataset.hist)));
    m.querySelectorAll('[data-seg]').forEach(b => (b.onclick = () => { seg = b.dataset.seg; draw(); }));
    m.querySelectorAll('[data-open]').forEach(b => (b.onclick = () => openMod(b.dataset.open)));
    m.querySelectorAll('[data-add]').forEach(b => (b.onclick = addForm));
    m.querySelectorAll('[data-min]').forEach(b => (b.onclick = () => editMin(byId[b.dataset.min])));
    if (seg === 'items') {
      $('#sq').oninput = e => { q = e.target.value; const pos = e.target.selectionStart; draw(); const n = $('#sq'); n.focus(); n.setSelectionRange(pos, pos); };
      m.querySelectorAll('[data-nt]').forEach(b => (b.onclick = () => { fT = b.dataset.nt; fG = ''; draw(); }));
      m.querySelectorAll('[data-ng]').forEach(b => (b.onclick = () => { fG = b.dataset.ng; draw(); }));
      m.querySelectorAll('[data-nb]').forEach(b => (b.onclick = () => { if (b.dataset.nb === '0') fT = ''; fG = ''; draw(); }));
    }
  };

  async function openMod(name) {
    try {
      const mod = await import(`./${name}.js?v=${Date.now()}`);
      await mod.render(m, () => render(m));
    } catch (e) {
      console.error(e);
      const missing = /dynamically imported|Failed to fetch|Importing a module/i.test(String(e.message));
      $('#sb').insertAdjacentHTML('afterbegin', `<div class="muted">${missing ? t('soon') : t('err') + ': ' + esc(e.message || e)}</div>`);
    }
  }

  function addForm() {
    m.innerHTML = `<h2>${t('s_add')}</h2><div class="f">
    <select id="ft" aria-label="${t('s_type')}">${types.map(x => `<option value="${x.id}">${esc(nm(x))}</option>`).join('')}</select>
    <input id="fg" type="number" inputmode="numeric" min="1" placeholder="${t('s_gsm')}">
    <div class="grid"><input id="fw" type="number" inputmode="decimal" min="0" step="any" placeholder="${t('s_w')}"><input id="fl" type="number" inputmode="decimal" min="0" step="any" placeholder="${t('s_l')}"></div>
    <input id="fm" type="number" inputmode="numeric" min="0" placeholder="${t('s_min')}">
    <div class="err" id="fe" role="alert"></div>
    <button class="btn" id="fs">${t('o_save')}</button><button class="btn out" id="fc">${t('o_cancel')}</button></div>`;
    $('#fc').onclick = () => render(m);
    $('#fs').onclick = async () => {
      const gsm = Number($('#fg').value), w = Number($('#fw').value), l = Number($('#fl').value);
      if (!$('#ft').value || !(gsm > 0) || !(w > 0) || !(l > 0)) return ($('#fe').textContent = t('s_req'));
      const { error } = await sb.from('paper_items').insert({ branch_id: bid, paper_type_id: $('#ft').value, gsm, width_cm: w, length_cm: l, min_sheets: Number($('#fm').value || 0) });
      if (error) return ($('#fe').textContent = error.code === '23505' ? t('s_dup') : t('err') + ': ' + error.message);
      seg = 'items';
      render(m);
    };
  }

  function editMin(i) {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:60;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:420px"><b>${esc(label(i))}</b><input id="mn" type="number" inputmode="numeric" min="0" value="${i.min_sheets}" placeholder="${t('s_min')}">
    <div class="err" id="me" role="alert"></div><button class="btn" id="ms">${t('o_save')}</button><button class="btn out" id="mc">${t('o_cancel')}</button></div>`;
    document.body.appendChild(d);
    d.querySelector('#mc').onclick = () => d.remove();
    d.querySelector('#ms').onclick = async () => {
      const { error } = await sb.from('paper_items').update({ min_sheets: Number(d.querySelector('#mn').value || 0) }).eq('id', i.id);
      if (error) return (d.querySelector('#me').textContent = t('err') + ': ' + error.message);
      d.remove();
      render(m);
    };
  }
  draw();
}
