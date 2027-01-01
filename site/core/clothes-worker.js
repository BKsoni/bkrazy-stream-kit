/* BKRazy · the work behind core/clothes.js, in a thread of its own so the dock never stands still while it thinks */
(function () {
  const DIR = new URL('vendor/mediapipe/', self.location.href).href, N = 256;
  let seg = null, loading = null, kind = '', ms = 0, mic = null, seen = 0;
  const canvas = new OffscreenCanvas(N, N); const ctx = canvas.getContext('2d', { willReadFrequently: true });

  /* the model file holds its weights as half floats (half the size). Put it back the way Google made it */
  async function model() {
    const b = await (await fetch(DIR + 'selfie_multiclass.f16.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
    const from = new Uint8Array(b, 4 + n), to = new Uint8Array(h.size), full = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) { const s = i >> 15 ? -1 : 1, e = i >> 10 & 31, f = i & 1023; full[i] = s * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * f / 1024); }
    let p = 0, q = 0;
    for (const [plain, count] of h.parts) {
      to.set(from.subarray(p, p + plain), q); p += plain; q += plain;
      const half = new Uint16Array(from.slice(p, p + count * 2).buffer), w = new Float32Array(count); for (let i = 0; i < count; i++) w[i] = full[half[i]];
      to.set(new Uint8Array(w.buffer), q); p += count * 2; q += count * 4;
    }
    to.set(from.subarray(p), q); return to;
  }
  /* a real graphics card? Without one the browser imitates it on the processor, which takes ages and slows everything else down */
  function card() {
    try { const g = new OffscreenCanvas(8, 8).getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), name = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return !/swiftshader|llvmpipe|basic render|software/i.test(name); } catch (_) { return false; }
  }
  function load() {
    return loading || (loading = (async () => {
      const [v, file] = await Promise.all([import(DIR + 'vision_bundle.mjs'), model()]); let best = null;
      for (const delegate of card() ? ['GPU', 'CPU'] : ['CPU']) {
        try {
          const s = await v.ImageSegmenter.createFromOptions({ wasmLoaderPath: DIR + 'vision_wasm_internal.js', wasmBinaryPath: DIR + 'vision_wasm_internal.wasm' },
            { baseOptions: { modelAssetBuffer: file.slice(), delegate }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true });
          let t = 0; for (let i = 0; i < 3; i++) { t = performance.now(); read(s); t = performance.now() - t; }        // the first runs are the slow ones: get them over with
          if (!best || t < best.t) { if (best) best.s.close(); best = { s, t, delegate }; } else s.close();
          if (t < 40) break;
        } catch (e) { console.warn('[clothes]', delegate, e.message || e); }
      }
      if (!best) throw new Error('The outfit needs the clothes model, and it does not start here');
      seg = best.s; ms = best.t; kind = best.delegate;
    })().catch(e => { loading = null; throw e; }));
  }
  function read(s) { const r = s.segment(canvas), m = r.confidenceMasks.map(x => x.getAsFloat32Array().slice()); r.close(); return m; }      // 0 wall, 1 hair, 2 skin, 3 face, 4 clothes, 5 things

  /* "things" are the mic and the chair. The mic is in front of you: it has your clothes on both sides, again and again. What once was seen like that is remembered */
  function learnMic(m, below) {
    if (!mic) mic = new Float32Array(N * N); seen++; const near = new Uint8Array(N * N), speed = Math.max(.06, 1 / seen);
    for (let y = Math.max(1, below); y < N; y++) {
      const o = y * N; let a = N, b = -1;
      for (let x = 0; x < N; x++) if (m[4][o + x] > .6) { if (x < a) a = x; b = x; }
      for (let x = a; x <= b; x++) if (m[5][o + x] > .5) near[o + x] = 1;
    }
    for (let i = below * N; i < N * N; i++) {
      if (m[5][i] > .5) { let hit = near[i]; if (!hit) for (const d of [-3, 3, -3 * N, 3 * N, -9, 9]) if (mic[i + d] > .5) { hit = .7; break; } mic[i] += (hit - mic[i]) * speed; }
      else if (m[0][i] > .8 || m[4][i] > .8) mic[i] *= .985;                // moved away: forgotten after a few seconds
    }
  }
  /* → w, h, px: red clothes, green hands, blue head, alpha mic */
  function look(bmp, below) {
    const t = performance.now();
    ctx.drawImage(bmp, 0, 0, N, N); const m = read(seg), px = new Uint8Array(N * N * 4); learnMic(m, Math.round(Math.max(.2, Math.min(.9, below)) * N));
    for (let i = 0, j = 0; i < N * N; i++, j += 4) { px[j] = m[4][i] * 255; px[j + 1] = m[2][i] * 255; px[j + 2] = Math.min(1, m[1][i] + m[3][i]) * 255; px[j + 3] = Math.max(0, Math.min(1, mic[i] * 4 - 1.2)) * Math.max(m[5][i], mic[i] > .6 ? m[4][i] : 0) * 255; }
    const took = performance.now() - t; ms += (took - ms) * .1;
    return { w: N, h: N, px };
  }
  self.onmessage = async e => {
    const { load: start, bmp, below, forget } = e.data;
    try {
      if (forget) { mic = null; seen = 0; }
      if (start) { await load(); self.postMessage({ ready: true, kind, ms }); }
      if (bmp) { const r = look(bmp, below); bmp.close(); self.postMessage(Object.assign(r, { ms }), [r.px.buffer]); }
    } catch (x) { self.postMessage({ error: String(x && x.message || x) }); }
  };
})();
