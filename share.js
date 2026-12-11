import { sb, S, t, esc, addText } from './core.js';
addText({
ar:{sh_new:'📋 طلبية جديدة',sh_ready:'✅ الطلبية جاهزة للتسليم',sh_no:'رقم الطلبية',sh_cus:'الزبون',sh_qty:'الكمية',sh_due:'التسليم',sh_open:'إرسال عبر واتساب',sh_close:'إغلاق',sh_title:'مشاركة الطلبية',sh_btn:'مشاركة واتساب',sh_load:'جارٍ التحميل…',sh_att:'📎 إرفاق صورة من الهاتف',sh_img:'إرسال الصورة مع التفاصيل',sh_dl:'تعذّر مشاركة الصورة تلقائياً، افتح واتساب وأرفقها بنفسك.'},
fr:{sh_new:'📋 Nouvelle commande',sh_ready:'✅ Commande prête pour livraison',sh_no:'N° commande',sh_cus:'Client',sh_qty:'Quantité',sh_due:'Livraison',sh_open:'Envoyer via WhatsApp',sh_close:'Fermer',sh_title:'Partager la commande',sh_btn:'Partager WhatsApp',sh_load:'Chargement…',sh_att:'📎 Joindre une image',sh_img:'Envoyer l’image + détails',sh_dl:'Partage impossible, ouvrez WhatsApp et joignez l’image.'}});

export function waLink(text) { return 'https://wa.me/?text=' + encodeURIComponent(text); }

// kind: 'new' | 'ready'  (بدون أسعار)
export function shareDialog(orderId, kind) {
  return new Promise(async resolve => {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:80;padding:16px';
    d.innerHTML = `<div class="card f" style="width:100%;max-width:460px;max-height:90vh;overflow:auto"><b>${t('sh_title')}</b><div class="muted">${t('sh_load')}</div></div>`;
    document.body.appendChild(d);
    const box = d.firstElementChild;
    const close = () => { d.remove(); resolve(); };
    try {
      const [o, it] = await Promise.all([
        sb.from('orders').select('id,order_number,customer_id,due_date').eq('id', orderId).single(),
        sb.from('order_items').select('line_no,product_name,quantity,size,paper,grammage').eq('order_id', orderId).order('line_no')
      ]);
      if (o.error) throw o.error;
      if (it.error) throw it.error;
      let cname = '';
      if (o.data.customer_id) { const c = await sb.from('customers').select('name').eq('id', o.data.customer_id).maybeSingle(); cname = c.data?.name || ''; }
      const lines = [`*TAIF PRINT*`, t(kind === 'ready' ? 'sh_ready' : 'sh_new'), `${t('sh_no')}: ${o.data.order_number}`];
      if (cname) lines.push(`${t('sh_cus')}: ${cname}`);
      (it.data || []).forEach(i => {
        const spec = [i.size, i.paper, i.grammage && i.grammage + ' g'].filter(Boolean).join(' · ');
        lines.push(`• ${i.product_name} — ${t('sh_qty')}: ${i.quantity}${spec ? ` (${spec})` : ''}`);
      });
      if (o.data.due_date) lines.push(`${t('sh_due')}: ${String(o.data.due_date).slice(0, 10)}`);
      box.innerHTML = `<b>${t('sh_title')}</b><textarea id="sh_t" rows="9" style="width:100%;font-size:16px">${esc(lines.join('\n'))}</textarea>
        <label class="btn out" for="sh_f" style="min-height:52px;display:flex;align-items:center;justify-content:center;cursor:pointer">${t('sh_att')}</label><input id="sh_f" type="file" accept="image/*" multiple hidden>
        <div id="sh_p" style="display:flex;gap:8px;flex-wrap:wrap"></div><div class="err" id="sh_e" role="alert"></div>
        <button class="btn" id="sh_i" hidden style="min-height:56px;font-size:18px">${t('sh_img')}</button>
        <button class="btn" id="sh_o" style="min-height:56px;font-size:18px">${t('sh_open')}</button><button class="btn out" id="sh_c" style="min-height:52px">${t('sh_close')}</button>`;
      let imgs = [];
      box.querySelector('#sh_f').onchange = ev => {
        imgs = [...ev.target.files];
        box.querySelector('#sh_p').innerHTML = imgs.map(f => `<img src="${URL.createObjectURL(f)}" alt="" style="height:72px;border-radius:8px;border:1px solid var(--line)">`).join('');
        box.querySelector('#sh_i').hidden = !imgs.length;
      };
      box.querySelector('#sh_i').onclick = async () => {
        try {
          if (navigator.canShare && navigator.canShare({ files: imgs })) { await navigator.share({ files: imgs, text: box.querySelector('#sh_t').value }); return; }
        } catch (ex) { if (ex && ex.name === 'AbortError') return; console.warn('share', ex); }
        box.querySelector('#sh_e').textContent = t('sh_dl');
        window.open(waLink(box.querySelector('#sh_t').value), '_blank');
      };
      box.querySelector('#sh_o').onclick = () => { window.open(waLink(box.querySelector('#sh_t').value), '_blank'); };
      box.querySelector('#sh_c').onclick = close;
    } catch (e) {
      console.error(e);
      box.innerHTML = `<div class="err">${t('err')}: ${esc(e.message || e)}</div><button class="btn out" id="sh_c">${t('sh_close')}</button>`;
      box.querySelector('#sh_c').onclick = close;
    }
  });
}
