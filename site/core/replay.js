/* BKRazy · instant replay — runs in the control dock.
   1. OBS Replay Buffer keeps the last N seconds in memory. Your "Save Replay" hotkey (OBS → Settings → Hotkeys)
      writes it to a file; OBS tells us the path and we push it on the replay stack.
   2. "Play replay" pops the newest clip, cuts to the "BK Replay" scene (a media source + the ?scene=replay
      overlay), plays the last 15 or 30 s with the cricket-style wipe, then cuts back to where you were.
   Needs: BKOBS (core/obs.js) and BKActions (core/actions.js). */
(function () {
  const SCENE = 'BK Replay', VIDEO = 'BK Replay Video', OVERLAY = 'BK Replay Overlay';
  const cfg = Object.assign({ seconds: 30, speed: 100, sound: true, captions: ['WHAT A SHOT!'] }, (window.BK_CONFIG || {}).replay);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('bk-replay-' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('bk-replay-' + k, JSON.stringify(v)); } catch (_) {} },
  };
  let stack = store.get('stack', []), lastPlayed = store.get('last', null), busy = false, bufferOn = null, send = () => {}, notify = () => {};
  const opts = () => ({ seconds: store.get('seconds', cfg.seconds), speed: store.get('speed', cfg.speed), sound: store.get('sound', cfg.sound) });
  const changed = () => { store.set('stack', stack); notify(); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const OBS = () => window.BKOBS;

  /* ---- OBS setup: creates the replay scene once; safe to run again ---- */
  async function setupObs(baseUrl) {
    const o = OBS(), v = await o.call('GetVideoSettings'), W = v.baseWidth, H = v.baseHeight;
    const scenes = (await o.call('GetSceneList')).scenes.map(s => s.sceneName);
    if (!scenes.includes(SCENE)) await o.call('CreateScene', { sceneName: SCENE });
    const inputs = new Set((await o.call('GetInputList')).inputs.map(i => i.inputName));
    const inScene = new Set((await o.call('GetSceneItemList', { sceneName: SCENE })).sceneItems.map(i => i.sourceName));
    if (!inScene.has(VIDEO)) {
      const r = inputs.has(VIDEO) ? await o.call('CreateSceneItem', { sceneName: SCENE, sourceName: VIDEO })
        : await o.call('CreateInput', { sceneName: SCENE, inputName: VIDEO, inputKind: 'ffmpeg_source', inputSettings: { is_local_file: true, looping: false, restart_on_activate: false, close_when_inactive: true } });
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

  /* ---- bookmark ---- */
  function push(path) {
    stack.push({ path, t: Date.now() }); if (stack.length > 20) stack.shift();
    changed();
    send({ type: 'hud-toast', icon: 'clip', text: `Replay saved · ${stack.length} ready` });
  }
  async function save() {
    if (!OBS().ready) throw new Error('Connect OBS first');
    if (!bufferOn) await ensureBuffer();
    await OBS().call('SaveReplayBuffer');             // ReplayBufferSaved arrives a moment later → push()
  }

  /* ---- play ---- */
  /* press the play key again while a replay runs → stop it and cut back to where it was started from */
  let abort = null, aborted = false;
  function stop() { if (!busy) return false; aborted = true; abort && abort(); return true; }
  const STOPPED = new Error('stopped');
  async function play(index) {
    if (busy) { stop(); return; }
    aborted = false;
    if (!OBS().ready) throw new Error('Connect OBS first');
    let item;
    if (index === 'again') item = lastPlayed;
    else if (typeof index === 'number') item = stack.splice(index, 1)[0];
    else item = stack.pop();                                       // newest first, like a stack
    if (!item) throw new Error('No replays saved yet');
    changed(); busy = true; notify();
    const o = OBS(), { seconds, speed, sound } = opts();
    let back;
    const stopped = new Promise(r => { abort = r; });
    const step = async p => { const v = await p; if (aborted) throw STOPPED; return v; };   // bail out between OBS calls
    lastPlayed = Object.assign({}, item, { n: (lastPlayed && lastPlayed.n || 0) + 1 }); store.set('last', lastPlayed);   // "play again" works even if stopped
    try {
      const cur = await o.call('GetCurrentProgramScene'); back = cur.sceneName || cur.currentProgramSceneName;
      if (back === SCENE) back = store.get('back', null);
      const cap = cfg.captions[Math.floor(Math.random() * cfg.captions.length)] || '';
      const info = { n: lastPlayed.n, left: stack.length, speed, caption: cap };
      await step(o.call('SetInputSettings', { inputName: VIDEO, inputSettings: { local_file: item.path, is_local_file: true, looping: false, restart_on_activate: false, close_when_inactive: true, speed_percent: speed } }));
      await step(o.call('SetInputMute', { inputName: VIDEO, inputMuted: !sound }));
      send(Object.assign({ type: 'replay', action: 'prep' }, info));   // overlay shows the closed shutters + logo
      store.set('back', back);
      await step(o.call('SetCurrentProgramScene', { sceneName: SCENE }));
      await step(o.call('TriggerMediaInputAction', { inputName: VIDEO, mediaAction: 'OBS_WEBSOCKET_MEDIA_INPUT_ACTION_RESTART' }));
      let dur = 0;
      for (let i = 0; i < 30 && !dur; i++) { await step(sleep(100)); dur = (await o.call('GetMediaInputStatus', { inputName: VIDEO })).mediaDuration || 0; }
      if (!dur) throw new Error('OBS could not open the replay file');
      const from = Math.max(0, dur - seconds * 1000);
      if (from > 0) await step(o.call('SetMediaInputCursor', { inputName: VIDEO, mediaCursor: from }));
      const ms = Math.round((dur - from) * 100 / speed);
      send(Object.assign({ type: 'replay', action: 'start', ms }, info));
      await Promise.race([stopped, sleep(Math.max(1500, ms - 650)), new Promise(r => { const off = o.on('MediaInputPlaybackEnded', d => { if (d.inputName === VIDEO) { off(); r(); } }); })]);
      if (aborted) throw STOPPED;
      send({ type: 'replay', action: 'end' });                       // shutters close over the last frames
      await sleep(700);
    } catch (e) {
      if (e !== STOPPED) throw e;
      send({ type: 'replay', action: 'end', fast: true });           // stopped by the key: snap the shutters shut
      await sleep(350);
    } finally {
      if (back) await o.call('SetCurrentProgramScene', { sceneName: back }).catch(() => {});
      o.call('TriggerMediaInputAction', { inputName: VIDEO, mediaAction: 'OBS_WEBSOCKET_MEDIA_INPUT_ACTION_STOP' }).catch(() => {});
      busy = false; abort = null; notify();
    }
  }

  function init(o) {
    send = o.send || send; notify = o.notify || notify;
    const A = window.BKActions, err = e => o.toast && o.toast(e.message || String(e));
    A.define('replay.save', { label: 'Save replay', group: 'Replay', native: 'Replay Buffer → Save Replay', run: () => save().catch(err) });
    A.define('replay.play', { label: 'Play replay', group: 'Replay', run: () => play().catch(err) });
    A.define('replay.again', { label: 'Play last replay again', group: 'Replay', run: () => play('again').catch(err) });
    A.define('replay.stop', { label: 'Stop replay', group: 'Replay', run: () => { stop(); } });
    OBS().on('ReplayBufferSaved', d => push(d.savedReplayPath));
    OBS().on('ReplayBufferStateChanged', d => { bufferOn = !!d.outputActive; notify(); });
    OBS().onStatus(s => { if (s.ready) OBS().call('GetReplayBufferStatus').then(r => { bufferOn = r.outputActive; if (!bufferOn) ensureBuffer().catch(() => {}); notify(); }, () => { bufferOn = false; notify(); }); });
  }

  window.BKReplay = {
    init, setupObs, save, play, stop, ensureBuffer, opts, SCENE,
    set(k, v) { store.set(k, v); notify(); },
    remove(i) { stack.splice(i, 1); changed(); },
    clear() { stack = []; changed(); },
    get stack() { return stack.slice(); }, get busy() { return busy; }, get buffer() { return bufferOn; }, get last() { return lastPlayed; },
  };
})();
