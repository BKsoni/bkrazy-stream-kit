/* Theme: SUNSET CITY — Miami-dusk open-world vibe (for GTA-style streams).
   Original artwork: procedural SVG, no game assets. Swap in an MP4 via `video`. */
BK.registerTheme('sunset', {
  label: 'Sunset City',
  vars: {
    '--bg-1': '#2a1650', '--bg-2': '#f08a8a',
    '--accent': '#ff4fa3', '--accent-2': '#ffd23f', '--accent-3': '#7b5cff',
    '--on-accent': '#1a0b24',
    '--ink': '#ffffff', '--ink-dim': 'rgba(255,240,250,.74)',
    '--glass': 'rgba(32,14,52,.46)', '--glass-strong': 'rgba(28,12,46,.82)', '--glass-line': 'rgba(255,255,255,.18)',
    '--font-display': "'Anton', Impact, sans-serif",
    '--title-size': '224px',
    '--logo-fill': '#ffffff', '--logo-ink': '#1a0b24',
    '--rim-left': '#ffd23f', '--rim-right': '#ff4fa3',
    '--avatar-face': '#2b1626', '--avatar-body-top': '#1d1430', '--avatar-body-bot': '#0a0612',
    '--shade-top': 'rgba(30,10,60,.30)', '--shade-bot': 'rgba(20,6,30,.55)',
    '--band-top': 'rgba(20,8,34,0)', '--band-bot': 'rgba(20,8,34,.55)',
  },
  copy: {
    starting: { kicker: 'Welcome to the city', title: 'Stream\nStarting', sub: 'Engines warming up — live in' },
    brb:      { kicker: 'Pit stop', title: 'Be Right\nBack' },
    ending:   { kicker: 'See you on the next run', title: 'Stream\nEnded', sub: 'Next ride' },
    live:     { tag: 'Sunset City' },
    chatting: { kicker: 'Before the drive', title: 'Chat\nTime', chat: 'LIVE CHAT' },
  },
  /* Optional AI-generated loops, e.g. { starting: 'assets/video/sunset-start.mp4', default: '...' } */
  video: null,

  /* HERO ARTWORK — your GTA-style character art. Shown full-screen on starting/brb/ending.
     Disable with ?art=0 (falls back to the procedural city + avatar). */
  art: {
    starting: { src: 'assets/art/sunset-hero.mp4', poster: 'assets/art/sunset-hero.jpg' },
    brb:      { poster: 'assets/art/sunset-brb.jpg', layout: 'low' },
    ending:   { poster: 'assets/art/sunset-ending.jpg', layout: 'low' },
  },
  /* light overlay motion on top of the artwork: drifting sun-dust + a slow light sweep */
  artFx(root, { scene }) {
    let dust = '';
    for (let i = 0; i < 34; i++) {
      const x = Math.random() * 1080, y = 700 + Math.random() * 1200, r = 1.5 + Math.random() * 3.5, d = 9 + Math.random() * 14;
      dust += `<circle class="ss-dust" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" style="animation-duration:calc(${d.toFixed(1)}s * var(--speed));animation-delay:-${(Math.random() * 20).toFixed(1)}s"/>`;
    }
    const fx = BK.h('div', { class: 'ss-artfx' }, `<svg viewBox="0 0 1080 1920" width="1080" height="1920" style="position:absolute;inset:0"><g fill="${scene === 'ending' ? '#cfd8ff' : '#fff3d6'}">${dust}</g></svg><i class="ss-sweep"></i>`);
    root.appendChild(fx);
  },

  background(root, { scene }) {
    const P = {
      starting: { sky: ['#2b1a5e', '#6b3fa0', '#d65aa0', '#ff9a76', '#ffd08a'], sunY: 1180, sun: ['#fff2b0', '#ffb06a', '#ff5f8f'], night: 0.15 },
      brb:      { sky: ['#1b1446', '#4a2a86', '#a8479a', '#ef6f86', '#ffa77a'], sunY: 1290, sun: ['#ffd79a', '#ff8a6a', '#e0457f'], night: 0.5 },
      ending:   { sky: ['#0c0a2a', '#22185a', '#4b2a7e', '#8a3c8c', '#c45784'], sunY: 1420, sun: ['#ffb4a0', '#ff6f8a', '#a83a86'], night: 1 },
    }[scene] || null;
    const p = P || { sky: ['#2b1a5e', '#6b3fa0', '#d65aa0', '#ff9a76', '#ffd08a'], sunY: 1180, sun: ['#fff2b0', '#ffb06a', '#ff5f8f'], night: .2 };
    const rnd = mulberry(scene.length * 997 + 7);

    // skyline buildings
    let bld = '', win = '';
    let x = -20;
    while (x < 1100) {
      const w = 40 + rnd() * 70, ht = 90 + rnd() * (rnd() > .8 ? 300 : 170);
      const y = 1300 - ht;
      bld += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${ht.toFixed(0)}"/>`;
      if (rnd() > .7) bld += `<rect x="${(x + w / 2 - 2).toFixed(0)}" y="${(y - 40).toFixed(0)}" width="4" height="40"/>`;
      for (let wy = y + 14; wy < 1290; wy += 18) for (let wx = x + 8; wx < x + w - 8; wx += 14) {
        if (rnd() < .16 + p.night * .2) win += `<rect class="ss-win" x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="6" height="8" style="animation-delay:${(rnd() * 8).toFixed(2)}s;animation-duration:${(4 + rnd() * 6).toFixed(1)}s"/>`;
      }
      x += w + 2 + rnd() * 10;
    }
    // water shimmer lines
    let shim = '';
    for (let i = 0; i < 26; i++) {
      const y = 1312 + i * 9 + rnd() * 4, w = 40 + rnd() * 160, xx = rnd() * 1080;
      shim += `<rect class="ss-shim" x="${xx.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="2.4" rx="1.2" style="animation-delay:${(rnd() * 5).toFixed(2)}s"/>`;
    }
    // stars (night)
    let stars = '';
    for (let i = 0; i < 70 * p.night; i++) stars += `<circle class="ss-star" cx="${(rnd() * 1080).toFixed(0)}" cy="${(rnd() * 800).toFixed(0)}" r="${(0.8 + rnd() * 1.8).toFixed(1)}" style="animation-delay:${(rnd() * 6).toFixed(1)}s"/>`;
    // bridge lights
    let cars = '';
    for (let i = 0; i < 9; i++) {
      const dir = i % 2 ? 1 : -1, d = 7 + rnd() * 6;
      cars += `<circle class="ss-car" r="2.6" cy="${dir > 0 ? 1336 : 1342}" cx="0" fill="${dir > 0 ? '#fff6d0' : '#ff4f6a'}"
                style="animation:${dir > 0 ? 'ssCarR' : 'ssCarL'} calc(${d.toFixed(1)}s * var(--speed)) linear ${(-rnd() * d).toFixed(1)}s infinite"/>`;
    }
    // dust particles
    let dust = '';
    for (let i = 0; i < 26; i++) dust += `<circle class="ss-dust" cx="${(rnd() * 1080).toFixed(0)}" cy="${(900 + rnd() * 1000).toFixed(0)}" r="${(1.5 + rnd() * 3).toFixed(1)}"
                style="animation-duration:calc(${(10 + rnd() * 14).toFixed(1)}s * var(--speed));animation-delay:-${(rnd() * 20).toFixed(1)}s"/>`;

    root.innerHTML = `
    <svg class="ss" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" width="1080" height="1920">
      <defs>
        <linearGradient id="ssSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${p.sky[0]}"/><stop offset=".3" stop-color="${p.sky[1]}"/>
          <stop offset=".52" stop-color="${p.sky[2]}"/><stop offset=".64" stop-color="${p.sky[3]}"/><stop offset=".7" stop-color="${p.sky[4]}"/>
        </linearGradient>
        <radialGradient id="ssSun" cx=".5" cy=".5" r=".5">
          <stop offset="0" stop-color="${p.sun[0]}"/><stop offset=".55" stop-color="${p.sun[1]}"/><stop offset="1" stop-color="${p.sun[2]}"/>
        </radialGradient>
        <radialGradient id="ssGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${p.sun[1]}" stop-opacity=".7"/><stop offset="1" stop-color="${p.sun[2]}" stop-opacity="0"/></radialGradient>
        <linearGradient id="ssWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[2]}"/><stop offset="1" stop-color="${p.sky[0]}"/></linearGradient>
        <linearGradient id="ssGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0d2e"/><stop offset="1" stop-color="#0a0514"/></linearGradient>
        <mask id="ssSunMask"><rect width="1080" height="1920" fill="#fff"/>
          ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="0" y="${p.sunY + 40 + i * 34}" width="1080" height="${4 + i * 3}" fill="#000"/>`).join('')}
        </mask>
        <filter id="ssBlur"><feGaussianBlur stdDeviation="18"/></filter>
      </defs>
      <rect width="1080" height="1920" fill="url(#ssSky)"/>
      <g fill="#fff">${stars}</g>
      ${p.night > .9 ? `<circle cx="860" cy="300" r="46" fill="#ffe9f2" opacity=".9"/><circle cx="880" cy="290" r="44" fill="${p.sky[0]}" opacity=".9"/>` : ''}
      <g class="ss-clouds" fill="#fff">
        <g class="ss-cloud" style="animation-duration:calc(90s * var(--speed))"><ellipse cx="200" cy="470" rx="260" ry="26" opacity=".22"/><ellipse cx="330" cy="455" rx="140" ry="18" opacity=".18"/></g>
        <g class="ss-cloud" style="animation-duration:calc(120s * var(--speed));animation-delay:-50s"><ellipse cx="760" cy="640" rx="300" ry="22" opacity=".2"/><ellipse cx="640" cy="626" rx="120" ry="14" opacity=".16"/></g>
        <g class="ss-cloud" style="animation-duration:calc(140s * var(--speed));animation-delay:-20s"><ellipse cx="420" cy="860" rx="340" ry="20" opacity=".16"/></g>
      </g>
      <circle class="ss-glow" cx="540" cy="${p.sunY}" r="520" fill="url(#ssGlow)"/>
      <circle class="ss-sun" cx="540" cy="${p.sunY}" r="300" fill="url(#ssSun)" mask="url(#ssSunMask)"/>
      <g fill="#24124a" opacity=".55" transform="translate(0 -40) scale(1 .9)" style="transform-origin:0 1300px">${bld.replace(/<rect/g, '<rect')}</g>
      <g fill="#170b30">${bld}</g>
      <g fill="#ffd98a">${win}</g>
      <rect y="1300" width="1080" height="260" fill="url(#ssWater)" opacity=".92"/>
      <ellipse cx="540" cy="1340" rx="300" ry="30" fill="${p.sun[0]}" opacity=".35" filter="url(#ssBlur)"/>
      <g fill="${p.sun[0]}">${shim}</g>
      <!-- causeway bridge -->
      <path d="M-20 1342 L1100 1336" stroke="#120826" stroke-width="10"/>
      ${[60, 240, 420, 600, 780, 960].map(px => `<rect x="${px}" y="1340" width="8" height="40" fill="#120826"/>`).join('')}
      <g>${cars}</g>
      <rect y="1560" width="1080" height="360" fill="url(#ssGround)"/>
      <path d="M0 1560 Q 540 1530 1080 1560" fill="none" stroke="${p.sky[3]}" stroke-opacity=".35" stroke-width="3"/>
      ${palm(70, 1920, 1.25, -6, 'ssPalmA')}
      ${palm(-30, 1920, .95, 4, 'ssPalmB')}
      ${palm(1010, 1920, 1.15, 5, 'ssPalmC')}
      ${palm(1110, 1920, .85, -3, 'ssPalmD')}
      <g fill="#fff">${dust}</g>
    </svg>`;

    function palm(bx, by, s, lean, id) {
      const top = { x: bx + lean * 22 * s, y: by - 820 * s };
      const trunk = `M${bx - 16 * s} ${by} Q ${bx + lean * 30 * s} ${by - 420 * s} ${top.x - 6 * s} ${top.y} L ${top.x + 6 * s} ${top.y} Q ${bx + lean * 30 * s + 22 * s} ${by - 420 * s} ${bx + 16 * s} ${by} Z`;
      let fr = '';
      const angs = [-170, -140, -112, -80, -52, -24, 8, 36];
      angs.forEach((a, i) => {
        const L = (230 + (i % 3) * 40) * s, rad = a * Math.PI / 180;
        const ex = top.x + Math.cos(rad) * L, ey = top.y + Math.sin(rad) * L * .55 + L * .55;
        const cx = top.x + Math.cos(rad) * L * .55, cy = top.y + Math.sin(rad) * L * .55 - 40 * s;
        const wdt = 26 * s;
        fr += `<path d="M${top.x} ${top.y} Q ${cx} ${cy - wdt} ${ex} ${ey} Q ${cx} ${cy + wdt} ${top.x} ${top.y + 6 * s} Z"/>`;
      });
      return `<g class="ss-palm" style="transform-origin:${bx}px ${by}px;animation-duration:calc(${(7 + s * 3).toFixed(1)}s * var(--speed))" fill="#0d0619">
        <path d="${trunk}"/>${fr}</g>`;
    }
    function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  },
});
