/* Phase 4b: audio rooms shell. Real mic capture and level meter locally;
   transmission waits for the LiveKit key. */
(function () {
  'use strict';
  const R = window.YCRouter;
  const { sb, esc, avatarHtml, toast, state } = R;
  let stream = null, ctxA = null, raf = 0, muted = false, joined = false;

  function stopVoice() {
    joined = false; muted = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    if (ctxA) { try { ctxA.close(); } catch (e) {} ctxA = null; }
  }
  window.addEventListener('hashchange', stopVoice);

  function setIco(state) {
    const on = document.getElementById('voiceIco'), off = document.getElementById('voiceIcoOff');
    if (on) on.style.display = state === 'on' ? '' : 'none';
    if (off) off.style.display = state === 'off' ? '' : 'none';
    if (state === 'idle' && on) on.style.display = '';
  }

  function panelHtml() {
    return '<div class="voice" id="voiceBar">' +
      '<div class="voice-top">' +
        '<div class="voice-mic" id="voiceMic"><svg id="voiceIco" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z"/><path d="M19 11a7 7 0 0 1-14 0"/><path d="M12 18v3"/></svg><svg id="voiceIcoOff" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="display:none"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z"/><path d="M19 11a7 7 0 0 1-14 0"/><path d="M12 18v3"/><path d="M3 3l18 18"/></svg><i class="voice-lvl" id="voiceLvl"></i></div>' +
        '<div class="voice-txt"><b>الصوت في الغرفة</b>' +
          '<span class="small muted" id="voiceState">مش متوصل. الصوت المباشر لسه مش مفعّل.</span></div>' +
      '</div>' +
      '<button class="btn btn-primary btn-block" id="voiceJoin">دخول الصوت</button>' +
      '<div class="voice-note small" id="voiceNote" hidden>المايك شغال عندك وبيتحرك مع صوتك، بس لسه مش بيتبعت للغرفة. محتاجين مفتاح LiveKit عشان التوصيل يشتغل.</div>' +
      '</div>';
  }

  async function join() {
    const st = document.getElementById('voiceState');
    const note = document.getElementById('voiceNote');
    const btn = document.getElementById('voiceJoin');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (st) st.textContent = 'المتصفح ده مش بيدعم المايك.';
      return;
    }
    if (btn) { btn.disabled = true; btn.textContent = 'بيطلب الإذن...'; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      if (btn) { btn.disabled = false; btn.textContent = 'دخول الصوت'; }
      if (st) st.textContent = e && e.name === 'NotAllowedError' ? 'الإذن مرفوض. اسمح بالمايك من إعدادات المتصفح وجرب تاني.' : 'مش قادر أفتح المايك.';
      return;
    }
    joined = true; muted = false;
    if (btn) { btn.disabled = false; btn.textContent = 'خروج من الصوت'; btn.classList.remove('btn-primary'); btn.classList.add('btn-ghost'); btn.dataset.on = '1'; }
    if (st) st.textContent = 'المايك مفتوح عندك. لسه مش بيتبعت لحد.';
    if (note) note.hidden = false;
    const bar = document.getElementById('voiceBar');
    if (bar) bar.classList.add('min');
    setIco('on');
    const lvl = document.getElementById('voiceLvl');
    try {
      ctxA = new (window.AudioContext || window.webkitAudioContext)();
      const src = ctxA.createMediaStreamSource(stream);
      const an = ctxA.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      const tick = () => {
        an.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        const v = muted ? 0 : Math.min(1, (sum / buf.length) / 70);
        if (lvl) { lvl.style.transform = 'scale(' + (0.55 + v * 0.85).toFixed(2) + ')'; lvl.style.opacity = (0.35 + v * 0.65).toFixed(2); }
        raf = requestAnimationFrame(tick);
      };
      tick();
    } catch (e) {}
    const mic = document.getElementById('voiceMic');
    if (mic) mic.classList.add('on');
  }

  function leave() {
    stopVoice();
    const btn = document.getElementById('voiceJoin');
    const st = document.getElementById('voiceState');
    const note = document.getElementById('voiceNote');
    const ico = document.getElementById('voiceIco');
    const mic = document.getElementById('voiceMic');
    if (btn) { btn.textContent = 'دخول الصوت'; btn.classList.add('btn-primary'); btn.classList.remove('btn-ghost'); delete btn.dataset.on; btn.disabled = false; }
    if (st) st.textContent = 'مش متوصل. الصوت المباشر لسه مش مفعّل.';
    if (note) note.hidden = true;
    setIco('idle');
    if (mic) mic.classList.remove('on', 'muted');
    const bar = document.getElementById('voiceBar');
    if (bar) bar.classList.remove('min');
  }

  function wire() {
    const joinBtn = document.getElementById('voiceJoin');
    const mic = document.getElementById('voiceMic');
    if (!joinBtn || joinBtn.dataset.wired === '1') return;
    joinBtn.dataset.wired = '1';
    joinBtn.addEventListener('click', () => { if (joined) leave(); else join(); });
    if (mic) mic.addEventListener('click', () => {
      if (!joined) { join(); return; }
      muted = !muted;
      mic.classList.toggle('muted', muted);
      const st = document.getElementById('voiceState');
      if (st) st.textContent = muted ? 'المايك مكتوم عندك.' : 'المايك مفتوح عندك. لسه مش بيتبعت لحد.';
      setIco(muted ? 'off' : 'on');
      if (stream) stream.getAudioTracks().forEach((t) => { t.enabled = !muted; });
    });
  }

  const orig = R.routes.room;
  if (orig) {
    R.routes.room = async (ctx) => {
      stopVoice();
      await orig(ctx);
      const head = document.querySelector('#view .chat-head');
      if (!head) return;
      head.insertAdjacentHTML('afterend', panelHtml());
      wire();
    };
  }
})();
