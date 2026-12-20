/* Theme: STUDIO — horizontal (1920 × 1080). The same room artwork as the vertical scenes,
   rebuilt for a wide canvas: you on the right, headline and countdown on the left.
   Horizontal only; vertical scenes fall back to the core theme.  ?art=0 swaps the art for the 3D cutout. */
BK.registerTheme('studio', {
  label: 'Studio',
  horizontal: true,
  vertical: false,
  vars: {
    '--bg-1': '#0d0b14', '--bg-2': '#191428',
    '--accent': '#c6ff3d', '--accent-2': '#f4f1ea', '--accent-3': '#8b7bff',
    '--on-accent': '#101012',
    '--ink': '#f4f1ea', '--ink-dim': 'rgba(244,241,234,.66)',
    '--glass': 'rgba(13,11,20,.62)', '--glass-strong': 'rgba(13,11,20,.9)', '--glass-line': 'rgba(244,241,234,.16)',
    '--logo-fill': '#f4f1ea', '--logo-ink': '#101012',
    '--title-ink': '#f4f1ea', '--title-ink-2': '#c6ff3d',
    '--live': '#ff3b4e',
  },
  copy: {
    starting: { kicker: 'Setting up', title: 'Stream\nStarting', sub: 'Grab a seat — we go live in' },
    brb:      { kicker: 'Short break', title: 'Be Right\nBack' },
    ending:   { kicker: 'Thanks for hanging out', title: 'That’s a\nWrap', sub: 'Next stream' },
    live:     { tag: 'Live now' },
    chatting: { kicker: 'Before we start', title: 'Let\u2019s\nTalk', chat: 'LIVE CHAT' },
  },
  /* wide hero artwork per scene (built from the vertical art, same room, same character) */
  art: {
    starting: { poster: 'assets/art/studio-starting.jpg' },
    brb:      { poster: 'assets/art/studio-brb.jpg' },
    ending:   { poster: 'assets/art/studio-ending.jpg' },
  },
  /* used when the artwork is switched off with ?art=0 */
  avatar: {
    starting: 'assets/brand/char3d-controller.png',
    brb:      'assets/brand/char3d-thinking.png',
    ending:   'assets/brand/char3d-pointing.png',
  },

  background(root) {
    root.innerHTML = `<div class="st-glow"></div><div class="st-dots"></div><div class="st-grain"></div>`;
  },
});
