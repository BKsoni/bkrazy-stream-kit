/* Theme: VICE — horizontal (1920 × 1080). Sunset city skyline, hot pink + cyan, palm silhouettes.
   Pairs with GTA-style streams. Horizontal only; vertical scenes fall back to the core theme. */
BK.registerTheme('vice', {
  label: 'Vice Sunset',
  horizontal: true,
  vertical: false,
  vars: {
    '--bg-1': '#140a24', '--bg-2': '#2a1038',
    '--accent': '#ff4fa3', '--accent-2': '#ffd36e', '--accent-3': '#35e0ff',
    '--on-accent': '#1a0416',
    '--ink': '#fff3f8', '--ink-dim': 'rgba(255,243,248,.66)',
    '--glass': 'rgba(20,8,32,.62)', '--glass-strong': 'rgba(20,8,32,.88)', '--glass-line': 'rgba(255,214,236,.2)',
    '--logo-fill': '#fff3f8', '--logo-ink': '#1a0416',
    '--title-ink': '#fff3f8', '--title-ink-2': '#ff4fa3',
    '--live': '#ff3b4e',
  },
  copy: {
    starting: { kicker: 'Loading Vice City', title: 'Press\nStart', sub: 'Engine warming up — live in' },
    brb:      { kicker: 'Game paused', title: 'Be Right\nBack' },
    ending:   { kicker: 'Thanks for riding along', title: 'Mission\nPassed', sub: 'Next ride' },
    live:     { tag: 'Online' },
    chatting: { kicker: 'Engine idling', title: 'Chat\nTime', chat: 'RADIO CHAT' },
  },
  avatar: {
    starting: 'assets/brand/char3d-controller.png',
    brb:      'assets/brand/char3d-thinking.png',
    ending:   'assets/brand/char3d-pointing.png',
  },

  background(root) {
    root.innerHTML = `
      <img class="bk-bgvideo vc-photo" src="${BK.ROOT}assets/brand/banner-bg.jpg${BK.VQ}" alt="">
      <div class="vc-tint"></div>
      <div class="vc-sun"></div>
      <div class="vc-grid"></div>
      <div class="vc-stripes"><i></i><i></i><i></i><i></i></div>
      <div class="vc-scan"></div>`;
  },
});
