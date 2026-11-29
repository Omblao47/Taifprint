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
  S.tab = tabName;
  S.homeFilter = filterKey;
  const navBtn = document.querySelector(`.nav button[data-tab="${tabName}"]`);
  if (navBtn) {
    navBtn.click();
  } else {
    const main = document.querySelector('#main');
    if (main) {
      import(`./${tabName}.js?v=${Date.now()}`)
        .then(mod => mod.render(main))
        .catch(() => {
          main.innerHTML = `<div class="muted">${esc(t('soon'))}</div>`;
        });
    }
  }
}

export async function render(container) {
  container.innerHTML = `<div class="muted">${esc(t('loading'))}</div>`;

  try {
    let fiches = [];

    // محاولة جلب البيانات بأمان مع معالجة أي اختلاف محتمل في الأعمدة
    const res1 = await sb
      .from('fiche_de_suivi')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (!res1.error && Array.isArray(res1.data)) {
      fiches = res1.data;
    } else {
      const res2 = await sb.from('fiche_de_suivi').select('*').limit(100);
      if (res2.error) throw res2.error;
      fiches = res2.data || [];
    }

    const branchId = S.profile?.branch_id || null;
    if (branchId && fiches.some(r => r.branch_id)) {
      const filteredByBranch = fiches.filter(r => !r.branch_id || r.branch_id === branchId);
      if (filteredByBranch.length > 0) {
        fiches = filteredByBranch;
      }
    }

    const todayStr = new Date().toISOString().slice(0, 10);

    const newCount = fiches.filter(r => {
      const st = String(r.status || '').toLowerCase();
      return !st || ['received', 'quoted', 'design', 'awaiting_approval', 'approved', 'nouvelle'].includes(st);
    }).length;

    const inProdCount = fiches.filter(r => {
      const st = String(r.status || '').toLowerCase();
      return st === 'production' || st === 'en_production' || Boolean(r.prep_ctp || r.poste1_operateur);
    }).length;

    const lateCount = fiches.filter(r => {
      const st = String(r.status || '').toLowerCase();
      const notDone = !['ready', 'delivered', 'cancelled', 'livree', 'annulee'].includes(st);
      const due = r.date_livraison ? String(r.date_livraison).slice(0, 10) : '';
      return notDone && due && due < todayStr;
    }).length;

    let lowStockCount = 0;
    try {
      const { data: mats, error: matErr } = await sb.from('materials').select('*').limit(200);
      if (!matErr && Array.isArray(mats) && mats.length > 0) {
        const { data: bals } = await sb.from('stock_balances').select('*').limit(200);
        const balMap = new Map((bals || []).map(b => [b.material_id, Number(b.available_sheets ?? 0)]));
        lowStockCount = mats.filter(m => {
          if (m.active === false) return false;
          const minS = Number(m.min_stock_sheets ?? 0);
          const avail = balMap.get(m.id) ?? 0;
          return minS > 0 && avail <= minS;
        }).length;
      }
    } catch (_) {
      lowStockCount = 0;
    }

    const cards = [
      { key: 'newOrders', label: t('newOrders'), count: newCount, targetTab: 'orders', filter: 'new', accent: 'var(--cyan)' },
      { key: 'inProd', label: t('inProd'), count: inProdCount, targetTab: 'production', filter: 'in_prod', accent: 'var(--magenta)' },
      { key: 'late', label: t('late'), count: lateCount, targetTab: 'orders', filter: 'late', accent: 'var(--yellow)' },
      { key: 'lowStock', label: t('lowStock'), count: lowStockCount, targetTab: 'stock', filter: 'low_stock', accent: 'var(--cyan)' }
    ];

    const latestRows = fiches.slice(0, 6).map(item => {
      const stKey = String(item.status || 'received').toLowerCase();
      const stLabel = t('st')[stKey] || item.status || t('st').received;
      const due = item.date_livraison ? String(item.date_livraison).slice(0, 10) : '';
      const isLate = !['ready', 'delivered', 'cancelled'].includes(stKey) && due && due < todayStr;

      return `
        <div class="row">
          <div>
            <strong>${esc(item.numero_fiche || '—')}</strong> · ${esc(item.client || '')}
            <div style="font-size:16px;font-weight:600;">${esc(item.designation || '')}</div>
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
