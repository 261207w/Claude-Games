#!/usr/bin/env python3
"""Build the offline "download all games" zip.

Usage: python3 tools/offline.py <public dir> <zip path>

The zip holds a folder claude-games/ laid out exactly like public/ (hub/ for the hub, games/<id>/ per game,
games.json, ideas.json and ideas/ at the top). Changes made only in the zip copy so it works opened from disk (file://):
- hub/index.html gets games.json and ideas.json inlined (browsers block fetch on file://), and Play links point at
  games/<id>/index.html;
- vouches/suggestions stay on the player's computer (no network calls);
- games' "Back to hub" links (../../) point at ../../index.html.
"""
import json, os, shutil, sys, tempfile, zipfile

def build(src, zpath):
    tmp = tempfile.mkdtemp(); out = os.path.join(tmp, 'claude-games')
    shutil.copytree(src, out)
    G = json.load(open(os.path.join(out, 'games.json')))
    ip = os.path.join(out, 'ideas.json'); I = json.load(open(ip)) if os.path.exists(ip) else {"ideas": []}
    for g in G.get('games', []):
        if g.get('path'): g['path'] = g['path'].rstrip('/') + '/index.html'
    hp = os.path.join(out, 'hub', 'index.html'); s = open(hp).read()
    a = 'fetch("games.json",{cache:"no-cache"}).then(function(r){return r.json()})'
    assert a in s, 'games.json fetch not found in hub/index.html'
    s = s.replace(a, 'Promise.resolve(' + json.dumps(G).replace('<', '\\u003c') + ')', 1)
    a = 'fetch("ideas.json",{cache:"no-cache"}).then(function(r){if(!r.ok)throw 0;return r.json()})'
    if a in s: s = s.replace(a, 'Promise.resolve(' + json.dumps(I).replace('<', '\\u003c') + ')', 1)
    s = s.replace('</head>', '<script>/* offline copy: vouches and suggestions stay on this computer */'
                  'window.hubInterest=function(){return true};window.hubSuggest={list:function(){return Promise.resolve([])},'
                  'add:function(){return Promise.resolve()}};</script>\n</head>', 1)
    open(hp, 'w').write(s)
    gd = os.path.join(out, 'games')
    for gid in os.listdir(gd) if os.path.isdir(gd) else []:
        f = os.path.join(gd, gid, 'index.html')
        if not os.path.exists(f): continue
        t = open(f, encoding='utf-8', errors='surrogateescape').read(); n = t
        n = n.replace('../../"', '../../index.html"').replace("../../'", "../../index.html'")
        n = n.replace('if (!/netlify\\.app$|^localhost$|^127\\./.test(h))', 'if (location.protocol!=="file:"&&!/netlify\\.app$|^localhost$|^127\\./.test(h))')
        n = n.replace('if (!p.endsWith("/")) p += "/"; location.href = p;', 'if (!p.endsWith("/")) p += "/"; location.href = p + (location.protocol==="file:"?"index.html":"");')
        if n != t: open(f, 'w', encoding='utf-8', errors='surrogateescape').write(n)
    open(os.path.join(out, 'README.txt'), 'w').write(
        "Claude Games offline copy\n\nUnzip, then open claude-games/index.html in Chrome, Edge, Firefox or Safari on a computer.\n"
        "Everything runs from this folder. Games that load maps or other data from the web still need internet.\n"
        "Vouches and suggestions made here stay on this computer.\n")
    os.makedirs(os.path.dirname(os.path.abspath(zpath)), exist_ok=True)
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as zf:
        for r, _, fs in os.walk(out):
            for f in fs:
                p = os.path.join(r, f); zf.write(p, os.path.relpath(p, tmp))
    shutil.rmtree(tmp)
    return os.path.getsize(zpath)

if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    print(build(sys.argv[1], sys.argv[2]))
