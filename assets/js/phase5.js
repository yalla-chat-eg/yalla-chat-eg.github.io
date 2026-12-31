/* Phase 5: reference-structure rebuild — profile, logged-in home, rooms, DM list, store.
   Real data only: every number comes from the database, and a block with no data is hidden. */
(function () {
  /* ---- store icon set (inline svg, white glyph on a coloured tile) ---- */
  const ICONS = {
    diamond: ['M12 2l6 7-6 13L6 9z', 'fill'],
    star: ['M12 2l3 6.6 7 .9-5.1 4.9 1.3 7-6.2-3.4L5.8 21l1.3-7L2 9.5l7-.9z', 'fill'],
    trophy: ['M7 4h10v4a5 5 0 01-10 0zM7 5H4v2a3 3 0 003 3M17 5h3v2a3 3 0 01-3 3M10 13h4v4h-4zM8 18h8v3H8z', 'fill'],
    medal: ['M12 3a6 6 0 100 12 6 6 0 000-12zM8 14l-2 8 6-3 6 3-2-8', 'stroke'],
    shieldStar: ['M12 2l8 3v6c0 5-3.4 8.6-8 11-4.6-2.4-8-6-8-11V5zM12 7l1.4 3 3.3.4-2.4 2.3.6 3.3-2.9-1.6-2.9 1.6.6-3.3-2.4-2.3 3.3-.4z', 'fill'],
    crown: ['M3 8l4 3 5-6 5 6 4-3-2 11H5z', 'fill'],
    bolt: ['M13 2L4 14h6l-1 8 9-12h-6z', 'fill'],
    badgeCheck: ['M12 2l2.2 2.1 3-.4 1 2.9 2.8 1.2-.6 3 .6 3-2.8 1.2-1 2.9-3-.4L12 22l-2.2-2.1-3 .4-1-2.9L3 16.2l.6-3L3 10.2l2.8-1.2 1-2.9 3 .4zM8.6 12.2l2.2 2.2 4.4-4.4', 'fill'],
    image: ['M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6', 'stroke'],
    eye: ['M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z', 'stroke'],
    eyeOff: ['M4 4l16 16M9.5 6.4A10.6 10.6 0 0112 6c6.5 0 10 6 10 6a17 17 0 01-3.2 3.7M6.2 8.4A17 17 0 002 12s3.5 6 10 6a10.9 10.9 0 004-.7', 'stroke'],
    tag: ['M3 12V4h8l9 9-8 8zM7.5 6.1a1.4 1.4 0 100 2.8 1.4 1.4 0 000-2.8z', 'fill'],
    music: ['M10 18V6l11-2v12M7 21a3 3 0 100-6 3 3 0 000 6zM18 19a3 3 0 100-6 3 3 0 000 6z', 'stroke'],
    wallet: ['M3 6h18v13H3zM3 10h18M17 13.2a1.3 1.3 0 100 2.6 1.3 1.3 0 000-2.6z', 'stroke'],
    lock: ['M5 10h14v10H5zM8 10V7a4 4 0 018 0v3', 'stroke'],
    frame: ['M3 3h18v18H3zM12 8a4 4 0 100 8 4 4 0 000-8z', 'stroke'],
    close: ['M5 5l14 14M19 5L5 19', 'stroke'],
    chat: ['M4 5h16v11H9l-5 4z', 'stroke'],
    menu: ['M4 7h16M4 12h16M4 17h16', 'stroke']
  };
  const TINTS = {
    plus: '#4C6FFF', momayaz: '#F5C542', pro: '#7A4BF0', gold: '#E8B800', platinum: '#9AA3C2', admin_tier: '#F0508C',
    perk_priority: '#4C6FFF', perk_verified: '#3ED598', perk_cover: '#F0508C',
    perk_anon_visit: '#7A4BF0', perk_ghost_read: '#8FA0FF', perk_title_badge: '#F5C542', perk_hide_balance: '#3ED598'
  };
  const ICON_FOR = {
    plus: 'diamond', momayaz: 'star', pro: 'trophy', gold: 'medal', platinum: 'shieldStar', admin_tier: 'crown',
    perk_priority: 'bolt', perk_verified: 'badgeCheck', perk_cover: 'image',
    perk_anon_visit: 'eye', perk_ghost_read: 'eyeOff', perk_title_badge: 'tag', perk_hide_balance: 'wallet'
  };
  function glyph(name, size) {
    const d = ICONS[name] || ICONS.frame;
    const attrs = d[1] === 'stroke'
      ? 'fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"'
      : 'fill="#fff"';
    return '<svg viewBox="0 0 24 24" width="' + (size || 22) + '" height="' + (size || 22) + '" ' + attrs + '><path d="' + d[0] + '"/></svg>';
  }

  'use strict';
  const R = window.YCRouter;
  const sb = R.sb, esc = R.esc, toast = R.toast, timeAgo = R.timeAgo, state = R.state;
  const uid = () => (state.user ? state.user.id : null);
  const v = () => document.getElementById('view');
  const av = (p, cls) => R.avatarHtml(p || {}, cls || '');
  const fmt = (n) => Number(n || 0).toLocaleString('ar-EG-u-nu-latn');
  const nameOf = (p) => (p && (p.display_name || p.username)) || 'عضو';
  const isOn = (p) => !!(p && p.last_seen && (Date.now() - new Date(p.last_seen).getTime() < 5 * 60 * 1000));
  const dateOf = (s) => {
    if (window.YCTime) { try { return window.YCTime.dateOnly(s); } catch (e) {} }
    try { return new Date(s).toLocaleDateString('ar-EG-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; }
  };
  const count = async (q) => { const r = await q; return r && typeof r.count === 'number' ? r.count : 0; };
  const tile = (name, cls) => '<span class="' + (cls || 'ic') + '"><b>' + esc((String(name || '?').trim()[0] || '?')) + '</b></span>';
  const tabsHtml = (items, active) => '<div class="p5-tabs">' + items.map((x) =>
    '<button class="p5-tab' + (x.key === active ? ' active' : '') + '" data-p5tab="' + x.key + '">' + esc(x.label) + '</button>').join('') + '</div>';

  /* ================= PROFILE ================= */
  R.routes.profile = async ({ params }) => {
    if (!state.user) { location.hash = '#/login'; return; }
    const id = params.get('id') || state.user.id;
    const mine = id === state.user.id;
    const initTab = params.get('tab') || 'posts';
    const p = (await sb.from('profiles').select('*').eq('id', id).maybeSingle()).data;
    if (!p) { v().innerHTML = '<div class="card"><p>البروفايل مش موجود.</p></div>'; return; }
    if (!mine && (p.visibility === 'nobody' || p.deactivated_at)) {
      v().innerHTML = '<div class="p5"><div class="p5-empty"><span class="ico">🙈</span>الحساب ده متوقف دلوقتي.</div></div>';
      return;
    }
    if (!mine) { try { await sb.rpc('visit_profile', { target: id }); } catch (e) {} }
    if (window.YCNames) await YCNames.load([p.id]);

    const [postsR, friendsN, followersN, visitsN, itemsR, memR, frR, folR] = await Promise.all([
      sb.from('posts').select('id,body,created_at').eq('user_id', id).is('deleted_at', null).order('created_at', { ascending: false }).limit(30),
      count(sb.from('friendships').select('id', { count: 'exact', head: true }).eq('status', 'accepted').or('requester_id.eq.' + id + ',addressee_id.eq.' + id)),
      count(sb.from('follows').select('id', { count: 'exact', head: true }).eq('following_id', id)),
      count(sb.from('profile_visits').select('id', { count: 'exact', head: true }).eq('profile_id', id)),
      sb.from('user_items').select('id,expires_at,store_items(name,emoji,kind,days)').eq('user_id', id).limit(30),
      sb.from('user_memberships').select('id,expires_at,memberships(name,days)').eq('user_id', id).gt('expires_at', new Date().toISOString()),
      mine ? Promise.resolve({ data: [] }) : sb.from('friendships').select('id,status,requester_id').or('and(requester_id.eq.' + uid() + ',addressee_id.eq.' + id + '),and(requester_id.eq.' + id + ',addressee_id.eq.' + uid() + ')').limit(1),
      mine ? Promise.resolve({ data: [] }) : sb.from('follows').select('following_id').eq('follower_id', uid()).eq('following_id', id).limit(1)
    ]);
    const posts = postsR.data || [];
    let likesN = 0;
    if (posts.length) {
      likesN = await count(sb.from('post_likes').select('post_id', { count: 'exact', head: true }).in('post_id', posts.map((x) => x.id)));
    }
    const items = itemsR.data || [];
    const mems = memR.data || [];
    const fr = (frR.data || [])[0] || null;
    const iFollow = (folR.data || []).length > 0;

    const verified = p.verified_until && new Date(p.verified_until) > new Date();
    let coinsOf = null;
    if (!mine) {
      const w = await sb.from('wallets').select('coins').eq('user_id', id).maybeSingle();
      if (!w.error && w.data) coinsOf = Number(w.data.coins || 0);
    }
    const canSeePosts = mine || !p.posts_privacy || p.posts_privacy === 'everyone'
      || (p.posts_privacy === 'friends' && fr && fr.status === 'accepted');
    const shownPosts = canSeePosts ? posts : [];
    const chips = [];
    if (verified) chips.push('<span class="p5-chip verified">✔ تم التحقق</span>');
    if (p.title) chips.push('<span class="p5-chip gold">' + esc(p.title) + '</span>');
    mems.forEach((m) => chips.push('<span class="p5-chip">' + esc((m.memberships && m.memberships.name) || 'عضوية') + '</span>'));
    if (p.role && p.role !== 'user') chips.push('<span class="p5-chip plain">' + esc(p.role === 'admin' ? 'إدارة' : 'مشرف') + '</span>');
    if (p.is_guest) chips.push('<span class="p5-chip plain">زائر</span>');

    const stats = [
      { k: 'منشورات', n: shownPosts.length },
      { k: 'متابعين', n: followersN },
      { k: 'أصدقاء', n: friendsN },
      { k: 'إعجابات', n: likesN },
      { k: 'زيارات', n: visitsN },
      { k: 'كوينز', n: coinsOf === null ? 0 : coinsOf }
    ].filter((s) => s.n > 0);

    let friendBtn = '';
    if (!mine) {
      if (fr && fr.status === 'accepted') friendBtn = '<button class="p5-act done" disabled>أصدقاء</button>';
      else if (fr && fr.status === 'pending' && fr.requester_id === uid()) friendBtn = '<button class="p5-act" disabled>طلب مرسل</button>';
      else if (fr && fr.status === 'pending') friendBtn = '<button class="p5-act primary" data-pf-accept="' + fr.id + '">قبول الصداقة</button>';
      else friendBtn = '<button class="p5-act" data-pf-friend="' + id + '">صديق</button>';
    }

    v().innerHTML = '<div class="p5">' +
      '<div class="p5-cover' + (p.cover_style ? ' styled' : '') + '"' + (p.cover_url ? ' style="background-image:linear-gradient(180deg,rgba(11,16,32,.12),rgba(11,16,32,.62)),url(\'' + esc(p.cover_url) + '\')"' : '') + '></div>' +
      '<div class="p5-idcard">' +
        '<div class="p5-avrow"><div class="p5-ring">' + av(p, 'lg') + '</div>' +
          (likesN ? '<span class="p5-likes">♥ ' + fmt(likesN) + '</span>' : '') + '</div>' +
        '<h1 class="p5-name"' + (window.YCNames ? YCNames.style(p.id) : '') + '>' + esc(nameOf(p)) + (verified ? '<span class="p5-vbadge" title="تم التحقق">✔</span>' : '') + (p.title ? '<span class="p5-title">' + esc(p.title) + '</span>' : '') + '</h1>' +
        '<div class="p5-user"><span class="p5-dot' + (isOn(p) ? ' on' : '') + '"></span>@' + esc(p.username || '') +
          ' · ' + (isOn(p) ? 'متصل الآن' : timeAgo(p.last_seen)) + '</div>' +
        (p.bio ? '<p class="p5-bio">' + esc(p.bio) + '</p>' : '') +
        (mine
          ? '<div class="p5-actions"><button class="p5-act primary" id="p5edit">تعديل</button>' +
            '<a class="p5-act" href="#/store" data-link>المتجر</a>' +
            '<a class="p5-act" href="#/wallet" data-link>المحفظة</a>' +
            '<button class="p5-act" id="p5logout">خروج</button></div>'
          : '<div class="p5-actions">' +
            '<button class="p5-act primary" data-pf-msg="' + id + '">محادثة</button>' + friendBtn +
            '<button class="p5-act' + (iFollow ? ' done' : '') + '" data-pf-follow="' + id + '" data-on="' + (iFollow ? '1' : '0') + '">' + (iFollow ? 'متابَع' : 'تفاعل') + '</button>' +
            '<button class="p5-act" data-pf-challenge="' + id + '">تحدّ</button></div>') +
        (stats.length ? '<div class="p5-stats" style="grid-template-columns:repeat(' + stats.length + ',1fr)">' +
          stats.map((s) => '<div class="p5-stat"><b>' + fmt(s.n) + '</b><span>' + s.k + '</span></div>').join('') + '</div>' : '') +
        (chips.length ? '<div class="p5-chips">' + chips.join('') + '</div>' : '') +
      '</div>' +
      '<div class="p5-tabbody">' +
        tabsHtml([{ key: 'posts', label: 'المنشورات' }, { key: 'media', label: 'الوسائط' }, { key: 'items', label: 'المقتنيات' }, { key: 'about', label: 'نبذة عني' }], initTab) +
        '<div id="p5tabBody"></div>' +
      '</div></div>';

    const body = document.getElementById('p5tabBody');
    const drawTab = (key) => {
      if (key === 'posts') {
        body.innerHTML = shownPosts.length ? shownPosts.map((x) =>
          '<div class="p5-card"><div class="p5-post">' + av(p, 'sm') +
          '<div><div class="txt">' + esc(x.body || '') + '</div><div class="meta"><span>' + timeAgo(x.created_at) + '</span></div></div></div></div>').join('')
          : (canSeePosts
              ? '<div class="p5-empty"><span class="ico">📝</span>لسه مفيش منشورات على البروفايل ده.</div>'
              : '<div class="p5-empty"><span class="ico">🔒</span>منشورات العضو ده ظاهرة لأصدقائه بس.</div>');
      } else if (key === 'media') {
        body.innerHTML = '<div class="p5-empty"><span class="ico">🖼️</span>الوسائط هتظهر هنا لما ينزل منشور بصور. مفيش صور مرفوعة لحد الآن.</div>';
      } else if (key === 'items') {
        let html = '';
        if (items.length) {
          html += '<div class="p5-sec"><h3>المقتنيات <span class="cnt">' + items.length + '</span></h3><div class="p5-grid2">' +
            items.map((it) => {
              const s = it.store_items || {};
              const exp = it.expires_at ? dateOf(it.expires_at) : 'دائم';
              return '<div class="p5-item"><div class="tile"><b>' + esc((String(s.name || '?').trim()[0] || '?')) + '</b></div><div class="nm">' + esc(s.name || 'عنصر') + '</div><div class="dy">' + esc(exp) + '</div></div>';
            }).join('') + '</div></div>';
        }
        if (mems.length) {
          html += '<div class="p5-sec"><h3>العضويات <span class="cnt">' + mems.length + '</span></h3><div class="p5-grid2">' +
            mems.map((m) => '<div class="p5-item"><div class="tile"><b>ع</b></div><div class="nm">' + esc((m.memberships && m.memberships.name) || 'عضوية') + '</div><div class="dy">لحد ' + esc(dateOf(m.expires_at)) + '</div></div>').join('') + '</div></div>';
        }
        body.innerHTML = html || '<div class="p5-empty"><span class="ico">🎁</span>مفيش مقتنيات لسه. تقدر تشتري ألقاب و أفاتار من المتجر.</div>';
      } else {
        const rows = [];
        if (p.bio) rows.push(['نبذة', p.bio]);
        if (p.country) rows.push(['البلد', p.country]);
        if (p.show_gender && p.gender) rows.push(['النوع', p.gender === 'female' ? 'أنثى' : p.gender === 'male' ? 'ذكر' : p.gender]);
        rows.push(['اسم المستخدم', '@' + (p.username || '')]);
        rows.push(['عضو من', dateOf(p.created_at)]);
        rows.push(['آخر ظهور', isOn(p) ? 'متصل الآن' : timeAgo(p.last_seen)]);
        body.innerHTML = '<div class="p5-card">' + rows.map((r) => '<div class="p5-about-row"><span>' + esc(r[0]) + '</span><b style="font-weight:700;text-align:end">' + esc(r[1]) + '</b></div>').join('') + '</div>';
      }
    };
    drawTab(initTab);
    document.querySelectorAll('#view [data-p5tab]').forEach((b) => {
      b.onclick = () => {
        document.querySelectorAll('#view [data-p5tab]').forEach((x) => x.classList.toggle('active', x === b));
        drawTab(b.dataset.p5tab);
      };
    });

    if (mine) {
      const ed = document.getElementById('p5edit');
      if (ed) ed.onclick = () => {
        R.modal('<h3>تعديل البروفايل</h3>' +
          '<label class="field"><span>الاسم الظاهر</span><input class="input" id="epName" value="' + esc(p.display_name || '') + '"></label>' +
          '<label class="field"><span>البايو</span><textarea class="textarea" id="epBio" rows="3">' + esc(p.bio || '') + '</textarea></label>' +
          '<label class="check" style="margin-bottom:12px"><input type="checkbox" id="epGender"' + (p.show_gender ? ' checked' : '') + '> إظهار النوع في البروفايل</label>' +
          '<div class="row"><button class="btn btn-primary" id="epSave">حفظ</button><button class="btn btn-ghost" id="epCancel">إلغاء</button></div>');
        document.getElementById('epCancel').onclick = R.closeModal;
        document.getElementById('epSave').onclick = async () => {
          const { error } = await sb.from('profiles').update({
            display_name: document.getElementById('epName').value.trim(),
            bio: document.getElementById('epBio').value.trim(),
            show_gender: document.getElementById('epGender').checked
          }).eq('id', uid());
          R.closeModal();
          if (error) return toast(error.message, 'err');
          await R.loadProfile(); toast('اتحفظ ✅', 'ok'); R.render();
        };
      };
      const lo = document.getElementById('p5logout');
      if (lo) lo.onclick = () => window.YCAuth.signOut();
    }

    const msgBtn = v().querySelector('[data-pf-msg]');
    if (msgBtn) msgBtn.onclick = async () => {
      const { data, error } = await sb.rpc('open_dm', { other: msgBtn.dataset.pfMsg });
      if (error) return toast(error.message, 'err');
      location.hash = '#/dm?id=' + data;
    };
    const fBtn = v().querySelector('[data-pf-friend]');
    if (fBtn) fBtn.onclick = async () => {
      const { error } = await sb.from('friendships').insert({ requester_id: uid(), addressee_id: fBtn.dataset.pfFriend });
      if (error) return toast(error.message, 'err');
      toast('اتبعت طلب الصداقة ✅', 'ok'); R.render();
    };
    const aBtn = v().querySelector('[data-pf-accept]');
    if (aBtn) aBtn.onclick = async () => {
      const { error } = await sb.from('friendships').update({ status: 'accepted' }).eq('id', aBtn.dataset.pfAccept);
      if (error) return toast(error.message, 'err');
      toast('بقتوا أصدقاء ✅', 'ok'); R.render();
    };
    const foBtn = v().querySelector('[data-pf-follow]');
    if (foBtn) foBtn.onclick = async () => {
      const on = foBtn.dataset.on === '1';
      const q = on ? sb.from('follows').delete().match({ follower_id: uid(), following_id: foBtn.dataset.pfFollow })
                   : sb.from('follows').insert({ follower_id: uid(), following_id: foBtn.dataset.pfFollow });
      const { error } = await q;
      if (error) return toast(error.message, 'err');
      toast(on ? 'ألغيت المتابعة' : 'بقيت متابع ✅', 'ok'); R.render();
    };
    const chBtn = v().querySelector('[data-pf-challenge]');
    if (chBtn) chBtn.onclick = () => toast('التحديات هتفتح مع قسم الألعاب في التحديث الجاي', 'err');
  };

  /* ================= HOME (logged in) ================= */
  const origHome = R.routes.home;
  R.routes.home = async (ctx) => {
    if (!state.user) return origHome(ctx);
    const me = state.profile || {};
    const [profR, frR] = await Promise.all([
      sb.from('profiles').select('id,username,display_name,avatar_url,last_seen,role,title,priority_until,verified_until').is('deactivated_at', null).eq('is_guest', false).neq('visibility', 'nobody').order('last_seen', { ascending: false }).limit(60),
      sb.from('friendships').select('requester_id,addressee_id').eq('status', 'accepted').or('requester_id.eq.' + uid() + ',addressee_id.eq.' + uid())
    ]);
    const people = (profR.data || []).slice().sort((a, b) => {
      const pa = a.priority_until && new Date(a.priority_until) > new Date() ? 1 : 0;
      const pb = b.priority_until && new Date(b.priority_until) > new Date() ? 1 : 0;
      return pb - pa;
    });
    const friendIds = (frR.data || []).map((f) => (f.requester_id === uid() ? f.addressee_id : f.requester_id));
    const online = people.filter(isOn);
    const onlineCount = online.length;

    v().innerHTML = '<div class="p5">' +
      '<div class="p5-hhead"><div style="flex:1;min-width:0"><div class="hi">أهلاً، ' + esc(nameOf(me)) + '</div>' +
        '<div class="who"><span class="p5-dot on"></span>' + (onlineCount ? onlineCount + ' عضو متصل الآن' : 'مفيش حد متصل دلوقتي') + '</div></div>' +
        '<a href="#/profile" data-link>' + av(me, 'sm') + '</a></div>' +
      tabsHtml([{ key: 'all', label: 'الكل' }, { key: 'online', label: 'متصلون' }, { key: 'friends', label: 'أصدقائي' }], 'all') +
      '<div class="p5-search"><span class="ico">🔍</span><input class="input" id="p5hSearch" placeholder="دور على عضو بالاسم أو اليوزر"></div>' +
      (online.length ? '<div class="p5-sec-head"><h2>نشطون الآن</h2><span class="sub">' + online.length + '</span></div>' +
        '<div class="p5-scroller">' + online.slice(0, 12).map((p) =>
          '<a class="p5-on" href="#/profile?id=' + p.id + '" data-link>' + av(p, '') + '<div class="nm">' + esc(p.display_name || p.username || '') + '</div></a>').join('') + '</div>' : '') +
      '<div class="p5-sec-head"><h2>الأعضاء</h2><span class="sub" id="p5hCount">' + people.length + '</span></div>' +
      '<div class="p5-grid3" id="p5hGrid"></div></div>';

    if (window.YCNames) await YCNames.load(people.map((p) => p.id));
    const grid = document.getElementById('p5hGrid');
    const draw = (list) => {
      grid.innerHTML = list.length ? list.map((p) =>
        '<a class="p5-member" href="#/profile?id=' + p.id + '" data-link>' + av(p, '') +
        (p.role && p.role !== 'user' ? '<span class="role">' + esc(p.role === 'admin' ? 'إدارة' : 'مشرف') + '</span>' : '') +
        '<div class="nm"' + (window.YCNames ? YCNames.style(p.id) : '') + '><span class="nmtxt">' + esc(p.display_name || p.username || 'عضو') + (p.verified_until && new Date(p.verified_until) > new Date() ? '<span class="p5-vtick">✔</span>' : '') + '</span>' + (p.title ? '<span class="p5-ttick">' + esc(p.title) + '</span>' : '') + '</div>' +
        '<div class="st"><span class="p5-dot' + (isOn(p) ? ' on' : '') + '"></span>' + (isOn(p) ? 'متصل' : timeAgo(p.last_seen)) + '</div></a>').join('')
        : '<div class="p5-empty" style="grid-column:1/-1">مفيش نتائج مطابقة.</div>';
      const c = document.getElementById('p5hCount'); if (c) c.textContent = list.length;
    };
    let filter = 'all', term = '';
    const apply = () => {
      let list = people;
      if (filter === 'online') list = list.filter(isOn);
      if (filter === 'friends') list = list.filter((p) => friendIds.indexOf(p.id) >= 0);
      if (term) {
        const q = term.toLowerCase();
        list = list.filter((p) => (p.display_name || '').toLowerCase().indexOf(q) >= 0 || (p.username || '').toLowerCase().indexOf(q) >= 0);
      }
      draw(list);
    };
    draw(people);
    document.querySelectorAll('#view [data-p5tab]').forEach((b) => {
      b.onclick = () => {
        filter = b.dataset.p5tab;
        document.querySelectorAll('#view [data-p5tab]').forEach((x) => x.classList.toggle('active', x === b));
        apply();
      };
    });
    const s = document.getElementById('p5hSearch');
    if (s) s.addEventListener('input', () => { term = s.value.trim(); apply(); });
  };

  /* ================= ROOMS ================= */
  const CROWN = '<svg class="p5-crown" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M3 8l4 3 5-6 5 6 4-3-2 11H5z"/></svg>';
  R.routes.rooms = async () => {
    if (!state.user) { location.hash = '#/login'; return; }
    const rooms = (await sb.from('rooms').select('*').eq('is_active', true).order('member_count', { ascending: false })).data || [];
    const pstats = {};
    try { const st = await sb.rpc('room_stats'); (st.data || []).forEach((s) => { pstats[s.room_id] = s; }); } catch (e) { console.warn('room_stats', e); }
    const pplN = (id) => ((pstats[id] || {}).people || 0);
    const ppl = (id) => { const n = pplN(id); return n === 0 ? 'لسه محدش شارك' : n === 1 ? 'مشارك واحد' : n === 2 ? 'مشاركان' : n <= 10 ? n + ' مشاركين' : n + ' مشارك'; };
    rooms.sort((a, b) => pplN(b.id) - pplN(a.id));
    const head = '<div class="p5-rhead">' +
        '<div class="p5-rgroup"><h1>الغرف</h1><span class="p5-rcount">' + rooms.length + '</span>' +
        '<button class="p5-icobtn" id="p5roomsMenu" aria-label="القائمة">' + glyph('menu', 17) + '</button></div>' +
        '<div class="p5-rgroup">' +
        '<button class="p5-icobtn" id="p5roomsClose" aria-label="إغلاق">' + glyph('close', 16) + '</button>' +
        '<a class="p5-icobtn" href="#/messages" data-link aria-label="الرسائل">' + glyph('chat', 17) + '</a></div></div>';

    const level = (r, cls) => '<span class="p5-level' + (cls ? ' ' + cls : '') + '">' + (r.level || 1) + '</span>';

    const feature = (r) => '<div class="p5-feat" data-room="' + esc(r.slug) + '">' +
        '<div class="p5-feat-top"><span class="p5-rk1" title="رقم الغرفة">' + (r.number || 1) + '</span></div>' +
        '<div class="p5-feat-in">' +
          '<div class="p5-feat-name">' + CROWN + '<span>' + esc(r.name) + '</span>' + CROWN + '</div>' +
          '<div class="p5-feat-meta"><span>' + ppl(r.id) + '</span>' +
            '<span>' + (r.is_premium ? 'جروب رسمي' : 'غرفة عامة') + '</span></div>' +
        '</div>' +
        '<a class="p5-feat-store" href="#/store" data-link>المتجر</a></div>';

    const row = (r, i) => '<a class="p5-rrow2" href="#/room?slug=' + esc(r.slug) + '" data-link>' +
        '<span class="p5-rk ' + (i < 2 ? 'gold' : i === 2 ? 'violet' : 'plain') + '">' + (i + 2) + '</span>' +
        tile(r.name, 'thumb') +
        '<div class="p5-rmid"><div class="nm">' + esc(r.name) +
          (r.is_premium ? '<span class="p5-official">' + CROWN + 'جروب رسمي</span>' : '') + '</div>' +
          '<div class="mt"><span>' + ppl(r.id) + '</span><span>رقم الغرفة ' + (r.number || (i + 2)) + '</span></div></div></a>';

    if (!rooms.length) {
      v().innerHTML = '<div class="p5">' + head +
        '<div class="p5-empty"><span class="ico">💬</span>مفيش غرف مفتوحة دلوقتي، جرب تاني بعد شوية.</div></div>';
      return;
    }
    const top = rooms[0], rest = rooms.slice(1);
    v().innerHTML = '<div class="p5">' + head +
      feature(top) +
      (rest.length ? '<div class="p5-sec"><h3>باقي الغرف</h3>' + rest.map(row).join('') + '</div>'
        : '<div class="p5-sec"><h3>باقي الغرف</h3><div class="p5-roomnote">غرفة واحدة مفتوحة دلوقتي. باقي الغرف بترجع واحدة واحدة، وأول ما ترجع هتلاقيها هنا في القايمة بنفس الترتيب.</div></div>') +
      '</div>';

    const f = document.querySelector('#view .p5-feat');
    if (f) f.addEventListener('click', (e) => {
      if (e.target.closest('.p5-feat-store')) return;
      location.hash = '#/room?slug=' + f.dataset.room;
    });
    const cl = document.getElementById('p5roomsClose');
    if (cl) cl.onclick = () => { location.hash = '#/home'; };
    const mn = document.getElementById('p5roomsMenu');
    if (mn) mn.onclick = () => { location.hash = '#/home'; };
  };

  /* ================= DM LIST ================= */
  async function convSummaries() {
    const mem = ((await sb.rpc('my_read_state')).data) || [];
    const ids = mem.map((m) => m.conversation_id);
    if (!ids.length) return [];
    const [c, m, g] = await Promise.all([
      sb.from('conversations').select('id,kind,title,last_message_at').in('id', ids).order('last_message_at', { ascending: false }),
      sb.from('conversation_members').select('conversation_id,user_id,profiles(username,display_name,avatar_url,last_seen,title)').in('conversation_id', ids),
      sb.from('direct_messages').select('id,conversation_id,sender_id,body,created_at').in('conversation_id', ids).order('created_at', { ascending: false }).limit(300)
    ]);
    const last = {}, readAt = {}, unread = {};
    mem.forEach((x) => { readAt[x.conversation_id] = x.last_read_at; });
    (g.data || []).forEach((msg) => {
      if (!last[msg.conversation_id]) last[msg.conversation_id] = msg;
      if (msg.sender_id !== uid() && new Date(msg.created_at) > new Date(readAt[msg.conversation_id] || 0)) unread[msg.conversation_id] = (unread[msg.conversation_id] || 0) + 1;
    });
    return (c.data || []).map((conv) => ({
      id: conv.id, kind: conv.kind, title: conv.title, last: last[conv.id], unread: unread[conv.id] || 0,
      others: (m.data || []).filter((x) => x.conversation_id === conv.id && x.user_id !== uid())
    }));
  }

  R.routes.messages = async () => {
    if (!uid()) { v().innerHTML = '<div class="card"><p class="muted">سجل دخول عشان تشوف رسايلك.</p></div>'; return; }
    v().innerHTML = '<div class="p5"><div class="p5-dmhead"><div><h1>رسائل خاصة</h1><div class="sub">محادثات بينك و بين الأعضاء</div></div>' +
      '<a class="btn btn-ghost" href="#/users" data-link style="height:32px;font-size:12px">الأعضاء</a></div>' +
      '<div class="p5-search"><span class="ico">🔍</span><input class="input" id="p5dmSearch" placeholder="دور في محادثاتك"></div>' +
      '<div id="p5dmList"><div class="result"><span class="spinner"></span><span class="small muted">جاري التحميل...</span></div></div>' +
      '<a class="p5-fab" href="#/users" data-link aria-label="محادثة جديدة">+</a></div>';
    const list = await convSummaries();
    if (window.YCNames) await YCNames.load(list.map((c) => (c.others[0] || {}).user_id));
    const box = document.getElementById('p5dmList');
    if (!box) return;
    const rowHtml = (c) => {
      const o = c.others[0] || {};
      const pr = o.profiles || {};
      const title = c.kind === 'group' ? (c.title || 'مجموعة') : nameOf(pr);
      const preview = c.last ? ((c.last.sender_id === uid() ? 'أنت: ' : '') + (c.last.body || '')) : 'لسه مفيش رسايل';
      return '<a class="p5-dmrow" href="#/dm?id=' + c.id + '" data-link data-name="' + esc(title) + '">' + av(pr, '') +
        '<div style="min-width:0;flex:1"><div class="nm"' + (window.YCNames && o.user_id ? YCNames.style(o.user_id) : '') + '>' + esc(title) + '<span class="p5-dot' + (isOn(pr) ? ' on' : '') + '"></span></div>' +
        '<div class="pv">' + esc(preview) + '</div></div>' +
        '<div class="rt"><span class="tm">' + (c.last ? timeAgo(c.last.created_at) : '') + '</span>' +
        (c.unread ? '<span class="p5-newchip">جديد ' + c.unread + '</span>' : '') + '</div></a>';
    };
    if (!list.length) {
      box.innerHTML = '<div class="p5-empty"><span class="ico">💬</span>مفيش محادثات لسه. افتح بروفايل أي عضو و اضغط «محادثة».</div>';
    } else {
      box.innerHTML = list.map(rowHtml).join('');
    }
    const dot = document.getElementById('dmDot');
    if (dot) { const total = list.reduce((n, c) => n + c.unread, 0); dot.hidden = !total; }
    const s = document.getElementById('p5dmSearch');
    if (s) s.addEventListener('input', () => {
      const q = s.value.trim().toLowerCase();
      box.querySelectorAll('.p5-dmrow').forEach((r) => { r.style.display = !q || (r.dataset.name || '').toLowerCase().indexOf(q) >= 0 ? '' : 'none'; });
    });
  };

  /* ================= STORE ================= */
  R.routes.store = async () => {
    if (!uid()) { v().innerHTML = '<div class="card"><p class="muted">سجل دخول عشان تشوف المتجر.</p></div>'; return; }
    const [memR, itemR, ownMemR, ownItemR, walR] = await Promise.all([
      sb.from('memberships').select('*').eq('active', true).order('sort'),
      sb.from('store_items').select('*').eq('active', true).order('sort'),
      sb.from('user_memberships').select('membership_id,expires_at').eq('user_id', uid()).gt('expires_at', new Date().toISOString()),
      sb.from('user_items').select('item_id,expires_at').eq('user_id', uid()),
      sb.from('wallets').select('coins').eq('user_id', uid()).maybeSingle()
    ]);
    const mems = memR.data || [], items = itemR.data || [];
    const ownedMem = {}, ownedItem = {};
    (ownMemR.data || []).forEach((x) => { ownedMem[x.membership_id] = x.expires_at; });
    (ownItemR.data || []).forEach((x) => {
      if (!x.expires_at || new Date(x.expires_at) > new Date()) ownedItem[x.item_id] = x.expires_at;
    });
    const coins = walR.data ? Number(walR.data.coins || 0) : 0;
    const purchases = Object.keys(ownedMem).length + Object.keys(ownedItem).length;
    const dur = (d) => (!d ? 'دائم' : d === 1 ? 'يوم' : d === 2 ? 'يومان' : d + ' يومًا');
    const money = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const card = (o) => {
      const owned = !!o.owned;
      const tile = o.img
        ? '<div class="tile img"><img src="' + esc(o.img) + '" alt="" loading="lazy"></div>'
        : (o.slug && ICON_FOR[o.slug]
            ? '<div class="tile ico" style="background:' + (TINTS[o.slug] || 'var(--primary)') + '">' + glyph(ICON_FOR[o.slug], 22) + '</div>'
            : '<div class="tile"><b>' + esc(String(o.name || '?').trim()[0] || '?') + '</b></div>');
      return '<div class="p5-item' + (owned ? ' owned' : '') + '">' +
        (owned ? '<span class="p5-own">تملكها</span>' : '') + tile +
        '<div class="nm">' + esc(o.name) + '</div>' +
        '<div class="px">' + fmt(o.price) + ' <i>كوينز</i></div>' +
        '<div class="dy">' + dur(o.days) + '</div>' +
        (owned ? '<button class="p5-buy owned" disabled>مفعّل</button>'
               : '<button class="p5-buy" data-buy="' + o.id + '" data-kind="' + o.kind + '">شراء</button>') + '</div>';
    };
    const itemCard = (it) => card({
      id: it.id, kind: it.kind, name: it.name, price: it.price_coins, days: it.days, slug: it.slug,
      img: it.kind === 'avatar' && it.emoji && it.emoji.indexOf('assets/') === 0 ? it.emoji : '',
      owned: !!ownedItem[it.id]
    });

    const perks = items.filter((x) => x.kind === 'perk');
    const titles = items.filter((x) => x.kind === 'title');
    const avatars = items.filter((x) => x.kind === 'avatar');

    const secs = [];
    if (mems.length) secs.push({ key: 'memberships', label: 'العضويات', html: mems.map((m) => card({
      id: m.id, kind: 'membership', name: m.name, price: m.price_coins, days: m.days, slug: m.slug, owned: !!ownedMem[m.id] })).join('') });
    if (perks.length) secs.push({ key: 'perks', label: 'المزايا', html: perks.map(itemCard).join('') });
    if (titles.length) secs.push({ key: 'titles', label: 'الأوسمة', html: titles.map(itemCard).join('') });
    if (avatars.length) secs.push({ key: 'avatars', label: 'الأفاتار', html: avatars.map(itemCard).join('') });

    v().innerHTML = '<div class="p5">' +
      '<div class="p5-shead"><div><div class="ttl">متجر الموقع 🛍️</div></div>' +
        '<a class="p5-pill" href="#/profile" data-link>' + (purchases || 0) + ' مشترياتي</a></div>' +
      '<div class="p5-balance"><div class="p5-bal"><div class="p5-bal-lbl">رصيدك</div>' +
        '<div class="p5-bal-val">' + money(coins) + '<small>كوينز</small></div></div>' +
        '<button class="p5-charge" id="p5charge">+ شحن</button></div>' +
      (secs.length ? tabsHtml([{ key: 'all', label: 'الكل' }].concat(secs.map((s) => ({ key: s.key, label: s.label }))), 'all') : '') +
      '<div id="p5storeBody">' +
        (secs.length ? secs.map((s) => '<div class="p5-sec" data-sec="' + s.key + '"><h3>' + esc(s.label) + '</h3><div class="p5-grid2">' + s.html + '</div></div>').join('')
          : '<div class="p5-empty"><span class="ico">🛍️</span>المتجر فاضي دلوقتي.</div>') +
      '</div></div>';

    const ch = document.getElementById('p5charge');
    if (ch) ch.onclick = () => { location.hash = '#/wallet'; };

    document.querySelectorAll('#view [data-p5tab]').forEach((b) => {
      b.onclick = () => {
        document.querySelectorAll('#view [data-p5tab]').forEach((x) => x.classList.toggle('active', x === b));
        document.querySelectorAll('#p5storeBody [data-sec]').forEach((s) => {
          s.style.display = b.dataset.p5tab === 'all' || s.dataset.sec === b.dataset.p5tab ? '' : 'none';
        });
      };
    });

    document.getElementById('p5storeBody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-buy]');
      if (!btn) return;
      const id = btn.dataset.buy, kind = btn.dataset.kind;
      if (!uid()) return toast('سجل دخول الأول', 'err');
      const label = kind === 'membership' ? 'الاشتراك' : 'الشراء';
      R.modal('<h3>تأكيد ' + label + '</h3><p class="small muted">هيتخصم السعر من رصيدك فورًا.</p>' +
        '<div class="row"><button class="btn btn-primary" id="p5yes">تأكيد</button><button class="btn btn-ghost" id="p5no">إلغاء</button></div>');
      document.getElementById('p5no').onclick = R.closeModal;
      document.getElementById('p5yes').onclick = async () => {
        const res = kind === 'membership'
          ? await sb.rpc('buy_membership', { p_membership: id })
          : await sb.rpc('buy_item', { target: id });
        R.closeModal();
        if (res.error) return toast(res.error.message, 'err');
        toast(kind === 'membership' ? 'اتفعلت العضوية ✅' : 'تم الشراء ✅', 'ok');
        R.render();
      };
    });
  };
})();
