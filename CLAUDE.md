# BKRazy Stream Kit — instructions for AI maintainers

This repo is a vertical (1080x1920) OBS Browser Source kit for the YouTube gamer BKrazy. `site/` is the whole website;
GitHub Actions validates it and publishes it to GitHub Pages on every push to `main`. OBS loads it from that single URL
and reloads itself after each deploy, so anything you merge goes live on stream within about a minute.

## Where things live
- `site/config.js` — the one file for everyday changes: channel name, handles, countdown, next stream text, BRB lines,
  default theme, live layout, goal and challenge text, widget switches.
- `site/themes/<name>/` — a theme (theme.js + theme.css). Copy `themes/_template` to add one; never edit `core/` for a new theme.
- `site/core/kit.js`, `kit.css` — the engine shared by every scene. Change only when a request cannot be done in config or a theme.
- `site/scenes/*.html` — starting, live, brb, ending. `site/control.html` — the live control panel (OBS dock).
- `site/music/playlist.json` — playlists and per-scene music presets; MP3s go in `site/music/<folder>/`. `site/core/music.js` is the engine behind `?scene=music`. Only add tracks the streamer has rights to (NCS with credit, StreamBeats, YouTube Audio Library, own or licensed music); never add commercial songs.
- `site/assets/` — art, avatar, brand images. Replace images by adding a NEW file name and pointing the theme at it.
- `scripts/validate.py` (run it before finishing) and `scripts/build.py` (deploy step; do not edit casually).

## Rules
1. After any change run `python3 scripts/validate.py`; it must print 0 errors.
2. Keep the canvas 1080x1920; the live scene must stay transparent (it sits over the game and face cam).
3. Keep each asset under 15 MB; prefer JPG/WebP and short MP4 loops.
4. Do not commit secrets, and never put real passwords or stream keys in any file.
5. Put changes on a branch and open a pull request; do not push straight to `main`.
6. Keep the OBS URL scheme stable: `/?scene=starting|live|brb|ending|music` and `/control.html`. OBS sources depend on it.
7. Describe the change in the PR in one or two plain sentences (a streamer, not an engineer, will read it).
