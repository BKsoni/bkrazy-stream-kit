/* BKRazy · what in the camera picture is clothes, hand, head or mic — runs in the control dock, only while a character with an outfit is on.
   Takes the same small picture core/face.js looks at, and a model on this PC (8 MB) sorts it into 256 × 256 fields. Nothing leaves the PC.
   scenes/character.html paints the outfit where the clothes are; head, hands and mic stay in front of it.
   It uses the graphics card when that is faster. Without one it takes longer, then it rests in between, so there are just fewer looks.
   The thinking itself happens in core/clothes-worker.js. */
(function () {
  const SRC = new URL('clothes-worker.js', document.currentScript.src).href;
  let worker = null, loading = null, ready = false, kind = '', ms = 0, busy = null, rest = 0;
  function load() {
    return loading || (loading = new Promise((ok, no) => {
      worker = new Worker(SRC); const fail = m => { ready = false; loading = busy = null; if (worker) worker.terminate(); worker = null; no(new Error(m)); };
      worker.onerror = e => fail(e.message || 'The outfit does not start here');
      worker.onmessage = ({ data: d }) => {
        if (d.error) return fail(d.error);
        ms = d.ms; if (d.ready) { ready = true; kind = d.kind; return ok(); }
        const done = busy; busy = null; rest = performance.now() + (ms > 40 ? ms * .5 : 0); if (done) done({ w: d.w, h: d.h, px: d.px });
      };
      worker.postMessage({ load: true });
    }));
  }
  /* below = where the chin is, 0 to 1 from the top. done({ w, h, px }) comes a moment later: px = red clothes, green hands, blue head, alpha mic. Says false when it is still busy */
  async function look(bmp, below, done) {
    if (!ready || busy || performance.now() < rest) return false; busy = done;
    try { const copy = await createImageBitmap(bmp); worker.postMessage({ bmp: copy, below }, [copy]); return true; } catch (e) { busy = null; return false; }
  }
  window.BKClothes = { load, look, forget() { if (worker) worker.postMessage({ forget: true }); }, get ready() { return ready; }, get kind() { return kind; }, get ms() { return Math.round(ms); } };
})();
