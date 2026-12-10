#!/usr/bin/env python3
"""Rank what to work on next. Pure data, no network. See DECISIONS.md.

    python3 -I tools/decisions/rank.py [--data data-pull] [--seed 2026-12-10] [--json]

Reads public/ideas.json, public/games.json, tools/decisions/weights.json and, if present,
the backend export made by tools/backend/pull.py (data-pull/all/*.json).
Prints two lists: new games to build (ideas + human suggestions) and existing games to improve,
each with its score, its chance of being picked, and why. Then one weighted-random pick from each.
"""
import argparse, datetime as dt, json, math, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def load(path, default):
    try:
        with open(path) as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def ts(s):
    try:
        return dt.datetime.fromisoformat(str(s).replace("Z", "+00:00"))
    except ValueError:
        return None


def platform_of(item):
    p = item.get("platforms") or item.get("platform") or ""
    if isinstance(p, str):
        p = [x for x in p.replace("both", "pc,phone").split(",") if x]
    p = set(x.strip().replace("mobile", "phone") for x in p)
    return "both" if {"pc", "phone"} <= p else ("phone" if "phone" in p else ("pc" if "pc" in p else "both"))


def chances(items, temp):
    if not items:
        return
    m = max(i["score"] for i in items)
    ex = [math.exp((i["score"] - m) / max(temp, 0.01)) for i in items]
    tot = sum(ex)
    for i, e in zip(items, ex):
        i["chance"] = e / tot


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=os.path.join(ROOT, "data-pull"))
    ap.add_argument("--seed", default=dt.date.today().isoformat())
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    now = dt.datetime.now(dt.timezone.utc)
    W = load(os.path.join(ROOT, "tools/decisions/weights.json"), {})
    NW, IW, PW = W["new_game"], W["improve_game"], W["pick"]
    ideas = load(os.path.join(ROOT, "public/ideas.json"), {}).get("ideas", [])
    games = load(os.path.join(ROOT, "public/games.json"), {}).get("games", [])
    d = lambda t: load(os.path.join(a.data, "all", t + ".json"), [])
    usage, feedback, sugg, votes, caps = d("usage"), d("feedback"), d("suggestions"), d("votes"), d("captures")

    # unique votes per (kind, id, session); rows without a session count once each
    vc = {}
    for kind, idv, s in {(v.get("kind"), v.get("id"), v.get("session") or i) for i, v in enumerate(votes)}:
        vc.setdefault(idv, {"vouch": 0, "interest": 0})
        if kind in ("vouch", "interest"):
            vc[idv][kind] += 1

    cands = []
    for it in ideas:
        if it.get("status") == "soon":
            continue
        cands.append(dict(id=it["id"], name=it.get("name", it["id"]), source="claude",
                          gen=float(it.get("score") or 0), created=it.get("created"), plat=platform_of(it)))
    for s in sugg:
        if s.get("status") in ("rejected", "built", "merged"):
            continue
        cands.append(dict(id=s["id"], name=s.get("name", s["id"]), source=s.get("source") or "human",
                          gen=0.0, created=s.get("time"), plat=platform_of(s)))
    for c in cands:
        v = vc.get(c["id"], {"vouch": 0, "interest": 0})
        cap = NW["max_votes_counted"]
        age = ts(c["created"])
        weeks = (now - age).days / 7 if age else 0
        parts = {
            "source": NW["source"].get(c["source"], 1.0),
            "vouches": NW["per_vouch"] * min(v["vouch"], cap),
            "interest": NW["per_interest"] * min(v["interest"], cap),
            "generator": NW["generator_score"] * c["gen"],
            "waiting": min(NW["age_bonus_max"], NW["age_bonus_per_week"] * weeks),
            "platform": NW["platform_bonus"].get(c["plat"], 0),
        }
        c["score"] = round(sum(parts.values()), 3)
        c["why"] = ", ".join(f"{k} {x:+.2f}" for k, x in parts.items() if x)

    def recent(rows, days):
        return [r for r in rows if (t := ts(r.get("time"))) and (now - t).days < days]
    u7, f30, c30 = recent(usage, 7), recent(feedback, 30), recent(caps, 30)
    improve = []
    for g in games:
        if g.get("status") != "live":
            continue
        gid = g["id"]
        sess = len({r.get("session") or i for i, r in enumerate(u7) if r.get("game") == gid})
        fb = sum(1 for r in f30 if r.get("game") == gid)
        cp = sum(1 for r in c30 if r.get("game") == gid)
        iters = g.get("iterations") or int(str(g.get("version", "0.1")).split(".")[1] or 0) + 1
        parts = {
            "plays": IW["per_session_7d"] * sess,
            "feedback": IW["per_feedback_30d"] * fb,
            "captures": IW["per_capture_30d"] * cp,
            "young": IW["few_iterations_bonus"] if iters < IW["few_iterations_below"] else 0,
        }
        score = sum(parts.values()) + 0.5
        if gid in IW["back_burner"]:
            score *= IW["back_burner_factor"]
            parts["back burner"] = 0.0
        improve.append(dict(id=gid, name=g.get("name", gid), score=round(score, 3),
                            why=", ".join(f"{k} {x:+.2f}" for k, x in parts.items()) or "no data"))

    rng = random.Random(a.seed)
    out = {}
    for label, lst in (("new_game", cands), ("improve_game", improve)):
        lst.sort(key=lambda x: -x["score"])
        top = lst[: PW["top_n"]]
        chances(top, PW["temperature"])
        pick = None
        if top:
            pick = top[0] if PW["mode"] == "top" else rng.choices(top, [t["chance"] for t in top])[0]
        out[label] = {"ranked": top, "pick": pick and pick["id"]}

    if a.json:
        print(json.dumps(out, indent=1))
        return
    for label, title in (("new_game", "NEW GAME to build"), ("improve_game", "EXISTING GAME to improve")):
        print(f"\n{title}  (pick for seed {a.seed}: {out[label]['pick']})")
        for i, c in enumerate(out[label]["ranked"], 1):
            src = f" [{c['source']}]" if "source" in c else ""
            print(f"{i:2}. {c['name']}{src}  score {c['score']}  chance {c['chance']:.0%}  ({c['why']})")
    if not os.path.isdir(a.data):
        print("\n(no backend data pulled yet: scores use ideas.json and games.json only)")


if __name__ == "__main__":
    main()
