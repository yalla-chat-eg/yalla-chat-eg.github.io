/* Yalla Chat — phase 1 client. Supabase handles auth, data and realtime; every table is protected by RLS. */
(function () {
  'use strict';
  const cfg = window.YC_CONFIG;
  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const view = () => $('#view');
  const state = { user: null, profile: null, lang: localStorage.getItem('yc_lang') || 'ar', channel: null };
  let booting = true;

  /* ---------- i18n ---------- */
  const T = {
    ar: {
      'nav.login': 'تسجيل دخول', 'nav.register': 'إنشاء حساب', 'nav.online': 'الموجودين حالياً', 'nav.groups': 'الجروبات',
      'nav.talent': 'معركة المواهب', 'nav.channels': 'القنوات', 'nav.install': 'تثبيت التطبيق', 'nav.lang': 'اللغات',
      'bn.profile': 'بروفايلي', 'bn.notif': 'إشعارات', 'bn.friends': 'أصدقاء', 'bn.activity': 'أنشطة', 'bn.posts': 'المنشورات', 'bn.messages': 'رسايل', 'bn.home': 'الرئيسية',
      'home.search': 'ابحث هنا', 'home.filters': 'فلاتر البحث', 'home.results': 'نتائج البحث',
      'home.empty': 'لم يتم العثور على نتائج حاول تغيير عوامل التصفية أو مصطلح البحث',
      'guest.title': 'جرّب الموقع بسرعة دون إنشاء حساب', 'guest.sub': 'دخول فوري باسم مستعار، و تقدر تعمل حساب بعدين.',
      'guest.btn': 'دخول كزائر', 'auth.login': 'تسجيل دخول', 'auth.register': 'إنشاء حساب', 'auth.guest': 'دخول الزوار',
      'auth.email': 'الإيميل أو اليوزر', 'auth.password': 'كلمة السر', 'auth.remember': 'افتكرني', 'auth.forgot': 'نسيت كلمة السر؟',
      'auth.username': 'اسم المستخدم', 'auth.confirm': 'تأكيد كلمة السر', 'auth.gender': 'النوع', 'auth.terms': 'أوافق على الشروط و سياسة الخصوصية',
      'auth.male': 'ذكر', 'auth.female': 'أنثى', 'auth.create': 'إنشاء الحساب', 'auth.guestName': 'اسم الزائر',
      'groups.title': 'الجروبات', 'groups.sub': 'غرف و مجتمعات', 'pkg.title': 'الباقات المتاحة', 'pkg.sel': 'تفاصيل الباقة المختارة',
      'pkg.gateway': 'بوابات الدفع المتاحة', 'pkg.continue': 'متابعة', 'pkg.cancel': 'إلغاء',
      'rooms.title': 'الغرف', 'rooms.sub': 'اختار غرفة و ابدأ الكلام', 'chat.placeholder': 'اكتب رسالتك...', 'chat.send': 'إرسال',
      'profile.title': 'البروفايل', 'profile.edit': 'تعديل البروفايل', 'profile.save': 'حفظ', 'profile.logout': 'تسجيل خروج',
      'admin.title': 'لوحة الإدارة', 'admin.users': 'الأعضاء', 'admin.reports': 'البلاغات', 'admin.ban': 'حظر', 'admin.unban': 'فك الحظر',
      'admin.makeAdmin': 'ترقية لأدمن', 'admin.makeUser': 'إرجاع عضو', 'common.loading': 'جاري التحميل...', 'common.none': 'لا يوجد'
    },
    en: {
      'nav.login': 'Login', 'nav.register': 'Create account', 'nav.online': 'Online now', 'nav.groups': 'Groups',
      'nav.talent': 'Talent battle', 'nav.channels': 'Channels', 'nav.install': 'Install app', 'nav.lang': 'Language',
      'bn.profile': 'Profile', 'bn.notif': 'Alerts', 'bn.friends': 'Friends', 'bn.activity': 'Activity', 'bn.posts': 'Posts', 'bn.messages': 'Chats', 'bn.home': 'Home',
      'home.search': 'Search here', 'home.filters': 'Filters', 'home.results': 'Results',
      'home.empty': 'No results found. Try changing the filters or the search term.',
      'guest.title': 'Try the site fast without an account', 'guest.sub': 'Instant entry with a nickname, register later.',
      'guest.btn': 'Enter as guest', 'auth.login': 'Login', 'auth.register': 'Create account', 'auth.guest': 'Guest entry',
      'auth.email': 'Email or username', 'auth.password': 'Password', 'auth.remember': 'Remember me', 'auth.forgot': 'Forgot password?',
      'auth.username': 'Username', 'auth.confirm': 'Confirm password', 'auth.gender': 'Gender', 'auth.terms': 'I accept the terms and privacy policy',
      'auth.male': 'Male', 'auth.female': 'Female', 'auth.create': 'Create account', 'auth.guestName': 'Guest name',
      'groups.title': 'Groups', 'groups.sub': 'Rooms and communities', 'pkg.title': 'Available packages', 'pkg.sel': 'Selected package',
      'pkg.gateway': 'Available payment gateways', 'pkg.continue': 'Continue', 'pkg.cancel': 'Cancel',
      'rooms.title': 'Rooms', 'rooms.sub': 'Pick a room and start talking', 'chat.placeholder': 'Write a message...', 'chat.send': 'Send',
      'profile.title': 'Profile', 'profile.edit': 'Edit profile', 'profile.save': 'Save', 'profile.logout': 'Log out',
      'admin.title': 'Admin panel', 'admin.users': 'Members', 'admin.reports': 'Reports', 'admin.ban': 'Ban', 'admin.unban': 'Unban',
      'admin.makeAdmin': 'Make admin', 'admin.makeUser': 'Make member', 'common.loading': 'Loading...', 'common.none': 'Nothing yet'
    }
  };
  const t = (k) => (T[state.lang] && T[state.lang][k]) || T.ar[k] || k;
  function applyLang(lang) {
    state.lang = lang; localStorage.setItem('yc_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
    if (!booting) render();
  }

  /* ---------- ui helpers ---------- */
  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    $('#toastRoot').appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }
  function modal(html) {
    const root = $('#modalRoot');
    root.innerHTML = '<div class="modal">' + html + '</div>';
    root.hidden = false;
    root.onclick = (e) => { if (e.target === root) closeModal(); };
    return root;
  }
  function closeModal() { const r = $('#modalRoot'); r.hidden = true; r.innerHTML = ''; }
  window.YC = { toast, modal, closeModal };
  const initials = (name) => (String(name || '?').trim().charAt(0) || '?').toUpperCase();
  const timeAgo = (iso) => {
    const ar = state.lang !== 'en';
    const d = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    const mins = Math.floor(d / 60), hrs = Math.floor(d / 3600), days = Math.floor(d / 86400);
    if (d < 45) return ar ? 'الآن' : 'now';
    if (mins < 60) {
      const n = Math.max(1, mins);
      if (!ar) return n + (n === 1 ? ' minute ago' : ' minutes ago');
      if (n === 1) return 'منذ دقيقة';
      if (n === 2) return 'منذ دقيقتين';
      if (n <= 10) return 'منذ ' + n + ' دقائق';
      return 'منذ ' + n + ' دقيقة';
    }
    if (hrs < 24) {
      const n = Math.max(1, hrs);
      if (!ar) return n + (n === 1 ? ' hour ago' : ' hours ago');
      if (n === 1) return 'منذ ساعة';
      if (n === 2) return 'منذ ساعتين';
      if (n <= 10) return 'منذ ' + n + ' ساعات';
      return 'منذ ' + n + ' ساعة';
    }
    if (days < 7) {
      const n = Math.max(1, days);
      if (!ar) return n === 1 ? 'yesterday' : n + ' days ago';
      if (n === 1) return 'أمس';
      if (n === 2) return 'منذ يومين';
      return 'منذ ' + n + ' أيام';
    }
    return new Date(iso).toLocaleDateString(ar ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  /* ---------- auth ---------- */
  async function loadSession() {
    const { data } = await sb.auth.getSession();
    state.user = data.session ? data.session.user : null;
    if (state.user) await loadProfile();
    paintHeader();
    return state.user;
  }
  async function loadProfile() {
    if (!state.user) { state.profile = null; return null; }
    const { data, error } = await sb.from('profiles').select('*').eq('id', state.user.id).maybeSingle();
    if (error) { console.warn(error); }
    state.profile = data || null;
    return state.profile;
  }
  function paintHeader() {
    const on = !!state.user;
    document.body.classList.toggle('logged-in', on);
    const l = $('#hdrLogin'), r = $('#hdrRegister');
    if (l) l.hidden = on; if (r) r.hidden = on;
    const name = state.profile && (state.profile.display_name || state.profile.username);
    if (on && l) {
      l.hidden = false; l.textContent = name || 'بروفايلي'; l.href = '#/profile'; l.className = 'btn btn-ghost';
      r.hidden = true;
    }
  }
  async function signUp({ email, username, password, gender }) {
    if (username && username.length < 3) throw new Error('اسم المستخدم لازم 3 حروف على الأقل');
    if (password.length < 8) throw new Error('كلمة السر لازم 8 حروف على الأقل');
    const { data: taken } = await sb.rpc('username_taken', { p_username: username });
    if (taken) throw new Error('اسم المستخدم محجوز، اختار غيره');
    const { data, error } = await sb.auth.signUp({
      email, password,
      options: { data: { username, display_name: username, gender }, emailRedirectTo: location.origin + '/#/login' }
    });
    if (error) throw error;
    if (data.user && !data.session) return { needsConfirm: true };
    state.user = data.session ? data.session.user : null;
    await loadProfile(); paintHeader();
    return { needsConfirm: false };
  }
  async function signIn({ identifier, password }) {
    let email = identifier.trim();
    if (!email.includes('@')) {
      const { data, error } = await sb.rpc('email_for_username', { p_username: email });
      if (error) throw error;
      if (!data) throw new Error('مفيش حساب باليوزر ده');
      email = data;
    }
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      if (/confirm/i.test(error.message)) throw new Error('لازم تأكد إيميلك الأول. بص على صندوق الوارد.');
      if (/invalid/i.test(error.message)) throw new Error('الإيميل أو كلمة السر غلط');
      throw error;
    }
    state.user = data.user; await loadProfile(); paintHeader();
    return data.user;
  }
  async function signInGuest(name, gender) {
    const uname = (name || '').trim();
    if (uname.length < 2) throw new Error('اكتب اسم الزائر');
    const { data, error } = await sb.auth.signInAnonymously({
      options: { data: { display_name: uname, gender: gender || null } }
    });
    if (error) throw new Error('مش قادرين ندخلك كزائر دلوقتي، جرّب تاني');
    state.user = data.user;
    await loadProfile();
    if (state.profile && state.profile.display_name !== uname) {
      await sb.from('profiles').update({ display_name: uname }).eq('id', state.user.id);
      await loadProfile();
    }
    paintHeader();
    return data.user;
  }
  async function signOut() {
    await sb.auth.signOut();
    state.user = null; state.profile = null;
    paintHeader(); location.hash = '#/';
    toast('تم تسجيل الخروج', 'ok');
  }
  window.YCAuth = { signUp, signIn, signInGuest, signOut, loadSession, loadProfile };


  /* ---------- membership name colours ---------- */
  const nameColors = new Map();
  async function loadNameColors(ids) {
    const need = (ids || []).filter((id) => id && !nameColors.has(id));
    if (!need.length) return;
    try {
      const { data } = await sb.rpc('member_colors');
      (data || []).forEach((r) => { if (r && r.color) nameColors.set(r.user_id, { color: r.color }); });
      need.forEach((id) => { if (!nameColors.has(id)) nameColors.set(id, null); });
    } catch (e) { need.forEach((id) => nameColors.set(id, null)); }
  }
  const nameStyle = (id) => { const v = nameColors.get(id); return v && v.color ? ' style="color:' + v.color + '"' : ''; };
  const nameColorOf = (id) => { const v = nameColors.get(id); return (v && v.color) || ''; };
  window.YCNames = { load: loadNameColors, style: nameStyle, color: nameColorOf, clear: () => nameColors.clear() };

  /* ---------- header wiring ---------- */
  function wireChrome() {
    $('#menuBtn').onclick = () => $('#mainNav').classList.toggle('open');
    const langBtn = $('#langBtn'), langMenu = $('#langMenu');
    langBtn.onclick = (e) => { e.stopPropagation(); langMenu.hidden = !langMenu.hidden; langBtn.setAttribute('aria-expanded', String(!langMenu.hidden)); };
    document.addEventListener('click', () => { langMenu.hidden = true; });
    $$('#langMenu button').forEach(b => b.onclick = () => { langMenu.hidden = true; applyLang(b.dataset.lang); });
    let deferred = null;
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
    $('#installBtn').onclick = async () => {
      if (deferred) { deferred.prompt(); deferred = null; $('#installBtn').hidden = true; }
      else toast('من متصفح الموبايل: شارك ← إضافة إلى الشاشة الرئيسية');
    };
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    sb.auth.onAuthStateChange((evt) => {
      if (evt === 'SIGNED_OUT') { state.user = null; state.profile = null; paintHeader(); }
      if (evt === 'SIGNED_IN' || evt === 'TOKEN_REFRESHED' || evt === 'USER_UPDATED') {
        const hadUser = !!state.user;
        sb.auth.getUser().then(({ data }) => {
          if (data && data.user) {
            state.user = data.user;
            loadProfile().then(() => { paintHeader(); if (!hadUser && !booting) render(); });
          }
        });
      }
    });
  }

  /* ---------- router ---------- */
  const routes = {};
  function parseHash() {
    const raw = (location.hash || '#/').replace(/^#/, '');
    const [path, qs] = raw.split('?');
    return { path: path || '/', params: new URLSearchParams(qs || '') };
  }
  async function render() {
    const { path, params } = parseHash();
    const seg = path.split('/').filter(Boolean);
    const raw = seg[0] || 'home';
    const ALIAS = { friends: 'users', friends_list: 'users' };
    const name = ALIAS[raw] || raw;
    const NAVALIAS = { dm: 'messages', thread: 'messages' };
    const navName = NAVALIAS[raw] || name;
    $$('.bn-item').forEach(a => a.classList.toggle('active', a.dataset.nav === navName || (navName === 'home' && a.dataset.nav === 'home2')));
    $$('.nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + path));
    document.body.classList.toggle('on-auth', name === 'login' || name === 'register');
    const fn = routes[name] || routes.home;
    try { await fn({ seg, params }); } catch (e) { console.error(e); view().innerHTML = '<div class="card"><p class="muted">حصل خطأ في تحميل الصفحة.</p></div>'; }
    document.body.classList.toggle('has-savebar', !!document.querySelector('#view .st-save'));
  }
  window.addEventListener('hashchange', () => { if (booting) return; $('#mainNav').classList.remove('open'); window.scrollTo({ top: 0 }); render(); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-link]');
    if (a && a.getAttribute('href') && a.getAttribute('href').startsWith('#')) { $('#mainNav').classList.remove('open'); }
  });
  window.YCRouter = { routes, render, parseHash, get state(){return state;}, get sb(){return sb;}, t, esc, avatarHtml: function(){return avatarHtml.apply(null, arguments);}, toast, modal, closeModal, timeAgo, loadProfile };

  /* ---------- shared pieces ---------- */
  const avatarHtml = (p, cls) => {
    const n = p && (p.display_name || p.username) || '?';
    if (p && p.avatar_url) return '<span class="avatar ' + (cls || '') + '"><img src="' + esc(p.avatar_url) + '" alt=""></span>';
    return '<span class="avatar ' + (cls || '') + '">' + esc(initials(n)) + '</span>';
  };
  const X_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const BOLT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5z"/></svg>';
  const authPanelHtml = (tab) => {
    tab = tab || 'login';
    return '' +
      '<div class="auth-screen" id="authPanel">' +
        '<button class="au-x" id="authClose" aria-label="إغلاق">' + X_SVG + '</button>' +
        '<div class="au-guest">' +
          '<div class="au-guest-t"><span class="au-bolt">' + BOLT_SVG + '</span>' + t('guest.title') + '</div>' +
          '<button class="au-guest-btn" id="guestBtn">الدخول كضيف</button>' +
        '</div>' +
        '<div class="au-welcome"><h1>مرحباً بك</h1>' +
          '<p>سجل دخولك أو اعمل حساب جديد عشان تفتح الغرف والرسايل والمتجر وكل حاجة.</p></div>' +
        '<div class="au-seg" id="authTabs">' +
          '<button data-tab="login" class="' + (tab === 'login' ? 'active' : '') + '">' + t('auth.login') + '</button>' +
          '<button data-tab="register" class="' + (tab === 'register' ? 'active' : '') + '">' + t('auth.register') + '</button>' +
        '</div>' +
        '<div id="authBody"></div>' +
      '</div>';
  };
  const loginFormHtml = () => '' +
    '<div class="form-msg" id="authMsg"></div>' +
    '<label class="au-field"><span>' + t('auth.email') + ' / ' + t('auth.username') + '</span>' +
      '<input class="input" id="liId" autocomplete="username" placeholder="name@mail.com"></label>' +
    '<label class="au-field"><span>' + t('auth.password') + '</span>' +
      '<input class="input" id="liPw" type="password" autocomplete="current-password" placeholder="••••••••"></label>' +
    '<label class="au-check"><input type="checkbox" id="liRemember" checked><span>' + t('auth.remember') + '</span></label>' +
    '<button class="btn au-submit" id="loginBtn">' + t('auth.login') + '</button>' +
    '<button class="au-link" id="forgotBtn">' + t('auth.forgot') + '</button>';
  const registerFormHtml = () => '' +
    '<div class="form-msg" id="authMsg"></div>' +
    '<label class="au-field"><span>' + t('auth.username') + ' <b class="req">*</b></span>' +
      '<input class="input" id="rgUser" placeholder="ahmed_92" autocomplete="username">' +
      '<small class="au-hint" id="rgUserHint">أحرف إنجليزية صغيرة وأرقام و . و _ فقط</small></label>' +
    '<label class="au-field"><span>البريد الإلكتروني <b class="req">*</b></span>' +
      '<input class="input" id="rgEmail" type="email" placeholder="name@mail.com" autocomplete="email"></label>' +
    '<label class="au-field"><span>' + t('auth.password') + ' <b class="req">*</b></span>' +
      '<input class="input" id="rgPw" type="password" placeholder="8 حروف على الأقل" autocomplete="new-password"></label>' +
    '<label class="au-field"><span>' + t('auth.confirm') + ' <b class="req">*</b></span>' +
      '<input class="input" id="rgPw2" type="password" autocomplete="new-password"></label>' +
    '<label class="au-field"><span>' + t('auth.gender') + '</span>' +
      '<select class="input" id="rgGender"><option value="">اختار</option>' +
      '<option value="male">' + t('auth.male') + '</option><option value="female">' + t('auth.female') + '</option></select></label>' +
    '<label class="au-check"><input type="checkbox" id="rgTerms"><span>أوافق على <a href="#/terms" data-link>شروط الاستخدام</a> و <a href="#/privacy" data-link>سياسة الخصوصية</a></span></label>' +
    '<button class="btn au-submit" id="registerBtn">' + t('auth.create') + '</button>';

  function mountAuthPanel(tab) {
    const body = $('#authBody');
    if (!body) return;
    const msg = (text, kind) => { const m = $('#authMsg'); if (m) { m.className = 'form-msg ' + kind; m.textContent = text; } };
    const draw = () => {
      body.innerHTML = tab === 'login' ? loginFormHtml() : registerFormHtml();
      $$('#authTabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
      if (tab === 'login') {
        $('#loginBtn').onclick = async () => {
          const btn = $('#loginBtn'); btn.disabled = true; btn.textContent = t('common.loading');
          try {
            await signIn({ identifier: $('#liId').value, password: $('#liPw').value });
            toast('أهلاً بيك 👋', 'ok'); location.hash = '#/rooms';
          } catch (e) { msg(e.message, 'error'); btn.disabled = false; btn.textContent = t('auth.login'); }
        };
        $('#forgotBtn').onclick = async () => {
          const id = $('#liId').value.trim();
          if (!id) return msg('اكتب إيميلك الأول', 'error');
          let email = id;
          if (!id.includes('@')) { const r = await sb.rpc('email_for_username', { p_username: id }); email = r.data || ''; }
          if (!email) return msg('مفيش حساب باليوزر ده', 'error');
          const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/#/login' });
          msg(error ? 'حصل خطأ، جرب تاني' : 'بعتنا لينك استرجاع على إيميلك', error ? 'error' : 'ok');
        };
      }
      if (tab === 'register') {
        const ru = $('#rgUser');
        if (ru) ru.addEventListener('input', () => {
          const ok = /^[a-z0-9._]{3,20}$/.test(ru.value.trim());
          const hint = $('#rgUserHint');
          if (hint) { hint.className = 'au-hint' + (ru.value && !ok ? ' bad' : ''); }
        });
        $('#registerBtn').onclick = async () => {
          const btn = $('#registerBtn');
          const pw = $('#rgPw').value, pw2 = $('#rgPw2').value;
          if (!/^[a-z0-9._]{3,20}$/.test($('#rgUser').value.trim())) return msg('اسم المستخدم: أحرف إنجليزية صغيرة وأرقام و . و _ فقط، من 3 لـ 20', 'error');
          if (pw !== pw2) return msg('كلمتين السر مش زي بعض', 'error');
          if (!$('#rgTerms').checked) return msg('لازم توافق على الشروط', 'error');
          btn.disabled = true; btn.textContent = t('common.loading');
          try {
            const gender = $('#rgGender').value || null;
            const r = await signUp({ email: $('#rgEmail').value.trim(), username: $('#rgUser').value.trim(), password: pw, gender });
            if (r.needsConfirm) { body.innerHTML = '<div class="form-msg ok">تم إنشاء الحساب ✅ بعتنا لينك تأكيد على إيميلك. أكد و بعدين سجل دخول.</div>'; return; }
            toast('تم إنشاء الحساب ✅', 'ok'); location.hash = '#/rooms';
          } catch (e) { msg(e.message, 'error'); btn.disabled = false; btn.textContent = t('auth.create'); }
        };
      }
    };
    $$('#authTabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
    const gBtn = $('#guestBtn');
    if (gBtn) gBtn.onclick = async () => {
      gBtn.disabled = true; const label = gBtn.textContent; gBtn.textContent = 'بندخل...';
      try {
        const nick = 'زائر ' + Math.floor(1000 + Math.random() * 9000);
        await signInGuest(nick, null);
        toast('دخلت كزائر', 'ok'); location.hash = '#/rooms';
      } catch (e) { msg(e.message, 'error'); gBtn.disabled = false; gBtn.textContent = label; }
    };
    const x = $('#authClose');
    if (x) x.onclick = () => { if (state.user) location.hash = '#/rooms'; else history.length > 1 ? history.back() : (location.hash = '#/rooms'); };
    draw();
  }

  /* ---------- home ---------- */
  routes.home = async () => {
    if (!state.user) return routes.login();
    const online = await sb.from('profiles').select('id,username,display_name,avatar_url,last_seen,role').order('last_seen', { ascending: false }).limit(8);
    const rooms = await sb.from('rooms').select('*').eq('is_active', true).order('member_count', { ascending: false }).limit(8);
    view().innerHTML = '' +
      '<div class="home-grid">' +
        '<div>' + authPanelHtml('login') + '</div>' +
        '<div>' +
          '<div class="guest-banner">' +
            '<span class="bolt">⚡</span>' +
            '<div><h3>' + t('guest.title') + '</h3><p>' + t('guest.sub') + '</p></div>' +
            '<div class="spacer"></div>' +
            '<button class="btn btn-primary" id="bannerGuest">' + t('guest.btn') + '</button>' +
            '<a class="btn btn-ghost" href="#/login" data-link>دخول</a>' +
          '</div>' +
          '<div class="section search-card">' +
            '<div class="search-main">' +
              '<input class="input" id="searchInput" placeholder="' + t('home.search') + '">' +
              '<button class="btn btn-primary" id="searchBtn">🔍</button>' +
            '</div>' +
            '<div class="search-filters" style="margin-top:8px">' +
              '<select class="select" id="fType"><option value="all">الكل</option><option value="users">أعضاء</option><option value="rooms">غرف</option></select>' +
              '<select class="select" id="fCountry"><option value="">كل البلاد</option><option value="EG">مصر</option><option value="SA">السعودية</option><option value="AE">الإمارات</option></select>' +
              '<select class="select" id="fState"><option value="">أي حالة</option><option value="online">متصل الآن</option></select>' +
            '</div>' +
            '<div id="searchResults" class="result-list"></div>' +
          '</div>' +
          '<div class="section">' +
            '<div class="section-head"><div><h2 class="section-title">الغرف</h2><p class="section-sub">الغرف المفتوحة في يلا شات</p></div><a class="btn btn-ghost" href="#/rooms" data-link>الكل</a></div>' +
            '<div class="groups-grid">' + (rooms.data || []).slice(0, 6).map(groupCard).join('') + '</div>' +
          '</div>' +

        '</div>' +
      '</div>';
    mountAuthPanel('login');
    const gb = $('#bannerGuest'); if (gb) gb.onclick = () => { $$('#authPanel .auth-tabs button')[2].click(); $('#authPanel').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    const doSearch = async () => {
      const q = $('#searchInput').value.trim();
      const type = $('#fType').value;
      const box = $('#searchResults');
      box.innerHTML = '<div class="row"><span class="spinner"></span><span class="muted small">جاري البحث...</span></div>';
      try {
        let html = '';
        if (type !== 'rooms') {
          let qy = sb.from('profiles').select('id,username,display_name,avatar_url,last_seen,role').is('deactivated_at', null).neq('visibility', 'nobody').limit(6);
          if (q) qy = qy.or('username.ilike.%' + q + '%,display_name.ilike.%' + q + '%');
          const { data } = await qy;
          html += (data || []).map(p => '<a class="result" href="#/profile?id=' + p.id + '" data-link>' + avatarHtml(p) + '<div><div style="font-weight:700">' + esc(p.display_name || p.username) + '</div><div class="small muted">@' + esc(p.username || '') + '</div></div><div class="spacer"></div><span class="dot-online"></span></a>').join('');
        }
        if (type !== 'users') {
          let qy = sb.from('rooms').select('*').eq('is_active', true).limit(6);
          if (q) qy = qy.or('name.ilike.%' + q + '%,description.ilike.%' + q + '%');
          const { data } = await qy;
          html += (data || []).map(r => '<a class="result" href="#/room?slug=' + r.slug + '" data-link><span class="avatar">' + esc(r.icon) + '</span><div><div style="font-weight:700">' + esc(r.name) + '</div><div class="small muted">' + r.member_count + ' عضو</div></div></a>').join('');
        }
        box.innerHTML = html || '<div class="empty"><div class="ico">🔍</div><p>' + t('home.empty') + '</p></div>';
      } catch (e) { box.innerHTML = '<div class="empty"><p>حصل خطأ في البحث، جرب تاني</p></div>'; }
    };
    $('#searchBtn').onclick = doSearch;
    $('#searchInput').addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
    $$('#fType,#fCountry,#fState').forEach(s => s.onchange = doSearch);
  };
  function groupCard(r) {
    return '<a class="group-card" href="#/room?slug=' + esc(r.slug) + '" data-link>' +
      '<span class="ico">' + esc(r.icon) + '</span>' +
      '<div style="min-width:0"><p class="group-name">' + esc(r.name) + (r.is_premium ? ' <span class="tag premium">مميز</span>' : '') + '</p>' +
      '<div class="group-meta"><span>' + r.member_count + ' عضو</span><span class="tag">' + esc(r.category) + '</span><span class="tag">مستوى ' + r.level + '</span></div></div>' +
      '</a>';
  }
  function pkgCard(p) {
    return '<div class="pkg" data-id="' + p.id + '"><h4>' + esc(p.name) + '</h4><div class="price">' + p.price_egp + ' ج.م</div>' +
      '<div class="small muted">' + p.days + ' يوم</div><ul>' + (p.features || []).map(f => '<li>' + esc(f) + '</li>').join('') + '</ul></div>';
  }
  function selectPackage(id) {
    const p = (window.__homePkgs || []).find(x => x.id === id); if (!p) return;
    $$('.pkg').forEach(el => el.classList.toggle('sel', el.dataset.id === id));
    $('#pkgDetail').innerHTML = '<h4 style="margin:0 0 4px">' + t('pkg.sel') + ': ' + esc(p.name) + '</h4>' +
      '<p class="muted small" style="margin:0 0 8px">' + p.price_egp + ' ج.م · ' + p.days + ' يوم</p>' +
      '<div class="small" style="font-weight:700;margin-bottom:6px">' + t('pkg.gateway') + '</div>' +
      '<div class="gw-list">' +
        '<label class="gw"><input type="radio" name="gw" value="instapay" checked> إنستاباي</label>' +
        '<label class="gw"><input type="radio" name="gw" value="vodafone"> فودافون كاش</label>' +
      '</div>' +
      '<div class="row" style="margin-top:12px"><button class="btn btn-primary" id="pkgGo">' + t('pkg.continue') + '</button>' +
      '<button class="btn btn-ghost" id="pkgCancel">' + t('pkg.cancel') + '</button></div>';
    $('#pkgCancel').onclick = () => { $('#pkgDetail').innerHTML = '<p class="muted small">اختار باقة تشوف تفاصيلها.</p>'; $$('.pkg').forEach(el => el.classList.remove('sel')); };
    $('#pkgGo').onclick = () => {
      if (!state.user) { toast('سجل دخول الأول عشان تشترك', 'err'); location.hash = '#/login'; return; }
      toast('الاشتراك و الشحن هيتفتحوا في المرحلة الجاية (المحفظة و الدفع)');
    };
  }

  /* ---------- rooms list ---------- */
  routes.rooms = async () => {
    if (!state.user) { location.hash = '#/login'; return; }
    const { data } = await sb.from('rooms').select('*').eq('is_active', true).order('member_count', { ascending: false });
    view().innerHTML = '<div class="section-head"><div><h1 class="section-title">' + t('rooms.title') + '</h1><p class="section-sub">' + t('rooms.sub') + '</p></div></div>' +
      '<div class="rooms-grid">' + (data || []).map(r => '<a class="group-card" href="#/room?slug=' + esc(r.slug) + '" data-link><span class="ico">' + esc(r.icon) + '</span><div style="min-width:0"><p class="group-name">' + esc(r.name) + '</p><div class="group-meta"><span>' + r.member_count + ' عضو</span><span class="tag">' + esc(r.category) + '</span></div></div></a>').join('') + '</div>';
  };

  /* ---------- single room with realtime chat ---------- */
  routes.room = async ({ params }) => {
    if (!state.user) { location.hash = '#/login'; return; }
    const slug = params.get('slug') || '';
    let { data: room } = await sb.from('rooms').select('*').eq('slug', slug).eq('is_active', true).maybeSingle();
    if (!room) {
      /* a hidden or unknown room falls back to the room that is open, never an error */
      const { data: fallback } = await sb.from('rooms').select('*').eq('is_active', true).order('member_count', { ascending: false }).limit(1).maybeSingle();
      if (!fallback) { view().innerHTML = '<div class="card"><p>مفيش غرف مفتوحة دلوقتي.</p></div>'; return; }
      if (slug) toast('الغرفة دي مقفولة دلوقتي، فتحنالك ' + fallback.name, 'ok');
      location.hash = '#/room?slug=' + fallback.slug;
      return;
    }
    view().innerHTML = '<div class="chat-wrap">' +
      '<div class="chat-head"><a href="#/rooms" data-link class="icon-btn chat-back" aria-label="رجوع">→</a><span class="avatar sm">' + esc(room.icon) + '</span>' +
      '<div class="chat-title"><b>' + esc(room.name) + '</b><span class="small muted" id="roomOnline">' + room.member_count + ' عضو</span></div>' +
      '<button class="chat-leave" id="leaveRoom">خروج</button></div>' +
      '<div class="chat-body" id="chatBody"><div class="row"><span class="spinner"></span></div></div>' +
      '<div class="typing" id="typing"></div>' +
      '<div class="chat-foot"><input class="input" id="msgInput" placeholder="' + t('chat.placeholder') + '" maxlength="2000"><button class="btn btn-primary" id="sendBtn">' + t('chat.send') + '</button></div>' +
      '</div>';
    const body = $('#chatBody');
    const me = state.profile || {};
    const renderMsg = (m) => {
      const mine = m.user_id === state.user.id;
      const who = m.profile || {};
      const av = avatarHtml(who, 'sm');
      const avWrapped = mine && nameColorOf(m.user_id) ? '<span class="me-ring" style="border-color:' + nameColorOf(m.user_id) + '">' + av + '</span>' : av;
      return '<div class="msg ' + (mine ? 'mine' : '') + '" data-id="' + m.id + '">' + avWrapped +
        '<div class="msg-col"><div class="bubble">' + (!mine ? '<div class="who"' + nameStyle(m.user_id) + '>' + esc(who.display_name || who.username || 'عضو') +
          (who.verified_until && new Date(who.verified_until) > new Date() ? '<span class="p5-vtick">✔</span>' : '') +
          (who.title ? '<span class="p5-ttick">' + esc(who.title) + '</span>' : '') + '</div>' : '') + esc(m.body) + '</div>' +
        '<div class="meta"><span class="time">' + timeAgo(m.created_at) + '</span>' +
        (mine ? '<button class="msg-act" data-del="' + m.id + '">حذف</button>' : '<button class="msg-act" data-report="' + m.id + '">بلاغ</button>') + '</div></div></div>';
    };
    const load = async () => {
      const { data } = await sb.from('messages').select('id,body,user_id,created_at,profiles(username,display_name,avatar_url,title,verified_until)').eq('room_id', room.id).is('deleted_at', null).order('created_at', { ascending: true }).limit(120);
      const rows = (data || []).map(m => ({ ...m, profile: m.profiles }));
      await loadNameColors(rows.map((r) => r.user_id));
      body.innerHTML = rows.length ? rows.map(renderMsg).join('') : '<div class="empty"><div class="ico">💬</div><p>لسه مفيش رسايل. ابدأ إنت.</p></div>';
      body.scrollTop = body.scrollHeight;
      await sb.from('room_reads').upsert({ user_id: state.user.id, room_id: room.id, last_read_at: new Date().toISOString() });
    };
    await load();
    const ch = sb.channel('room:' + room.id, { config: { presence: { key: state.user.id } } });
    ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.' + room.id }, async (payload) => {
      const m = payload.new;
      if (m.user_id === state.user.id) return;
      const { data: p } = await sb.from('profiles').select('username,display_name,avatar_url,title,verified_until').eq('id', m.user_id).maybeSingle();
      body.insertAdjacentHTML('beforeend', renderMsg({ ...m, profile: p || {} }));
      body.scrollTop = body.scrollHeight;
    });
    ch.on('broadcast', { event: 'typing' }, (msg) => {
      if (msg.payload.user_id === state.user.id) return;
      $('#typing').textContent = (msg.payload.name || 'عضو') + ' بيكتب...';
      clearTimeout(window.__typingT);
      window.__typingT = setTimeout(() => { $('#typing').textContent = ''; }, 2500);
    });
    ch.on('presence', { event: 'sync' }, () => {
      const n = Object.keys(ch.presenceState() || {}).length;
      const el = $('#roomOnline'); if (el) el.textContent = Math.max(n, 1) + ' متصل الآن';
    });
    await ch.subscribe(async (status) => { if (status === 'SUBSCRIBED') await ch.track({ name: me.display_name || me.username || 'عضو' }); });
    state.channel = ch;
    const send = async () => {
      const input = $('#msgInput'); const text = input.value.trim();
      if (!text) return;
      input.value = '';
      const { error } = await sb.from('messages').insert({ room_id: room.id, user_id: state.user.id, body: text });
      if (error) { toast(error.message, 'err'); input.value = text; return; }
      body.insertAdjacentHTML('beforeend', renderMsg({ id: 'tmp' + Date.now(), body: text, user_id: state.user.id, created_at: new Date().toISOString(), profile: me }));
      body.scrollTop = body.scrollHeight;
      await sb.from('rooms').update({ last_message_at: new Date().toISOString() }).eq('id', room.id);
    };
    $('#sendBtn').onclick = send;
    let typingSent = 0;
    $('#msgInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    $('#msgInput').addEventListener('input', () => {
      const now = Date.now();
      if (now - typingSent > 2000) { typingSent = now; ch.send({ type: 'broadcast', event: 'typing', payload: { user_id: state.user.id, name: me.display_name || me.username } }); }
    });
    $('#leaveRoom').onclick = async () => { await sb.removeChannel(ch); location.hash = '#/rooms'; };
    body.addEventListener('click', async (e) => {
      const del = e.target.closest('[data-del]'); const rep = e.target.closest('[data-report]');
      if (del) {
        const id = del.getAttribute('data-del');
        const { error } = await sb.from('messages').update({ deleted_at: new Date().toISOString() }).eq('id', id);
        if (error) toast(error.message, 'err'); else { const el = body.querySelector('[data-id="' + id + '"]'); if (el) el.remove(); toast('اتحذفت', 'ok'); }
      }
      if (rep) {
        const id = rep.getAttribute('data-report');
        modal('<h3>بلاغ عن رسالة</h3><label class="field"><span>السبب</span><input class="input" id="repWhy" placeholder="اكتب السبب"></label><div class="row"><button class="btn btn-primary" id="repSend">إرسال البلاغ</button><button class="btn btn-ghost" id="repCancel">إلغاء</button></div>');
        $('#repCancel').onclick = closeModal;
        $('#repSend').onclick = async () => {
          const reason = $('#repWhy').value.trim() || 'بدون سبب';
          const { error } = await sb.from('reports').insert({ message_id: id, reporter_id: state.user.id, reason });
          closeModal();
          toast(error ? error.message : 'تم إرسال البلاغ ✅', error ? 'err' : 'ok');
        };
      }
    });
    window.addEventListener('hashchange', () => { if (state.channel) { sb.removeChannel(state.channel); state.channel = null; } }, { once: true });
  };

  /* ---------- profile ---------- */
  routes.profile = async ({ params }) => {
    if (!state.user) { location.hash = '#/login'; return; }
    const id = params.get('id') || state.user.id;
    const { data: p } = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
    if (!p) { view().innerHTML = '<div class="card"><p>البروفايل مش موجود.</p></div>'; return; }
    await loadNameColors([p.id]);
    const mine = id === state.user.id;
    const staff = state.profile && (state.profile.role === 'admin' || state.profile.role === 'moderator');
    view().innerHTML = '<div class="card" style="text-align:center">' + avatarHtml(p, 'lg') +
      '<h1 style="margin:10px 0 2px;font-size:20px"' + nameStyle(p.id) + '>' + esc(p.display_name || p.username) + '</h1>' +
      '<div class="muted small">@' + esc(p.username || '') + (p.role !== 'user' ? ' · ' + esc(p.role) : '') + (p.is_guest ? ' · زائر' : '') + '</div>' +
      '<p style="margin:10px 0 0">' + esc(p.bio || 'مفيش بايو لسه') + '</p>' +
      '<div class="row" style="justify-content:center;margin-top:12px;gap:8px;flex-wrap:wrap">' +
        (mine ? '<button class="btn btn-ghost" id="editProfile">' + t('profile.edit') + '</button><button class="btn btn-ghost" id="logoutBtn">' + t('profile.logout') + '</button>' : '') +
        (staff ? '<a class="btn btn-ghost" href="#/admin" data-link>' + t('admin.title') + '</a>' : '') +
      '</div></div>' +
      '<div class="section"><div class="section-head"><h2 class="section-title">معلومات</h2></div><div class="card small muted">' +
        '<div>البلد: ' + esc(p.country || '—') + '</div>' +
        '<div>النوع: ' + (p.show_gender ? esc(p.gender || '—') : 'مخفي') + '</div>' +
        '<div>آخر ظهور: ' + timeAgo(p.last_seen) + '</div>' +
        '<div>عضو من: ' + new Date(p.created_at).toLocaleDateString('ar-EG') + '</div>' +
      '</div></div>';
    if (mine) {
      $('#logoutBtn').onclick = signOut;
      $('#editProfile').onclick = () => {
        modal('<h3>' + t('profile.edit') + '</h3>' +
          '<label class="field"><span>الاسم الظاهر</span><input class="input" id="epName" value="' + esc(p.display_name || '') + '"></label>' +
          '<label class="field"><span>البايو</span><textarea class="textarea" id="epBio" rows="3">' + esc(p.bio || '') + '</textarea></label>' +
          '<label class="check" style="margin-bottom:12px"><input type="checkbox" id="epGender"' + (p.show_gender ? ' checked' : '') + '> إظهار النوع في البروفايل</label>' +
          '<div class="row"><button class="btn btn-primary" id="epSave">' + t('profile.save') + '</button><button class="btn btn-ghost" id="epCancel">' + t('pkg.cancel') + '</button></div>');
        $('#epCancel').onclick = closeModal;
        $('#epSave').onclick = async () => {
          const { error } = await sb.from('profiles').update({ display_name: $('#epName').value.trim(), bio: $('#epBio').value.trim(), show_gender: $('#epGender').checked }).eq('id', state.user.id);
          closeModal();
          if (error) return toast(error.message, 'err');
          await loadProfile(); toast('اتحفظ ✅', 'ok'); render();
        };
      };
    }
  };

  /* ---------- users directory ---------- */
  routes.users = async () => {
    const { data } = await sb.from('profiles').select('id,username,display_name,avatar_url,last_seen,role,country').order('last_seen', { ascending: false }).limit(50);
    view().innerHTML = '<div class="section-head"><div><h1 class="section-title">الموجودين حالياً</h1><p class="section-sub">' + (data || []).length + ' عضو</p></div></div>' +
      '<div class="auth-tabs" style="max-width:420px"><button class="active">الكل</button><button id="tabFriends">الأصدقاء</button><button id="tabFollow">أتابعهم</button></div>' +
      '<div class="result-list">' + (data || []).map(p => '<a class="result" href="#/profile?id=' + p.id + '" data-link>' + avatarHtml(p) +
        '<div style="min-width:0"><div style="font-weight:700">' + esc(p.display_name || p.username) + ' ' + (p.role !== 'user' ? '<span class="tag premium">' + esc(p.role) + '</span>' : '') + '</div>' +
        '<div class="small muted">@' + esc(p.username || '') + ' · ' + timeAgo(p.last_seen) + '</div></div><div class="spacer"></div><span class="dot-online"></span></a>').join('') + '</div>';
    const emptyFor = (label) => { view().querySelector('.result-list').innerHTML = '<div class="empty"><div class="ico">👥</div><p>' + label + ' — القائمة دي هتتفتح مع ميزة الأصدقاء في التحديث الجاي.</p></div>'; };
    $('#tabFriends').onclick = () => emptyFor('الأصدقاء');
    $('#tabFollow').onclick = () => emptyFor('أتابعهم');
  };

  /* ---------- groups ---------- */
  routes.groups = async () => {
    const { data } = await sb.from('rooms').select('*').eq('is_active', true).order('member_count', { ascending: false });
    view().innerHTML = '<div class="section-head"><div><h1 class="section-title">' + t('groups.title') + '</h1><p class="section-sub">' + t('groups.sub') + '</p></div></div>' +
      '<div class="groups-grid">' + (data || []).map((r, i) => '<div class="group-card"><span class="tag rank">' + (i + 1) + '</span><span class="ico">' + esc(r.icon) + '</span>' +
        '<div style="min-width:0;flex:1"><p class="group-name">' + esc(r.name) + '</p><div class="group-meta"><span>' + r.member_count + ' عضو</span><span class="tag">' + esc(r.category) + '</span>' + (r.is_premium ? '<span class="tag premium">مميز</span>' : '') + '</div></div>' +
        '<a class="btn btn-ghost" href="#/room?slug=' + esc(r.slug) + '" data-link>دخول</a></div>').join('') + '</div>';
  };

  /* ---------- admin ---------- */
  routes.admin = async () => {
    if (!state.profile || (state.profile.role !== 'admin' && state.profile.role !== 'moderator')) { view().innerHTML = '<div class="card"><p>الصفحة دي للإدارة بس.</p></div>'; return; }
    const users = await sb.from('profiles').select('id,username,display_name,role,status,is_guest,created_at').order('created_at', { ascending: false }).limit(60);
    const reps = await sb.from('reports').select('id,reason,status,created_at,message_id,reporter_id').eq('status', 'open').limit(40);
    view().innerHTML = '<div class="section-head"><h1 class="section-title">' + t('admin.title') + '</h1></div>' +
      '<div class="card"><h3 style="margin:0 0 10px;font-size:15px">' + t('admin.users') + ' (' + (users.data || []).length + ')</h3><div id="adminUsers" class="result-list">' +
      (users.data || []).map(u => '<div class="result"><span class="avatar sm">' + esc(initials(u.display_name || u.username)) + '</span>' +
        '<div style="min-width:0"><div style="font-weight:700">' + esc(u.display_name || u.username) + (u.is_guest ? ' <span class="tag">زائر</span>' : '') + (u.status === 'banned' ? ' <span class="tag" style="color:#FF9B9B;border-color:#7a2c2c">محظور</span>' : '') + '</div>' +
        '<div class="small muted">@' + esc(u.username || '') + ' · ' + esc(u.role) + '</div></div><div class="spacer"></div>' +
        '<button class="btn btn-ghost" data-ban="' + u.id + '" data-cur="' + u.status + '">' + (u.status === 'banned' ? t('admin.unban') : t('admin.ban')) + '</button>' +
        '<button class="btn btn-ghost" data-role="' + u.id + '" data-cur="' + u.role + '">' + (u.role === 'user' ? t('admin.makeAdmin') : t('admin.makeUser')) + '</button></div>').join('') +
      '</div></div>' +
      '<div class="card section"><h3 style="margin:0 0 10px;font-size:15px">' + t('admin.reports') + ' (' + (reps.data || []).length + ')</h3>' +
      ((reps.data || []).length ? (reps.data || []).map(r => '<div class="result"><div><div>' + esc(r.reason) + '</div><div class="small muted">' + timeAgo(r.created_at) + '</div></div><div class="spacer"></div><button class="btn btn-ghost" data-resolve="' + r.id + '">تم</button></div>').join('') : '<p class="muted small">مفيش بلاغات مفتوحة.</p>') +
      '</div>';
    view().addEventListener('click', async (e) => {
      const ban = e.target.closest('[data-ban]'), role = e.target.closest('[data-role]'), res = e.target.closest('[data-resolve]');
      if (ban) {
        const id = ban.getAttribute('data-ban'), cur = ban.getAttribute('data-cur');
        const { error } = await sb.from('profiles').update({ status: cur === 'banned' ? 'active' : 'banned' }).eq('id', id);
        if (error) return toast(error.message, 'err');
        toast('اتحدث ✅', 'ok'); render();
      }
      if (role) {
        const id = role.getAttribute('data-role'), cur = role.getAttribute('data-cur');
        if (state.profile.role !== 'admin') return toast('الأدمن بس يقدر يغير الرتب', 'err');
        const { error } = await sb.from('profiles').update({ role: cur === 'user' ? 'admin' : 'user' }).eq('id', id);
        if (error) return toast(error.message, 'err');
        toast('اتحدث ✅', 'ok'); render();
      }
      if (res) {
        await sb.from('reports').update({ status: 'resolved' }).eq('id', res.getAttribute('data-resolve'));
        toast('اتقفل البلاغ', 'ok'); render();
      }
    });
  };

  /* ---------- placeholders that are honest about state ---------- */
  const soon = (title, note) => { view().innerHTML = '<div class="card"><h1 class="section-title" style="margin:0 0 6px">' + esc(title) + '</h1><p class="muted small">' + esc(note) + '</p></div>'; };
  routes.notifications = () => soon('الإشعارات', 'مركز الإشعارات جاي مع الدفعات الجاية.');
  routes.activity = () => soon('الأنشطة', 'نشاطك و إحصائياتك جايين مع الدفعات الجاية.');
  routes.talent = () => soon('معركة المواهب', 'قسم معركة المواهب جاي في تحديث لاحق.');
  routes.channels = () => soon('القنوات', 'قنوات البث جاية مع الصوت و الفيديو (المرحلة 2).');
  routes.login = async () => { view().innerHTML = '<div style="max-width:420px;margin:0 auto">' + authPanelHtml('login') + '</div>'; mountAuthPanel('login'); };
  routes.register = async () => { view().innerHTML = '<div style="max-width:420px;margin:0 auto">' + authPanelHtml('register') + '</div>'; mountAuthPanel('register'); };

  /* ---------- boot ---------- */
  async function boot() {
    applyLang(state.lang);
    wireChrome();
    await loadSession();
    if (!location.hash || location.hash === '#/') location.hash = state.user ? '#/rooms' : '#/login';
    await render();
    booting = false;
  }
  boot();
})();
