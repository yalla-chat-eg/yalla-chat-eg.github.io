/* Phase 2b: friend requests, friends list, blocking. Overrides the users and profile routes. */
(function () {
  'use strict';
  const R = window.YCRouter;
  const { sb, esc, avatarHtml, toast, modal, closeModal, timeAgo, state } = R;
  const uid = () => (state.user ? state.user.id : null);
  const skel = '<div class="result"><span class="spinner"></span><span class="small muted">جاري التحميل...</span></div>';

  /* friends + requests + directory in one screen */
  R.routes.users = async () => {
    const v = document.getElementById('view');
    v.innerHTML = '<div class="section-head"><div><h1 class="section-title">الأصدقاء</h1><p class="section-sub">الموجودين و طلبات الصداقة</p></div></div>' +
      '<div id="frTop">' + skel + '</div>' +
      '<div class="auth-tabs" style="max-width:420px;margin-top:12px"><button data-ftab="all" class="active">الكل</button><button data-ftab="friends">الأصدقاء</button><button data-ftab="follow">أتابعهم</button></div>' +
      '<input class="input" id="userSearch" placeholder="ابحث بالاسم أو اليوزر..." style="margin:10px 0">' +
      '<div id="userList">' + skel + '</div>';

    let tab = 'all', q = '';
    let people = [], friends = new Set(), outgoing = new Set(), incoming = new Map(), following = new Set(), blocked = new Set();

    const load = async () => {
      const { data: profs } = await sb.from('profiles').select('id,username,display_name,avatar_url,last_seen,role,country').order('last_seen', { ascending: false }).limit(80);
      people = profs || [];
      friends = new Set(); outgoing = new Set(); incoming = new Map(); following = new Set(); blocked = new Set();
      if (uid()) {
        const [fr, fo, bl] = await Promise.all([
          sb.from('friendships').select('id,requester_id,addressee_id,status'),
          sb.from('follows').select('following_id').eq('follower_id', uid()),
          sb.from('blocks').select('blocked_id').eq('blocker_id', uid())
        ]);
        (fr.data || []).forEach(f => {
          if (f.status === 'accepted') { friends.add(f.requester_id === uid() ? f.addressee_id : f.requester_id); }
          else if (f.status === 'pending') {
            if (f.requester_id === uid()) outgoing.add(f.addressee_id);
            else incoming.set(f.requester_id, f.id);
          }
        });
        (fo.data || []).forEach(x => following.add(x.following_id));
        (bl.data || []).forEach(x => blocked.add(x.blocked_id));
      }
      drawTop(); drawList();
    };

    const drawTop = () => {
      const top = document.getElementById('frTop');
      if (!top) return;
      if (!uid()) { top.innerHTML = '<div class="card"><p class="muted small">سجل دخول عشان تبعت و تستقبل طلبات صداقة.</p></div>'; return; }
      const reqs = Array.from(incoming.keys());
      const rows = reqs.map(id => {
        const p = people.find(x => x.id === id) || {};
        return '<div class="result">' + avatarHtml(p, 'sm') + '<div><div style="font-weight:700">' + esc(p.display_name || p.username || 'عضو') + '</div><div class="small muted">@' + esc(p.username || '') + '</div></div><div class="spacer"></div>' +
          '<button class="btn btn-primary" data-accept="' + id + '">قبول</button><button class="btn btn-ghost" data-decline="' + id + '">رفض</button></div>';
      }).join('');
      top.innerHTML = '<div class="card"><div class="row" style="margin-bottom:8px"><b>طلبات الصداقة</b><span class="tag">' + reqs.length + '</span></div>' +
        (rows || '<p class="muted small">مفيش طلبات جديدة.</p>') + '</div>';
    };

    const drawList = () => {
      const box = document.getElementById('userList');
      let list = people.filter(p => p.id !== uid());
      if (q) list = list.filter(p => ((p.username || '') + ' ' + (p.display_name || '')).toLowerCase().includes(q.toLowerCase()));
      if (tab === 'friends') list = list.filter(p => friends.has(p.id));
      if (tab === 'follow') list = list.filter(p => following.has(p.id));
      box.innerHTML = list.length ? list.map(p => {
        const isFriend = friends.has(p.id), sent = outgoing.has(p.id);
        return '<div class="result">' + avatarHtml(p, 'sm') +
          '<div style="min-width:0"><div style="font-weight:700">' + esc(p.display_name || p.username) + (p.role !== 'user' ? ' <span class="tag premium">' + esc(p.role) + '</span>' : '') + '</div>' +
          '<div class="small muted">@' + esc(p.username || '') + ' · ' + timeAgo(p.last_seen) + '</div></div><div class="spacer"></div>' +
          (uid() && p.id !== uid()
            ? (isFriend ? '<span class="tag">صديق</span>'
              : (sent ? '<span class="tag">طلب مرسل</span>' : '<button class="btn btn-ghost" data-addfriend="' + p.id + '">إضافة صديق</button>'))
            : '') +
          '<a class="btn btn-ghost" href="#/profile?id=' + p.id + '" data-link>فتح</a></div>';
      }).join('') : '<div class="empty"><div class="ico">👥</div><p>' + (tab === 'friends' ? 'مفيش أصدقاء لسه. ابعت طلب من قائمة الكل.' : tab === 'follow' ? 'مش بتتابع حد لسه.' : 'مفيش نتائج.') + '</p></div>';
    };

    document.querySelectorAll('[data-ftab]').forEach(b => b.onclick = () => {
      tab = b.dataset.ftab;
      document.querySelectorAll('[data-ftab]').forEach(x => x.classList.toggle('active', x === b));
      drawList();
    });
    document.getElementById('userSearch').addEventListener('input', (e) => { q = e.target.value; drawList(); });

    v.addEventListener('click', async (e) => {
      const acc = e.target.closest('[data-accept]'), dec = e.target.closest('[data-decline]'), add = e.target.closest('[data-addfriend]');
      if (acc) {
        const fid = incoming.get(acc.dataset.accept);
        const { error } = await sb.from('friendships').update({ status: 'accepted' }).eq('id', fid);
        if (error) return toast(error.message, 'err');
        await sb.from('notifications').insert({ user_id: acc.dataset.accept, actor_id: uid(), kind: 'friend', body: 'قبل طلب الصداقة بتاعك' });
        toast('بقيتوا أصدقاء ✅', 'ok'); await load();
      }
      if (dec) {
        const fid = incoming.get(dec.dataset.decline);
        const { error } = await sb.from('friendships').update({ status: 'declined' }).eq('id', fid);
        if (error) return toast(error.message, 'err');
        toast('اترفض الطلب', 'ok'); await load();
      }
      if (add) {
        const { error } = await sb.from('friendships').insert({ requester_id: uid(), addressee_id: add.dataset.addfriend });
        if (error) return toast(error.code === '23505' ? 'فيه طلب موجود بالفعل' : error.message, 'err');
        await sb.from('notifications').insert({ user_id: add.dataset.addfriend, actor_id: uid(), kind: 'friend', body: 'بعتلك طلب صداقة' });
        toast('اتبعت الطلب ✅', 'ok'); await load();
      }
    });

    await load();
  };

  /* profile: block / unblock + friend request, injected after the phase-1 render */
  const origProfile = R.routes.profile;
  R.routes.profile = async (ctx) => {
    await origProfile(ctx);
    const id = (ctx.params && ctx.params.get('id')) || (state.user && state.user.id);
    if (!state.user || !id || id === state.user.id) return;
    const v = document.getElementById('view');
    const card = v.querySelector('.card');
    if (!card) return;
    const [fr, bl] = await Promise.all([
      sb.from('friendships').select('id,status,requester_id').or('and(requester_id.eq.' + uid() + ',addressee_id.eq.' + id + '),and(requester_id.eq.' + id + ',addressee_id.eq.' + uid() + ')').limit(1),
      sb.from('blocks').select('blocked_id').match({ blocker_id: uid(), blocked_id: id }).limit(1)
    ]);
    const f = (fr.data || [])[0];
    const isBlocked = !!(bl.data || []).length;
    const row = document.createElement('div');
    row.className = 'row';
    row.style.cssText = 'justify-content:center;gap:8px;margin-top:10px;flex-wrap:wrap';
    row.innerHTML = (f ? (f.status === 'accepted' ? '<span class="tag">صديق</span>' : (f.status === 'pending' ? '<span class="tag">طلب صداقة معلق</span>' : '<button class="btn btn-ghost" data-pfriend="' + id + '">إضافة صديق</button>'))
                      : '<button class="btn btn-ghost" data-pfriend="' + id + '">إضافة صديق</button>') +
      '<button class="btn btn-ghost" data-block="' + id + '" data-on="' + (isBlocked ? '1' : '0') + '">' + (isBlocked ? 'إلغاء الحظر' : 'حظر') + '</button>';
    card.appendChild(row);
    row.addEventListener('click', async (e) => {
      const pf = e.target.closest('[data-pfriend]'), bk = e.target.closest('[data-block]');
      if (pf) {
        const { error } = await sb.from('friendships').insert({ requester_id: uid(), addressee_id: pf.dataset.pfriend });
        if (error) return toast(error.code === '23505' ? 'فيه طلب موجود بالفعل' : error.message, 'err');
        await sb.from('notifications').insert({ user_id: pf.dataset.pfriend, actor_id: uid(), kind: 'friend', body: 'بعتلك طلب صداقة' });
        toast('اتبعت الطلب ✅', 'ok'); pf.outerHTML = '<span class="tag">طلب صداقة معلق</span>';
      }
      if (bk) {
        const on = bk.dataset.on === '1';
        const q = on ? sb.from('blocks').delete().match({ blocker_id: uid(), blocked_id: bk.dataset.block })
                     : sb.from('blocks').insert({ blocker_id: uid(), blocked_id: bk.dataset.block });
        const { error } = await q;
        if (error) return toast(error.message, 'err');
        bk.dataset.on = on ? '0' : '1'; bk.textContent = on ? 'حظر' : 'إلغاء الحظر';
        toast(on ? 'اتلغى الحظر' : 'اتحظر', 'ok');
      }
    });
  };
})();
