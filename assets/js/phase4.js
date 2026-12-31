/* Phase 4a: direct messages (list + thread + realtime) and notification polish. */
(function () {
  'use strict';
  const R = window.YCRouter;
  const { sb, esc, avatarHtml, toast, timeAgo, state } = R;
  const uid = () => (state.user ? state.user.id : null);
  const nameOf = (p) => (p && (p.display_name || p.username)) || 'عضو';
  const skel = (n) => '<div class="result"><span class="spinner"></span><span class="small muted">جاري التحميل...</span></div>'.repeat(n || 2);
  const when = (s) => { try { return YCTime.stamp(s); } catch (e) { return ''; } };
  let activeCh = null;

  function dropChannel() { if (activeCh) { try { sb.removeChannel(activeCh); } catch (e) {} activeCh = null; } }
  window.addEventListener('hashchange', dropChannel);

  /* ---------- data helpers ---------- */
  async function myMemberships() {
    const { data } = await sb.rpc('my_read_state');
    return data || [];
  }

  async function convSummaries() {
    const mem = await myMemberships();
    const ids = mem.map((m) => m.conversation_id);
    if (!ids.length) return [];
    const [c, m, g] = await Promise.all([
      sb.from('conversations').select('id,kind,title,last_message_at').in('id', ids).order('last_message_at', { ascending: false }),
      sb.from('conversation_members').select('conversation_id,user_id,profiles(username,display_name,avatar_url)').in('conversation_id', ids),
      sb.from('direct_messages').select('id,conversation_id,sender_id,body,created_at').in('conversation_id', ids).order('created_at', { ascending: false }).limit(300)
    ]);
    const last = {}, readAt = {}, unread = {};
    mem.forEach((x) => { readAt[x.conversation_id] = x.last_read_at; });
    (g.data || []).forEach((msg) => {
      if (!last[msg.conversation_id]) last[msg.conversation_id] = msg;
      if (msg.sender_id !== uid() && new Date(msg.created_at) > new Date(readAt[msg.conversation_id] || 0)) {
        unread[msg.conversation_id] = (unread[msg.conversation_id] || 0) + 1;
      }
    });
    return (c.data || []).map((conv) => ({
      id: conv.id, kind: conv.kind, title: conv.title, last: last[conv.id], unread: unread[conv.id] || 0,
      others: (m.data || []).filter((x) => x.conversation_id === conv.id && x.user_id !== uid())
    }));
  }

  async function refreshDmDot() {
    const dot = document.getElementById('dmDot');
    if (!dot) return;
    if (!uid()) { dot.hidden = true; return; }
    const list = await convSummaries();
    const total = list.reduce((n, c) => n + c.unread, 0);
    dot.hidden = !total;
  }
  setTimeout(refreshDmDot, 2000);

  /* ---------- message list ---------- */
  R.routes.messages = async () => {
    const v = document.getElementById('view');
    if (!uid()) { v.innerHTML = '<div class="card"><p class="muted">سجل دخول عشان تشوف رسايلك.</p></div>'; return; }
    v.innerHTML = '<div class="section-head"><div><h1 class="section-title">الرسايل</h1><p class="section-sub">محادثات خاصة بينك و بين الأعضاء</p></div>' +
      '<a class="btn btn-ghost" href="#/friends" data-link>محادثة جديدة</a></div><div id="convList">' + skel(2) + '</div>';
    const list = await convSummaries();
    const box = document.getElementById('convList');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<div class="empty"><div class="ico">💬</div><p>مفيش محادثات لسه. افتح بروفايل أي عضو و اضغط «ابعت رسالة».</p></div>';
      return;
    }
    box.innerHTML = list.map((c) => {
      const o = c.others[0] || {};
      const title = c.kind === 'group' ? (c.title || 'مجموعة') : nameOf(o.profiles);
      const preview = c.last ? ((c.last.sender_id === uid() ? 'أنت: ' : '') + c.last.body) : 'لسه مفيش رسايل';
      return '<a class="result" href="#/dm?id=' + c.id + '" data-link>' + avatarHtml(o.profiles || {}, 'sm') +
        '<div style="flex:1;min-width:0"><div class="row" style="justify-content:space-between"><b style="font-size:14.5px">' + esc(title) + '</b>' +
        '<span class="small muted">' + (c.last ? when(c.last.created_at) : '') + '</span></div>' +
        '<div class="small muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(preview) + '</div></div>' +
        (c.unread ? '<span class="tag rank">' + c.unread + '</span>' : '') + '</a>';
    }).join('');
    refreshDmDot();
  };

  /* ---------- one conversation ---------- */
  R.routes.dm = async ({ params }) => {
    const v = document.getElementById('view');
    const id = params.get('id');
    if (!uid()) { v.innerHTML = '<div class="card"><p class="muted">سجل دخول عشان تفتح المحادثة.</p></div>'; return; }
    if (!id) { v.innerHTML = '<div class="card"><p class="muted">المحادثة مش موجودة.</p></div>'; return; }

    const [conv, mem] = await Promise.all([
      sb.from('conversations').select('id,kind,title').eq('id', id).maybeSingle(),
      sb.from('conversation_members').select('user_id,profiles(username,display_name,avatar_url,title)').eq('conversation_id', id)
    ]);
    if (!conv.data) { v.innerHTML = '<div class="card"><p class="muted">مش مسموح تفتح المحادثة دي.</p></div>'; return; }
    const others = (mem.data || []).filter((x) => x.user_id !== uid());
    const other = others[0] || {};
    const title = conv.data.kind === 'group' ? (conv.data.title || 'مجموعة') : nameOf(other.profiles);
    if (window.YCNames && other.user_id) await YCNames.load([other.user_id]);

    v.innerHTML = '<div class="chat-wrap">' +
      '<div class="chat-head"><a class="icon-btn" href="#/messages" data-link aria-label="رجوع">‹</a>' + avatarHtml(other.profiles || {}, 'sm') +
      '<div style="flex:1;min-width:0"><b style="font-size:15px' + (window.YCNames && other.user_id && YCNames.color(other.user_id) ? ';color:' + YCNames.color(other.user_id) : '') + '">' + esc(title) +
      ((other.profiles && other.profiles.title) ? '<span class="p5-ttick">' + esc(other.profiles.title) + '</span>' : '') +
      '</b><div class="small muted">محادثة خاصة</div></div></div>' +
      '<div class="chat-body" id="dmBody"><div class="result"><span class="spinner"></span><span class="small muted">جاري التحميل...</span></div></div>' +
      '<form class="chat-foot" id="dmForm"><input class="input" id="dmInput" placeholder="اكتب رسالتك..." autocomplete="off" maxlength="2000"><button class="btn btn-primary" type="submit">إرسال</button></form>' +
      '</div>';

    const body = document.getElementById('dmBody');
    const mine = (m) => m.sender_id === uid();
    const bubble = (m) => '<div class="msg ' + (mine(m) ? 'mine' : '') + '" data-mid="' + m.id + '">' +
      '<div><div class="bubble">' + esc(m.body || '') + '</div><div class="time">' + when(m.created_at) + '</div></div></div>';

    const { data: msgs } = await sb.from('direct_messages').select('id,sender_id,body,created_at').eq('conversation_id', id).is('deleted_at', null).order('created_at', { ascending: true }).limit(200);
    body.innerHTML = (msgs && msgs.length) ? msgs.map(bubble).join('')
      : '<div class="empty"><div class="ico">💬</div><p>ابدأ الكلام، دي أول رسالة بينكم.</p></div>';
    body.scrollTop = body.scrollHeight;
    /* read receipt: the other side's read time, unless they bought the ghost perk */
    const markRead = async () => {
      const { data: rs } = await sb.rpc('dm_read_state', { conv: id });
      const row = (rs || [])[0];
      const lastMine = [...body.querySelectorAll('.msg.mine')].pop();
      body.querySelectorAll('.p5-seen').forEach((x) => x.remove());
      if (!row || !lastMine) return;
      const t = lastMine.querySelector('.time');
      const sent = (msgs || []).filter((m) => m.id === lastMine.dataset.mid)[0];
      if (!t || !sent) return;
      if (new Date(row.last_read_at) >= new Date(sent.created_at)) {
        t.insertAdjacentHTML('afterend', '<div class="p5-seen">تم القراءة ✓</div>');
      }
    };
    markRead();

    await sb.from('conversation_members').update({ last_read_at: new Date().toISOString() }).match({ conversation_id: id, user_id: uid() });

    dropChannel();
    activeCh = sb.channel('dm:' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: 'conversation_id=eq.' + id }, (p) => {
        const m = p.new;
        if (document.querySelector('[data-mid="' + m.id + '"]')) return;
        if (body.querySelector('.empty')) body.innerHTML = '';
        body.insertAdjacentHTML('beforeend', bubble(m));
        body.scrollTop = body.scrollHeight;
        if (!mine(m)) sb.from('conversation_members').update({ last_read_at: new Date().toISOString() }).match({ conversation_id: id, user_id: uid() });
      })
      .subscribe();

    const form = document.getElementById('dmForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('dmInput');
      const text = (input.value || '').trim();
      if (!text) return;
      input.value = '';
      const { error } = await sb.from('direct_messages').insert({ conversation_id: id, sender_id: uid(), body: text });
      if (error) { input.value = text; return toast(error.message === 'blocked' ? 'مش مسموح تبعت رسالة للعضو ده' : 'الرسالة مبعتتش، جرب تاني', 'err'); }
      refreshDmDot();
    });
  };

  /* ---------- start a chat from any profile ---------- */
  const origProfile = R.routes.profile;
  R.routes.profile = async (ctx) => {
    await origProfile(ctx);
    const id = (ctx.params && ctx.params.get('id')) || (state.user && state.user.id);
    if (!state.user || !id || id === state.user.id) return;
    const card = document.querySelector('#view .card');
    if (!card) return;
    const row = document.createElement('div');
    row.className = 'row';
    row.style.cssText = 'justify-content:center;margin-top:12px';
    row.innerHTML = '<button class="btn btn-primary" id="startDm">ابعت رسالة</button>';
    card.appendChild(row);
    row.querySelector('#startDm').addEventListener('click', async () => {
      const { data, error } = await sb.rpc('open_dm', { other: id });
      if (error) return toast(error.message.indexOf('blocked') > -1 ? 'مش مسموح تبدأ محادثة مع العضو ده' : 'مش قادر أفتح المحادثة', 'err');
      location.hash = '#/dm?id=' + data;
    });
  };

  /* ---------- notifications: unread, mark read, open the thing ---------- */
  R.routes.notifications = async () => {
    const v = document.getElementById('view');
    if (!uid()) { v.innerHTML = '<div class="card"><p class="muted">سجل دخول عشان تشوف إشعاراتك.</p></div>'; return; }
    v.innerHTML = '<div class="section-head"><div><h1 class="section-title">الإشعارات</h1><p class="section-sub">الجديد من الأصدقاء و المنشورات</p></div>' +
      '<button class="btn btn-ghost" id="markAll">تحديد الكل كمقروء</button></div><div id="notifList">' + skel(2) + '</div>';
    const { data, error } = await sb.from('notifications').select('id,kind,body,created_at,read_at,actor_id,post_id,actor:profiles!notifications_actor_id_fkey(username,display_name,avatar_url)').eq('user_id', uid()).order('created_at', { ascending: false }).limit(50);
    const box = document.getElementById('notifList');
    if (!box) return;
    if (error) { box.innerHTML = '<div class="empty"><p>مش قادر أحمل الإشعارات دلوقتي.</p></div>'; return; }
    if (!data || !data.length) { box.innerHTML = '<div class="empty"><div class="ico">🔔</div><p>مفيش إشعارات لسه.</p></div>'; return; }
    box.innerHTML = data.map((n) => '<div class="result notif" data-nid="' + n.id + '" data-kind="' + esc(n.kind) + '" data-actor="' + esc(n.actor_id || '') + '" data-post="' + esc(n.post_id || '') + '" style="cursor:pointer;' + (n.read_at ? '' : 'border-color:var(--primary)') + '">' +
      avatarHtml(n.actor || {}, 'sm') +
      '<div style="flex:1;min-width:0"><div style="font-size:13.5px"><b>' + esc(nameOf(n.actor)) + '</b> ' + esc(n.body) + '</div>' +
      '<div class="small muted">' + when(n.created_at) + '</div></div>' +
      (n.read_at ? '' : '<span class="tag rank">جديد</span>') + '</div>').join('');

    const markAll = document.getElementById('markAll');
    markAll.addEventListener('click', async () => {
      await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', uid()).is('read_at', null);
      document.querySelectorAll('.notif').forEach((el) => { el.style.borderColor = ''; const t = el.querySelector('.tag.rank'); if (t) t.remove(); });
      const dot = document.getElementById('notifDot'); if (dot) dot.hidden = true;
      toast('اتقريت كلها', 'ok');
    });

    box.addEventListener('click', async (e) => {
      const el = e.target.closest('.notif');
      if (!el) return;
      await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', el.dataset.nid);
      const dot = document.getElementById('notifDot'); if (dot) dot.hidden = true;
      const kind = el.dataset.kind, actor = el.dataset.actor, post = el.dataset.post;
      if ((kind === 'friend' || kind === 'follow') && actor) { location.hash = '#/profile?id=' + actor; return; }
      if (post) {
        location.hash = '#/feed';
        setTimeout(() => {
          const p = document.querySelector('[data-post="' + post + '"]');
          if (p) { p.scrollIntoView({ block: 'center' }); p.style.outline = '2px solid var(--primary)'; }
        }, 1400);
        return;
      }
      if (actor) location.hash = '#/profile?id=' + actor;
    });
  };
})();
