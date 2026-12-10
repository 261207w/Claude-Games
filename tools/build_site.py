#!/usr/bin/env python3
"""Build the site folder for GitHub Pages, plus the "download all games" zip.

    python3 tools/build_site.py public _site

Copies public/ to _site/ and writes _site/claude-games.zip. Inside the zip, everything sits in one
"Claude Games/" folder laid out exactly like the site: the hub at the top (index.html, games.json,
icons), each game in games/<id>/ with only its own code and art, ideas in ideas/<id>/.
If tools/offline.py exists (the hub's offline builder: makes it work by double-clicking index.html),
it is used for the zip instead: python3 tools/offline.py <public> <zip path>.
"""
import os, shutil, subprocess, sys, zipfile

README = """Claude Games, offline copy
Open index.html in a browser. If games don't load when opened by double-click,
run a tiny local server in this folder instead, for example:  python3 -m http.server
then visit http://localhost:8000
Layout: index.html + games.json = the hub; games/<name>/ = one game each, self-contained.
"""


def main():
    src, out = sys.argv[1], sys.argv[2]
    if os.path.exists(out):
        shutil.rmtree(out)
    shutil.copytree(src, out)
    zpath = os.path.join(out, "claude-games.zip")
    offline = os.path.join(os.path.dirname(os.path.abspath(__file__)), "offline.py")
    if os.path.exists(offline):
        subprocess.run([sys.executable, offline, src, zpath], check=True)
    else:
        with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("Claude Games/README.txt", README)
            for d, _, files in os.walk(src):
                for f in sorted(files):
                    p = os.path.join(d, f)
                    z.write(p, os.path.join("Claude Games", os.path.relpath(p, src)))
    open(os.path.join(out, ".nojekyll"), "w").close()
    print(f"site: {out}  zip: {os.path.getsize(zpath) / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
