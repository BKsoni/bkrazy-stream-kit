/* ==========================================================================
   BKRazy Stream Kit — core engine
   Shared by every scene. You should not need to edit this file:
   change config.js, or add a theme folder.
   ========================================================================== */
(function () {
  'use strict';

  let W = 1080, H = 1920;   // set from the orientation below
  const ROOT = (function () {
    const src = document.currentScript && document.currentScript.src;
    return src ? src.replace(/core\/kit\.js(\?.*)?$/, '') : '../';
  })();
  /* Cache-busting: the deploy stamps scripts as kit.js?v=<commit>. Every asset we load inherits it. */
  const VQ = (function () {
    const m = document.currentScript && document.currentScript.src.match(/[?&]v=([\w.-]+)/);
    return m ? '?v=' + m[1] : '';
  })();
  const CHANNEL = 'bkrazy-kit';

  /* ---------- config + URL overrides ---------- */
  const params = new URLSearchParams(location.search);
  const base = JSON.parse(JSON.stringify(window.BK_CONFIG || {}));
  const cfg = Object.assign({ theme: 'sunset', animSpeed: 1, widgets: {}, layouts: {} }, base);
  if (params.get('theme')) cfg.theme = params.get('theme');
  if (params.get('layout')) cfg.layout = params.get('layout');
  if (params.get('speed')) cfg.animSpeed = parseFloat(params.get('speed')) || 1;
  if (params.get('countdown')) { cfg.countdownMinutes = parseFloat(params.get('countdown')); cfg.countdownUntil = null; }
  if (params.get('until')) cfg.countdownUntil = params.get('until');
  if (params.get('avatar')) cfg.avatar = params.get('avatar');
  if (params.get('art')) cfg.useArt = params.get('art') !== '0';
  // widgets: ?show=goal,challenge&hide=band
  (params.get('show') || '').split(',').filter(Boolean).forEach(n => cfg.widgets[n] = true);
  (params.get('hide') || '').split(',').filter(Boolean).forEach(n => cfg.widgets[n] = false);
  /* ---------- orientation: vertical 1080x1920 or horizontal 1920x1080 ----------
     Who wins:  ?orientation= in the URL  >  inside OBS, a source sized exactly 1080x1920 / 1920x1080  >  the switch in the control panel (stored in this browser)  >  config.js.
     'auto' follows the shape of the OBS source. The page re-reads this on every load, so a switch = a reload. */
  const normO = v => { v = String(v || '').toLowerCase(); return /^(h|land)/.test(v) ? 'h' : /^(v|port)/.test(v) ? 'v' : /^a/.test(v) ? 'auto' : null; };
  const storedO = () => { try { return localStorage.getItem('bk-orient'); } catch (_) { return null; } };
  const ORIENT = (function () {
    const fromUrl = normO(params.get('orientation') || params.get('o'));
    /* Inside OBS a source that is exactly one canvas size IS that orientation. The panel's switch is stored in OBS's
       shared browser storage, which every profile and scene collection sees, so it must not override a 1080x1920
       source in the vertical profile just because the horizontal profile was switched (and vice versa). */
    const sized = innerWidth === 1080 && innerHeight === 1920 ? 'v' : innerWidth === 1920 && innerHeight === 1080 ? 'h' : null;
    if (!fromUrl && sized && typeof obsstudio !== 'undefined') return sized;
    let o = fromUrl || normO(storedO()) || normO(base.orientation) || 'v';
    if (o === 'auto') o = innerWidth > innerHeight ? 'h' : 'v';
    return o;
  })();
  if (ORIENT === 'h') { W = 1920; H = 1080; }
  document.documentElement.dataset.orient = ORIENT;
  if (ORIENT === 'h') {
    // the horizontal look has its own layouts, theme and character art; the rest of the kit reads cfg as usual
    if (base.layoutsHorizontal) cfg.layouts = base.layoutsHorizontal;
    cfg.layout = params.get('layout') || base.layoutHorizontal || Object.keys(cfg.layouts)[0];
    if (!params.get('theme')) cfg.theme = base.themeHorizontal || 'arcade';
    if (!params.get('avatar') && base.avatarHorizontal) cfg.avatar = base.avatarHorizontal;
  }
  /* ---------- face cam side (horizontal only): 'right' | 'left' ----------
     ?cam=left in a source URL  >  the switch in the control panel  >  config.js. Mirrors the whole HUD. */
  const normC = v => { v = String(v || '').toLowerCase(); return /^l/.test(v) ? 'left' : /^r/.test(v) ? 'right' : null; };
  let CAM = normC(params.get('cam')) || normC((function () { try { return localStorage.getItem('bk-camside'); } catch (_) { return null; } })()) || normC(base.camSide) || 'right';
  document.documentElement.dataset.camside = CAM;
  function setCamSide(v) {
    CAM = normC(v) || 'right';
    try { localStorage.setItem('bk-camside', CAM); } catch (_) {}
    document.documentElement.dataset.camside = CAM;
    send({ type: 'camside', value: CAM });
  }

  function setOrientation(v) {   // 'h' | 'v' | 'auto' | anything else = back to config.js
    const o = normO(v);
    try { o ? localStorage.setItem('bk-orient', o) : localStorage.removeItem('bk-orient'); } catch (_) {}
    send({ type: 'orientation', value: o });
  }

  const flags = {
    guides: params.has('guides'),
    preview: params.has('preview'),      // fake cam/game placeholders in live scene
    still: params.has('still'),          // freeze intro animations (screenshots)
  };

  /* ---------- tiny helpers ---------- */
  const $ = (sel, el = document) => el.querySelector(sel);
  const h = (tag, attrs = {}, html = '') => {
    const el = document.createElement(tag);
    for (const k in attrs) {
      if (k === 'style' && typeof attrs[k] === 'object') Object.assign(el.style, attrs[k]);
      else el.setAttribute(k, attrs[k]);
    }
    if (html) el.innerHTML = html;
    return el;
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(Math.floor(n)).padStart(2, '0');

  /* ---------- stage: fixed 1080x1920, scaled to fit any window ---------- */
  function fitStage() {
    const stage = $('#stage'); if (!stage) return;
    const s = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(${(innerWidth - W * s) / 2}px, ${(innerHeight - H * s) / 2}px) scale(${s})`;
  }
  addEventListener('resize', fitStage);

  /* ---------- control bus (control.html → scenes) ---------- */
  const listeners = [];
  let bc = null;
  try { bc = new BroadcastChannel(CHANNEL); bc.onmessage = e => dispatch(e.data); } catch (e) { /* file:// in some browsers */ }
  addEventListener('storage', e => { if (e.key === CHANNEL && e.newValue) { try { dispatch(JSON.parse(e.newValue).msg); } catch (_) {} } });
  /* Both channels carry the same message (BroadcastChannel + the localStorage fallback), so each one
     arrives twice. Drop the echo: by _id when the sender stamped one, otherwise by identical payload
     inside a short window. */
  const seen = new Map();
  function echo(msg) {
    const key = msg._id ? 'id:' + msg._id : 'eq:' + JSON.stringify(msg);
    const now = Date.now(), was = seen.get(key);
    seen.set(key, now);
    if (seen.size > 80) for (const [k, v] of seen) if (now - v > 10000) seen.delete(k);
    return was != null && now - was < (msg._id ? 10000 : 500);
  }
  function dispatch(msg) { if (msg && msg.type && !echo(msg)) listeners.forEach(fn => fn(msg)); }
  function send(msg) {
    try { bc && bc.postMessage(msg); } catch (_) {}
    try { localStorage.setItem(CHANNEL, JSON.stringify({ msg, t: Date.now() + Math.random() })); } catch (_) {}
    dispatch(msg); // also apply locally (control panel preview)
  }

  /* ---------- theme registry + loader ---------- */
  const themes = {};
  let current = null, bgCleanup = null, sceneCtx = null;
  const pending = {};

  function registerTheme(name, def) { themes[name] = Object.assign({ name }, def); if (pending[name]) { pending[name](); delete pending[name]; } }

  function loadTheme(name) {
    return new Promise((resolve) => {
      document.querySelectorAll('[data-bk-theme-asset]').forEach(n => n.remove());
      const css = h('link', { rel: 'stylesheet', href: `${ROOT}themes/${name}/theme.css${VQ}`, 'data-bk-theme-asset': '' });
      // ready = script registered AND stylesheet in place (never longer than 1.5 s), so a mid-stream switch never shows an unstyled frame
      const styled = new Promise(r => { css.onload = css.onerror = r; setTimeout(r, 1500); });
      const done = t => styled.then(() => resolve(t));
      document.head.appendChild(css);
      if (themes[name]) return done(themes[name]);
      pending[name] = () => done(themes[name]);
      const js = h('script', { src: `${ROOT}themes/${name}/theme.js${VQ}`, 'data-bk-theme-asset': '' });
      js.onerror = () => { console.warn('[BK] theme not found:', name, '→ falling back to core'); delete pending[name]; if (name !== 'core') loadTheme('core').then(resolve); };
      document.head.appendChild(js);
    });
  }

  function applyTheme(theme) {
    current = theme;
    const root = document.documentElement;
    root.dataset.theme = theme.name;
    // clear previous inline vars
    [...root.style].filter(p => p.startsWith('--')).forEach(p => root.style.removeProperty(p));
    Object.entries(theme.vars || {}).forEach(([k, v]) => root.style.setProperty(k, v));
    root.style.setProperty('--speed', 1 / (cfg.animSpeed || 1));

    // background: video if the theme ships one for this scene, else procedural
    const bg = $('#bg');
    if (bg && sceneCtx && sceneCtx.background !== false) {
      if (bgCleanup) { try { bgCleanup(); } catch (_) {} bgCleanup = null; }
      bg.innerHTML = '';
      const art = cfg.useArt !== false && theme.art && (theme.art[sceneCtx.scene] || theme.art.default);
      document.documentElement.classList.toggle('bk-art', !!art);
      document.documentElement.classList.toggle('bk-art-low', !!(art && art.layout === 'low'));
      const vid = theme.video && (theme.video[sceneCtx.scene] || theme.video.default);
      if (art) {
        // hero artwork: looping video (falls back to the still), graded per scene
        const wrap = h('div', { class: 'bk-art-wrap', style: art.grade ? { filter: art.grade } : {} });
        if (art.src) {
          const v = h('video', { autoplay: '', muted: '', loop: '', playsinline: '', src: ROOT + art.src + VQ, poster: art.poster ? ROOT + art.poster + VQ : '', class: 'bk-bgvideo' });
          v.muted = true; wrap.appendChild(v);
        } else if (art.poster) wrap.appendChild(h('img', { src: ROOT + art.poster + VQ, class: 'bk-bgvideo', alt: '' }));
        bg.appendChild(wrap);
        if (art.tint) bg.appendChild(h('div', { class: 'bk-art-tint', style: { background: art.tint } }));
        if (typeof theme.artFx === 'function') bgCleanup = theme.artFx(bg, { scene: sceneCtx.scene }) || null;
      } else if (vid) {
        const v = h('video', { autoplay: '', muted: '', loop: '', playsinline: '', src: ROOT + vid + VQ, class: 'bk-bgvideo' });
        v.muted = true; bg.appendChild(v);
      } else if (typeof theme.background === 'function') {
        bgCleanup = theme.background(bg, { scene: sceneCtx.scene, speed: cfg.animSpeed || 1, kit: BK }) || null;
      }
    }
    sceneCtx && sceneCtx.onTheme && sceneCtx.onTheme(theme);
  }

  async function setTheme(name) {
    let t = await loadTheme(name);
    // themes opt in to horizontal with `horizontal: true`; others fall back so a scene is never half-drawn
    if (ORIENT === 'h' && !t.horizontal) t = await loadTheme('arcade');
    else if (ORIENT === 'v' && t.vertical === false) t = await loadTheme('core');
    applyTheme(t);
  }

  /* ---------- copy: theme text with per-scene fallbacks ---------- */
  const DEFAULT_COPY = {
    starting: { kicker: 'Welcome in', title: 'Stream\nStarting', sub: 'Grab a seat — we go live in' },
    brb:      { kicker: 'Intermission', title: 'Be Right\nBack', sub: '' },
    ending:   { kicker: 'GG — thanks for hanging out', title: 'Stream\nEnded', sub: 'Next stream' },
    live:     { tag: 'Gaming · Live' },
    chatting: { kicker: 'Warm-up', title: 'Chat\nTime', chat: 'LIVE CHAT' },
  };
  const copy = (scene, key) => {
    const t = current && current.copy && current.copy[scene];
    return (t && t[key] != null) ? t[key] : (DEFAULT_COPY[scene] || {})[key];
  };

  /* ---------- logo (original BKRazy mark) ---------- */
  function logoMark(size = 64) {
    // The final channel logo (config.brandAvatar) wins everywhere; the vector mark below is only the fallback.
    if (cfg.brandAvatar) return `<img class="bk-mark bk-mark-img" src="${ROOT + cfg.brandAvatar + VQ}" width="${size}" height="${size}" alt="${esc(cfg.channel || 'BKrazy')}" style="border-radius:50%;display:block;object-fit:cover">`;
    // Slanted shield with a razor-cut "BK" monogram. Uses currentColor + --accent.
    return `<svg class="bk-mark" width="${size}" height="${size}" viewBox="0 0 64 64" aria-label="BKRazy">
      <path d="M14 4h44l-8 56H6z" fill="currentColor"/>
      <g transform="translate(12.5 17) scale(.84) translate(-15.8 -15)"><path d="M19 15h11.5c5 0 7.8 2.4 7.2 6.4-.4 2.6-2.1 4.2-4.4 4.8 2.8.6 4.3 2.7 3.8 5.7-.7 4.4-4.2 6.6-9.6 6.6H15.8z
               M24.2 21l-.8 5.3h4.6c1.8 0 2.9-.9 3.1-2.6.3-1.7-.7-2.7-2.6-2.7z
               M22.6 31.4l-.9 5.6h5c2 0 3.2-1 3.5-2.8.3-1.8-.8-2.8-2.9-2.8z" fill="var(--logo-ink, #0b0b10)" fill-rule="evenodd"/>
      <path d="M42 15h6.4l-2.2 10.8L55 15h7.6L52 27.4 58.4 39h-7.6l-4.5-8.9-1.8 8.9H38z" fill="var(--logo-ink, #0b0b10)"/></g>
      <path d="M8 48 L58 40 L57 44 L7.4 52z" fill="var(--accent)"/>
    </svg>`;
  }
  function wordmark() {
    const n = esc(cfg.channel || 'BKrazy');
    return `<span class="bk-wordmark">${logoMark(cfg.brandAvatar ? 60 : 44)}<span class="bk-wordmark-text">${n.slice(0, 2)}<b>${n.slice(2)}</b></span></span>`;
  }

  /* ---------- icons (youtube, instagram, discord: Simple Icons, CC0) ---------- */
  const ICONS = {
    youtube:   '<svg viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="currentColor"/></svg>',
    instagram: '<svg viewBox="0 0 24 24"><path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077" fill="currentColor"/></svg>',
    x:         '<svg viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    discord:   '<svg viewBox="0 0 24 24"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" fill="currentColor"/></svg>',
    kick:      '<svg viewBox="0 0 24 24"><path d="M13 2L5 13.5h6L10 22l9-12h-6z" fill="currentColor"/></svg>',
    bell:      '<svg viewBox="0 0 24 24"><path d="M6 17V11a6 6 0 1 1 12 0v6l1.5 2h-15z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 21h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    heart:     '<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10C19.5 15.4 12 20 12 20z" fill="currentColor"/></svg>',
    star:      '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z" fill="currentColor"/></svg>',
    bolt:      '<svg viewBox="0 0 24 24"><path d="M13 2L5 13.5h6L10 22l9-12h-6z" fill="currentColor"/></svg>',
    users:     '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .6 3.2 2.4 3.5 5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    target:    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg>',
  };
  const icon = n => `<i class="bk-ico">${ICONS[n] || ICONS.star}</i>`;

  /* ---------- social chip: one small pill that shows one platform at a time ----------
     The first handle in config.js is the main one (YouTube): it gets most of the time.
       socialChip(el)                      full-screen scenes: always open, main handle between each of the others
       socialChip(el, { collapse, extra }) live: rests as just the main logo, slides open, runs through the handles, closes
     extra() returns [{ icon, html }] messages ("Drop a like"); one is shown per round. Timings: config.handleTimes. */
  function socialChip(el, { collapse = false, extra } = {}) {
    const list = (cfg.handles || []).map(s => ({ icon: s.icon, html: esc(s.text) }));
    const T = Object.assign({ rest: 12, main: 8, other: 4 }, cfg.handleTimes);
    el.classList.add('bk-handles');
    el.innerHTML = '<span class="bk-h-ico"></span><span class="bk-h-txt"></span>';
    const icoBox = el.firstChild, txtBox = el.lastChild;
    let timer, steps = [], at = 0, extraAt = 0, shown = {};

    function round() {
      const [main, ...others] = list, more = extra ? extra() : [], out = [];
      if (main) out.push({ ...main, secs: T.main });
      others.forEach((o, i) => { if (i && !collapse) out.push({ ...main, secs: T.main }); out.push({ ...o, secs: T.other }); });
      if (more.length) out.push({ ...more[extraAt++ % more.length], secs: T.other + 1 });
      if (main && collapse) out.push({ ...main, secs: T.rest, closed: true });
      return out;
    }
    // the old piece rolls out while the new one slides in
    function swap(box, cls, html) {
      [...box.children].forEach(o => { o.classList.remove('on'); o.classList.add('off'); setTimeout(() => o.remove(), 700); });
      const n = h('span', { class: cls }, html); box.appendChild(n);
      void n.offsetWidth; n.classList.add('on');
      return n;
    }
    // open exactly as wide as the text; again whenever the text changes size (a font arrives late, the theme changes).
    // The parent must have its own width (not shrink to the chip), it is the limit for long messages.
    let line = null;
    const fit = () => {
      if (!line || shown.closed || !line.offsetWidth) return;
      const room = el.parentElement.clientWidth - (el.offsetWidth - txtBox.offsetWidth);
      txtBox.style.width = Math.min(line.offsetWidth + 1, room) + 'px';
    };
    const sizer = new ResizeObserver(fit);
    function paint(s) {
      const was = shown; shown = s;
      if (s.icon !== was.icon) swap(icoBox, 'bk-h-tile is-' + esc(s.icon), icon(s.icon));
      if (s.closed) { sizer.disconnect(); txtBox.style.width = '0px'; [...txtBox.children].forEach(o => o.classList.replace('on', 'off')); }
      else {
        sizer.disconnect(); line = swap(txtBox, 'bk-h-line', s.html); fit(); sizer.observe(line);
      }
    }
    function step() {
      if (at >= steps.length) { steps = round(); at = 0; }
      const s = steps[at++]; if (!s) return;
      paint(s);
      clearTimeout(timer);
      if ((list.length > 1 || extra) && !flags.still) timer = setTimeout(step, s.secs * 1000 / (cfg.animSpeed || 1));
    }
    document.fonts.ready.then(step);
    // jump straight to the newest message (used when somebody subscribes)
    return { announce() { const m = extra && extra()[0]; if (!m) return; extraAt = 1; steps = [{ ...m, secs: T.other + 1 }]; at = 0; step(); } };
  }

  /* ---------- avatar: user PNG if present, else silhouette placeholder ---------- */
  function avatarPlaceholder() {
    return `<svg class="bk-avatar-svg" viewBox="0 0 600 820" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="bkLens" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="var(--accent-2)"/><stop offset=".55" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent-3, #6b5bff)"/>
        </linearGradient>
        <linearGradient id="bkBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="var(--avatar-body-top, #1a1726)"/><stop offset="1" stop-color="var(--avatar-body-bot, #07060b)"/>
        </linearGradient>
        <filter id="bkRimBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2"/></filter>
        <clipPath id="bkLensClip"><rect x="214" y="320" width="76" height="56" rx="12"/><rect x="310" y="320" width="76" height="56" rx="12"/></clipPath>
        <g id="bkSil">
          <!-- jacket / shoulders -->
          <path d="M18 820 C 30 690, 120 618, 214 592 L 252 572 L 348 572 L 386 592 C 480 618, 570 690, 582 820 Z"/>
          <!-- neck -->
          <path d="M252 452 L348 452 L356 590 Q300 618 244 590 Z"/>
          <!-- head -->
          <path d="M196 330 C 190 236, 238 196, 300 196 C 362 196, 410 236, 404 330 C 402 402, 380 468, 340 500 Q 300 524 260 500 C 220 468, 198 402, 196 330 Z"/>
          <!-- ears -->
          <ellipse cx="196" cy="356" rx="16" ry="30"/><ellipse cx="404" cy="356" rx="16" ry="30"/>
          <!-- swept-back hair with volume -->
          <path d="M196 322 C 182 270, 188 214, 218 184 C 236 164, 256 150, 284 146 C 314 140, 346 140, 372 150
                   C 404 162, 426 190, 430 226 C 434 258, 424 290, 410 318 C 406 284, 396 262, 380 250
                   C 352 236, 320 244, 292 240 C 262 236, 238 234, 222 252 C 208 268, 202 296, 196 322 Z"/>
        </g>
      </defs>
      <g class="bk-av-breathe">
        <!-- rim lights (offset silhouettes, blurred) -->
        <use href="#bkSil" transform="translate(-7 -3)" fill="var(--rim-left, var(--accent-2))" filter="url(#bkRimBlur)" opacity=".95"/>
        <use href="#bkSil" transform="translate(7 -2)" fill="var(--rim-right, var(--accent))" filter="url(#bkRimBlur)" opacity=".95"/>
        <use href="#bkSil" fill="url(#bkBody)"/>
        <!-- denim jacket details -->
        <path d="M252 576 L230 690 L300 640 L370 690 L348 576" fill="none" stroke="var(--avatar-stitch, rgba(255,255,255,.10))" stroke-width="4"/>
        <path d="M120 712 h80 M400 712 h80" stroke="var(--avatar-stitch, rgba(255,255,255,.10))" stroke-width="3" stroke-dasharray="7 6"/>
        <!-- face: very low light so it reads as backlit -->
        <path d="M206 330 C 204 250, 246 224, 300 224 C 354 224, 396 250, 394 330 C 392 398, 372 458, 336 488 Q 300 508 264 488 C 228 458, 208 398, 206 330 Z" fill="var(--avatar-face, #241a22)"/>
        <!-- swept-back hair strands -->
        <g fill="none" stroke="var(--avatar-strand, rgba(255,255,255,.12))" stroke-width="3" stroke-linecap="round">
          <path d="M232 240 C 246 204, 274 176, 330 160"/><path d="M262 238 C 280 206, 318 186, 380 178"/>
          <path d="M300 240 C 322 216, 358 204, 414 210"/><path d="M214 272 C 214 230, 232 200, 262 178"/>
        </g>
        <path d="M222 248 C 238 230, 262 232, 292 236" fill="none" stroke="var(--rim-left, var(--accent-2))" stroke-opacity=".35" stroke-width="3"/>
        <!-- beard + moustache -->
        <path d="M212 372 C 216 430, 240 478, 270 500 Q 300 522 330 500 C 360 478, 384 430, 388 372
                 C 378 408, 360 440, 338 452 C 320 448, 280 448, 262 452 C 240 440, 222 408, 212 372 Z" fill="var(--avatar-hair, #07060a)"/>
        <path d="M256 438 C 270 418, 290 416, 300 422 C 310 416, 330 418, 344 438 C 330 432, 316 432, 300 434 C 284 432, 270 432, 256 438 Z" fill="var(--avatar-hair, #07060a)"/>
        <path d="M282 452 Q 300 458 318 452" fill="none" stroke="var(--rim-right, var(--accent))" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/>
        <!-- brows -->
        <path d="M222 312 Q 250 298 284 308 L 282 316 Q 252 308 224 320 Z M316 308 Q 350 298 378 312 L 376 320 Q 348 308 318 316 Z" fill="var(--avatar-hair, #07060a)"/>
        <!-- glasses: the signature -->
        <g class="bk-av-glasses">
          <rect x="214" y="320" width="76" height="56" rx="12" fill="url(#bkLens)" opacity=".78"/>
          <rect x="310" y="320" width="76" height="56" rx="12" fill="url(#bkLens)" opacity=".78"/>
          <g clip-path="url(#bkLensClip)"><rect class="bk-av-glint" x="150" y="300" width="22" height="110" fill="#fff" opacity=".55" transform="skewX(-24)"/></g>
          <rect x="214" y="320" width="76" height="56" rx="12" fill="none" stroke="#050408" stroke-width="9"/>
          <rect x="310" y="320" width="76" height="56" rx="12" fill="none" stroke="#050408" stroke-width="9"/>
          <path d="M290 338 Q 300 330 310 338" fill="none" stroke="#050408" stroke-width="8"/>
          <path d="M214 336 L 192 330 M386 336 L 408 330" stroke="#050408" stroke-width="8" stroke-linecap="round"/>
        </g>
      </g>
    </svg>`;
  }

  function mountAvatar(el) {
    if (!el) return;
    el.classList.add('bk-avatar');
    if (cfg.avatar === 'none' || cfg.avatar === '0') { el.style.display = 'none'; return; }
    // a horizontal theme can pose the character differently per scene (theme.avatar = { starting, brb, ending })
    const per = ORIENT === 'h' && !params.get('avatar') && current && current.avatar && sceneCtx && current.avatar[sceneCtx.scene];
    const file = per || cfg.avatar || '';
    const src = /^(https?:|data:|\/)/.test(file) ? file : ROOT + file + VQ;
    const img = new Image();
    img.className = 'bk-avatar-img';
    img.alt = cfg.channel || 'avatar';
    img.onload = () => { el.innerHTML = ''; el.appendChild(img); el.dataset.kind = 'image'; };
    img.onerror = () => { el.innerHTML = avatarPlaceholder(); el.dataset.kind = 'placeholder'; };
    el.innerHTML = avatarPlaceholder(); el.dataset.kind = 'placeholder';
    if (file) img.src = src;
  }

  /* ---------- countdown ---------- */
  function countdown(onTick) {
    let end;
    const reset = (mins) => {
      if (mins != null) { end = Date.now() + mins * 60000; return; }
      if (cfg.countdownUntil) {
        const [hh, mm] = cfg.countdownUntil.split(':').map(Number);
        const d = new Date(); d.setHours(hh, mm || 0, 0, 0);
        if (d < Date.now() - 6 * 3600e3) d.setDate(d.getDate() + 1);
        end = d.getTime();
      } else end = Date.now() + (cfg.countdownMinutes || 5) * 60000;
    };
    reset();
    const tick = () => {
      const ms = Math.max(0, end - Date.now());
      const s = Math.ceil(ms / 1000);
      onTick({ ms, text: s >= 3600 ? `${pad(s / 3600)}:${pad(s % 3600 / 60)}:${pad(s % 60)}` : `${pad(s / 60)}:${pad(s % 60)}`, done: ms === 0 });
    };
    tick(); const id = setInterval(tick, 250);
    on(msg => { if (msg.type === 'countdown') { reset(msg.minutes); tick(); } });
    return { stop: () => clearInterval(id), reset };
  }

  function on(fn) { listeners.push(fn); return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; }

  /* ---------- modes ("moments" in config.js): a scene borrows another theme + text for a while ----------
     The control panel (core/moments.js) decides when; it stores the active one in 'bk-moment' and sends
     {type:'moment', id, on, instant}. The scene covers itself, swaps theme and text, and opens again.
     Stored, so a source that reloads mid-mode comes back in it. ?moment=guitar pins one to a URL. */
  let moment = null, momentRun = 0;
  function momentFor(scene) {
    let id = params.get('moment');
    if (!id) { try { const s = JSON.parse(localStorage.getItem('bk-moment')); if (s && Date.now() - s.t < 6 * 3600e3) id = s.id; } catch (_) {} }
    const d = id && (cfg.moments || {})[id];
    return d && d.scene === scene ? Object.assign({ id }, d) : null;
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- title sounds: a short hit when a title lands (modes, replay) ----------
     Played by the scene itself, so it is heard in any OBS scene, with or without BK Music in it.
     Volume: the slider in the panel ('bk-title-vol') > config.titleSoundVolume. If a vertical and a horizontal copy
     of a scene both run, only the first one plays. */
  const hits = {};
  function hitAudio(src) { if (!hits[src]) { hits[src] = new Audio(ROOT + src + VQ); hits[src].preload = 'auto'; } return hits[src]; }
  function titleVolume() {
    let v = NaN; try { v = parseFloat(localStorage.getItem('bk-title-vol')); } catch (_) {}
    if (isNaN(v)) v = cfg.titleSoundVolume == null ? 0.7 : +cfg.titleSoundVolume;
    return Math.max(0, Math.min(1, v));
  }
  function titleSound(src) {
    const vol = titleVolume(); if (!src || !vol) return;
    const go = () => { const a = hitAudio(src); a.volume = vol; a.currentTime = 0; return a.play().catch(e => console.info('[BK] title sound', e.message)); };
    if (!navigator.locks) return void go();
    navigator.locks.request('bk-title-sound', { ifAvailable: true }, lock => lock && (go(), wait(700)));
  }
  async function setMoment(next, instant) {
    if ((next && next.id) === (moment && moment.id)) return;
    const run = ++momentRun, from = moment; moment = next;
    if (next) titleSound(next.sound);
    let cover = $('.bk-cover');
    if (!cover) { cover = h('div', { class: 'bk-cover' }, '<i></i><i></i><i></i><i></i><i></i><b></b>'); $('#stage').appendChild(cover); }
    cover.lastChild.textContent = next ? next.splash || next.label || '' : (from && from.outro) || 'GG';
    cover.classList.toggle('now', !!instant); void cover.offsetWidth; cover.classList.add('on');
    if (!instant) await wait(460);
    if (run !== momentRun) return;
    await setTheme(next ? next.theme : cfg.theme);
    if (run !== momentRun) return;
    if (sceneCtx.onMoment) sceneCtx.onMoment(next);
    cover.classList.remove('now');
    await wait(next ? 1000 : 450);
    if (run === momentRun) cover.classList.remove('on');
  }


  /* ---------- auto-update: reload when a new deploy lands ----------
     The deploy writes version.json (commit id + time). Every scene polls it and reloads itself when it changes,
     so "git push" is the only step between an edit and OBS showing it.
     Off with ?autoupdate=0 or autoUpdate:false in config.js.  Never runs from file://  */
  function autoUpdate() {
    if (location.protocol === 'file:' || params.get('autoupdate') === '0' || cfg.autoUpdate === false) return;
    const every = Math.max(15, +cfg.updateCheckSeconds || 60) * 1000;
    let known = null;
    const check = async () => {
      try {
        const r = await fetch(`${ROOT}version.json?_=${Date.now()}`, { cache: 'no-store' });
        if (!r.ok) return;
        const v = (await r.json()).version;
        if (known === null) known = v;
        else if (v && v !== known) { console.info('[BK] new version', v, '→ reloading'); location.reload(); }
      } catch (e) { /* offline blip: try again next tick */ }
    };
    check(); setInterval(check, every);
  }


  /* ---------- music: now-playing chip + scene hint ----------
     The music engine (scenes/music.html) broadcasts 'music-state'. Every scene shows a small ♪ chip with the
     track so credit is on screen, and tells the engine when it becomes visible in OBS so scene presets can apply. */
  /* short on-screen confirmation for things triggered from a hotkey while gaming ("Replay saved", later soundboard…).
     Any page sends {type:'hud-toast', text, icon}. Only the live and chatting overlays show it. */
  function hudToast(scene) {
    if (!['live', 'chatting'].includes(scene)) return;
    const host = $('#fg') || $('#stage'); if (!host) return;
    const el = h('div', { class: 'bk-hud-toast' }); host.appendChild(el); let t;
    on(m => {
      if (m.type !== 'hud-toast' || !m.text) return;
      el.innerHTML = `<i>${m.icon === 'clip' ? '◉' : '★'}</i><span>${esc(m.text)}</span>`;
      el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
      clearTimeout(t); t = setTimeout(() => el.classList.remove('on'), 2600);
    });
  }

  function nowPlaying() {
    const host = $('#fg') || $('#stage'); if (!host || $('.bk-np')) return;
    const el = h('div', { class: 'bk-np', 'data-hidden': '1' }, '<span class="bk-np-bars"><i></i><i></i><i></i></span><span class="bk-np-text"></span>');
    host.appendChild(el);
    let wOn = cfg.widgets.nowplaying !== false, st = null;
    const paint = () => {
      const show = wOn && st && st.playing && st.title && !st.muted && st.volume > 0.001;
      el.dataset.hidden = show ? '' : '1';
      if (st) el.querySelector('.bk-np-text').innerHTML = `<b>${esc(st.title)}</b>${st.artist ? '<small>' + esc(st.artist) + '</small>' : ''}`;
    };
    on(m => {
      if (m.type === 'music-state') { st = m.state; paint(); }
      if (m.type === 'widget' && m.name === 'nowplaying') { wOn = !!m.on; paint(); }
    });
  }
  function musicHint(scene) {
    // Only inside OBS: tell the engine this scene just became visible (apply its volume / playlist preset).
    if (!window.obsstudio || scene === 'music') return;
    const ping = () => send({ type: 'music', action: 'scene', scene, _id: Date.now() + '-' + Math.random().toString(36).slice(2) });
    window.obsstudio.onVisibilityChange = v => { if (v) ping(); };
  }

  /* ---------- boot ---------- */
  async function boot(ctx) {
    sceneCtx = ctx;
    const root = document.documentElement;
    root.dataset.scene = ctx.scene;
    if (flags.still) root.classList.add('bk-still');
    if (flags.preview) root.classList.add('bk-preview');
    // OBS browser sources must stay see-through: never letterbox inside OBS
    if (typeof obsstudio !== 'undefined') root.classList.add('bk-obs');
    if (innerWidth !== W || innerHeight !== H) root.classList.add('bk-windowed');
    fitStage();
    if (!$('link[rel~="icon"]')) document.head.appendChild(h('link', { rel: 'icon', href: ROOT + 'assets/brand/logo-192.png' + VQ }));
    on(msg => { if (msg.type === 'theme' && msg.name && (!msg.orient || msg.orient === ORIENT)) { cfg.theme = msg.name; if (!moment) setTheme(msg.name); } });
    if (!params.get('moment')) on(msg => { if (msg.type === 'moment') { const d = msg.on && (cfg.moments || {})[msg.id]; setMoment(d && d.scene === ctx.scene ? Object.assign({ id: msg.id }, d) : null, msg.instant); } });
    on(msg => { if (msg.type === 'orientation') location.reload(); });   // control panel switched vertical <-> horizontal
    moment = momentFor(ctx.scene);
    Object.values(cfg.moments || {}).forEach(m => { if (m.scene === ctx.scene && m.sound) hitAudio(m.sound); });   // loaded ahead, so it is on time
    await setTheme(moment ? moment.theme : cfg.theme);
    ctx.ready && ctx.ready();
    if (moment && ctx.onMoment) ctx.onMoment(moment);
    nowPlaying(); hudToast(ctx.scene); musicHint(ctx.scene); send({ type: 'music', action: 'hello' });
    // heartbeat: lets the control panel show which OBS sources it can actually reach
    const hb = () => send({ type: 'hb', scene: ctx.scene, orient: ORIENT, vw: innerWidth, vh: innerHeight, want: W + 'x' + H }, true); hb(); setInterval(hb, 4000);
    autoUpdate();
    requestAnimationFrame(() => root.classList.add('bk-in'));
  }

  window.BK = {
    get W() { return W; }, get H() { return H; }, orient: ORIENT, setOrientation,
    get camSide() { return CAM; }, setCamSide,
    ROOT, VQ, cfg, flags, $, h, esc, pad,
    boot, on, send, titleSound, hitAudio, registerTheme, setTheme, copy,
    logoMark, wordmark, icon, socialChip, mountAvatar, avatarPlaceholder, countdown,
    get theme() { return current; }, get moment() { return moment; },
  };
})();
