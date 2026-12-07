/* ==========================================================================
   NEW THEME TEMPLATE
   1. Copy this folder to  themes/<your-theme-name>/
   2. Change the name in registerTheme('...') to match the folder name
   3. Use it:  scenes/starting.html?theme=<your-theme-name>  (or set it in config.js)
   Everything below is optional — anything you leave out falls back to defaults.
   ========================================================================== */
BK.registerTheme('_template', {
  label: 'My Game',

  /* Colours + fonts. See core/kit.css :root for the full token list. */
  vars: {
    '--bg-1': '#101820', '--bg-2': '#1d2b38',
    '--accent': '#3ad1ff', '--accent-2': '#ffffff', '--accent-3': '#ff7ab6',
    '--on-accent': '#0a0f14',
    '--ink': '#ffffff', '--ink-dim': 'rgba(255,255,255,.65)',
    '--glass': 'rgba(10,15,20,.55)', '--glass-line': 'rgba(255,255,255,.15)',
    '--title-size': '214px',
  },

  /* Per-scene text. Use \n for the line break in titles. */
  copy: {
    starting: { kicker: 'Welcome in', title: 'Stream\nStarting', sub: 'Live in' },
    brb:      { kicker: 'Quick break', title: 'Be Right\nBack' },
    ending:   { kicker: 'Thanks for watching', title: 'Stream\nEnded', sub: 'Next stream' },
    live:     { tag: 'My Game' },
  },

  /* EASIEST OPTION: use AI-generated looping videos as backgrounds.
     Put MP4s in assets/video/ and list them here (paths from the kit root).
     A video replaces the procedural background below for that scene. */
  video: {
    // starting: 'assets/video/mygame-starting.mp4',
    // brb:      'assets/video/mygame-brb.mp4',
    // default:  'assets/video/mygame-loop.mp4',
  },

  /* CODE OPTION: draw an animated background. `root` is a 1080x1920 element. */
  background(root, { scene }) {
    root.innerHTML = `<div style="position:absolute;inset:0;background:
      radial-gradient(800px 800px at 50% 70%, color-mix(in srgb, var(--accent) 35%, transparent), transparent),
      linear-gradient(180deg, var(--bg-1), var(--bg-2))"></div>`;
    // return a cleanup function if you start timers/canvas loops
  },
});
