/* ==========================================================================
   BKRazy Stream Kit — music engine
   Runs inside ONE hidden Browser Source (?scene=music). It plays the playlists, survives scene switches,
   and is driven entirely by control.html through the same message bus as the overlays.
   Messages in:  { type:'music', action:'play|pause|toggle|next|prev|volume|mute|shuffle|auto|playlist|track|scene|
                                          setPreset|addCustom|removeCustom|hello' , ... }
   Messages out: { type:'music-state', state:{...} }   (also read by the now-playing chips in every scene)
   ========================================================================== */
(function () {
  'use strict';
  const BK = window.BK;
  const PREF_KEY = 'bk-music-prefs', CUSTOM_KEY = 'bk-music-custom', DISC_KEY = 'bk-music-discover';
  const FADE = 1400;                          // ms crossfade
  const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

  let lib = { credit: '', playlists: {}, scenes: {} };     // from playlist.json
  let libSig = '';
  let custom = rd(CUSTOM_KEY, []);
  let discover = rd(DISC_KEY, { name: 'Discover', tracks: [] });   // the last list picked in the control panel's Discover
  let prefs = Object.assign({ playlist: null, volume: 0.5, muted: false, shuffle: false, auto: true, playing: true, scenes: {}, surprise: { enabled: false, cats: [], lastAt: 0 } }, rd(PREF_KEY, {}));
  let scene = null, idx = -1, order = [], cur = null, blocked = false, errRun = 0, history = [];
  const save = () => wr(PREF_KEY, prefs);

  /* ----- playlists = playlist.json + "My links" ----- */
  function lists() {
    const out = {};
    Object.entries(lib.playlists || {}).forEach(([k, p]) => out[k] = { name: p.name || k, tracks: (p.tracks || []).map(t => Object.assign({}, t)) });
    out.custom = { name: 'My links', tracks: custom.map(t => Object.assign({}, t)) };
    if (discover.tracks.length) out.discover = { name: discover.name || 'Discover', tracks: discover.tracks.map(t => Object.assign({}, t)) };
    return out;
  }
  const P = () => lists()[prefs.playlist] || { name: '', tracks: [] };
  const url = s => /^(https?:|data:|\/)/.test(s) ? s : BK.ROOT + s.replace(/^\.?\//, '') + BK.VQ;
  const presetFor = sc => Object.assign({}, (lib.scenes || {})[sc], prefs.scenes[sc]);

  /* ----- audio with fades ----- */
  function ramp(el, to, ms, done) {
    const from = el.volume, t0 = performance.now();
    (function step(t) {
      const k = Math.min(1, (t - t0) / ms);
      try { el.volume = Math.max(0, Math.min(1, from + (to - from) * k)); } catch (_) {}
      if (k < 1) requestAnimationFrame(step); else done && done();
    })(t0);
  }
  let mooded = false;                                       // a face-focus mood plays its own music: ours waits at 0
  const target = () => mooded || prefs.muted ? 0 : prefs.volume;

  function makeOrder(startAt) {
    const n = P().tracks.length; order = [...Array(n).keys()];
    if (prefs.shuffle) { for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
    if (startAt != null) { const p = order.indexOf(startAt); if (p > 0) { order.splice(p, 1); order.unshift(startAt); } }
  }

  function playIndex(i, instant) {
    const tr = P().tracks[i];
    if (!tr) return;
    const old = cur, el = new Audio();
    el.preload = 'auto'; el.src = url(tr.src); el.volume = instant || !old ? 0 : 0;
    el.onended = () => { if (pendingReload) { location.reload(); return; } next(); };
    el.onerror = () => { if (cur !== el) return; if (++errRun >= Math.max(2, P().tracks.length)) { console.warn('[music] no playable tracks'); prefs.playing = false; broadcast(); return; } setTimeout(next, 400); };
    el.onplaying = () => { errRun = 0; blocked = false; broadcast(); };
    cur = el; idx = i;
    const key = tr.title + ' – ' + (tr.artist || '') + (tr.credit ? ' · ' + tr.credit : '');
    if (!history.includes(key)) history.push(key);
    const p = el.play();
    if (p && p.catch) p.catch(() => { blocked = true; broadcast(); });
    ramp(el, target(), old ? FADE : 600);
    if (old) ramp(old, 0, FADE, () => { old.pause(); old.src = ''; });
    broadcast();
  }

  function next(dir = 1) {
    const n = P().tracks.length; if (!n) return;
    if (!order.length) makeOrder();
    const pos = order.indexOf(idx);
    playIndex(order[(pos + dir + order.length) % order.length]);
    prefs.playing = true; save();
  }

  function start() {
    const n = P().tracks.length;
    if (!n) { broadcast(); return; }
    if (!order.length) makeOrder();
    playIndex(order[0]); prefs.playing = true; save();
  }
  function pause() { if (cur) ramp(cur, 0, 400, () => cur && cur.pause()); prefs.playing = false; save(); broadcast(); }
  function resume() { if (!cur) return start(); cur.play().then(broadcast, () => { blocked = true; broadcast(); }); ramp(cur, target(), 500); prefs.playing = true; save(); broadcast(); }
  function setPlaylist(name, quiet) {
    if (!lists()[name]) return;
    const changed = prefs.playlist !== name;
    prefs.playlist = name; save();
    if (changed || !cur) { order = []; idx = -1; if (prefs.playing || !quiet) start(); }
    broadcast();
  }
  function applyVolume() { if (cur) ramp(cur, target(), 500); }

  /* ----- control messages ----- */
  const seenIds = [];
  function onMsg(m) {
    if (!m || m.type !== 'music') return;
    // the bus delivers each message twice (BroadcastChannel + storage event): act once
    if (m._id) { if (seenIds.includes(m._id)) return; seenIds.push(m._id); if (seenIds.length > 50) seenIds.shift(); }
    switch (m.action) {
      case 'hello': break;
      case 'play': resume(); return;
      case 'pause': pause(); return;
      case 'toggle': (cur && !cur.paused) ? pause() : resume(); return;
      case 'next': next(1); return;
      case 'prev': next(-1); return;
      case 'seek': if (cur && isFinite(cur.duration) && m.value >= 0) { try { cur.currentTime = Math.min(+m.value, cur.duration - 0.2); } catch (_) {} } break;
      case 'volume': prefs.volume = Math.max(0, Math.min(1, +m.value)); if (prefs.volume > 0) prefs.muted = false; save(); applyVolume(); break;
      case 'mute': prefs.muted = m.value == null ? !prefs.muted : !!m.value; save(); applyVolume(); break;
      case 'shuffle': prefs.shuffle = m.value == null ? !prefs.shuffle : !!m.value; save(); makeOrder(idx); break;
      case 'auto': prefs.auto = m.value == null ? !prefs.auto : !!m.value; save(); break;
      case 'playlist': prefs.playing = true; setPlaylist(m.name); return;
      case 'track': { if (m.playlist && m.playlist !== prefs.playlist) { prefs.playlist = m.playlist; order = []; } makeOrder(+m.index); playIndex(+m.index); prefs.playing = true; save(); return; }
      case 'surprise': surpriseNow(m.cats); return;
      case 'setSurprise': prefs.surprise = Object.assign({}, prefs.surprise, { enabled: !!m.enabled, cats: m.cats || [] }); save(); break;
      case 'scene': if (!prefs.auto) break; scene = m.scene;
        if (m.scene === 'starting' && prefs.surprise.enabled && Date.now() - (prefs.surprise.lastAt || 0) > 10 * 60 * 1000 && window.BKDiscover && BKDiscover.key()) { const ps0 = presetFor('starting'); if (ps0.volume != null) { prefs.volume = ps0.volume; prefs.muted = false; save(); } prefs.surprise.lastAt = Date.now(); save(); surpriseNow(); break; } { const ps = presetFor(m.scene); if (ps.volume != null) { prefs.volume = ps.volume; prefs.muted = false; } save(); if (ps.playlist && ps.playlist !== prefs.playlist && lists()[ps.playlist] && lists()[ps.playlist].tracks.length) setPlaylist(ps.playlist, true); else applyVolume(); } break;
      case 'setPreset': prefs.scenes[m.scene] = Object.assign({}, prefs.scenes[m.scene], { playlist: m.playlist, volume: m.volume }); save(); break;
      case 'applyPreset': { const ps = presetFor(m.scene); scene = m.scene; if (ps.volume != null) { prefs.volume = ps.volume; prefs.muted = false; save(); } if (ps.playlist) { prefs.playing = true; setPlaylist(ps.playlist); } else applyVolume(); } break;
      case 'playList': {   // from Discover: replace the Discover list and start at the chosen track
        discover = { name: m.name || 'Discover', tracks: (m.tracks || []).filter(t => t && t.src).slice(0, 100) }; wr(DISC_KEY, discover);
        prefs.playlist = 'discover'; prefs.playing = true; save(); makeOrder(+m.start || 0); playIndex(+m.start || 0); break;
      }
      case 'addCustom': if (m.track && m.track.src) { custom.push({ title: m.track.title || 'Custom track', artist: m.track.artist || '', src: m.track.src, credit: m.track.credit || '' }); wr(CUSTOM_KEY, custom); } break;
      case 'removeCustom': { const was = prefs.playlist === 'custom'; custom.splice(+m.index, 1); wr(CUSTOM_KEY, custom); if (was) { order = []; } } break;
    }
    broadcast();
  }

  /* ----- surprise: fetch a fresh trending/category mix from Jamendo and start it ----- */
  async function surpriseNow(pool) {
    if (!window.BKDiscover) return;
    try {
      const pick = BKDiscover.surprisePick(pool && pool.length ? pool : prefs.surprise.cats);
      const tracks = await BKDiscover.fetchTracks(Object.assign({ safe: true }, pick));
      if (!tracks.length) throw new Error('no tracks');
      for (let i = tracks.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [tracks[i], tracks[j]] = [tracks[j], tracks[i]]; }
      discover = { name: BKDiscover.label(pick.cat, pick.sort), tracks }; wr(DISC_KEY, discover);
      prefs.playlist = 'discover'; prefs.playing = true; save(); order = []; makeOrder(0); playIndex(0);
    } catch (e) { console.warn('[music] surprise failed:', e.message); lastErr = e.message; broadcast(); }
  }
  let lastErr = '';

  /* ----- state out ----- */
  function snapshot() {
    const L = lists(), tr = (P().tracks || [])[idx] || null;
    return {
      engine: true, playing: !!(cur && !cur.paused && prefs.playing), blocked,
      playlist: prefs.playlist, playlists: Object.fromEntries(Object.entries(L).map(([k, v]) => [k, { name: v.name, tracks: v.tracks.map(t => ({ title: t.title, artist: t.artist, credit: t.credit })) }])),
      index: idx, title: tr ? tr.title : '', artist: tr ? tr.artist : '', credit: tr ? tr.credit : '', img: tr ? (tr.img || '') : '',
      volume: prefs.volume, muted: prefs.muted, shuffle: prefs.shuffle, auto: prefs.auto, scene,
      scenes: Object.fromEntries(['starting', 'chatting', 'live', 'brb', 'ending'].map(s => [s, presetFor(s)])),
      position: cur ? cur.currentTime : 0, duration: cur && isFinite(cur.duration) ? cur.duration : 0,
      ver: BK.VQ.replace('?v=', ''), history, libCredit: lib.credit || '', surprise: prefs.surprise, hasKey: !!(window.BKDiscover && BKDiscover.key()), err: lastErr,
    };
  }
  let last = '';
  function broadcast() { const s = snapshot(); last = JSON.stringify(s); BK.send({ type: 'music-state', state: s }); paintDebug(s); }

  /* ----- load playlist.json (and re-check it every minute so deploys update music without a restart) ----- */
  async function loadLib(first) {
    try {
      const r = await fetch(`${BK.ROOT}music/playlist.json?_=${Date.now()}`, { cache: 'no-store' });
      const txt = await r.text(); if (txt === libSig) return; libSig = txt; lib = JSON.parse(txt);
    } catch (e) { console.warn('[music] playlist.json', e); if (!first) return; }
    if (!lists()[prefs.playlist]) prefs.playlist = Object.keys(lib.playlists || {}).find(k => lib.playlists[k].tracks.length) || Object.keys(lib.playlists || {})[0] || 'custom';
    // keep the current track playing; just refresh the queue
    const nowSrc = cur && (P().tracks[idx] || {}).src; order = []; if (nowSrc) { const j = P().tracks.findIndex(t => t.src === nowSrc); idx = j; makeOrder(j >= 0 ? j : undefined); }
    broadcast();
  }

  /* ----- pick up new deploys: reload this page at the next track boundary (or right away if paused) ----- */
  let knownVer = null, pendingReload = false;
  async function checkVersion() {
    if (location.protocol === 'file:') return;
    try {
      const v = (await (await fetch(`${BK.ROOT}version.json?_=${Date.now()}`, { cache: 'no-store' })).json()).version;
      if (knownVer === null) knownVer = v; else if (v && v !== knownVer) { pendingReload = true; if (!cur || cur.paused) location.reload(); }
    } catch (_) {}
  }
  setInterval(checkVersion, 60000); checkVersion();

  /* ----- tiny debug readout (?debug) ----- */
  function paintDebug(s) {
    const el = document.getElementById('dbg'); if (!el) return;
    el.textContent = `${s.playing ? '▶' : '❚❚'} ${s.title || '—'} ${s.artist ? '· ' + s.artist : ''} | ${s.playlist} | vol ${Math.round(s.volume * 100)}%${s.blocked ? ' | BLOCKED: click page' : ''}`;
  }

  BK.on(onMsg);
  loadLib(true).then(() => { if (prefs.playing) start(); else broadcast(); });
  setInterval(() => loadLib(false), 60000);
  setInterval(() => { if (!cur) broadcast(); }, 2000); setInterval(() => { if (cur) broadcast(); }, 1000);
  addEventListener('click', () => { if (blocked && cur) resume(); });
  /* soundboard: dip the music while a sound plays, then bring it back */
  let ducked = false;
  function duck(on) {
    if (on === ducked) return; ducked = on;
    if (cur) ramp(cur, on ? target() * (BK.cfg.soundboardDuck == null ? 0.35 : BK.cfg.soundboardDuck) : target(), on ? 150 : 600);
  }
  /* face-focus moods: a short loop over the (silent) playlist, gapless and fading in and out by itself. Only the ones that come up next stay decoded */
  const loops = new Map(); let actx = null, moodPlay = null;
  const loop = src => { if (!loops.has(src)) loops.set(src, fetch(BK.ROOT + src).then(r => { if (!r.ok) throw new Error(src); return r.arrayBuffer(); }).then(b => actx.decodeAudioData(b)).catch(e => { loops.delete(src); throw e; })); return loops.get(src); };
  async function mood(m) {
    if (m.action === 'ready') { actx = actx || new AudioContext(); for (const k of [...loops.keys()]) if (!m.srcs.includes(k)) loops.delete(k); m.srcs.forEach(s => loop(s).catch(e => console.warn('[music] mood', e))); return; }
    const old = moodPlay, me = moodPlay = m.action === 'play' && m.src ? {} : null;
    if (old && old.gain) { const t = actx.currentTime; old.gain.gain.cancelScheduledValues(t); old.gain.gain.setTargetAtTime(0, t, .07); old.node.stop(t + .5); }
    if (me) {
      try {
        actx = actx || new AudioContext(); actx.resume();
        const buffer = await loop(m.src); if (moodPlay !== me) return;
        me.node = new AudioBufferSourceNode(actx, { buffer, loop: true }); me.gain = new GainNode(actx, { gain: m.volume == null ? .6 : +m.volume });
        me.node.connect(me.gain).connect(actx.destination); me.node.start();
      } catch (e) { console.warn('[music] mood', e); if (moodPlay === me) moodPlay = null; }
    }
    if (mooded !== !!moodPlay) { mooded = !!moodPlay; if (cur) ramp(cur, target(), mooded ? 150 : 900); }
  }
  BK.on(m => { if (m.type === 'mood-music') mood(m); });
  window.BKMusic = { onMsg, snapshot, duck };
})();
