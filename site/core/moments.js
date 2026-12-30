/* BKRazy · modes — runs in the control dock. One press in, one press back.
   Every entry in config.moments becomes an action "mode.<id>" (header button, OBS hotkey, bus message).
   start(id): remember the scene you are on → tell the kit scene to change its look → cut OBS to the scene that holds it.
   stop():    cut back to where you were → the kit scene gets its normal look again.
   toggle(id) is what buttons and hotkeys use. start and stop are separate on purpose, so a hold-to-show mode
   (press = start, release = stop) can use the same two calls.
   `mic: 'sing'` in the config block also switches the mic sound (core/mic.js) and puts it back after.
   Needs: BKOBS, BKActions, BKReplay, BKMic. Without the OBS link the look still changes, only the scene cut is skipped. */
(function () {
  const KEY = 'bk-moment', defs = (window.BK_CONFIG || {}).moments || {};
  const METERS = 1 << 16;                                          // obs-websocket: InputVolumeMeters
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let send = () => {}, sendLevel = () => {}, toast = () => {}, notify = () => {}, musicOn = () => false, busy = false, mics = null;
  const O = () => window.BKOBS;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (_) { return null; } };
  const write = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (_) {} };
  const active = () => { const s = read(); return s && defs[s.id] ? s : null; };
  const program = async () => { const r = await O().call('GetCurrentProgramScene'); return r.sceneName || r.currentProgramSceneName; };
  const cut = sceneName => O().call('SetCurrentProgramScene', { sceneName });

  /* which OBS scene shows this kit scene? The one with a browser source on ?scene=<name>; else one with that name */
  async function findScene(def, prefer) {
    const names = (await O().call('GetSceneList')).scenes.map(s => s.sceneName);
    if (def.obsScene && names.includes(def.obsScene)) return def.obsScene;
    const own = new RegExp(`([?&]scene=|/scenes/)${def.scene}\\b`);
    for (const n of [prefer, ...names.filter(x => x !== prefer)].filter(x => names.includes(x))) {
      const items = (await O().call('GetSceneItemList', { sceneName: n })).sceneItems.filter(i => i.inputKind === 'browser_source');
      for (const it of items) {
        const url = ((await O().call('GetInputSettings', { inputName: it.sourceName })).inputSettings || {}).url || '';
        if (own.test(url)) return n;
      }
    }
    return names.find(n => n.toLowerCase().includes(def.scene)) || null;
  }

  /* mic level → scene, only while a mode that listens is on */
  async function listen(on) {
    if (!on) { mics = null; O().subscribe(0); return; }
    if (!O().ready) return;
    const list = (await O().call('GetInputList')).inputs.filter(i => /input_capture/.test(i.inputKind) && !/output/.test(i.inputKind) && !BKMic.isTap(i.inputName));
    mics = new Set(list.map(i => i.inputName)); O().subscribe(METERS);
  }
  function onMeters(d) {
    if (!mics) return;
    let peak = 0;
    (d.inputs || []).forEach(i => { if (mics.has(i.inputName)) (i.inputLevelsMul || []).forEach(ch => { peak = Math.max(peak, ch[1] || 0); }); });
    const db = peak > 0 ? 20 * Math.log10(peak) : -100;
    sendLevel(Math.round(Math.max(0, Math.min(1, (db + 50) / 44)) * 100) / 100);     // -50 dB = 0, -6 dB = 1
  }

  async function start(id) {
    const def = defs[id]; if (!def || busy) return;
    const was = active(); if (was && was.id === id) return;
    busy = true;
    try {
      let cur = null, target = null;
      if (O().ready) {
        if (BKReplay.busy) { BKReplay.stop(); for (let i = 0; i < 30 && BKReplay.busy; i++) await sleep(100); }
        cur = await program(); target = await findScene(def, cur);
      }
      const music = def.music === 'pause' && (was ? was.music : musicOn());
      // going from one mode straight to another keeps the first way back
      const mic = def.mic && (was && was.mic || BKMic.mode);        // the mic sound to go back to
      write({ id, t: Date.now(), target, back: was ? was.back : cur, music, mic });
      if (def.mic || (was && was.mic)) BKMic.set(def.mic || was.mic, { scene: target || cur }).catch(e => toast('Mic: ' + e.message));
      const away = target && target !== cur;
      send({ type: 'moment', id, on: true, instant: !!away });       // off screen: no need to animate the cover shut
      if (music && !(was && was.music)) send({ type: 'music', action: 'pause' });
      if (away) { await sleep(180); await cut(target); }
      if (!O().ready) toast('Look changed. Connect the OBS link (Replay tab) to switch the scene too');
      else if (!target) toast(`Look changed, but no OBS scene uses ?scene=${def.scene}`);
      listen(!!def.listen).catch(() => {});
    } finally { busy = false; notify(); }
  }

  /* cutBack = false when you already left the scene yourself */
  async function stop(cutBack = true) {
    const s = active(); if (!s || busy) return;
    busy = true;
    try {
      write(null);
      let away = !cutBack;
      if (cutBack && O().ready && s.back && s.target && s.back !== s.target) {
        try { if (await program() === s.target) { await cut(s.back); away = true; } } catch (e) { toast(e.message); }
      }
      if (s.mic) BKMic.set(s.mic).catch(e => toast('Mic: ' + e.message));
      if (away) await sleep(900);                                    // let the OBS transition finish before the look changes back
      send({ type: 'moment', id: s.id, on: false, instant: away });
      if (s.music) send({ type: 'music', action: 'play' });
    } finally { listen(false).catch(() => {}); busy = false; notify(); }
  }
  const toggle = async id => { if (window.BKFocus) await BKFocus.release(); const s = active(); return s && s.id === id ? stop() : start(id); };

  /* you switched scenes by hand (or OBS was restarted): the mode is over. A replay or face focus in between does not count. */
  const left = name => { const s = active(); return s && s.target && name && name !== s.target && name !== BKReplay.SCENE && name !== (window.BKFocus || {}).SCENE; };

  function init(o) {
    ({ send = send, sendLevel = sendLevel, toast = toast, notify = notify, musicOn = musicOn } = o);
    const err = e => toast(e.message || String(e));
    Object.entries(defs).forEach(([id, d]) => window.BKActions.define('mode.' + id, { label: d.label || id, group: 'Modes', run: () => toggle(id).catch(err) }));
    O().on('InputVolumeMeters', onMeters);
    O().on('CurrentProgramSceneChanged', d => { if (!busy && left(d.sceneName)) stop(false).catch(err); });
    O().onStatus(async s => {
      if (!s.ready) return;
      try { const m = active(); if (!m) return; if (left(await program())) stop(false); else listen(!!defs[m.id].listen); } catch (_) {}
    });
  }

  window.BKMoments = { init, start, stop, toggle, active, listen, defs };
})();
