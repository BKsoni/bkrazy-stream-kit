/* BKRazy · face-focus looks. A look = one matching set: prop on your face + colours + backdrop + things in the air. core/focus.js draws one at random
   each time a mood starts; config.js → focus.moods.<mood>.looks says which ones are in the pool, and scenes/focus.html builds only the one that is on.
   Add one: an entry in LOOKS (art in units of 100 = the distance between your eyes, 0,0 = the middle between them), then its id in config.js.
     accent, hot = meter and glow colours, low → full · bg = [edge, middle] of the backdrop · back = rays | pixel | grid | dots | spot | shards | none (moods.css)
     air = things in the air, behind and in front of you · pop = shape of the burst · face = the prop · aura = [colour, colour] spinning stars behind your head
     under = extra art in the backdrop · tint = colour wash over the picture · over = extra art over the picture */
(function () {
  const rnd = (i, n) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const star = (n, a, b) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? b : a, t = i * Math.PI / n; return (Math.sin(t) * r).toFixed(1) + ' ' + (-Math.cos(t) * r).toFixed(1); }).join('L') + 'Z';
  const grad = (id, ...c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((k, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${k}"/>`).join('')}</linearGradient>`;
  const twinkle = (x, y, r, c = '') => `<g transform="translate(${x} ${y})"><path class="fc-spark ${c}" d="M0 ${-r}Q${r * .12} ${-r * .12} ${r} 0Q${r * .12} ${r * .12} 0 ${r}Q${-r * .12} ${r * .12} ${-r} 0Q${-r * .12} ${-r * .12} 0 ${-r}Z" fill="#fff"/></g>`;
  const drip = (x, y, c = '', fill = '#a8dcff', line = '#2f8be8') => `<g transform="translate(${x} ${y})"><path class="fc-drip ${c}" d="M0 0q13 20 0 29q-13 -9 0 -29z" fill="${fill}" stroke="${line}" stroke-width="3"/></g>`;
  /* how: fall | sway | rise | rain (moods.css), shape: s-…, edges: keep the middle clear for your face */
  const air = ({ how, shape = '', cols = ['#fff'], secs = [2.6, 4.8], text = '', edges, size }) => (n, seed) => many(n, k => {
    const i = k + seed;
    const p = edges ? (i % 2 ? rnd(i, 1) * 27 : 73 + rnd(i, 1) * 27) : rnd(i, 1) * 106 - 1, d = secs[0] + rnd(i, 2) * (secs[1] - secs[0]);
    return `<u class="${how} ${shape}" style="left:${p.toFixed(1)}%;--c:${cols[i % cols.length]};--dx:${Math.round(rnd(i, 4) * 240 - 120)}px;animation-duration:${d.toFixed(2)}s;animation-delay:-${(rnd(i, 3) * d).toFixed(2)}s${size ? `;scale:${(size[0] + rnd(i, 6) * (size[1] - size[0])).toFixed(2)}` : ''}">${text}</u>`;
  });
  const burst = (shape, cols, text = '') => ['', 'r'].map((s, k) => `<div class="fc-pop ${s}">${many(16, i => `<u class="${shape}" style="--c:${cols[i % cols.length]};--dx:${Math.round((k ? -1 : 1) * (60 + rnd(i, 5 + k) * 620))}px;--dy:${-Math.round(320 + rnd(i, 7 + k) * 720)}px;animation-delay:${(rnd(i, 9) * .12).toFixed(2)}s">${text}</u>`)}</div>`).join('');

  /* ---- props ---- */
  const LENS = 'M-110 -30L-12 -26Q-10 -26 -10 -22L-15 14Q-17 32 -36 34L-72 36Q-96 36 -101 14Z', LENS_R = 'M110 -30L12 -26Q10 -26 10 -22L15 14Q17 32 36 34L72 36Q96 36 101 14Z';
  const AVIATOR = `<defs><linearGradient id="fgL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#35e0ff"/><stop offset=".45" stop-color="#7a2bff"/><stop offset="1" stop-color="#ff2e93"/></linearGradient>${grad('fgG', '#fff3b0', '#ffc52e', '#d97a00')}<clipPath id="fgC"><path d="${LENS}"/><path d="${LENS_R}"/></clipPath></defs>
    <g class="fc-glasses"><path d="${LENS}${LENS_R}" fill="none" stroke="#ffc52e" stroke-opacity=".3" stroke-width="26" stroke-linejoin="round"/><path d="M-112 -28L-146 -20M112 -28L146 -20" stroke="url(#fgG)" stroke-width="13" stroke-linecap="round"/>
      <path d="M-16 -18Q0 -26 16 -18" fill="none" stroke="#ffc52e" stroke-width="11"/><path d="${LENS}${LENS_R}" fill="url(#fgL)" stroke="url(#fgG)" stroke-width="10" stroke-linejoin="round"/>
      <g clip-path="url(#fgC)"><path d="M-120 -40H120V-16H-120Z" fill="#fff" opacity=".22"/><path class="fc-shine" d="M-20 -50H12L-24 50H-56Z" fill="#fff" opacity=".6"/></g>${twinkle(-104, -34, 34)}${twinkle(96, 30, 26, 'b')}</g>`;

  const PIX = ['############################', '############################', '..#ww#w#####....#ww#w#####..', '..##ww#w####....##ww#w####..', '...##ww#w##......##ww#w##...', '....######........######....'];
  const pix = (ch, c) => `<path fill="${c}" d="${PIX.map((r, y) => [...r].map((k, x) => k === ch ? `M${x * 9 - 126} ${y * 10 - 28}h9.4v10.4h-9.4z` : '').join('')).join('')}"/>`;
  const THUG = `<g class="fc-glasses px"><g stroke="#7dff5a" stroke-width="9" stroke-linejoin="round" opacity=".55">${pix('#', '#7dff5a')}</g>${pix('#', '#08080c')}${pix('w', '#fff')}</g>`;

  const VISOR = 'M-140 -34Q0 -56 140 -34L130 12Q76 44 30 24Q0 4 -30 24Q-76 44 -130 12Z';
  const CYBER = `<defs>${grad('fvG', '#1a2348', '#05060f')}<clipPath id="fvC"><path d="${VISOR}"/></clipPath></defs><g class="fc-glasses"><path d="${VISOR}" fill="none" stroke="#35e0ff" stroke-opacity=".3" stroke-width="28" stroke-linejoin="round"/>
      <path d="M-134 -26L-168 -16V8L-132 8ZM134 -26L168 -16V8L132 8Z" fill="#2a3152" stroke="#b04bff" stroke-width="5" stroke-linejoin="round"/><path d="${VISOR}" fill="url(#fvG)"/>
      <g clip-path="url(#fvC)">${many(19, i => `<rect class="mv-eq" x="${i * 13.4 - 125}" y="${-32 + Math.abs(i - 9) * .5}" width="8" height="${46 + (i % 3) * 5 - Math.abs(i - 9) * 1.4}" rx="2" fill="${i % 2 ? '#35e0ff' : '#c06bff'}" style="animation-duration:${(.26 + rnd(i, 3) * .4).toFixed(2)}s;animation-delay:-${rnd(i, 8).toFixed(2)}s"/>`)}<path d="M-150 -60H150V-24Q0 -44 -150 -24Z" fill="#fff" opacity=".2"/><path class="fc-shine" d="M-10 -60H10L-20 60H-40Z" fill="#fff" opacity=".45"/></g>
      <path d="${VISOR}" fill="none" stroke="#35e0ff" stroke-width="8" stroke-linejoin="round"/></g>`;

  const STAR = star(5, 74, 41), STARIN = star(5, 56, 31);
  const STARS = `<defs>${grad('fsG', '#ff9be0', '#ff2e93', '#8a1bd1')}<clipPath id="fsC"><path transform="translate(-58 0)" d="${STARIN}"/><path transform="translate(58 0)" d="${STARIN}"/></clipPath></defs><g class="fc-glasses"><path d="M-104 -20L-146 -26M104 -20L146 -26M-18 -14Q0 -26 18 -14" fill="none" stroke="#ffe14d" stroke-width="12" stroke-linecap="round"/>
      ${[-58, 58].map(x => `<g transform="translate(${x} 0)"><path d="${STAR}" fill="#ffe14d" stroke="#fff7c2" stroke-width="7" stroke-linejoin="round"/><path d="${STARIN}" fill="url(#fsG)" stroke="#c9148a" stroke-width="3" stroke-linejoin="round"/></g>`).join('')}
      <g clip-path="url(#fsC)"><path class="fc-shine" d="M-20 -80H14L-30 80H-64Z" fill="#fff" opacity=".6"/></g>${twinkle(-92, -52, 30)}${twinkle(104, 34, 26, 'b')}${twinkle(16, -64, 20, 'b')}</g>`;

  const flame = (x, h, w, c, k) => `<path class="mv-lick ${k}" d="M${x - w} 0Q${x - w * 1.1} ${-h * .5} ${x - w * .1} ${-h}Q${x} ${-h * .62} ${x + w * .55} ${-h * .72}Q${x + w * 1.25} ${-h * .3} ${x + w} 0Z" fill="${c}"/>`;
  const FIRE = `<defs>${grad('ffG', '#ff3b1f', '#ff8a1f', '#ffe14d')}</defs><g class="fc-glasses"><g transform="translate(0 -20)">${[[-118, 62], [-88, 92], [-55, 76], [-24, 58], [24, 62], [56, 82], [90, 96], [120, 60]].map(([x, h], i) => flame(x, h, 21, '#ff4a1f', i % 2 ? 'b' : '')).join('')}${[[-104, 46], [-72, 60], [-36, 40], [38, 44], [74, 62], [106, 44]].map(([x, h], i) => flame(x, h, 15, '#ffc52e', i % 2 ? '' : 'b')).join('')}</g>
      <path d="M-114 -26L-146 -18M114 -26L146 -18" stroke="#1a0a06" stroke-width="14" stroke-linecap="round"/><path d="M-16 -16Q0 -24 16 -16" fill="none" stroke="#1a0a06" stroke-width="13"/><path d="${LENS}${LENS_R}" fill="url(#ffG)" stroke="#1a0a06" stroke-width="12" stroke-linejoin="round"/>
      <path d="M-92 -14L-66 -14L-82 22ZM30 -14L48 -14L34 22Z" fill="#fff" opacity=".45"/></g>`;

  const OCT = s => `M${s * 16} -18L${s * 32} -32H${s * 78}L${s * 98} -14V14L${s * 78} 32H${s * 34}L${s * 16} 16Z`;
  const KING = `<defs>${grad('fkG', '#fff6c2', '#ffc52e', '#c77700')}${grad('fkL', '#2a0b4d', '#a63bff')}<clipPath id="fkC"><path d="${OCT(-1)}${OCT(1)}"/></clipPath></defs>
    <g class="fc-glasses"><g transform="translate(0 -112) rotate(-5)"><path d="M-104 0L-122 -88L-66 -46L-40 -112L0 -56L40 -112L66 -46L122 -88L104 0Q0 22 -104 0Z" fill="url(#fkG)" stroke="#7a4300" stroke-width="5" stroke-linejoin="round"/><path d="M-103 -5Q0 17 103 -5L107 -25Q0 -3 -107 -25Z" fill="#c77700"/>
      ${[[-122, -90, '#35e0ff'], [-40, -114, '#ff2e93'], [40, -114, '#ff2e93'], [122, -90, '#35e0ff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="11" fill="${c}" stroke="#7a4300" stroke-width="4"/>`).join('')}<path d="M0 -44L17 -24L0 -4L-17 -24Z" fill="#ff2e55" stroke="#7a4300" stroke-width="4"/><path d="M-62 -26l11 12l-11 9l-11 -11zM62 -26l11 11l-11 11l-11 -12z" fill="#7dff5a" stroke="#7a4300" stroke-width="3"/>${twinkle(-70, -74, 24)}${twinkle(84, -66, 28, 'b')}</g>
      <path d="M-100 -12L-144 -18M100 -12L144 -18M-17 -12Q0 -24 17 -12" fill="none" stroke="url(#fkG)" stroke-width="10" stroke-linecap="round"/><path d="${OCT(-1)}${OCT(1)}" fill="url(#fkL)" stroke="#ffc52e" stroke-width="9" stroke-linejoin="round"/><g clip-path="url(#fkC)"><path class="fc-shine" d="M-20 -50H8L-24 50H-52Z" fill="#fff" opacity=".5"/></g></g>`;

  const tear = (s, id) => `<g transform="translate(${s * 50} 20)"><clipPath id="${id}"><path d="M-19 0Q0 12 19 0L${s > 0 ? '30 185H-8' : '8 185H-30'}Z"/></clipPath><ellipse cy="2" rx="27" ry="10" fill="#d9f1ff" stroke="#2f8be8" stroke-width="4"/>
    <g mask="url(#ftM)"><g clip-path="url(#${id})"><path d="M-40 -10H40V230H-40Z" fill="#7cc8ff"/><g class="fc-flow">${[-2, -1, 0, 1, 2, 3, 4].map(i => `<path d="M-40 ${i * 48}Q-20 ${i * 48 + 16} 0 ${i * 48}T40 ${i * 48}V${i * 48 + 15}Q20 ${i * 48 - 1} 0 ${i * 48 + 15}T-40 ${i * 48 + 15}Z" fill="#fff" opacity=".6"/>`).join('')}</g></g>
    <path d="M-19 0Q0 12 19 0L${s > 0 ? '30 185H-8' : '8 185H-30'}Z" fill="none" stroke="#2f8be8" stroke-width="5" stroke-linejoin="round"/></g>${drip(s * 44, 0)}${drip(s * 60, 0, 'b')}</g>`;
  const TEARS = `<defs><linearGradient id="ftG" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#fff"/><stop offset=".95" stop-color="#000"/></linearGradient><mask id="ftM" maskUnits="userSpaceOnUse" x="-60" y="-10" width="120" height="200"><rect x="-60" y="-10" width="120" height="190" fill="url(#ftG)"/></mask></defs>${tear(-1, 'ftA')}${tear(1, 'ftB')}`;

  const HRT = 'M0 50C-34 24 -54 4 -50 -20C-46 -44 -14 -46 0 -20C14 -46 46 -44 50 -20C54 4 34 24 0 50Z';
  const HEART = `<defs>${grad('fhG', '#ff8fb1', '#b3164f')}</defs><g class="fc-glasses"><path d="M-104 -18L-146 -24M104 -18L146 -24M-12 -12Q0 -20 12 -12" fill="none" stroke="#ffd0dd" stroke-width="10" stroke-linecap="round"/><g transform="translate(-58 0)"><path d="${HRT}" fill="url(#fhG)" fill-opacity=".9" stroke="#ffd0dd" stroke-width="9" stroke-linejoin="round"/><path d="M-32 -22Q-26 -34 -14 -30" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/></g>
      <g transform="translate(58 0)"><path d="${HRT}" fill="url(#fhG)" fill-opacity=".55" stroke="#ffd0dd" stroke-width="9" stroke-linejoin="round"/><path d="M0 -20L-9 -4L8 8L-6 22L3 50M8 8L30 2L47 -12M-9 -4L-30 4L-44 0M8 8L22 26M30 2L34 -20" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M8 8L30 2L22 26Z" fill="#1a0510" opacity=".6"/></g></g>${drip(-62, 52, 'slow', '#ffc2d4', '#b3164f')}${drip(66, 54, 'slow b', '#ffc2d4', '#b3164f')}`;

  const pup = s => `<g transform="translate(${s * 54} 2)"><ellipse rx="49" ry="52" fill="#fff" stroke="#2a1536" stroke-width="7"/><g class="mv-wob"><circle cy="5" r="40" fill="#3a1d5c"/><path d="M-36 14A38 38 0 0 0 36 14Q0 34 -36 14Z" fill="#9a63e0"/><circle cx="-13" cy="-11" r="15" fill="#fff"/><circle cx="16" cy="19" r="8" fill="#fff"/><circle cx="-14" cy="24" r="5" fill="#fff" opacity=".8"/></g><path d="M-45 24Q-20 40 0 33T45 24Q36 54 0 52T-45 24Z" fill="#a8dcff" opacity=".85"/>
      <path d="M${s * 40} -58Q${s * 6} -86 ${s * -34} -84" fill="none" stroke="#2a1536" stroke-width="13" stroke-linecap="round"/></g>`;
  const PUPPY = `<g class="fc-glasses">${pup(-1)}${pup(1)}<ellipse cx="-96" cy="74" rx="26" ry="13" fill="#ff7fa8" opacity=".55"/><ellipse cx="96" cy="74" rx="26" ry="13" fill="#ff7fa8" opacity=".55"/></g>${drip(-86, 44, 'slow')}${drip(88, 44, 'slow b')}`;

  const runny = s => `<g transform="scale(${s} 1)"><path d="M26 14Q50 26 78 12Q76 20 70 24Q72 70 67 118Q62 124 60 116Q62 66 58 27Q52 28 49 27Q50 90 44 162Q39 168 37 160Q42 84 39 25Q34 22 33 22Q32 50 29 74Q25 78 24 72Q27 40 26 14Z" fill="#0b0b0f" opacity=".86"/></g>`;
  const NOIR = `${runny(-1)}${runny(1)}<g class="fc-glasses"><g class="mv-violin"><g transform="translate(238 96) rotate(-38) scale(.72)"><path d="M-8 -150H8V-40H-8Z" fill="#1b1b1f"/><path d="M-13 -168Q0 -180 13 -168L9 -146H-9Z" fill="#3a3a40"/><path d="M0 -62C30 -64 40 -40 30 -22C22 -10 24 2 36 14C52 40 34 66 0 66C-34 66 -52 40 -36 14C-24 2 -22 -10 -30 -22C-40 -40 -30 -64 0 -62Z" fill="#8f8f98" stroke="#f1f1f1" stroke-width="5"/>
      <path d="M-17 -14Q-10 0 -17 16M17 -14Q10 0 17 16" fill="none" stroke="#17171b" stroke-width="4" stroke-linecap="round"/><path d="M-12 30H12L7 60H-7Z" fill="#17171b"/><path d="M-5 -150V34M0 -150V34M5 -150V34" stroke="#fff" stroke-width="1.6"/><path d="M-15 10H15" stroke="#f1f1f1" stroke-width="5"/><g class="mv-bow"><path d="M-96 20L104 -28" stroke="#f1f1f1" stroke-width="6" stroke-linecap="round"/><path d="M-94 28L102 -19" stroke="#c9c9d0" stroke-width="2.5"/></g></g></g></g>`;

  const ici = (x, y, h, w) => `<path d="M${x - w} ${y}L${x + w} ${y}L${x + w * .1} ${y + h}Z" fill="url(#fiG)" stroke="#8fd4f7" stroke-width="2.5" stroke-linejoin="round"/>`;
  const ICE = `<defs>${grad('fiG', '#ffffff', '#c8efff', '#6cc6f2')}${grad('fiL', '#eefaff', '#8fd4f7')}</defs><g class="fc-glasses">${[[-94, 24, 44, 8], [-76, 34, 82, 10], [-55, 40, 118, 11], [-34, 34, 66, 9], [30, 34, 58, 9], [50, 40, 100, 11], [73, 35, 130, 11], [94, 24, 52, 8]].map(a => ici(...a)).join('')}
      <path d="M-98 -8L-146 -16M98 -8L146 -16M-14 -6Q0 -18 14 -6" fill="none" stroke="#dff5ff" stroke-width="11" stroke-linecap="round"/>${[-56, 56].map(x => `<g transform="translate(${x} 0)"><circle r="43" fill="url(#fiL)" fill-opacity=".62" stroke="#e9f9ff" stroke-width="11"/><circle r="49" fill="none" stroke="#6cc6f2" stroke-width="3"/><path d="M0 -26V26M-22 -13L22 13M22 -13L-22 13M-7 -23L0 -16L7 -23M-7 23L0 16L7 23" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/></g>`).join('')}
      <path d="M-104 -34Q-80 -62 -56 -48Q-34 -62 -16 -36Q-56 -50 -104 -34ZM104 -34Q80 -62 56 -48Q34 -62 16 -36Q56 -50 104 -34Z" fill="#fff"/>${twinkle(-96, -30, 22)}${twinkle(94, 22, 20, 'b')}</g>`;

  const CONFETTI = ['#ffc52e', '#ff2e93', '#35e0ff', '#7dff5a', '#fff'];
  const wash = (a, b, c) => `linear-gradient(180deg, ${a}, ${b} 45%, ${c})`;
  const tongues = (n, h, c) => `<svg class="mv-flames" viewBox="0 0 1000 400" preserveAspectRatio="none"><path fill="${c}" d="M0 400V${400 - h * .5}${many(n, i => { const w = 1000 / n, x = i * w, k = h * (.65 + rnd(i, h) * .5); return `Q${x + w * .25} ${400 - h * .35} ${x + w * .42} ${(400 - k).toFixed(0)}Q${x + w * .72} ${400 - h * .4} ${x + w} ${400 - h * .42}`; })}V400Z"/></svg>`;

  const LOOKS = {
    /* hype */
    aura: { accent: '#ffc52e', hot: '#ff2e93', bg: ['#1a0428', '#5a0f6b'], back: 'rays', air: air({ how: 'fall', shape: 's-rect', cols: CONFETTI, edges: true }), pop: burst('s-rect', CONFETTI), face: AVIATOR, aura: ['#ffc52e', '#ff2e93'] },
    thug: { accent: '#7dff5a', hot: '#ffe14d', bg: ['#04140a', '#0d4a24'], back: 'pixel', air: air({ how: 'fall', shape: 's-bill', text: '$', edges: true, secs: [3, 5] }), pop: burst('s-px', ['#7dff5a', '#ffe14d', '#fff', '#2fae5b']), face: THUG, aura: ['#7dff5a', '#0d4a24'] },
    cyber: { accent: '#35e0ff', hot: '#c06bff', bg: ['#040818', '#1b1463'], back: 'grid', air: air({ how: 'rise', shape: 's-dash', cols: ['#35e0ff', '#c06bff', '#fff'], edges: true, secs: [1.1, 2.2] }), pop: burst('s-px', ['#35e0ff', '#c06bff', '#fff']), face: CYBER, aura: ['#35e0ff', '#7a2bff'] },
    star: { accent: '#ff5cc0', hot: '#ffe14d', bg: ['#2a0440', '#9b1277'], back: 'dots', air: air({ how: 'fall', shape: 's-star', cols: ['#ffe14d', '#ff9be0', '#fff', '#35e0ff'], edges: true, secs: [3, 5.2], size: [.5, 1.2] }), pop: burst('s-star', ['#ffe14d', '#ff9be0', '#fff']), face: STARS, aura: ['#ffe14d', '#ff5cc0'] },
    fire: { accent: '#ff9d2e', hot: '#ff3b1f', bg: ['#160302', '#6b1505'], back: 'rays', under: tongues(9, 330, '#b3200b') + tongues(11, 240, '#ff5a1f') + tongues(13, 150, '#ffc52e'), air: air({ how: 'rise', shape: 's-ember', secs: [1.6, 3.4], size: [.6, 1.8] }), pop: burst('s-ember', ['#ff9d2e']), face: FIRE, aura: ['#ff9d2e', '#ff3b1f'] },
    king: { accent: '#ffd34d', hot: '#c06bff', bg: ['#12032b', '#4b1691'], back: 'rays', air: air({ how: 'fall', shape: 's-coin', edges: true, secs: [2, 3.8], size: [.6, 1.1] }), pop: burst('s-coin', ['#ffc52e']), face: KING, aura: ['#ffd34d', '#8a3bff'] },
    /* sad */
    tears: { accent: '#8fc7ff', hot: '#3f7dff', bg: ['#0a1220', '#24364f'], back: 'rays', air: air({ how: 'rain', secs: [.7, 1.3] }), tint: wash('rgba(28,58,120,.42)', 'rgba(20,40,90,.16)', 'rgba(10,24,60,.5)'), face: TEARS },
    heartbreak: { accent: '#ff8fb1', hot: '#ff2e5f', bg: ['#1a0510', '#5c1433'], back: 'dots', air: air({ how: 'sway', shape: 's-heart', cols: ['#ff5c8a', '#b3164f', '#ffb3c8'], edges: true, secs: [5, 9], size: [.5, 1.1] }), tint: wash('rgba(110,14,54,.4)', 'rgba(90,16,50,.12)', 'rgba(50,4,28,.5)'), face: HEART },
    puppy: { accent: '#c9a6ff', hot: '#ff7fa8', bg: ['#1c1236', '#5a4391'], back: 'dots', air: air({ how: 'rise', shape: 's-bub', edges: true, secs: [4, 7], size: [.5, 1.3] }), tint: wash('rgba(90,60,160,.34)', 'rgba(90,60,160,.08)', 'rgba(50,26,100,.42)'), face: PUPPY },
    noir: { accent: '#e8e8ec', hot: '#9a9aa4', bg: ['#050506', '#3c3c42'], back: 'spot', air: air({ how: 'rain', secs: [.9, 1.6] }), tint: wash('rgba(20,20,24,.5)', 'rgba(40,40,46,.26)', 'rgba(8,8,10,.6)'), over: `<div class="mv-film">${[9, 31, 68, 88].map((x, i) => `<s style="left:${x}%;animation-delay:-${i * .43}s"></s>`).join('')}</div>`, face: NOIR },
    frozen: { accent: '#bfeaff', hot: '#4fb4f0', bg: ['#0c2a44', '#4d93bd'], back: 'shards', air: air({ how: 'sway', shape: 's-flake', secs: [3.4, 7], size: [.6, 2] }), tint: wash('rgba(150,215,255,.26)', 'rgba(120,190,240,.12)', 'rgba(30,90,140,.42)'), over: '<div class="mv-frost"></div>', face: ICE },
  };

  /* the pieces of one look, per layer: { mood } goes under the HUD, { face } follows your eyes */
  function build(id, back) {
    const L = LOOKS[id]; if (!L) return null;
    return back ? { mood: (L.under || '') + `<div class="mv-air">${L.air(22, 0)}</div>`, face: L.aura ? `<div class="fc-aura"><s></s><svg><path d="${star(14, 410, 250)}" fill="${L.aura[0]}" opacity=".55"/><path d="${star(9, 380, 230)}" fill="${L.aura[1]}" opacity=".4"/></svg></div>` : '' }
      : { mood: (L.tint ? `<div class="fc-tint" style="background:${L.tint}"></div>` : '') + (L.over || '') + `<div class="mv-air">${L.air(L.pop ? 20 : 12, 50)}</div>` + (L.pop ? `<div id="pop">${L.pop}</div>` : ''), face: `<svg>${L.face}</svg>` };
  }
  window.BKMoods = { LOOKS, build };
})();
