/* Phase 2: posts, likes, comments, stories, follows, notifications. Registered onto the phase-1 router. */
(function () {
  'use strict';
  const R = window.YCRouter;
  const { sb, t, esc, avatarHtml, toast, modal, closeModal, timeAgo, state } = R;

  const skeleton = (n) => '<div class="card" style="margin-bottom:10px"><div class="row"><span class="avatar sm" style="opacity:.4"></span><div style="flex:1"><div style="height:10px;width:40%;background:#333A48;border-radius:6px;margin-bottom:6px"></div><div style="height:10px;width:25%;background:#2A303C;border-radius:6px"></div></div></div><div style="height:12px;background:#2A303C;border-radius:6px;margin-top:12px"></div><div style="height:12px;width:70%;background:#2A303C;border-radius:6px;margin-top:6px"></div></div>'.repeat(n || 3);

  /* ---------- stories ---------- */
  async function storiesStrip() {
    const { data } = await sb.from('stories').select('id,body,color,created_at,user_id,profiles(username,display_name,avatar_url)').order('created_at', { ascending: false }).limit(12);
    const items = (data || []).map(s => '<button class="story" data-story="' + s.id + '" data-body="' + esc(s.body) + '" data-color="' + esc(s.color) + '" data-who="' + esc((s.profiles && (s.profiles.display_name || s.profiles.username)) || 'عضو') + '">' +
      '<span class="story-ring" style="background:' + esc(s.color) + '">' + esc(((s.profiles && (s.profiles.display_name || s.profiles.username)) || '?').charAt(0)) + '</span>' +
      '<span class="story-name">' + esc((s.profiles && (s.profiles.display_name || s.profiles.username)) || 'عضو') + '</span></button>').join('');
    return '<div class="stories">' +
      (state.user ? '<button class="story" id="addStory"><span class="story-ring add">+</span><span class="story-name">أضف خاطرة</span></button>' : '') +
      (items || '<span class="small muted" style="padding:10px">مفيش خواطر دلوقتي</span>') + '</div>';
  }

  /* ---------- feed ---------- */
  R.routes.feed = async () => {
    const v = document.getElementById('view');
    v.innerHTML = '<div class="section-head"><div><h1 class="section-title">المنشورات</h1><p class="section-sub">شارك و تفاعل مع الأعضاء</p></div></div>' +
      '<div id="storiesWrap">' + skeleton(1) + '</div>' +
      (state.user ? '<div class="card" style="margin-bottom:12px"><textarea class="textarea" id="postBody" rows="2" maxlength="2000" placeholder="اكتب حاجة..."></textarea>' +
        '<div class="row" style="margin-top:8px"><span class="small muted" id="postCount">0/2000</span><div class="spacer"></div><button class="btn btn-primary" id="postBtn">نشر</button></div></div>' : '') +
      '<div id="feedList">' + skeleton(3) + '</div>';

    const wrap = document.getElementById('storiesWrap');
    if (!wrap) return;
    wrap.innerHTML = await storiesStrip();
    wrap.addEventListener('click', async (e) => {
      const add = e.target.closest('#addStory');
      const st = e.target.closest('[data-story]');
      if (add) {
        modal('<h3>أضف خاطرة</h3><label class="field"><span>اكتب خاطرتك (تختفي بعد 24 ساعة)</span><input class="input" id="stBody" maxlength="200" placeholder="خاطرة قصيرة"></label>' +
          '<div class="field"><span>اللون</span><div class="row" id="stColors">' +
          ['#2478F0', '#20A7DC', '#16BD86', '#E8B800', '#7A4BF0'].map((c, i) => '<button data-c="' + c + '" style="width:28px;height:28px;border-radius:50%;background:' + c + (i === 0 ? ';outline:2px solid #fff' : '') + '"></button>').join('') +
          '</div></div><div class="row"><button class="btn btn-primary" id="stSave">نشر الخاطرة</button><button class="btn btn-ghost" id="stCancel">إلغاء</button></div>');
        let color = '#2478F0';
        document.querySelectorAll('#stColors button').forEach(b => b.onclick = () => { color = b.dataset.c; document.querySelectorAll('#stColors button').forEach(x => x.style.outline = 'none'); b.style.outline = '2px solid #fff'; });
        document.getElementById('stCancel').onclick = closeModal;
        document.getElementById('stSave').onclick = async () => {
          const body = document.getElementById('stBody').value.trim();
          if (!body) return toast('اكتب حاجة الأول', 'err');
          const { error } = await sb.from('stories').insert({ user_id: state.user.id, body, color });
          if (error) return toast(error.message, 'err');
          closeModal(); toast('نشرت ✅', 'ok'); wrap.innerHTML = await storiesStrip();
        };
      }
      if (st) {
        modal('<div style="background:' + st.dataset.color + ';border-radius:14px;padding:22px;min-height:180px;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;font-size:17px">' + esc(st.dataset.body) + '</div>' +
          '<p class="small muted" style="margin-top:10px">' + esc(st.dataset.who) + '</p><button class="btn btn-ghost btn-block" id="stClose">إغلاق</button>');
        document.getElementById('stClose').onclick = closeModal;
      }
    });

    const list = document.getElementById('feedList');
    if (!list) return;
    const loadFeed = async () => {
      const { data: posts, error } = await sb.from('posts').select('id,body,created_at,user_id,author:profiles!posts_user_id_fkey(username,display_name,avatar_url)').is('deleted_at', null).order('created_at', { ascending: false }).limit(30);
      if (error) { list.innerHTML = '<div class="empty"><p>مش قادر أحمل المنشورات دلوقتي. جرب تحدّث الصفحة.</p></div>'; return; }
      const ids = (posts || []).map(p => p.id);
      let likes = [], comments = [], mine = new Set(), following = new Set();
      if (ids.length) {
        const [l, c] = await Promise.all([
          sb.from('post_likes').select('post_id,user_id').in('post_id', ids),
          sb.from('post_comments').select('id,post_id,body,created_at,user_id,profiles(username,display_name)').in('post_id', ids).order('created_at')
        ]);
        likes = l.data || []; comments = c.data || [];
        if (state.user) {
          likes.filter(x => x.user_id === state.user.id).forEach(x => mine.add(x.post_id));
          const f = await sb.from('follows').select('following_id').eq('follower_id', state.user.id);
          (f.data || []).forEach(x => following.add(x.following_id));
        }
      }
      if (!posts || !posts.length) { list.innerHTML = '<div class="empty"><div class="ico">📝</div><p>لسه مفيش منشورات. أول منشور ليك يبقى الأول.</p></div>'; return; }
      list.innerHTML = posts.map(p => {
        const pr = p.author || {};
        const likeCount = likes.filter(x => x.post_id === p.id).length;
        const cs = comments.filter(x => x.post_id === p.id);
        const isMine = state.user && p.user_id === state.user.id;
        const iFollow = following.has(p.user_id);
        return '<div class="card" style="margin-bottom:10px" data-post="' + p.id + '">' +
          '<div class="row">' + avatarHtml(pr, 'sm') +
            '<div><div style="font-weight:700;font-size:13.5px">' + esc(pr.display_name || pr.username || 'عضو') + '</div>' +
            '<div class="small muted">' + timeAgo(p.created_at) + '</div></div><div class="spacer"></div>' +
            (isMine ? '<button class="small muted" data-editpost="' + p.id + '" style="margin-inline-end:8px">تعديل</button><button class="small muted" data-delpost="' + p.id + '">حذف</button>'
                    : (state.user ? '<button class="btn btn-ghost" style="height:28px;font-size:11.5px" data-follow="' + p.user_id + '" data-on="' + (iFollow ? '1' : '0') + '">' + (iFollow ? 'متابَع' : 'متابعة') + '</button>' : '')) +
          '</div>' +
          '<p style="margin:10px 0;white-space:pre-wrap">' + esc(p.body) + '</p>' +
          '<div class="row small">' +
            '<button class="like' + (mine.has(p.id) ? ' on' : '') + '" data-like="' + p.id + '">❤ ' + likeCount + '</button>' +
            '<button class="like" data-comment="' + p.id + '">💬 ' + cs.length + '</button>' +
          '</div>' +
          '<div class="comments" id="c-' + p.id + '" hidden>' +
            cs.map(c => '<div class="comment"><b>' + esc((c.profiles && (c.profiles.display_name || c.profiles.username)) || 'عضو') + '</b> ' + esc(c.body) +
              ((state.user && (c.user_id === state.user.id || (state.profile && (state.profile.role === 'admin' || state.profile.role === 'moderator')))) ? ' <button class="small muted" data-delcomment="' + c.id + '" data-post="' + p.id + '">حذف</button>' : '') + '</div>').join('') +
            (state.user ? '<div class="row" style="margin-top:6px"><input class="input" id="ci-' + p.id + '" placeholder="اكتب تعليق..." maxlength="600"><button class="btn btn-primary" data-sendc="' + p.id + '">إرسال</button></div>' : '') +
          '</div></div>';
      }).join('');
    };
    await loadFeed();

    list.addEventListener('click', async (e) => {
      const like = e.target.closest('[data-like]');
      const com = e.target.closest('[data-comment]');
      const sendc = e.target.closest('[data-sendc]');
      const delp = e.target.closest('[data-delpost]');
      const edp = e.target.closest('[data-editpost]');
      const delc = e.target.closest('[data-delcomment]');
      const fol = e.target.closest('[data-follow]');
      if (like) {
        if (!state.user) return toast('سجل دخول الأول', 'err');
        const id = like.dataset.like, on = like.classList.contains('on');
        const q = on ? sb.from('post_likes').delete().match({ post_id: id, user_id: state.user.id })
                     : sb.from('post_likes').insert({ post_id: id, user_id: state.user.id });
        const { error } = await q;
        if (error) return toast(error.message, 'err');
        like.classList.toggle('on');
        const n = parseInt(like.textContent.replace(/\D/g, '') || '0', 10) + (on ? -1 : 1);
        like.textContent = '❤ ' + Math.max(n, 0);
        if (!on) {
          const { data: p } = await sb.from('posts').select('user_id').eq('id', id).maybeSingle();
          if (p && p.user_id !== state.user.id) await sb.from('notifications').insert({ user_id: p.user_id, actor_id: state.user.id, kind: 'like', body: 'عمل لايك على منشورك', post_id: id });
        }
      }
      if (com) { const box = document.getElementById('c-' + com.dataset.comment); box.hidden = !box.hidden; }
      if (sendc) {
        const id = sendc.dataset.sendc, inp = document.getElementById('ci-' + id);
        const body = inp.value.trim(); if (!body) return;
        const { error } = await sb.from('post_comments').insert({ post_id: id, user_id: state.user.id, body });
        if (error) return toast(error.message, 'err');
        const { data: p } = await sb.from('posts').select('user_id').eq('id', id).maybeSingle();
        if (p && p.user_id !== state.user.id) await sb.from('notifications').insert({ user_id: p.user_id, actor_id: state.user.id, kind: 'comment', body: 'علق على منشورك: ' + body.slice(0, 60), post_id: id });
        await loadFeed();
        const box = document.getElementById('c-' + id); if (box) box.hidden = false;
      }
      if (edp) {
        const card = edp.closest('[data-post]');
        const current = card ? card.querySelector('p').textContent : '';
        modal('<h3>تعديل المنشور</h3><textarea class="textarea" id="editBody" rows="4" maxlength="2000">' + esc(current) + '</textarea>' +
          '<div class="row" style="margin-top:8px"><button class="btn btn-primary" id="editSave">حفظ</button><button class="btn btn-ghost" id="editCancel">إلغاء</button></div>');
        document.getElementById('editCancel').onclick = closeModal;
        document.getElementById('editSave').onclick = async () => {
          const body = document.getElementById('editBody').value.trim();
          if (!body) return toast('المنشور فاضي', 'err');
          const { error } = await sb.from('posts').update({ body }).eq('id', edp.dataset.editpost);
          closeModal();
          if (error) return toast(error.message, 'err');
          toast('اتحفظ ✅', 'ok'); await loadFeed();
        };
      }
      if (delc) {
        const { error } = await sb.from('post_comments').delete().eq('id', delc.dataset.delcomment);
        if (error) return toast(error.message, 'err');
        await loadFeed();
        const box = document.getElementById('c-' + delc.dataset.post); if (box) box.hidden = false;
      }
      if (delp) {
        const { error } = await sb.from('posts').update({ deleted_at: new Date().toISOString() }).eq('id', delp.dataset.delpost);
        if (error) return toast(error.message, 'err');
        toast('اتحذف', 'ok'); await loadFeed();
      }
      if (fol) {
        if (!state.user) return toast('سجل دخول الأول', 'err');
        const id = fol.dataset.follow, on = fol.dataset.on === '1';
        const q = on ? sb.from('follows').delete().match({ follower_id: state.user.id, following_id: id })
                     : sb.from('follows').insert({ follower_id: state.user.id, following_id: id });
        const { error } = await q;
        if (error) return toast(error.message, 'err');
        fol.dataset.on = on ? '0' : '1'; fol.textContent = on ? 'متابعة' : 'متابَع';
        if (!on) await sb.from('notifications').insert({ user_id: id, actor_id: state.user.id, kind: 'follow', body: 'بدأ يتابعك' });
      }
    });

    const pb = document.getElementById('postBtn');
    if (pb) {
      const ta = document.getElementById('postBody');
      ta.addEventListener('input', () => { document.getElementById('postCount').textContent = ta.value.length + '/2000'; });
      pb.onclick = async () => {
        const body = ta.value.trim(); if (!body) return;
        pb.disabled = true; pb.textContent = '...';
        const { error } = await sb.from('posts').insert({ user_id: state.user.id, body });
        pb.disabled = false; pb.textContent = 'نشر';
        if (error) return toast(error.message, 'err');
        ta.value = ''; document.getElementById('postCount').textContent = '0/2000';
        await loadFeed();
      };
    }
  };

  /* unread badge for the bottom nav */
  async function refreshUnread() {
    const dot = document.getElementById('notifDot');
    if (!dot) return;
    if (!state.user) { dot.hidden = true; return; }
    const { count } = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', state.user.id).is('read_at', null);
    dot.hidden = !count;
  }
  setTimeout(refreshUnread, 1500);
  window.addEventListener('hashchange', () => setTimeout(refreshUnread, 800));

  /* ---------- notifications ---------- */
  R.routes.notifications = async () => {
    const v = document.getElementById('view');
    if (!state.user) { v.innerHTML = '<div class="card"><p class="muted">سجل دخول عشان تشوف إشعاراتك.</p></div>'; return; }
    v.innerHTML = '<div class="section-head"><h1 class="section-title">الإشعارات</h1></div><div id="notifList">' + skeleton(2) + '</div>';
    const { data, error } = await sb.from('notifications').select('id,kind,body,created_at,read_at,actor_id,profiles(username,display_name,avatar_url)').eq('user_id', state.user.id).order('created_at', { ascending: false }).limit(50);
    const box = document.getElementById('notifList');
    if (error) { box.innerHTML = '<div class="empty"><p>مش قادر أحمل الإشعارات دلوقتي.</p></div>'; return; }
    if (!data || !data.length) { box.innerHTML = '<div class="empty"><div class="ico">🔔</div><p>مفيش إشعارات لسه.</p></div>'; return; }
    box.innerHTML = data.map(n => '<div class="result" style="' + (n.read_at ? '' : 'border-color:#2478F0') + '">' + avatarHtml(n.profiles || {}, 'sm') +
      '<div><div style="font-size:13.5px"><b>' + esc((n.profiles && (n.profiles.display_name || n.profiles.username)) || 'عضو') + '</b> ' + esc(n.body) + '</div>' +
      '<div class="small muted">' + timeAgo(n.created_at) + '</div></div></div>').join('');
    await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', state.user.id).is('read_at', null);
    const dot = document.getElementById('notifDot'); if (dot) dot.hidden = true;
  };
})();
