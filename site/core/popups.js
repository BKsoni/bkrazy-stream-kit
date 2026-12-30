/* BKRazy · pop-ups — press a key, a card plays over whatever scene is on, then leaves by itself (config.js → popups).
   One file, two sides:
     scenes (starting, chatting, live, brb, ending): draw the card. Nothing to add in OBS, the kit's own sources show it.
     dock (control.html): every entry becomes the action "popup.<id>" (button, OBS hotkey trigger). Press again while it is up = hide it.
   Bus:  {type:'popup', id, on, line}
   Add one that looks like this: another block in config.popups. Add a new sort (a meme, say): one more entry in KINDS.
   KINDS.<kind> = { size: [w, h], html(d, line) }: draw it at that size; placing, scaling, sound and timing are done here.
   Card styles live in core/popups.css: animate only transform and opacity. */
(function () {
  const defs = (window.BK_CONFIG || {}).popups || {};
  const secs = d => Math.max(6, +d.seconds || 8);

  /* ================= dock ================= */
  function init({ send, notify = () => {} }) {
    let up = null, timer;                                        // the one that is on screen now
    const off = () => { clearTimeout(timer); up = null; notify(null); };
    async function toggle(id) {
      const d = defs[id]; if (!d) return;
      if (up === id) { send({ type: 'popup', id, on: false }); return off(); }
      if (window.BKFocus && BKFocus.held) await BKFocus.release(); // the close-up covers the scene, and so the card
      const lines = d.lines || [];
      send({ type: 'popup', id, on: true, line: Math.floor(Math.random() * lines.length) });   // picked here, so every scene shows the same one
      clearTimeout(timer); up = id; timer = setTimeout(off, secs(d) * 1000); notify(id);
    }
    Object.entries(defs).forEach(([id, d]) => BKActions.define('popup.' + id, { label: d.label || id, group: 'Pop-ups', run: () => toggle(id) }));
    return { toggle };
  }
  if (!window.BK) { window.BKPopups = { defs, init, get list() { return Object.entries(defs); } }; return; }

  /* ================= scenes ================= */
  const { h, esc, cfg, ROOT, VQ, orient } = BK;
  document.head.appendChild(h('link', { rel: 'stylesheet', href: `${ROOT}core/popups.css${VQ}` }));

  const LIKE = '<svg viewBox="0 0 24 24"><path d="M2 10.5h4.2V21H2zM8 21V10.2l4.6-7.7c1.7 0 2.9 1.4 2.6 3.1L14.6 9h5.1c1.5 0 2.6 1.4 2.2 2.9l-1.9 7.2A2.6 2.6 0 0 1 17.5 21z" fill="currentColor"/></svg>';
  const HAND = '<svg viewBox="0 0 24 24"><path d="M4 2l16 9.5-7 1.700L9.5 20z" fill="#fff" stroke="#0b0b10" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const KINDS = {
    /* a side quest that plays itself: like (+10 XP), subscribe (+50 XP), bell, level up */
    quest: {
      size: [800, 264],
      html(d, line) {
        const logo = cfg.brandAvatar ? `<img src="${ROOT + cfg.brandAvatar + VQ}" alt="">` : BK.logoMark(176);
        const px = [...Array(26).keys()].map(i => {              // pixel burst; fixed pattern, so OBS and previews match
          const a = i / 26 * 6.283 + (i % 3) * .2, r = 190 + (i * 53) % 230;
          return `<i style="--x:${Math.round(Math.cos(a) * r * 1.5)}px;--y:${Math.round(Math.sin(a) * r * .8)}px;--s:${10 + (i * 7) % 12}px;--c:${['#c6ff3d', '#fff', '#8b7bff', '#ff0033'][i % 4]}"></i>`;
        }).join('');
        const T = Object.assign({ tag: 'Side quest', done: 'Quest complete', like: 'Like', liked: 'Liked', sub: 'Subscribe', subbed: 'Subscribed', level: 'Level up!' }, d.words);
        return `<div class="pq-burst">${px}</div>
          <div class="pq-card"><i class="pq-grid"></i><i class="pq-shine"></i></div>
          <i class="pq-c a"></i><i class="pq-c b"></i>
          <div class="pq-logo"><i class="pq-ring"></i>${logo}<b>${esc(T.level)}</b></div>
          <div class="pq-body">
            <div class="pq-top"><span class="pq-tag"><b>${esc(T.tag)}</b><b>${esc(T.done)}</b></span><em>${esc(line || '')}</em></div>
            <div class="pq-title">${esc(d.title || 'Like + Subscribe')}</div>
            <div class="pq-row">
              <div class="pq-btn like"><span>${LIKE}${esc(T.like)}</span><span>${LIKE}${esc(T.liked)}</span></div>
              <div class="pq-btn sub"><span>${esc(T.sub)}</span><span>✓ ${esc(T.subbed)}</span></div>
              <div class="pq-btn bell"><span>${BK.icon('bell')}</span><span>${BK.icon('bell')}</span></div>
            </div>
            <div class="pq-xp"><span>${esc(d.handle || ((cfg.handles || [])[0] || {}).text || '')}</span><div><i></i></div><small>XP</small></div>
          </div>
          <b class="pq-gain g1">+10 XP</b><b class="pq-gain g2">+50 XP</b>
          <div class="pq-hand">${HAND}</div>`;
      },
    },
  };

  /* ---- where does it go? ----
     Try a grid of spots at a few sizes and take the one that covers least: never the face cam, the crosshair or a HUD piece
     if there is any way round it. Among equals, the closest to the scene's favourite spot. */
  const AVOID = [['#cam', 6], ['.hd-player', 3], ['.lv-challenge', 3], ['.lv-goal', 3], ['.bk-handles', 3], ['.lv-alert', 3], ['.bk-np:not([data-hidden="1"])', 3], ['.hd-chat', 2],
    ['.sc-top > *', 3], ['.sc-kicker', 2], ['.sc-title .ln > span', 3], ['.sc-panel', 3], ...(orient === 'h' ? ['.brb-load', '.brb-line', '.pause-menu li', '.end-next small', '.end-next strong'] : ['.sc-extra']).map(x => [x, 3]), ['.end-cta', 1], ['.end-cont', 1],
    ['.ch-title', 3], ['.ch-topic', 3], ['.ch-camtag', 3], ['.ch-prompt', 2], ['.ch-count', 2], ['#chat', .02]];
  function place([w, h0], big) {
    const stage = BK.$('#stage'), s0 = stage.getBoundingClientRect(), k = s0.width / BK.W || 1, live = document.documentElement.dataset.scene === 'live';
    const rect = el => { const r = el.getBoundingClientRect(); return { x: (r.left - s0.left) / k, y: (r.top - s0.top) / k, w: r.width / k, h: r.height / k }; };
    const walls = [];
    AVOID.forEach(([sel, cost]) => stage.querySelectorAll(sel).forEach(el => { const r = rect(el); if (r.w > 2 && r.h > 2 && getComputedStyle(el).visibility !== 'hidden') walls.push([r, cost]); }));
    const cw = w * big, ch = h0 * big; let want = { x: (BK.W - cw) / 2, y: BK.H * (orient === 'h' ? .7 : .6) };
    const chat = BK.$('#chat'), game = live && BK.$('#game');
    if (chat) { const r = rect(chat); want = { x: r.x + (r.w - cw) / 2, y: r.y + 56 }; }                       // over the oldest messages, the newest stay readable
    if (game) {
      const g = rect(game), duo = document.documentElement.dataset.layout === 'duo';
      walls.push(duo && orient === 'h' ? [g, 2] : [{ x: g.x + g.w / 2 - 130, y: g.y + g.h / 2 - 130, w: 260, h: 260 }, 4]);   // the crosshair
      want = orient === 'h' ? { x: BK.camSide === 'left' ? g.x + g.w - cw - 40 : g.x + 40, y: g.y + g.h - ch - 40 } : { x: (BK.W - cw) / 2, y: g.y + 40 };
    }
    let best = null;
    for (const f of [1, .9, .8, .7]) {
      const W = cw * f, H = ch * f, xs = [want.x + (cw - W) / 2, want.x], ys = [want.y, want.y + ch - H];
      for (let x = 32; x <= BK.W - W - 32; x += 24) xs.push(x);
      for (let y = 32; y <= BK.H - H - 32; y += 24) ys.push(y);
      for (const x of xs) for (const y of ys) {
        if (x < 24 || y < 24 || x + W > BK.W - 24 || y + H > BK.H - 24) continue;
        let c = Math.hypot(x + W / 2 - want.x - cw / 2, y + H / 2 - want.y - ch / 2) + (1 - f) * 2500;
        for (const [r, cost] of walls) {
          const ox = Math.min(x + W, r.x + r.w + 16) - Math.max(x, r.x - 16), oy = Math.min(y + H, r.y + r.h + 16) - Math.max(y, r.y - 16);
          if (ox > 0 && oy > 0) c += cost * (1500 + ox * oy / 10);
        }
        if (!best || c < best.c) best = { c, x, y, f };
      }
    }
    return best || { x: want.x, y: want.y, f: 1 };
  }

  /* All kit scenes loaded in OBS get the message, but OBS only sends the sound of the one on air. So only that one may play it. */
  let onAir = null;
  addEventListener('obsSourceActiveChanged', e => { onAir = !!(e.detail && e.detail.active); });
  const canHear = () => onAir == null ? document.visibilityState === 'visible' : onAir;

  let el = null, sound = null, until = 0, timers = [];
  function clear() { timers.forEach(clearTimeout); timers = []; if (el) el.remove(); el = null; until = 0; }
  function leave() {
    if (!el) return;
    timers.forEach(clearTimeout); until = Date.now() + 450; el.classList.add('out'); timers = [setTimeout(clear, 450)];
  }
  function hide() { if (sound) { try { BK.hitAudio(sound).pause(); } catch (_) {} } leave(); }
  function show(id, line) {
    const d = defs[id], kind = d && KINDS[d.kind || 'quest'], stage = BK.$('#stage'); if (!kind || !stage) return;
    clear();
    const [w, h0] = kind.size, big = (orient === 'h' ? .95 : 1.2) * (+d.size || 1), p = place(kind.size, big);
    el = h('div', { class: `bk-pop is-${d.kind || 'quest'}`, style: { left: p.x + 'px', top: p.y + 'px', width: w + 'px', height: h0 + 'px', transform: `scale(${big * p.f})` } },
      `<div class="bk-pop-in">${kind.html(d, (d.lines || [])[line] || '')}</div>`);
    stage.appendChild(el);
    sound = d.sound; if (sound && canHear()) BK.titleSound(sound);
    until = Date.now() + secs(d) * 1000; timers = [setTimeout(leave, secs(d) * 1000 - 450)];
  }
  BK.on(m => { if (m.type === 'popup') m.on ? show(m.id, m.line) : hide(); });

  addEventListener('DOMContentLoaded', () => {
    Object.values(defs).forEach(d => d.sound && BK.hitAudio(d.sound));                  // loaded ahead, so it is on time
    const id = new URLSearchParams(location.search).get('popup'), d = defs[id]; if (!d) return;
    let n = 0; const go = () => show(id, n++ % Math.max(1, (d.lines || []).length));     // ?popup=subscribe: preview in a browser, on repeat
    setTimeout(() => { go(); setInterval(go, secs(d) * 1000 + 2500); }, 1500);
  });
  /* left(): ms until the card is gone (live.html holds its alerts back that long) */
  window.BKPopups = { defs, show, hide, left: () => Math.max(0, until - Date.now()) };
})();
