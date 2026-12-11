// إبلاغ عن عطل ماكينة (كتابة أو تسجيل صوتي) ثم الإرسال عبر واتساب
import { sb, S, t, esc, addText } from './core.js';
import { waLink } from './share.js';
addText({
ar:{f_btn:'عطل ماكينة',f_title:'الإبلاغ عن عطل ماكينة',f_mc:'الماكينة',f_note:'اكتب وصف العطل (اختياري)',f_urgent:'🚨 عاجل جداً',f_rec:'🎙 تسجيل صوتي',f_stop:'⏹ إيقاف التسجيل',f_again:'إعادة التسجيل',f_send:'① إرسال التفاصيل (نص) عبر واتساب',f_send2:'② إرسال التسجيل الصوتي',f_close:'إغلاق',f_head:'🔧 عطل ماكينة',f_by:'المُبلِغ',f_time:'الوقت',f_nomic:'تعذر استعمال الميكروفون. اسمح للمتصفح باستعماله أو اكتب الملاحظة.',f_pick:'اختر الماكينة',f_empty:'اكتب ملاحظة أو سجّل صوتاً',f_saved:'تعذّر مشاركة الملف الصوتي تلقائياً، تم تنزيله على هاتفك: أرفقه في واتساب.'},
fr:{f_btn:'Panne machine',f_title:'Signaler une panne',f_mc:'Machine',f_note:'Décrivez la panne (facultatif)',f_urgent:'🚨 Très urgent',f_rec:'🎙 Enregistrer',f_stop:'⏹ Arrêter',f_again:'Refaire',f_send:'① Envoyer les détails (texte)',f_send2:'② Envoyer l’audio',f_close:'Fermer',f_head:'🔧 Panne machine',f_by:'Signalé par',f_time:'Heure',f_nomic:'Microphone indisponible. Autorisez-le ou écrivez la note.',f_pick:'Choisissez la machine',f_empty:'Écrivez une note ou enregistrez un message vocal',f_saved:'Partage du fichier audio impossible, il a été téléchargé : joignez-le dans WhatsApp.'}});

const pickType = () => ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(x => window.MediaRecorder && MediaRecorder.isTypeSupported(x)) || '';

// تحويل التسجيل إلى WAV (صيغة يقبلها واتساب كملف صوتي) 16kHz أحادي
async function toWav(blob) {
  const AC = window.AudioContext || window.webkitAudioContext, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new AC();
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const rate = 16000, off = new OAC(1, Math.max(1, Math.ceil(buf.duration * rate)), rate);
    const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
    const pcm = (await off.startRendering()).getChannelData(0);
    const out = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); out.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, pcm.length * 2, true);
    pcm.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true));
    return new Blob([out], { type: 'audio/wav' });
  } finally { try { ctx.close(); } catch (e) {} }
}

export async function faultDialog() {
  const r = await sb.from('machines').select('id,name,active').order('code');
  const mc = (r.data || []).filter(x => x.active !== false);
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;z-index:90';
  d.innerHTML = `<div class="card f" style="width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:16px 16px 0 0"><b style="font-size:18px">${t('f_head')} — ${t('f_title')}</b>
    <small>${t('f_mc')}</small><div id="f_m" style="display:flex;flex-wrap:wrap;gap:8px">${mc.map(x => `<button type="button" class="chip" data-m="${x.id}">${esc(x.name)}</button>`).join('')}</div>
    <textarea id="f_n" rows="3" placeholder="${t('f_note')}" style="font-size:16px"></textarea>
    <button type="button" class="chip" id="f_u">${t('f_urgent')}</button>
    <button type="button" class="btn out" id="f_r" style="min-height:56px;font-size:18px">${t('f_rec')}</button>
    <audio id="f_a" controls hidden style="width:100%"></audio>
    <div class="err" id="f_e" role="alert"></div>
    <div style="position:sticky;bottom:0;background:#fff;padding:8px 0;display:flex;flex-direction:column;gap:8px">
    <button class="btn" id="f_s" style="min-height:56px;font-size:18px">${t('f_send')}</button><button class="btn" id="f_s2" hidden style="min-height:56px;font-size:18px;background:#1B7F3B">${t('f_send2')}</button><button class="btn out" id="f_c" style="min-height:52px">${t('f_close')}</button></div></div>`;
  document.body.appendChild(d);
  const q = x => d.querySelector(x), err = x => (q('#f_e').textContent = x);
  let mcId = '', urgent = false, rec = null, chunks = [], blob = null, stream = null, mime = '';
  q('#f_c').onclick = () => { try { rec && rec.state !== 'inactive' && rec.stop(); stream && stream.getTracks().forEach(x => x.stop()); } catch (e) {} d.remove(); };
  q('#f_m').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mcId = b.dataset.m; d.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); };
  q('#f_u').onclick = e => { urgent = !urgent; e.target.classList.toggle('on', urgent); };
  q('#f_r').onclick = async () => {
    err('');
    if (rec && rec.state === 'recording') { rec.stop(); return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mime = pickType();
      rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      chunks = []; blob = null; q('#f_a').hidden = true;
      rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach(x => x.stop());
        blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' });
        try { blob = await toWav(blob); } catch (e) { console.warn('wav convert failed', e); }
        const a = q('#f_a'); a.src = URL.createObjectURL(blob); a.hidden = false;
        q('#f_r').textContent = t('f_again');
        q('#f_s2').hidden = false;
      };
      rec.start();
      q('#f_r').textContent = t('f_stop');
    } catch (e) { console.warn(e); err(t('f_nomic')); }
  };
  q('#f_s').onclick = () => {
    const note = q('#f_n').value.trim();
    if (!mcId) return err(t('f_pick'));
    const m = mc.find(x => x.id === mcId);
    const text = [`${urgent ? '🚨 ' : ''}${t('f_head')}`, `${t('f_mc')}: ${m ? m.name : ''}`, note && note, `${t('f_by')}: ${S.profile.full_name || ''}`, `${t('f_time')}: ${new Date().toLocaleString('fr-FR')}`].filter(Boolean).join('\n');
    err('');
    window.open(waLink(text), '_blank');
  };
  q('#f_s2').onclick = async () => {
    if (!blob) return err(t('f_empty'));
    err('');
    const base = (blob.type || 'audio/webm').split(';')[0];
    const ext = base.includes('wav') ? 'wav' : base.includes('mp4') ? 'm4a' : base.includes('ogg') ? 'ogg' : 'webm';
    const file = new File([blob], `panne-${Date.now()}.${ext}`, { type: base.includes('mp4') ? 'audio/x-m4a' : base });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; console.warn('share failed', e); }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    err(t('f_saved'));
  };
}
