/* BKRazy · soundboard — 10 numbered slots of your own sounds.
   Files you import in the dock are stored in this browser's IndexedDB (inside OBS every source and dock share it),
   so nothing is uploaded and no file paths are needed. The BK Music source plays them, so they land in OBS audio,
   and the music dips under them.
   Bus:  dock → {type:'sfx', action:'toggle'|'play', slot, master} | {type:'sfx', action:'stop'}
         player → {type:'sfx-ack', slot, ok, reason} */
(function () {
  const SLOTS = 10, MAX_MB = 8;
  /* ---- storage ---- */
  let dbp;
  const db = () => dbp || (dbp = new Promise((ok, fail) => {
    const r = indexedDB.open('bk-sfx', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('sounds', { keyPath: 'slot' });
    r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error);
  }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, fail) => { const t = d.transaction('sounds', mode), s = t.objectStore('sounds'), r = fn(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => fail(t.error); }); };
  const store = {
    list: () => tx('readonly', s => s.getAll()),
    get: slot => tx('readonly', s => s.get(slot)),
    put: rec => tx('readwrite', s => s.put(Object.assign({ vol: 1 }, rec, { t: Date.now() }))),
    remove: slot => tx('readwrite', s => s.delete(slot)),
  };
  const nameFrom = f => String(f.name || 'Sound').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 24) || 'Sound';
  async function importFile(slot, file, keep) {
    if (!file || !/^audio\//.test(file.type) && !/\.(mp3|wav|ogg|m4a|aac|webm|opus|flac)$/i.test(file.name)) throw new Error('That is not an audio file');
    if (file.size > MAX_MB * 1048576) throw new Error(`Keep sounds under ${MAX_MB} MB (short clips work best)`);
    const blob = new Blob([await file.arrayBuffer()], { type: file.type || 'audio/mpeg' });
    return store.put(Object.assign({ slot, name: nameFrom(file), vol: 1 }, keep || {}, { blob, type: blob.type, size: blob.size }));
  }

  /* ---- player: runs inside the BK Music source ---- */
  function player() {
    const cache = new Map(), playing = new Map();          // slot → { t, url } / slot → Audio
    const duck = on => { try { window.BKMusic && BKMusic.duck && BKMusic.duck(on); } catch (_) {} };
    const settle = () => { if (!playing.size) duck(false); };
    async function play(slot, master) {
      const rec = await store.get(slot).catch(() => null);
      if (!rec || !rec.blob) return BK.send({ type: 'sfx-ack', slot, ok: false, reason: 'empty' });
      let c = cache.get(slot); if (!c || c.t !== rec.t) { if (c) URL.revokeObjectURL(c.url); c = { t: rec.t, url: URL.createObjectURL(rec.blob) }; cache.set(slot, c); }
      const old = playing.get(slot); if (old) { old.pause(); playing.delete(slot); }   // pressing again restarts it
      const a = new Audio(c.url); a.volume = Math.max(0, Math.min(1, (rec.vol == null ? 1 : rec.vol) * (master == null ? 1 : master)));
      playing.set(slot, a); duck(true);
      a.onended = a.onerror = () => { if (playing.get(slot) === a) playing.delete(slot); settle(); BK.send({ type: 'sfx-ack', slot, ok: true, ended: true }); };
      try { await a.play(); BK.send({ type: 'sfx-ack', slot, ok: true, name: rec.name }); }
      catch (e) { playing.delete(slot); settle(); BK.send({ type: 'sfx-ack', slot, ok: false, reason: 'blocked' }); }
    }
    function stopOne(slot) { const a = playing.get(slot); if (!a) return; a.pause(); playing.delete(slot); settle(); BK.send({ type: 'sfx-ack', slot, ok: true, ended: true }); }
    function stop() { playing.forEach(a => a.pause()); playing.clear(); settle(); BK.send({ type: 'sfx-ack', slot: 0, ok: true, ended: true }); }
    BK.on(m => { if (m.type !== 'sfx') return; if (m.action === 'play') play(+m.slot, m.master);
      if (m.action === 'toggle') { if (playing.has(+m.slot)) stopOne(+m.slot); else play(+m.slot, m.master); }   // same key: start, press again: stop
      if (m.action === 'stop') stop();
    });
  }

  window.BKSfx = { SLOTS, MAX_MB, store, importFile, player };
})();
