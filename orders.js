import { sb, S, t, $, esc, addText } from './core.js';
import { waBtn, waIcon } from './waicon.js';
import { askPending } from './jobtype.js';
addText({
ar:{o_orders:'الطلبات',o_share:'مشاركة واتساب',o_customers:'الزبائن',o_archive:'الأرشيف',o_edit:'تعديل',o_search:'ابحث بالاسم أو الرقم أو الهاتف',o_new:'طلبية جديدة',o_newc:'زبون جديد',o_name:'الاسم',o_phone:'الهاتف',o_addr:'العنوان',o_ind:'فرد',o_co:'شركة',o_save:'حفظ',o_cancel:'إلغاء',o_deposit:'العربون',o_rest:'المتبقي',o_noc:'لا يوجد زبائن بعد',o_due:'التسليم',o_cur:'د.ج',o_req:'الاسم مطلوب',a_all:'الكل',a_perm:'دائم',a_temp:'مؤقت',a_unset:'غير محدد',a_reorder:'تكرار العملية',a_date:'تاريخ التسليم الجديد',a_done:'تم إنشاء الطلبية',a_none:'الأرشيف فارغ',a_hist:'طلبيات الزبون',a_ok:'تأكيد',a_del:'حذف',a_delq:'حذف هذه الطلبية نهائياً مع كل ما يخصها؟',a_yes:'نعم، احذف'},
fr:{o_orders:'Commandes',o_share:'Partager WhatsApp',o_customers:'Clients',o_archive:'Archive',o_edit:'Modifier',o_search:'Rechercher par nom, numéro ou téléphone',o_new:'Nouvelle commande',o_newc:'Nouveau client',o_name:'Nom',o_phone:'Téléphone',o_addr:'Adresse',o_ind:'Particulier',o_co:'Entreprise',o_save:'Enregistrer',o_cancel:'Annuler',o_deposit:'Acompte',o_rest:'Reste',o_noc:'Aucun client',o_due:'Livraison',o_cur:'DA',o_req:'Le nom est requis',a_all:'Tout',a_perm:'Permanent',a_temp:'Temporaire',a_unset:'Non défini',a_reorder:'Répéter la commande',a_date:'Nouvelle date de livraison',a_done:'Commande créée',a_none:'Archive vide',a_hist:'Commandes du client',a_ok:'Confirmer',a_del:'Supprimer',a_delq:'Supprimer définitivement cette commande et tout ce qui la concerne ?',a_yes:'Oui, supprimer'}});

let tab = 'orders', q = '', msg = '';
const money = n => Number(n || 0).toLocaleString('fr-FR');

const inChunks = async (table, sel, col, ids, order) => {
  const out = [];
  for (let i = 0; i < ids.length; i += 60) {
    let q = sb.from(table).select(sel).in(col, ids.slice(i, i + 60));
    if (order) q = q.order(order);
    out.push(q);
  }
  const rs = await Promise.all(out);
  for (const r of rs) if (r.error) throw r.error;
  return rs.flatMap(r => r.data || []);
};

export async function render(m) {
  await askPending();
  const role = S.profile.role, bid = S.profile.branch_id;
  const can = ['manager', 'production_manager', 'sales'].includes(role), mgr = role === 'manager', hide = role === 'production_manager';
  const canEditC = ['manager', 'sales'].includes(role);
  const R = await Promise.all([
    sb.from('orders').select('*').eq('hidden', false).order('created_at', { ascending: false }).limit(300),
    sb.from('customers').select('id,customer_code,name,phone,address,customer_type').order('name')
  ]);
  for (const r of R) if (r.error) throw r.error;
  const [orders, customers] = R.map(r => r.data || []);
  const items = await inChunks('order_items', 'id,order_id,line_no,product_name,quantity', 'order_id', orders.map(o => o.id));
  const stgs = await inChunks('order_item_stages', 'order_item_id,status,done_quantity', 'order_item_id', items.map(i => i.id));
  const pctOf = oid => {
    let n = 0, sum = 0;
    for (const i of items.filter(x => x.order_id === oid)) for (const x of stgs.filter(y => y.order_item_id === i.id && y.status !== 'skipped')) { n++; if (x.status === 'completed') sum += 1; else if (Number(x.done_quantity) > 0 && Number(i.quantity) > 0) sum += Math.min(0.99, Number(x.done_quantity) / Number(i.quantity)); }
    return n ? Math.round(sum / n * 100) : 0;
  };
  const cus = Object.fromEntries(customers.map(x => [x.id, x]));
  const names = {};
  items.sort((a, b) => a.line_no - b.line_no).forEach(i => (names[i.order_id] ||= []).push(i.product_name));
  const title = o => (names[o.id] || []).join(' + ') || o.description || o.order_number;
  const today = new Date().toISOString().slice(0, 10);
  const isArch = o => ['delivered', 'cancelled'].includes(o.status);

  const orderCard = o => {
    const late = o.due_date && o.due_date < today;
    return `<div class="card"><div class="row"><b>${esc(title(o))}</b><span class="badge ${late ? 'late' : ''}">${esc(t('st')[o.status] || o.status)}</span></div>
    ${o.released ? `<small>🏭 ${S.lang === 'ar' ? 'في الإنتاج' : 'En production'}</small>` : ''}
    <div style="display:flex;align-items:center;gap:10px"><div style="flex:1;height:8px;background:#E3E8F0;border-radius:4px"><div style="width:${pctOf(o.id)}%;height:8px;background:var(--green);border-radius:4px"></div></div><b>${pctOf(o.id)}%</b></div>
    ${hide ? '' : `<div><small style="color:var(--mute)">${esc(o.order_number)} · ${esc(cus[o.customer_id]?.name || '')}</small></div>`}
    <small>${t('o_due')}: ${esc(o.due_date || '—')}${hide ? '' : ` · ${t('o_deposit')}: ${money(o.deposit_amount)} · ${t('o_rest')}: ${money(o.total_amount - o.deposit_amount)} ${t('o_cur')}`}</small>
    ${can ? `<button class="btn out" data-rep="${o.id}" style="min-height:48px">${t('a_reorder')}</button>` : ''}
    ${mgr ? `${waBtn(`data-share="${o.id}" data-st="${o.status}"`, '', 48)}` : ''}
    ${mgr ? `<button class="btn out" data-del="${o.id}" style="min-height:40px">${t('a_del')}</button>` : ''}</div>`;
  };
  const list = () => {
    const ql = q.trim().toLowerCase();
    if (tab === 'orders') {
      const rows = orders.filter(o => !isArch(o) && (!ql || `${title(o)} ${o.order_number} ${cus[o.customer_id]?.name || ''}`.toLowerCase().includes(ql))).map(orderCard).join('');
      return (can ? `<button class="btn" data-act="neworder">${t('o_new')}</button>` : '') + (rows || `<div class="muted">${t('none')}</div>`);
    }
    if (tab === 'edit') {
      const rows = orders.filter(x => !ql || `${title(x)} ${x.order_number} ${cus[x.customer_id]?.name || ''}`.toLowerCase().includes(ql)).map(x => `<div class="card f"><div class="row" style="border:0;padding:0"><b>${esc(title(x))}</b><span class="badge ${isArch(x) ? '' : ''}">${esc(t('st')[x.status] || x.status)}</span></div>
        <small style="color:var(--mute)">${esc(x.order_number)} · ${esc(cus[x.customer_id]?.name || '')} · ${esc(x.due_date || '—')}</small><button class="btn" data-edit="${x.id}">${t('o_edit')}</button></div>`).join('');
      return rows || `<div class="muted">${t('none')}</div>`;
    }
    const rows = customers.filter(c => !ql || `${c.name} ${c.phone || ''} ${c.customer_code}`.toLowerCase().includes(ql)).map(c => {
      const os = orders.filter(o => o.customer_id === c.id);
      return `<details class="card"><summary style="cursor:pointer;list-style:none"><div class="row" style="border:0;padding:0"><b>${esc(c.name)}</b><span class="badge">${esc(c.customer_code)}</span></div><small>${esc(c.phone || '')} ${esc(c.address || '')}</small></summary>
      ${canEditC ? `<button class="btn out" data-ce="${c.id}" style="min-height:44px;margin:8px 0">✏ ${t('o_edit')}</button>` : ''}
      ${os.map(o => `<div class="row"><span>${esc(title(o))}<br><small style="color:var(--mute)">${esc(o.order_number)}</small></span><span class="badge">${esc(t('st')[o.status] || o.status)}</span></div>`).join('') || `<div class="muted">${t('none')}</div>`}</details>`;
    }).join('');
    return (can ? `<button class="btn" data-act="newcustomer">${t('o_newc')}</button>` : '') + (rows || `<div class="muted">${t('o_noc')}</div>`);
  };

  const wire = () => {
    document.querySelectorAll('[data-act]').forEach(b => (b.onclick = () => (b.dataset.act === 'neworder' ? newOrder() : custForm())));
    document.querySelectorAll('[data-edit]').forEach(b => (b.onclick = () => editOrder(b.dataset.edit)));
    document.querySelectorAll('[data-ce]').forEach(b => (b.onclick = () => custEdit(cus[b.dataset.ce])));
    document.querySelectorAll('[data-rep]').forEach(b => (b.onclick = async () => {
      const x = orders.find(z => z.id === b.dataset.rep);
      const mod = await import(`./reorder.js?v=${Date.now()}`);
      mod.repeatDialog(x, title(x), mm => { msg = mm; render(m); });
    }));
    document.querySelectorAll('[data-share]').forEach(b => (b.onclick = async () => {
      const mod = await import(`./share.js?v=${Date.now()}`);
      mod.shareDialog(b.dataset.share, b.dataset.st === 'ready' ? 'ready' : 'new');
    }));
    document.querySelectorAll('[data-del]').forEach(b => (b.onclick = () => del(orders.find(x => x.id === b.dataset.del))));
  };
  const draw = () => {
    const seg = (k, l) => `<button class="btn ${tab === k ? '' : 'out'}" data-seg="${k}">${l}</button>`;
    m.innerHTML = `<div class="grid" style="grid-template-columns:repeat(${mgr ? 3 : 2},1fr)">${seg('orders', t('o_orders'))}${seg('customers', t('o_customers'))}${mgr ? seg('edit', t('o_edit')) : ''}</div>
    ${msg ? `<div class="card" role="status">${esc(msg)}</div>` : ''}
    <div class="f"><input id="oq" type="search" placeholder="${t('o_search')}" value="${esc(q)}"></div><div id="ol" class="f">${list()}</div>`;
    msg = '';
    document.querySelectorAll('[data-seg]').forEach(b => (b.onclick = () => { tab = b.dataset.seg; draw(); }));
    $('#oq').oninput = e => { q = e.target.value; $('#ol').innerHTML = list(); wire(); };
    wire();
  };

  async function editOrder(id) {
    try {
      const mod = await import(`./orderedit.js?v=${Date.now()}`);
      await mod.render(m, () => render(m), id);
    } catch (e) { console.error(e); $('#ol').insertAdjacentHTML('afterbegin', `<div class="err">${t('err')}: ${esc(e.message || e)}</div>`); }
  }

  async function newOrder() {
    try {
      const mod = await import(`./neworder.js?v=${Date.now()}`);
      await mod.render(m, () => render(m));
    } catch (e) {
      console.error(e);
      $('#ol').insertAdjacentHTML('afterbegin', `<div class="err" style="direction:ltr;text-align:left">neworder: ${esc(e.message || e)}</div>`);
    }
  }

  function del(o) {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:60;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:420px"><b>${esc(title(o))}</b><div>${t('a_delq')}</div>
    <div class="err" id="de" role="alert"></div><button class="btn" id="dy" style="background:var(--red)">${t('a_yes')}</button><button class="btn out" id="dc">${t('o_cancel')}</button></div>`;
    document.body.appendChild(d);
    d.querySelector('#dc').onclick = () => d.remove();
    d.querySelector('#dy').onclick = async () => {
      const btn = d.querySelector('#dy');
      btn.disabled = true;
      try {
        const p = await sb.from('payments').delete().eq('order_id', o.id);
        if (p.error) throw p.error;
        const r = await sb.from('orders').delete().eq('id', o.id);
        if (r.error) throw r.error;
        d.remove();
        render(m);
      } catch (e) { console.error(e); d.querySelector('#de').textContent = t('err') + ': ' + (e.message || e); btn.disabled = false; }
    };
  }

  function custEdit(c) {
    if (!c) return;
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:60;padding:16px;overflow:auto';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:420px"><b>${esc(c.customer_code || '')}</b>
    <input id="en" placeholder="${t('o_name')}" value="${esc(c.name || '')}">
    <select id="et" aria-label="type"><option value="individual" ${c.customer_type === 'company' ? '' : 'selected'}>${t('o_ind')}</option><option value="company" ${c.customer_type === 'company' ? 'selected' : ''}>${t('o_co')}</option></select>
    <input id="ep" type="tel" placeholder="${t('o_phone')}" value="${esc(c.phone || '')}">
    <input id="ea" placeholder="${t('o_addr')}" value="${esc(c.address || '')}">
    <small style="color:var(--mute)">${S.lang === 'ar' ? 'كل طلبيات الزبون تبقى في الأرشيف كما هي، ويتغير الاسم والبيانات فقط.' : 'Toutes les commandes du client restent dans l’archive ; seules les données changent.'}</small>
    <div class="err" id="ee" role="alert"></div><button class="btn" id="es">${t('o_save')}</button><button class="btn out" id="ec">${t('o_cancel')}</button></div>`;
    document.body.appendChild(d);
    d.querySelector('#ec').onclick = () => d.remove();
    d.querySelector('#es').onclick = async () => {
      const name = d.querySelector('#en').value.trim();
      if (!name) return (d.querySelector('#ee').textContent = t('o_req'));
      const btn = d.querySelector('#es');
      btn.disabled = true;
      const { data, error } = await sb.from('customers').update({ name, customer_type: d.querySelector('#et').value, phone: d.querySelector('#ep').value.trim() || null, address: d.querySelector('#ea').value.trim() || null }).eq('id', c.id).select('id');
      if (error || !(data && data.length)) {
        d.querySelector('#ee').textContent = error ? t('err') + ': ' + error.message : (S.lang === 'ar' ? 'لم يُحفظ التعديل: لا توجد صلاحية على جدول الزبائن' : 'Modification non enregistrée : droits insuffisants');
        btn.disabled = false;
        return;
      }
      d.remove();
      tab = 'customers';
      msg = S.lang === 'ar' ? 'تم حفظ بيانات الزبون' : 'Client enregistré';
      render(m);
    };
  }

  function custForm() {
    m.innerHTML = `<h2>${t('o_newc')}</h2><div class="f">
    <input id="cn" placeholder="${t('o_name')}" required>
    <select id="ct" aria-label="type"><option value="individual">${t('o_ind')}</option><option value="company">${t('o_co')}</option></select>
    <input id="cp" type="tel" placeholder="${t('o_phone')}">
    <input id="ca" placeholder="${t('o_addr')}">
    <div class="err" id="ce" role="alert"></div>
    <button class="btn" id="cs">${t('o_save')}</button><button class="btn out" id="cc">${t('o_cancel')}</button></div>`;
    $('#cc').onclick = () => render(m);
    $('#cs').onclick = async () => {
      const name = $('#cn').value.trim();
      if (!name) return ($('#ce').textContent = t('o_req'));
      const { error } = await sb.from('customers').insert({ branch_id: bid, name, customer_type: $('#ct').value, phone: $('#cp').value.trim() || null, address: $('#ca').value.trim() || null });
      if (error) return ($('#ce').textContent = t('err') + ': ' + error.message);
      tab = 'customers';
      render(m);
    };
  }
  draw();
}
