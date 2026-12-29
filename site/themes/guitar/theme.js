/* Theme: GUITAR — the look of Guitar mode (config.js → moments.guitar), built for the chatting scene.
   Behind the cam: a concert stage (visible when the cam background is keyed out). Under the cam: a full electric guitar whose
   neck is a note highway. Between cam and chat: an acoustic. The chat box is the amp.
   Mic level arrives as {type:'level', v:0..1} from the control panel: every strum hits a note and builds the combo.
   Without it (OBS link off) the stage plays an idle show and no score is shown. */
(function () {
  const LANES = ['#38e06b', '#ff4757', '#ffd23f', '#3aa7ff', '#ff8a1f'];
  const NUT = 1040, BRIDGE = 132, SCALE = NUT - BRIDGE;              // 22 frets at real guitar spacing
  const fret = n => NUT - SCALE * (1 - Math.pow(2, -n / 12));
  const HIT = 366, LANE_Y = [-36, -18, 0, 18, 36];                   // where notes are played: just before the neck pickup

  function electric() {
    const half = x => 35 + (NUT - x) / (NUT - 330) * 11;             // the neck gets wider towards the body
    let frets = '', dots = '', strings = '', pickups = '', pegs = '';
    for (let n = 1; n <= 22; n++) { const x = fret(n), w = half(x); frets += `<path d="M${x.toFixed(1)} ${-w}V${w}"/>`; }
    [3, 5, 7, 9, 12, 15, 17, 19, 21].forEach(n => { const x = ((fret(n) + fret(n - 1)) / 2).toFixed(1); dots += n === 12 ? `<path d="M${x} -26l8 8-8 8-8-8zM${x} 10l8 8-8 8-8-8z"/>` : `<path d="M${x} -8l8 8-8 8-8-8z"/>`; });
    for (let i = 0; i < 6; i++) {
      const y0 = -32 + i * 12.8, y1 = -26 + i * 10.4, px = 1085 + i * 27, py = -36 + i * 1.5;
      strings += `<path class="gt-str" style="animation-duration:${(.05 + i * .008).toFixed(3)}s" d="M${BRIDGE} ${y0}L${NUT} ${y1}L${px} ${py + 14}" stroke-width="${(1.3 + (5 - i) * .35).toFixed(2)}"/>`;
      pegs += `<path d="M${px} ${py}v-18" stroke="#b9b3a8" stroke-width="5"/><ellipse cx="${px}" cy="${py - 24}" rx="8" ry="10" fill="url(#gtChrome)"/><circle cx="${px}" cy="${py + 14}" r="7" fill="url(#gtChrome)"/><circle cx="${px}" cy="${py + 14}" r="2.5" fill="#3a3632"/>`;
    }
    [[176, 0], [248, 0], [318, 0]].forEach(([x], k) => { pickups += `<g transform="translate(${x} 0)${k ? '' : ' rotate(7)'}"><rect x="-15" y="-46" width="30" height="92" rx="13" fill="#15100f" stroke="#ffffff22"/>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="0" cy="${-32 + i * 12.8}" r="4" fill="url(#gtChrome)"/>`).join('')}</g>`; });
    const body = 'M22 6C18 -84 70 -146 156 -148C214 -149 240 -122 286 -124C332 -126 372 -164 418 -164C446 -164 450 -140 430 -122C402 -98 374 -84 366 -40L366 42C374 66 396 80 414 96C432 114 420 136 394 132C352 126 318 106 280 110C240 114 214 148 150 148C72 146 24 92 22 6Z';
    return `<svg class="gt-elec" viewBox="0 -176 1280 352">
      <path d="${body}" fill="#000" opacity=".45" transform="translate(8 14)"/>
      <path d="${body}" fill="url(#gtBurst)"/>
      <path d="${body}" fill="none" stroke="#ffe2b0" stroke-width="3.5"/>
      <path d="M44 0C44 -74 92 -128 160 -128C120 -112 74 -70 62 0Z" fill="#fff" opacity=".28"/>
      <path d="M150 -70C196 -92 236 -92 290 -98C330 -102 356 -118 388 -138C376 -110 352 -84 346 -40L346 40C350 74 362 84 382 106C340 100 318 82 276 84C224 88 196 116 150 104C196 60 130 -20 150 -70Z" fill="#15100f" opacity=".93" stroke="#ffffff30" stroke-width="2"/>
      ${pickups}
      <rect x="96" y="-38" width="44" height="76" rx="6" fill="url(#gtChrome)" stroke="#0006"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="108" y="${-31 + i * 10.6}" width="26" height="8" rx="2" fill="#4a453f"/>`).join('')}
      ${[[196, 88], [240, 78], [282, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#f4f1ea" stroke="#0008" stroke-width="2"/><path d="M${x} ${y}l5 -9" stroke="#222" stroke-width="3"/>`).join('')}
      <!-- headstock, neck, fretboard -->
      <path d="M${NUT} -36L1062 -46C1090 -58 1230 -52 1262 -36C1282 -24 1268 0 1246 0C1222 2 1214 14 1190 24C1150 38 1090 42 ${NUT} 36Z" fill="url(#gtMaple)" stroke="#5d3514" stroke-width="2.5"/>
      <text x="1150" y="20" font-family="Anton" font-size="19" fill="#2a1408" text-anchor="middle" letter-spacing="2">BKRAZY</text>
      <path d="M330 -49L${NUT} -38V38L330 49Z" fill="url(#gtMaple)"/>
      <path d="M340 -45L${NUT} -35V35L340 45Z" fill="url(#gtRose)"/>
      <g stroke="url(#gtChromeV)" stroke-width="3">${frets}</g><g fill="#f7eeda">${dots}</g>
      <rect x="${NUT - 3}" y="-36" width="7" height="72" rx="2" fill="#f7eeda"/>
      ${pegs}
      <g stroke="#f3ead8" fill="none">${strings}</g>
      <!-- the strike zone + the notes that run down the neck -->
      <g class="gt-zone">${LANES.map((c, i) => `<circle cx="${HIT}" cy="${LANE_Y[i]}" r="10" fill="#120a0e" stroke="${c}" stroke-width="4"/>`).join('')}</g>
      <g class="gt-notes"></g>
    </svg>`;
  }

  function acoustic() {
    const body = 'M210 662C262 648 334 660 338 742C340 796 312 814 314 856C317 902 374 926 376 1016C378 1108 302 1152 210 1152C118 1152 42 1108 44 1016C46 926 103 902 106 856C108 814 80 796 82 742C86 660 158 648 210 662Z';
    const f = n => 116 + 890 * (1 - Math.pow(2, -n / 12)); let frets = '', dots = '', str = '';
    for (let n = 1; n <= 18; n++) frets += `<path d="M${187 - n * .25} ${f(n).toFixed(1)}H${233 + n * .25}"/>`;
    [3, 5, 7, 9, 12, 15].forEach(n => dots += `<circle cx="210" cy="${((f(n) + f(n - 1)) / 2).toFixed(1)}" r="5"/>`);
    for (let i = 0; i < 6; i++) str += `<path class="gt-str is-v" style="animation-duration:${(.05 + i * .008).toFixed(3)}s" d="M${193 + i * 6.8} 116L${187 + i * 9.2} 1006" stroke-width="${(2.6 - i * .28).toFixed(2)}"/>`;
    const peg = (x, y, s) => `<path d="M${x} ${y}h${s * 14}" stroke="#b9b3a8" stroke-width="5"/><ellipse cx="${x + s * 20}" cy="${y}" rx="9" ry="8" fill="url(#gtChrome)"/>`;
    return `<svg class="gt-aco" viewBox="0 0 420 1170">
      <path d="${body}" fill="url(#gtSpruce)" stroke="#3a1c0a" stroke-width="12"/><path d="${body}" fill="none" stroke="#f3dfb4" stroke-width="4"/>
      <circle cx="210" cy="836" r="62" fill="none" stroke="#8a4a18" stroke-width="9"/><circle cx="210" cy="836" r="52" fill="#160a05"/>
      <path d="M262 836C300 850 330 900 316 948C286 960 246 930 238 884Z" fill="#2a1009"/>
      <rect x="146" y="996" width="128" height="26" rx="8" fill="#2a1309"/><rect x="166" y="1002" width="88" height="5" fill="#f7eeda"/>
      ${[0, 1, 2].map(i => peg(178, 34 + i * 26, -1) + peg(242, 34 + i * 26, 1)).join('')}
      <path d="M176 116L170 16C184 4 200 14 210 8C220 14 236 4 250 16L244 116Z" fill="url(#gtMahog)" stroke="#f3dfb4" stroke-width="2.5"/>
      <path d="M210 34l9 14-9 14-9-14z" fill="#ffd23f"/>
      <path d="M186 116H234L240 782H180Z" fill="#241008"/><g stroke="url(#gtChrome)" stroke-width="3">${frets}</g><g fill="#f7eeda">${dots}</g>
      <rect x="184" y="112" width="52" height="7" rx="2" fill="#f7eeda"/><g stroke="#f1d9a6" fill="none">${str}</g></svg>`;
  }

  const DEFS = `<svg width="0" height="0" style="position:absolute"><defs>
    <radialGradient id="gtBurst" cx=".45" cy=".5" r=".62"><stop offset="0" stop-color="#ffc24a"/><stop offset=".45" stop-color="#ff7a1a"/><stop offset=".8" stop-color="#d1195b"/><stop offset="1" stop-color="#4a0a33"/></radialGradient>
    <linearGradient id="gtMaple" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c987"/><stop offset="1" stop-color="#b97833"/></linearGradient>
    <linearGradient id="gtRose" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2618"/><stop offset=".5" stop-color="#2c140c"/><stop offset="1" stop-color="#1b0b07"/></linearGradient>
    <linearGradient id="gtMahog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3418"/><stop offset="1" stop-color="#3a1409"/></linearGradient>
    <radialGradient id="gtSpruce" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#ffcf7d"/><stop offset=".6" stop-color="#e0862e"/><stop offset="1" stop-color="#6b2a0d"/></radialGradient>
    <linearGradient id="gtChrome" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#b9b3a8"/><stop offset="1" stop-color="#6d675f"/></linearGradient>
    <linearGradient id="gtChromeV" gradientUnits="userSpaceOnUse" x1="0" y1="-45" x2="0" y2="45"><stop offset="0" stop-color="#8d867b"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#8d867b"/></linearGradient>
  </defs></svg>`;

  const PICK = '<svg viewBox="0 0 40 44"><path d="M20 43C8 32 1 18 3 8C5 1 35 1 37 8C39 18 32 32 20 43Z" fill="currentColor"/></svg>';
  const NOTE = '<svg viewBox="0 0 40 44"><path d="M14 6L36 1V31A7 6 0 1 1 31 26V12L19 15V37A7 6 0 1 1 14 32Z" fill="currentColor"/></svg>';
  const rnd = (i, n) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };

  BK.registerTheme('guitar', {
    label: 'Guitar',
    horizontal: true,
    vars: {
      '--bg-1': '#0b0610', '--bg-2': '#2b0d2c',
      '--accent': '#ff9a2e', '--accent-2': '#fff1dc', '--accent-3': '#ff2e7e',
      '--on-accent': '#170a04',
      '--ink': '#fff6ea', '--ink-dim': 'rgba(255,246,234,.68)',
      '--glass': 'rgba(18,9,16,.74)', '--glass-strong': 'rgba(18,9,16,.92)', '--glass-line': 'rgba(255,194,120,.28)',
      '--logo-fill': '#fff6ea', '--logo-ink': '#0b0610',
      '--title-ink': '#fff6ea', '--title-ink-2': '#ff9a2e',
      '--shade-top': 'rgba(0,0,0,.2)', '--shade-bot': 'rgba(0,0,0,0)',
      '--live': '#ff3b4e',
    },
    copy: {
      starting: { kicker: 'Sound check', title: 'Tuning\nUp', sub: 'On stage in' },
      brb:      { kicker: 'Between songs', title: 'Be Right\nBack' },
      ending:   { kicker: 'Thanks for listening', title: 'Encore\nOver', sub: 'Next show' },
      live:     { tag: 'On stage' },
      chatting: { kicker: 'Bonus stage', title: 'Jam\nSession', chat: 'CROWD' },
    },

    background(root, { scene, kit }) {
      let bits = '';
      for (let i = 0; i < 22; i++) bits += `<i style="left:${(rnd(i, 3) * 100).toFixed(1)}%;width:${(16 + rnd(i, 1) * 20).toFixed(0)}px;color:${LANES[i % 5]};animation-duration:${(10 + rnd(i, 4) * 12).toFixed(1)}s;animation-delay:-${(rnd(i, 5) * 22).toFixed(1)}s">${i % 3 ? NOTE : PICK}</i>`;
      const amp = '<div class="gt-amp"><b></b><u><i></i><i></i><i></i><i></i></u></div>';
      const chat = scene === 'chatting';
      root.innerHTML = `${DEFS}<div class="gt-glow"></div><div class="gt-beams"><i></i><i></i><i></i><i></i><i></i></div><div class="gt-bits">${bits}</div>
        ${chat ? `<div class="gt-acobox">${acoustic()}</div><div class="gt-elecbox">${electric()}</div>
        <div class="gt-stage"><div class="gt-wall"><span>BKRAZY</span></div><div class="gt-beams"><i></i><i></i><i></i></div><div class="gt-stack l">${amp}${amp}</div><div class="gt-stack r">${amp}${amp}</div><div class="gt-deck"></div></div>` : ''}`;
      if (!chat) return;

      const notes = root.querySelector('.gt-notes'), hud = document.getElementById('momentHud'), cam = document.getElementById('cam');
      const NS = 'http://www.w3.org/2000/svg', timers = [], still = kit.flags.still;
      const RANK = [[0, 'WARM UP'], [10, 'NICE RIFF'], [20, 'SHREDDING'], [35, 'ROCKSTAR'], [60, 'LEGEND']];
      hud.innerHTML = `<div class="gt-hud"><div class="gt-mult">x1</div><div class="gt-mid"><b>JAM MODE</b><div class="gt-meter">${'<i></i>'.repeat(16)}</div></div><div class="gt-combo"><small>COMBO</small><b>0</b></div></div>`;
      const q = s => hud.querySelector(s), bars = [...hud.querySelectorAll('.gt-meter i')];
      let lane = 0, combo = 0, live = false, slow = 0, lastHit = 0, lastLevel = 0;

      function level(v) { root.style.setProperty('--lvl', v); cam.style.setProperty('--lvl', v); const n = Math.round(v * bars.length); bars.forEach((b, i) => b.classList.toggle('on', i < n)); }
      function paint() {
        const m = combo >= 30 ? 4 : combo >= 20 ? 3 : combo >= 10 ? 2 : 1;
        q('.gt-hud').classList.toggle('is-live', live); q('.gt-hud').classList.toggle('is-hot', m === 4); root.classList.toggle('gt-hot', m === 4);
        q('.gt-mult').textContent = 'x' + m; q('.gt-combo b').textContent = combo;
        q('.gt-mid b').textContent = live ? RANK.filter(r => combo >= r[0]).pop()[1] : 'JAM MODE';
      }
      function el(tag, attrs) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
      function burst(l) {
        const g = el('g', { transform: `translate(${HIT} ${LANE_Y[l]})`, color: LANES[l] });
        g.innerHTML = '<circle class="gt-ring" r="16"/>' + [0, 60, 120, 180, 240, 300].map(a => `<path class="gt-spark" d="M18 0H34" transform="rotate(${a})"/>`).join('');
        notes.appendChild(g); setTimeout(() => g.remove(), 460);
      }
      // a note leaves the headstock and slides down its lane to the strike zone
      function note(at) {
        const l = lane = (lane + 1 + Math.floor(Math.random() * 3)) % 5;
        const g = el('g', { class: 'gt-note', style: `--y0:${LANE_Y[l] * .7}px;--y1:${LANE_Y[l]}px;color:${LANES[l]}` + (at ? `;animation-play-state:paused;animation-delay:-${at}s` : '') });
        g.innerHTML = '<ellipse rx="16" ry="11" fill="currentColor"/><ellipse rx="16" ry="11" fill="none" stroke="#fff" stroke-width="3"/><ellipse rx="7" ry="5" fill="#fff"/>';
        notes.appendChild(g);
        if (!at) g.addEventListener('animationend', () => { g.remove(); if (!live) burst(l); });
      }
      function strum() {
        lastHit = Date.now(); combo++; burst(lane); if (combo % 3 === 0) burst((lane + 2) % 5); paint();
      }
      const off = kit.on(m => {
        if (m.type !== 'level') return;
        const v = +m.v || 0; if (!live) { live = true; paint(); }
        lastLevel = Date.now(); level(v);
        // a strum = the level jumps above its own recent average
        if (v > .22 && v > slow * 1.25 + .04 && Date.now() - lastHit > 140) strum();
        slow += (v - slow) * (v > slow ? .35 : .12);
      });
      timers.push(setInterval(() => note(), 560));
      timers.push(setInterval(() => {
        const now = Date.now();
        if (live && now - lastLevel > 3000) { live = false; combo = 0; paint(); }        // link gone: back to the idle show
        if (live && combo && now - lastHit > 5000) { combo = 0; paint(); }
        if (!live) level(+(.38 + .3 * Math.abs(Math.sin(now / 420)) * Math.abs(Math.sin(now / 1300))).toFixed(2));
      }, 120));
      if (still) { timers.forEach(clearInterval); [.3, .75, 1.2, 1.6, 2.0].forEach(note); level(.6); }
      paint();
      return () => { timers.forEach(clearInterval); off(); hud.innerHTML = ''; cam.style.removeProperty('--lvl'); root.style.removeProperty('--lvl'); root.classList.remove('gt-hot'); };
    },
  });
})();
