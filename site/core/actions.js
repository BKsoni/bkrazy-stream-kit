/* BKRazy · actions — one place where everything you can trigger lives (replay now, soundboard next).

   Define:   BKActions.define('replay.play', { label: 'Play replay', group: 'Replay', run: () => … })
   Trigger:  BKActions.run('replay.play')   from a dock button, a dock key, a bus message {type:'action', id},
             or an OBS hotkey (works while you are in-game, see below).

   OBS hotkeys: browser pages never see keys pressed inside a game, but OBS does. So every action gets a tiny
   hidden source in the OBS scene "BK Hotkeys", named "⚡ <label> [<id>]". In OBS → Settings → Hotkeys, bind
   "Show '⚡ Play replay [replay.play]'" to a key. Pressing it shows the source; the dock sees that over the
   WebSocket, runs the action, and hides the source again, ready for the next press.
   Hold actions (id starts with "hold.", { hold: true, down, up }): on while the key is down. OBS hotkeys do not report the key
   going up, so site/obs/bk-hold.lua (added once in OBS → Tools → Scripts) shows the source on key down and hides it on key up.
   A future soundboard only needs BKActions.define('sound.airhorn', …) and one "Set up OBS" click. */
(function () {
  const SCENE = 'BK Hotkeys';
  const defs = new Map(), last = new Map(), runFns = [];
  const itemName = (id, d) => `⚡ ${d.label} [${id}]`;
  const idFrom = name => { const m = /\[([\w.-]+)\]\s*$/.exec(name || ''); return m && m[1]; };

  function define(id, d) { defs.set(id, Object.assign({ group: 'Other' }, d)); }
  function list() { return [...defs.entries()].map(([id, d]) => Object.assign({ id, obsName: itemName(id, d) }, d)); }
  async function run(id, arg, source) {
    const d = defs.get(id); if (!d) return console.warn('unknown action', id);
    const now = Date.now(); if (source === 'hotkey' && now - (last.get(id) || 0) < 400) return;   // key bounce
    last.set(id, now);
    runFns.forEach(fn => { try { fn(id, d, source || 'dock'); } catch (_) {} });
    try { return await d.run(arg, source || 'dock'); } catch (e) { console.error(id, e); throw e; }
  }
  const onRun = fn => runFns.push(fn);

  /* ---- OBS hotkey bridge ----
     One per OBS link. The normal one takes every action except those marked { offline: true }; the offline recording setup (core/characters.js)
     has its own, which takes only the actions it asks for. */
  function makeBridge(link, mine) {
  let items = new Map();                                           // sceneItemId → action id
  const defsHere = () => list().filter(mine);
  async function refreshItems() {
    const OBS = link(); items = new Map();
    try {
      const r = await OBS.call('GetSceneItemList', { sceneName: SCENE });
      r.sceneItems.forEach(it => { const id = idFrom(it.sourceName); if (id) items.set(it.sceneItemId, id); });
    } catch (_) { /* scene not created yet */ }
    return items;
  }
  /* creates the "BK Hotkeys" scene and one trigger source per action; safe to run again.
     topUp = only add triggers for actions that are new in the kit; removes nothing (runs by itself when OBS links) */
  async function setupObs({ topUp = false } = {}) {
    const OBS = link();
    const scenes = (await OBS.call('GetSceneList')).scenes.map(s => s.sceneName);
    if (topUp && !scenes.includes(SCENE)) return 0;                // never set up before: wait for the button
    if (!scenes.includes(SCENE)) await OBS.call('CreateScene', { sceneName: SCENE });
    const inputs = new Set((await OBS.call('GetInputList')).inputs.map(i => i.inputName));
    const have = new Set((await OBS.call('GetSceneItemList', { sceneName: SCENE })).sceneItems.map(i => i.sourceName));
    let added = 0;
    for (const a of defsHere()) {
      if (have.has(a.obsName)) continue;
      if (inputs.has(a.obsName)) await OBS.call('CreateSceneItem', { sceneName: SCENE, sourceName: a.obsName, sceneItemEnabled: false });
      else await OBS.call('CreateInput', { sceneName: SCENE, inputName: a.obsName, inputKind: 'color_source_v3', inputSettings: { width: 2, height: 2, color: 0 }, sceneItemEnabled: false });
      added++;
    }
    // tidy up: triggers for actions that were removed from the kit go away, along with their OBS hotkeys
    if (!topUp) for (const it of (await OBS.call('GetSceneItemList', { sceneName: SCENE })).sceneItems) {
      const id = idFrom(it.sourceName);
      if (id && !defs.has(id)) await OBS.call('RemoveInput', { inputName: it.sourceName }).catch(() => {});
    }
    await refreshItems();
    return added;
  }
  /* a hold source must be hidden again before the next key down can show it (it stays shown if only OBS's own "Show" was bound) */
  async function rearm(id) {
    const OBS = link(); if (!OBS.ready) return;
    try { for (const [sceneItemId, x] of items) if (x === id) { if ((await OBS.call('GetSceneItemEnabled', { sceneName: SCENE, sceneItemId })).sceneItemEnabled) await OBS.call('SetSceneItemEnabled', { sceneName: SCENE, sceneItemId, sceneItemEnabled: false }); } } catch (_) {}
  }
  function bridge() {
    const OBS = link(); if (!OBS) return;
    OBS.onStatus(s => { if (s.ready) setupObs({ topUp: true }).catch(() => {}).then(refreshItems).then(() => defsHere().forEach(d => d.hold && rearm(d.id))); });
    OBS.on('SceneItemCreated', d => { if (d.sceneName === SCENE) refreshItems(); });
    OBS.on('SceneItemEnableStateChanged', async d => {
      if (d.sceneName !== SCENE) return;
      let id = items.get(d.sceneItemId); if (!id) id = (await refreshItems()).get(d.sceneItemId);
      const def = defs.get(id);
      if (def && def.hold) return void (d.sceneItemEnabled ? def.down : def.up)();       // shown = key down, hidden = key up
      if (!d.sceneItemEnabled) return;
      OBS.call('SetSceneItemEnabled', { sceneName: SCENE, sceneItemId: d.sceneItemId, sceneItemEnabled: false }).catch(() => {});
      if (id) run(id, null, 'hotkey');
    });
  }

  return { setupObs, rearm, bridge };
  }
  window.BKActions = Object.assign({ define, list, run, onRun, makeBridge, SCENE }, makeBridge(() => window.BKOBS, a => !a.offline));
})();
