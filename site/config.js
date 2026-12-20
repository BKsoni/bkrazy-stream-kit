/* ==========================================================================
   BKRazy Stream Kit — CONFIG
   This is the only file you normally need to edit.
   Anything here can also be overridden per OBS source with URL parameters,
   e.g.  scenes/live.html?theme=tactical&layout=classic&guides=1
   ========================================================================== */
window.BK_CONFIG = {
  channel: 'BKrazy',
  tagline: 'Gaming · Live',

  /* ---------------- ORIENTATION ----------------
     'vertical'   = 1080 × 1920 (Shorts / vertical live)
     'horizontal' = 1920 × 1080 (regular landscape live)
     'auto'       = follows the shape of the OBS source
     The control panel (Look tab) has a one-click switch that overrides this for the OBS it runs in.
     In OBS, set the browser-source size to match: 1080×1920 or 1920×1080. */
  orientation: 'vertical',

  /* Default theme folder name in /themes  (sunset | tactical | core | your-own) — vertical only */
  theme: 'core',
  /* Horizontal look: the gamified HUD theme. */
  themeHorizontal: 'arcade',

  /* Social handles. icon: youtube | instagram | x | twitch | discord | kick */
  handles: [
    { icon: 'youtube',   text: '@bkrazyy' },
    { icon: 'instagram', text: '@bkrazy' },
    { icon: 'discord',   text: 'bkrazy' },
  ],

  /* Starting Soon countdown. Either minutes from page load,
     or a fixed clock time "HH:MM" (survives OBS source reloads). */
  countdownMinutes: 5,
  countdownUntil: null,            // e.g. '21:30'

  /* Ending scene */
  nextStream: 'Tomorrow · 9 PM IST',

  /* BRB scene rotating lines */
  brbLines: [
    'Grabbing a snack. Don’t steal my car.',
    'Stretch, hydrate, drop a follow.',
    'Back in a minute — chat, hold the fort.',
  ],

  /* Auto-update: scenes reload themselves ~1 minute after a new deploy. */
  autoUpdate: true,
  updateCheckSeconds: 60,

  /* Global animation speed multiplier (0.5 = slower, 2 = faster) */
  animSpeed: 1,

  /* Your illustrated avatar. Drop a transparent PNG/WebP here.
     If the file is missing, a built-in silhouette placeholder is used. */
  avatar: 'assets/avatar/avatar.png',

  /* Round channel logo (same as your YouTube profile picture). Shown in the live overlay's identity tag.
     Set to null to use the BK mark instead. */
  brandAvatar: 'assets/brand/youtube-profile-800.png',

  /* ---------------- MAIN LIVE LAYOUT ----------------
     All numbers are pixels on the 1080 × 1920 canvas.
     Open live.html?guides=1 to see these regions + exact OBS transform values. */
  layout: 'split',
  layouts: {
    /* 40 / 50 / 10 — big portrait cam, gameplay cropped from 16:9 */
    split:     { cam: { x: 0, y: 0,    w: 1080, h: 768 },  game: { x: 0, y: 768,  w: 1080, h: 960 } },
    /* uncropped 16:9 gameplay, taller cam */
    classic:   { cam: { x: 0, y: 0,    w: 1080, h: 1000 }, game: { x: 0, y: 1000, w: 1080, h: 608 } },
    /* gameplay first — shorter cam, tall cropped gameplay */
    gamefirst: { cam: { x: 0, y: 0,    w: 1080, h: 600 },  game: { x: 0, y: 600,  w: 1080, h: 1170 } },
  },

  /* ---------------- HORIZONTAL LIVE LAYOUT (1920 × 1080) ----------------
     cam / game = where the OBS sources go; hud = where the overlay pieces sit. Open live.html?o=h&guides=1 for exact numbers.
       arcade — gameplay fills the screen, HUD floats on top, cam in a bottom-right dock
       rail   — esports broadcast: top bar, 16:9 game, right rail with cam + quest, bottom ticker bar  */
  layoutHorizontal: 'arcade',
  layoutsHorizontal: {
    arcade: {
      cam:  { x: 1408, y: 660, w: 480, h: 270 },
      game: { x: 0, y: 0, w: 1920, h: 1080 },
      hud:  { player: { x: 32, y: 28 }, quest: { x: 32, y: 188, w: 520 }, np: { x: 790, y: 28 }, alerts: { x: 560, y: 132, w: 800 }, band: { x: 1408, y: 944, w: 480 } },
    },
    rail: {
      cam:  { x: 1440, y: 0, w: 480, h: 270 },
      game: { x: 0, y: 135, w: 1440, h: 810 },
      chat: { x: 1464, y: 470, w: 432, h: 578 },     // reserved for a YouTube-chat browser source (optional)
      hud:  { player: { x: 28, y: 8, w: 1000 }, quest: { x: 1464, y: 294, w: 432 }, np: { x: 1060, y: 36 }, alerts: { x: 320, y: 160, w: 800 }, band: { x: 28, y: 990, w: 1384 } },
    },
  },
  /* Horizontal character art (3D set). Scenes can pose it differently: see themes/arcade/theme.js */
  avatarHorizontal: 'assets/brand/char3d-controller.png',
  /* Starting-scene tips (horizontal) */
  tips: [
    'Like the stream  =  +10 XP',
    'Chat picks the next challenge  -  drop your idea',
    'Subscribe to level up the channel',
  ],

  /* Live overlay widgets — true = visible on load. Toggle live from control.html */
  widgets: {
    identity:  true,   // small BKRazy tag on the cam
    live:      true,   // LIVE pill + uptime
    brackets:  true,   // thin HUD corner ticks on the cam
    seam:      true,   // accent line between cam and game
    band:      true,   // bottom strip with rotating handles (when space exists)
    goal:      false,  // follower/sub goal bar
    nowplaying: true,  // ♪ track chip (also gives viewers the music credit)
    challenge: false,  // persistent "Chat's Challenge" card
  },

  goal: { label: 'Subscriber goal', current: 740, target: 1000 },
  challenge: { title: "Chat's Challenge", text: 'Steal a rare car and modify it' },
};
