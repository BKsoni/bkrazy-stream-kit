# BKRazy Stream Kit — instructions for AI maintainers

This repo is an OBS Browser Source kit, vertical (1080x1920) by default and horizontal (1920x1080) on request, for the YouTube gamer BKrazy. `site/` is the whole website;
GitHub Actions validates it and publishes it to GitHub Pages on every push to `main`. OBS loads it from that single URL
and reloads itself after each deploy, so anything you merge goes live on stream within about a minute.

## Where things live
- `site/config.js` — the one file for everyday changes: channel name, handles, countdown, next stream text, BRB lines,
  default theme, live layout, goal and challenge text, widget switches.
- `site/themes/<name>/` — a theme (theme.js + theme.css). Copy `themes/_template` to add one; never edit `core/` for a new theme.
- `site/core/kit.js`, `kit.css` — the engine shared by every scene. Change only when a request cannot be done in config or a theme.
- `site/scenes/*.html` — starting, chatting, live, brb, ending. `site/control.html` — the live control panel (OBS dock): four tabs (Sound, Chat, Live, Look): each stage scene owns its own layout picker; Sound holds the player plus three sub-views (queue, find, per scene) switched by `#subtabs`.
- `site/music/playlist.json` — playlists and per-scene music presets; MP3s go in `site/music/<folder>/`. `site/core/music.js` is the engine behind `?scene=music`. Only add tracks the streamer has rights to (NCS with credit, StreamBeats, YouTube Audio Library, own or licensed music); never add commercial songs.
- `site/assets/` — art, avatar, brand images. Replace images by adding a NEW file name and pointing the theme at it.
- `scripts/validate.py` (run it before finishing) and `scripts/build.py` (deploy step; do not edit casually).

- `site/core/obs.js` (OBS WebSocket client, dock only), `core/actions.js` (every triggerable action + the OBS hotkey bridge:
  add new hotkey features with `BKActions.define`, e.g. the soundboard), `core/replay.js` (instant replay), `scenes/replay.html`,
  `BK.socialChip` in `core/kit.js` draws the handles (one platform at a time, YouTube first; on live it rests as only the logo),
  `core/sfx.js` (soundboard: sounds in IndexedDB, played by the music source; slot actions `sound.1`…`sound.10`, `sound.stop`).
  The WebSocket password lives only in the dock's localStorage; never write it to a file.

- **Face focus** (`config.js` → `focus`): held key = cam flies to a full-screen close-up. `core/focus.js` (dock) builds the OBS scene "BK Face Focus" (the previous scene nested
  at the bottom so all audio carries on, backdrop, cam, HUD) and animates the cam with `BKOBS.batch(…, { perFrame: true })`; `scenes/focus.html` is the HUD and, with `&layer=back`, the backdrop.
  Moods (`focus.moods`, wheel while holding): `core/focus.js` sends `mood` / `face` / `mood-music` messages, `core/face.js` finds the eyes (vendored MediaPipe 0.10.21; do not update to 1.x, it sends
  usage metrics to Google) from tiny OBS screenshots, only while a mood is on. `core/focus.js` draws one look and one track per mood from shuffled pools
  (`looks`, `music` in config). A look = prop + colours + backdrop + particles, one entry in `core/moods.js` (styles in `core/moods.css`): animate only transform and opacity, and keep face art in units of 100 = eye distance.
  Music loops come from `scripts/make_mood_music.py`; give each its `bpm`.
  Another hold feature = `BKActions.define('hold.<name>', { hold: true, down, up, run })`; the OBS script picks it up by itself.

- **Modes** (`config.js` → `moments`, e.g. guitar): one press borrows a kit scene, gives it another theme and text, and cuts OBS there; the next press goes back.
  To add one: a config block plus a theme folder. The header button, the `mode.<id>` action and its OBS hotkey trigger appear by themselves. `core/moments.js` (dock)
  runs it (`start` / `stop` / `toggle`); `setMoment` in `core/kit.js` does the swap inside the scene; a scene reads `BK.moment` and gets `onMoment`.
  A theme places art around the chatting boxes with `--cam-x/y/w/h`, `--chat-x/y/w/h`, `--gap-x` (set on `#stage`) and can draw a HUD in `#momentHud`.
  `sound` is its title sound: `BK.titleSound(src)` plays one from any scene (replay uses it too). The files in `site/assets/sfx/` were synthesised for this kit, so no licence is needed.
  `listen: true` sends the mic level as `{type:'level', v}`. OBS cannot tell pages when a hotkey is released, so a hold-to-show mode needs a small OBS script to call start/stop.

- **Pop-ups** (`config.js` → `popups`, e.g. like + subscribe): one press plays a card over the kit scene that is on air, then it leaves by itself; the next press hides it early.
  To add one with the same look: a config block. The dock button, the `popup.<id>` action and its OBS hotkey trigger appear by themselves. A new sort of pop-up (memes, say) = one entry in `KINDS`
  in `core/popups.js` (size + html) with its styles in `core/popups.css`; placing clear of cam, crosshair and HUD, scaling, sound and timing are shared. Give a new HUD piece a line in `AVOID` there.
  `scripts/make_popup_sound.py` writes the like + subscribe sound; its beats match the CSS delays.

- **Mic modes** (`config.js` → `mic`): `speak` (default), `sing` (no noise suppression, echo) and `own` (the streamer's own filters). `core/mic.js` (dock) adds both filter sets to the mic in OBS
  and only switches them on and off; never delete or edit filters that do not start with `BK `. A mode asks for a mic sound with `mic: 'sing'` in its `moments` block and gets the old one back after.
  OBS has no echo filter: the echo is delayed copies of the mic in the scene "BK Mic Echo", which must stay muted whenever the mic is muted, absent from the scene, or not singing.
  High-volume OBS events: `BKOBS.subscribe(flags, who)`, one `who` per feature.

- **Characters** (`site/characters.json`, spec in `CHARACTERS.md`): roleplay characters with props and voice on one key. Read `CHARACTERS.md` before any work on them: it says what is still to build,
  and the two things a separate video project relies on (the character file and the character log of a recording). Raise `version` in the file with every change.
  **Only step 1 exists** (Aura Seth, offline setup only; `built` stays `false`). `core/characters.js` (dock) reads the cast, switches, and is the only user of `BKOffline`, the second OBS link (port 4466, `core/obs.js`);
  never let another feature use that link. `scenes/character.html` draws the props, `core/character-pose.js` works out where the head is. Measured on real recordings: without a cam delay the props slide on fast moves,
  with 0.2 s ("BK Cam Delay" scene, mic the same) they sit still; the delay never changes during a recording. Actions marked `offline: true` get triggers only in the offline collection.
  An `outfit` in `art.json` replaces the clothes: `core/clothes.js` (dock, with `core/clothes-worker.js`) finds clothes, hands, head and mic in the camera picture, `core/character-wear.js` paints the coat there, head, hands and mic stay in front.
  It needs the 0.2 s delay to sit right. Art = `assets/characters/<id>/art.json` plus pictures, the outfit from `scripts/make_character_outfit.py`, the props drawn by `scripts/make_character_props.py`; a character without art is not offered. No green, and no shadow beside the body. Never write the settings of a "BK Voice · " filter.
- **Offline recording** (`offline-recording/`, outside `site/`, never deployed): OBS profile + scene collection for 3840x1080 facecam + game recordings. No overlays there. Leave device ids blank (this repo is public).
  `Start Offline Recording.cmd` opens OBS on another WebSocket port on purpose, so the dock (mic modes, replay buffer) cannot connect and change that collection.
  Only the characters connect there (`core/characters.js`): see "The offline OBS setup" in `CHARACTERS.md`.

## Rules
1. After any change run `python3 scripts/validate.py`; it must print 0 errors.
2. Keep both canvases exact: 1080x1920 (vertical, the default) and 1920x1080 (horizontal, `config.orientation` or the control panel switch). The live scene must stay transparent in both (it sits over the game and face cam): never give `body`, `html` or `#stage` an opaque background for it — inside OBS (`html.bk-obs`, set when `window.obsstudio` exists) the kit forces them transparent, including when the source size does not match the canvas (`bk-windowed`). Horizontal-only CSS lives in `site/core/kit-h.css` under `html[data-orient="h"]`; horizontal themes (`arcade`, `vice`, `studio`) set `horizontal: true` and are skipped in vertical. `[data-camside="left"]` mirrors the live HUD: the rects are flipped in `scenes/live.html`, so new HUD pieces need a width in `layoutsHorizontal.<name>.hud` to mirror correctly.
3. Keep each asset under 15 MB; prefer JPG/WebP and short MP4 loops.
4. Do not commit secrets, and never put real passwords or stream keys in any file.
5. Put changes on a branch and open a pull request; do not push straight to `main`.
6. Keep the OBS URL scheme stable: `/?scene=starting|chatting|live|brb|ending|music|replay|focus|character` and `/control.html`. OBS sources depend on it.
7. Describe the change in the PR in one or two plain sentences (a streamer, not an engineer, will read it).
