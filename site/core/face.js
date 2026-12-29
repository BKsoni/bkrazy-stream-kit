/* BKRazy · face tracking — runs in the control dock, only while a face-focus mood is on (hype glasses, sad tears).
   A browser page cannot open the camera OBS is using, so this asks OBS for a tiny picture of it (320 px wide) about 10 times a second,
   finds the eyes with a small model on this PC, and reports them. Nothing leaves the PC. The scenes glide between reports, so 10 looks smooth.
   Kept light on purpose: it never uses more than about a sixth of one CPU core's time (a slow PC just gets fewer looks), and it is
   fully stopped when no mood is on. The model (10 MB) is loaded the first time you use face focus. */
(function () {
  const DIR = new URL('vendor/mediapipe/', document.currentScript.src).href, SIZE = 160, EVERY = 90, DUTY = 6;
  let det = null, loading = null, run = 0, stats = { n: 0, ms: 0 };
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function load() {
    return loading || (loading = (async () => {
      const v = await import(DIR + 'vision_bundle.mjs');
      det = await v.FaceDetector.createFromOptions({ wasmLoaderPath: DIR + 'vision_wasm_internal.js', wasmBinaryPath: DIR + 'vision_wasm_internal.wasm' },
        { baseOptions: { modelAssetPath: DIR + 'blaze_face_short_range.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', minDetectionConfidence: .45 });
      ctx.fillRect(0, 0, SIZE, SIZE); det.detect(canvas);           // first run is the slow one: get it over with
    })().catch(e => { loading = null; throw e; }));
  }
  /* camera = OBS source name; area() = { x, y, s } the square to look at, as a share of the picture's width and height in source pixels ÷ width;
     found(p) gets the two eyes in the same units, or null when the face is gone for a moment */
  async function start(camera, area, found) {
    const me = ++run; let misses = 0;
    await load();
    while (me === run) {
      const t0 = performance.now(); let spent = 0;
      try {
        const { imageData } = await window.BKOBS.call('GetSourceScreenshot', { sourceName: camera, imageFormat: 'jpg', imageWidth: 320, imageCompressionQuality: 70 });
        const t1 = performance.now(), bmp = await createImageBitmap(await (await fetch(imageData)).blob()); if (me !== run) return;
        const a = area(), k = bmp.width;
        ctx.fillRect(0, 0, SIZE, SIZE); ctx.drawImage(bmp, a.x * k, a.y * k, a.s * k, a.s * k, 0, 0, SIZE, SIZE); bmp.close();
        const best = det.detect(canvas).detections.sort((p, q) => q.boundingBox.width - p.boundingBox.width)[0];
        spent = performance.now() - t1; stats.n++; stats.ms += spent;
        if (best) { misses = 0; found(best.keypoints.slice(0, 2).map(p => ({ x: a.x + p.x * a.s, y: a.y + p.y * a.s }))); }
        else if (++misses === 6) found(null);
      } catch (e) { if (me !== run || !window.BKOBS.ready) return; await sleep(500); }
      await sleep(Math.max(10, EVERY - (performance.now() - t0), spent * DUTY));
    }
  }
  function stop() { run++; }
  window.BKFace = { load, start, stop, stats };
})();
