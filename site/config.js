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
  /* Horizontal look: arcade (neon HUD) | vice (sunset city) | studio (your room artwork) */
  themeHorizontal: 'arcade',

  /* Social handles, shown one at a time in a small chip. The first one is the main one and stays on screen longest.
     icon: youtube | instagram | discord | x | kick */
  handles: [
    { icon: 'youtube',   text: '@bkrazy.gaming' },
    { icon: 'instagram', text: '@bkrazy.gaming' },
    { icon: 'discord',   text: 'bkrazy.gaming' },
  ],
  /* Seconds. rest = live only: how long the chip stays closed (just the YouTube logo) between rounds. */
  handleTimes: { rest: 12, main: 8, other: 4 },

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
  /* Which side the face cam sits on: 'right' | 'left'. The control panel (Look tab) mirrors the whole HUD in one click. */
  camSide: 'right',
  /* Face cam size: 'small' | 'medium' | 'big'. Change it any time from the control panel (Look tab).
     small = the original size. Horizontal and vertical remember their own choice. */
  /* Face cam height: 'top' | 'center' | 'bottom'. Leave it out (null) to use each layout's own spot.
     Together with camSide this gives six spots. The Look tab has a mini screen to drag the cam around. */
  camV: null,
  camSize: 'medium',
  camSizeVertical: 'small',
  layoutsHorizontal: {
    /* gameplay fills the screen, HUD floats on top, cam docked in a corner */
    arcade: {
      cam:  { x: 1408, y: 660, w: 480, h: 270 },
      game: { x: 0, y: 0, w: 1920, h: 1080 },
      hud:  { player: { x: 32, y: 28, w: 430 }, quest: { x: 32, y: 162, w: 440 }, np: { x: 790, y: 28, w: 340 },
              alerts: { x: 560, y: 120, w: 800 }, band: { x: 1408, y: 944, w: 480 } },
    },
    /* esports broadcast: top bar, 16:9 game, right rail with cam, quest and room for chat */
    rail: {
      cam:  { x: 1440, y: 0, w: 480, h: 270 },
      game: { x: 0, y: 135, w: 1440, h: 810 },
      chat: { x: 1464, y: 470, w: 432, h: 578 },     // optional: a YouTube live-chat browser source
      hud:  { player: { x: 28, y: 12, w: 900 }, quest: { x: 1464, y: 294, w: 432 }, np: { x: 1060, y: 36, w: 340 },
              alerts: { x: 320, y: 160, w: 800 }, band: { x: 28, y: 990, w: 1384 } },
    },
    /* cinema: the game sits in a framed stage, HUD lives in the margins */
    cinema: {
      cam:  { x: 1336, y: 759, w: 400, h: 225 },
      game: { x: 160, y: 108, w: 1600, h: 900 },
      hud:  { player: { x: 44, y: 18, w: 430 }, quest: { x: 200, y: 790, w: 440 }, np: { x: 1420, y: 26, w: 340 },
              alerts: { x: 560, y: 160, w: 800 }, band: { x: 44, y: 1018, w: 980 } },
    },
    /* duo: cam and gameplay side by side — reactions, watch-alongs, chatting streams */
    duo: {
      cam:  { x: 60, y: 168, w: 880, h: 495 },
      game: { x: 980, y: 168, w: 880, h: 495 },
      hud:  { player: { x: 60, y: 40, w: 430 }, quest: { x: 60, y: 712, w: 880 }, np: { x: 1520, y: 40, w: 340 },
              alerts: { x: 980, y: 712, w: 880 }, band: { x: 60, y: 980, w: 1800 } },
    },
  },
  /* Horizontal character art (3D set). Each theme can pose it differently: see themes/<name>/theme.js */
  avatarHorizontal: 'assets/brand/char3d-controller.png',
  /* Starting-scene tips (horizontal) */
  tips: [
    'Like the stream  =  +10 XP',
    'Chat picks the next challenge  -  drop your idea',
    'Subscribe to level up the channel',
  ],

  /* ---------------- CHATTING SCENE  (?scene=chatting) ----------------
     The warm-up scene: big face cam + your live chat, used right after “Starting soon”.
     Put your camera in the CAM box and a YouTube live-chat browser source in the CHAT box
     (open chatting.html?guides=1 for the exact OBS numbers). */
  chat: {
    topic: 'Aaj kya khelenge? Chat batao',          // the topic card; change it live from the control panel
    camTag: 'PLAYER 1',
    chatHint: 'Say hi in chat',
    prompts: [                                       // rotate under the cam — ask something, get replies
      'Kahan se ho? Chat me batao',
      'Aaj ka challenge tum decide karo',
      'Pehli baar aaye ho? Say hi',
      'GTA 6 me sabse pehle kya karun?',
    ],
  },
  chatLayout: 'stack',
  chatLayouts: {                                     // vertical 1080 × 1920
    stack:  { cam: { x: 40, y: 410, w: 1000, h: 562 }, chat: { x: 40, y: 1190, w: 1000, h: 570 } },
    bigcam: { cam: { x: 40, y: 390, w: 1000, h: 750 }, chat: { x: 40, y: 1350, w: 1000, h: 410 } },
  },
  chatLayoutHorizontal: 'split',
  chatLayoutsHorizontal: {                           // horizontal 1920 × 1080
    split:  { cam: { x: 56, y: 214, w: 1152, h: 648 }, chat: { x: 1272, y: 214, w: 600, h: 776 } },
    bigcam: { cam: { x: 56, y: 170, w: 1280, h: 720 }, chat: { x: 1384, y: 170, w: 480, h: 740 } },
  },

  /* Live overlay widgets — true = visible on load. Toggle live from control.html */
  widgets: {
    topic: true,          // chatting: the topic card
    prompts: true,        // chatting: rotating questions under the cam
    identity:  true,   // small BKRazy tag on the cam
    live:      true,   // LIVE pill + uptime
    brackets:  true,   // thin HUD corner ticks on the cam
    seam:      true,   // accent line between cam and game
    band:      true,   // small chip with rotating handles (when space exists)
    goal:      false,  // follower/sub goal bar
    nowplaying: true,  // ♪ track chip (also gives viewers the music credit)
    challenge: false,  // persistent "Chat's Challenge" card
  },

  goal: { label: 'Subscriber goal', current: 740, target: 1000 },
  challenge: { title: "Chat's Challenge", text: 'Steal a rare car and modify it' },
  /* ---------------- MODES (one press in, one press back) ----------------
     A mode borrows one of your scenes and gives it another theme and text for a while. Each one gets a button at the top of
     the control panel and an OBS hotkey. Press: OBS cuts to that scene, already re-themed. Press again: back to where you were.
     Add one: copy the block, give it a new name, point `theme` at a folder in /themes.
       scene    = which kit scene it uses (the OBS scene holding that browser source is found by itself)
       obsScene = optional: the exact OBS scene name, if you want to force one
       music    = 'pause' stops the background music while the mode is on and resumes it after
       sound    = optional: a short sound that plays with its title (volume: control panel → Sound → Board)
       listen   = true: the scene reacts to your mic level (needs the OBS link)
       mic      = 'sing' switches the mic to its singing sound while the mode is on (see MIC below) */
  moments: {
    guitar: {
      label: 'Guitar mode', emoji: '🎸', scene: 'chatting', theme: 'guitar', music: 'pause', listen: true, mic: 'sing',
      sound: 'assets/sfx/guitar-hit.mp3',           // plays with the splash title
      splash: 'Guitar Mode',                         // big words while it switches
      camTag: 'LEAD GUITAR',
      topicTag: 'NOW',
      topic: 'Game paused. Guitar time!',
      chatHint: 'Request a song',
      prompts: [
        'Gaana request karo chat me',
        'Win ho ya loss, guitar toh bajega',
        'Rate this riff 1 to 10',
        'Guess the song, first one gets a shoutout',
      ],
    },
  },

  /* ---------------- MIC (needs the OBS link) ----------------
     Two sounds for your microphone, switched in the control panel → Sound → Mic, with a hotkey, or by a mode like guitar.
     Each line is an OBS filter, top to bottom: [name, OBS filter kind, settings]. Press Tune in the panel once per sound: it sets "Level" for your
     voice and room, and that beats the number here. Your own OBS filters are only switched off; "My own filters" brings them back.
       source = the exact OBS source name, or null to find it     auto = true: speaking is on by itself as soon as OBS links
       echo   = 0 to 1, singing only (the panel's slider overrides it)     taps = the repeats: how late, and how much quieter than you */
  mic: {
    source: null, auto: true, echo: 0.5,
    speak: [
      ['Noise cleanup', 'noise_suppress_filter_v2', { method: 'rnnoise' }],              // fan, keyboard, traffic
      ['Level', 'gain_filter', { db: 11 }],
      ['Quiet gaps', 'expander_filter', { presets: 'expander', ratio: 2, threshold: -46, attack_time: 2, release_time: 250, output_gain: 0, detector: 'RMS' }],
      ['Clarity', 'basic_eq_filter', { low: -1.5, mid: 0.5, high: 3 }],                  // less boom, more crisp
      ['Even volume', 'compressor_filter', { ratio: 4, threshold: -24, attack_time: 3, release_time: 150, output_gain: 8, sidechain_source: 'none' }],
      ['Peak guard', 'limiter_filter', { threshold: -4, release_time: 60 }],
    ],
    sing: [                                                                             // no noise cleanup and no gate: they eat the guitar
      ['Level', 'gain_filter', { db: 8 }],
      ['Clarity', 'basic_eq_filter', { low: 0, mid: 0, high: 2 }],
      ['Even volume', 'compressor_filter', { ratio: 2, threshold: -20, attack_time: 20, release_time: 250, output_gain: 4, sidechain_source: 'none' }],
      ['Peak guard', 'limiter_filter', { threshold: -3, release_time: 100 }],
    ],
    taps: [{ ms: 120, db: -11 }, { ms: 250, db: -16 }, { ms: 390, db: -22 }],
  },

  /* ---------------- OFFLINE RECORDING (Start Offline Recording.cmd) ----------------
     Names in the OBS scene collection that the characters use there (characters.json, CHARACTERS.md).
     delays = choices for showing cam and mic a little late, in ms, so the props sit still on a moving head */
  offline: { collection: 'BKRazy Offline', scene: 'Facecam + Game', cam: 'Webcam', mic: 'Mic', delays: [0, 200] },

  /* ---------------- POP-UPS (press a key, it plays and leaves by itself) ----------------
     Shows over whichever kit scene is on, clear of your cam, the crosshair and the HUD. Each one gets a button at the top of the
     control panel and an OBS hotkey. Press again while it is up to hide it. Add one: copy the block and give it a new name.
       seconds = how long it stays (6 or more)     size = 1 is normal, 0.8 smaller, 1.2 bigger
       lines   = one is picked at random each time  sound = volume is control panel → Sound → Board → Title sounds */
  popups: {
    subscribe: {
      label: 'Like + Subscribe', emoji: '👍',
      title: 'Like + Subscribe',
      lines: ['Ek like toh banta hai!', 'Subscribe karo, aura +1000', 'Free hai bhai, daba do!', 'Squad join karo!'],
      seconds: 8, size: 1,
      sound: 'assets/sfx/subscribe-quest.mp3',
    },
  },

  /* ---------------- FACE FOCUS (hold a key) ----------------
     While you hold the key your cam fills the screen, zoomed in on your face; let go and you are back in the game.
     Frame your face and pick the camera in the control panel (Live tab → Face focus). */
  focus: {
    label: 'Face focus', emoji: '🎯',
    zoom: 1.7,              // how close: 1 = whole cam. The panel's slider overrides these
    zoomVertical: 1.15,     // same, for a 1080 × 1920 canvas
    flyMs: 260,             // how fast the cam flies in
    meter: 'Tilt meter',    // fills while you hold, faster when you are loud
    levels: ['CALM', 'SALTY', 'TILTED', 'FULL TILT'],
    lines: ['WHIFFED!', 'BRO, WHAT?', 'AIM KAHAN HAI?', 'THAT WAS LAG', 'DON’T CLIP THAT', 'EK AUR CHANCE'],   // one at random, '' = none
    /* Moods: keep holding and scroll. Up = hype, down = sad, another notch = another burst. Let go and it all stops.
       Every time a mood starts it draws one track and one look at random; nothing comes back until the whole pool had its turn.
       music = loops that start at once, your playlist waits meanwhile (made for this kit, no copyright claims). bpm keeps the art on the beat.
       looks = prop + matching colours, backdrop and effects (drawn in core/moods.js), word = the big text behind you. Delete a line to drop it from the pool. */
    moodVolume: .6,
    moods: {
      hype: { wheel: 'up', label: 'Hype', meter: 'Hype meter', levels: ['NICE', 'HYPED', 'ON FIRE', 'GOD MODE'],
              music: [
                { src: 'assets/music/mood-hype.mp3', bpm: 140 },          // festival drop
                { src: 'assets/music/mood-hype-phonk.mp3', bpm: 130 },    // phonk, cowbell and 808
                { src: 'assets/music/mood-hype-dhol.mp3', bpm: 104 },     // bhangra, dhol and tumbi
                { src: 'assets/music/mood-hype-chip.mp3', bpm: 150 },     // 8-bit victory
                { src: 'assets/music/mood-hype-brass.mp3', bpm: 144 },    // stadium brass
              ],
              looks: [
                { id: 'aura', word: 'HYPE!' },            // gold shades, confetti
                { id: 'thug', word: 'THUG LIFE' },        // pixel shades, falling cash
                { id: 'cyber', word: 'GOD MODE' },        // LED visor, neon grid
                { id: 'star', word: 'SUPERSTAR' },        // star glasses, disco dots
                { id: 'fire', word: 'ON FIRE' },          // burning shades, flames
                { id: 'king', word: 'CHAMPION' },         // crown and gold shades, coins
              ],
              lines: ['CLUTCH!', 'CHICKEN DINNER!', 'EZ CLAP', 'KYA MAARA!', 'TOO GOOD!', 'AURA +1000'] },
      sad:  { wheel: 'down', label: 'Sad', meter: 'Pain meter', levels: ['OUCH', 'SAD', 'CRYING', 'EMOTIONAL DAMAGE'],
              music: [
                { src: 'assets/music/mood-sad.mp3', bpm: 62 },            // solo violin
                { src: 'assets/music/mood-sad-piano.mp3', bpm: 58 },      // piano in the rain
                { src: 'assets/music/mood-sad-flute.mp3', bpm: 60 },      // bamboo flute
                { src: 'assets/music/mood-sad-box.mp3', bpm: 84 },        // music box
              ],
              looks: [
                { id: 'tears', word: 'PAIN' },            // waterfall tears, rain
                { id: 'heartbreak', word: 'HEARTBREAK' }, // cracked heart glasses, broken hearts
                { id: 'puppy', word: 'PLEASE...' },       // huge puppy eyes, bubbles
                { id: 'noir', word: 'THE END' },          // runny mascara, tiny violin, old film
                { id: 'frozen', word: 'FROZEN' },         // iced-over glasses, snow
              ],
              lines: ['WHY ME?', 'SED LIFE', 'KYUN, BHAI?', 'SO CLOSE...', 'AURA -1000', 'GO NEXT...'] },
    },
  },

  /* Instant replay (control panel → Replay tab). OBS keeps the last few seconds in its Replay Buffer;
     set OBS → Settings → Output → Replay Buffer → Maximum Replay Time to at least `seconds`. */
  replay: {
    seconds: 30,            // 15 or 30: how much of the clip to show
    speed: 100,             // 100 = normal, 75, or 50 = slow-mo
    sound: true,            // play the clip's own audio
    titleSound: 'assets/sfx/replay-hit.mp3',   // plays when the INSTANT REPLAY title lands
    captions: ['WHAT A SHOT!', 'NO WAY!', 'CLUTCH!', 'INSANE!', 'BKRAZY MOMENT', 'RUN IT BACK!'],
  },
  /* Soundboard (control panel → Sound → Board). Add, rename and remove sounds there; they are stored inside OBS.
     The music dips to this share of its volume while a sound plays (1 = no dip). */
  soundboardDuck: 0.35,

  /* Title sounds (guitar mode, replay): starting volume 0 to 1. The slider in the control panel → Sound → Board overrides it. */
  titleSoundVolume: 0.7,
};
