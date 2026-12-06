import { sb, S, t, $, esc, addText } from './core.js';
addText({
ar:{a_title:'إضافة كمية ورق',a_item:'صنف الورق',a_sheets:'عدد الأوراق',a_note:'ملاحظة (اختياري)',a_req:'اختر الصنف وأدخل عدداً صحيحاً أكبر من صفر'},
fr:{a_title:'Ajouter du papier',a_item:'Article papier',a_sheets:'Nombre de feuilles',a_note:'Remarque (facultatif)',a_req:'Choisissez un article et un nombre entier > 0'}});
export async function render(m, back, pre) {
  const { data, error } = await sb.from('paper_stock_view').select('id,name_ar,name_fr,gsm,width_cm,length_cm,sheets_on_hand').eq('active', true).order('name_ar').order('gsm');
  if (error) throw error;
  const lab = i => `${S.lang === 'ar' ? i.name_ar : i.name_fr} · ${i.gsm} g · ${Number(i.width_cm)}×${Number(i.length_cm)} (${i.sheets_on_hand})`;
  m.innerHTML = `<h2>${t('a_title')}</h2><div class="f">
  <select id="ai" aria-label="${t('a_item')}"><option value="">${t('a_item')}</option>${(data || []).map(i => `<option value="${i.id}" ${pre === i.id ? 'selected' : ''}>${esc(lab(i))}</option>`).join('')}</select>
  <input id="as" type="number" inputmode="numeric" min="1" step="1" placeholder="${t('a_sheets')}">
  <input id="an" placeholder="${t('a_note')}"><div class="err" id="ae" role="alert"></div>
  <button class="btn" id="asv">${t('o_save')}</button><button class="btn out" id="ac">${t('o_cancel')}</button></div>`;
  $('#ac').onclick = () => back && back();
  $('#asv').onclick = async () => {
    const n = Number($('#as').value);
    if (!$('#ai').value || !Number.isInteger(n) || n < 1) return ($('#ae').textContent = t('a_req'));
    $('#asv').disabled = true;
    const { error: e } = await sb.rpc('paper_stock_add', { p_item: $('#ai').value, p_sheets: n, p_note: $('#an').value.trim() || null });
    if (e) { $('#asv').disabled = false; return ($('#ae').textContent = t('err') + ': ' + e.message); }
    back && back();
  };
}
