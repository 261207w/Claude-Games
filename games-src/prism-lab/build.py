#!/usr/bin/env python3
"""Builds public/games/prism-lab/index.html (single file) from src/."""
import pathlib
here = pathlib.Path(__file__).resolve().parent
src = here / "src"
html = (src / "index.html").read_text()
html = html.replace("/*ENGINE*/", (src / "engine.js").read_text())
html = html.replace("/*LEVELS*/", (src / "levels.js").read_text())
html = html.replace("/*GAME*/", (src / "art.js").read_text() + "\n" + (src / "game.js").read_text())
out = here.parent.parent / "public" / "games" / "prism-lab" / "index.html"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html)
print("wrote", out, len(html), "bytes")
