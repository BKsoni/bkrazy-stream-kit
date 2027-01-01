# Roleplay characters

**Status: agreed, not built yet.** While `built` is `false` in `site/characters.json`, this is the order to build. "I", "me" and "my" are the streamer.

One key press turns the streamer into a character: props on the face, name tag and voice change together. Another key brings the streamer back. It works on stream and in the "BKRazy Offline" recording scene.

## The contract with the video tools
A separate video project uses the same characters to plan scenes and to edit recordings. Two things connect it to this kit, and both sides follow them exactly:

1. **`site/characters.json`** is the only place where characters are defined. The video planner works from a copy of it. Never rename an `id` or a field. After any change raise `version` by 1, and tell the streamer to say "sync characters" in the video project.
2. **The character log**, described below. Its file name, fields and time rule must stay as they are, because the video editor reads it.

If one of these has to change, write it here first and say so plainly to the streamer, so the other side can follow.

## Step 1: a small test before the full build
Build only one character (Aura Seth) in the offline scene and let the streamer try it. Say plainly:
- Do the shades stay on my eyes when I turn and nod, or do they slide behind?
- Does the changed voice still match my lips? One clap on camera shows the delay.
Fix these two first. Only then build the rest.

## The characters
They are in `site/characters.json`: id, name, key, looks, voice and lines. The kit reads that file when it runs, so nothing about a character is repeated in `config.js` or hard-coded in `core/`. A new character is one entry there plus its art. `bk` is the streamer without props and with the normal voice, and its key always leads back to it.

Props must look like real objects with light and shadow, not flat cartoon stickers. Never cover my mouth, never put a mask or mouth on my face, and do not add BK logos to the props. I already wear glasses, so the shades must be big enough to cover them.

## How it should work
- F6, F7 and F8 are suggestions. Check first that they are free in OBS and do not disturb the games. If a key changes, change it in `site/characters.json`. F9 to F12 are already used by the kit.
- Define actions `character.bk`, `character.aura-seth`, `character.lagesh` with `BKActions.define`, plus `character.next`. They then get their OBS hotkey triggers by themselves. Add buttons to the control panel that show who is on now.
- A change takes under half a second, with a quick flash that hides the swap. Pressing the same key twice must change nothing. Very fast presses must end on the last key pressed.
- Props go on a transparent browser source directly above the cam, for example `/?scene=character`. Keep all existing URLs as they are. Place the props with the eye tracking in `core/face.js` and the crop, scale and mirror maths in `core/focus.js`. Hide the props smoothly when my face is not found.
- `BKFace.start` allows one user at a time: starting it again stops the earlier one. Face focus and characters must share it, and character tracking must come back after I let go of the face focus key. While a face focus mood is on, show the mood's prop and not both.
- Tracking looks at about 10 pictures per second, so props can trail my head. Smooth and predict the movement. If that is not enough, test a small fixed delay on the cam with the mic delayed by the same amount. Check whether OBS screenshots already include the cam's own filters, because then a delay filter on the cam itself would not help. Never change a delay in the middle of a stream or recording.
- If OBS restarts or the dock reloads, go back to BK with my normal voice.

## Voice
- Use one OBS audio plugin filter per character on my mic, placed after noise cleanup. Switching only turns these filters on or off. My first choice is the free edition of Graillon 3 by Auburn Sounds: it has pitch shift and formant shift, and comes as VST 2.4 and VST3 for Windows. Check the OBS version on my PC: older ones load only VST 2, and VST3 came with OBS 33.1.
- I install the plugin myself. Give me exact steps, and let me set each voice by ear once. After that the kit must never overwrite my plugin settings.
- If the plugin is missing, the props must still work and the panel must say that the voice is off.
- **Careful with `core/mic.js`:** it only knows filters that start with "BK Speak · " and "BK Sing · " as its own. Any other filter counts as mine, gets switched off in those modes, and is switched off by Tune without being switched on again. Teach it a third group, "BK Voice · <name>", and make sure Tune, the speak, sing and own modes, and a change of microphone all leave the right character voice on.
- Guitar mode switches me to BK and brings the character back afterwards.

## Live and offline differences
| | On stream | Offline recording (3840x1080, cam in the left half, game in the right half) |
| --- | --- | --- |
| Props | yes | yes, only inside the left half, never over the game half |
| Voice change | yes | yes, on the normal mic track |
| Name tag, flash, entry sound | yes | no. My video editor adds them later, and they would spoil the cuts |
| Colour change on the cam | no | no |

- In the offline scene I sit in front of a real green screen that the video editor removes later. So no prop may contain green or lime, and no glow, smoke or soft shadow may fall on the green.
- Keep the present offline sound tracks as they are: 1 everything, 2 my mic, 3 game and friends. Add track 4: my mic without any character voice, so a bad voice can be repaired in editing. It must follow my mute button and must not be heard in track 1. Leave out track 4 on stream.
- Do not change the offline recording's size, codec or quality.

## The offline OBS setup
It is in `offline-recording/`: profile and scene collection "BKRazy Offline", one scene "Facecam + Game", sources "Webcam" (left half, 1920x1080 at 0,0), "Game Capture" and the mic "Mic".

- **The dock cannot reach it today, on purpose.** `Start Offline Recording.cmd` opens OBS on WebSocket port 4466 and the dock uses 4455, so that mic modes and the replay buffer stay out. Keep that protection. Give the dock an offline mode that connects to 4466 and runs only the characters: no replay buffer, no "BK Speak" or "BK Sing" filters, no echo, no change to "Offline - Noise cleanup". It must know by itself which of the two it is connected to, and show it.
- In offline mode add only what is missing, over the WebSocket: the props source directly above "Webcam" and no wider than the left half, the "BK Voice" filters on "Mic", "BK Clean Mic", and the "BK Hotkeys" triggers for the characters. Running it again must change nothing.
- **"BK Clean Mic"** is a second input with the same device as "Mic", made the way `core/mic.js` makes its echo copies. It goes to track 4 only, follows the mute, volume and device of "Mic", and starts muted until all of this is set. If the dock loses its connection, OBS cannot be told to mute it any more: find a way that never records me while I am muted, and test it. `findMic` in `core/mic.js` must never pick it as the mic.
- The profile file here already has track 4. The profile inside my OBS does not. Turn it on there with `SetProfileParameter` (`AdvOut`: `RecTracks` 15, `Track4Bitrate` 256, `Track4Name` Clean mic), and check with a real recording that 4 tracks arrive. Track 1 must keep the highest bitrate.
- **Never import the profile or scene collection over the ones in my OBS.** Mine has my devices and newer video settings (HEVC, CQP 24) than the files here.
- OBS keeps hotkeys per scene collection, so F6, F7 and F8 must be set once for streaming and once for offline. Tell me so.

## The character log
My video editor should know who is speaking when. During an offline recording, write every change to a small file next to the video, with the same name and the ending `.characters.json`:
`{"version": 1, "cast": 1, "recording": "<file name>", "switches": [{"t": 0.0, "id": "bk"}, {"t": 12.4, "id": "aura-seth"}]}`
`t` is seconds since the start of the recording, without paused time. `cast` is the `version` of `site/characters.json`. Always write who is on at 0. A browser page cannot write files, so use an OBS script, for example an addition to `site/obs/bk-hold.lua`. If you find a better way, keep this same file format.

## Before you finish
- Test: fast switching, face focus during a character, guitar mode during a character, Tune during a character, OBS restart, vertical and horizontal streams, and a 1 minute offline recording.
- For that recording, mute the mic for a few seconds, then check all 4 sound tracks, the log file, that nothing crosses the middle line, and that no green is in the props.
- `python3 scripts/validate.py` must print 0 errors. Extend the Characters entry in CLAUDE.md with how it works.
- Set `built` to `true` in `site/characters.json` and raise its `version`.
- Then give the streamer short steps: what to install, which keys to bind in OBS, and how to try it.
