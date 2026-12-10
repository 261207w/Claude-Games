#!/usr/bin/env python3
"""Build the private preview of the Claude Games hub (a Claude artifact, not Netlify).

One command, from anywhere inside the repo:
    python3 -I tools/preview/build.py            # writes ../claude-games-preview/ (next to the repo)
    python3 -I tools/preview/build.py OUTDIR

What it does:
  1. Fetches every branch from GitHub with an explicit refspec (shallow clones
     only track main otherwise).
  2. Starts from origin/main's public/ folder.
  3. If hub/* is ahead of main, takes the hub's own files from it (everything in
     public/ except games/ and the game entries in games.json).
  3b. If an ideas/* branch is ahead of main, takes public/ideas.json and
     public/ideas/ from it.
  4. For every game/<id> branch that is ahead of main, takes public/games/<id>/
     and that game's games.json entry from it (a new game replaces the first
     "coming soon" slot, same as the real hub rule).
  5. Makes it work inside a Claude artifact: game links point at index.html,
     every game's "back to hub" returns to the preview hub (not the live site),
     and the hub shows a small "Private preview" note with what it was built from.
  5b. Marks games whose folder changed since the last soft publish as NEW
     (state in /mnt/project-files/preview/last-published.json). After a
     successful publish run:  python3 -I tools/preview/build.py --published
  6. Prints the file list to hand to the publish_files tool.

It never pushes anything and never changes any branch.
Publishing is done by Claude with publish_files (slug kept in project memory).
"""
import json, os, re, shutil, subprocess, sys, datetime

REPO = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True,
                      cwd=os.path.dirname(os.path.abspath(__file__))).stdout.strip()
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
OUT = os.path.abspath(ARGS[0]) if ARGS else os.path.join(os.path.dirname(REPO), "claude-games-preview")
# What was in the last soft publish, so changed games get a NEW badge. Shared project folder, so it survives threads.
LIVE_BUILD = "--live" in sys.argv  # build public/ for the real site: same content, no preview shims/notes
STATE = os.environ.get("PREVIEW_STATE", "/mnt/project-files/preview/last-published.json")
MANIFEST = os.path.join(os.path.dirname(STATE), "published-files.json")


def manifest(root):
    import hashlib
    m = {}
    for dirpath, _, names in os.walk(root):
        for n in names:
            fp = os.path.join(dirpath, n)
            m[os.path.relpath(fp, root)] = hashlib.sha256(open(fp, "rb").read()).hexdigest()
    return m


if "--published" in sys.argv:  # run right after publish_files succeeds
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    shutil.copyfile(os.path.join(OUT, "preview-state.json"), STATE)
    json.dump(manifest(OUT), open(MANIFEST, "w"))
    print("Saved soft-publish state to " + STATE)
    sys.exit(0)
LIVE = "https://exo-core-tidal.netlify.app"


def git(*a, binary=False):
    r = subprocess.run(["git", "-C", REPO, *a], capture_output=True, text=not binary)
    if r.returncode:
        raise SystemExit("git %s failed: %s" % (" ".join(a), r.stderr))
    return r.stdout


def ahead(branch):
    return int(git("rev-list", "--count", "origin/main..origin/" + branch).strip())


def files_under(ref, path):
    out = git("ls-tree", "-r", "--name-only", ref, "--", path)
    return [f for f in out.splitlines() if f]


def copy_from(ref, path, dest_root):
    for f in files_under(ref, path):
        rel = f[len("public/"):]
        dst = os.path.join(dest_root, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with open(dst, "wb") as fh:
            fh.write(git("show", "%s:%s" % (ref, f), binary=True))


def games_json(ref):
    try:
        return json.loads(git("show", ref + ":public/games.json"))
    except SystemExit:
        return None


def short(ref):
    return git("rev-parse", "--short", ref).strip()


print("Fetching all branches...")
git("fetch", "-q", "--depth=60", "origin", "+refs/heads/*:refs/remotes/origin/*", "--prune")
branches = [b.strip()[len("origin/"):] for b in git("branch", "-r", "--format=%(refname:short)").splitlines()
            if b.strip().startswith("origin/") and "HEAD" not in b]

if os.path.isdir(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT)

used = ["main " + short("origin/main")]
hub_extra = {}  # per-game fields the hub branch adds (e.g. platforms, iterations)
src = {}  # game id -> ref its files came from
copy_from("origin/main", "public/", OUT)
data = games_json("origin/main")

# hub branch(es): hub-owned files only
for b in sorted(x for x in branches if x.startswith("hub/")):
    if ahead(b) == 0:
        continue
    ref = "origin/" + b
    for f in files_under(ref, "public/"):
        if f.startswith("public/games/") or f == "public/games.json":
            continue
        copy_from(ref, f, OUT)
    hj = games_json(ref) or {}
    for g in hj.get("games", []):
        if g.get("id"):
            hub_extra[g["id"]] = g
    for k, v in hj.items():
        if k != "games":
            data[k] = v
    # hub v2.5+: no "coming soon" placeholders; follow the hub branch's choice
    if hj.get("games") and not any(g.get("status") == "soon" for g in hj["games"]):
        data["games"] = [g for g in data["games"] if g.get("status") != "soon"]
    used.append("%s %s" % (b, short(ref)))

# ideas branch(es): public/ideas.json + public/ideas/ (unreleased-game placeholders)
for b in sorted((x for x in branches if x.startswith("ideas/")),
                key=lambda x: int(git("log", "-1", "--format=%ct", "origin/" + x).strip())):  # newest last, so it wins
    ref = "origin/" + b
    if ahead(b) == 0:
        continue
    if files_under(ref, "public/ideas/"):
        shutil.rmtree(os.path.join(OUT, "ideas"), ignore_errors=True)
        copy_from(ref, "public/ideas/", OUT)
    if files_under(ref, "public/ideas.json"):
        copy_from(ref, "public/ideas.json", OUT)
    used.append("%s %s" % (b, short(ref)))

# game branches: own folder + own games.json entry
for b in sorted(x for x in branches if x.startswith("game/")):
    gid = b.split("/", 1)[1]
    ref = "origin/" + b
    in_main = bool(files_under("origin/main", "public/games/%s/" % gid))
    if ahead(b) == 0 and in_main:
        continue
    if not files_under(ref, "public/games/%s/" % gid):
        continue
    shutil.rmtree(os.path.join(OUT, "games", gid), ignore_errors=True)
    copy_from(ref, "public/games/%s/" % gid, OUT)
    src[gid] = ref
    entry = next((g for g in (games_json(ref) or {}).get("games", []) if g.get("id") == gid), None)
    if entry:
        lst = data["games"]
        idx = next((i for i, g in enumerate(lst) if g.get("id") == gid), None)
        if idx is None:
            idx = next((i for i, g in enumerate(lst) if g.get("status") == "soon"), None)
        if idx is None:
            lst.append(entry)
        else:
            lst[idx] = entry
    used.append("%s %s" % (b, short(ref)))

# hub-added per-game fields: fill only keys the game's own entry doesn't have
for g in data["games"]:
    for k, v in hub_extra.get(g.get("id"), {}).items():
        g.setdefault(k, v)

# --- NEW badge: games whose files changed since the last soft publish ---
try:
    prev = json.load(open(STATE)).get("games", {})
except (OSError, ValueError):
    prev = None
cur = {}
for g in data["games"]:
    gid = g.get("id")
    if g.get("status") != "live" or not gid:
        continue
    ref = src.get(gid, "origin/main")
    cur[gid] = git("rev-parse", "%s:public/games/%s" % (ref, gid)).strip()
    if not LIVE_BUILD:
        g["previewNew"] = prev is not None and prev.get(gid) != cur[gid]
if not LIVE_BUILD:
    with open(os.path.join(OUT, "preview-state.json"), "w") as fh:
        json.dump({"built": datetime.datetime.now(datetime.timezone.utc).isoformat(), "games": cur}, fh, indent=1)
new_ids = [k for k in cur if prev is not None and prev.get(k) != cur[k]]

# --- fill version / updated (hub v2.3+) when a game's entry doesn't give them ---
for g in data["games"]:
    gid = g.get("id")
    if g.get("status") != "live" or not gid:
        continue
    ref = src.get(gid, "origin/main")
    if not g.get("version"):
        try:
            html = open(os.path.join(OUT, "games", gid, "index.html"), encoding="utf-8").read()
            m = re.search(r'\b(?:GAME_)?VERSION\s*=\s*["\']v?(\d+\.\d+(?:\.\d+)?)', html)
            if m:
                g["version"] = m.group(1)
        except OSError:
            pass
    if not g.get("updated"):
        t = git("log", "-1", "--format=%cI", ref, "--", "public/games/%s/" % gid).strip()
        if t:
            g["updated"] = datetime.datetime.fromisoformat(t).astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

if LIVE_BUILD:
    with open(os.path.join(OUT, "games.json"), "w") as fh:
        json.dump(data, fh, indent=2)
        fh.write("\n")
    print("Built from: " + ", ".join(used))
    print("LIVE build (no preview shims): " + OUT)
    sys.exit(0)

# --- make it work inside a Claude artifact ---
for g in data["games"]:
    p = g.get("path")
    if p and p.endswith("/"):
        g["path"] = p + "index.html"
with open(os.path.join(OUT, "games.json"), "w") as fh:
    json.dump(data, fh, indent=2)

# hub v3+: hub lives at hub/index.html and root index.html only forwards there
HUB_REL = "hub/index.html" if os.path.exists(os.path.join(OUT, "hub", "index.html")) else "index.html"
SHIM = """<script>/* preview only (tools/preview): back-to-hub goes to the preview hub, not the live site */
(function(){var hub=new URL("../../HUB_REL",location.href).href,root=new URL("../../",location.href).href;
document.addEventListener("click",function(e){var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;if(!a)return;var h=a.href.split("#")[0];
if(h===root||h===hub||/^https:\\/\\/exo-core-tidal\\.netlify\\.app\\/?(index\\.html)?$/.test(h)){e.preventDefault();e.stopImmediatePropagation();location.href=hub;}},true);})();</script>""".replace("HUB_REL", HUB_REL)

for dirpath, _, names in os.walk(os.path.join(OUT, "games")):
    for n in names:
        if not n.endswith(".html"):
            continue
        fp = os.path.join(dirpath, n)
        s = open(fp, encoding="utf-8").read()
        s = re.sub(r'(["\'])\.\./\.\./\1', r'\1../../%s\1' % HUB_REL, s)
        s = re.sub(r"(<head[^>]*>)", lambda m: m.group(1) + "\n" + SHIM, s, count=1, flags=re.I)
        open(fp, "w", encoding="utf-8").write(s)

stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
note = ('<div id="previewNote" style="text-align:center;color:#8d94b8;font-size:13px;padding:14px 8px 0;'
        'line-height:1.5">Private preview, not live. Built %s from %s.</div>\n' % (stamp, ", ".join(used)))
SEARCH_META = ('<meta name="claude:search" content="Private test copy of the Claude Games hub: '
               'a shelf of small browser games. Tap a game to pull out its cartridge and press Play; each game has a back button to the hub.">')
if HUB_REL != "index.html":
    # root forwarder: send straight to hub/index.html (the artifact host may not serve folder indexes)
    rp = os.path.join(OUT, "index.html")
    r = open(rp, encoding="utf-8").read()
    r = re.sub(r'location\.replace\("hub/"\+\([^;]*?\)\+location\.search\+location\.hash\)', 'location.replace("hub/index.html"+location.hash)', r)
    r = r.replace("<title>Claude Games</title>", "<title>Claude Games</title>\n" + SEARCH_META, 1)
    open(rp, "w", encoding="utf-8").write(r)
hp = os.path.join(OUT, HUB_REL)
h = open(hp, encoding="utf-8").read()
h = h.replace("<title>Claude Games</title>", "<title>Claude Games</title>\n" + SEARCH_META, 1)
# hub shows NEW when fresh(g); in the preview, NEW means "changed since the last soft publish"
h, n_fresh = re.subn(r"function fresh\(g\)\{[^\n]*?\}(?=\s*\n|\s*function)", "function fresh(g){return !!g.previewNew}", h, count=1)
if not n_fresh:
    print("WARNING: hub has no fresh(g) function; NEW badges not wired")
h = re.sub(r"(</footer>)", lambda m: m.group(1) + "\n" + note, h, count=1)
open(hp, "w", encoding="utf-8").write(h)

files = []
for dirpath, _, names in os.walk(OUT):
    for n in sorted(names):
        fp = os.path.join(dirpath, n)
        files.append({"as": os.path.relpath(fp, OUT), "path": fp})
print("Built from: " + ", ".join(used))
print("NEW since last soft publish: " + (", ".join(new_ids) if new_ids else ("none" if prev is not None else "no saved state yet")))
print("Output: " + OUT)
print("PUBLISH_FILES=" + json.dumps(files))
# Only what changed since the last soft publish: publish these in patch mode (default) with remove=PUBLISH_REMOVED.
try:
    old = json.load(open(MANIFEST))
    new = manifest(OUT)
    changed = [f for f in files if old.get(f["as"]) != new.get(f["as"])]
    print("PUBLISH_CHANGED=" + json.dumps(changed))
    print("PUBLISH_REMOVED=" + json.dumps(sorted(set(old) - set(new))))
except (OSError, ValueError):
    print("PUBLISH_CHANGED= (no manifest yet: publish everything in replace mode)")
