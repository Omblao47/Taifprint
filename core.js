import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';

export const sb = createClient(
  'https://rierymzwgjdxccgfxitl.supabase.co',
  'sb_publishable_fvG1ZCdZ-nR210L5Hzr38A_x7DY7Ap8'
);

export const S = {
  profile: null,
  tab: null,
  branch: '',
  lang: localStorage.getItem('lang') || 'ar',
  homeFilter: '',
  history: []
};

export const T = {
  ar: {
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    login: 'دخول',
    logout: 'خروج',
    back: 'رجوع',
    loginErr: 'البريد أو كلمة المرور غير صحيحة',
    noProfile: 'حسابك غير مفعّل بعد. تواصل مع المدير.',
    hello: 'مرحباً',
    home: 'الرئيسية',
    production: 'الإنتاج',
    orders: 'الطلبات',
    stock: 'المخزون',
    tasks: 'مهامي',
    newOrders: 'طلبات جديدة',
    inProd: 'قيد الإنتاج',
    late: 'متأخرة',
    lowStock: 'مواد منخفضة',
    latest: 'أحدث الطلبات',
    none: 'لا توجد طلبات بعد',
    soon: 'يُبنى هذا القسم في الخطوة التالية',
    loading: 'جارٍ التحميل…',
    err: 'تعذّر تحميل البيانات',
    role: {
      manager: 'المدير',
      production_manager: 'مسؤول الإنتاج',
      sales: 'الاستقبال والمبيعات',
      operator: 'عامل إنتاج',
      storekeeper: 'مسؤول المخزون'
    },
    st: {
      received: 'جديدة',
      quoted: 'عرض سعر',
      design: 'تصميم',
      awaiting_approval: 'بانتظار الموافقة',
      approved: 'معتمدة',
      production: 'قيد الإنتاج',
      quality_check: 'مراقبة الجودة',
      ready: 'جاهزة للتسليم',
      delivered: 'مُسلَّمة',
      cancelled: 'ملغاة'
    }
  },
  fr: {
    email: 'E-mail',
    password: 'Mot de passe',
    login: 'Connexion',
    logout: 'Déconnexion',
    back: 'Retour',
    loginErr: 'E-mail ou mot de passe incorrect',
    noProfile: "Votre compte n'est pas encore activé. Contactez l'administrateur.",
    hello: 'Bonjour',
    home: 'Accueil',
    production: 'Production',
    orders: 'Commandes',
    stock: 'Stock',
    tasks: 'Mes tâches',
    newOrders: 'Nouvelles commandes',
    inProd: 'En production',
    late: 'En retard',
    lowStock: 'Stock bas',
    latest: 'Dernières commandes',
    none: 'Aucune commande',
    soon: 'Cette section arrive à la prochaine étape',
    loading: 'Chargement…',
    err: 'Chargement impossible',
    role: {
      manager: 'Administrateur',
      production_manager: 'Chef de production',
      sales: 'Commercial / Réception',
      operator: 'Opérateur',
      storekeeper: 'Magasinier'
    },
    st: {
      received: 'Nouvelle',
      
