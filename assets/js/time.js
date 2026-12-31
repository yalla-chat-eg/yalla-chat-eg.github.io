/* Time display: every timestamp renders in the member's own timezone (settings > ضبط الوقت). */
(function () {
  const R = window.YCRouter;
  function tz() {
    const p = (R && R.state && R.state.profile) || {};
    if (p.timezone) return p.timezone;
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo'; } catch (e) { return 'Africa/Cairo'; }
  }
  function stamp(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const en = (R && R.state && R.state.lang) === 'en';
    try {
      return new Intl.DateTimeFormat(en ? 'en-GB' : 'ar-EG-u-nu-latn', {
        timeZone: tz(), hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit'
      }).format(d);
    } catch (e) { return d.toLocaleString(); }
  }
  function dateOnly(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const en = (R && R.state && R.state.lang) === 'en';
    try {
      return new Intl.DateTimeFormat(en ? 'en-GB' : 'ar-EG-u-nu-latn', { timeZone: tz(), day: '2-digit', month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return d.toDateString(); }
  }
  window.YCTime = { tz: tz, stamp: stamp, dateOnly: dateOnly };
})();
