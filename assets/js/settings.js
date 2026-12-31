/* Settings tree: account, personal info, about, password, account management, blocked list. */
(function () {
  const R = window.YCRouter;
  if (!R) return;
  const sb = R.sb, state = R.state, esc = R.esc, toast = R.toast;
  const v = () => document.getElementById('view');
  const uid = () => (state.user ? state.user.id : null);
  const me = () => state.profile || {};
  const money = null;

  function head(title) {
    return '<div class="st-head"><div class="st-hgroup">' +
      '<a class="st-ico" href="#/settings" data-link aria-label="رجوع">‹</a>' +
      '<a class="st-ico" href="#/home" data-link aria-label="إغلاق">✕</a></div>' +
      '<h1>' + esc(title) + '</h1><span class="st-ico ghost"></span></div>';
  }
  const row = (href, title, sub, icon, red) => '<a class="st-row' + (red ? ' red' : '') + '" href="' + href + '" data-link>' +
    '<span class="st-ric">' + icon + '</span>' +
    '<span class="st-txt"><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</span>' +
    '<span class="st-chev">‹</span></a>';
  const field = (id, label, value, type, ph) => '<label class="st-field"><span>' + esc(label) + '</span>' +
    '<input class="input" id="' + id + '" type="' + (type || 'text') + '" value="' + esc(value || '') + '" placeholder="' + esc(ph || '') + '"></label>';
  const save = (id, label) => '<button class="st-save" id="' + id + '">' + esc(label || 'حفظ التغييرات') + '</button>';

  async function reauth(password) {
    const email = (state.user && state.user.email) || '';
    if (!email) return { error: { message: 'مش قادر أتحقق من الباسورد' } };
    const r = await sb.auth.signInWithPassword({ email: email, password: password });
    return r;
  }

  /* ---------------- main ---------------- */
  R.routes.settings = async () => {
    if (!uid()) { location.hash = '#/login'; return; }
    const p = me();
    const icon = (name) => '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + name + '</svg>';
    const iUser = icon('<path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6"/>');
    const iInfo = icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.8"/>');
    const iImg = icon('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M4 18l5-5 4 4 3-3 4 4"/>');
    const iLock = icon('<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>');
    const iEye = icon('<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="3"/>');
    const iBell = icon('<path d="M6 9a6 6 0 1112 0c0 5 2 6 2 6H4s2-1 2-6zM10 20h4"/>');
    const iDanger = icon('<path d="M12 3l9 17H3z"/><path d="M12 9v5M12 17.5v.5"/>');

    v().innerHTML = '<div class="p5 st">' +
      '<div class="st-profile"><div class="st-pinfo"><div class="st-pname">' + esc(p.display_name || p.username || '') + '</div>' +
        '<div class="st-puser">@' + esc(p.username || '') + '</div></div>' +
        R.avatarHtml(p, 'sm') + '</div>' +
      '<div class="st-sec">الحساب</div>' +
      '<div class="st-card">' +
        row('#/settings/info', 'المعلومات الشخصية', 'الاسم واسم المستخدم والبريد', iUser) +
        row('#/settings/about', 'نبذة ومعلومات إضافية', 'تفاصيل ملفك التي يراها الآخرون', iInfo) +
        row('#/settings/media', 'الصورة والغلاف', 'صورة الملف والغلاف والخلفية', iImg) +
        row('#/settings/password', 'كلمة المرور والأمان', 'تغيير كلمة المرور', iLock) +
      '</div>' +
      '<div class="st-sec">الخصوصية</div>' +
      '<div class="st-card">' + row('#/settings/blocked', 'المستخدمون المحظورون', 'شوف القايمة وارفع الحظر', iEye) + '</div>' +
      '<div class="st-sec">التفضيلات</div>' +
      '<div class="st-card">' + row('#/settings/prefs', 'الإشعارات والعرض واللغة', 'اللغة والوقت', iBell) + '</div>' +
      '<div class="st-sec">منطقة الحساب</div>' +
      '<div class="st-card">' + row('#/settings/account', 'إدارة الحساب', 'تعطيل الحساب أو حذفه', iDanger, true) + '</div>' +
      '</div>';
  };

  /* ---------------- personal info ---------------- */
  R.routes['settings-info'] = async () => {
    if (!uid()) { location.hash = '#/login'; return; }
    const p = me();
    v().innerHTML = '<div class="p5 st">' + head('المعلومات الشخصية') +
      '<div class="st-card pad">' +
        field('stName', 'اللقب', p.display_name || '') +
        '<label class="st-field"><span>اسم المستخدم</span>' +
          '<input class="input" id="stUser" value="' + esc(p.username || '') + '" dir="ltr">' +
          '<small class="st-hint" id="stUserHint">يمكن تغييره مرة كل 60 يومًا</small></label>' +
        field('stEmail', 'عنوان البريد الإلكتروني', (state.user && state.user.email) || '', 'email') +
        '<label class="st-field"><span>كلمة المرور الحالية</span>' +
          '<input class="input" id="stPass" type="password" placeholder="مطلوبة عند تغيير البريد أو كلمة المرور"></label>' +
      '</div>' + save('stSaveInfo') + '</div>';

    const u = document.getElementById('stUser'), hint = document.getElementById('stUserHint');
    let timer = 0;
    u.addEventListener('input', () => {
      clearTimeout(timer);
      const val = u.value.trim().toLowerCase();
      if (val.length < 3) { hint.textContent = 'يمكن تغييره مرة كل 60 يومًا'; hint.className = 'st-hint'; return; }
      timer = setTimeout(async () => {
        const { data } = await sb.rpc('username_taken', { p_username: val });
        if (val === (p.username || '')) { hint.textContent = 'ده اسمك الحالي'; hint.className = 'st-hint'; return; }
        hint.textContent = data ? 'الاسم محجوز، جرب غيره' : 'الاسم متاح ✓';
        hint.className = 'st-hint ' + (data ? 'bad' : 'good');
      }, 450);
    });

    document.getElementById('stSaveInfo').onclick = async () => {
      const name = document.getElementById('stName').value.trim();
      const user = document.getElementById('stUser').value.trim().toLowerCase();
      const email = document.getElementById('stEmail').value.trim();
      const pass = document.getElementById('stPass').value;
      if (!name) return toast('اكتب اللقب', 'err');
      const emailChanged = email && email !== ((state.user && state.user.email) || '');
      if (emailChanged && !pass) return toast('كلمة المرور الحالية مطلوبة لتغيير البريد', 'err');
      const res = await sb.from('profiles').update({ display_name: name }).eq('id', uid());
      if (res.error) return toast(res.error.message, 'err');
      if (user && user !== (p.username || '')) {
        const r = await sb.rpc('change_username', { p_new: user });
        if (r.error) return toast(r.error.message.replace(/^.*?:\s*/, ''), 'err');
      }
      if (emailChanged) {
        const a = await reauth(pass);
        if (a.error) return toast('كلمة المرور غلط', 'err');
        const up = await sb.auth.updateUser({ email: email });
        if (up.error) return toast(up.error.message, 'err');
        toast('بعتنالك رابط تأكيد على البريد الجديد', 'ok');
      }
      toast('اتحفظ ✅', 'ok');
      R.render();
    };
  };

  /* ---------------- about ---------------- */
  R.routes['settings-about'] = async () => {
    if (!uid()) { location.hash = '#/login'; return; }
    const p = me();
    const sel = (id, label, opts, val, req) => '<label class="st-field"><span>' + esc(label) + (req ? ' <b class="req">*</b>' : '') + '</span><select class="input" id="' + id + '">' +
      '<option value="">اختر</option>' + opts.map((o) => '<option value="' + esc(o) + '"' + (val === o ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select></label>';
    v().innerHTML = '<div class="p5 st">' + head('نبذة ومعلومات إضافية') +
      '<div class="st-card pad">' +
        '<label class="st-field"><span>معلومات عني</span><textarea class="input st-area" id="stBio" rows="4" placeholder="اكتب حاجة عنك">' + esc(p.bio || '') + '</textarea></label>' +
        field('stWeight', 'الوزن', p.weight || '', 'number', 'كجم') +
        field('stHeight', 'الطول', p.height || '', 'number', 'سم') +
        sel('stMarital', 'الحالة الاجتماعية', ['أعزب', 'متزوج', 'مرتبط', 'منفصل'], p.marital) +
        field('stAge', 'العمر', p.age || '', 'number') +
        sel('stSkin', 'لون البشرة', ['فاتح', 'قمحي', 'أسمر', 'داكن'], p.skin) +
        field('stLoc', 'موقع', p.location || '') +
        field('stPhone', 'هاتف', p.phone || '', 'tel') +
        sel('stGender', 'جنس', ['ذكر', 'أنثى'], p.gender === 'male' ? 'ذكر' : p.gender === 'female' ? 'أنثى' : '', true) +
      '</div>' + save('stSaveAbout') + '</div>';
    document.getElementById('stSaveAbout').onclick = async () => {
      const g = document.getElementById('stGender').value;
      if (!g) return toast('الجنس مطلوب', 'err');
      const val = (id) => document.getElementById(id).value.trim();
      const patch = {
        bio: val('stBio') || null,
        weight: val('stWeight') ? Number(val('stWeight')) : null,
        height: val('stHeight') ? Number(val('stHeight')) : null,
        marital: val('stMarital') || null,
        age: val('stAge') ? Number(val('stAge')) : null,
        skin: val('stSkin') || null,
        location: val('stLoc') || null,
        phone: val('stPhone') || null,
        gender: g === 'أنثى' ? 'female' : 'male'
      };
      const r = await sb.from('profiles').update(patch).eq('id', uid());
      if (r.error) return toast(r.error.message, 'err');
      toast('اتحفظ ✅', 'ok');
      location.hash = '#/settings';
    };
  };

  /* ---------------- password ---------------- */
  R.routes['settings-password'] = async () => {
    if (!uid()) { location.hash = '#/login'; return; }
    const pw = (id, label) => '<label class="st-field"><span>' + esc(label) + '</span>' +
      '<span class="st-pw"><input class="input" id="' + id + '" type="password"><button type="button" class="st-eye" data-eye="' + id + '">👁</button></span></label>';
    v().innerHTML = '<div class="p5 st">' + head('كلمة المرور والأمان') +
      '<div class="st-card pad">' + pw('stCur', 'كلمة المرور الحالية') + pw('stNew', 'كلمة المرور الجديدة') + pw('stNew2', 'تأكيد كلمة المرور') +
        '<small class="st-hint">8 حروف على الأقل. بعد التغيير هتخرج من أي جهاز تاني.</small></div>' + save('stSavePass', 'تغيير كلمة المرور') + '</div>';
    document.querySelectorAll('[data-eye]').forEach((b) => {
      b.onclick = () => { const i = document.getElementById(b.dataset.eye); i.type = i.type === 'password' ? 'text' : 'password'; };
    });
    document.getElementById('stSavePass').onclick = async () => {
      const cur = document.getElementById('stCur').value, n1 = document.getElementById('stNew').value, n2 = document.getElementById('stNew2').value;
      if (n1.length < 8) return toast('كلمة المرور لازم 8 حروف على الأقل', 'err');
      if (n1 !== n2) return toast('التأكيد مش مطابق', 'err');
      const a = await reauth(cur);
      if (a.error) return toast('كلمة المرور الحالية غلط', 'err');
      const up = await sb.auth.updateUser({ password: n1 });
      if (up.error) return toast(up.error.message, 'err');
      await sb.auth.signOut({ scope: 'others' });
      toast('اتغيرت ✅', 'ok');
      location.hash = '#/settings';
    };
  };

  /* ---------------- media ---------------- */
  R.routes['settings-media'] = async () => {
    if (!uid()) { location.hash = '#/login'; return; }
    const p = me();
    const cam = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.6-2h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>';
    const imgIco = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M4 18l5-5 4 4 3-3 4 4"/></svg>';
    const avInner = p.avatar_url
      ? '<img src="' + esc(p.avatar_url) + '" alt="">'
      : esc((p.display_name || p.username || '?')[0]);
    v().innerHTML = '<div class="p5 st stm">' + head('الصورة والغلاف') +
      '<div class="stm-iconrow"><span class="stm-ic">' + imgIco + '</span><span class="stm-label">صورة الملف والغلاف والخلفية</span></div>' +
      '<div class="stm-card">' +
        '<button class="stm-collapse" id="stmToggle" aria-expanded="true"><span>اختر صورة رمزية</span><span class="stm-chev">‹</span></button>' +
        '<div class="stm-body" id="stmBody">' +
          '<div class="stm-avrow">' +
            '<label class="stm-pill">' + cam + '<span>اختيار صورة</span><input type="file" accept="image/*,.gif,.webp" id="stAv" hidden></label>' +
            '<div class="stm-av" id="stmAvPrev">' + avInner + '</div>' +
          '</div>' +
          '<div class="stm-caption">الصورة الرمزية المخصصة</div>' +
        '</div>' +
        '<div class="stm-coverblock">' +
          '<div class="stm-cover' + (p.cover_url ? ' has' : '') + '" id="stmCoverPrev"' + (p.cover_url ? ' style="background-image:url(' + esc(p.cover_url) + ')"' : '') + '></div>' +
          '<div class="stm-crow">' +
            '<span class="stm-caption2">صورة الغلاف</span>' +
            '<label class="stm-pill">' + cam + '<span>اختيار صورة</span><input type="file" accept="image/*,.gif,.webp" id="stCover" hidden></label>' +
          '</div>' +
        '</div>' +
        '<div class="stm-toggleRow">' +
          '<div class="stm-ttext">إزالة صورة الغلاف<span>العودة إلى الغلاف الافتراضي</span></div>' +
          '<label class="stm-switch"><input type="checkbox" id="stCoverOff"' + (!p.cover_url ? ' checked' : '') + '><span class="stm-track"></span></label>' +
        '</div>' +
      '</div>' +
      '<button class="st-save" id="stSaveMedia">حفظ التغييرات</button></div>';

    const MAX = 8 * 1024 * 1024;
    const OK = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'];
    const upload = async (file, kind) => {
      if (!file) return;
      if (OK.indexOf(file.type) < 0) return toast('الملف لازم يكون صورة: JPG أو PNG أو GIF أو WebP', 'err');
      if (file.size > MAX) return toast('حجم الصورة كبير. أقصى حجم 8 ميجا', 'err');
      const ext = (file.name.split('.').pop() || 'img').toLowerCase();
      const path = uid() + '/' + kind + '-' + Date.now() + '.' + ext;
      const up = await sb.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type });
      if (up.error) return toast('مش قادر أرفع الصورة دلوقتي، جرّب تاني', 'err');
      const { data } = sb.storage.from('avatars').getPublicUrl(path);
      const patch = kind === 'avatar' ? { avatar_url: data.publicUrl } : { cover_url: data.publicUrl };
      const r = await sb.from('profiles').update(patch).eq('id', uid());
      if (r.error) return toast('مش قادر أحفظ الصورة، جرّب تاني', 'err');
      if (kind === 'avatar') {
        const el = document.getElementById('stmAvPrev');
        if (el) el.innerHTML = '<img src="' + esc(data.publicUrl) + '" alt="">';
      } else {
        const el = document.getElementById('stmCoverPrev');
        if (el) { el.style.backgroundImage = 'url(' + data.publicUrl + ')'; el.classList.add('has'); }
        const off = document.getElementById('stCoverOff');
        if (off) off.checked = false;
      }
      if (window.YCAuth && YCAuth.loadProfile) { try { await YCAuth.loadProfile(); } catch (e) {} }
      toast(kind === 'avatar' ? 'الصورة الرمزية اتغيرت ✅' : 'صورة الغلاف اتغيرت ✅', 'ok');
    };
    document.getElementById('stAv').onchange = (e) => { if (e.target.files[0]) upload(e.target.files[0], 'avatar'); };
    document.getElementById('stCover').onchange = (e) => { if (e.target.files[0]) upload(e.target.files[0], 'cover'); };
    document.getElementById('stmToggle').onclick = () => {
      const b = document.getElementById('stmBody');
      const open = b.style.display !== 'none';
      b.style.display = open ? 'none' : '';
      document.getElementById('stmToggle').setAttribute('aria-expanded', String(!open));
      document.getElementById('stmToggle').classList.toggle('closed', open);
    };
    document.getElementById('stSaveMedia').onclick = async () => {
      if (document.getElementById('stCoverOff').checked) {
        const r = await sb.from('profiles').update({ cover_url: null }).eq('id', uid());
        if (r.error) return toast('مش قادر أشيل الغلاف، جرّب تاني', 'err');
        if (window.YCAuth && YCAuth.loadProfile) { try { await YCAuth.loadProfile(); } catch (e) {} }
        toast('رجعت للغلاف الافتراضي', 'ok');
      } else {
        toast('اتحفظت التغييرات ✅', 'ok');
      }
      location.hash = '#/settings';
    };
  };

  /* ---------------- account management ---------------- */
  R.routes['settings-account'] = async () => {
    if (!uid()) { location.hash = '#/login'; return; }
    v().innerHTML = '<div class="p5 st">' + head('إدارة الحساب') +
      '<div class="st-card pad">' +
        '<label class="st-toggle red"><input type="checkbox" id="stOff"><span>تعطيل الحساب</span></label>' +
        '<p class="st-note">يخفي حسابك ويسجّل خروجك، وتعود بتسجيل الدخول.</p>' +
        field('stAccPass', 'كلمة المرور الحالية', '', 'password', 'مطلوبة للحفظ') +
      '</div>' + save('stSaveAcc') +
      '<div class="st-card pad" style="margin-top:14px">' +
        '<div class="st-rowline"><span>حذف الحساب نهائيًا</span></div>' +
        '<p class="st-note">الحذف بيمسح حسابك ومحتواك، ومش بيرجع.</p>' +
        '<button class="st-save danger" id="stDelete">حذف الحساب</button>' +
      '</div></div>';
    document.getElementById('stSaveAcc').onclick = async () => {
      const on = document.getElementById('stOff').checked;
      const pass = document.getElementById('stAccPass').value;
      if (!pass) return toast('اكتب كلمة المرور الحالية', 'err');
      const a = await reauth(pass);
      if (a.error) return toast('كلمة المرور غلط', 'err');
      const r = await sb.rpc('set_deactivated', { p_on: on });
      if (r.error) return toast(r.error.message, 'err');
      if (on) { await sb.auth.signOut(); location.hash = '#/login'; return; }
      toast('الحساب رجع شغال ✅', 'ok');
      location.hash = '#/settings';
    };
    document.getElementById('stDelete').onclick = () => {
      R.modal('<h3>حذف الحساب نهائيًا</h3>' +
        '<p class="small muted">هيتم حذف حسابك ومنشوراتك وتعليقاتك ورسايلك ومقتنياتك ورصيد الكوينز. الخطوة دي مش بترجع.</p>' +
        '<label class="st-field"><span>اكتب اسم المستخدم للتأكيد</span><input class="input" id="delUser" dir="ltr" placeholder="@' + esc(me().username || '') + '"></label>' +
        '<label class="st-field"><span>كلمة المرور الحالية</span><input class="input" id="delPass" type="password"></label>' +
        '<div class="row"><button class="btn btn-primary" id="delYes">حذف نهائي</button><button class="btn btn-ghost" id="delNo">إلغاء</button></div>');
      document.getElementById('delNo').onclick = R.closeModal;
      document.getElementById('delYes').onclick = async () => {
        const uname = document.getElementById('delUser').value.trim().replace(/^@/, '');
        const pass = document.getElementById('delPass').value;
        if (uname.toLowerCase() !== String(me().username || '').toLowerCase()) return toast('الاسم مش مطابق', 'err');
        if (!pass) return toast('اكتب كلمة المرور', 'err');
        const a = await reauth(pass);
        if (a.error) return toast('كلمة المرور غلط', 'err');
        const r = await sb.rpc('delete_own_account', { p_username: uname });
        R.closeModal();
        if (r.error) return toast(r.error.message.replace(/^.*?:\s*/, ''), 'err');
        await sb.auth.signOut();
        location.hash = '#/login';
      };
    };
  };

  /* ---------------- blocked list ---------------- */
  R.routes['settings-blocked'] = async () => {
    if (!uid()) { location.hash = '#/login'; return; }
    const { data } = await sb.from('blocks').select('blocked_id,profiles!blocks_blocked_id_fkey(username,display_name,avatar_url)').eq('blocker_id', uid());
    const list = data || [];
    v().innerHTML = '<div class="p5 st">' + head('المستخدمون المحظورون') +
      '<div class="st-card pad">' + (list.length ? list.map((b) => {
        const p = b.profiles || {};
        return '<div class="st-row"><span class="st-txt"><b>' + esc(p.display_name || p.username || '') + '</b><span>@' + esc(p.username || '') + '</span></span>' +
          '<button class="st-unblock" data-un="' + esc(b.blocked_id) + '">رفع الحظر</button></div>';
      }).join('') : '<div class="p5-empty"><span class="ico">🚫</span>مفيش حد محظور.</div>') + '</div></div>';
    document.querySelectorAll('[data-un]').forEach((b) => {
      b.onclick = async () => {
        const r = await sb.from('blocks').delete().match({ blocker_id: uid(), blocked_id: b.dataset.un });
        if (r.error) return toast(r.error.message, 'err');
        toast('اترفع الحظر', 'ok');
        R.render();
      };
    });
  };

  /* ---------------- privacy ---------------- */
  R.routes['settings-privacy'] = async () => {
    if (!uid()) { location.hash = '#/login'; return; }
    const p = me();
    const sel = (id, label, opts, val, note) => '<label class="st-field"><span>' + esc(label) + '</span><select class="input" id="' + id + '">' +
      opts.map((o) => '<option value="' + o[0] + '"' + (val === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>' +
      (note ? '<small class="st-hint">' + esc(note) + '</small>' : '') + '</label>';
    v().innerHTML = '<div class="p5 st">' + head('الظهور والتفاعل') +
      '<div class="st-card pad">' +
        sel('stVis', 'الظهور', [['everyone', 'الكل'], ['members', 'الأعضاء المسجلين'], ['nobody', 'محدش']], p.visibility || 'everyone',
            'لو اخترت محدش، حسابك مش هيظهر في قايمة الأعضاء ولا في البحث، وبروفايلك مش هيفتح لحد.') +
        sel('stDm', 'الرسائل الخاصة', [['everyone', 'الكل'], ['friends', 'أصدقائي بس'], ['nobody', 'محدش']], p.dm_privacy || 'everyone',
            'ده بيتطبق على فتح محادثة جديدة معاك، والمحادثات القديمة بتفضل زي ما هي.') +
        sel('stPosts', 'المنشورات', [['everyone', 'الكل'], ['friends', 'أصدقائي بس'], ['only_me', 'أنا بس']], p.posts_privacy || 'everyone',
            'ده بيتحكم في مين يشوف منشوراتك على بروفايلك.') +
        '<div class="st-muted-row"><b>الرسائل المجهولة</b><span>مش متاحة في الموقع لسه، فمفيش إعداد ليها.</span></div>' +
      '</div>' + save('stSavePriv') + '</div>';
    document.getElementById('stSavePriv').onclick = async () => {
      const patch = {
        visibility: document.getElementById('stVis').value,
        dm_privacy: document.getElementById('stDm').value,
        posts_privacy: document.getElementById('stPosts').value
      };
      const r = await sb.from('profiles').update(patch).eq('id', uid());
      if (r.error) return toast(r.error.message, 'err');
      if (state.profile) Object.assign(state.profile, patch);
      toast('اتحفظ ✅', 'ok');
      location.hash = '#/settings';
    };
  };

  /* ---------------- preferences ---------------- */
  R.routes['settings-prefs'] = async () => {
    if (!uid()) { location.hash = '#/login'; return; }
    const lang = localStorage.getItem('yc_lang') || 'ar';
    v().innerHTML = '<div class="p5 st">' + head('الإشعارات والعرض واللغة') +
      '<div class="st-card pad">' +
        '<label class="st-field"><span>اللغة</span><select class="input" id="stLang">' +
          '<option value="ar"' + (lang === 'ar' ? ' selected' : '') + '>عربي</option>' +
          '<option value="en"' + (lang === 'en' ? ' selected' : '') + '>English</option></select></label>' +
        '<label class="st-field"><span>ضبط الوقت</span><select class="input" id="stTz">' +
          ['Africa/Cairo','Africa/Riyadh','Asia/Dubai','Asia/Amman','Asia/Beirut','Europe/London','Europe/Paris','UTC']
            .map((z) => '<option value="' + z + '"' + ((me().timezone || 'Africa/Cairo') === z ? ' selected' : '') + '>' + z + '</option>').join('') +
          '</select><small class="st-hint">كل الأوقات اللي بتشوفها بتتحسب على التوقيت ده.</small></label>' +
        '<div class="st-muted-row"><b>الوضع الليلي</b><span>الوضع الليلي هو الوضع الوحيد دلوقتي، فمفيش سويتش ليه لحد ما الثيم الفاتح يخلص.</span></div>' +
      '</div>' + save('stSavePrefs') + '</div>';
    document.getElementById('stSavePrefs').onclick = async () => {
      localStorage.setItem('yc_lang', document.getElementById('stLang').value);
      const tz = document.getElementById('stTz').value;
      const r = await sb.from('profiles').update({ timezone: tz }).eq('id', uid());
      if (r.error) return toast(r.error.message, 'err');
      if (state.profile) state.profile.timezone = tz;
      toast('اتحفظ ✅', 'ok');
      R.render();
    };
  };

  /* signing back in clears a deactivation */
  async function clearDeactivation() {
    if (!uid() || !me().deactivated_at) return;
    await sb.rpc('set_deactivated', { p_on: false });
    if (state.profile) state.profile.deactivated_at = null;
  }
  setTimeout(clearDeactivation, 2500);
  window.YCSettings = { clearDeactivation: clearDeactivation };
})();
