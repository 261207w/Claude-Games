#!/usr/bin/env python3
"""Builds public/games/prism-lab/index.html (single file) from src/."""
import pathlib
here = pathlib.Path(__file__).resolve().parent
src = here / "src"
html = (src / "index.html").read_text()
html = html.replace("/*ENGINE*/", (src / "engine.js").read_text())
html = html.replace("/*LEVELS*/", (src / "levels.js").read_text())
html = html.replace("/*GAME*/", (src / "art.js").read_text() + "\n" + (src / "game.js").read_text())
import json, re
log, cur = [], None
for line in (here / "CHANGELOG.md").read_text().splitlines():
    m = re.match(r"## v(\S+) \(([^)]*)\)\s*[—-]?\s*(.*)", line)
    if m:
        cur = {"v": m[1], "date": m[2], "title": m[3], "items": []}; log.append(cur)
    elif cur and line.startswith("- "):
        cur["items"].append(line[2:].strip())
    elif cur and line.strip():
        cur["items"].append(("~" if not cur["items"] else "") + line.strip())
html = html.replace("/*CHANGELOG*/[]", json.dumps(log, ensure_ascii=False).replace("</", "<\\/"))
out = here.parent.parent / "public" / "games" / "prism-lab" / "index.html"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html)
print("wrote", out, len(html), "bytes")
