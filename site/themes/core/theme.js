/* Theme: CORE — BKRazy house style. Clean, editorial, Lemon8-like.
   Use for any game without its own theme. Also the fallback theme. */
BK.registerTheme('core', {
  label: 'BKRazy Core',
  vars: {
    '--bg-1': '#101012', '--bg-2': '#17171a',
    '--accent': '#c6ff3d', '--accent-2': '#f4f1ea', '--accent-3': '#8b7bff',
    '--on-accent': '#101012',
    '--ink': '#f4f1ea', '--ink-dim': 'rgba(244,241,234,.6)',
    '--glass': 'rgba(16,16,18,.55)', '--glass-strong': 'rgba(16,16,18,.86)', '--glass-line': 'rgba(244,241,234,.14)',
    '--title-size': '224px',
    '--logo-fill': '#f4f1ea', '--logo-ink': '#101012',
    '--rim-left': '#8b7bff', '--rim-right': '#c6ff3d',
    '--avatar-face': '#211d22', '--avatar-body-top': '#1c1b22', '--avatar-body-bot': '#0c0c0e',
    '--shade-top': 'rgba(0,0,0,0)', '--shade-bot': 'rgba(10,10,12,.6)',
    '--band-top': 'rgba(16,16,18,0)', '--band-bot': 'rgba(16,16,18,.6)',
  },
  copy: {
    starting: { kicker: 'Live in a moment', title: 'Starting\nSoon', sub: 'Grab a snack — we go live in' },
    brb:      { kicker: 'Short break', title: 'Be Right\nBack' },
    ending:   { kicker: 'Thanks for hanging out', title: 'That’s a\nWrap', sub: 'Next stream' },
    live:     { tag: 'Live now' },
    chatting: { kicker: 'Warm-up', title: 'Chat\nTime', chat: 'LIVE CHAT' },
  },
  video: null,

  /* Hero artwork per scene — same character, different pose/outfit. ?art=0 to use the avatar instead. */
  art: {
    starting: { poster: 'assets/art/core-starting.jpg', layout: 'low' },
    brb:      { poster: 'assets/art/core-brb.jpg', layout: 'low' },
    ending:   { poster: 'assets/art/core-ending.jpg', layout: 'low' },
  },

  background(root, { scene }) {
    const word = (BK.cfg.channel || 'BKRAZY').toUpperCase();
    const row = Array(6).fill(word).join(' · ');
    root.innerHTML = `
      <div class="co-blob co-b1"></div><div class="co-blob co-b2"></div><div class="co-blob co-b3"></div>
      <div class="co-grid"></div>
      <div class="co-marquee" style="top:1010px"><span>${row} · ${row}</span></div>
      <div class="co-marquee co-rev" style="top:1290px"><span>${row} · ${row}</span></div>
      <div class="co-grain"></div>`;
  },
});
