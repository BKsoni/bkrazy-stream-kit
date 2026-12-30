/* BKRazy · mic modes — runs in the control dock. Two sounds for one mic: 'speak' (clean voice, room noise removed) and 'sing'
   (no noise suppression, so the guitar gets through, plus echo). A third, 'own', puts back the filters you had before.
   Filters: each mode has its own set on the mic source, "BK Speak · …" and "BK Sing · …" (settings in config.mic). Switching only turns
   sets on and off. Your own filters are switched off, never changed or removed; 'own' switches them back on as they were.
   A filter's settings are written when config or tuning changes, so a tweak made by hand in OBS stays.
   Echo: OBS has no echo filter, so quiet copies of the same microphone play a little later (audio sync offset). They live in the scene
   "BK Mic Echo", nested in the scene that holds the mic. They follow the mic's mute, volume, tracks and device, and are muted in every other mode.
   Everything goes through one queue, and every step compares with OBS first, so running it twice changes nothing.
   Needs: BKOBS, BKActions. moments.js calls set() for modes with `mic: 'sing'`. */
(function () {
  const KEY = 'bk-mic', SCENE = 'BK Mic Echo', METERS = 1 << 16, SETS = { speak: 'BK Speak · ', sing: 'BK Sing · ' }, TAP = 'BK Echo ';
  const cfg = Object.assign({ source: null, auto: true, echo: .5, speak: [], sing: [], taps: [] }, (window.BK_CONFIG || {}).mic);
  const O = () => window.BKOBS, sleep = ms => new Promise(r => setTimeout(r, ms)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let toast = () => {}, notify = () => {}, micName = null, micList = [], tuning = null, queue = Promise.resolve();

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
  const patch = p => { const v = Object.assign(read(), p); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} return v; };
  const mode = () => { const m = read().mode; return m === 'own' || SETS[m] ? m : cfg.auto ? 'speak' : 'own'; };
  const echo = () => { const e = read().echo; return typeof e === 'number' ? e : cfg.echo; };
  const ours = n => n.startsWith(SETS.speak) || n.startsWith(SETS.sing), isTap = n => n.startsWith(TAP);
  const enqueue = fn => { const p = queue.then(fn); queue = p.catch(() => {}); return p; };
  const program = async () => { const r = await O().call('GetCurrentProgramScene'); return r.sceneName || r.currentProgramSceneName; };

  /* ---- which source is the mic: your pick in the panel, config.mic.source, one with "mic" in its name, else the first ---- */
  async function findMic() {
    micList = (await O().call('GetInputList')).inputs.filter(i => /input_capture/.test(i.inputKind) && !/output/.test(i.inputKind) && !isTap(i.inputName)).map(i => i.inputName);
    micName = [read().source, cfg.source].find(n => n && micList.includes(n)) || micList.find(n => /mic/i.test(n)) || micList[0] || null;
    if (!micName) throw new Error('No microphone found in OBS');
    return micName;
  }

  /* ---- filters ---- */
  const desired = m => cfg[m].map(([label, kind, settings]) => {
    const g = (read().gain || {})[m];
    return { name: SETS[m] + label, kind, settings: kind === 'gain_filter' && typeof g === 'number' ? { db: g } : settings };
  });
  const memory = async () => { const id = (await O().call('GetSceneCollectionList')).currentSceneCollectionName + ' / ' + micName;
    return { get: () => (read().saved || {})[id] || {}, set: p => { const saved = read().saved || {}; saved[id] = Object.assign(saved[id] || {}, p); patch({ saved }); } }; };

  async function applyFilters(m) {
    const o = O(), sourceName = micName, mem = await memory(), have = (await o.call('GetSourceFilterList', { sourceName })).filters, reqs = [];
    const known = have.some(f => ours(f.filterName));
    if (m !== 'own' && !mem.get().taken) mem.set({ taken: true, own: have.filter(f => !ours(f.filterName)).map(f => ({ name: f.filterName, on: known && !('own' in mem.get()) ? true : f.filterEnabled })) });
    const own = mem.get().own || [], enable = (f, on) => { if (f && f.filterEnabled !== on) reqs.push(['SetSourceFilterEnabled', { sourceName, filterName: f.filterName, filterEnabled: on }]); };
    if (mem.get().taken) own.forEach(x => enable(have.find(f => f.filterName === x.name), m === 'own' && x.on));
    if (m !== 'own') {
      const applied = Object.assign({}, mem.get().applied);
      for (const set of Object.keys(SETS)) for (const d of desired(set)) {
        const f = have.find(x => x.filterName === d.name), js = JSON.stringify(d.settings);
        if (!f) {
          reqs.push(['CreateSourceFilter', { sourceName, filterName: d.name, filterKind: d.kind, filterSettings: d.settings }]);
          if (set !== m) reqs.push(['SetSourceFilterEnabled', { sourceName, filterName: d.name, filterEnabled: false }]);
        } else {
          if (applied[d.name] !== js) reqs.push(['SetSourceFilterSettings', { sourceName, filterName: d.name, filterSettings: d.settings }]);
          enable(f, set === m);
        }
        applied[d.name] = js;
      }
      if (reqs.length) await o.batch(reqs);
      mem.set({ applied });
    } else {
      have.filter(f => ours(f.filterName)).forEach(f => enable(f, false));
      if (reqs.length) await o.batch(reqs);
      mem.set({ taken: false });
    }
  }

  /* ---- echo ---- */
  /* is the mic heard in this scene? As a visible source, inside a group or nested scene, or as a global OBS audio device */
  async function micIn(sceneName, depth = 0) {
    if (!depth && Object.values(await O().call('GetSpecialInputs')).includes(micName)) return true;
    for (const it of (await O().call(depth < 0 ? 'GetGroupSceneItemList' : 'GetSceneItemList', { sceneName })).sceneItems) {
      if (!it.sceneItemEnabled) continue;
      if (it.sourceName === micName) return true;
      if (it.isGroup ? await micIn(it.sourceName, -1) : depth >= 0 && depth < 3 && it.sourceType === 'OBS_SOURCE_TYPE_SCENE' && it.sourceName !== SCENE && await micIn(it.sourceName, depth + 1)) return true;
    }
    return false;
  }
  const tapNames = () => cfg.taps.map((_, i) => TAP + (i + 1));
  const tapVolume = (tap, mul) => clamp(mul * Math.pow(10, tap.db / 20) * echo() / .5, 0, 1);
  async function mirrorTaps() {                                    // mute and volume follow the mic at once
    if (!O().ready || mode() !== 'sing' || !micName) return;
    const [{ inputMuted }, { inputVolumeMul }] = await Promise.all([O().call('GetInputMute', { inputName: micName }), O().call('GetInputVolume', { inputName: micName })]);
    await O().batch(tapNames().flatMap((inputName, i) => [['SetInputMute', { inputName, inputMuted: inputMuted || !echo() }], ['SetInputVolume', { inputName, inputVolumeMul: tapVolume(cfg.taps[i], inputVolumeMul) }]]));
  }

  async function syncEcho(scene) {
    const o = O(), names = tapNames(), scenes = (await o.call('GetSceneList')).scenes.map(s => s.sceneName), made = scenes.includes(SCENE);
    if (mode() !== 'sing' || !echo() || !names.length) {
      if (!made) return;
      const inputs = (await o.call('GetInputList')).inputs.map(i => i.inputName).filter(isTap);
      if (inputs.length) await o.batch(inputs.map(inputName => ['SetInputMute', { inputName, inputMuted: true }]));
      return nested(scenes, null);
    }
    if (!made) await o.call('CreateScene', { sceneName: SCENE });
    const mic = await o.call('GetInputSettings', { inputName: micName }), inputs = (await o.call('GetInputList')).inputs.map(i => i.inputName);
    const { inputAudioTracks } = await o.call('GetInputAudioTracks', { inputName: micName }), { inputAudioSyncOffset } = await o.call('GetInputAudioSyncOffset', { inputName: micName });
    const db = desired('sing').find(d => d.kind === 'gain_filter');
    for (let i = 0; i < names.length; i++) {
      const inputName = names[i];
      if (!inputs.includes(inputName)) {
        await o.call('CreateInput', { sceneName: SCENE, inputName, inputKind: mic.inputKind, inputSettings: mic.inputSettings });
        await o.call('SetInputMute', { inputName, inputMuted: true });       // silent until everything below is set
      } else {
        const s = await o.call('GetInputSettings', { inputName });
        if (JSON.stringify(s.inputSettings) !== JSON.stringify(mic.inputSettings)) await o.call('SetInputSettings', { inputName, inputSettings: mic.inputSettings, overlay: false });
      }
      const have = (await o.call('GetSourceFilterList', { sourceName: inputName })).filters.map(f => f.filterName);
      const want = [['Level', 'gain_filter', (db || { settings: { db: 0 } }).settings], ['Tone', 'basic_eq_filter', { low: -8, mid: -1, high: -9 }], ['Limit', 'limiter_filter', { threshold: -6, release_time: 100 }]];
      await o.batch([...want.map(([n, filterKind, filterSettings]) => have.includes(n) ? ['SetSourceFilterSettings', { sourceName: inputName, filterName: n, filterSettings }] : ['CreateSourceFilter', { sourceName: inputName, filterName: n, filterKind, filterSettings }]),
        ['SetInputAudioTracks', { inputName, inputAudioTracks }], ['SetInputAudioSyncOffset', { inputName, inputAudioSyncOffset: clamp(inputAudioSyncOffset + cfg.taps[i].ms, -950, 20000) }]]);
    }
    const host = scene || await program(), on = host !== SCENE && await micIn(host);
    if (on || !passing(host)) await nested(scenes, on ? host : null);
    await mirrorTaps();
  }
  /* the echo scene sits in one scene at a time: the one that is on, and only if the mic is heard there */
  async function nested(scenes, host) {
    for (const sceneName of scenes) {
      if (sceneName === SCENE) continue;
      const it = (await O().call('GetSceneItemList', { sceneName })).sceneItems.find(i => i.sourceName === SCENE), on = sceneName === host;
      if (it) { if (it.sceneItemEnabled !== on) await O().call('SetSceneItemEnabled', { sceneName, sceneItemId: it.sceneItemId, sceneItemEnabled: on }); }
      else if (on) {
        const { sceneItemId } = await O().call('CreateSceneItem', { sceneName, sourceName: SCENE });
        await O().batch([['SetSceneItemIndex', { sceneName, sceneItemId, sceneItemIndex: 0 }], ['SetSceneItemLocked', { sceneName, sceneItemId, sceneItemLocked: true }]]);
      }
    }
  }
  /* replay and face focus come and go over your scene: leave the echo where it is */
  const passing = name => name === (window.BKReplay || {}).SCENE || name === (window.BKFocus || {}).SCENE;

  /* ---- the two calls everything uses ---- */
  /* scene = where you are about to be, when the scene cut comes right after */
  function set(m, { scene } = {}) {
    if (m !== 'own' && !SETS[m]) return Promise.reject(new Error('Unknown mic mode ' + m));
    patch({ mode: m }); notify();
    return apply(scene);
  }
  const apply = scene => enqueue(async () => {
    if (!O().ready) return;
    try { await findMic(); await applyFilters(mode()); await syncEcho(scene); } finally { notify(); }
  });
  const toggle = () => set(mode() === 'sing' ? 'speak' : 'sing');

  /* ---- tune: listen to the bare mic, then set the level so your voice lands where the filters expect it ---- */
  const dB = v => v > 0 ? 20 * Math.log10(v) : -100, pct = (a, p) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
  const TARGET = -14;                                              // peaks of normal talking or playing after the Level filter, dBFS
  function tune() {
    if (tuning) return Promise.resolve();
    const m = mode(); if (!SETS[m]) return Promise.reject(new Error('Pick Speaking or Singing first'));
    if (!O().ready) return Promise.reject(new Error('Connect the OBS link first (Replay tab)'));
    tuning = { step: 'wait', m }; notify();
    return enqueue(async () => {
      let bag = null; const o = O(), step = s => { tuning = { step: s, m }; notify(); };
      const off = o.on('InputVolumeMeters', d => { const i = (d.inputs || []).find(x => x.inputName === micName); if (bag && i && i.inputLevelsMul.length) bag.push(dB(Math.max(...i.inputLevelsMul.map(ch => ch[2] || 0)))); });
      const listen = async ms => { bag = []; await sleep(ms); const b = bag; bag = null; return b; };
      try {
        await findMic();
        const on = (await o.call('GetSourceFilterList', { sourceName: micName })).filters.filter(f => f.filterEnabled);
        if (on.length) await o.batch(on.map(f => ['SetSourceFilterEnabled', { sourceName: micName, filterName: f.filterName, filterEnabled: false }]));
        o.subscribe(METERS, 'tune'); await sleep(400);
        step('quiet'); const quiet = await listen(3000);
        if (quiet.length < 10) throw new Error('No sound data: is the mic in the scene that is on?');
        step('voice'); const room = pct(quiet, .5), voice = (await listen(8000)).filter(v => v > Math.max(room + 6, -70));
        if (voice.length < 20) throw new Error('Could not hear you well enough. Try again, a bit closer to the mic');
        const level = pct(voice, .9), db = Math.round(clamp(TARGET - level, -10, 26) * 2) / 2, top = Math.max(...voice);
        const tip = top > -1 ? 'Your mic is too loud before OBS: lower it in Windows sound settings, then tune again.'
          : level - room < 20 ? 'Your voice is close to the room noise: move the mic nearer, about a hand away.' : 'Good clean signal.';
        patch({ gain: Object.assign({}, read().gain, { [m]: db }), tuned: Object.assign({}, read().tuned, { [m]: { room: Math.round(room), level: Math.round(level), db, tip } }) });
        return { db, tip };
      } finally {
        off(); if (o.ready) o.subscribe(0, 'tune'); tuning = null;
        try { if (o.ready) { await applyFilters(mode()); await syncEcho(); } } finally { notify(); }   // filters come back on, whatever happened
      }
    });
  }

  function init(opts) {
    ({ toast = toast, notify = notify } = opts);
    const err = e => toast(e.message || String(e)), quiet = e => console.warn('[mic]', e);
    window.BKActions.define('mic.toggle', { label: 'Mic: speaking or singing', group: 'Mic', run: () => toggle().then(() => toast('Mic: ' + (mode() === 'sing' ? 'singing' : 'speaking')), err) });
    /* first time ever: not in the middle of a stream, the sound would change while people listen */
    const settle = async () => { if (!read().mode && (await O().call('GetStreamStatus')).outputActive) return findMic().then(notify); if (cfg.auto || read().mode) await apply(); else await findMic().then(notify); };
    O().onStatus(s => { if (s.ready) settle().catch(quiet); else notify(); });
    O().on('CurrentSceneCollectionChanged', () => settle().catch(quiet));
    O().on('StreamStateChanged', d => { if (d.outputState === 'OBS_WEBSOCKET_OUTPUT_STOPPED') settle().catch(quiet); });
    let t = 0; const later = scene => { if (mode() !== 'sing') return; clearTimeout(t); t = setTimeout(() => enqueue(() => O().ready && mode() === 'sing' && micName ? syncEcho(scene) : null).catch(quiet), 150); };
    O().on('CurrentProgramSceneChanged', () => later());
    ['SceneItemEnableStateChanged', 'SceneItemCreated', 'SceneItemRemoved'].forEach(ev => O().on(ev, d => { if (d.sceneName !== window.BKActions.SCENE && d.sceneName !== SCENE) later(); }));
    ['InputMuteStateChanged', 'InputVolumeChanged'].forEach(ev => O().on(ev, d => { if (d.inputName === micName) mirrorTaps().catch(quiet); }));
    ['InputSettingsChanged', 'InputAudioTracksChanged', 'InputAudioSyncOffsetChanged'].forEach(ev => O().on(ev, d => { if (d.inputName === micName) later(); }));
  }

  window.BKMic = {
    init, set, toggle, tune, isTap, SCENE,
    setEcho(v) { patch({ echo: clamp(v, 0, 1) }); notify(); return enqueue(() => O().ready && micName && mode() === 'sing' ? syncEcho() : null); },
    async pick(name) {                                             // another mic: give the old one its own filters back first
      const m = mode();
      if (micName && micName !== name && O().ready) await enqueue(() => applyFilters('own'));
      patch({ source: name }); return set(m);
    },
    get mode() { return mode(); }, get echo() { return echo(); }, get mic() { return micName; }, get mics() { return micList; }, get tuning() { return tuning; }, get tuned() { return (read().tuned || {})[mode()]; },
  };
})();
