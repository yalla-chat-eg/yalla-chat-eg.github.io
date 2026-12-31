/* Phase 3: coins wallet, manual InstaPay/Vodafone Cash top-ups, gifts, memberships, admin confirm screen.
   Every coin movement goes through a SECURITY DEFINER function in Postgres; the client never writes a balance. */
(function () {
  'use strict';
  const R = window.YCRouter;
  const { sb, esc, avatarHtml, toast, modal, closeModal, timeAgo, state } = R;
  const uid = () => (state.user ? state.user.id : null);
  const skel = '<div class="card"><span class="spinner"></span> <span class="small muted">جاري التحميل...</span></div>';
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');

  const setting = async (key, fallback) => {
    const { data } = await sb.from('settings').select('value').eq('key', key).maybeSingle();
    return data ? data.value : fallback;
  };

  /* ---------------- wallet ---------------- */
  R.routes.wallet = async () => {
    const v = document.getElementById('view');
    if (!state.user) { v.innerHTML = '<div class="card"><p class="muted">سجل دخول عشان تشوف محفظتك.</p></div>'; return; }
    v.innerHTML = '<div class="section-head"><div><h1 class="section-title">المحفظة</h1><p class="section-sub">كوينز و شحن و سجل</p></div></div><div id="walletBox">' + skel + '</div>';
    const [bal, tx, reqs, rate, number] = await Promise.all([
      sb.rpc('wallet_of', { p_user: uid() }),
      sb.from('coin_transactions').select('delta,kind,note,balance_after,created_at').order('created_at', { ascending: false }).limit(30),
      sb.from('topup_requests').select('id,coins,amount_egp,method,status,created_at').order('created_at', { ascending: false }).limit(10),
      setting('coins_per_egp', 10),
      setting('pay_instapay', '01065832273')
    ]);
    const balance = bal.data || 0;
    document.getElementById('walletBox').innerHTML =
      '<div class="card" style="background:linear-gradient(135deg,#2A2140,#1E2430);border-color:#4B3A78">' +
        '<div class="small muted">رصيدك</div>' +
        '<div style="font-size:34px;font-weight:900;color:var(--gold)">' + fmt(balance) + ' <span style="font-size:15px">كوينز</span></div>' +
        '<div class="small muted">سعر الصرف: ' + esc(String(rate)) + ' كوينز لكل جنيه</div>' +
      '</div>' +
      '<div class="card" style="margin-top:12px"><b>شحن الرصيد</b>' +
        '<p class="small muted" style="margin:6px 0">حوّل على إنستاباي أو فودافون كاش على الرقم ' + esc(String(number)) + ' و بعدين اكتب المبلغ و رقم العملية هنا، و الأدمن يأكد الشحن بإيده.</p>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap">' +
          '<label class="field" style="flex:1;min-width:120px"><span>عدد الكوينز</span><input class="input" id="tuCoins" type="number" min="100" step="50" value="500"></label>' +
          '<label class="field" style="flex:1;min-width:120px"><span>طريقة الدفع</span><select class="select" id="tuMethod"><option value="instapay">إنستاباي</option><option value="vodafone">فودافون كاش</option></select></label>' +
        '</div>' +
        '<label class="field"><span>رقم العملية / ملاحظة</span><input class="input" id="tuRef" placeholder="مثال: 8842190"></label>' +
        '<div class="row"><span class="small muted" id="tuPreview">—</span><div class="spacer"></div><button class="btn btn-primary" id="tuSend">إرسال طلب الشحن</button></div>' +
      '</div>' +
      '<div class="card" style="margin-top:12px"><b>طلباتي</b><div class="result-list" style="margin-top:8px">' +
        ((reqs.data || []).length ? (reqs.data || []).map(r => '<div class="result"><div><div style="font-weight:700">' + fmt(r.coins) + ' كوينز · ' + fmt(r.amount_egp) + ' ج.م</div>' +
          '<div class="small muted">' + (r.method === 'instapay' ? 'إنستاباي' : 'فودافون كاش') + ' · ' + timeAgo(r.created_at) + '</div></div><div class="spacer"></div>' +
          '<span class="tag ' + (r.status === 'approved' ? 'premium' : '') + '">' + (r.status === 'approved' ? 'تم الشحن' : r.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة') + '</span></div>').join('')
          : '<p class="muted small">مفيش طلبات لسه.</p>') +
      '</div></div>' +
      '<div class="card" style="margin-top:12px"><b>سجل الكوينز</b><div class="result-list" style="margin-top:8px">' +
        ((tx.data || []).length ? (tx.data || []).map(t => '<div class="result"><div><div style="font-weight:700;color:' + (t.delta > 0 ? 'var(--green)' : '#FF9B9B') + '">' + (t.delta > 0 ? '+' : '') + fmt(t.delta) + '</div>' +
          '<div class="small muted">' + esc(t.note || t.kind) + ' · ' + timeAgo(t.created_at) + '</div></div><div class="spacer"></div><span class="small muted">' + fmt(t.balance_after) + '</span></div>').join('')
          : '<p class="muted small">مفيش حركات لسه.</p>') +
      '</div></div>' +
      '<div class="row" style="margin-top:12px;gap:8px"><a class="btn btn-ghost" href="#/store" data-link>المتجر</a><a class="btn btn-ghost" href="#/feed" data-link>المنشورات</a></div>';

    const upd = () => {
      const c = parseInt(document.getElementById('tuCoins').value || '0', 10);
      const el = document.getElementById('tuPreview');
      if (el) el.textContent = c > 0 ? 'المطلوب تحويله: ' + Math.ceil(c / Math.max(Number(rate) || 1, 1)) + ' ج.م' : '—';
    };
    document.getElementById('tuCoins').addEventListener('input', upd); upd();
    document.getElementById('tuSend').onclick = async (e) => {
      const btn = e.currentTarget; btn.disabled = true;
      const coins = parseInt(document.getElementById('tuCoins').value || '0', 10);
      const method = document.getElementById('tuMethod').value;
      const ref = document.getElementById('tuRef').value.trim();
      const { error } = await sb.rpc('request_topup', { p_coins: coins, p_method: method, p_reference: ref });
      btn.disabled = false;
      if (error) return toast(error.message, 'err');
      toast('اتبعت الطلب، مستني تأكيد الأدمن ✅', 'ok');
      R.render();
    };
  };

  /* ---------------- store: gifts + memberships ---------------- */
  R.routes.store = async () => {
    const v = document.getElementById('view');
    v.innerHTML = '<div class="section-head"><div><h1 class="section-title">المتجر</h1><p class="section-sub">هدايا و عضويات</p></div>' +
      '<a class="btn btn-ghost" href="#/wallet" data-link>المحفظة</a></div><div id="storeBox">' + skel + '</div>';
    const [gifts, mems, bal] = await Promise.all([
      sb.from('gifts').select('*').eq('active', true).order('price_coins'),
      sb.from('memberships').select('*').eq('active', true).order('sort'),
      state.user ? sb.rpc('wallet_of', { p_user: uid() }) : Promise.resolve({ data: 0 })
    ]);
    document.getElementById('storeBox').innerHTML =
      '<div class="card"><div class="row"><b>رصيدك</b><div class="spacer"></div><span style="color:var(--gold);font-weight:900">' + fmt(bal.data || 0) + ' كوينز</span></div></div>' +
      '<div class="section"><h2 class="section-title">الهدايا</h2><div class="gifts-grid">' +
        (gifts.data || []).map(g => '<div class="gift-card"><div style="font-size:30px">' + esc(g.emoji) + '</div><div style="font-weight:700;font-size:13px">' + esc(g.name) + '</div>' +
          '<div class="small" style="color:#9B8CFF;font-weight:800">' + fmt(g.price_coins) + ' كوينز</div>' +
          '<button class="btn btn-ghost" style="height:30px;font-size:11.5px;margin-top:6px" data-gift="' + g.id + '">إرسال</button></div>').join('') +
      '</div></div>' +
      '<div class="section"><h2 class="section-title">العضويات</h2><div class="gifts-grid">' +
        (mems.data || []).map(m => '<div class="gift-card" style="align-items:stretch;text-align:start"><div style="font-weight:800;font-size:13px">' + esc(m.name) + '</div>' +
          '<div class="small" style="color:#9B8CFF;font-weight:800">' + fmt(m.price_coins) + ' كوينز · ' + m.days + ' يوم</div>' +
          '<ul style="margin:6px 0 0;padding-inline-start:14px;font-size:11px;color:var(--muted)">' + (m.features || []).map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
          '<button class="btn btn-primary" style="height:30px;font-size:11.5px;margin-top:8px" data-mem="' + m.id + '">اشتراك</button></div>').join('') +
      '</div></div>';

    document.getElementById('storeBox').addEventListener('click', async (e) => {
      const g = e.target.closest('[data-gift]'), m = e.target.closest('[data-mem]');
      if (!state.user) return toast('سجل دخول الأول', 'err');
      if (g) {
        modal('<h3>ابعت الهدية لمين؟</h3><input class="input" id="gq" placeholder="ابحث باليوزر أو الاسم..."><div id="gres" class="result-list" style="margin-top:8px"></div><button class="btn btn-ghost btn-block" style="margin-top:10px" id="gCancel">إلغاء</button>');
        document.getElementById('gCancel').onclick = closeModal;
        const q = document.getElementById('gq'), res = document.getElementById('gres');
        q.addEventListener('input', async () => {
          const term = q.value.trim(); if (term.length < 2) { res.innerHTML = ''; return; }
          const { data } = await sb.from('profiles').select('id,username,display_name').or('username.ilike.%' + term + '%,display_name.ilike.%' + term + '%').neq('id', uid()).limit(6);
          res.innerHTML = (data || []).map(p => '<button class="result" data-pick="' + p.id + '" style="width:100%;text-align:start">' + avatarHtml(p, 'sm') + '<div>' + esc(p.display_name || p.username) + '<div class="small muted">@' + esc(p.username || '') + '</div></div></button>').join('') || '<p class="muted small">مفيش نتائج</p>';
        });
        res.addEventListener('click', async (ev) => {
          const pick = ev.target.closest('[data-pick]'); if (!pick) return;
          const { error } = await sb.rpc('send_gift', { p_to: pick.dataset.pick, p_gift: g.dataset.gift });
          closeModal();
          if (error) return toast(error.message, 'err');
          toast('اتبعتت الهدية 🎁', 'ok'); R.render();
        });
      }
      if (m) {
        modal('<h3>تأكيد الاشتراك</h3><p class="small muted">هيتخصم السعر من رصيدك فورًا.</p><div class="row"><button class="btn btn-primary" id="mYes">تأكيد</button><button class="btn btn-ghost" id="mNo">إلغاء</button></div>');
        document.getElementById('mNo').onclick = closeModal;
        document.getElementById('mYes').onclick = async () => {
          const { data, error } = await sb.rpc('buy_membership', { p_membership: m.dataset.mem });
          closeModal();
          if (error) return toast(error.message, 'err');
          toast('اتفعلت العضوية ✅ لحد ' + new Date(data).toLocaleDateString('ar-EG'), 'ok'); R.render();
        };
      }
    });
  };

  /* ---------------- admin: top-ups, prices, rate ---------------- */
  const origAdmin = R.routes.admin;
  R.routes.admin = async (ctx) => {
    await origAdmin(ctx);
    if (!state.profile || (state.profile.role !== 'admin' && state.profile.role !== 'moderator')) return;
    const v = document.getElementById('view');
    const box = document.createElement('div');
    box.className = 'section';
    box.innerHTML = '<div class="card"><div class="row"><b>طلبات شحن الكوينز</b><span class="tag" id="tuCount">…</span></div><div id="tuList" class="result-list" style="margin-top:8px"><span class="spinner"></span></div></div>' +
      '<div class="card" style="margin-top:12px"><b>تعديل رصيد عضو</b>' +
        '<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">' +
          '<input class="input" id="grUser" placeholder="يوزر أو اسم العضو" style="flex:2;min-width:140px">' +
          '<input class="input" id="grAmount" type="number" placeholder="مثال 500 أو -200" style="flex:1;min-width:100px">' +
          '<input class="input" id="grNote" placeholder="السبب" style="flex:2;min-width:140px">' +
          '<button class="btn btn-primary" id="grApply">تطبيق</button>' +
        '</div><div class="small muted" id="grHint" style="margin-top:6px">اكتب سالب للخصم. كل حركة تتسجل في سجل الكوينز.</div></div>' +
      '<div class="card" style="margin-top:12px"><b>أسعار المتجر</b>' +
      '<style>.result .pr-name{flex:1;min-width:0;line-height:1.55;overflow-wrap:anywhere}' +
      '.result .pr-in{max-width:96px;flex:0 0 auto}.result .pr-name+.pr-in{margin-inline-start:8px}</style>' +
      '<div id="priceList" class="result-list" style="margin-top:8px"><span class="spinner"></span></div>' +
      '<div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap"><label class="field" style="flex:1;min-width:120px"><span>كوينز لكل جنيه</span><input class="input" id="rateInput" type="number" min="1"></label>' +
      '<button class="btn btn-primary" id="rateSave" style="margin-top:18px">حفظ</button></div></div>';
    v.appendChild(box);

    const load = async () => {
      const [reqs, gifts, mems, items, rate] = await Promise.all([
        sb.from('topup_requests').select('id,coins,amount_egp,method,reference,status,created_at,user_id,profiles!topup_requests_user_id_fkey(username,display_name)').eq('status', 'pending').order('created_at'),
        sb.from('gifts').select('id,name,price_coins').order('price_coins'),
        sb.from('memberships').select('id,name,price_coins').order('sort'),
        sb.from('store_items').select('id,name,kind,price_coins').eq('active', true).order('sort'),
        setting('coins_per_egp', 10)
      ]);
      document.getElementById('tuCount').textContent = (reqs.data || []).length;
      document.getElementById('tuList').innerHTML = (reqs.data || []).length ? (reqs.data || []).map(r => {
        const p = r.profiles || {};
        return '<div class="result"><div><div style="font-weight:700">' + fmt(r.coins) + ' كوينز · ' + fmt(r.amount_egp) + ' ج.م</div>' +
          '<div class="small muted">' + esc(p.display_name || p.username || 'عضو') + ' · ' + (r.method === 'instapay' ? 'إنستاباي' : 'فودافون كاش') + ' · ' + esc(r.reference || 'بدون رقم') + ' · ' + timeAgo(r.created_at) + '</div></div>' +
          '<div class="spacer"></div><button class="btn btn-green" data-ok="' + r.id + '">تأكيد</button><button class="btn btn-ghost" data-no="' + r.id + '">رفض</button></div>';
      }).join('') : '<p class="muted small">مفيش طلبات مفتوحة.</p>';
      const priceRow = (t, x) => '<div class="result"><div class="pr-name">' + esc(x.name) + '</div>' +
        '<input class="input pr-in" type="number" min="1" value="' + x.price_coins + '" data-price="' + t + '" data-id="' + x.id + '">' +
        '<button class="btn btn-ghost" data-saveprice="' + t + '" data-id="' + x.id + '">حفظ</button></div>';
      const KIND_AR = { avatar: 'الأفاتار', perk: 'المزايا', title: 'الأوسمة', frame: 'الإطارات' };
      const group = (label, rows) => (rows && rows.length)
        ? '<div class="small muted" style="margin:12px 2px 4px;font-weight:800">' + label + '</div>' + rows.join('') : '';
      const byKind = {};
      (items.data || []).forEach(x => { (byKind[x.kind] = byKind[x.kind] || []).push(x); });
      document.getElementById('priceList').innerHTML =
        group('العضويات', (mems.data || []).map(x => priceRow('memberships', x))) +
        group('الهدايا', (gifts.data || []).map(x => priceRow('gifts', x))) +
        Object.keys(byKind).map(k => group(KIND_AR[k] || k, byKind[k].map(x => priceRow('store_items', x)))).join('');
      document.getElementById('rateInput').value = rate;
    };
    await load();

    box.addEventListener('click', async (e) => {
      const ok = e.target.closest('[data-ok]'), no = e.target.closest('[data-no]'), sp = e.target.closest('[data-saveprice]');
      if (ok) {
        const { error } = await sb.rpc('approve_topup', { p_request: ok.dataset.ok });
        if (error) return toast(error.message, 'err');
        toast('اتأكد الشحن ✅', 'ok'); await load();
      }
      if (no) {
        const { error } = await sb.rpc('reject_topup', { p_request: no.dataset.no, p_note: 'تم رفض الطلب' });
        if (error) return toast(error.message, 'err');
        toast('اترفض', 'ok'); await load();
      }
      if (sp) {
        const t = sp.dataset.saveprice, id = sp.dataset.id;
        const inp = box.querySelector('[data-price="' + t + '"][data-id="' + id + '"]');
        const price = parseInt(inp.value, 10);
        const { error } = await sb.rpc('admin_set_price', { p_table: t, p_id: id, p_price: price });
        if (error) return toast(error.message, 'err');
        toast('السعر اتحدث ✅', 'ok');
      }
    });
    document.getElementById('grApply').onclick = async (e) => {
      const btn = e.currentTarget; btn.disabled = true;
      const term = document.getElementById('grUser').value.trim();
      const amount = parseInt(document.getElementById('grAmount').value, 10);
      const note = document.getElementById('grNote').value.trim();
      if (!term || !amount) { btn.disabled = false; return toast('اكتب العضو و المبلغ', 'err'); }
      const { data: found } = await sb.from('profiles').select('id,display_name,username').or('username.ilike.%' + term + '%,display_name.ilike.%' + term + '%').limit(1);
      if (!found || !found.length) { btn.disabled = false; return toast('مفيش عضو بالاسم ده', 'err'); }
      const { data, error } = await sb.rpc('admin_grant_coins', { p_user: found[0].id, p_delta: amount, p_note: note });
      btn.disabled = false;
      if (error) return toast(error.message, 'err');
      toast('رصيد ' + (found[0].display_name || found[0].username) + ' بقى ' + fmt(data), 'ok');
      await load();
    };
    document.getElementById('rateSave').onclick = async () => {
      const rate = parseInt(document.getElementById('rateInput').value, 10);
      if (!rate || rate < 1) return toast('سعر صرف غير صالح', 'err');
      const { error } = await sb.rpc('set_setting', { p_key: 'coins_per_egp', p_value: rate });
      if (error) return toast(error.message, 'err');
      toast('سعر الصرف اتحدث ✅', 'ok');
    };
  };
})();
