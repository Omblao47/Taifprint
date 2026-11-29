import { sb, S, t, esc, addText } from './core.js';

addText({
  ar: {
    backHome: 'العودة إلى الرئيسية',
    filterNew: 'تصفية: طلبات جديدة',
    filterLate: 'تصفية: طلبات متأخرة',
    filterLow: 'تصفية: مواد منخفضة فقط',
    allView: 'عرض الكل'
  },
  fr: {
    backHome: "Retour à l'accueil",
    filterNew: 'Filtre : Nouvelles commandes',
    filterLate: 'Filtre : Commandes en retard',
    filterLow: 'Filtre : Stock bas uniquement',
    allView: 'Tout afficher'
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
    const branchId = S.profile?.branch_id || null;

    // جلب الطلبيات من fiche_de_suivi
    let ficheQuery = sb
      .from('fiche_de_suivi')
      .select('id, numero_fiche, client, designation, date_livraison, status, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (branchId) {
      ficheQuery = ficheQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }

    const { data: fiches = [], error: ficheErr } = await ficheQuery;
    if (ficheErr) throw ficheErr;

    const todayStr = new Date().toISOString().slice(0, 10);

    const newCount = fiches.filter(r =>
      ['received', 'quoted', 'design', 'awaiting_approval', 'approved', ''].includes(String(r.status || '').toLowerCase())
    ).length;

    const inProdCount = fiches.filter(r =>
      String(r.status || '').toLowerCase() === 'production'
    ).length;

    const lateCount = fiches.filter(r => {
      const st = String(r.status || '').toLowerCase();
      const notDone = !['ready', 'delivered', 'cancelled'].includes(st);
      return notDone && r.date_livraison && String(r.date_livraison).slice(0, 10) < todayStr;
    }).length;

    // جلب المواد منخفضة المخزون إن وجد جدول stock_balances / materials
    let lowStockCount = 0;
    try {
      let matQuery = sb.from('materials').select('id, min_stock_sheets, active').eq('active', true);
      if (branchId) matQuery = matQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
      const { data: mats } = await matQuery;

      if (Array.isArray(mats) && mats.length > 0) {
        let balQuery = sb.from('stock_balances').select('material_id, available_sheets');
        if (branchId) balQuery = balQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
        const { data: bals } = await balQuery;

        const balMap = new Map((bals || []).map(b => [b.material_id, Number(b.available_sheets || 0)]));
        lowStockCount = mats.filter(m => {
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
      const isLate =
        !['ready', 'delivered', 'cancelled'].includes(stKey) &&
        item.date_livraison &&
        String(item.date_livraison).slice(0, 10) < todayStr;

      return `
        <div class="row">
          <div>
            <strong>${esc(item.numero_fiche || '—')}</strong> · ${esc(item.client || '')}
            <div style="font-size:15px;font-weight:600;">${esc(item.designation || '')}</div>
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
    console.error(err);
    container.innerHTML = `<div class="err">${esc(t('err'))}</div>`;
  }
}
