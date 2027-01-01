/* BKRazy · roleplay characters — runs in the control dock. One key = props on the face and another voice; BK's key brings the streamer back.
   Who exists comes from site/characters.json (spec: CHARACTERS.md). A character can be used once it has art: assets/characters/<id>/art.json.

   STEP 1 of CHARACTERS.md: only the offline recording setup (OBS opened with "Start Offline Recording.cmd"). It talks to that OBS through BKOffline and
   nothing else here does, so mic modes, echo and the replay buffer stay out of it. Not built yet: streaming, name tag, track 4, character log.

   In OBS (setup() adds only what is missing, a second run changes nothing):
     "BK Character"        browser source ?scene=character, directly above the cam and exactly as big as its box
     "BK Voice · <name>"   an OBS audio plugin filter on the mic, after the noise cleanup. Made once, empty. After that the kit only switches it on and
                           off and never writes its settings: the streamer picks the plugin and sets the voice
     "BK Hotkeys"          one trigger per character, like all kit hotkeys
     "BK Cam Delay"        only when the delay is used: a scene with the cam in it, shown a little late in place of the cam. OBS applies a source's own
                           filters before we get its picture, so a delay on the cam itself would make the tracking just as late.
   press() only says who you want, drive() gets there: quick presses end on the last one. */
(function () {
  const cfg = Object.assign({ collection: 'BKRazy Offline', scene: 'Facecam + Game', cam: 'Webcam', mic: 'Mic', delays: [0, 200] }, (window.BK_CONFIG || {}).offline);
  const PROPS = 'BK Character', DELAY = 'BK Cam Delay', FILTER = 'BK Delay', VOICE = 'BK Voice · ', KEY = 'bk-character', LOOK = 60, VST = 'vst_filter';
  const O = () => window.BKOffline;
  let cast = [], ready = [], send = () => {}, sendFast = () => {}, toast = () => {}, notify = () => {}, baseUrl = '', keys = null, bridged = false;
  let want = 'bk', now = null, running = null, here = false, set = false, lag = 0, voices = {}, looks = {}, box = null, face = null, looked = 0, note = '';

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
  const write = p => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(read(), p))); } catch (_) {} };
  const trim = () => +read().trim || 0;
  const items = async sceneName => (await O().call('GetSceneItemList', { sceneName })).sceneItems;
  const scenes = async () => (await O().call('GetSceneList')).scenes.map(s => s.sceneName);
  const person = id => cast.find(c => c.id === id);
  const voiced = () => ready.map(person).filter(c => c.voice);

  /* ---- where a point of the camera picture is on the canvas: position, crop, mirror and "fit in a box", like OBS does it ---- */
  function geometry(t) {
    const L = 1, R = 2, T = 4, B = 8, cw = t.sourceWidth - t.cropLeft - t.cropRight, ch = t.sourceHeight - t.cropTop - t.cropBottom;
    let sx = t.scaleX, sy = t.scaleY; const has = t.boundsType && t.boundsType !== 'OBS_BOUNDS_NONE', W = t.boundsWidth, H = t.boundsHeight;
    if (!(cw > 0 && ch > 0)) return null;
    const part = (a, lo, hi, v) => a & lo ? 0 : a & hi ? v : v / 2;
    let ox = 0, oy = 0;
    if (has) {
      const fx = W / (cw * Math.abs(sx)), fy = H / (ch * Math.abs(sy)), kind = t.boundsType;
      const k = kind.endsWith('SCALE_INNER') ? Math.min(fx, fy) : kind.endsWith('SCALE_OUTER') ? Math.max(fx, fy) : kind.endsWith('TO_WIDTH') ? fx : kind.endsWith('TO_HEIGHT') ? fy : kind.endsWith('MAX_ONLY') ? Math.min(1, fx, fy) : 0;
      if (k) { sx *= k; sy *= k; } else { sx = Math.sign(sx) * W / cw; sy = Math.sign(sy) * H / ch; }
      ox = part(t.boundsAlignment, L, R, cw * sx - W) + part(t.alignment, L, R, W); oy = part(t.boundsAlignment, T, B, ch * sy - H) + part(t.alignment, T, B, H);
    } else { ox = part(t.alignment, L, R, cw * sx); oy = part(t.alignment, T, B, ch * sy); }
    const X = u => t.positionX - ox + (u - t.cropLeft) * sx, Y = v => t.positionY - oy + (v - t.cropTop) * sy;
    const xs = [X(t.cropLeft), X(t.cropLeft + cw)].sort((a, b) => a - b), ys = [Y(t.cropTop), Y(t.cropTop + ch)].sort((a, b) => a - b);
    return { X, Y, x: Math.round(xs[0]), y: Math.round(ys[0]), w: Math.round(xs[1] - xs[0]), h: Math.round(ys[1] - ys[0]), sw: t.sourceWidth, sh: t.sourceHeight };
  }
  async function findBox() {
    const it = (await items(cfg.scene)).find(i => i.sourceName === cfg.cam); if (!it) throw new Error(`No "${cfg.cam}" in the scene "${cfg.scene}"`);
    return box = Object.assign(geometry(it.sceneItemTransform) || {}, { item: it });
  }

  /* ---- tracking ---- */
  /* the square to look at, in camera pixels ÷ camera width: close around the face, or the middle, left and right in turn while searching */
  function area() {
    const h = box.sh / box.sw, side = Math.min(1, h); looked++;
    if (!face) return { s: side, x: [(1 - side) / 2, 0, 1 - side][Math.floor(looked / 2) % 3], y: 0 };
    const s = Math.min(side, face.w * 4.6);
    return { s, x: Math.max(0, Math.min(1 - s, face.x - s / 2)), y: Math.max(0, Math.min(h - s, face.y - s * .45)) };
  }
  function found(eyes, all, t) {
    if (!all) { face = null; return sendFast({ type: 'character-face', t, lost: true }); }
    face = { x: (eyes[0].x + eyes[1].x) / 2, y: (eyes[0].y + eyes[1].y) / 2, w: Math.hypot(eyes[0].x - eyes[1].x, eyes[0].y - eyes[1].y) || .1 };
    sendFast({ type: 'character-face', t, size: [box.w, box.h], k: all.map(p => [Math.round((box.X(p.x * box.sw) - box.x) * 10) / 10, Math.round((box.Y(p.y * box.sw) - box.y) * 10) / 10]) });
  }
  /* ---- outfit: which part of the picture is clothes. In the scene's pixels, like the face ---- */
  const dressed = id => !!(looks[id] && looks[id].outfit);
  function clothes(bmp, t) {
    const where = { type: 'character-clothes', t, size: [box.w, box.h], map: [box.X(0) - box.x, box.Y(0) - box.y, box.X(box.sw) - box.x, box.Y(box.sh) - box.y] };
    return window.BKClothes.look(bmp, face ? (face.y + face.w * 1.9) * box.sw / box.sh : .6, r => { if (want !== 'bk') sendFast(Object.assign(r, where)); });
  }
  async function track(on) {
    if (!on) { face = null; return window.BKFace.stop(); }
    await findBox(); if (!(box.sw > 0)) throw new Error('Your camera is not giving a picture');
    let also = null; if (dressed(on)) { window.BKClothes.load().then(notify, e => toast(e.message || String(e))); also = (bmp, t) => window.BKClothes.ready && clothes(bmp, t); }
    face = null; window.BKFace.start(cfg.cam, area, found, { link: O(), every: also ? 40 : LOOK, also }).catch(e => { console.warn('[face]', e); toast('The props cannot find your face: ' + e.message); });
  }

  /* ---- voice ---- */
  /* { <id>: 'missing' | 'empty' | 'ok' }. 'empty' = the filter is there, no plugin picked in it yet */
  async function readVoices() {
    const have = (await O().call('GetSourceFilterList', { sourceName: cfg.mic })).filters; voices = {};
    for (const c of voiced()) { const f = have.find(x => x.filterName === VOICE + c.name); voices[c.id] = !f ? 'missing' : f.filterSettings && f.filterSettings.plugin_path ? 'ok' : 'empty'; }
    return have;
  }
  async function voice(id) {
    const have = await readVoices(), reqs = [], mine = person(id);
    for (const f of have) if (f.filterName.startsWith(VOICE)) { const on = !!mine && f.filterName === VOICE + mine.name; if (f.filterEnabled !== on) reqs.push(['SetSourceFilterEnabled', { sourceName: cfg.mic, filterName: f.filterName, filterEnabled: on }]); }
    if (reqs.length) await O().batch(reqs);
  }

  /* ---- switching ---- */
  const tell = id => send({ type: 'character', id, ready: ready.filter(x => x !== 'bk'), lag, trim: trim() });
  async function change(id) {
    if (!here) throw new Error('Open OBS with "Start Offline Recording" first');
    if (!set && id !== 'bk') throw new Error('Press "Set up the offline scene" first');
    tell(id);
    const [v, t] = await Promise.allSettled([voice(id), track(id !== 'bk' && id)]); now = id;
    if (v.status === 'rejected') toast('Voice: ' + v.reason.message); if (t.status === 'rejected') throw t.reason;
  }
  function drive() {
    return running || (running = (async () => { while (want !== now) { const id = want; notify(); await change(id); } })()
      .catch(e => { want = now || 'bk'; toast(e.message || String(e)); }).finally(() => { running = null; notify(); }));
  }
  function press(id) { if (!ready.includes(id) || want === id) return running || Promise.resolve(); want = id; return drive(); }
  const next = () => press(ready[(ready.indexOf(want) + 1) % ready.length]);

  /* ---- OBS setup ---- */
  async function noiseFirst(name) {                                // the voice comes right after the noise cleanup. OBS versions may count from either end, so look at the result
    const list = async () => (await O().call('GetSourceFilterList', { sourceName: cfg.mic })).filters;
    const good = l => { const me = l.findIndex(f => f.filterName === name), n = l.map(f => /^noise_suppress/.test(f.filterKind)).lastIndexOf(true); return me === n + 1; };
    let l = await list(); if (good(l)) return;
    const n = l.map(f => /^noise_suppress/.test(f.filterKind)).lastIndexOf(true);
    for (const filterIndex of [n + 1, l.length - 2 - n]) { await O().call('SetSourceFilterIndex', { sourceName: cfg.mic, filterName: name, filterIndex }); if (good(await list())) return; }
  }
  const recording = async () => { for (const r of ['GetRecordStatus', 'GetStreamStatus']) if ((await O().call(r)).outputActive) return true; return false; };
  async function setup() {
    const o = O(); if (!here) throw new Error('Open OBS with "Start Offline Recording" first');
    if (await recording()) throw new Error('Stop the recording first');
    note = ''; await findBox(); if (!(box.w > 0)) throw new Error('Your camera is not giving a picture');
    const inputs = (await o.call('GetInputList')).inputs.map(i => i.inputName);
    let list = await items(cfg.scene), me = list.find(i => i.sourceName === PROPS);
    if (!me) {
      const inputSettings = { url: baseUrl + '?scene=character', width: box.w, height: box.h, shutdown: false, restart_when_active: false };
      const r = inputs.includes(PROPS) ? await o.call('CreateSceneItem', { sceneName: cfg.scene, sourceName: PROPS }) : await o.call('CreateInput', { sceneName: cfg.scene, inputName: PROPS, inputKind: 'browser_source', inputSettings });
      await o.batch([['SetSceneItemTransform', { sceneName: cfg.scene, sceneItemId: r.sceneItemId, sceneItemTransform: { alignment: 5, positionX: box.x, positionY: box.y, scaleX: 1, scaleY: 1, rotation: 0, boundsType: 'OBS_BOUNDS_NONE' } }], ['SetSceneItemLocked', { sceneName: cfg.scene, sceneItemId: r.sceneItemId, sceneItemLocked: true }]]);
      list = await items(cfg.scene); me = list.find(i => i.sourceName === PROPS);
    }
    await above(list, me);
    await readVoices();
    if (Object.values(voices).includes('missing')) {
      if (!(await o.call('GetSourceFilterKindList')).sourceFilterKinds.includes(VST)) note = 'This OBS has no VST filter, so the voice stays normal.';
      else for (const c of voiced().filter(x => voices[x.id] === 'missing')) {
        await o.batch([['CreateSourceFilter', { sourceName: cfg.mic, filterName: VOICE + c.name, filterKind: VST, filterSettings: {} }], ['SetSourceFilterEnabled', { sourceName: cfg.mic, filterName: VOICE + c.name, filterEnabled: false }]]);
        await noiseFirst(VOICE + c.name);
      }
      await readVoices();
    }
    await keys.setupObs(); set = true;
    if (read().delay === undefined && !lag && ready.some(dressed)) await setLag(Math.max(...cfg.delays));       // an outfit has to sit exactly on the clothes: start with the delay, the buttons change it
    notify();
  }
  /* the props sit directly above the cam, or above its delayed copy */
  async function above(list, me) {
    const at = Math.max(...list.filter(i => i.sourceName === cfg.cam || i.sourceName === DELAY).map(i => i.sceneItemIndex)), target = me.sceneItemIndex < at ? at : at + 1;
    if (me.sceneItemIndex !== at + 1) await O().call('SetSceneItemIndex', { sceneName: cfg.scene, sceneItemId: me.sceneItemId, sceneItemIndex: target });
  }

  /* ---- cam delay: cam and mic the same amount late, so the props have time to arrive. Never in the middle of a recording ---- */
  async function readLag() {
    const it = (await items(cfg.scene)).find(i => i.sourceName === DELAY); if (!it || !it.sceneItemEnabled) return lag = 0;
    const f = (await O().call('GetSourceFilterList', { sourceName: DELAY })).filters.find(x => x.filterName === FILTER);
    return lag = f && f.filterEnabled ? +f.filterSettings.delay_ms || 0 : 0;
  }
  async function setLag(ms) {
    const o = O(); if (!here || !set) throw new Error('Press "Set up the offline scene" first');
    if (await recording()) throw new Error('Not while recording. Stop first');
    write({ delay: ms }); const was = await readLag(); if (ms === was) return notify();
    await findBox(); const cam = box.item, { baseWidth: W, baseHeight: H } = await o.call('GetVideoSettings');
    if (ms && !(await scenes()).includes(DELAY)) await o.call('CreateScene', { sceneName: DELAY });
    let late = (await items(cfg.scene)).find(i => i.sourceName === DELAY);
    if (ms) {
      let inner = (await items(DELAY)).find(i => i.sourceName === cfg.cam);
      if (!inner) inner = await o.call('CreateSceneItem', { sceneName: DELAY, sourceName: cfg.cam });
      const t = cam.sceneItemTransform, same = {}; for (const k of ['alignment', 'boundsAlignment', 'boundsType', 'boundsWidth', 'boundsHeight', 'cropLeft', 'cropRight', 'cropTop', 'cropBottom', 'positionX', 'positionY', 'rotation', 'scaleX', 'scaleY']) if (t[k] !== undefined) same[k] = t[k];
      if (same.boundsType === 'OBS_BOUNDS_NONE') { delete same.boundsWidth; delete same.boundsHeight; }          // OBS refuses 0 here
      await o.call('SetSceneItemTransform', { sceneName: DELAY, sceneItemId: inner.sceneItemId, sceneItemTransform: same });
      const f = (await o.call('GetSourceFilterList', { sourceName: DELAY })).filters.find(x => x.filterName === FILTER);
      await (f ? o.call('SetSourceFilterSettings', { sourceName: DELAY, filterName: FILTER, filterSettings: { delay_ms: ms } }) : o.call('CreateSourceFilter', { sourceName: DELAY, filterName: FILTER, filterKind: 'gpu_delay', filterSettings: { delay_ms: ms } }));
      if (!late) {
        const r = await o.call('CreateSceneItem', { sceneName: cfg.scene, sourceName: DELAY, sceneItemEnabled: false });
        await o.batch([['SetSceneItemTransform', { sceneName: cfg.scene, sceneItemId: r.sceneItemId, sceneItemTransform: { alignment: 5, positionX: box.x, positionY: box.y, cropLeft: box.x, cropTop: box.y, cropRight: Math.max(0, W - box.x - box.w), cropBottom: Math.max(0, H - box.y - box.h) } }],
          ['SetSceneItemIndex', { sceneName: cfg.scene, sceneItemId: r.sceneItemId, sceneItemIndex: cam.sceneItemIndex + 1 }], ['SetSceneItemLocked', { sceneName: cfg.scene, sceneItemId: r.sceneItemId, sceneItemLocked: true }]]);
        late = r;
      }
    }
    const { inputAudioSyncOffset: mic } = await o.call('GetInputAudioSyncOffset', { inputName: cfg.mic });
    await o.batch([['SetSceneItemEnabled', { sceneName: cfg.scene, sceneItemId: late.sceneItemId, sceneItemEnabled: !!ms }], ['SetSceneItemEnabled', { sceneName: cfg.scene, sceneItemId: cam.sceneItemId, sceneItemEnabled: !ms }],
      ['SetInputAudioSyncOffset', { inputName: cfg.mic, inputAudioSyncOffset: mic + ms - was }]]);
    const list = await items(cfg.scene), me = list.find(i => i.sourceName === PROPS); if (me) await above(list, me);
    await readLag(); tell(now || 'bk'); notify();
  }

  /* ---- start ---- */
  async function linked() {
    here = set = false; now = null; want = 'bk'; box = null; note = '';
    const name = (await O().call('GetSceneCollectionList')).currentSceneCollectionName;
    if (name !== cfg.collection) { note = `This OBS has the scene collection "${name}" open, not "${cfg.collection}".`; return notify(); }
    const list = await items(cfg.scene).catch(() => null);
    if (!list) { note = `There is no scene "${cfg.scene}".`; return notify(); }
    here = true; set = list.some(i => i.sourceName === PROPS) && (await scenes()).includes(window.BKActions.SCENE);
    await readLag().catch(() => {}); await drive();                // always start as BK, with the normal voice
    if (set) window.BKFace.load().then(() => ready.some(dressed) && window.BKClothes.load()).then(notify, e => console.warn('[face]', e));
  }
  async function init(o) {
    ({ send = send, sendFast = sendFast, toast = toast, notify = notify, baseUrl = baseUrl } = o);
    try {
      cast = (await (await fetch(baseUrl + 'characters.json', { cache: 'no-cache' })).json()).characters;
      const art = await Promise.all(cast.map(c => c.id === 'bk' || fetch(`${baseUrl}assets/characters/${c.id}/art.json`, { cache: 'no-cache' }).then(async r => r.ok && (looks[c.id] = await r.json()), () => false)));
      ready = cast.filter((c, i) => art[i]).map(c => c.id);
    } catch (e) { note = 'characters.json cannot be read.'; return notify(); }
    for (const id of ready) window.BKActions.define('character.' + id, { label: person(id).name, group: 'Characters', offline: true, run: () => press(id) });
    window.BKActions.define('character.next', { label: 'Next character', group: 'Characters', offline: true, run: next });
    keys = window.BKActions.makeBridge(O, a => a.id.startsWith('character.'));
    const fail = e => { console.warn('[character]', e); toast('Characters: ' + (e.message || e)); };
    O().onStatus(s => {
      if (!s.ready) { if (here) window.BKFace.stop(); here = set = false; now = null; want = 'bk'; voices = {}; return notify(); }
      linked().then(() => { if (here && !bridged) { bridged = true; keys.bridge(); } }, fail);
    });
    O().on('CurrentSceneCollectionChanged', () => { window.BKFace.stop(); linked().catch(fail); });
    O().on('SourceFilterSettingsChanged', d => { if (d.sourceName === cfg.mic && String(d.filterName).startsWith(VOICE)) readVoices().then(notify, () => {}); });
    notify();
  }

  window.BKCharacters = {
    init, press, next, setup, setLag, hello: () => tell(now || 'bk'), delays: cfg.delays,
    setTrim(v) { write({ trim: Math.max(-120, Math.min(120, Math.round(v) || 0)) }); tell(now || 'bk'); notify(); },
    get trim() { return trim(); }, get list() { return ready.map(person); }, get on() { return want; }, get here() { return here; }, get set() { return set; }, get linked() { return O().ready; },
    get lag() { return lag; }, get voices() { return voices; }, get note() { return note; },
    get dressed() { return ready.some(dressed); },
  };
})();
