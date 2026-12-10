#!/usr/bin/env python3
"""Build Glimmerkin: inline src/*.js and the changelog into one index.html."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
ORDER = ['font.js', 'data.js', 'art.js', 'maps.js', 'audio.js', 'engine.js', 'world.js', 'battle.js', 'menus.js', 'telemetry.js', 'shell.js']
js = []
log = open(os.path.join(HERE, 'CHANGELOG.md'), encoding='utf-8').read()
js.append('const CHANGELOG_MD = ' + json.dumps(log) + ';')
for f in ORDER:
    js.append('// ---- ' + f + ' ----\n' + open(os.path.join(HERE, 'src', f), encoding='utf-8').read())
src = '\n'.join(js)
ver = re.search(r"const VERSION = '([^']+)'", src).group(1)
top = re.search(r'## v([0-9.]+)', log).group(1)
assert ver == top, f'VERSION {ver} does not match changelog {top}'
html = open(os.path.join(HERE, 'template.html'), encoding='utf-8').read().replace('/*__JS__*/', src)
out = os.path.join(ROOT, 'public', 'games', 'glimmerkin')
os.makedirs(out, exist_ok=True)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html)
print('built', ver, len(html), 'bytes ->', out)
