/* BKRazy · where the head is, at any moment — used by scenes/character.html.
   The dock looks at the camera about 15 times a second (core/face.js) and sends six points: eyes, nose, mouth, ears. A picture on stream is newer than
   the newest look, so this has to bridge the gap:
     no cam delay   it predicts: where the head was heading, a little further. Good for calm movement; a fast turn still runs ahead of the props.
     cam delay      the picture is shown late (the BK Cam Delay scene), so looks from before AND after that moment are known. Nothing to guess.
   at(t) → { x, y, d, roll, yaw, pitch, neck } for the picture taken at time t, or null while the face is gone.
   x, y = middle between the eyes, d = distance between them as if looking straight ahead, angles in degrees: yaw + = to the right of the picture, pitch + = down. */
window.BKPose = function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = 180 / Math.PI, KEEP = 1500;
  const ALL = ['x', 'y', 'd', 'roll', 'yaw', 'pitch'];
  let looks = [], run = null;

  function read(k) {
    const [l, r] = [k[0], k[1]].sort((a, b) => a[0] - b[0]), ears = [k[4], k[5]];
    const x = (l[0] + r[0]) / 2, y = (l[1] + r[1]) / 2, seen = Math.hypot(r[0] - l[0], r[1] - l[1]) || 1, a = Math.atan2(r[1] - l[1], r[0] - l[0]), c = Math.cos(-a), s = Math.sin(-a);
    const flat = p => [(p[0] - x) * c - (p[1] - y) * s, (p[0] - x) * s + (p[1] - y) * c];      // as if the head were not tilted
    const nose = flat(k[2]), e = ears.map(flat), wide = Math.abs(e[0][0] - e[1][0]) || 1;
    // measured against a 3D face model on the streamer's own recordings: about 2 degrees off for yaw, 3 for pitch
    const yaw = clamp(37.7 * (nose[0] - (e[0][0] + e[1][0]) / 2) / wide + 2.2, -50, 50), pitch = clamp(56.6 * nose[1] / seen - 25.5, -30, 30);
    return { x, y, d: seen / Math.cos(yaw / DEG), roll: a * DEG, yaw, pitch };
  }
  /* m = { t, k: [[x, y] × 6] } or { t, lost: true } */
  function add(m) {
    const last = looks[looks.length - 1]; if (last && m.t <= last.t) return;
    const p = m.lost ? { t: m.t, lost: true } : Object.assign(read(m.k), { t: m.t });
    looks.push(p); while (looks.length && looks[0].t < m.t - KEEP) looks.shift();
    if (p.lost) { run = null; return; }
    // the running estimate for predicting: sits still when you do, follows at once when you move
    if (!run || p.t - run.t > 500) { run = Object.assign({ vx: 0, vy: 0 }, p); return; }
    const dt = p.t - run.t, px = run.x + run.vx * dt, py = run.y + run.vy * dt, ex = p.x - px, ey = p.y - py, off = Math.hypot(ex, ey) / p.d;
    const f = clamp(.35 + off * 4, .35, 1), g = clamp(.15 + off * 2, .15, .7), slow = (a, b, k) => a + (b - a) * k;
    run = { t: p.t, x: px + ex * f, y: py + ey * f, vx: run.vx + ex * g / dt, vy: run.vy + ey * g / dt,
      d: slow(run.d, p.d, .3), roll: slow(run.roll, p.roll, .5), yaw: slow(run.yaw, p.yaw, .45), pitch: slow(run.pitch, p.pitch, .35) };
  }
  /* looks around t, the near ones count most. A straight line through them keeps a steady movement exact */
  function between(t, width) {
    const near = looks.filter(p => !p.lost && Math.abs(p.t - t) < width * 3); if (near.length < 2) return near[0] || null;
    let w = 0, wt = 0, wtt = 0; const sum = {}, sumT = {}; ALL.forEach(k => { sum[k] = sumT[k] = 0; });
    for (const p of near) { const u = p.t - t, g = Math.exp(-u * u / (2 * width * width)); w += g; wt += g * u; wtt += g * u * u; for (const k of ALL) { sum[k] += g * p[k]; sumT[k] += g * u * p[k]; } }
    const det = w * wtt - wt * wt, o = {};
    for (const k of ALL) o[k] = det > 1e-3 * w * w ? (wtt * sum[k] - wt * sumT[k]) / det : sum[k] / w;
    return o;
  }
  function at(t) {
    const last = looks[looks.length - 1]; if (!last) return null;
    let i = looks.length - 1; while (i > 0 && looks[i].t > t) i--;
    if (looks[i].lost || last.t < t - 700) return null;            // gone, or no news for too long
    if (last.t >= t + 20 && !last.lost) { const fine = between(t, 38), calm = between(t, 90); return fine && { x: fine.x, y: fine.y, roll: fine.roll, d: calm.d, yaw: calm.yaw, pitch: calm.pitch }; }
    if (!run) return last.lost ? null : last;
    const h = clamp(t - run.t, 0, 160), far = h * Math.exp(-h / 240);
    return { x: run.x + run.vx * far, y: run.y + run.vy * far, d: run.d, roll: run.roll, yaw: run.yaw, pitch: run.pitch };
  }
  return { add, at, clear() { looks = []; run = null; } };
};
