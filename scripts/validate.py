#!/usr/bin/env python3
"""Fast safety checks run on every push / PR. Exit 1 on any problem so a broken kit never reaches OBS."""
import re, sys, json, subprocess, pathlib, shutil

root = pathlib.Path(__file__).resolve().parent.parent
site = root / 'site'
errors, warns = [], []

# 1. config.js must parse and define BK_CONFIG
node = shutil.which('node')
if node:
    js = "global.window={};require('vm').runInNewContext(require('fs').readFileSync(process.argv[1],'utf8'),global.window=Object.assign(global,{window:global}));" \
         "if(!window.BK_CONFIG)process.exit(3);console.log(JSON.stringify(window.BK_CONFIG))"
    r = subprocess.run([node, '-e', js, str(site / 'config.js')], capture_output=True, text=True)
    if r.returncode:
        errors.append(f'config.js does not run cleanly: {r.stderr.strip()[:300] or "BK_CONFIG missing"}')
    else:
        cfg = json.loads(r.stdout)
        if not (site / 'themes' / cfg.get('theme', '') / 'theme.js').exists():
            errors.append(f"config.js theme '{cfg.get('theme')}' has no themes/<name>/theme.js")
        for k in ('avatar', 'brandAvatar'):
            if cfg.get(k) and not (site / cfg[k]).exists():
                errors.append(f'config.js {k} points at missing file {cfg[k]}')
        for k, m in (cfg.get('moments') or {}).items():
            if not (site / 'themes' / m.get('theme', '') / 'theme.js').exists(): errors.append(f"config.js moments.{k}: theme '{m.get('theme')}' does not exist")
            if not (site / 'scenes' / f"{m.get('scene')}.html").exists(): errors.append(f"config.js moments.{k}: scene '{m.get('scene')}' does not exist")
        for s in [m.get('sound') for m in (cfg.get('moments') or {}).values()] + [p.get('sound') for p in (cfg.get('popups') or {}).values()] + [(cfg.get('replay') or {}).get('titleSound')]:
            if s and not (site / s).exists(): errors.append(f'config.js: missing sound {s}')
        moods_js = (site / 'core/moods.js').read_text(encoding='utf-8')
        for k, m in ((cfg.get('focus') or {}).get('moods') or {}).items():
            for t in m.get('music') if isinstance(m.get('music'), list) else [m.get('music')]:
                src = t.get('src') if isinstance(t, dict) else t
                if src and not (site / src).exists(): errors.append(f'config.js focus.moods.{k}: missing music {src}')
            for l in m.get('looks') or []:
                lid = l.get('id') if isinstance(l, dict) else l
                if not re.search(rf'^    {re.escape(str(lid))}: {{ accent', moods_js, re.M): errors.append(f"config.js focus.moods.{k}: look '{lid}' is not in core/moods.js")
        if len(cfg.get('handles', [])) == 0: warns.append('no social handles configured')
else:
    warns.append('node not found: skipped config.js execution check')

# 2. each theme is complete and every asset it names exists
for t in sorted((site / 'themes').iterdir()):
    if not t.is_dir() or t.name.startswith('_'): continue
    for f in ('theme.js', 'theme.css'):
        if not (t / f).exists(): errors.append(f'themes/{t.name}/{f} missing')
    txt = (t / 'theme.js').read_text(encoding='utf-8') if (t / 'theme.js').exists() else ''
    txt = re.sub(r'/\*.*?\*/', '', txt, flags=re.S)           # ignore comments / examples
    txt = re.sub(r'(?m)^\s*//.*$', '', txt)
    for a in set(re.findall(r"['\"](assets/[^'\"]+\.(?:png|jpe?g|webp|mp4|webm|gif|svg))['\"]", txt)):
        if not (site / a).exists(): errors.append(f'themes/{t.name}: missing asset {a}')

# 2b. music: playlist.json parses and every local track file exists
pj = site / 'music' / 'playlist.json'
if pj.exists():
    try:
        pl = json.loads(pj.read_text(encoding='utf-8'))
        for name, p in pl.get('playlists', {}).items():
            for t in p.get('tracks', []):
                src = t.get('src', '')
                if not t.get('title') or not src: errors.append(f'music: playlist {name} has a track without title/src')
                elif not src.startswith(('http://', 'https://')) and not (site / src).exists(): errors.append(f'music: missing file {src} (playlist {name})')
                elif not src.startswith('http') and (site / src).stat().st_size > 15e6: errors.append(f'music: {src} is over 15 MB')
        for sc, pr in pl.get('scenes', {}).items():
            if pr.get('playlist') not in pl.get('playlists', {}): errors.append(f'music: scene {sc} uses unknown playlist {pr.get("playlist")}')
    except Exception as e:
        errors.append(f'music/playlist.json is not valid JSON: {e}')

# 2c. characters: the video planner and editor use this file too, so its shape must not drift (see CHARACTERS.md)
cj = site / 'characters.json'
if not cj.exists(): errors.append('characters.json is missing')
else:
    try:
        cast = json.loads(cj.read_text(encoding='utf-8')); people = cast['characters']
        if type(cast.get('version')) is not int or type(cast.get('built')) is not bool: errors.append('characters.json needs a whole number "version" and true or false in "built"')
        if not people or people[0].get('id') != 'bk': errors.append('characters.json: the first character must be bk')
        for k in ('id', 'key'):
            vals = [c.get(k) for c in people]
            if len(set(vals)) != len(vals): errors.append(f'characters.json: two characters share the same {k}')
        for c in people:
            if not re.fullmatch(r'[a-z0-9-]+', str(c.get('id', ''))): errors.append(f"characters.json: bad id {c.get('id')!r}")
            for k in ('name', 'key', 'who', 'job', 'body', 'lines', 'props', 'voice', 'tag'):
                if k not in c: errors.append(f"characters.json {c.get('id')}: {k} is missing")
        for art in sorted((site / 'assets/characters').glob('*/art.json')):
            if art.parent.name not in [c.get('id') for c in people]: errors.append(f'assets/characters/{art.parent.name}: no character with this id')
            for p in json.loads(art.read_text(encoding='utf-8'))['props']:
                if p['on'] not in ('head', 'neck') or not (art.parent / p['src']).exists(): errors.append(f"assets/characters/{art.parent.name}: prop {p.get('src')} is missing or has no place")
            for k in ('coat', 'fur'):
                o = json.loads(art.read_text(encoding='utf-8')).get('outfit')
                if o and not (art.parent / o[k]).exists(): errors.append(f"assets/characters/{art.parent.name}: outfit picture {o[k]} is missing")
    except Exception as e:
        errors.append(f'characters.json cannot be read: {e!r}')

# 3. every page references files that exist
for page in site.rglob('*.html'):
    for m in re.findall(r'''(?:src|href)="((?:\.\./)?[\w./-]+\.(?:js|css|png|jpg|mp4))"''', page.read_text(encoding='utf-8')):
        if not (page.parent / m).resolve().exists(): errors.append(f'{page.relative_to(site)} references missing {m}')

# 4. size guard (GitHub Pages site limit is 1 GB; OBS loads faster when small)
for f in site.rglob('*'):
    if f.is_file() and f.stat().st_size > 15e6: errors.append(f'{f.relative_to(site)} is {f.stat().st_size/1e6:.0f} MB (limit 15 MB): compress it')
total = sum(f.stat().st_size for f in site.rglob('*') if f.is_file()) / 1e6
if total > 150: errors.append(f'site is {total:.0f} MB (limit 150 MB)')

for w in warns: print('warn:', w)
for e in errors: print('ERROR:', e)
print(f'validate: {len(errors)} error(s), {len(warns)} warning(s), site {total:.1f} MB')
sys.exit(1 if errors else 0)
