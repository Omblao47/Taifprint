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
  <h2>${t('s_lowlist')}</h2><div class=
