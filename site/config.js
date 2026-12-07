/* ==========================================================================
   BKRazy Stream Kit — CONFIG
   This is the only file you normally need to edit.
   Anything here can also be overridden per OBS source with URL parameters,
   e.g.  scenes/live.html?theme=tactical&layout=classic&guides=1
   ========================================================================== */
window.BK_CONFIG = {
  channel: 'BKrazy',
  tagline: 'Gaming · Live',

  /* Default theme folder name in /themes  (sunset | tactical | core | your-own) */
  theme: 'core',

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
