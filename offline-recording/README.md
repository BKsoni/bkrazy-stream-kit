# BKRazy Offline Recording

Records your facecam (left) and game (right) side by side in one clean 3840x1080 video, for editing later.
It is separate from streaming: its own OBS profile and its own scene collection. This folder is not part of the live site.

## Switch between streaming and offline

1. Close OBS.
2. Double-click **Start Offline Recording.cmd** to record, or **Start Streaming.cmd** to stream.

Use these two files rather than the OBS menus. While OBS is in streaming mode, the BKRazy control panel keeps the replay buffer
running, which locks the Profile menu, and it adds its own voice filters to whichever mic it finds. The offline file opens OBS on
another port, where only the characters of the panel can connect: it then shows "Offline recording setup", and your mic modes and replay buffer stay out.

OBS remembers the last mode you used, so after an offline session open it with **Start Streaming.cmd** the first time.

## Import (only on a new PC, or to start again)

1. Download this folder. Back up `%APPDATA%\obs-studio` first.
2. In OBS: **Profile > Import**, and pick the folder `profile\BKRazy_Offline`.
3. **Scene Collection > Import**, add `BKRazy_Offline.json`, and click Import.
4. Close OBS and open it with **Start Offline Recording.cmd**.
5. If your Windows user is not `XRIG`, set **Settings > Output > Recording > Recording Path**. The folder must exist.

Then pick your devices once:

- **Webcam:** double-click *Webcam*, choose your camera (Kreo Owl Camera).
- **Mic:** **Settings > Audio > Mic/Auxiliary Audio**, choose your mic (Audio Array AM-C1). Do not leave it on Default: that can be the webcam's mic.
- **Backup screen:** double-click *Display Capture (backup)*, choose the monitor you play on.

## Pick the game

Nothing to do for most games: *Game Capture* takes whichever game is full screen.
If it picks the wrong window, double-click *Game Capture*, set Mode to **Capture specific window**, and choose the game.
If the game stays black, click the eye next to *Display Capture (backup)* to show it, and hide *Game Capture*. Hide the backup again afterwards.

## 30-second test

Start a game, press **Start Recording**, talk for 30 seconds, stop. Open the MP4 in `Videos\BKRazy-Offline`.

- [ ] **Size:** right-click the MP4 > Properties > Details shows 3840 x 1080 and about 60 frames per second.
- [ ] **Halves:** your face is only on the left, the game only on the right, nothing crosses the middle.
- [ ] **Audio:** in your editor there are 4 tracks: 1 = everything, 2 = only your voice, 3 = only game and desktop, 4 = your voice without a character voice (silent until the characters are built). No echo on track 1.
- [ ] **Dropped frames:** in OBS, **View > Stats** shows 0 (or close to 0) for frames missed and frames skipped.

Friends on voice chat are desktop sound, so they are on track 3. If you play on speakers instead of a headset, the mic hears the game too.

## What is inside

| Setting | Value |
|---|---|
| Canvas and output | 3840x1080, 60 FPS, no scaling |
| Video | AMD hardware H.264, CQP 19 |
| File | One Hybrid MP4. If OBS or the PC crashes, what was recorded so far should still open |
| Audio | 4 tracks, AAC. Track 1 is 320 kbps, tracks 2, 3 and 4 are 256. Keep track 1 the highest: Windows plays only one track, and with equal bitrates it picked track 3, so your voice seemed missing |
| Mic | Peak limiter on. *Offline - Noise cleanup* is there but off: noise is easier to remove later than to undo |

**Disk space:** expect very roughly 15 to 30 GB per hour, more in busy games. Check the free space before a long session.

**If 60 FPS drops frames:** first cap the game's frame rate a little below what it reaches. If that is not enough, set
**Settings > Output > Recording > Preset** to Speed. Last, set **Settings > Video > FPS** to 30.
