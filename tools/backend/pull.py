#!/usr/bin/env python3
"""Download everything the backend has collected, for Claude's analysis.

    CG_BACKEND_URL=https://script.google.com/macros/s/.../exec CG_BACKEND_KEY=... python3 -I tools/backend/pull.py [out_dir]

Writes (out_dir defaults to data-pull/, which is git-ignored, never commit it):
    out_dir/all/<type>.json          every row of usage, feedback, suggestions, votes, captures
    out_dir/games/<game-id>/<type>.json   the same rows split by game (usage, feedback, captures)
"""
import json, os, sys, urllib.parse, urllib.request

TYPES = ["usage", "feedback", "suggestions", "votes", "captures"]
PER_GAME = ["usage", "feedback", "captures"]


def fetch(url, key, typ):
    q = urllib.parse.urlencode({"action": "export", "key": key, "type": typ})
    with urllib.request.urlopen(url + "?" + q, timeout=120) as r:  # Apps Script redirects; urllib follows it
        res = json.load(r)
    if not res.get("ok"):
        sys.exit(f"{typ}: {res.get('error')}")
    rows = res["rows"]
    if typ == "usage":  # data column is a JSON string
        for row in rows:
            try:
                row["data"] = json.loads(row["data"])
            except (TypeError, ValueError):
                pass
    return rows


def main():
    url, key = os.environ.get("CG_BACKEND_URL"), os.environ.get("CG_BACKEND_KEY")
    if not url or not key:
        sys.exit("Set CG_BACKEND_URL and CG_BACKEND_KEY (both are in project memory).")
    out = sys.argv[1] if len(sys.argv) > 1 else "data-pull"
    os.makedirs(os.path.join(out, "all"), exist_ok=True)
    for typ in TYPES:
        rows = fetch(url, key, typ)
        json.dump(rows, open(os.path.join(out, "all", typ + ".json"), "w"), indent=1)
        print(f"{typ}: {len(rows)} rows")
        if typ in PER_GAME:
            by = {}
            for row in rows:
                by.setdefault(row.get("game") or "unknown", []).append(row)
            for game, rs in by.items():
                d = os.path.join(out, "games", game)
                os.makedirs(d, exist_ok=True)
                json.dump(rs, open(os.path.join(d, typ + ".json"), "w"), indent=1)


if __name__ == "__main__":
    main()
