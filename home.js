import { sb, S, t, esc, addText } from './core.js';

addText({
  ar: {
    backHome: 'العودة إلى الرئيسية'
  },
  fr: {
    backHome: "Retour à l'accueil"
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
    const orders = await safeSelectAll('orders');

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

    const lateCount = unified.filter(r => {
      const notDone = !['ready', 'delivered', 'cancelled'].includes(r.status);
      const due = r.dueDate ? String(r.dueDate).slice(0, 10) : '';
      return notDone && due && due < todayStr;
    }).length;

    let lowStockCount = 0;
    const mats = await safeSelectAll('materials');
    if (mats.length > 0) {
      const bals = await safeSelectAll('stock_balances');
      const balMap = new Map(
        bals.map(b => [b.material_id, Number(b.available_sheets ?? b.qty_sheets ?? b.quantity ?? 0)])
      );
      lowStockCount = mats.filter(m => {
        if (m.active === false) return false;
        const minS = Number(m.min_stock_sheets ?? m.min_stock ?? 0);
        const avail = balMap.get(m.id) ?? Number(m.stock_sheets ?? m.available_sheets ?? 0);
        return minS > 0 && avail <= minS;
      }).length;
    }

    const cards = [
      { key: 'newOrders', label: t('newOrders'), count: newCount, targetTab: 'orders', filter: 'new', accent: 'var(--cyan)' },
      { key: 'inProd', label: t('inProd'), count: inProdCount, targetTab: 'production', filter: 'in_prod', accent: 'var(--magenta)' },
      { key: 'late', label: t('late'), count: lateCount, targetTab: 'orders', filter: 'late', accent: 'var(--yellow)' },
      { key: 'lowStock', label: t('lowStock'), count: lowStockCount, targetTab: 'stock', filter: 'low_stock', accent: 'var(--cyan)' }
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
      <div class="grid">
        ${cards.map(c => `
          <button
            type="button"
            class="card home-kpi-btn"
            data-target-tab="${esc(c.targetTab)}"
            data-filter="${esc(c.filter)}"
            style="text-align:inherit;cursor:pointer;border-top:4px solid ${c.accent};transition:transform .15s ease,box-shadow .15s ease;"
          >
            <small>${esc(c.label)}</small>
            <div class="num">${esc(c.count)}</div>
          </button>
        `).join('')}
      </div>

      <section class="card">
        <h2>${esc(t('latest'))}</h2>
        ${latestRows || `<div class="muted">${esc(t('none'))}</div>`}
      </section>
    `;

    container.querySelectorAll('.home-kpi-btn').forEach(btn => {
      btn.onmouseenter = () => { btn.style.transform = 'translateY(-2px)'; };
      btn.onmouseleave = () => { btn.style.transform = ''; };
      btn.onclick = () => {
        navigateTo(btn.dataset.targetTab, btn.dataset.filter);
      };
    });
  } catch (err) {
    console.error('Home render error:', err);
    container.innerHTML = `<div class="err">${esc(t('err'))}: ${esc(err?.message || '')}</div>`;
  }
}
