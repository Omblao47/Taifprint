import { sb, S, t, esc, addText } from './core.js';
import { waBtn, waIcon, waHead, WLINE } from './waicon.js';
addText({
ar:{sh_new:'📋 طلبية جديدة',sh_ready:'✅ الطلبية جاهزة للتسليم',sh_no:'رقم الطلبية',sh_cus:'الزبون',sh_qty:'الكمية',sh_due:'التسليم',sh_open:'إرسال عبر واتساب',sh_close:'إغلاق',sh_title:'مشاركة الطلبية',sh_btn:'مشاركة واتساب',sh_load:'جارٍ التحميل…',sh_att:'📎 إرفاق صورة من الهاتف',sh_img:'إرسال الصورة مع التفاصيل',sh_dl:'تعذّر مشاركة الصورة تلقائياً، افتح واتساب وأرفقها بنفسك.',
  sh_pick:'اختر ما يظهر في الرسالة:',sh_prev:'معاينة الرسالة',
  sh_c_cus:'اسم الزبون',sh_c_prod:'المنتج والكمية',sh_c_paper:'نوع الورق والوزن',sh_c_fmt:'الفورما',sh_c_pt:'نوع الطباعة',sh_c_fin:'البيليكولاج والتشطيب',sh_c_stq:'الكميات في كل مرحلة',sh_c_tir:'التيراج والأوراق المستهلكة',sh_tir:'التيراج',sh_fe:'ورقة',sh_ga:'هدر',sh_cons:'ورقة مستهلكة',sh_ppf:'قطعة في الورقة',sh_pcs:'قطعة',sh_c_p1:'«طلبيتكم جاهزة، تفضلوا للاستلام»',sh_c_p2:'«يرجى تأكيد التصميم»',
  sh_paper:'الورق',sh_fmt:'الفورما',sh_sheet:'الورقة',sh_pt:'الطباعة',sh_fin:'التشطيب',sh_p1:'طلبيتكم جاهزة، تفضلوا للاستلام.',sh_p2:'يرجى تأكيد التصميم.',sh_thx:'شكراً لثقتكم'},
fr:{sh_new:'📋 Nouvelle commande',sh_ready:'✅ Commande prête pour livraison',sh_no:'N° commande',sh_cus:'Client',sh_qty:'Quantité',sh_due:'Livraison',sh_open:'Envoyer via WhatsApp',sh_close:'Fermer',sh_title:'Partager la commande',sh_btn:'Partager WhatsApp',sh_load:'Chargement…',sh_att:'📎 Joindre une image',sh_img:'Envoyer l’image + détails',sh_dl:'Partage impossible, ouvrez WhatsApp et joignez l’image.',
  sh_pick:'Choisissez ce qui apparaît dans le message :',sh_prev:'Aperçu du message',
  sh_c_cus:'Nom du client',sh_c_prod:'Produit et quantité',sh_c_paper:'Papier et grammage',sh_c_fmt:'Format',sh_c_pt:'Type d’impression',sh_c_fin:'Pelliculage et finition',sh_c_stq:'Quantités par étape',sh_c_tir:'Tirage et feuilles consommées',sh_tir:'Tirage',sh_fe:'feuilles',sh_ga:'gâche',sh_cons:'feuilles consommées',sh_ppf:'pièces/feuille',sh_pcs:'pièces',sh_c_p1:'« Votre commande est prête »',sh_c_p2:'« Merci de confirmer le design »',
  sh_paper:'Papier',sh_fmt:'Format',sh_sheet:'Feuille',sh_pt:'Impression',sh_fin:'Finition',sh_p1:'Votre commande est prête, vous pouvez la récupérer.',sh_p2:'Merci de confirmer le design.',sh_thx:'Merci pour votre confiance'}});

export function waLink(text) { return 'https://wa.me/?text=' + encodeURIComponent(text); }

const nf = n => Number(n || 0).toLocaleString('fr-FR');
const L = x => (S.lang === 'ar' ? x.name_ar : x.name_fr) || x.name_ar || x.name_fr || '';

// kind: 'new' | 'ready'
// تظهر أزرار اختيار: تضغط على ما تريد أن يظهر في الرسالة (كل مرة من جديد، بلا حفظ)
export function shareDialog(orderId, kind) {
  return new Promise(async resolve => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:80;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:480px;max-height:92vh;overflow:auto"><b>${t('sh_title')}</b><div class="muted">${t('sh_load')}</div></div>`;
    document.body.appendChild(d);
    const box = d.firstElementChild;
    const close = () => { d.remove(); resolve(); };
    try {
      const [o, it] = await Promise.all([
        sb.from('orders').select('id,order_number,customer_id,due_date').eq('id', orderId).single(),
        sb.from('order_items').select('id,line_no,product_name,quantity,size,paper,grammage,print_type_id,colors,sheet_w_cm,sheet_l_cm,pieces_per_sheet,sheets_count').eq('order_id', orderId).order('line_no')
      ]);
      if (o.error) throw o.error;
      if (it.error) throw it.error;
      const items = it.data || [];
      const ids = items.map(i => i.id);
      const [cu, ptR, fiR, foR, stR, mvR] = await Promise.all([
        o.data.customer_id ? sb.from('customers').select('name').eq('id', o.data.customer_id).maybeSingle() : { data: null },
        sb.from('print_types').select('id,name_ar,name_fr'),
        ids.length ? sb.from('order_item_finishing').select('order_item_id,finishing_option_id').in('order_item_id', ids) : { data: [] },
        sb.from('finishing_options').select('id,name_ar,name_fr,option_group'),
        ids.length ? sb.from('order_item_stages').select('order_item_id,sort_order,poste,status,done_quantity,production_stages(code,name_ar,name_fr,is_office)').in('order_item_id', ids) : { data: [] },
        sb.from('paper_movements').select('kind,sheets').eq('order_id', orderId)
      ]);
      // الأوراق المستهلكة فعلاً من المخزون لهذه الطلبية (خصم − مرتجع)
      const mv = mvR.data || [];
      const consumed = mv.filter(x => Number(x.sheets) < 0).reduce((a, x) => a - Number(x.sheets), 0) - mv.filter(x => x.kind === 'return').reduce((a, x) => a + Number(x.sheets), 0);
      const cname = cu.data?.name || '';
      const pt = Object.fromEntries((ptR.data || []).map(x => [x.id, L(x)]));
      const fo = Object.fromEntries((foR.data || []).map(x => [x.id, x]));
      const fin = {}, imp = {};
      (fiR.data || []).forEach(x => { const f = fo[x.finishing_option_id]; if (!f) return; if (f.option_group === 'impression') (imp[x.order_item_id] ||= []).push(L(f)); else if (['lamination', 'finishing', 'others'].includes(f.option_group)) (fin[x.order_item_id] ||= []).push(L(f)); });
      const stq = {};
      (stR.data || []).filter(s => s.status !== 'skipped' && !s.production_stages?.is_office && Number(s.done_quantity) > 0)
        .sort((a, b) => a.sort_order - b.sort_order || (a.poste || 0) - (b.poste || 0))
        .forEach(s => {
          const ps = s.production_stages || {};
          const nm = L(ps) + (ps.code === 'printing' ? ` ${s.poste || 1}` : '');
          (stq[s.order_item_id] ||= []).push(`${nm}: ${nf(s.done_quantity)}`);
        });

      // الخيارات (كلها مفعّلة ما عدا الجملتين الجاهزتين)
      const CH = [
        ['cus', true, !!cname], ['prod', true, true], ['paper', true, true], ['fmt', true, true],
        ['pt', true, true], ['fin', true, true], ['stq', true, true], ['tir', true, items.some(i => Number(i.pieces_per_sheet) > 0 || Number(i.sheets_count) > 0)],
        ['p1', false, true], ['p2', false, true]
      ].filter(c => c[2]);
      const on = Object.fromEntries(CH.map(c => [c[0], c[1]]));

      const build = () => {
        const lines = [waHead('🖨️ *TAIF PRINT*', `*${t(kind === 'ready' ? 'sh_ready' : 'sh_new')}*`), `🔖 ${t('sh_no')}: ${o.data.order_number}`];
        if (on.cus && cname) lines.push(`👤 ${t('sh_cus')}: ${cname}`);
        items.forEach(i => {
          const sub = [];
          if (on.paper && (i.paper || i.grammage)) sub.push(`📄 ${t('sh_paper')}: ${[i.paper, i.grammage && i.grammage + ' g'].filter(Boolean).join(' · ')}`);
          if (on.fmt) {
            const f = [i.size && `${t('sh_fmt')}: ${i.size}`, i.sheet_w_cm && i.sheet_l_cm && `${t('sh_sheet')}: ${Number(i.sheet_w_cm)}×${Number(i.sheet_l_cm)}`].filter(Boolean).join(' · ');
            if (f) sub.push(`📐 ${f}`);
          }
          if (on.pt) { const p = [pt[i.print_type_id], ...(imp[i.id] || []), i.colors].filter(Boolean).join(' · '); if (p) sub.push(`🎨 ${t('sh_pt')}: ${p}`); }
          if (on.fin && fin[i.id]?.length) sub.push(`✨ ${t('sh_fin')}: ${fin[i.id].join(' · ')}`);
          if (on.tir) {
            const pps = Number(i.pieces_per_sheet) || 0;
            const sh = Number(i.sheets_count) || (pps ? Math.ceil(Number(i.quantity || 0) / pps) : 0);
            if (sh) {
              const ga = items.length === 1 && consumed > sh ? consumed - sh : 0;
              sub.push(`📊 ${t('sh_tir')}: ${nf(sh)} ${t('sh_fe')}${ga ? ` (+ ${t('sh_ga')} ${nf(ga)}) = ${nf(sh + ga)} ${t('sh_cons')}` : ''}`);
              if (pps) sub.push(`🔢 ${pps} ${t('sh_ppf')} → ${nf(sh * pps)} ${t('sh_pcs')}`);
            }
          }
          if (on.stq && stq[i.id]?.length) stq[i.id].forEach(x => sub.push(`⚙️ ${x}`));
          const head = on.prod ? `📦 *${i.product_name}* — ${t('sh_qty')}: ${nf(i.quantity)}` : (sub.length ? `📦 *${i.product_name}*` : '');
          if (head) lines.push(head);
          sub.forEach(x => lines.push(`   ${x}`));
        });
        if (o.data.due_date && kind !== 'ready') lines.push(`📅 ${t('sh_due')}: ${String(o.data.due_date).slice(0, 10)}`);
        if (on.p1 || on.p2) lines.push('');
        if (on.p1) lines.push(`🎉 ${t('sh_p1')}`);
        if (on.p2) lines.push(`🙏 ${t('sh_p2')}`);
        if (kind === 'ready') lines.push(WLINE, `🤝 ${t('sh_thx')}`);
        return lines.join('\n');
      };

      const chipCss = a => `min-height:46px;padding:6px 14px;border-radius:999px;font-size:16px;font-weight:800;cursor:pointer;border:2px solid ${a ? '#12A150' : 'var(--line)'};background:${a ? '#E3F7EC' : '#fff'};color:var(--noir)`;
      box.innerHTML = `<b>${t('sh_title')}</b>
        <div style="font-size:16px;color:var(--mute)">${t('sh_pick')}</div>
        <div id="sh_ch" style="display:flex;flex-wrap:wrap;gap:8px">${CH.map(c => `<button type="button" data-ch="${c[0]}" style="${chipCss(on[c[0]])}">${on[c[0]] ? '✔ ' : ''}${esc(t('sh_c_' + c[0]))}</button>`).join('')}</div>
        <div style="font-size:16px;color:var(--mute)">${t('sh_prev')}</div>
        <textarea id="sh_t" rows="10" style="width:100%;font-size:16px"></textarea>
        <label class="btn out" for="sh_f" style="min-height:52px;display:flex;align-items:center;justify-content:center;cursor:pointer">${t('sh_att')}</label><input id="sh_f" type="file" accept="image/*" multiple hidden>
        <div id="sh_p" style="display:flex;gap:8px;flex-wrap:wrap"></div><div class="err" id="sh_e" role="alert"></div>
        <button class="btn" id="sh_i" hidden style="min-height:56px;font-size:18px">${t('sh_img')}</button>
        ${waBtn('id="sh_o"')}<button class="btn out" id="sh_c" style="min-height:52px">${t('sh_close')}</button>`;
      const ta = box.querySelector('#sh_t');
      ta.value = build();
      box.querySelectorAll('[data-ch]').forEach(b => (b.onclick = () => {
        const k = b.dataset.ch;
        on[k] = !on[k];
        b.style.cssText = chipCss(on[k]);
        b.textContent = (on[k] ? '✔ ' : '') + t('sh_c_' + k);
        ta.value = build();
      }));
      let imgs = [];
      box.querySelector('#sh_f').onchange = ev => {
        imgs = [...ev.target.files];
        box.querySelector('#sh_p').innerHTML = imgs.map(f => `<img src="${URL.createObjectURL(f)}" alt="" style="height:72px;border-radius:8px;border:1px solid var(--line)">`).join('');
        box.querySelector('#sh_i').hidden = !imgs.length;
      };
      box.querySelector('#sh_i').onclick = async () => {
        try {
          if (navigator.canShare && navigator.canShare({ files: imgs })) { await navigator.share({ files: imgs, text: ta.value }); return; }
        } catch (ex) { if (ex && ex.name === 'AbortError') return; console.warn('share', ex); }
        box.querySelector('#sh_e').textContent = t('sh_dl');
        window.open(waLink(ta.value), '_blank');
      };
      box.querySelector('#sh_o').onclick = () => { window.open(waLink(ta.value), '_blank'); };
      box.querySelector('#sh_c').onclick = close;
    } catch (e) {
      console.error(e);
      box.innerHTML = `<div class="err">${t('err')}: ${esc(e.message || e)}</div><button class="btn out" id="sh_c">${t('sh_close')}</button>`;
      box.querySelector('#sh_c').onclick = close;
    }
  });
}
