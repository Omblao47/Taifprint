import { sb, S, t, esc, addText } from './core.js';

addText({
  ar: {
    backHome: 'العودة إلى الرئيسية',
    h_low: 'المواد المنخفضة', h_inprod: 'قيد الإنتاج', h_done: 'المنجزة والأرشيف', h_add: 'إضافة كمية', h_close: 'إغلاق', h_empty: 'لا شيء هنا', h_min: 'الحد الأدنى', h_sheets: 'ورقة', h_late: 'الطلبيات المتأخرة', h_days: 'يوم تأخير', h_lateBanner: 'طلبية متأخرة عن موعد التسليم'
  },
  fr: {
    backHome: "Retour à l'accueil",
    h_low: 'Matières en stock bas', h_inprod: 'En production', h_done: 'Terminées et archive', h_add: 'Ajouter', h_close: 'Fermer', h_empty: 'Rien ici', h_min: 'Minimum', h_sheets: 'feuilles', h_late: 'Commandes en retard', h_days: 'jours de retard', h_lateBanner: 'commande(s) en retard'
  }
});

function navigateTo(tabName, filterKey = '') {
  import('./app.js')
    .then(app => {
      if (typeof app.openTab === 'function') {
        app.openTab(tabName, filterKey);
      } else {
        const navBtn = document.querySelector(`.nav button[data-tab="${tabName}"]`);
        if (navBtn) navBtn.click();
      }
    })
    .catch(() => {
      const navBtn = document.querySelector(`.nav button[data-tab="${tabName}"]`);
      if (navBtn) navBtn.click();
    });
}

function normalizeStatus(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (!s) return 'received';
  if (['new', 'nouveau', 'nouvelle', 'received', 'reçu', 'recu', 'draft', 'brouillon', 'pending'].includes(s)) return 'received';
  if (['quoted', 'devis'].includes(s)) return 'quoted';
  if (['design', 'maquette', 'bat'].includes(s)) return 'design';
  if (['awaiting_approval', 'attente_validation', 'validation'].includes(s)) return 'awaiting_approval';
  if (['approved', 'validee', 'validée', 'confirmed'].includes(s)) return 'approved';
  if (['production', 'en_production', 'en production', 'in_production', 'in_prod', 'printing', 'impression', 'cutting', 'coupe'].includes(s)) return 'production';
  if (['quality_check', 'controle', 'contrôle'].includes(s)) return 'quality_check';
  if (['ready', 'pret', 'prêt', 'prete', 'prête'].includes(s)) return 'ready';
  if (['delivered', 'livre', 'livré', 'livree', 'livrée', 'completed', 'termine', 'terminé'].includes(s)) return 'delivered';
  if (['cancelled', 'canceled', 'annule', 'annulé', 'annulee', 'annulée'].includes(s)) return 'cancelled';
  return s;
}

async function safeSelectAll(tableName) {
  try {
    const { data, error } = await sb.from(tableName).select('*').limit(200);
    if (error) {
      console.warn(`[home.js] ${tableName} error:`, error.message);
      return [];
    }
    return Array.isArray(data) ? data : [];
  } catch (e) {
    console.warn(`[home.js] ${tableName} exception:`, e);
    return [];
  }
}

export async function render(container) {
  container.innerHTML = `<div class="muted">${esc(t('loading'))}</div>`;

  try {
    const fiches = await safeSelectAll('fiche_de_suivi');
    const orders = (await safeSelectAll('orders')).filter(o => !o.hidden);

    const unified = [
      ...fiches.map(r => ({
        code: r.numero_fiche || r.order_number || r.code || r.id || '—',
        client: r.client || r.client_name || r.customer_name || '',
        designation: r.designation || r.title || r.product_name || r.notes || '',
        status: normalizeStatus(r.status || r.etat || r.state),
        dueDate: r.date_livraison || r.due_date || r.delivery_date || '',
        inProdFlag: Boolean(r.prep_ctp || r.poste1_operateur || r.in_production),
        createdAt: r.created_at || ''
      })),
      ...orders.map(r => ({
        code: r.numero_fiche || r.order_number || r.reference || r.id || '—',
        client: r.client || r.client_name || r.customer_name || '',
        designation: r.designation || r.title || r.product_name || r.notes || '',
        status: normalizeStatus(r.status || r.etat || r.state),
        dueDate: r.date_livraison || r.due_date || r.delivery_date || '',
        inProdFlag: Boolean(r.in_production),
        createdAt: r.created_at || ''
      }))
    ].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

    const todayStr = new Date().toISOString().slice(0, 10);

    const newCount = unified.filter(r =>
      ['received', 'quoted', 'design', 'awaiting_approval', 'approved'].includes(r.status)
    ).length;

    const inProdCount = unified.filter(r =>
      r.status === 'production' || r.inProdFlag
    ).length;

    const lateOrders = orders.filter(o => {
      const notDone = !['ready', 'delivered', 'cancelled'].includes(normalizeStatus(o.status));
      const due = o.due_date ? String(o.due_date).slice(0, 10) : '';
      return notDone && due && due < todayStr;
    }).sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
    const lateCount = lateOrders.length;
    const hideCus = S.profile && S.profile.role === 'production_manager';

    const pv = await sb.from('paper_stock_view').select('id,name_ar,name_fr,gsm,width_cm,length_cm,sheets_on_hand,min_sheets,is_low').eq('active', true);
    const lowItems = (pv.data || []).filter(x => x.is_low || x.sheets_on_hand < 0);
    const lowStockCount = lowItems.length;
    const oi = await sb.from('order_items').select('order_id,line_no,product_name');
    const cu = await sb.from('customers').select('id,name');
    const cName = Object.fromEntries((cu.data || []).map(c => [c.id, c.name]));
    const oNames = {};
    (oi.data || []).sort((a, b) => a.line_no - b.line_no).forEach(x => (oNames[x.order_id] ||= []).push(x.product_name));
    const oTitle = o => (oNames[o.id] || []).join(' + ') || o.description || o.order_number || '';
    const byNew = [...orders].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const prodOrders = byNew.filter(o => normalizeStatus(o.status) === 'production');
    const doneOrders = byNew.filter(o => ['ready', 'delivered', 'cancelled'].includes(normalizeStatus(o.status)));

    const cards = [
      { key: 'newOrders', label: t('newOrders'), count: newCount, targetTab: 'orders', filter: 'new', accent: 'var(--cyan)' },
      { key: 'inProd', label: t('inProd'), count: prodOrders.length, panel: 'prod', accent: 'var(--magenta)' },
      { key: 'late', label: t('late'), count: lateCount, panel: 'late', accent: lateCount ? '#D32F2F' : 'var(--yellow)', alert: lateCount > 0 },
      { key: 'lowStock', label: t('lowStock'), count: lowStockCount, panel: 'low', accent: 'var(--cyan)' },
      { key: 'done', label: t('h_done'), count: doneOrders.length, targetTab: 'archive', filter: '', accent: 'var(--green)' }
    ];

    const latestRows = unified.slice(0, 6).map(item => {
      const stLabel = t('st')[item.status] || item.status || t('st').received;
      const due = item.dueDate ? String(item.dueDate).slice(0, 10) : '';
      const isLate = !['ready', 'delivered', 'cancelled'].includes(item.status) && due && due < todayStr;

      return `
        <div class="row">
          <div>
            <strong>${esc(item.code)}</strong> · ${esc(item.client)}
            <div style="font-size:16px;font-weight:600;">${esc(item.designation)}</div>
          </div>
          <span class="badge ${isLate ? 'late' : ''}">${esc(stLabel)}</span>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <style>@keyframes lp{0%,100%{box-shadow:0 0 0 0 rgba(211,47,47,.45)}50%{box-shadow:0 0 0 8px rgba(211,47,47,0)}}</style>
      ${lateCount ? `<button type="button" id="lateBanner" class="card" style="width:100%;text-align:inherit;cursor:pointer;background:#FDECEA;border:2px solid #D32F2F;color:#B71C1C;font-weight:800;font-size:18px;animation:lp 1.6s infinite">⚠ ${lateCount} ${esc(t('h_lateBanner'))}</button>` : ''}
      <div class="grid">
        ${cards.map(c => `
          <button
            type="button"
            class="card home-kpi-btn"
            data-target-tab="${esc(c.targetTab || '')}"
            data-filter="${esc(c.filter || '')}"
            data-panel="${esc(c.panel || '')}"
            style="text-align:inherit;cursor:pointer;border-top:4px solid ${c.accent};transition:transform .15s ease,box-shadow .15s ease;${c.alert ? 'background:#FDECEA;border:2px solid #D32F2F;animation:lp 1.6s infinite;' : ''}"
          >
            <small>${esc(c.label)}</small>
            <div class="num" ${c.alert ? 'style="color:#D32F2F"' : ''}>${esc(c.count)}</div>
          </button>
        `).join('')}
      </div>

      <div id="hp"></div>
    `;

    container.querySelectorAll('.home-kpi-btn').forEach(btn => {
      btn.onmouseenter = () => { btn.style.transform = 'translateY(-2px)'; };
      btn.onmouseleave = () => { btn.style.transform = ''; };
      btn.onclick = () => {
        if (btn.dataset.panel) return showPanel(btn.dataset.panel);
        navigateTo(btn.dataset.targetTab, btn.dataset.filter);
      };
    });
    const lb = container.querySelector('#lateBanner');
    if (lb) lb.onclick = () => showPanel('late');
    function showPanel(kind) {
      const hp = container.querySelector('#hp');
      const nm = x => (S.lang === 'ar' ? x.name_ar : x.name_fr);
      const lab = x => `${nm(x)} · ${x.gsm} g · ${Number(x.width_cm)}×${Number(x.length_cm)}`;
      const ordRow = o => `<div class="row"><span><b>${esc(oTitle(o))}</b><br><small style="color:var(--mute)">${esc(o.order_number || '')} · ${esc(cName[o.customer_id] || '')} · ${esc(String(o.delivered_at || o.due_date || o.created_at || '').slice(0, 10))}</small></span><span class="badge">${esc(t('st')[normalizeStatus(o.status)] || o.status)}</span></div>`;
      let title = '', rows = '';
      if (kind === 'low') {
        title = t('h_low');
        rows = lowItems.map(x => `<div class="row"><span><b>${esc(lab(x))}</b><br><small style="color:var(--mute)">${Number(x.sheets_on_hand).toLocaleString('fr-FR')} ${t('h_sheets')} · ${t('h_min')}: ${Number(x.min_sheets).toLocaleString('fr-FR')}</small></span><button class="btn out" data-add="${x.id}" style="min-height:40px;padding:0 10px">${t('h_add')}</button></div>`).join('');
      } else if (kind === 'late') {
        title = t('h_late');
        rows = lateOrders.map(o => {
          const days = Math.max(1, Math.round((new Date(todayStr) - new Date(String(o.due_date).slice(0, 10))) / 86400000));
          return `<div class="row"><span><b>${esc(oTitle(o))}</b><br><small style="color:var(--mute)">${esc(o.order_number || '')}${hideCus ? '' : ' · ' + esc(cName[o.customer_id] || '')} · ${esc(String(o.due_date).slice(0, 10))}</small></span><span class="badge late">${days} ${esc(t('h_days'))}</span></div>`;
        }).join('');
      } else if (kind === 'prod') { title = t('h_inprod'); rows = prodOrders.map(ordRow).join(''); }
      else { title = t('h_done'); rows = doneOrders.map(ordRow).join(''); }
      hp.innerHTML = `<section class="card"><div class="row" style="border:0"><h2>${esc(title)}</h2><button class="btn out" id="hx" style="min-height:40px;padding:0 10px">${t('h_close')}</button></div>${rows || `<div class="muted">${t('h_empty')}</div>`}</section>`;
      hp.querySelector('#hx').onclick = () => (hp.innerHTML = '');
      hp.querySelectorAll('[data-add]').forEach(b => (b.onclick = async () => {
        const mod = await import(`./paperadd.js?v=${Date.now()}`);
        await mod.render(container, () => render(container), b.dataset.add);
      }));
      hp.scrollIntoView({ behavior: 'smooth' });
    }
  } catch (err) {
    console.error('Home render error:', err);
    container.innerHTML = `<div class="err">${esc(t('err'))}: ${esc(err?.message || '')}</div>`;
  }
}
