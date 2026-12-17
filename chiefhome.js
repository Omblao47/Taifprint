// الصفحة الرئيسية لمسؤول الإنتاج (تطبيق «طيف للإنتاج»)
// تنبيه المتأخرة + عدادات سريعة + أزرار كبيرة للأقسام. لا تظهر أسماء الزبائن.
import { sb, S, t, esc, addText } from './core.js';

addText({
  ar: {
    ch_workshop: 'في الورشة', ch_inprod: 'قيد الإنتاج', ch_ready: 'جاهزة للتسليم', ch_late: 'متأخرة', ch_low: 'مخزون منخفض',
    ch_lateBanner: 'طلبية متأخرة عن موعد التسليم', ch_lateTitle: 'الطلبيات المتأخرة', ch_readyTitle: 'جاهزة للتسليم',
    ch_days: 'يوم تأخير', ch_close: 'إغلاق', ch_empty: 'لا شيء هنا', ch_goProd: 'الإنتاج', ch_goStock: 'المخزون',
    ch_goProdSub: 'المراحل والطباعة والكميات', ch_goStockSub: 'الورق والأفلام وإضافة كمية'
  },
  fr: {
    ch_workshop: 'En atelier', ch_inprod: 'En production', ch_ready: 'Prêtes à livrer', ch_late: 'En retard', ch_low: 'Stock bas',
    ch_lateBanner: 'commande(s) en retard', ch_lateTitle: 'Commandes en retard', ch_readyTitle: 'Prêtes à livrer',
    ch_days: 'jours de retard', ch_close: 'Fermer', ch_empty: 'Rien ici', ch_goProd: 'Production', ch_goStock: 'Stock',
    ch_goProdSub: 'Étapes, impression, quantités', ch_goStockSub: 'Papier, films, ajouter'
  }
});

function go(tabName) {
  import('./app.js').then(app => app.openTab(tabName, '')).catch(() => {});
}

export async function render(m) {
  m.innerHTML = `<div class="muted">${esc(t('loading'))}</div>`;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const [or, pv] = await Promise.all([
      sb.from('orders').select('id,order_number,status,due_date,description').eq('hidden', false).eq('released', true).not('status', 'in', '(delivered,cancelled)'),
      sb.from('paper_stock_view').select('id,sheets_on_hand,is_low').eq('active', true)
    ]);
    const orders = or.data || [];
    const ids = orders.map(o => o.id);
    const oi = ids.length ? await sb.from('order_items').select('order_id,line_no,product_name').in('order_id', ids) : { data: [] };
    const names = {};
    (oi.data || []).sort((a, b) => a.line_no - b.line_no).forEach(x => (names[x.order_id] ||= []).push(x.product_name));
    const title = o => (names[o.id] || []).join(' + ') || o.description || o.order_number || '';

    const ready = orders.filter(o => o.status === 'ready');
    const inProd = orders.filter(o => o.status === 'production');
    const workshop = orders.filter(o => o.status !== 'ready');
    const late = orders
      .filter(o => o.status !== 'ready' && o.due_date && String(o.due_date).slice(0, 10) < today)
      .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)));
    const low = (pv.data || []).filter(x => x.is_low || x.sheets_on_hand < 0).length;

    const kpi = (key, label, n, color, alert = false) => `
      <button type="button" class="card ch-kpi" data-k="${key}" style="text-align:inherit;cursor:pointer;border-top:4px solid ${color};${alert ? 'background:#FDECEA;border:2px solid #D32F2F;' : ''}">
        <small>${esc(label)}</small>
        <div class="num" ${alert ? 'style="color:#D32F2F"' : ''}>${n}</div>
      </button>`;

    const bigBtn = (key, label, sub, color, icon) => `
      <button type="button" class="ch-big" data-go="${key}" style="width:100%;display:flex;align-items:center;gap:16px;padding:20px 18px;border:0;border-radius:20px;background:${color};color:#fff;cursor:pointer;box-shadow:var(--shadow-md);text-align:start">
        <span style="font-size:34px;line-height:1">${icon}</span>
        <span style="display:flex;flex-direction:column;gap:2px">
          <span style="font-size:24px;font-weight:800">${esc(label)}</span>
          <span style="font-size:15px;font-weight:600;opacity:.9">${esc(sub)}</span>
        </span>
      </button>`;

    m.innerHTML = `
      <style>@keyframes chlp{0%,100%{box-shadow:0 0 0 0 rgba(211,47,47,.45)}50%{box-shadow:0 0 0 8px rgba(211,47,47,0)}}.ch-big:active,.ch-kpi:active{transform:scale(.98)}</style>
      ${late.length ? `<button type="button" id="chLate" class="card" style="width:100%;text-align:inherit;cursor:pointer;background:#FDECEA;border:2px solid #D32F2F;color:#B71C1C;font-weight:800;font-size:19px;animation:chlp 1.6s infinite">⚠ ${late.length} ${esc(t('ch_lateBanner'))}</button>` : ''}
      ${bigBtn('production', t('ch_goProd'), t('ch_goProdSub'), '#E6007E', '⚙')}
      ${bigBtn('stock', t('ch_goStock'), t('ch_goStockSub'), '#16A34A', '📦')}
      <div class="grid">
        ${kpi('workshop', t('ch_workshop'), workshop.length, 'var(--cyan)')}
        ${kpi('inprod', t('ch_inprod'), inProd.length, 'var(--magenta)')}
        ${kpi('ready', t('ch_ready'), ready.length, '#16A34A')}
        ${kpi('late', t('ch_late'), late.length, 'var(--yellow)', late.length > 0)}
        ${kpi('low', t('ch_low'), low, 'var(--yellow)')}
      </div>
      <div id="chPanel"></div>`;

    const panel = kind => {
      const hp = m.querySelector('#chPanel');
      const list = kind === 'late' ? late : ready;
      const rows = list.map(o => {
        const due = String(o.due_date || '').slice(0, 10);
        const days = Math.max(1, Math.round((new Date(today) - new Date(due)) / 86400000));
        const badge = kind === 'late' ? `<span class="badge late">${days} ${esc(t('ch_days'))}</span>` : `<span class="badge">${esc(t('st').ready)}</span>`;
        return `<div class="row"><span><b>${esc(title(o))}</b><br><small style="color:var(--mute)">${esc(o.order_number || '')}${due ? ' · ' + esc(due) : ''}</small></span>${badge}</div>`;
      }).join('');
      hp.innerHTML = `<section class="card"><div class="row" style="border:0"><h2>${esc(t(kind === 'late' ? 'ch_lateTitle' : 'ch_readyTitle'))}</h2><button class="btn out" id="chX" style="min-height:40px;padding:0 10px">${esc(t('ch_close'))}</button></div>${rows || `<div class="muted">${esc(t('ch_empty'))}</div>`}</section>`;
      hp.querySelector('#chX').onclick = () => (hp.innerHTML = '');
      hp.scrollIntoView({ behavior: 'smooth' });
    };

    m.querySelectorAll('[data-go]').forEach(b => (b.onclick = () => go(b.dataset.go)));
    m.querySelectorAll('.ch-kpi').forEach(b => (b.onclick = () => {
      const k = b.dataset.k;
      if (k === 'late' || k === 'ready') return panel(k);
      if (k === 'low') return go('stock');
      go('production');
    }));
    const lb = m.querySelector('#chLate');
    if (lb) lb.onclick = () => panel('late');
  } catch (err) {
    console.error(err);
    m.innerHTML = `<div class="err">${esc(t('err'))}: ${esc(err?.message || '')}</div>`;
  }
}
