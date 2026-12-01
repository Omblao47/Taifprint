import { sb, S, t, $, esc, addText } from './core.js';
addText({
ar:{c_back:'رجوع',c_start:'بدء جرد جديد',c_open:'جرد مفتوح',c_sys:'الرصيد المسجّل',c_act:'الكمية الفعلية',c_diff:'الفارق',c_reason:'سبب الفارق (إلزامي)',c_save:'حفظ السطر',c_saved:'محفوظ',c_confirm:'تأكيد الجرد وتسوية الأرصدة',c_hist:'سجل الجرد',c_no_hist:'لا توجد عمليات جرد مؤكَّدة',c_by:'المسؤول',c_noitems:'لا توجد أصناف ورق',c_reasonreq:'اكتب سبب الفارق',c_num:'اكتب كمية صحيحة (0 أو أكثر)',c_nolines:'احفظ سطراً واحداً على الأقل قبل التأكيد'},
fr:{c_back:'Retour',c_start:'Nouvel inventaire',c_open:'Inventaire ouvert',c_sys:'Stock enregistré',c_act:'Quantité réelle',c_diff:'Écart',c_reason:'Motif de l’écart (obligatoire)',c_save:'Enregistrer la ligne',c_saved:'Enregistré',c_confirm:'Confirmer l’inventaire et ajuster les stocks',c_hist:'Historique des inventaires',c_no_hist:'Aucun inventaire confirmé',c_by:'Responsable',c_noitems:'Aucun article de papier',c_reasonreq:'Indiquez le motif de l’écart',c_num:'Saisissez une quantité valide (0 ou plus)',c_nolines:'Enregistrez au moins une ligne avant de confirmer'}});

const nf = n => Number(n || 0).toLocaleString('fr-FR');

export async function render(m, back) {
  const R = await Promise.all([
    sb.from('paper_stock_view').select('id,name_ar,name_fr,gsm,width_cm,length_cm,sheets_on_hand').eq('active', true).order('name_ar').order('gsm'),
    sb.from('paper_counts').select('id,count_date,status,confirmed_by,confirmed_at,created_at').order('created_at', { ascending: false }).limit(11),
    sb.from('profiles').select('user_id,full_name')
  ]);
  for (const r of R) if (r.error) throw r.error;
  const [items, counts, profs] = R.map(r => r.data || []);
  const who = Object.fromEntries(profs.map(p => [p.user_id, p.full_name]));
  const open = counts.find(c => c.status === 'open');
  const done = counts.filter(c => c.status === 'confirmed').slice(0, 10);
  const ids = counts.map(c => c.id);
  const lr = ids.length ? await sb.from('paper_count_lines').select('count_id,paper_item_id,system_sheets,counted_sheets,difference,reason').in('count_id', ids) : { data: [] };
  if (lr.error) throw lr.error;
  const lines = lr.data || [];
  const itemBy = Object.fromEntries(items.map(i => [i.id, i]));
  const label = i => `${S.lang === 'ar' ? i.name_ar : i.name_fr} · ${i.gsm} g · ${Number(i.width_cm)}×${Number(i.length_cm)}`;
  const sign = n => (n > 0 ? '+' : '') + nf(n);

  const openView = () => {
    const mine = Object.fromEntries(lines.filter(l => l.count_id === open.id).map(l => [l.paper_item_id, l]));
    return `<div class="card"><b>${t('c_open')}</b> · ${esc(open.count_date)}</div>
    ${items.map(i => {
      const l = mine[i.id], diff = l ? l.counted_sheets - i.sheets_on_hand : 0;
      return `<div class="card f" data-it="${i.id}"><b>${esc(label(i))}</b>
      <small>${t('c_sys')}: <b>${nf(i.sheets_on_hand)}</b>${l ? ` · <span class="badge">${t('c_saved')}</span>` : ''}</small>
      <input name="q" type="number" inputmode="numeric" min="0" step="1" placeholder="${t('c_act')}" value="${l ? l.counted_sheets : ''}">
      <div class="row" style="border:0;padding:0"><span>${t('c_diff')}</span><b class="df" style="color:${diff < 0 ? 'var(--red)' : diff > 0 ? 'var(--green)' : 'inherit'}">${l ? sign(diff) : '—'}</b></div>
      <input name="r" placeholder="${t('c_reason')}" value="${esc(l?.reason || '')}">
      <div class="err" role="alert"></div><button class="btn out" data-sv="${i.id}" style="min-height:40px">${t('c_save')}</button></div>`;
    }).join('') || `<div class="muted">${t('c_noitems')}</div>`}
    <div class="err" id="ce" role="alert"></div><button class="btn" id="cc">${t('c_confirm')}</button>`;
  };

  const hist = () => `<h2>${t('c_hist')}</h2>${done.map(c => {
    const ls = lines.filter(l => l.count_id === c.id);
    return `<details class="card"><summary style="cursor:pointer;list-style:none"><div class="row" style="border:0;padding:0"><b>${esc(c.count_date)}</b><span class="badge">${t('c_by')}: ${esc(who[c.confirmed_by] || '')}</span></div></summary>
    ${ls.map(l => `<div class="row"><span>${esc(itemBy[l.paper_item_id] ? label(itemBy[l.paper_item_id]) : '')}<br><small style="color:var(--mute)">${nf(l.system_sheets)} → ${nf(l.counted_sheets)}${l.reason ? ' · ' + esc(l.reason) : ''}</small></span><b style="color:${l.difference < 0 ? 'var(--red)' : l.difference > 0 ? 'var(--green)' : 'inherit'}">${sign(l.difference)}</b></div>`).join('') || `<div class="muted">—</div>`}</details>`;
  }).join('') || `<div class="muted">${t('c_no_hist')}</div>`}`;

  m.innerHTML = `<button class="btn out" id="bk" style="min-height:40px">${t('c_back')}</button><div id="cb" class="f">${open ? openView() : `<button class="btn" id="cs">${t('c_start')}</button>`}</div>${hist()}`;
  $('#bk').onclick = back;
  if (!open) {
    $('#cs').onclick = async () => {
      const { error } = await sb.rpc('paper_count_open', { p_note: null });
      if (error) return $('#cb').insertAdjacentHTML('afterbegin', `<div class="err" role="alert">${esc(error.message)}</div>`);
      render(m, back);
    };
    return;
  }
  m.querySelectorAll('[data-sv]').forEach(b => (b.onclick = async () => {
    const card = b.closest('[data-it]'), e = card.querySelector('.err'), qv = card.querySelector('[name=q]').value;
    e.textContent = '';
    const n = Number(qv), sys = itemBy[b.dataset.sv].sheets_on_hand, reason = card.querySelector('[name=r]').value.trim();
    if (qv === '' || !Number.isInteger(n) || n < 0) return (e.textContent = t('c_num'));
    if (n !== sys && !reason) return (e.textContent = t('c_reasonreq'));
    b.disabled = true;
    const { error } = await sb.rpc('paper_count_set', { p_count: open.id, p_item: b.dataset.sv, p_counted: n, p_reason: reason || null });
    if (error) { b.disabled = false; return (e.textContent = t('err') + ': ' + error.message); }
    render(m, back);
  }));
  $('#cc').onclick = async () => {
    const e = $('#ce');
    e.textContent = '';
    if (!lines.some(l => l.count_id === open.id)) return (e.textContent = t('c_nolines'));
    $('#cc').disabled = true;
    const { error } = await sb.rpc('paper_count_confirm', { p_count: open.id });
    if (error) { $('#cc').disabled = false; return (e.textContent = t('err') + ': ' + error.message); }
    render(m, back);
  };
}
