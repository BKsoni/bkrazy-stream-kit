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
| Control dock | `…/control.html` | OBS → Docks → Custom Browser Docks |

Open the site root in a browser for copy buttons for all five. Add options to any URL with `&`, e.g. `?scene=live&layout=classic`.
Because they all share one origin, the control dock can drive every scene live.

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
