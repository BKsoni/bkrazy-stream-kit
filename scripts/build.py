#!/usr/bin/env python3
"""Build the deployable site into ./_site

 - copies site/ (the kit) as is
 - stamps scripts/styles in every html page with ?v=<commit> so OBS never shows stale code
 - writes version.json, which every scene polls to auto-reload after a deploy
Usage: python3 scripts/build.py [version]   (default: $GITHUB_SHA short, else a timestamp)
"""
import os, re, shutil, sys, json, time, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
src, out = root / 'site', root / '_site'
ver = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get('GITHUB_SHA', '')[:7]) or time.strftime('%Y%m%d%H%M%S')

if out.exists():
    shutil.rmtree(out)
shutil.copytree(src, out, ignore=shutil.ignore_patterns('README-kit.md', '.DS_Store'))

pat = re.compile(r'''((?:src|href)=")((?:\.\./)?(?:config\.js|core/(?:kit|music|discover|goal)\.js|core/kit(?:-h)?\.css))(")''')
n = 0
for page in out.rglob('*.html'):
    t = page.read_text(encoding='utf-8')
    t2, k = pat.subn(lambda m: f'{m.group(1)}{m.group(2)}?v={ver}{m.group(3)}', t)
    if k:
        page.write_text(t2, encoding='utf-8'); n += k

(out / 'version.json').write_text(json.dumps({'version': ver, 'built': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}))
(out / '.nojekyll').write_text('')
print(f'built _site  version={ver}  stamped={n} refs  size={sum(f.stat().st_size for f in out.rglob("*") if f.is_file())/1e6:.1f} MB')
