"""Build Listening Post: python3 -I games-src/listening-post/build.py listening-post   (run from the repo root)
Reads games-src/<id>/{meta.json, game.js, game.css?, game.html?, settings.html?, CHANGELOG.md}
and writes public/games/<id>/index.html from the shared shell. VERSION = top CHANGELOG entry."""
import sys, json, re, html, os
gid = sys.argv[1]
src = f"games-src/{gid}"
def rd(n, d=""):
    p = f"{src}/{n}"
    return open(p, encoding="utf-8").read() if os.path.exists(p) else d
meta = json.loads(rd("meta.json"))
log = rd("CHANGELOG.md")
ver = re.search(r"^## v(\S+)", log, re.M).group(1)
out = []
for line in log.splitlines():
    m = re.match(r"^## v(\S+)\s*(.*)", line)
    if m:
        if out and out[-1] != "</ul>": out.append("</ul>")
        out.append(f"<h3>v{html.escape(m.group(1))} {html.escape(m.group(2))}</h3><ul>")
    elif line.startswith("- "):
        out.append(f"<li>{html.escape(line[2:])}</li>")
out.append("</ul>")
shell = open("games-src/listening-post/shell.html", encoding="utf-8").read()
rep = {"ID": gid, "NAME": meta["name"], "TAG": meta["tag"], "HINT": meta["hint"], "COLOR": meta["color"],
       "VERSION": ver, "CSS": rd("game.css"), "BODY": rd("game.html"), "SETTINGS": rd("settings.html"),
       "CHANGELOG": "".join(out), "JS": (rd("signals.js") + "\n" + rd("game.js")).replace("__VERSION__", ver)}
for k in ["CSS", "BODY", "SETTINGS", "CHANGELOG", "JS", "ID", "NAME", "TAG", "HINT", "COLOR", "VERSION"]:
    shell = shell.replace("{{" + k + "}}", rep[k])
os.makedirs(f"public/games/{gid}", exist_ok=True)
open(f"public/games/{gid}/index.html", "w", encoding="utf-8").write(shell)
print(gid, ver, len(shell))
