import { sb, S, t, $, esc, addText } from './core.js';
import { prepOrderItems } from './autoprep.js';
addText({
ar:{n_item:'منتج',n_rm:'حذف',n_pt:'نوع الطباعة',n_prod:'التسمية (Désignation) مثال: Flyer',n_size:'المقاس (Format)',n_qty:'الكمية للسحب (QNT tirage)',n_qp:'عدد القطع (QNT pcs)',n_pps:'عدد القطع في الورقة (Pièces par feuille)',n_av:'موجود ✓',n_na:'غير موجود',n_dieq:'فورم ديكوب',n_pltq:'الألواح CTP',n_paper:'نوع الورق (Type)',n_gr:'الوزن (Grammage)',n_price:'سعر الوحدة (اختياري)',n_die:'رقم قالب القص',n_dieimg:'صورة القالب',n_design:'ملف التصميم (PDF أو صورة)',n_fnote:'ملاحظات المنتج',n_cust:'اختر الزبون',n_oimg:'صورة الطلبية',n_add:'إضافة منتج آخر',n_pick:'التسليم في المحل',n_home:'توصيل',n_total:'المبلغ الكلي',n_ecust:'اختر الزبون أولاً',n_eitem:'اكتب التسمية والكمية لكل منتج',n_edep:'العربون أكبر من المبلغ الكلي',n_ds:'التصميم',n_in:'داخل المطبعة',n_out:'خارج المطبعة',n_od:'تاريخ الطلب',n_desig:'تسمية الطلبية (اختياري)',n_nf:'عدد الأوراق',n_ff:'المقاس النهائي (Format fini)',n_pk:'التغليف بواسطة',n_rem:'ملاحظات (Remarque)',n_g_impression:'الطباعة (Impression)',n_g_plates:'الألواح (Plaques)',n_g_lamination:'التغليف الحراري (Pelliculage)',n_g_finishing:'التشطيب (Façonnage)',n_g_others:'أخرى (Autres)'},
fr:{n_item:'Produit',n_pps:'Pièces par feuille (facultatif)',n_av:'Disponible ✓',n_na:'Non disponible',n_dieq:'Moule de découpe',n_pltq:'Plaques CTP',n_rm:'Supprimer',n_pt:'Type d’impression',n_prod:'Désignation (ex. Flyer)',n_size:'Format',n_qty:'QNT tirage',n_qp:'QNT pcs',n_paper:'Papier (type)',n_gr:'Grammage',n_price:'Prix unitaire (facultatif)',n_die:'N° du moule de découpe',n_dieimg:'Photo du moule',n_design:'Fichier de design (PDF ou image)',n_fnote:'Notes du produit',n_cust:'Choisir le client',n_oimg:'Photo de la commande',n_add:'Ajouter un produit',n_pick:'Retrait en magasin',n_home:'Livraison',n_total:'Montant total',n_ecust:'Choisissez d’abord le client',n_eitem:'Indiquez désignation et quantité',n_edep:'L’acompte dépasse le total',n_ds:'Design',n_in:'Dans l’imprimerie',n_out:'À l’extérieur',n_od:'Date de commande',n_desig:'Désignation de la commande (facultatif)',n_nf:'Nbr feuilles',n_ff:'Format fini',n_pk:'Emballage par',n_rem:'Remarque',n_g_impression:'Impression',n_g_plates:'Préparation des plaques',n_g_lamination:'Pelliculage',n_g_finishing:'Façonnage',n_g_others:'Autres'}});

addText({
ar:{n_cq:'اكتب اسم الزبون أو رقمه أو هاتفه',n_nocu:'لا يوجد زبون بهذا الاسم',n_cfg:'تخصيص الخانات',n_cfgt:'اختر الخانات التي تريد إظهارها',n_cfgr:'إظهار الكل',n_cfgo:'حفظ',n_prev:'من طلبيات سابقة',n_f_ds2:'تسمية الطلبية',n_f_od:'تاريخ الطلب',n_f_dd:'تاريخ التسليم',n_f_ds:'التصميم (داخل/خارج)',n_f_oi:'صورة الطلبية',n_f_dm:'طريقة التسليم',n_f_tot:'المبلغ الكلي',n_f_dep:'العربون',n_f_rm:'ملاحظات الطلبية',n_f_pt:'نوع الطباعة',n_f_pp:'نوع الورق',n_f_gr:'الوزن',n_f_sz:'المقاس',n_f_qp:'عدد القطع',n_f_ps:'عدد القطع في الورقة',n_f_g_impression:'الطباعة (رباعي/مونو..)',n_f_g_plates:'الألواح',n_f_g_lamination:'التغليف الحراري',n_f_g_finishing:'التشطيب',n_f_g_others:'أخرى (تجميع..)',n_f_nf:'عدد الأوراق',n_f_ff:'المقاس النهائي',n_f_pk:'التغليف بواسطة',n_f_dn:'رقم قالب القص',n_f_di:'صورة القالب',n_f_df:'ملف التصميم',n_f_pr:'سعر الوحدة',n_f_fn:'ملاحظات المنتج'},
fr:{n_cq:'Tapez le nom, le numéro ou le téléphone du client',n_nocu:'Aucun client trouvé',n_cfg:'Personnaliser les champs',n_cfgt:'Choisissez les champs à afficher',n_cfgr:'Tout afficher',n_cfgo:'Enregistrer',n_prev:'Commandes précédentes',n_f_ds2:'Désignation de la commande',n_f_od:'Date de commande',n_f_dd:'Date de livraison',n_f_ds:'Design (interne/externe)',n_f_oi:'Photo de la commande',n_f_dm:'Mode de livraison',n_f_tot:'Montant total',n_f_dep:'Acompte',n_f_rm:'Remarque',n_f_pt:'Type d’impression',n_f_pp:'Papier',n_f_gr:'Grammage',n_f_sz:'Format',n_f_qp:'QNT pcs',n_f_ps:'Pièces par feuille',n_f_g_impression:'Impression',n_f_g_plates:'Plaques',n_f_g_lamination:'Pelliculage',n_f_g_finishing:'Façonnage',n_f_g_others:'Autres',n_f_nf:'Nbr feuilles',n_f_ff:'Format fini',n_f_pk:'Emballage par',n_f_dn:'N° moule',n_f_di:'Photo du moule',n_f_df:'Fichier design',n_f_pr:'Prix unitaire',n_f_fn:'Notes du produit'}});
const GROUPS = ['impression', 'plates', 'lamination', 'finishing', 'others'];
const v = (c, n) => c.querySelector(`[name=${n}]`)?.value ?? '';
const nm = o => (S.lang === 'ar' ? o.name_ar : o.name_fr);

async function shrink(file) {
  const b = await createImageBitmap(file);
  const k = Math.min(1, 1280 / Math.max(b.width, b.height));
  const c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
}

export async function render(m, back) {
  const bid = S.profile.branch_id;
  const [cu, pt, fo, ps] = await Promise.all([
    sb.from('customers').select('id,name,phone,customer_code').order('name'),
    sb.from('print_types').select('id,name_ar,name_fr').eq('active', true).order('sort_order'),
    sb.from('finishing_options').select('id,name_ar,name_fr,option_group').eq('active', true).order('sort_order'),
    sb.from('paper_stock_view').select('name_ar,name_fr,gsm,active')
  ]);
  const PP = {};
  for (const x of (ps.data || [])) { if (x.active === false || /\((فائض|reste)\)/i.test(`${x.name_ar} ${x.name_fr}`)) continue; (PP[x.name_ar] ||= new Set()).add(Number(x.gsm)); }
  const ptypes = Object.keys(PP).sort();
  const gsOf = n => [...(PP[n] || [])].sort((a, b) => a - b);
  // سجل الطلبيات السابقة: لملء المنتج تلقائياً حسب الزبون واسم المنتج
  let hist = [], dies = [], histFor = null;
  // يُحمَّل السجل عند اختيار الزبون فقط (أخفّ بكثير)، وأرقام القوالب في الخلفية
  const loadHist = async cid => {
    if (histFor === cid) return;
    histFor = cid; hist = [];
    try {
      const ho = await sb.from('orders').select('id').eq('customer_id', cid).order('created_at', { ascending: false }).limit(25);
      const oids = (ho.data || []).map(o => o.id);
      if (!oids.length) return;
      const hi = await sb.from('order_items').select('id,order_id,product_name,paper,grammage,size,finished_format,die_number,packaging_by,print_type_id,finishing_notes,created_at').in('order_id', oids).order('created_at', { ascending: false }).limit(60);
      const rows = hi.data || [];
      const ids = rows.map(x => x.id);
      const fr = ids.length ? (await sb.from('order_item_finishing').select('order_item_id,finishing_option_id').in('order_item_id', ids)).data || [] : [];
      const seen = new Set();
      for (const r of rows) {
        const k = String(r.product_name || '').trim().toLowerCase();
        if (seen.has(k)) continue;
        seen.add(k);
        hist.push({ ...r, cust: cid, fins: fr.filter(f => f.order_item_id === r.id).map(f => f.finishing_option_id) });
      }
    } catch (e) { console.warn('hist', e); }
  };
  sb.from('order_items').select('die_number').not('die_number', 'is', null).limit(400).then(r => { dies = [...new Set((r.data || []).map(x => String(x.die_number).trim()).filter(Boolean))].sort(); const dl = document.getElementById('dl_die'); if (dl) dl.innerHTML = dies.map(d => `<option value="${esc(d)}"></option>`).join(''); }).catch(() => {});
  const FKEY = 'taif_neworder_hidden';
  const hiddenKeys = () => { try { return JSON.parse(localStorage.getItem(FKEY) || '[]'); } catch (e) { return []; } };
  if (cu.error || pt.error || fo.error || ps.error) throw (ps.error || cu.error || pt.error || fo.error);
  if (false) throw (cu.error || pt.error || fo.error);
  const inp = (n, ph, extra = '') => `<input name="${n}" data-f="${n}" placeholder="${t(ph)}" ${extra}>`;

  const group = g => {
    const xs = fo.data.filter(x => x.option_group === g && (g !== 'plates' || String(x.name_fr).toUpperCase() === 'CTP'));
    const kind = x => (g === 'plates' ? 'plt' : g === 'finishing' && /^d[eé]coupe/i.test(x.name_fr) ? 'die' : '');
    const main = x => (g === 'impression' && ['quadri', 'bichromie', 'mono'].includes(String(x.name_fr).toLowerCase()) ? 1 : 0);
    return xs.length ? `<div data-f="g_${g}"><small>${t('n_g_' + g)}</small><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${xs.map(x => `<button type="button" class="chip" data-fin="${x.id}" data-kind="${kind(x)}" data-main="${main(x)}" aria-pressed="false">${esc(nm(x))}</button>`).join('')}</div></div>` : '';
  };

  const item = () => `<div class="card f it">
  <div class="row"><b>${t('n_item')}</b><button type="button" class="btn out" data-rm style="min-height:40px">${t('n_rm')}</button></div>
  <select name="pt" data-f="pt" aria-label="${t('n_pt')}">${pt.data.map(p => `<option value="${p.id}">${esc(nm(p))}</option>`).join('')}</select>
  ${inp('pn', 'n_prod', 'autocomplete="off"')}<div data-ps class="f"></div>
  <div class="grid"><select name="pp" data-f="pp" aria-label="${t('n_paper')}"><option value="">${t('n_paper')}</option>${ptypes.map(n => `<option>${esc(n)}</option>`).join('')}</select><select name="gr" data-f="gr" aria-label="${t('n_gr')}"><option value="">${t('n_gr')}</option></select></div>
  <div class="grid">${inp('sz', 'n_size')}${inp('qt', 'n_qty', 'type="number" inputmode="numeric" min="1"')}</div>
  ${inp('ps', 'n_pps', 'type="number" inputmode="numeric" min="1"')}
  ${inp('qp', 'n_qp', 'type="number" inputmode="numeric" min="0"')}
  ${GROUPS.map(group).join('')}
  <div data-avbox class="f"><label data-avl="die" hidden><small>${t('n_dieq')}</small><select name="av_die"><option value="pending">${t('n_na')}</option><option value="completed">${t('n_av')}</option></select></label><label data-avl="plt" hidden><small>${t('n_pltq')}</small><select name="av_plt"><option value="pending">${t('n_na')}</option><option value="completed">${t('n_av')}</option></select></label></div>
  <div class="grid">${inp('nf', 'n_nf', 'type="number" inputmode="numeric" min="0"')}${inp('ff', 'n_ff')}</div>
  ${inp('pk', 'n_pk')}
  ${inp('dn', 'n_die', 'list="dl_die" autocomplete="off"')}
  <label data-f="di"><small>${t('n_dieimg')}</small><input name="di" type="file" accept="image/*"></label>
  <label data-f="df"><small>${t('n_design')}</small><input name="df" type="file" accept=".pdf,image/*"></label>
  ${inp('pr', 'n_price', 'type="number" inputmode="decimal" min="0"')}
  ${inp('fn', 'n_fnote')}</div>`;

  m.innerHTML = `<style>.chip{border:1px solid var(--line);background:#fff;border-radius:16px;padding:6px 12px;min-height:40px;cursor:pointer}.chip.on{background:#E8EEFA;border-color:var(--navy);color:var(--navy);font-weight:700}</style>
  <h2>${t('o_new')}</h2><div class="f">
  <datalist id="dl_die"></datalist>
  <div class="f"><input id="cq" placeholder="${t('n_cq')}" autocomplete="off" style="font-size:18px;min-height:56px"><input id="cu" type="hidden"><div id="cr" class="f"></div></div>
  <button type="button" class="btn out" id="cfg" style="min-height:44px">⚙ ${t('n_cfg')}</button>
  <input id="ds2" data-f="ds2" placeholder="${t('n_desig')}">
  <div class="grid"><label data-f="od"><small>${t('n_od')}</small><input id="od" type="date" value="${new Date().toISOString().slice(0, 10)}"></label><label data-f="dd"><small>${t('o_due')}</small><input id="dd" type="date"></label></div>
  <select id="ds" data-f="ds" aria-label="${t('n_ds')}"><option value="inhouse">${t('n_ds')}: ${t('n_in')}</option><option value="external">${t('n_ds')}: ${t('n_out')}</option></select>
  <label data-f="oi"><small>${t('n_oimg')}</small><input id="oi" type="file" accept="image/*"></label>
  <div id="its" class="f">${item()}</div>
  <button type="button" class="btn out" id="add">${t('n_add')}</button>
  <select id="dm" data-f="dm" aria-label="${t('n_pick')}"><option value="pickup">${t('n_pick')}</option><option value="delivery">${t('n_home')}</option></select>
  <input id="da" placeholder="${t('o_addr')}" hidden>
  <div class="grid"><input id="tot" data-f="tot" type="number" inputmode="decimal" min="0" placeholder="${t('n_total')}"><input id="dep" data-f="dep" type="number" inputmode="decimal" min="0" placeholder="${t('o_deposit')}"></div>
  <input id="rm" data-f="rm" placeholder="${t('n_rem')}">
  <div class="err" id="ne" role="alert"></div>
  <button class="btn" id="sv">${t('o_save')}</button><button class="btn out" id="cn">${t('o_cancel')}</button></div>`;

  // ===== الزبون بالكتابة =====
  const cuIn = $('#cq'), cuBox = $('#cr'), cuId = $('#cu');
  const showCu = () => {
    cuId.value = '';
    const q = cuIn.value.trim().toLowerCase();
    if (!q) { cuBox.innerHTML = ''; return; }
    const l = cu.data.filter(c => `${c.name} ${c.customer_code || ''} ${c.phone || ''}`.toLowerCase().includes(q)).slice(0, 8);
    cuBox.innerHTML = l.map(c => `<button type="button" class="btn out" data-cu="${c.id}" style="min-height:52px;text-align:start">${esc(c.name)} <small>· ${esc(c.customer_code || '')}${c.phone ? ' · ' + esc(c.phone) : ''}</small></button>`).join('') || `<div class="muted">${t('n_nocu')}</div>`;
    cuBox.querySelectorAll('[data-cu]').forEach(b => (b.onclick = () => { const c = cu.data.find(x => x.id === b.dataset.cu); cuIn.value = c.name; cuId.value = c.id; cuBox.innerHTML = ''; loadHist(c.id); }));
  };
  cuIn.oninput = showCu;

  // ===== اقتراح المنتج من الطلبيات السابقة وملء الباقي =====
  const setSel = (c, name, val) => { const el = c.querySelector(`[name=${name}]`); if (!el || val == null || val === '') return; if (el.tagName === 'SELECT' && ![...el.options].some(o => o.value === String(val) || o.textContent === String(val))) el.add(new Option(String(val), String(val))); el.value = String(val); };
  const fillFrom = (c, h) => {
    c.querySelector('[name=pn]').value = h.product_name || '';
    if (h.print_type_id) setSel(c, 'pt', h.print_type_id);
    setSel(c, 'pp', h.paper);
    c.querySelector('[name=pp]').dispatchEvent(new Event('change', { bubbles: true }));
    setSel(c, 'gr', String(h.grammage || '').replace(/[^\d]/g, ''));
    setSel(c, 'sz', h.size); setSel(c, 'ff', h.finished_format); setSel(c, 'pk', h.packaging_by); setSel(c, 'dn', h.die_number); setSel(c, 'fn', h.finishing_notes);
    c.querySelectorAll('[data-fin]').forEach(b => { const on = h.fins.includes(b.dataset.fin); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); if (b.dataset.kind) { const lb = c.querySelector(`[data-avl="${b.dataset.kind}"]`); if (lb) lb.hidden = !on; } });
  };
  const sugg = c => {
    const box = c.querySelector('[data-ps]'), q = v(c, 'pn').trim().toLowerCase(), cid = cuId.value;
    let l = hist.filter(h => (!cid || h.cust === cid) && (!q || String(h.product_name || '').toLowerCase().includes(q)));
    if (!cid && !q) l = [];
    l = l.slice(0, 6);
    box._l = l;
    box.innerHTML = l.length ? `<small style="color:var(--mute)">${t('n_prev')}</small>` + l.map((h, k) => `<button type="button" class="btn out" data-sp="${k}" style="min-height:52px;text-align:start">${esc(h.product_name)} <small>· ${esc([h.paper, h.grammage && h.grammage + 'g', h.size].filter(Boolean).join(' · '))}</small></button>`).join('') : '';
  };
  $('#its').addEventListener('input', e => { if (e.target.name === 'pn') sugg(e.target.closest('.it')); });
  $('#its').addEventListener('focusin', e => { if (e.target.name === 'pn') sugg(e.target.closest('.it')); });
  $('#its').addEventListener('click', e => {
    const b = e.target.closest('[data-sp]'); if (!b) return;
    const c = b.closest('.it'), box = c.querySelector('[data-ps]');
    fillFrom(c, box._l[Number(b.dataset.sp)]); box.innerHTML = ''; c.querySelector('[name=qt]').focus();
  });

  // ===== تخصيص الخانات (إظهار/إخفاء) =====
  const KEYS = ['ds2', 'od', 'dd', 'ds', 'oi', 'dm', 'tot', 'dep', 'rm', 'pt', 'pp', 'gr', 'sz', 'qp', 'ps', 'g_impression', 'g_plates', 'g_lamination', 'g_finishing', 'g_others', 'nf', 'ff', 'pk', 'dn', 'di', 'df', 'pr', 'fn'];
  const fvStyle = document.createElement('style'); document.head.appendChild(fvStyle);
  const applyHidden = () => { fvStyle.textContent = hiddenKeys().map(k => `[data-f="${k}"]{display:none!important}`).join(''); };
  applyHidden();
  $('#cfg').onclick = () => {
    const hk = new Set(hiddenKeys());
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:70;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:440px;max-height:88vh;overflow:auto"><b>${t('n_cfgt')}</b>${KEYS.map(k => `<label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" data-k="${k}" ${hk.has(k) ? '' : 'checked'} style="width:24px;height:24px"><span>${t('n_f_' + k)}</span></label>`).join('')}<button class="btn" id="cf_o">${t('n_cfgo')}</button><button class="btn out" id="cf_r">${t('n_cfgr')}</button></div>`;
    document.body.appendChild(d);
    const store = arr => { try { localStorage.setItem(FKEY, JSON.stringify(arr)); } catch (e) { /* بدون تخزين */ } applyHidden(); d.remove(); };
    d.querySelector('#cf_o').onclick = () => store([...d.querySelectorAll('[data-k]')].filter(x => !x.checked).map(x => x.dataset.k));
    d.querySelector('#cf_r').onclick = () => store([]);
  };

  let manual = false;
  const calc = () => {
    if (manual) return;
    let s = 0;
    document.querySelectorAll('.it').forEach(c => { s += (Number(v(c, 'qt')) || 0) * (Number(v(c, 'pr')) || 0); });
    $('#tot').value = s || '';
  };
  $('#tot').oninput = () => (manual = true);
  const syncQp = c => {
    const qp = c.querySelector('[name=qp]'), n = Number(v(c, 'qt')) || 0, p = Math.floor(Number(v(c, 'ps')) || 0);
    if (!qp) return;
    if (p > 0 && n > 0) { qp.value = n * p; qp.readOnly = true; qp.style.background = '#EEF1F6'; }
    else { if (qp.readOnly) qp.value = ''; qp.readOnly = false; qp.style.background = ''; }
  };
  $('#its').oninput = e => { const c = e.target.closest('.it'); if (c && (e.target.name === 'qt' || e.target.name === 'ps')) syncQp(c); calc(); };
  $('#its').onclick = e => {
    const f = e.target.closest('[data-fin]');
    if (f) {
      const was = f.classList.contains('on');
      if (f.dataset.main === '1' && !was) f.closest('.it').querySelectorAll('[data-fin][data-main="1"]').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      f.setAttribute('aria-pressed', f.classList.toggle('on', !was));
      if (f.dataset.kind) { const lb = f.closest('.it').querySelector(`[data-avl="${f.dataset.kind}"]`); if (lb) lb.hidden = !f.classList.contains('on'); }
    }
    const r = e.target.closest('[data-rm]');
    if (r && document.querySelectorAll('.it').length > 1) { r.closest('.it').remove(); calc(); }
  };
  $('#its').addEventListener('change', e => {
    if (e.target.name !== 'pp') return;
    const g = e.target.closest('.it').querySelector('[name=gr]');
    g.innerHTML = `<option value="">${t('n_gr')}</option>` + gsOf(e.target.value).map(x => `<option>${x}</option>`).join('');
    if (g.options.length === 2) g.selectedIndex = 1;
  });
  $('#add').onclick = () => $('#its').insertAdjacentHTML('beforeend', item());
  $('#dm').onchange = e => ($('#da').hidden = e.target.value !== 'delivery');
  $('#cn').onclick = back;

  const up = async (file, prefix) => {
    let blob = file, ext = (file.name.split('.').pop() || 'bin').toLowerCase();
    if (file.type.startsWith('image/')) { blob = await shrink(file); ext = 'jpg'; }
    const path = `${bid}/${prefix}-${Date.now()}.${ext}`;
    const { error } = await sb.storage.from('order-files').upload(path, blob, { contentType: blob.type || 'application/octet-stream' });
    if (error) throw error;
    return path;
  };
  const num = x => (x === '' ? null : Number(x));
  const txt = x => x.trim() || null;

  $('#sv').onclick = async () => {
    const err = x => ($('#ne').textContent = x);
    err('');
    const customer_id = $('#cu').value;
    if (!customer_id) return err(t('n_ecust'));
    const cards = [...document.querySelectorAll('.it')];
    const rows = [];
    for (const [i, c] of cards.entries()) {
      const q = Number(v(c, 'qt'));
      if (!v(c, 'pn').trim() || !(q > 0)) return err(t('n_eitem'));
      rows.push({ branch_id: bid, line_no: i + 1, print_type_id: v(c, 'pt') || null, product_name: v(c, 'pn').trim(), paper: txt(v(c, 'pp')), grammage: txt(v(c, 'gr')), size: txt(v(c, 'sz')), quantity: q, qty_pcs: num(v(c, 'qp')), pieces_per_sheet: num(v(c, 'ps')) === null ? null : Math.floor(num(v(c, 'ps'))), pieces_per_format: num(v(c, 'ps')) > 0 ? Math.floor(num(v(c, 'ps'))) : 1, sheets_count: num(v(c, 'nf')), finished_format: txt(v(c, 'ff')), packaging_by: txt(v(c, 'pk')), unit_price: num(v(c, 'pr')), die_number: txt(v(c, 'dn')), finishing_notes: txt(v(c, 'fn')) });
    }
    const total = Number($('#tot').value || 0), dep = Number($('#dep').value || 0);
    if (dep > total) return err(t('n_edep'));
    try {
      const fz = await import('./feasibility.js?v=' + Date.now());
      const res = await fz.checkFeasibility(rows);
      if (res.some(r => r.alert) && !(await fz.feasibilityDialog(res))) return;
    } catch (e) { console.warn('feasibility', e); }
    const btn = $('#sv');
    btn.disabled = true;
    try {
      const method = $('#dm').value;
      const order = { branch_id: bid, customer_id, description: ($('#ds2').value.trim() || rows.map(r => r.product_name).join(' + ')).slice(0, 200), total_amount: total, deposit_amount: dep, due_date: $('#dd').value || null, delivery_method: method, delivery_address: method === 'delivery' ? txt($('#da').value) : null, design_source: $('#ds').value, internal_notes: txt($('#rm').value) };
      if ($('#od').value) order.order_date = $('#od').value;
      const { data: o, error: e1 } = await sb.from('orders').insert(order).select('id').single();
      if (e1) throw e1;
      const { data: its, error: e2 } = await sb.from('order_items').insert(rows.map(r => ({ ...r, order_id: o.id }))).select('id,line_no');
      if (e2) throw e2;
      const idOf = Object.fromEntries(its.map(x => [x.line_no, x.id]));
      const fin = [], files = [];
      const add = async (file, kind, itemId) => {
        if (!file) return;
        const path = await up(file, `${o.id}/${kind}`);
        files.push({ branch_id: bid, order_id: o.id, order_item_id: itemId || null, kind, storage_path: path, file_name: file.name, uploaded_by: S.profile.user_id });
      };
      await add($('#oi').files[0], 'order_image');
      for (const [i, c] of cards.entries()) {
        const id = idOf[i + 1];
        c.querySelectorAll('[data-fin].on').forEach(b => fin.push({ order_item_id: id, finishing_option_id: b.dataset.fin, branch_id: bid }));
        await add(c.querySelector('[name=di]').files[0], 'die_image', id);
        await add(c.querySelector('[name=df]').files[0], 'design_file', id);
      }
      if (fin.length) { const { error } = await sb.from('order_item_finishing').insert(fin); if (error) throw error; }
      if (S.profile.role === 'manager') {
        try {
          await sb.rpc('office_prepare', { p_order: o.id });
          const { data: stg } = await sb.from('order_item_stages').select('id,order_item_id,production_stages(code)').in('order_item_id', Object.values(idOf));
          for (const [i, c] of cards.entries()) {
            for (const [k, code] of [['die', 'die_check'], ['plt', 'plates']]) {
              const on = c.querySelector(`[data-fin][data-kind="${k}"].on`);
              if (!on) continue;
              const st = (stg || []).find(x => x.order_item_id === idOf[i + 1] && x.production_stages?.code === code);
              if (st) await sb.from('order_item_stages').update({ status: v(c, 'av_' + k) === 'completed' ? 'completed' : 'pending' }).eq('id', st.id);
            }
          }
        } catch (e) { console.warn('avail', e); }
      }
      if (files.length) { const { error } = await sb.from('order_files').insert(files); if (error) throw error; }
      if (dep > 0) { const { error } = await sb.from('payments').insert({ branch_id: bid, order_id: o.id, amount: dep, method: 'cash', notes: 'deposit' }); if (error) throw error; }
      try { await prepOrderItems(o.id); } catch (e) { console.warn('auto prep', e); }
      try { if (S.profile.role === 'manager') { const sh = await import('./share.js?v=' + Date.now()); await sh.shareDialog(o.id, 'new'); } } catch (e) { console.warn('share', e); }
      back();
    } catch (e) {
      console.error(e);
      err(t('err') + ': ' + (e.message || e));
      btn.disabled = false;
    }
  };
}
