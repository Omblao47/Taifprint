import { sb, S, t, $, esc, addText } from './core.js';
addText({
ar:{c_title:'إعدادات القص لكل ماكينة',c_machine:'الماكينة',c_pick:'اختر ماكينة',c_none:'لا توجد ماكينات',c_set:'لم تُضبط بعد',c_trim:'هامش القص (سم)',c_print:'هامش الطباعة (سم)',c_gut:'الفاصل بين القطع (سم)',c_grip:'المسكة (سم)',c_maxw:'أقصى عرض ورقة (سم)',c_maxl:'أقصى طول ورقة (سم)',c_mincut:'أصغر قص ممكن (سم)',c_remw:'أصغر بقية صالحة: العرض (سم)',c_reml:'أصغر بقية صالحة: الطول (سم)',c_grain:'اتجاه الألياف',c_ign:'غير مهم',c_long:'مع الطول',c_short:'مع العرض',c_rot:'السماح بتدوير القطعة',c_yes:'نعم',c_no:'لا',c_ro:'للعرض فقط، التعديل للمدير',c_saved:'تم الحفظ',c_hint:'اترك الحقل فارغاً إن لم يكن له قيمة. لا توجد قيم افتراضية.'},
fr:{c_title:'Réglages de coupe par machine',c_machine:'Machine',c_pick:'Choisir une machine',c_none:'Aucune machine',c_set:'Non réglée',c_trim:'Marge de coupe (cm)',c_print:'Marge d’impression (cm)',c_gut:'Espace entre pièces (cm)',c_grip:'Pince (cm)',c_maxw:'Largeur max feuille (cm)',c_maxl:'Longueur max feuille (cm)',c_mincut:'Coupe minimale (cm)',c_remw:'Chute utile min : largeur (cm)',c_reml:'Chute utile min : longueur (cm)',c_grain:'Sens des fibres',c_ign:'Sans importance',c_long:'Sens longueur',c_short:'Sens largeur',c_rot:'Autoriser la rotation',c_yes:'Oui',c_no:'Non',c_ro:'Lecture seule, modification par l’administrateur',c_saved:'Enregistré',c_hint:'Laissez vide si sans valeur. Aucune valeur par défaut.'}});

const mname = m => (S.lang === 'ar' ? (m.name_ar || m.name || m.name_fr) : (m.name_fr || m.name || m.name_ar)) || m.code || m.id.slice(0, 6);
const FIELDS = [['trim_margin_cm','c_trim'],['print_margin_cm','c_print'],['gutter_cm','c_gut'],['gripper_cm','c_grip'],['max_sheet_w_cm','c_maxw'],['max_sheet_l_cm','c_maxl'],['min_cut_cm','c_mincut'],['min_remnant_w_cm','c_remw'],['min_remnant_l_cm','c_reml']];
const NOTNULL = ['trim_margin_cm','print_margin_cm','gutter_cm','gripper_cm'];

export async function render(m, back) {
  const isM = S.profile.role === 'manager';
  const [a, b] = await Promise.all([sb.from('machines').select('*'), sb.from('cutting_parameters').select('*')]);
  if (a.error) throw a.error;
  if (b.error) throw b.error;
  const machines = a.data || [], params = Object.fromEntries((b.data || []).map(p => [p.machine_id, p]));
  let cur = '';
  const list = () => {
    m.innerHTML = `<h2>${t('c_title')}</h2><div class="f">${machines.map(x => `<button class="btn out" data-m="${x.id}">${esc(mname(x))}<br><small>${params[x.id] ? '' : t('c_set')}</small></button>`).join('') || `<div class="muted">${t('c_none')}</div>`}
    <button class="btn out" id="bk">${t('back')}</button></div>`;
    m.querySelectorAll('[data-m]').forEach(x => (x.onclick = () => { cur = x.dataset.m; form(); }));
    $('#bk').onclick = () => back && back();
  };
  const form = () => {
    const mc = machines.find(x => x.id === cur), p = params[cur] || {}, dis = isM ? '' : 'disabled';
    m.innerHTML = `<h2>${esc(mname(mc))}</h2><div class="f">${isM ? '' : `<div class="muted">${t('c_ro')}</div>`}
    ${FIELDS.map(([k, l]) => `<label>${t(l)}<input id="p_${k}" type="number" inputmode="decimal" min="0" step="any" value="${p[k] ?? ''}" ${dis}></label>`).join('')}
    <label>${t('c_grain')}<select id="p_grain" ${dis}>${[['ignore','c_ign'],['long','c_long'],['short','c_short']].map(([v, l]) => `<option value="${v}" ${(p.grain_mode || 'ignore') === v ? 'selected' : ''}>${t(l)}</option>`).join('')}</select></label>
    <label>${t('c_rot')}<select id="p_rot" ${dis}><option value="1" ${p.allow_rotation !== false ? 'selected' : ''}>${t('c_yes')}</option><option value="0" ${p.allow_rotation === false ? 'selected' : ''}>${t('c_no')}</option></select></label>
    <small class="muted">${t('c_hint')}</small><div class="err" id="pe" role="alert"></div>
    ${isM ? `<button class="btn" id="ps">${t('o_save')}</button>` : ''}<button class="btn out" id="pc">${t('back')}</button></div>`;
    $('#pc').onclick = list;
    if (!isM) return;
    $('#ps').onclick = async () => {
      const row = { machine_id: cur, branch_id: mc.branch_id || S.profile.branch_id, grain_mode: $('#p_grain').value, allow_rotation: $('#p_rot').value === '1', active: true };
      for (const [k] of FIELDS) {
        const v = $('#p_' + k).value;
        row[k] = v === '' ? (NOTNULL.includes(k) ? 0 : null) : Number(v);
      }
      const q = params[cur] ? sb.from('cutting_parameters').update(row).eq('id', params[cur].id).select().single() : sb.from('cutting_parameters').insert(row).select().single();
      const { data, error } = await q;
      if (error) return ($('#pe').textContent = t('err') + ': ' + error.message);
      params[cur] = data;
      $('#pe').textContent = t('c_saved');
    };
  };
  list();
}
