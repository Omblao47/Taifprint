// مواد أخرى: اكتب ما تحتاجه وأرسله إلى واتساب (بدون مخزون وبدون أسعار)
import { waBtn, waIcon, waHead, waFoot } from './waicon.js';
import { sb, S, t, $, esc, addText } from './core.js';
addText({
ar:{om_title:'مواد أخرى (طلب عبر واتساب)',om_hint:'اكتب كل مادة في سطر مع الكمية، مثل: حبر أسود 2 علبة',om_ph:'اكتب المواد المطلوبة هنا…',om_send:'📲 إرسال إلى واتساب',om_back:'رجوع',om_clear:'مسح',om_empty:'اكتب مادة واحدة على الأقل',om_head:'طلب مواد',om_paper:'أصناف الورق الناقصة',om_film:'أفلام التغليف الناقصة',om_need:'المطلوب',om_roll:'رولو',om_sh:'ورقة',om_gloss:'لامع',om_matte:'مطفي',om_other:'مواد أخرى',om_sec:'ما يُرسل إلى المورّد'},
fr:{om_title:'Autres matières (commande WhatsApp)',om_hint:'Une matière par ligne avec la quantité, ex. : encre noire 2 boîtes',om_ph:'Écrivez les matières demandées…',om_send:'📲 Envoyer sur WhatsApp',om_back:'Retour',om_clear:'Effacer',om_empty:'Écrivez au moins une matière',om_head:'Demande de matières',om_paper:'Papiers sous le minimum',om_film:'Films sous le minimum',om_need:'À commander',om_roll:'rouleaux',om_sh:'feuilles',om_gloss:'Brillant',om_matte:'Mat',om_other:'Autres matières',om_sec:'Contenu envoyé au fournisseur'}});

const KEY = 'taif_other_materials';
const load = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
const save = v => { try { localStorage.setItem(KEY, v); } catch (e) { /* بدون تخزين */ } };

export async function render(m, back) {
  const isM = S.profile.role === 'manager';
  let paper = [], film = [];
  try { const r = await sb.from('paper_stock_view').select('name_ar,name_fr,gsm,width_cm,length_cm,sheets_on_hand,min_sheets,is_low').eq('active', true).eq('is_low', true).order('name_ar'); paper = (r.data || []).filter(x => !/\((فائض|reste)\)/i.test(`${x.name_ar} ${x.name_fr || ''}`)); } catch (e) { /* بدون ورق */ }
  try { const r = await sb.from('film_items').select('finish,width_cm,length_m,rolls_on_hand,min_rolls').eq('active', true).order('finish'); film = (r.data || []).filter(x => x.min_rolls > 0 && x.rolls_on_hand <= x.min_rolls); } catch (e) { /* الجدول غير موجود بعد */ }
  const pl = x => `${S.lang === 'ar' ? x.name_ar : (x.name_fr || x.name_ar)} · ${x.gsm} g · ${Number(x.width_cm)}×${Number(x.length_cm)}`;
  const fl = x => `${x.finish === 'gloss' ? t('om_gloss') : t('om_matte')} · ${Number(x.width_cm)} cm × ${Number(x.length_m)} m`;
  const chk = (id, label, n) => (n ? `<label class="card" style="display:flex;gap:10px;align-items:center;box-shadow:none"><input type="checkbox" id="${id}" checked style="width:24px;height:24px"><b>${label} (${n})</b></label>` : '');

  m.innerHTML = `<h2>${t('om_title')}</h2><div class="f"><b>${t('om_sec')}</b>
  ${chk('om_p', t('om_paper'), paper.length)}${chk('om_f', t('om_film'), film.length)}
  <div class="muted">${t('om_hint')}</div>
  <textarea id="om_t" rows="8" placeholder="${t('om_ph')}" style="width:100%;font-size:17px;padding:12px;border-radius:14px;border:1px solid var(--line)">${esc(load())}</textarea>
  <div class="err" id="om_e" role="alert"></div>
  ${waBtn('id="om_s"')}
  <button class="btn out" id="om_c">${t('om_clear')}</button><button class="btn out" id="om_b">${t('om_back')}</button></div>`;
  $('#om_t').oninput = e => save(e.target.value);
  $('#om_b').onclick = back;
  $('#om_c').onclick = () => { $('#om_t').value = ''; save(''); };
  $('#om_s').onclick = () => {
    const v = $('#om_t').value.trim(), parts = [];
    if ($('#om_p') && $('#om_p').checked) parts.push(`📄 *${t('om_paper')}*\n` + paper.map(x => `   🔹 ${pl(x)} — ${t('om_need')}: ${Math.max(0, x.min_sheets * 2 - x.sheets_on_hand)} ${t('om_sh')}`).join('\n'));
    if ($('#om_f') && $('#om_f').checked) parts.push(`🎞️ *${t('om_film')}*\n` + film.map(x => `   ${x.finish === 'matte' ? '🌫️' : '✨'} ${fl(x)} — ${t('om_need')}: ${Math.max(1, x.min_rolls * 2 - x.rolls_on_hand)} ${t('om_roll')}`).join('\n'));
    if (v) parts.push(`🧰 *${t('om_other')}*\n` + v.split('\n').filter(x => x.trim()).map(x => `   🔹 ${x.trim()}`).join('\n'));
    if (!parts.length) return ($('#om_e').textContent = t('om_empty'));
    window.open('https://wa.me/?text=' + encodeURIComponent([waHead(`🛒 *${t('om_head')}*`), parts.join('\n\n'), waFoot()].join('\n')), '_blank');
  };
}
