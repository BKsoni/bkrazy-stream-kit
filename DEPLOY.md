# BKRazy Stream Kit: deploy once, OBS follows forever

```
edit (you or @claude)  →  git push / merge PR  →  GitHub Action validates + publishes  →  OBS scenes reload by themselves (~1 min)
```

Your site lives at one address: `https://<your-github-username>.github.io/bkrazy-stream-kit/`

## One-time setup (about 10 minutes)

1. **Create the repo and push** (install Git and the GitHub CLI `gh` first; run `gh auth login` once):
   ```
   cd bkrazy-stream-kit
   git init -b main
   git add .
   git commit -m "BKRazy stream kit"
   gh repo create bkrazy-stream-kit --public --source=. --push
   ```
   The repo must be public for free GitHub Pages. Nothing secret is in it.
2. **Turn on Pages from Actions:** repo → Settings → Pages → Source: **GitHub Actions**.
   (Or run: `gh api -X POST repos/{owner}/{repo}/pages -f build_type=workflow`.)
   The first deploy starts by itself. Watch it under the Actions tab; the green "deploy" job shows your URL.
3. **Optional: switch on the AI maintainer.** Get an Anthropic API key, then:
   ```
   gh secret set ANTHROPIC_API_KEY
   ```
   and install the Claude GitHub app on the repo: https://github.com/apps/claude

## OBS: set each source once

| OBS scene | Browser Source URL | Notes |
|---|---|---|
| Starting | `https://<you>.github.io/bkrazy-stream-kit/?scene=starting` | 1080 × 1920 |
| Live | `…/?scene=live` | topmost source; keep Refresh-when-active **off** |
| BRB | `…/?scene=brb` | |
| Ending | `…/?scene=ending` | |
| Music | `…/?scene=music` | 1 × 1, audio only, added to every scene (see Music below) |
| Control dock | `…/control.html` | OBS → Docks → Custom Browser Docks |

Open the site root in a browser for copy buttons for all five. Add options to any URL with `&`, e.g. `?scene=live&layout=classic`.
Because they all share one origin, the control dock can drive every scene live.

## Music (one source, controlled from the dock)

1. In OBS create **one** Browser Source named `BK Music`: URL `…/?scene=music`, width **1**, height **1**, tick **Control audio via OBS**, untick *Shutdown source when not visible*.
2. In every scene choose **Add Existing → BK Music** (it is the same source, so the music keeps playing across scene changes).
3. Open the control dock → **Music**: play/pause/skip, volume, playlists, per-scene presets ("Auto per scene" applies each scene's playlist and volume when it appears), and **Add a track by link** for instant additions without a deploy.
4. Put MP3 files in `site/music/<folder>/` and list them in `site/music/playlist.json` (see `site/music/README.md`). After a deploy the engine picks up the new list within a minute without interrupting the current track.
5. Tip: in OBS, add a **Compressor** filter to `BK Music` with the mic as the sidechain source so music ducks while you talk.

**Discover (automatic picks):** in the control panel's Music → *Discover music*, paste a free Jamendo client ID (devportal.jamendo.com) once, choose **Trending this week / month, New releases or Most played**, pick a category (Electronic, EDM, House, Lo-fi, Hip-hop, Indian, Gaming…) and tap **Show choices**, or hit **🎲 Surprise me** for a fresh random mix. Tap a track to play the list from there; **＋** saves a favourite to *My links*. "Commercial-safe only" hides non-commercial Creative Commons tracks. The credits button adds each track's licence and link. Jamendo is independent music, not chart hits, and attribution is required, so use Copy credits in your stream description.

**Control panel tabs:** 🎵 Music (player, playlists, presets, add by link, credits) · 🔎 Discover (browse and pick) · 🎛 Live (widgets, alerts, goal, challenge, countdown) · 🎨 Look (theme, layout). A mini player stays pinned at the top of every tab. In Discover, **Auto-surprise at Starting scene** loads a fresh trending mix (from the categories you tick) each time the Starting scene appears in OBS, at most once every 10 minutes.

**Licensing:** only play music you have rights to. YouTube scans live streams for third-party music and can mute or interrupt a stream, and a stream removed for copyright gives a strike. NCS tracks are fine on YouTube and Twitch if you credit them: the control panel's **Copy credits** button builds the description text for you.

## Guitar mode (one press in, one press back)

- **Button:** 🎸 Guitar mode at the top of the control dock, on every tab. Key `G` works while the dock has focus.
- **Hotkey while in-game:** OBS → Settings → Hotkeys → *BK Hotkeys* → Show "⚡ Guitar mode [mode.guitar]". Pick a free key, e.g. F10.
- It cuts to your chatting scene in the guitar look, pauses the background music, and takes you back when you press again. Text lives in `site/config.js` → `moments`.

## Like + Subscribe pop-up (one press)

- **Button:** 👍 Like + Subscribe at the top of the control dock, on every tab. Key `L` works while the dock has focus.
- **Hotkey while in-game:** OBS → Settings → Hotkeys → *BK Hotkeys* → Show "⚡ Like + Subscribe [popup.subscribe]". Pick a free key, e.g. F9. The dock has to be open and linked to OBS.
- It plays for 8 seconds and leaves by itself; press again to hide it early. It works on the starting, chatting, live, BRB and ending scenes, with no new OBS source.
- Text, length and size live in `site/config.js` → `popups`. Volume: dock → Sound → Board → Title sounds. See it in a browser: `/?scene=live&preview=1&popup=subscribe`.

## Face focus (hold a key)

Hold the key and your cam flies out of its corner into a full-screen close-up; let go and it flies back into the game. Game sound, mic and music carry on.

- **Try it:** hold 🎯 *Hold: Face focus* at the top of the control dock (or `F` while the dock has focus). The OBS scene `BK Face Focus` is created by itself once the OBS link is on; don't delete it.
- **Frame your face:** dock → Live → Face focus. Drag the picture so the green box sits on your face, and set the zoom.
- **Key while in-game (once per scene collection):** download `site/obs/bk-hold.lua` (link in the same place), add it in OBS → Tools → Scripts → ＋, then OBS → Settings → Hotkeys → search *BK Hold* → set *BK Hold: Face focus*. OBS does not report a key being let go, the script does. Don't bind *Show "⚡ Face focus"* for this.
- **Moods:** keep holding and scroll. Up = hype, down = sad. Each time a mood starts it draws one look and one track at random, and nothing repeats until the whole pool had its turn. A look is a matching set of prop, colours, backdrop and effects. Another notch up = another burst. Let go and everything stops; your playlist comes back.
  The wheel needs the Windows version of OBS and the current `bk-hold.lua`. If you added an older copy, replace the file and press ⟳ in the Scripts window; your key stays. The game also gets the scroll.
  No wheel? Bind *BK Hotkeys → Show "⚡ Face focus: Hype"* and *"… Sad"* to keys.
- **The pools** are the `looks` and `music` lists in `site/config.js` → `focus.moods`. Delete a line to drop it. See every look in a browser: open `/?scene=focus&preview=1&mood=hype` (or `sad`); add `&look=king` to stay on one.
- **Mood music** is `site/assets/music/mood-*.mp3`, written by `scripts/make_mood_music.py` from scratch. To use another track you have rights to, add the file and a line in the `music` list. It plays through the BK Music source.
- **Load:** only the look that is on exists in the page, and only the next tracks are kept in memory. The props follow your eyes with a small model that runs on your PC only while a mood is on, about 10 small looks a second.
- Text, zoom and the meter live in `site/config.js` → `focus`. It works on OBS's main canvas, not on the separate Aitum Vertical canvas.

## Daily use

- **Change text, schedule, handles, theme:** edit `site/config.js` on github.com (pencil icon) → Commit. About a minute later OBS updates.
- **Let AI do it:** on GitHub (web or phone) open an issue and write, for example,
  `@claude set next stream to Friday 9 PM IST and switch the theme to tactical`.
  Claude opens a pull request, the checks run, you tap **Merge**, and it deploys.
- **Roll back:** Actions tab → pick the last good run → Re-run, or `git revert <commit>` and push.
- **Mid-stream changes without deploying:** use the control dock (alerts, goal, challenge, theme).

## What each file does

| Path | Purpose |
|---|---|
| `site/` | The kit itself (this is what gets published) |
| `.github/workflows/deploy.yml` | Validate, then publish to GitHub Pages |
| `.github/workflows/claude.yml` | `@claude` AI maintainer |
| `scripts/validate.py` | Blocks deploys that would break OBS (bad config, missing art, oversized files) |
| `scripts/build.py` | Stamps every file with the commit id so OBS never shows stale code, writes `version.json` |
| `CLAUDE.md` | Rules the AI follows when it edits this repo |

## Notes

- Scenes check `version.json` every 60 s and reload when it changes. Turn off with `autoUpdate: false` in `config.js` or `&autoupdate=0` on a URL.
- Don't stream-test a half-finished change on your live channel; open the PR's branch locally or merge during BRB.
- A custom domain is optional: repo → Settings → Pages → Custom domain.

## Horizontal (1920 × 1080) streaming

The kit runs vertical (1080 × 1920) or horizontal (1920 × 1080). To switch, open the control dock, go to **Look → Screen orientation** and click **Horizontal** (or **Vertical**). Every scene reloads by itself.

After switching, set each OBS browser source to the matching size (1920 × 1080 or 1080 × 1920). **Auto** follows the size of the source, so one set of sources can serve both.

The default lives in `site/config.js` (`orientation: 'vertical' | 'horizontal' | 'auto'`). A `?orientation=h` (or `?o=v`) in a source URL overrides everything for that source only. Horizontal uses the **Arcade HUD** theme and two live layouts, `arcade` and `rail` (set `layoutHorizontal`); `?guides=1` prints exact OBS positions for the cam and game.

### Face cam side and horizontal looks

**Look → Face cam side** flips the whole overlay in one click, so the cam, the player card and the quest card swap sides. A source URL can pin it per source with `?cam=left`.

**Look → Face cam position** is a mini screen: drag the cam (or tap a spot, or use the arrow keys) to any of six spots, top / middle / bottom on the left or right. A source URL can pin it with `?cam=left&camv=top`, and `camV` in `config.js` sets the starting height. Duo only uses left and right.

**Look → Face cam size** picks Small, Medium or Big. Small is the original size; Medium (the default) and Big grow the cam and move the cards beside it. Horizontal and vertical remember their own choice, and `camSize` / `camSizeVertical` in `config.js` set the starting size. After changing it, open `live.html?guides=1` to see the new OBS crop numbers.

Horizontal live layouts: `arcade` (game full screen), `rail` (broadcast bars with a chat rail), `cinema` (framed stage), `duo` (cam and game side by side, for reactions and watch-alongs). Horizontal themes: **Arcade HUD**, **Vice Sunset**, **Studio** (the room artwork from the vertical scenes, rebuilt wide).

### Control panel: Sound tab

Music and Discover are one **Sound** tab. The now-playing card sits at the top (click the progress bar to jump inside a track), with transport and volume under it, then three views: **Playing** (the queue and “add a track by link”), **Find music** (Jamendo search, moods and categories) and **Per scene** (playlist and volume per OBS scene, plus auto-surprise).

Keyboard shortcuts while the dock has focus: space play/pause, ← → tracks, M mute, S new mix.

### Chatting scene (the warm-up)

`?scene=chatting` is the scene to run straight after “Starting soon”: a big face cam, your live chat beside it,
a topic card, rotating questions and the subscriber goal. In OBS add a Browser Source with that URL, then put your
camera in the CAM box and a live-chat source (YouTube popout or a chat widget) in the CHAT box — open the scene once
with `&guides=1` to read the exact positions and sizes.

The control panel has a **Chat** tab: layout (split / bigcam horizontal, stack / bigcam vertical), the topic card,
emoji reactions that float across the scene, and a “gameplay starts in” countdown. Live-scene layouts now live in the
**Live** tab, so each stage scene has its own.

### Browser source size (important)

Set each browser source's **Width** and **Height** in its Properties to match the orientation — 1920 × 1080 for
horizontal, 1080 × 1920 for vertical — and then use **Fit to screen** on the canvas. Dragging the source to the
right size on the canvas is not the same thing: the page still renders at the size in Properties and gets scaled.

If a source is the wrong size the control panel now says so, and the live overlay stays transparent either way.


## Instant replay (Replay tab)

Save the last 15 or 30 seconds with a hotkey while you play, then show it later with a cricket-style "Instant Replay" wipe.

1. **OBS → Settings → Output → Replay Buffer**: tick *Enable Replay Buffer* and set *Maximum Replay Time* to **30 s**.
2. **OBS → Tools → WebSocket Server Settings**: tick *Enable WebSocket server*, click *Show Connect Info*, copy the password.
3. In the dock, open **Replay → OBS link**, paste the password, **Connect**, then **Set up OBS scenes** (once). This creates
   the `BK Replay` scene (media source + `?scene=replay` overlay) and a hidden `BK Hotkeys` scene. Don't delete or show them.
4. **OBS → Settings → Hotkeys**:
   - *Replay Buffer → Save Replay* = your bookmark key (suggested: a free mouse side button, or **F9**).
   - *BK Hotkeys → Show "⚡ Play replay [replay.play]"* = your play key (suggested **F10**).

Press Save after a big moment; "Replay saved" pops on the live overlay. Only the latest replay is kept: saving again
replaces it. Press Play and it runs, then OBS cuts back to the scene you were on; press Play again later to show it again. Press Play again while a replay runs to stop it early (it snaps shut and cuts back right away). The Replay tab also sets 15 s / 30 s, slow-mo and clip sound.
Avoid **F12**: it's Steam's screenshot key, so in Steam games like PUBG it would also take a screenshot.
OBS hotkeys don't swallow the key, so the game receives it too; pick keys the game doesn't use.

New hotkey actions (a future soundboard, for example) are added in code with `BKActions.define(...)`; click
**Set up OBS scenes** again and they appear in `BK Hotkeys`, ready to bind.


## Soundboard (Sound → 🔊 Board)

Up to 10 of your own sounds, played through the **BK Music** source so they reach the stream (the music dips under them).

- **Add:** tap **＋ Add sound** and pick an audio file (mp3, wav, ogg, m4a; under 8 MB), or drop a file onto a pad.
- **Play:** tap a pad (or press its hotkey); tap or press again while it plays to stop it. With the dock focused, keys **1–9** play slots and **0** stops.
- **Edit:** **✎ Edit** to rename, set each sound's volume, 🎧 preview (only you hear it), ⇄ replace the file, or ✕ remove.
- **Hotkeys in-game:** with the OBS link connected (Replay tab), open **Hotkeys** on the Board and click **Add sound hotkeys
  to OBS** once. Then in OBS → Settings → Hotkeys → **BK Hotkeys** bind *Show "⚡ Sound 1 [sound.1]"* … and *Stop sounds*.
  Suggested: **Numpad 1–9** and **Numpad 0** = stop. Hotkeys follow the slot number, so swapping a sound needs no rebinding.
- Sounds are stored inside OBS's browser storage on this PC (not in the repo). To hear them yourself, set the BK Music
  source's Audio Monitoring to *Monitor and Output* (Audio Mixer → ⚙ → Advanced Audio Properties).


## Look tab: editing vertical or horizontal

The Look tab has an **Editing the look of** switch (Vertical / Horizontal). It decides which themes, layouts, face cam
controls and chat layouts you are changing, and it only affects scenes of that shape, so both of your OBS profiles keep
their own look. The panel stays exactly as you left it and remembers your choice.
