/* Design layer: nav icon set, route transitions, profile hero. No data changes. */
(function () {
  /* theme presets: blue (the reference look) is the default, teal stays one switch away */
  var PRESETS = ['teal', 'blue'];
  var qp = (location.search.match(/[?&]palette=(\w+)/) || [])[1];
  var saved = localStorage.getItem('yc_palette');
  var preset = PRESETS.indexOf(qp) >= 0 ? qp : (PRESETS.indexOf(saved) >= 0 ? saved : 'blue');
  document.documentElement.setAttribute('data-palette', preset);
  window.YCPalette = {
    get: function () { return preset; },
    set: function (p) { if (PRESETS.indexOf(p) < 0) return; localStorage.setItem('yc_palette', p); document.documentElement.setAttribute('data-palette', p); }
  };
  'use strict';
  const splash = document.getElementById('splash');
  if (splash) setTimeout(() => splash.classList.add('gone'), 900);
  const R = window.YCRouter;
  const { sb, esc, avatarHtml, timeAgo, state } = R;
  const svg = (d, extra) => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + d + '</svg>';
  const ICONS = {
    profile: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4S18.3 16.4 19.5 20"/>',
    notifications: '<path d="M18 15.5V10a6 6 0 1 0-12 0v5.5L4.5 18h15L18 15.5Z"/><path d="M9.8 21a2.4 2.4 0 0 0 4.4 0"/>',
    users: '<circle cx="9" cy="9" r="3.2"/><path d="M3 19c.9-3 3.1-4.6 6-4.6s5.1 1.6 6 4.6"/><path d="M16.5 6.4a3 3 0 0 1 0 5.6"/><path d="M18 14.6c2 .5 3.4 2 4 4.4"/>',
    home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10.5V20h11v-9.5"/><path d="M10.5 20v-5h3v5"/>',
    feed: '<rect x="4" y="4.5" width="16" height="15" rx="3"/><path d="M8 9h8M8 12.5h8M8 16h5"/>',
    messages: '<path d="M20 12.5c0 3.9-3.6 7-8 7-1 0-2-.2-2.9-.5L4.5 20l1.2-3.3A6.6 6.6 0 0 1 4 12.5c0-3.9 3.6-7 8-7s8 3.1 8 7Z"/>',
    home2: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10.5V20h11v-9.5"/>'
  };
  function paintNav() {
    document.querySelectorAll('.bn-item').forEach((a) => {
      const k = a.dataset.nav; const ico = a.querySelector('.bn-ico');
      if (!k || !ico || !ICONS[k] || ico.dataset.svg === '1') return;
      ico.innerHTML = svg(ICONS[k]); ico.dataset.svg = '1';
      ico.style.cssText = 'display:grid;place-items:center;line-height:0;font-size:0';
      if (k === 'home') { ico.style.width = '44px'; ico.style.height = '44px'; ico.style.borderRadius = '50%'; }
    });
  }
  setTimeout(paintNav, 60);
  window.addEventListener('hashchange', () => setTimeout(paintNav, 60));

  /* room category icons: one drawn set instead of emoji */
  const ROOM_ICONS = {
    'عام': '<path d="M20 12.5c0 3.9-3.6 7-8 7-1 0-2-.2-2.9-.5L4.5 20l1.2-3.3A6.6 6.6 0 0 1 4 12.5c0-3.9 3.6-7 8-7s8 3.1 8 7Z"/>',
    'ترفيه': '<path d="M9 18V6l9-2v12"/><circle cx="6.8" cy="18" r="2.4"/><circle cx="15.8" cy="16" r="2.4"/>',
    'رياضة': '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4.6 9h14.8M4.6 15h14.8"/>',
    'ألعاب': '<rect x="3" y="8" width="18" height="9" rx="4"/><path d="M8 12.5h2M9 11.5v2M15.5 12h.01M17.5 13.5h.01"/>',
    'صوت': '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>',
    'تقنية': '<rect x="3" y="4.5" width="18" height="11" rx="2"/><path d="M8 20h8M12 15.5V20"/>',
    'تعليم': '<path d="M4 5.5h7v14H4zM13 5.5h7v14h-7z"/><path d="M11 5.5v14"/>',
    'أدب': '<path d="M6 3.5h9l3 3v14H6z"/><path d="M9 9h6M9 12.5h6M9 16h4"/>'
  };
  const ROOM_BY_NAME = {
    'الغرفة العامة': 'عام', 'الأغاني': 'ترفيه', 'الرياضة': 'رياضة', 'الألعاب': 'ألعاب',
    'الغرفة الصوتية': 'صوت', 'التقنية': 'تقنية', 'الدراسة': 'تعليم', 'الشعر و الأدب': 'أدب', 'الشعر والأدب': 'أدب'
  };
  function paintRoomIcons() {
    document.querySelectorAll('.chat-head').forEach((head) => {
      const av = head.querySelector('.avatar.sm');
      if (!av || av.dataset.svg === '1') return;
      const text = (head.textContent || '').trim();
      const key = Object.keys(ROOM_BY_NAME).filter((n) => text.indexOf(n) > -1).map((n) => ROOM_BY_NAME[n])[0];
      const d = ROOM_ICONS[key];
      if (!d) return;
      av.innerHTML = svg(d, ' width="18" height="18"');
      av.dataset.svg = '1';
      av.style.cssText = 'display:grid;place-items:center;line-height:0;font-size:0;background:linear-gradient(135deg,rgba(0,168,132,.2),rgba(32,167,220,.12));border-radius:50%;color:#7FE3CE';
    });
    document.querySelectorAll('.empty .ico').forEach((el) => {
      if (el.dataset.svg === '1' || !el.textContent.trim()) return;
      el.innerHTML = svg('<path d="M20 11.8c0 3.5-3.6 6.3-8 6.3-.9 0-1.8-.1-2.6-.4L5 19.5l1.1-2.9A5.9 5.9 0 0 1 4 11.8C4 8.3 7.6 5.5 12 5.5s8 2.8 8 6.3Z"/>', ' width="34" height="34" style="opacity:.55"');
      el.dataset.svg = '1';
      el.style.cssText = 'line-height:0;font-size:0;display:grid;place-items:center';
    });
    document.querySelectorAll('.group-card, .chat-head, .result').forEach((card) => {
      const ico = card.querySelector('.ico, .avatar.sm');
      if (!ico || ico.dataset.svg === '1') return;
      const tag = card.querySelector('.group-meta .tag');
      const label = tag ? tag.textContent.trim() : '';
      const d = ROOM_ICONS[label];
      if (!d) return;
      ico.innerHTML = svg(d, ' width="22" height="22"');
      ico.dataset.svg = '1';
      ico.style.cssText = (ico.className.indexOf('avatar') > -1
        ? 'display:grid;place-items:center;line-height:0;font-size:0;background:linear-gradient(135deg,rgba(0,168,132,.2),rgba(32,167,220,.12));border-radius:50%;color:#7FE3CE'
        : 'display:grid;place-items:center;line-height:0;font-size:0');
    });
  }
  setTimeout(paintRoomIcons, 400);
  setTimeout(paintRoomIcons, 1200);
  setTimeout(paintRoomIcons, 2600);
  window.addEventListener('hashchange', () => { setTimeout(paintRoomIcons, 500); setTimeout(paintRoomIcons, 1600); });

  /* post + list action icons drawn, not emoji */
  const HEART = '<path d="M12 20s-7-4.4-7-9.2A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 7 2.8C19 15.6 12 20 12 20Z"/>';
  const BUBBLE = '<path d="M20 11.8c0 3.5-3.6 6.3-8 6.3-.9 0-1.8-.1-2.6-.4L5 19.5l1.1-2.9A5.9 5.9 0 0 1 4 11.8C4 8.3 7.6 5.5 12 5.5s8 2.8 8 6.3Z"/>';
  function paintActionIcons() {
    document.querySelectorAll('.like').forEach((b) => {
      if (b.dataset.svg === '1') return;
      const t = (b.textContent || '').trim();
      const num = (t.match(/\d+/) || [''])[0];
      const isLike = b.hasAttribute('data-like');
      b.innerHTML = svg(isLike ? HEART : BUBBLE, ' width="17" height="17"') + (num ? '<span>' + num + '</span>' : '');
      b.dataset.svg = '1';
    });
  }
  setTimeout(paintActionIcons, 700);
  setTimeout(paintActionIcons, 1600);
  setTimeout(paintActionIcons, 3000);
  window.addEventListener('hashchange', () => { setTimeout(paintActionIcons, 800); setTimeout(paintActionIcons, 2000); });

  /* route transition */
  const view = () => document.getElementById('view');
  window.addEventListener('hashchange', () => {
    const v = view(); if (!v) return;
    v.classList.remove('route-enter'); void v.offsetWidth; v.classList.add('route-enter');
  });

  /* profile hero: cover, ring, stats */
  const origProfile = R.routes.profile;
  R.routes.profile = async (ctx) => {
    await origProfile(ctx);
    const id = (ctx.params && ctx.params.get('id')) || (state.user && state.user.id);
    const card = document.querySelector('#view .card');
    if (!id || !card) return;
    const av = card.querySelector('.avatar');
    if (av && !card.querySelector('.profile-hero')) {
      const hero = document.createElement('div');
      hero.className = 'profile-cover';
      const body = document.createElement('div');
      body.className = 'profile-body';
      card.classList.add('profile-hero');
      card.insertBefore(hero, card.firstChild);
      const ring = document.createElement('span');
      ring.className = 'avatar-ring';
      if (av) { av.parentNode.insertBefore(ring, av); ring.appendChild(av); }
      const stats = document.createElement('div');
      stats.className = 'profile-stats';
      stats.innerHTML = '<div class="profile-stat"><b id="stPosts">—</b><span>منشور</span></div>' +
        '<div class="profile-stat"><b id="stFriends">—</b><span>صديق</span></div>' +
        '<div class="profile-stat"><b id="stSince">' + new Date(Date.now()).getFullYear() + '</b><span>عضو منذ</span></div>';
      const info = card.querySelector('p');
      if (info) info.insertAdjacentElement('afterend', stats); else card.appendChild(stats);
      (async () => {
        try {
          const [po, fr, pf] = await Promise.all([
            sb.from('posts').select('id', { count: 'exact', head: true }).eq('user_id', id),
            sb.from('friendships').select('id', { count: 'exact', head: true }).eq('status', 'accepted').or('requester_id.eq.' + id + ',addressee_id.eq.' + id),
            sb.from('profiles').select('created_at').eq('id', id).maybeSingle()
          ]);
          const sp = document.getElementById('stPosts'); if (sp) sp.textContent = po.count || 0;
          const sf = document.getElementById('stFriends'); if (sf) sf.textContent = fr.count || 0;
          const sy = document.getElementById('stSince'); if (sy && pf.data) sy.textContent = new Date(pf.data.created_at).getFullYear();
        } catch (e) {}
      })();
    }
  };
})();
