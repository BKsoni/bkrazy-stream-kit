/* BKRazy · instant replay — runs in the control dock. Kept deliberately simple: ONE latest replay.
   Save key (OBS "Save Replay", e.g. F12): OBS writes the last N seconds to a file. We load it into the hidden
     "BK Replay Video" media source straight away, so it is already open when you want to show it.
     Saving again replaces it.
   Play key (e.g. F11): shows the latest replay in the "BK Replay" scene with the wipe, then cuts back to the scene
     you were on. Press it again while it plays to stop early. Press it again later to show the same replay again.
   Needs: BKOBS (core/obs.js) and BKActions (core/actions.js). */
(function () {
  const SCENE = 'BK Replay', VIDEO = 'BK Replay Video', OVERLAY = 'BK Replay Overlay';
  const cfg = Object.assign({ seconds: 30, speed: 100, sound: true, captions: ['WHAT A SHOT!'] }, (window.BK_CONFIG || {}).replay);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('bk-replay-' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('bk-replay-' + k, JSON.stringify(v)); } catch (_) {} },
  };
  let latest = store.get('latest', null), loaded = null, loading = null, busy = false, bufferOn = null, send = () => {}, notify = () => {};
  const opts = () => ({ seconds: store.get('seconds', cfg.seconds), speed: store.get('speed', cfg.speed), sound: store.get('sound', cfg.sound) });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const OBS = () => window.BKOBS;
  const status = () => OBS().call('GetMediaInputStatus', { inputName: VIDEO });

  /* ---- OBS setup: creates the replay scene once; safe to run again ---- */
  async function setupObs(baseUrl) {
    const o = OBS(), v = await o.call('GetVideoSettings'), W = v.baseWidth, H = v.baseHeight;
    const scenes = (await o.call('GetSceneList')).scenes.map(s => s.sceneName);
    if (!scenes.includes(SCENE)) await o.call('CreateScene', { sceneName: SCENE });
    const inputs = new Set((await o.call('GetInputList')).inputs.map(i => i.inputName));
    const inScene = new Set((await o.call('GetSceneItemList', { sceneName: SCENE })).sceneItems.map(i => i.sourceName));
    if (!inScene.has(VIDEO)) {
      const r = inputs.has(VIDEO) ? await o.call('CreateSceneItem', { sceneName: SCENE, sourceName: VIDEO })
        : await o.call('CreateInput', { sceneName: SCENE, inputName: VIDEO, inputKind: 'ffmpeg_source', inputSettings: { is_local_file: true, looping: false, restart_on_activate: false, close_when_inactive: false } });
      await o.call('SetSceneItemTransform', { sceneName: SCENE, sceneItemId: r.sceneItemId, sceneItemTransform: { positionX: 0, positionY: 0, alignment: 5, boundsType: 'OBS_BOUNDS_SCALE_INNER', boundsAlignment: 0, boundsWidth: W, boundsHeight: H } });
    }
    if (!inScene.has(OVERLAY)) {                      // created after the video, so it sits on top
      const url = baseUrl + '?scene=replay' + (W > H ? '&o=h' : '');
      if (inputs.has(OVERLAY)) await o.call('CreateSceneItem', { sceneName: SCENE, sourceName: OVERLAY });
      else await o.call('CreateInput', { sceneName: SCENE, inputName: OVERLAY, inputKind: 'browser_source', inputSettings: { url, width: W, height: H, shutdown: false, restart_when_active: false } });
    }
    await ensureBuffer();
    return { W, H };
  }

  async function ensureBuffer() {
    try {
      bufferOn = (await OBS().call('GetReplayBufferStatus')).outputActive;
      if (!bufferOn) { await OBS().call('StartReplayBuffer'); bufferOn = true; }
    } catch (e) { bufferOn = false; throw new Error('Turn on the Replay Buffer in OBS → Settings → Output first'); }
    finally { notify(); }
  }

  /* ---- load a file into the hidden media source and leave it paused, opened and ready ----
     (A brand-new file used to be opened only when Play was pressed, and revealing/seeking before OBS had it
      playing could leave the first showing black. Opening it at save time fixes that.) */
  function preload(path) {
    const speed = opts().speed;
    if (loading && loading.path === path && loading.speed === speed) return loading.p;     // already on its way
    const p = load(path, speed).finally(() => { if (loading && loading.p === p) loading = null; });
    loading = { path, speed, p }; return p;
  }
  async function load(path, speed) {
    const o = OBS();
    await o.call('SetInputSettings', { inputName: VIDEO, inputSettings: { local_file: path, is_local_file: true, looping: false, restart_on_activate: false, close_when_inactive: false, speed_percent: speed } });
    let st = {};
    for (let i = 0; i < 40; i++) { await sleep(100); st = await status().catch(() => ({})); if (st.mediaDuration > 0) break; }
    if (!(st.mediaDuration > 0)) throw new Error('OBS could not open the replay file');
    await o.call('TriggerMediaInputAction', { inputName: VIDEO, mediaAction: 'OBS_WEBSOCKET_MEDIA_INPUT_ACTION_PAUSE' }).catch(() => {});
    loaded = { path, speed };
  }

  /* ---- save ---- */
  function onSaved(path) {
    latest = { path, t: Date.now() }; store.set('latest', latest); loaded = null; notify();
    send({ type: 'hud-toast', icon: 'clip', text: 'Replay saved' });
    if (!busy) preload(path).catch(e => console.warn('[replay] preload', e));
  }
  async function save() {
    if (!OBS().ready) throw new Error('Connect OBS first');
    if (!bufferOn) await ensureBuffer();
    await OBS().call('SaveReplayBuffer');             // ReplayBufferSaved arrives a moment later → onSaved()
  }

  /* ---- play / stop (one key) ---- */
  let abort = null, aborted = false;
  const STOPPED = new Error('stopped');
  function stop() { if (!busy) return false; aborted = true; abort && abort(); return true; }
  async function toggle() {
    if (busy) { stop(); return; }
    if (!OBS().ready) throw new Error('Connect OBS first');
    if (!latest) throw new Error('No replay yet: press your Save key first');
    if (window.BKFocus) await BKFocus.release();      // still holding face focus: go back to the game first
    if (busy) return;
    busy = true; aborted = false; notify();
    const o = OBS(), { seconds, speed, sound } = opts();
    const stopped = new Promise(r => { abort = r; });
    const step = async p => { const v = await p; if (aborted) throw STOPPED; return v; };
    let back = null;
    try {
      const cur = await o.call('GetCurrentProgramScene'); back = cur.sceneName || cur.currentProgramSceneName;
      if (back === SCENE) back = store.get('back', null);
      store.set('back', back);
      if (!loaded || loaded.path !== latest.path || loaded.speed !== speed) await step(preload(latest.path));
      await step(o.call('SetInputMute', { inputName: VIDEO, inputMuted: !sound }));
      const info = { speed, caption: cfg.captions[Math.floor(Math.random() * cfg.captions.length)] || '' };
      send(Object.assign({ type: 'replay', action: 'prep' }, info));     // overlay: shutters closed + logo
      await step(o.call('SetCurrentProgramScene', { sceneName: SCENE }));
      await step(o.call('TriggerMediaInputAction', { inputName: VIDEO, mediaAction: 'OBS_WEBSOCKET_MEDIA_INPUT_ACTION_RESTART' }));
      // reveal only once OBS really is playing it
      let st = {};
      for (let i = 0; i < 40; i++) { st = await step(status()); if (st.mediaState === 'OBS_MEDIA_STATE_PLAYING' && st.mediaDuration > 0) break; await step(sleep(100)); }
      if (st.mediaState !== 'OBS_MEDIA_STATE_PLAYING') await step(o.call('TriggerMediaInputAction', { inputName: VIDEO, mediaAction: 'OBS_WEBSOCKET_MEDIA_INPUT_ACTION_PLAY' }));
      const dur = st.mediaDuration || 0;
      let from = Math.max(0, dur - seconds * 1000);
      if (from < 2000) from = 0;                                      // clip is about the length asked for: no jump needed
      if (from) {
        await step(o.call('SetMediaInputCursor', { inputName: VIDEO, mediaCursor: from }));
        for (let i = 0; i < 20; i++) { await step(sleep(100)); const s2 = await step(status()); if ((s2.mediaCursor || 0) >= from - 500) break; }
      }
      const ms = Math.max(1500, Math.round((dur - from) * 100 / speed));
      send(Object.assign({ type: 'replay', action: 'start', ms }, info));
      await Promise.race([stopped, sleep(Math.max(1500, ms - 650)), new Promise(r => { const off = o.on('MediaInputPlaybackEnded', d => { if (d.inputName === VIDEO) { off(); r(); } }); })]);
      if (aborted) throw STOPPED;
      send({ type: 'replay', action: 'end' });                      // shutters close over the last frames
      await sleep(700);
    } catch (e) {
      if (e !== STOPPED) { send({ type: 'replay', action: 'end', fast: true }); throw e; }
      send({ type: 'replay', action: 'end', fast: true });          // stopped by the key: snap shut
      await sleep(350);
    } finally {
      if (back) await o.call('SetCurrentProgramScene', { sceneName: back }).catch(() => {});
      o.call('TriggerMediaInputAction', { inputName: VIDEO, mediaAction: 'OBS_WEBSOCKET_MEDIA_INPUT_ACTION_PAUSE' }).catch(() => {});
      busy = false; abort = null; notify();
    }
  }

  function init(o) {
    send = o.send || send; notify = o.notify || notify;
    const A = window.BKActions, err = e => o.toast && o.toast(e.message || String(e));
    A.define('replay.save', { label: 'Save replay', group: 'Replay', native: 'Replay Buffer → Save Replay', run: () => save().catch(err) });
    A.define('replay.play', { label: 'Play replay', group: 'Replay', run: () => toggle().catch(err) });
    OBS().on('ReplayBufferSaved', d => onSaved(d.savedReplayPath));
    OBS().on('ReplayBufferStateChanged', d => { bufferOn = !!d.outputActive; notify(); });
    OBS().onStatus(s => { if (s.ready) OBS().call('GetReplayBufferStatus').then(r => { bufferOn = r.outputActive; if (!bufferOn) ensureBuffer().catch(() => {}); notify(); }, () => { bufferOn = false; notify(); }); });
  }

  window.BKReplay = {
    init, setupObs, save, toggle, stop, ensureBuffer, opts, SCENE,
    set(k, v) { store.set(k, v); notify(); },
    get latest() { return latest; }, get busy() { return busy; }, get buffer() { return bufferOn; },
  };
})();
