/* Live subscriber goal: reads your real subscriber count from the YouTube Data API
   and keeps the goal bar in sync. The API key lives only in this browser (OBS), never in the repo. */
(function () {
  'use strict';
  const KEY = 'bk-goal', STAT = 'bk-goal-status', POLL = 60000;
  const HANDLE = (((window.BK_CONFIG || {}).handles || []).find(x => x.icon === 'youtube') || {}).text || '@bkrazy.gaming';
  const RENAMED = ['@bkrazyy', 'bkrazyy'];   // old channel handles still saved in OBS: read them as the current one
  const DEF = { auto: false, key: '', handle: HANDLE, step: 500, target: 0, label: '', alerts: true };
  const read = (k, d) => { try { return Object.assign({}, d, JSON.parse(localStorage.getItem(k) || '{}')); } catch (_) { return Object.assign({}, d); } };
  const prefs = () => { const p = read(KEY, DEF); if (RENAMED.includes(String(p.handle).trim().toLowerCase())) p.handle = HANDLE; return p; };
  const save = patch => { const p = Object.assign(prefs(), patch); try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (_) {} return p; };
  const status = () => read(STAT, {});
  const setStatus = s => { try { localStorage.setItem(STAT, JSON.stringify(Object.assign({ t: Date.now() }, s))); } catch (_) {} };

  async function fetchSubs(key, handle) {
    if (!key) throw new Error('Add your YouTube API key first');
    const h = encodeURIComponent(String(handle || '').trim().replace(/^@?/, '@'));
    const r = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=statistics&forHandle=${h}&key=${encodeURIComponent(key)}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || ('YouTube answered ' + r.status));
    const it = j.items && j.items[0];
    if (!it) throw new Error('Channel not found for ' + handle);
    if (it.statistics.hiddenSubscriberCount) throw new Error('Subscriber count is hidden on this channel');
    return +it.statistics.subscriberCount;
  }
  // next milestone above n, in steps (e.g. step 500: 740 -> 1000, 1000 -> 1500)
  const nextTarget = (n, step) => (Math.floor(n / Math.max(1, step)) + 1) * Math.max(1, step);

  function start(apply, onBus, onGain) {
    async function tick() {
      const p = prefs(); if (!p.auto || !p.key) return;
      try {
        const n = await fetchSubs(p.key, p.handle);
        // new-subscriber alert: count went up since the last check (YouTube does not share who subscribed)
        const last = read('bk-goal-last', { n: null }).n;
        try { localStorage.setItem('bk-goal-last', JSON.stringify({ n })); } catch (_) {}
        if (onGain && p.alerts !== false && last != null && n > last && n - last <= 50) {
          // above 1,000 YouTube rounds the count, so one jump can hide several subscribers: show one alert
          const times = n >= 1000 ? 1 : Math.min(5, n - last);
          for (let i = 0; i < times; i++) onGain(n);
        }
        let t = +p.target || 0;
        if (!t || n >= t) { t = nextTarget(n, p.step); save({ target: t }); }
        apply({ current: n, target: t, live: true });
        setStatus({ ok: true, subs: n, target: t });
      } catch (e) { setStatus({ ok: false, err: String(e.message || e) }); }
    }
    tick(); setInterval(tick, POLL);
    if (onBus) onBus(m => { if (m && m.type === 'goalcfg') tick(); });
  }
  /* recent subscribers shown in the band as "Thanks for subscribing, NAME" (name may be empty = unknown) */
  const SUBS = 'bk-recent-subs', KEEP = 5, MAXAGE = 6 * 3600 * 1000;
  const subs = () => { try { return (JSON.parse(localStorage.getItem(SUBS) || '[]') || []).filter(x => Date.now() - x.t < MAXAGE).slice(-KEEP); } catch (_) { return []; } };
  const putSubs = a => { try { localStorage.setItem(SUBS, JSON.stringify(a.slice(-KEEP))); } catch (_) {} };
  function addSub(name) {
    name = String(name || '').trim().slice(0, 24); let a = subs();
    if (name) { const i = a.findIndex(x => !x.name); if (i >= 0) a.splice(i, 1); } // a named thank-you replaces one "unknown" placeholder
    a.push({ name, t: Date.now() }); putSubs(a); return a;
  }
  const clearSubs = () => putSubs([]);
  window.BKGoal = { HANDLE, prefs, save, status, fetchSubs, nextTarget, start, subs, addSub, clearSubs };
})();
