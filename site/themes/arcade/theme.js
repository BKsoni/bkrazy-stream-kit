/* Theme: ARCADE — the gamified HORIZONTAL (1920 × 1080) look.
   Neon grid floor, rotating rings, floating pixels, HUD corners. Game-UI wording on every scene.
   Used automatically whenever the kit runs horizontal (config.themeHorizontal). Not drawn for vertical. */
BK.registerTheme('arcade', {
  label: 'Arcade HUD',
  horizontal: true,
  vertical: false,
  vars: {
    '--bg-1': '#0a0a10', '--bg-2': '#17122c',
    '--accent': '#c6ff3d', '--accent-2': '#f4f1ea', '--accent-3': '#8b7bff',
    '--on-accent': '#0b0b10',
    '--ink': '#f4f1ea', '--ink-dim': 'rgba(244,241,234,.62)',
    '--glass': 'rgba(10,10,16,.62)', '--glass-strong': 'rgba(10,10,16,.88)', '--glass-line': 'rgba(244,241,234,.16)',
    '--logo-fill': '#f4f1ea', '--logo-ink': '#0b0b10',
    '--title-ink': '#f4f1ea', '--title-ink-2': '#c6ff3d',
    '--live': '#ff3b4e',
  },
  copy: {
    starting: { kicker: 'Stage 01  ·  Loading', title: 'Press\nStart', sub: 'Match loading — kick-off in' },
    brb:      { kicker: 'Game paused', title: 'Be Right\nBack' },
    ending:   { kicker: 'Thanks for playing', title: 'Level\nCleared', sub: 'Next stage unlocks' },
    live:     { tag: 'Online' },
    chatting: { kicker: 'Lobby open', title: 'Player\nLobby', chat: 'PARTY CHAT' },
  },
  /* same character, a different 3D pose per scene (see assets/brand/char3d-*.png) */
  avatar: {
    starting: 'assets/brand/char3d-controller.png',
    brb:      'assets/brand/char3d-thinking.png',
    ending:   'assets/brand/char3d-pointing.png',
  },

  background(root) {
    let px = '';
    // deterministic "random" so screenshots and OBS look the same every time
    for (let i = 0; i < 30; i++) {
      const r = n => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
      const size = 5 + Math.floor(r(1) * 8), col = r(2) > .55 ? 'var(--accent)' : r(2) > .25 ? 'var(--accent-3)' : '#ffffff';
      px += `<i style="left:${(r(3) * 100).toFixed(1)}%;width:${size}px;height:${size}px;background:${col};animation-duration:${(9 + r(4) * 14).toFixed(1)}s;animation-delay:-${(r(5) * 20).toFixed(1)}s"></i>`;
    }
    root.innerHTML = `
      <div class="ar-glow"></div>
      <div class="ar-rings"><i></i><i></i><i></i></div>
      <div class="ar-floor"></div>
      <div class="ar-px">${px}</div>
      <div class="ar-scan"></div>
      <div class="ar-vig"></div>
      <div class="ar-corner ar-tl"></div><div class="ar-corner ar-tr"></div><div class="ar-corner ar-bl"></div><div class="ar-corner ar-br"></div>`;
  },
});
