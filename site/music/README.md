# Music

Playlists live in `playlist.json`. A track looks like this:

```json
{ "title": "Fade", "artist": "Alan Walker", "src": "music/ncs/alan-walker-fade.mp3", "credit": "NCS" }
```

- `src` is a path inside `site/` (put the MP3 in `site/music/<folder>/`) or a full `https://…mp3` link.
- Keep each file under 15 MB (MP3 128-192 kbps is plenty).
- Only add music you have the rights to stream. See DEPLOY.md and the control panel's Credits button.
- Changes to this file reach OBS within about a minute of deploying, without restarting the music.
- Tracks added from the control panel (Add link) are stored in your OBS browser and never need a deploy.
