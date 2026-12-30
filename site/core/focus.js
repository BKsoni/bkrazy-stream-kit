/* BKRazy · face focus — runs in the control dock. Hold a key: your cam flies out of its corner into a full-screen close-up of
   your face. Let go: it flies back and you are in the game again.
   How: the OBS scene "BK Face Focus" holds, bottom to top: the scene you were on (nested, so game sound, mic, music and alerts
   just carry on) → backdrop (?scene=focus&layer=back, seen when the cam background is keyed out) → the cam → the HUD (?scene=focus).
   The first and last frame look exactly like the scene you were on, so the scene cut itself is invisible.
   press() / release() only say what you want; drive() gets there, so a very quick tap can never leave it stuck on.
   Moods: while you hold, wheel up = hype, wheel down = sad (config.focus.moods). A mood draws a look (core/moods.js) and a track from their
   pools, sends {type:'mood'} to the HUD and backdrop, its music to the music engine, and switches on face tracking (core/face.js) so glasses and tears sit on your eyes. Letting go ends it all.
   Needs: BKOBS (with batch), BKActions, BKReplay, BKMoments, BKFace. Wheel and key release comes from site/obs/bk-hold.lua. */
(function () {
  const SCENE = 'BK Face Focus', HUD = 'BK Face Focus HUD', BACKDROP = 'BK Face Focus Backdrop', KEY = 'bk-focus', BACK = 'bk-focus-back';
  const cfg = Object.assign({ label: 'Face focus', emoji: '🎯', zoom: 1.7, zoomVertical: 1.15, faceX: .5, faceY: .42, flyMs: 260, camera: null, lines: [], moods: {} }, (window.BK_CONFIG || {}).focus);
  const CAMS = /^(dshow_input|av_capture_input|macos-avcapture|v4l2_input)/;
  const O = () => window.BKOBS, sleep = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let sendFast = () => {}, mood = null, send = () => {}, toast = () => {}, notify = () => {}, baseUrl = '';
  let want = false, on = false, running = null, back = null, video = null, items = null, lastLine = '';

  /* ---- what you chose in the panel (kept in this browser): camera, mirror, and the framing per canvas shape ---- */
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
  const write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} };
  const shape = () => video && video.H > video.W ? 'v' : 'h';
  const framing = () => Object.assign({ x: cfg.faceX, y: cfg.faceY, zoom: shape() === 'v' ? cfg.zoomVertical : cfg.zoom }, read()[shape()]);
  async function setFraming(p) {
    const s = read(); s[shape()] = Object.assign(framing(), p); write(s);
    if (on && !running && items) O().call('SetSceneItemTransform', { sceneName: SCENE, sceneItemId: items.cam, sceneItemTransform: place(closeUp()) }).catch(() => {});
  }

  /* ---- geometry. A "shot" = which part of the camera picture (crop, source pixels) sits where on the canvas (rect) ---- */
  let src = null;                                                  // { w, h, mirror } of the camera
  function closeUp(zoom) {
    const f = framing(), W = video.W, H = video.H, w = Math.min(src.w, src.h * W / H) / (zoom || f.zoom), h = w * H / W;
    const cx = clamp((src.mirror ? 1 - f.x : f.x) * src.w, w / 2, src.w - w / 2), cy = clamp(f.y * src.h, h / 2, src.h - h / 2);
    return { x: W / 2, y: H / 2, w: W, h: H, cx, cy, cw: w };
  }
  function mix(a, b, t) { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; }
  function place(s) {
    const ch = Math.min(src.h, s.cw * s.h / s.w), l = clamp(Math.round(s.cx - s.cw / 2), 0, src.w - 2), t = clamp(Math.round(s.cy - ch / 2), 0, src.h - 2);
    const r = clamp(Math.round(src.w - l - s.cw), 0, src.w - l - 1), b = clamp(Math.round(src.h - t - ch), 0, src.h - t - 1);
    return { alignment: 0, rotation: 0, boundsType: 'OBS_BOUNDS_NONE', positionX: s.x, positionY: s.y, cropLeft: l, cropRight: r, cropTop: t, cropBottom: b,
      scaleX: (src.mirror ? -1 : 1) * s.w / (src.w - l - r), scaleY: s.h / (src.h - t - b) };
  }

  /* every visible place the camera sits in a scene, groups included; the biggest one wins */
  async function camIn(sceneName, cam) {
    const list = (await O().call('GetSceneItemList', { sceneName })).sceneItems, found = [];
    const add = (it, g) => {
      const t = it.sceneItemTransform; if (it.sourceName !== cam || !it.sceneItemEnabled) return;
      const gx = g ? g.scaleX : 1, gy = g ? g.scaleY : 1, cw = t.sourceWidth - t.cropLeft - t.cropRight, ch = t.sourceHeight - t.cropTop - t.cropBottom;
      const w = Math.abs(cw * t.scaleX * gx), h = Math.abs(ch * t.scaleY * gy), a = t.alignment;
      // from the anchor point to the middle of the picture; a mirrored picture grows to the other side of its anchor
      const ox = (a & 1 ? .5 : a & 2 ? -.5 : 0) * w * Math.sign(t.scaleX * gx), oy = (a & 4 ? .5 : a & 8 ? -.5 : 0) * h * Math.sign(t.scaleY * gy);
      const simple = cw > 0 && ch > 0 && !t.rotation && t.scaleY * gy > 0 && t.boundsType === 'OBS_BOUNDS_NONE' && (!g || (!g.rotation && g.boundsType === 'OBS_BOUNDS_NONE' && g.alignment === 5));
      found.push({ mirror: t.scaleX * gx < 0, area: w * h, sw: t.sourceWidth, sh: t.sourceHeight,
        shot: simple ? { x: (g ? g.positionX : 0) + t.positionX * gx + ox, y: (g ? g.positionY : 0) + t.positionY * gy + oy, w, h, cx: t.cropLeft + cw / 2, cy: t.cropTop + ch / 2, cw } : null });
    };
    for (const it of list) {
      if (it.isGroup) { if (it.sceneItemEnabled) (await O().call('GetGroupSceneItemList', { sceneName: it.sourceName })).sceneItems.forEach(c => add(c, it.sceneItemTransform)); }
      else add(it);
    }
    return found.sort((a, b) => b.area - a.area)[0] || null;
  }

  async function cameras() { return (await O().call('GetInputList')).inputs.filter(i => CAMS.test(i.inputKind)).map(i => i.inputName); }
  async function camera() {
    const list = await cameras(), s = read().camera;
    return [s, cfg.camera].find(n => n && list.includes(n)) || list[0] || null;
  }
  async function getVideo() { const v = await O().call('GetVideoSettings'); return video = { W: v.baseWidth, H: v.baseHeight, fps: v.fpsNumerator / v.fpsDenominator }; }

  /* ---- OBS setup: safe to run again ---- */
  async function setupObs() {
    const o = O(); await getVideo();
    const cam = await camera(); if (!cam) throw new Error('No camera found in OBS for Face focus');
    const scenes = (await o.call('GetSceneList')).scenes.map(s => s.sceneName);
    if (!scenes.includes(SCENE)) await o.call('CreateScene', { sceneName: SCENE });
    const inputs = new Set((await o.call('GetInputList')).inputs.map(i => i.inputName));
    const get = async () => (await o.call('GetSceneItemList', { sceneName: SCENE })).sceneItems;
    let have = await get();
    for (const it of have) if (it.sourceName !== cam && CAMS.test(it.inputKind || '')) await o.call('RemoveSceneItem', { sceneName: SCENE, sceneItemId: it.sceneItemId });   // another camera was picked
    const page = async (name, q) => {
      const inputSettings = { url: baseUrl + '?scene=focus' + q + (video.W > video.H ? '&o=h' : ''), width: video.W, height: video.H, shutdown: false, restart_when_active: false };
      if (have.some(i => i.sourceName === name)) return;
      if (inputs.has(name)) await o.call('CreateSceneItem', { sceneName: SCENE, sourceName: name });
      else await o.call('CreateInput', { sceneName: SCENE, inputName: name, inputKind: 'browser_source', inputSettings });
    };
    await page(BACKDROP, '&layer=back');
    if (!have.some(i => i.sourceName === cam)) await o.call('CreateSceneItem', { sceneName: SCENE, sourceName: cam });
    await page(HUD, '');
    have = await get();
    const id = n => (have.find(i => i.sourceName === n) || {}).sceneItemId;
    items = { cam: id(cam), camName: cam, hud: id(HUD) };
    // stacking order, whatever happened before: … nested scenes, backdrop, cam, HUD on top
    for (const n of [BACKDROP, cam, HUD]) await o.call('SetSceneItemIndex', { sceneName: SCENE, sceneItemId: id(n), sceneItemIndex: have.length - 1 });
    if (read().seenMirror == null) for (const n of scenes) {          // is your cam mirrored in your scenes? then here too
      const c = n !== SCENE && await camIn(n, cam).catch(() => null);
      if (c) { const s = read(); s.seenMirror = c.mirror; write(s); break; }
    }
    notify();
  }

  /* the scene you came from, nested at the bottom: only that one is on */
  async function nest(name) {
    const o = O(), list = (await o.call('GetSceneItemList', { sceneName: SCENE })).sceneItems;
    if (!items || !list.some(i => i.sceneItemId === items.cam && i.sourceName === items.camName)) { await setupObs(); return nest(name); }
    let mine = list.find(i => i.sourceName === name);
    if (!mine) {
      mine = await o.call('CreateSceneItem', { sceneName: SCENE, sourceName: name });
      await o.call('SetSceneItemIndex', { sceneName: SCENE, sceneItemId: mine.sceneItemId, sceneItemIndex: 0 });
    }
    await Promise.all(list.filter(i => i.sourceType === 'OBS_SOURCE_TYPE_SCENE' && i.sceneItemEnabled !== (i.sourceName === name))
      .map(i => o.call('SetSceneItemEnabled', { sceneName: SCENE, sceneItemId: i.sceneItemId, sceneItemEnabled: i.sourceName === name })));
  }

  const program = async () => { const r = await O().call('GetCurrentProgramScene'); return r.sceneName || r.currentProgramSceneName; };
  /* a hard cut, whatever transition you use. One batch, so your own transition is always put back */
  async function cut(sceneName) {
    const o = O(), cur = (await o.call('GetCurrentSceneTransition')).transitionName;
    const hard = ((await o.call('GetSceneTransitionList')).transitions.find(t => t.transitionKind === 'cut_transition') || {}).transitionName;
    const go = ['SetCurrentProgramScene', { sceneName }];
    await o.batch(hard && cur && hard !== cur ? [['SetCurrentSceneTransition', { transitionName: hard }], go, ['SetCurrentSceneTransition', { transitionName: cur }]] : [go]);
  }
  /* one step per video frame, timed by OBS itself */
  function fly(from, to, ms, ease) {
    const n = Math.max(2, Math.round(ms / 1000 * video.fps)), steps = [];
    for (let i = 1; i <= n; i++) steps.push(['SetSceneItemTransform', { sceneName: SCENE, sceneItemId: items.cam, sceneItemTransform: place(mix(from, to, ease(i / n))) }], ['Sleep', { sleepFrames: 1 }]);
    return O().batch(steps, { perFrame: true });
  }
  const easeOut = t => 1 - Math.pow(1 - t, 3), easeInOut = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  let start = null;                                               // where the cam sat before

  /* ---- moods ---- */
  const moodFor = dir => Object.keys(cfg.moods).find(k => cfg.moods[k].wheel === dir);
  const pickLine = list => { let i = Math.floor(Math.random() * list.length); if (list[i] === lastLine) i = (i + 1) % list.length; return lastLine = list[i] || ''; };
  /* a shuffled pool per list: everything gets its turn before anything repeats, and a new round never opens with the last one */
  const pools = {}, last = {};
  function next(key, list, take) {
    const all = [].concat(list || []); if (!all.length) return null;
    const p = pools[key] = pools[key] || [];
    if (!p.length) {
      p.push(...all); for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
      if (p.length > 1 && p[0] === last[key]) p.push(p.shift());
    }
    return take ? last[key] = p.shift() : p[0];
  }
  const track = t => typeof t === 'string' ? { src: t } : t || {};
  // only the tracks that come up next are kept decoded in memory
  const cue = () => send({ type: 'mood-music', action: 'ready', srcs: Object.keys(cfg.moods).map(k => track(next(k + '.music', cfg.moods[k].music)).src).filter(Boolean) });
  function setMood(id) {
    const m = cfg.moods[id];
    if (!m) return;
    if (!want) return toast(`Hold ${cfg.label} first, then scroll`);
    if (mood === id) return send({ type: 'mood', id, again: true });          // another notch: another burst
    mood = id;
    const l = next(id + '.looks', m.looks, true), lookId = l && (l.id || l), t = track(next(id + '.music', m.music, true));
    let beat = 60 / (t.bpm || 140); while (beat < .6) beat *= 2;
    send({ type: 'mood', id, look: lookId, beat: +beat.toFixed(3), line: pickLine(l && l.lines || m.lines || []) });
    send({ type: 'mood-music', action: 'play', src: t.src, volume: t.volume == null ? cfg.moodVolume : t.volume });
    cue();
    if (items && window.BKFace) BKFace.start(items.camName, look, eyes).catch(e => console.warn('[face]', e));
    notify();
  }
  function endMood() { if (!mood) return; mood = null; window.BKFace && BKFace.stop(); send({ type: 'mood-music', action: 'stop' }); }
  /* where to look: a square around the close-up, in camera pixels ÷ camera width */
  function look() {
    if (!src || !video) return { x: 0, y: 0, s: 1 };
    const c = closeUp(), s = Math.min(src.h, Math.max(c.cw, c.cw * c.h / c.w));
    return { x: clamp(c.cx - s / 2, 0, src.w - s) / src.w, y: clamp(c.cy - s / 2, 0, src.h - s) / src.w, s: s / src.w };
  }
  /* eyes in the camera picture → where they are on the canvas right now */
  let seen = null;
  function eyes(p) {
    if (!mood) return;
    if (!p) { seen = null; return sendFast({ type: 'face', lost: true }); }
    const c = closeUp(), k = c.w / c.cw, l = c.cx - c.cw / 2, t = c.cy - c.cw * c.h / c.w / 2;
    const q = p.map(e => { const x = (e.x * src.w - l) * k; return { x: src.mirror ? c.w - x : x, y: (e.y * src.w - t) * k }; }).sort((a, b) => a.x - b.x);
    const dx = q[1].x - q[0].x, dy = q[1].y - q[0].y, now = { x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2, d: Math.hypot(dx, dy), a: Math.atan2(dy, dx) * 180 / Math.PI };
    // sit still when you do, follow at once when you move
    const move = seen ? Math.hypot(now.x - seen.x, now.y - seen.y) / now.d : 1, f = clamp(move * 5, .25, 1);
    seen = seen ? { x: seen.x + (now.x - seen.x) * f, y: seen.y + (now.y - seen.y) * f, d: seen.d + (now.d - seen.d) * .35, a: seen.a + (now.a - seen.a) * .5 } : now;
    sendFast({ type: 'face', x: Math.round(seen.x), y: Math.round(seen.y), d: Math.round(seen.d), a: Math.round(seen.a * 10) / 10 });
  }

  async function enter() {
    const o = O();
    if (!o.ready) throw new Error('Connect the OBS link first (Replay tab)');
    if (window.BKReplay && BKReplay.busy) throw new Error('A replay is playing');
    await getVideo();
    const cur = await program();
    if (cur !== SCENE) back = cur; else back = back || localStorage.getItem(BACK);
    if (!back) throw new Error('Go to one of your own scenes first');
    await nest(back);
    const spot = await camIn(back, items.camName), s = read();
    const own = (await o.call('GetSceneItemTransform', { sceneName: SCENE, sceneItemId: items.cam })).sceneItemTransform;
    if (!(own.sourceWidth > 0)) throw new Error('Your camera is not giving a picture');
    src = { w: own.sourceWidth, h: own.sourceHeight, mirror: s.mirror != null ? s.mirror : spot ? spot.mirror : !!s.seenMirror };
    if (spot && s.seenMirror !== spot.mirror) { s.seenMirror = spot.mirror; write(s); }
    const smooth = spot && spot.shot && spot.mirror === src.mirror;
    start = smooth ? spot.shot : closeUp(1);                      // no cam in that scene: just push in
    await o.call('SetSceneItemTransform', { sceneName: SCENE, sceneItemId: items.cam, sceneItemTransform: place(start) });
    try { localStorage.setItem(BACK, back); } catch (_) {}
    await cut(SCENE);
    on = true; notify();
    seen = null;
    send({ type: 'focus', on: true, line: pickLine(cfg.lines) });
    cue();
    if (window.BKFace && Object.keys(cfg.moods).length) BKFace.load().catch(e => console.warn('[face]', e));      // only the first time does any work
    if (cfg.listen !== false && window.BKMoments) BKMoments.listen(true).catch(() => {});
    await fly(start, closeUp(), cfg.flyMs, easeOut);
  }
  async function leave() {
    try {
      endMood();
      send({ type: 'focus', on: false });
      if (O().ready && await program() === SCENE) {
        await fly(closeUp(), start || closeUp(1), cfg.flyMs * .7, easeInOut).catch(() => {});
        if (await program() === SCENE) await cut(back);
        localStorage.removeItem(BACK);
      }
    } finally {
      on = false; window.BKActions.rearm('hold.focus');
      if (window.BKMoments) { const m = BKMoments.active(); BKMoments.listen(!!(m && BKMoments.defs[m.id].listen)).catch(() => {}); }
      notify();
    }
  }
  function drive() {
    return running || (running = (async () => { while (want !== on) await (want ? enter() : leave()); })()
      .catch(e => { want = on; toast(e.message || String(e)); }).finally(() => { running = null; }));
  }
  const press = () => { want = true; return drive(); };
  const release = () => { want = false; return drive(); };

  function init(o) {
    ({ send = send, sendFast = sendFast, toast = toast, notify = notify, baseUrl = baseUrl } = o);
    window.BKActions.define('hold.focus', { label: cfg.label, group: 'Hold', hold: true, down: press, up: release, run: () => want ? release() : press() });
    // the wheel (through bk-hold.lua) or any key you bind; they only do something while you hold
    ['up', 'down'].forEach(dir => { const id = moodFor(dir); if (id) window.BKActions.define('focus.' + dir, { label: cfg.label + ': ' + (cfg.moods[id].label || id), group: 'Hold', wheel: dir, run: () => setMood(id) }); });
    O().on('CurrentProgramSceneChanged', d => { if (on && !running && d.sceneName !== SCENE) { want = on = false; endMood(); send({ type: 'focus', on: false }); notify(); } });   // you switched by hand
    O().on('CurrentSceneCollectionChanged', () => { items = null; });
    O().onStatus(async s => {
      if (!s.ready) { items = null; return; }
      try {
        // the panel was reloaded or lost OBS while the key was down: go back
        const was = localStorage.getItem(BACK); if (was && !want && await program() === SCENE) await cut(was); if (!want) localStorage.removeItem(BACK);
        // only when "Set up OBS scenes" was used before, like the hotkey triggers
        if ((await O().call('GetSceneList')).scenes.some(x => x.sceneName === window.BKActions.SCENE)) await setupObs();
      } catch (e) { console.warn('[focus]', e); }
      notify();
    });
  }

  window.BKFocus = {
    init, press, release, setupObs, cameras, camera, framing, setFraming, cfg, SCENE,
    async setCamera(n) { const s = read(); s.camera = n; write(s); items = null; await setupObs(); },
    setMirror(v) { const s = read(); s.mirror = v; write(s); if (src) src.mirror = v; setFraming({}); },
    get mirror() { const s = read(); return s.mirror != null ? s.mirror : !!s.seenMirror; },
    async snapshot() { const n = await camera(); if (!video) await getVideo(); return n && (await O().call('GetSourceScreenshot', { sourceName: n, imageFormat: 'jpg', imageWidth: 480, imageCompressionQuality: 70 })).imageData; },
    wheel: dir => setMood(moodFor(dir)), get mood() { return mood; }, get on() { return on; }, get held() { return want; }, get ready() { return !!items; }, get video() { return video; },
  };
})();
