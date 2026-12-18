// شريط «بدون إنترنت»: يظهر عند انقطاع الاتصال ويختفي عند عودته
const msg = () => (document.documentElement.lang === 'fr'
  ? '📴 Hors ligne : dernières données enregistrées, modifications suspendues jusqu’au retour d’Internet'
  : '📴 بدون إنترنت: تُعرض آخر بيانات محفوظة، والتعديل متوقف حتى يعود الاتصال');
let bar = null;
const show = () => {
  if (!bar) {
    bar = document.createElement('div');
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:200;background:#FACC15;color:#0B0D12;padding:8px 12px;text-align:center;font-weight:800;font-size:15px;box-shadow:0 2px 8px rgba(0,0,0,.2)';
    document.body.appendChild(bar);
  }
  bar.textContent = msg();
};
const hide = () => { if (bar) { bar.remove(); bar = null; } };
const upd = () => (navigator.onLine ? hide() : show());
window.addEventListener('online', upd);
window.addEventListener('offline', upd);
upd();
