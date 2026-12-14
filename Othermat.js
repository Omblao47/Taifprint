// مواد أخرى: اكتب ما تحتاجه وأرسله إلى واتساب (بدون مخزون وبدون أسعار)
import { sb, S, t, $, esc, addText } from './core.js';
addText({
ar:{om_title:'مواد أخرى (طلب عبر واتساب)',om_hint:'اكتب كل مادة في سطر مع الكمية، مثل: حبر أسود 2 علبة',om_ph:'اكتب المواد المطلوبة هنا…',om_send:'📲 إرسال إلى واتساب',om_back:'رجوع',om_clear:'مسح',om_empty:'اكتب مادة واحدة على الأقل',om_head:'طلب مواد'},
fr:{om_title:'Autres matières (commande WhatsApp)',om_hint:'Une matière par ligne avec la quantité, ex. : encre noire 2 boîtes',om_ph:'Écrivez les matières demandées…',om_send:'📲 Envoyer sur WhatsApp',om_back:'Retour',om_clear:'Effacer',om_empty:'Écrivez au moins une matière',om_head:'Demande de matières'}});

const KEY = 'taif_other_materials';
const load = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
const save = v => { try { localStorage.setItem(KEY, v); } catch (e) { /* بدون تخزين */ } };

export async function render(m, back) {
  m.innerHTML = `<h2>${t('om_title')}</h2><div class="f"><div class="muted">${t('om_hint')}</div>
  <textarea id="om_t" rows="8" placeholder="${t('om_ph')}" style="width:100%;font-size:17px;padding:12px;border-radius:14px;border:1px solid var(--line)">${esc(load())}</textarea>
  <div class="err" id="om_e" role="alert"></div>
  <button class="btn" id="om_s" style="background:#1FA855;border-color:#1FA855">${t('om_send')}</button>
  <button class="btn out" id="om_c">${t('om_clear')}</button><button class="btn out" id="om_b">${t('om_back')}</button></div>`;
  $('#om_t').oninput = e => save(e.target.value);
  $('#om_b').onclick = back;
  $('#om_c').onclick = () => { $('#om_t').value = ''; save(''); };
  $('#om_s').onclick = () => {
    const v = $('#om_t').value.trim();
    if (!v) return ($('#om_e').textContent = t('om_empty'));
    window.open('https://wa.me/?text=' + encodeURIComponent(`${t('om_head')}\n${v}`), '_blank');
  };
}
