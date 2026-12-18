# Claude Games: full handover

Last updated: 2026-12-10 20:30 UTC (handover doc v2.2, after publish #6: hub 3.3.1 themes + sounds, version-bump rule)

This document lets any AI or developer take over Wes's "Claude Games" website with no other context. Read it top to bottom once, then follow the "First hour" checklist (section 17). Where this document and the repo disagree, the repo (newest branch) is the truth: fix this document.

**KEEP THIS FILE CURRENT.** Update `HANDOVER.md` as part of the same piece of work whenever something relevant changes: a game ships a version, a branch is created or merged, a publish happens, Wes adds a rule, a URL, slug or key location changes, or the backend or hosting moves. Three copies exist and must say the same thing:
1. `HANDOVER.md` in the repo root. Edit it on branch `docs/handover`; it reaches `main` with the next hard publish.
2. `/mnt/project-files/HANDOVER.md` in the Claude project's shared files. This is the failsafe copy and is always current; it doesn't wait for a publish. Its images live in `/mnt/project-files/handover/`.
3. Google Drive, in the backend account's folder "Claude Games backend" > "Docs (how it works)" (folder id 1eOqBDGUXlkKWHMbaeMQ--eikU0vxRWET), with the diagram and the plain guide. That folder is shared with Wes's main Google account, so Claude can write to it through the Google Drive connector (upload from a copy under /home/user).

**SECRETS.** The repo is **PUBLIC**. Never commit the backend read key, tokens, passwords or private Drive/Sheet links, and never put them in this file. They live only in the Claude project's private file **`/mnt/project-files/SECRETS.md`**. A Claude in the project can also find them in project memory (`/channel_private/backend.md`). If you can't reach either, ask Wes. The backend web app URL is fine to show: it is public by design and sits in `games.json`.

---

## 0. Diagram: how it all fits together

![How Claude Games works](docs/how-it-works.png)

The source is `docs/how-it-works.svg`, drawn by a small Python script; edit the SVG or redraw it, then render it with `google-chrome --headless=new --screenshot=out.png --window-size=1600,1360 file:///path/how-it-works.svg`. Wes's plain-English version is `docs/HOW-IT-WORKS.md`. Copies are in the project files under `handover/` and in the Drive "Docs (how it works)" folder. Redraw the diagram whenever the architecture changes.

---

## 1. What this is, in one paragraph

Wes (GitHub `261207w`, not a coder) makes small browser games with Claude and puts them on one hub website that looks like a shelf of game cartridges. Every game is a single self-contained `index.html` in `public/games/<id>/`, listed in `public/games.json`. The repo is **https://github.com/261207w/Claude-Games** (public). A push to `main` publishes `public/` to **GitHub Pages, https://261207w.github.io/Claude-Games/** (main host, free, unlimited). The old Netlify site (https://exo-core-tidal.netlify.app) is **retired**: a root `netlify.toml` with `ignore = "exit 0"` makes Netlify skip every build, so it stays frozen at publish #4 until Wes deletes it. Work happens on per-game branches, and going live waits for Wes's say-so. A private Claude artifact (the "preview hub") mirrors the newest work on every branch so Wes can play test builds for free. One free Google Apps Script on Wes's dedicated Google account (**backendclaude0@gmail.com**; older notes call it "claudebackend0", which was a typo) collects opt-in play data, captures, feedback, suggestions and votes into Google Drive.

---

## 2. Wes: who he is and how to work with him

- Not a coder. Use plain language and full sentences, and never be condescending. Sometimes he just wants a tool: be concise, blunt and honest.
- Take initiative on anything reversible (branches, test builds, preview refreshes, file edits), then say what you did. Ask before anything irreversible or public.
- Every update message says what you did, what didn't fit, the version number, and whether it is **live** or **not yet published**.
- When a game reaches a pause, end the update with a few suggested next steps across research, new features, bug fixes and code fixes, for Wes to pick from.
- **LOW CREDIT MODE (Wes, 2026-12-10 08:13, still in force):** spend far fewer Claude credits. Work on one thread or game at a time, and only when Wes asks. No autonomous dev cycles, idea batches, proactive rebuilds or "keep rolling" work. This overrides the older "AFK delegation" rule, under which the coordinator soft-published freely while he was away.
- He likes distinctive looks, motion with touch equivalents, sound design, visible version numbers and changelogs, experimental ideas (not "sloppy phone ad" games), and real methods behind decisions.
- A "STATUS CHECK" from Wes means a brief overview: which games are active and which are idle, what each active thread is doing, and what needs Wes.
- When Wes asks for something to do, give him an "idle list": the idle games plus their suggested next steps.
- He wants everything documented for safety, including keys (which go in SECRETS.md), so a new AI could take over from the project files alone.

### Vocabulary
| Wes says | Means |
|---|---|
| **Soft publish** (old name "Claude publish") | Refresh the private preview hub artifact. Free. |
| **Hard publish** (old name "Full publish") | Push to `main`, which makes it live on GitHub Pages . |
| **Release** | Soft publish, unless he explicitly says hard publish. |
| **Test artifact** | The private Claude artifact for one game. |

When something is publishable, show Wes a card with two buttons, **"Soft publish"** and **"Hard publish"**, saying what would go out. Hard publishes are now free on GitHub Pages, but they still only happen when Wes says so: going live is his call.

---

## 3. Standing rules (every game, every update)

1. **Own your lane.** A game thread touches only `public/games/<id>/`, `games-src/<id>/` and its own entry in `public/games.json`. Never edit the hub to add a game. Always start from the current `main` (plus your own branch), never a stale copy.
2. **Branches, not main.** Commit every update, even a minor one, to the game's branch (`game/<id>`) and push the branch. Push to `main` only when Wes says hard publish (ask him first if a change seems major). Batch everything into one push and notify Wes with the link.
3. **Test artifact every update.** Republish that game's private Claude test artifact to the same slug, so the link never changes, and link it in the thread. Then refresh the preview hub (soft publish). Notify Wes (PushNotification) whenever a new playable build or soft publish is ready, even while he's away; don't hold these back to batch them.
4. **Hub version bump on every publish (Wes).** Every push to main bumps the hub version at least one patch number (3.3.0 -> 3.3.1), with a line in CHANGELOG-hub.md and the in-hub What's new, even if only games changed, so Wes can tell builds apart.
4b. **Version everywhere.** Show the version on the title screen and in settings, and bump it on every update. Keep `version` and `updated` current in the games.json entry (`updated` is ISO UTC: `date -u +%Y-%m-%dT%H:%M:%SZ`), and bump `iterations`.
5. **Changelog button.** The version number is a button in the game's own style, with small "View changelog" text under it, that opens a scrollable in-game changelog. Keep `games-src/<id>/CHANGELOG.md` (newest on top) matching the version; most games inject it at build time.
6. **Devices.** Games must work in iPhone Safari (portrait, landscape and safe areas/notch) and on a laptop, with touch only, keyboard only, and mouse plus keyboard. Use pointer events, `viewport-fit=cover` + `env(safe-area-inset-*)`, no hover-only features, tap targets of at least 44 px, `touch-action:none` on canvases, sound only after the first input, and nothing clipped. Test at **390x844, 844x390, 768x1024 and 1280x720**.
7. **iOS no-select rule.** No HTML text, emoji or buttons that a tap can select: put `user-select:none` and `-webkit-user-select:none` on everything except real text inputs. Prefer SVG icons to emoji for small buttons.
8. **Back to games hub** button in every game, with the relative link `../../`. That works on GitHub Pages under `/Claude-Games/`, on Netlify and in the offline zip. It must be reachable by touch, mouse and keyboard. Esc on the title screen going to the hub is a nice extra. **Never use absolute `/` paths**: they break on Pages.
9. **Netlify badge.** No longer needed (Netlify retired), but keeping the bottom-right corner clear is still good practice.
10. **Art.** Each game provides `spine.jpg` 160x800, `label.jpg` 1000x800, `back.jpg` 1000x800 (plain or a subtle pattern, readable under text, no text on it), `cover.jpg` 900x900 and `banner.jpg` 1200x630. Templates are in `games-src/_templates/`. Refresh the art only when the game has drifted noticeably from it.
11. **Demos.** Every new game is a demo until Wes says it's polished: its games.json entry carries `"demo": true`, and the hub shows it as an amber DEMO cartridge in the DEMOS section (shelf order: games, demos, ideas). Polished (no flag): Exo Core, Red Button, Prism Lab, Echo (promoted 2026-12-10 20:15). Claude may suggest promotions; Wes decides.
12. **Platform tags.** The hub blocks Play when the device isn't in `platforms` (Settings > Ignore platform limits overrides). Each games.json entry carries `"platforms": ["pc","mobile"]` (or just one). Flood your town is `["pc"]`.
13. **Gameplay data.** Every game collects relevant, anonymous play data, and its thread reviews that data before the next version (section 10).
14. **Captures, usage and feedback** (BACKEND.md, GAMES_GUIDE.md): each game gets Save image (plus Make GIF where motion matters), an opt-in "Share captures with Claude Games" toggle (`<id>:shareCaps`), opt-in usage data via the hub-wide `cg:shareData`, and a Feedback box. **No game has these yet.** Plan: add them one game at a time.
15. **Originality.** Original games only. No recreations of existing games, characters or IP. Glimmerkin must never use Pokémon, Nintendo or Game Boy names or looks.
16. **Shareable links.** Game links must be public so Wes can share them. The preview hub artifact is public; per-game test artifacts start private.

---

## 4. Architecture and folder layout (main, after publish #4)

```
Claude-Games/   (PUBLIC repo)
├── HANDOVER.md            this file
├── HUB.md                 hub rules + games.json / ideas.json spec
├── GAMES_GUIDE.md         compatibility, art and captures rules for games
├── BACKEND.md             what games and the hub send to the backend
├── DECISIONS.md           how Claude could pick what to build next (not switched on)
├── CHANGELOG-hub.md       hub changelog (shown in hub Settings > What's new)
├── docs/                  how-it-works.png/.svg, HOW-IT-WORKS.md (on docs/handover until the next publish)
├── .github/workflows/pages.yml   builds and deploys GitHub Pages on every push to main
├── .netlify/netlify.toml  leftover from the original workspace; ignore it
├── public/                THE WEBSITE (only this folder is published)
│   ├── index.html         forwarder to hub/ (keeps old links and every game's ../../ working)
│   ├── hub/index.html     the hub page (<base href="../">) + icons
│   ├── games.json         list of games + top-level config (backend URLs, download)
│   ├── ideas.json, ideas/<id>/{spine,label}.jpg   concept cartridges (200 ideas)
│   └── games/<id>/        index.html + spine/label/back/cover/banner.jpg, fully self-contained
├── games-src/<id>/        each game's source, build scripts, CHANGELOG.md, design notes, tools
├── games-src/_templates/  spine/label templates
├── games-src/ideas/       idea generator (IDEATION.md method + lessons, pool*.py, build.py)
├── games-src/hub-concepts/ old hub design concepts
└── tools/
    ├── build_site.py      Pages build: copies public/ to _site/ and makes claude-games.zip
    ├── offline.py         offline "download all games" zip (used by build_site.py)
    ├── preview/build.py   builds the private preview hub (also --live mode)
    ├── backend/           Code.gs (the Apps Script), SETUP.md (Wes's steps), pull.py (download data)
    ├── decisions/         weights.json, rank.py (next-game picking, not running)
    ├── list-game-versions.py  WIP version-history helper
    └── deploy.sh          OBSOLETE, don't use (deploying = push to main)
```

### games.json
Top level (live values):
```json
{"title":"Claude Games","footer":"This is all my games I made with Claude.",
 "backend":"https://script.google.com/macros/s/<deployment id>/exec",
 "captures":"<same URL>","usage":"<same URL>",
 "download":"https://261207w.github.io/Claude-Games/claude-games.zip",
 "games":[ ... ]}
```
A game entry:
```json
{"id":"<id>","name":"...","tag":"Genre · hook","status":"live","path":"games/<id>/",
 "version":"1.0.0","updated":"2026-12-10T01:15:42Z","iterations":1,"platforms":["pc","mobile"],
 "spine":"games/<id>/spine.jpg","label":"games/<id>/label.jpg","back":"games/<id>/back.jpg",
 "cover":"games/<id>/cover.jpg","banner":"games/<id>/banner.jpg",
 "color":"#hex","color2":"#hex","description":"..."}
```
The hub hides `status:"soon"` placeholders. `iterations` sets the default shelf order (most first). Every path is relative to `public/`.

---

## 5. Hosting and how to update the live site

### Hosts
| Host | URL | How it updates | Limits |
|---|---|---|---|
| **GitHub Pages** (main) | https://261207w.github.io/Claude-Games/ (hub at `/hub/`, zip at `/claude-games.zip`) | GitHub Actions workflow `.github/workflows/pages.yml` runs on every push to `main` (and by hand via workflow_dispatch). It runs `python3 tools/build_site.py public _site` and deploys `_site`. | Free, unlimited. Pages Source is set to "GitHub Actions" (Wes did this 2026-12-10). |
| **Netlify** (RETIRED 2026-12-10) | https://exo-core-tidal.netlify.app (site `exo-core-tidal`) | Frozen at publish #4. `netlify.toml` (repo root, copy in public/) has `[build] ignore = "exit 0"`, so every Netlify build is skipped. | Wes can delete the site in the Netlify dashboard whenever (Site configuration > Delete site). Don't remove netlify.toml until then. |

Pages is served from a **subpath** (`/Claude-Games/`), so every link must be relative. Netlify Forms are gone; everything goes to the backend.

### How to hard publish (only when Wes says so)
1. Make a fresh shallow clone: `git clone --depth 1 https://github.com/261207w/Claude-Games`.
2. Fetch each branch you're shipping with an explicit refspec: `git fetch --depth 60 origin "+refs/heads/<b>:refs/remotes/origin/<b>"`.
3. Make a local `release` branch from `origin/main` and merge each branch into it (hub, games, ideas, infra, docs/handover). Resolve `public/games.json` by hand: the hub/infra branches own the top-level keys and each game branch owns its own entry. `python3 -I tools/preview/build.py --live` builds a merged `public/` the same way the preview does, without the preview tweaks, which helps you check the merge.
4. Test locally: `cd public && python3 -m http.server`, then use Playwright at the four sizes. Open each game and check back-to-hub, from a URL under a subpath too (for example serve the repo root and open `/public/`).
5. Update the publish count and branch table in this file (on the release branch).
6. Run `git -c push.negotiate=true push origin release:main` **once**.
7. Watch the deploy: `gh api "repos/261207w/Claude-Games/actions/runs?per_page=3" --jq '.workflow_runs[]|[.id,.status,.conclusion]|@tsv'`. If the run failed for a transient reason, re-run it with `gh api -X POST repos/261207w/Claude-Games/actions/runs/<id>/rerun-failed-jobs`.
8. Check the live site with WebFetch on `https://261207w.github.io/Claude-Games/games.json` (the sandbox blocks curl to *.netlify.app; WebFetch works).
9. Update project memory, the project-files copy and the Drive copy of this doc, and notify Wes with the link.

### Publish history
| # | When (UTC) | main | What |
|---|---|---|---|
| 1 | 2026-12-10 early | 4a4f18d | hub 2.1, Red Button 0.1.0, Exo 1.7.3 |
| 2 | 2026-12-10 02:52 | 0723dff | hub 2.6, Exo 1.9.0, RB 0.7.0, Prism 0.9.0, Echo 0.7.1, Glimmerkin 0.1.0, ideas 9 |
| 3 | 2026-12-10 10:47 | b761104 | hub 2.6.1, Exo 2.1.0, RB 0.8.0, Prism 0.9.1, Echo 0.8.0, Glimmerkin 0.1.1, Glasshouse 0.2.0, Rattle 0.1.0, ideas batch 2 |
| 4 | 2026-12-10 ~15:50 | 722c798 | **Switch to GitHub Pages.** hub 3.2.2 (public/hub/), backend URLs in games.json, Pages workflow + zip, Exo 2.1.1, Flood your town 0.1.0, ideas batch 6 (200), HANDOVER v1.0. First Pages run 48584828463 failed only because the Pages source wasn't set yet; it was re-run and succeeded at 15:55. |
| 5 | 2026-12-10 16:22 | 04a9af8 | hub 3.3.0 (DEMOS section, platform limits), 3 new demos: Interference, Afterimage, Chladni (0.1.1, with the cg-kit capture & feedback kit), ideas 197, demo flags, Netlify retired (netlify.toml), handover v2.1, tools/preview builder merged. |
| 6 | 2026-12-10 ~20:30 | (see git log) | hub 3.3.1: Vaporwave + Forest themes, new sounds (theme chord, demo blip, blocked buzz, flip whoosh), handover v2.2. |
| 7 | 2026-12-10 ~20:25 | (release merge; see git log) | hub 3.4.0: 4-way rating replaces Vouch (backend Code.gs updated, Wes to redeploy), 3D cartridge into console, less repeated info, no NEW tags, captures banner experimental, Echo promoted from demo. |
| 8 | 2026-12-10 ~20:58 | (release merge; see git log) | hub 3.5.2: 3D console with slot, voted ideas sink in + Undo, scroll with pull-out, version at top, bookcase Classic, tactile sounds. Flood your town 0.2.0 and Rattle 0.2.0, both out of demo. |
| 9 | 2026-12-10 ~21:00 | (release merge; see git log) | hub 3.5.3, shared kit 1.0.1 (corner capture/feedback button hidden in all games; data-button="on" restores it), Flood your town 0.3.0 (phone support). |
| 10 | 2026-12-11 ~01:20 | (release merge; see git log) | hub 3.5.4 (ratings carry live hub version), Warhead 0.1.0 (new, not demo; 15 MB incl. on-device face scanner in games/warhead/mp/). |
| 11 | 2026-12-11 ~03:55 | (release merge; see git log) | hub 3.5.5, Spectrogram 0.1.0 (demo; first cartridge from the idea-to-cartridge process, games-src/_templates/CARTRIDGE-PROCESS.md). |
| 12 | 2026-12-11 ~04:50 | (Rattle thread, direct push) | hub 3.5.6, Rattle 0.3.0. |
| 13 | 2026-12-11 ~04:30 | (Flood thread, direct push) | hub 3.5.7, Flood your town 0.4.0 (Arcade mode). |
| 14 | 2026-12-11 ~04:45 | (Rattle thread, direct push; commit says #13) | hub 3.5.8, Rattle 0.4.0 (Pig). |
| 15 | 2026-12-11 | (Glasshouse thread, direct push; commit says #14) | hub 3.5.9, Glasshouse 0.3.0. |
| 16 | 2026-12-11 | (Flood thread, release merge; commit says #15) | hub 3.5.10, Flood your town 0.5.0. |
| 17 | 2026-12-11 ~15:55 | (Rattle thread, direct push) | hub 3.5.11, Rattle 0.5.0 (Yatzy, custom dice colours). |
| 18 | 2026-12-11 | (Listening Post thread) | hub 3.5.12, Listening Post 0.1.0 (merges Spectrogram, Chladni, Interference). |
| 19 | 2026-12-11 | (Glasshouse thread) | hub 3.5.13, Glasshouse 0.4.0. |
| 20 | 2026-12-11 ~16:10 | (Rattle thread, direct push) | hub 3.5.14, Rattle 0.6.0 (Liar's Dice). |
| 21+ | 2026-12-18 ~01:00 | (Rattle thread, direct push) | hub 3.5.18, Rattle 0.7.0 (toy box pack). Earlier hub 3.5.15-3.5.17 publishes by Flood/Listening Post threads. |

### Offline zip
`python3 tools/offline.py <public dir> <zip>` builds a copy that works from disk (file://). It inlines games.json and ideas.json into the hub, points Play at `games/<id>/index.html`, patches back links, and keeps votes local. Pages serves it as `/claude-games.zip`, and the hub's Settings > Download all games links to it.

---

## 6. Branches (2026-12-10 16:00 UTC)

Claude sessions clone the repo **shallow**: fetch other branches with explicit refspecs, and push with `git -c push.negotiate=true push`. Git **tags can't be pushed** through the Claude proxy, so archive with a branch instead.

| Branch | Head | State |
|---|---|---|
| `main` | publish #6 | LIVE = publish #6 (hub 3.3.1 came from `hub/themes`). Every branch below is merged into it, except where noted. |
| `docs/handover` | 8ab08b2 | Merged in publish #5. Edit HANDOVER.md on a fresh `docs/*` branch off main next time. |
| `hub/redesign` | 79e74bf | Stale (3.2.2). Hub work now continues from main; 3.3.0 came from `hub/demos`. |
| `hub/demos` | | Hub 3.3.0, merged in publish #5. |
| `ideas/batch-6b` | | Retired Interference, Afterimage, Chladni from the idea shelf (197 left). Merged. |
| `game/interference`, `game/afterimage`, `game/chladni` | | 0.1.1 demos, merged in publish #5 (branches reset to main afterwards). |
| `infra/backend` | 3101014 | Backend, Pages workflow, build_site.py, decision weights. On main. |
| `tools/preview` | b797001 | Preview builder (supports public/hub/, file manifest, lean publishes, `--live`). Merged to main in publish #5. |
| `ideas/batch-1..6` | batch-6 114be28 | Idea shelf; batch-6 holds all 200 ideas (each batch branched off the one before). On main. |
| `game/exo-core` | 009b3ce | 2.1.1, on main |
| `game/red-button` | 2a3b937 | 0.8.0, on main |
| `game/prism-lab` | 254be9c | 0.9.1, on main |
| `game/echo` | 08992ba | 0.8.0, on main |
| `game/echo-maze` | b1b01aa | Archive of the old Echo maze game (v0.1–0.7.1). Never merge it. |
| `game/glasshouse` | e7c8234 | 0.2.0, on main |
| `game/glimmerkin` | f22736b | 0.1.1, on main (back burner) |
| `game/rattle` | 5f9b812 | 0.1.0, on main |
| `game/flood-your-town` | 2bdb00b | 0.1.0, on main |

New work: branch off the current `main` (or keep using the game's branch after merging main into it).

---

## 7. The games (11 live: 3 polished + 8 demos)

General build pattern: edit the source in `games-src/<id>/`, run its build, and copy the built single file to `public/games/<id>/index.html`. Bump the version in the code, CHANGELOG.md and games.json. Commit to `game/<id>` and push the branch. Republish the test artifact from a copy **under /home/user** (publish_files refuses /tmp), then refresh the preview hub.

Testing everywhere: `pip install playwright`, then launch with `executable_path="/usr/bin/google-chrome"` (Playwright's own browser download is blocked). Serve over `python3 -m http.server`.

Artifacts that collect play data must have the `db` capability declared (`declare_capabilities`) **before** publishing. Pages with a db get no automatic thumbnail, so publish a `thumb.jpg` and add `<link rel="artifact-thumbnail" href="thumb.jpg">`.

| Game | Version | iterations | Test artifact |
|---|---|---|---|
| Exo Core | 2.1.1 | 15 | https://claude.ai/artifact/8k7pkrGJbPf7jA58bzoy5D |
| Red Button | 0.8.0 | 9 | slug 6dca8d79-47af-4e33-a75c-b05a9b81f741 |
| Prism Lab | 0.9.1 | 10 | https://claude.ai/artifact/PW2CzsekeRBGbqr2U3rF5p |
| Echo | 0.8.0 | 9 | https://claude.ai/artifact/DrzwYzy4kaSHTv6VRGcNET |
| Glimmerkin | 0.1.1 | 2 | https://claude.ai/artifact/GVeWnHnznXjecNMqrHkaBA |
| Glasshouse | 0.2.0 | 3 | https://claude.ai/artifact/Mdw8qo7j9b8pcdoxfP1aHb |
| Rattle | 0.1.0 | 1 | https://claude.ai/artifact/FGAJJ3wLYhqnPY1SVCUXMd |
| Flood your town | 0.1.0 | 1 | slug aa7ba10e-9ad2-4358-813c-538e70c45f37 |
| Interference (demo) | 0.1.1 | 2 | none yet (test on the live site) |
| Afterimage (demo) | 0.1.1 | 2 | none yet |
| Chladni (demo) | 0.1.1 | 2 | none yet |

### 7.1 Exo Core (`exo-core`), the main focus game
- One-button arcade survival: spin a shield round the core, block everything that comes in, build combos and cash out. Multiplayer exists and is good, so leave it alone.
- **2.1.1 TIDAL**, live. Paused while low credit mode is on, but it's the next focus when Wes asks.
- Source: `games-src/exo-core/r6/` is the current round; r1–r5 are history. The version is `GAME_VERSION` in `r6/gyre-view.js`. Core CV is 5, and the bots file must match it.
- Build: `cd games-src/exo-core && python3 tools/mkartifact.py r6` writes `final/gyre-artifact.html`. It keeps the existing file's `<head>`, so make head edits there. Copy the result to `public/games/exo-core/index.html`.
- After any change to `r6/gyre-core.js`: re-record the arena bots with `node tools/mkbots.js` (about 10 min), then run `node tools/mptest.js` and `node tools/invariants.js r6/gyre-core.js` (about 5 min).
- Changelog: `docs/CHANGELOG.md` (a table plus sections, newest on top), shown in the game. Process notes are in `PROCESS.md` and `docs/NEXT.md`.
- Title screen: the version button (opens the changelog) and an ALL GAMES hub button; Esc on the title goes to the hub. goHub uses a relative `../../` when the game is under `/games/<id>/`. Sub-screen back buttons sit top-left (`backRect/drawBackBtn`).
- Art: `tools/art.py` (spine, label) and `tools/art2.py` (cover, banner, back), drawn with PIL.
- Test artifact slug `3eb52864-bbe0-42f6-9e1f-104337e80694` (db declared).
- Data: artifact db collection `runs` (`runs-dev` in dev mode), saved on pause, on leaving to the menu and at game over. Seed plus the run-length-encoded button log replays a run exactly. `tools/analyse.js` replays saved runs; bot sims fill the gaps.
- Review doc: https://claude.ai/artifact/B9gQVt8EEhkDMbkrf1ePQC.
- Wes's open wishlist (2.1.0 already did carriers bomb/coin/ward, laser and buddy powerups, magnet pull, the killed-by card, the upgrade callout and the iOS fix):
  - more positive and coin-filled modifiers;
  - bomb-modifier enemies (about 1 in 20, upgradable to 1 in 10, with an upgradable chain blast radius);
  - a more forgiving shield suck-in;
  - an eye-catching skill-tree pop-up on death;
  - a death screen naming the killer, with a diorama and a codex entry;
  - extra shield types;
  - the Pickets/Seesaw twin (docs/NEXT.md);
  - a bigger landscape skill tree on phones.

### 7.2 Red Button (`red-button`), Claude's own experiment
- A clicker. Presses are the currency. Pressers earn while idle. Heat multiplies presses but overheats. A lucky gold button appears now and then. There are upgrades, Rebuild (prestige, paid in rubber), achievements, away earnings at FULL speed (Wes: no half speed), a news ticker and an ending.
- Wes put Claude in charge of it. Its own dev cycle is written in `games-src/red-button/DESIGN.md`: review, pick 1–3 changes, build, run the checks, sim and screenshots, bump the version, commit, test artifact. That hourly cycle is suspended in low credit mode.
- **0.8.0**, live, PAUSED. Wes playtests next.
- It's a single file, `public/games/red-button/index.html`, with no separate build. `inject_changelog.py` injects the in-game changelog from `CHANGELOG.md` between the CHANGELOG markers. The in-game **"How this was made"** page must be updated every version. Tools are in `games-src/red-button/tools/`; review notes are in REVIEW.md.
- Data: the `TL` object writes db collection `sessions`, one doc per session, saved every 2 min and on hide. Review: db_list `sessions` to a JSON file, then run `node games-src/red-button/tools/analyse.js file.json`.
- Next ideas (DESIGN.md): a rubber shop, sound that gets heavier with heat, skins from achievements, a daily bonus, more late-game pressers.

### 7.3 Prism Lab (`prism-lab`), Wes's own idea
- Light physics puzzle: split white light with prisms, bounce it with mirrors, and use lenses and filters to fill colour dots. Light runs on R650/G532/B450 nm channels with exaggerated Cauchy dispersion, Snell's law and total internal reflection, and colours mix additively. The board is 1000x700, rotated 90° in portrait. 5 chapters, 20 levels, hints (ghost solution pieces), a dev-mode sandbox and a graphics quality setting.
- **0.9.1**, live, PAUSED.
- Source: `games-src/prism-lab/src/` (engine.js, levels.js, game.js, art.js), with `VERSION` in src/game.js. Build: `python3 games-src/prism-lab/build.py`, which injects CHANGELOG.md (entries "## vX (date) — title" plus "- " bullets).
- After any level change, run `node games-src/prism-lab/tools/solve.js`. The solver is random, so rerun it before believing NO SOLUTION. Par must match its output. `SOL=1 R=60` regenerates `sol`. Saves are keyed by level NAME, so renaming a level loses its stars.
- Test artifact slug `b6365d15-1598-4a3a-a70f-6bcd0348d577` (db + thumb.jpg). `?debug` exposes `PLDebug`.
- Data: `TEL` in game.js writes one record per attempt to db `plays` and to localStorage `prismlab.plays`. Summarise with `tools/analyse.js`.
- Next: a real play-data review once Wes plays, and a tilting marble mode (Wes's other idea, to combine with this one).

### 7.4 Echo (`echo`)
- 3D see-by-sound game in three.js. **Night Flight** (v0.8.0): a bat flies down an endless procedural cave, and each click lights it up briefly. Moths give more clicks. 5 zones. The old maze version is archived on `game/echo-maze`, because Wes found mazes not fun.
- **0.8.0**, live, PAUSED.
- Build: `cd games-src/echo && npm i && node build.mjs`, then copy `dist/index.html`. Code: src/core.js, main.js, skins.js, template.html. `?debug` exposes the `EchoDebug.runs(n,...)` bot.
- Test artifact slug `6828d0d6-fe0b-409f-8d29-1cb5c3b989e8`.
- Data is local only: localStorage `echo.flightData`, last 150 flights. **Next:** move it to an artifact db. The Ricochet prototype is the backup concept (DESIGN.md).

### 7.5 Glasshouse (`glasshouse`)
- Wipe the fog off a bus window to spot things: routes N1–N3, four streets, snow, 18 targets, 6 rare sightings, a sketchbook.
- **0.2.0**, live, PAUSED. v0.3 (polish, sound, art, iPhone feel, self-review) isn't started.
- Single file. Notes, changelog and `make_art.py` are in games-src/glasshouse/. Test hooks: `window.__gh`.
- Test artifact slug `a71ee931-fb4e-4cdb-994b-09ea294c8b46`. The artifact copy points the hub button at the live site with target=_top. Data: db `runs`, one doc per ride.

### 7.6 Rattle (`rattle`)
- Real 3D dice trapped in the phone: tilt to roll (three.js r170 + cannon-es). Fallbacks: drag to tilt, flick, arrows/WASD, Space/R.
- **0.1.0**, live, idle.
- Build: `cd games-src/rattle && npm i && node build.mjs` (`--artifact` gives dist/artifact.html with the thumbnail tag).
- Claude artifacts **block motion sensors**, so tilt only works on the real site.
- Test artifact slug `737dd3f7-47b1-4fa4-a1b1-d7b1a9d2e98c`. Data: db `sessions`.

### 7.7 Flood your town (`flood-your-town`), PC only
- Pick a real place, and you get about a mile square (configurable) of satellite ground and 3D buildings inside a glass tank. A tap at the top pours a GPU shallow-water sim. Lots of settings; dev mode unlocks maximum map and water resolution and scale.
- **0.1.0**, live since publish #4, paused.
- Build: `cd games-src/flood-your-town && npm install && node build.mjs` writes dist/index.html and dist/artifact.html. Art: `python3 -I games-src/flood-your-town/make_art.py` from the repo root.
- Data sources (free, no keys): Nominatim search, Esri World Imagery, AWS Terrarium elevation, Overpass buildings (3 mirrors). Artifacts block outside fetches, so the test artifact only offers "Demo town". Real towns work on the live site.
- Test artifact slug `aa7ba10e-9ad2-4358-813c-538e70c45f37` (db `sessions`).

### 7.8 Glimmerkin (`glimmerkin`), BACK BURNER
- An original creature-catching RPG in a customisable retro handheld frame, made for Wes's brother. Wes doesn't like the genre, so **do no work on it unless Wes asks**. Decision weights multiply it by 0.1.
- **0.1.1**, live.
- Build: `python3 games-src/glimmerkin/build.py` (asserts that VERSION in engine.js equals the top changelog entry). Art: `tools/art.py`. Canvas 160x144 with a 5x7 bitmap font.
- Test artifact slug `7d790621-c5ae-4be7-ade7-453f27d93249`. Data: db `plays`, summarised by `tools/analyse.js`.

### 7.9 Demo trio: Interference, Afterimage, Chladni (made 2026-12-10 by the demos thread)
- All three share `games-src/_demo-shell/`: `shell.html` (title with DEMO tape, version button + changelog, settings with sound, back to hub `../../`, Esc handling, iOS no-select, safe areas, anonymous play stats kept in localStorage `<id>:plays` and sent as `usage` only when the hub opt-in `cg:shareData` is on), `build.py <id>` (writes public/games/<id>/index.html from games-src/<id>/{meta.json, game.js, game.css, game.html, settings.html, CHANGELOG.md}; version = top CHANGELOG entry) and `make_art.py <id> <screenshot> <crop>` (spine/label/cover/banner/back from one clean screenshot). The shell loads `cg-kit.js` (copied into each game folder, data-dy=56 under the gear) and hands its stats to `cgKit.usage`.
- **Interference** (`interference`): ripple tank; every pointer drops a wave source, waves summed on a low-res grid. Presets: two slits, ring, beam (steerable phased array), random. Views: ripples, heat, quiet lines. Keyboard cursor.
- **Afterimage** (`afterimage`): stare at a dot on a chroma-flipped picture (luma kept), then it turns grey (or white) and your eyes paint the colours back. 4 drawn pictures + Your photo (file picker, no camera permission). Asks "Did you see colour?" (stats yes/no).
- **Chladni** (`chladni`): sand on a square plate; modes cos(n pi x)cos(m pi y) - cos(m pi x)cos(n pi y); grains random-walk with step ~ |shape| x resonance so they gather on nodal lines. 12 resonances spread across 110-1760 Hz, pattern book (localStorage `chladni:found`), hum follows the slider.
- Next ideas: Interference: drag-to-place slits/walls and a pitch drone per source. Afterimage: more illusions (lilac chaser), share result. Chladni: circular/guitar-shaped plates, mic input (play a real note).

### Adding a new game (checklist)
1. Build it to the section 3 rules.
2. Create `public/games/<id>/` with index.html and all the art.
3. Add a games.json entry, appended or replacing a "soon" slot, with platforms, version, updated, iterations and back.
4. Put the source in `games-src/<id>/` with a CHANGELOG.md, on branch `game/<id>`.
5. Test at the 4 sizes and on a subpath.
6. Publish a test artifact (db declared, thumb.jpg) and refresh the preview.
7. Tell Wes the version and ask before hard publishing.
8. If the game came from the idea shelf, mark it in pool.py so the ideas build drops it.
9. Update this file.

---

## 8. The hub

- **v3.3.1**, live since publish #6 (`public/hub/index.html`, with `public/index.html` forwarding to it).
- **Demos (3.3.0):** games.json `demo:true` games get amber cartridges with hazard tape and a DEMO stamp (spine, 3D cart label tape, drawer tag), after a yellow DEMOS warning-sign divider. Order is always games, demos, ideas (`grp()` in build; drag order applies within groups).
- **Platform limits (3.3.0):** Play is replaced by "PC only / Phone only" when this device (phone = coarse pointer and no fine pointer) isn't in `platforms`. Settings > Ignore platform limits (`hubAnyPlat`) allows it.
- **Shelf:** games stand on wooden shelves as cartridge spines, showing the version and a NEW tab if `updated` is under 48 h old.
- **Opening a game:** tap or click a spine and the cartridge pulls out (leaving a gap) and swings round as a solid 3D box showing `label.jpg`. Flip it (tap, click or drag; it snaps to 0° or 180°) to see `back.jpg` with the description. Play slides the cartridge into the console slot at the bottom and fades to black before the game opens.
- **Sound:** synth music and sound effects made in WebAudio (no audio files), with mute top-left.
- **Settings:** music and SFX toggles, 8 themes (`hubTheme`), "Show ALL ideas", "Help improve the games" (`cg:shareData`), Download all games, What's new (CHANGELOG-hub.md) and the version.
- **Ideas:** teal see-through cartridges after a lightbulb IDEAS marker. 3 random ideas always show, re-picked on each load, and ideas fill the rest of the last shelf (a new shelf if fewer than 3 fit). Each idea has "Vouch for this game" and "I'm interested". "+ Suggest a game" makes a local idea cartridge (`hubSug`) and sends the suggestion to the backend. Votes and suggestions go to the backend.
- **Also:** a Roadmap button, and a captures band under the title (sample art until real captures arrive; it filters to the game you open). Drag to rearrange (`hubOrder`).
- Hub test artifact (old v2.6 build): https://claude.ai/artifact/8LC3R4sckKddf1NLfAAYSU.
- WIP, paused: version history (play old versions). `tools/list-game-versions.py` finds past versions from main's commit subjects. The plan is `public/archive/<id>/<ver>/` + `public/versions.json`, with an injected `<base>` and a localStorage key prefix so old builds don't touch new saves.
- Known: "Download icon" does nothing inside artifacts (downloads are blocked there).

---

## 9. Private preview hub (soft publish)

- Public link that never changes: **https://claude.ai/artifact/KMfYSTrLov8o75wPLPbLy9**, slug `94a71fa8-65b1-49c7-80b5-320bd2a69a74`. It's shared **public**, so a republish needs `shared_live:"public"` and `artifact_title` (take both from `get_artifact`).
- Builder: `tools/preview/build.py` on branch **`tools/preview`** (b797001). Check out that branch, or copy the script from it.
- Refresh:
  1. Clone to `/home/user/claude-games`, then run `git fetch origin tools/preview && git checkout tools/preview`.
  2. Run `python3 -I tools/preview/build.py`. It fetches all branches, writes `/home/user/claude-games-preview/` and prints a `PUBLISH_FILES` list (only the changed files, thanks to a manifest).
  3. Call `get_artifact` to get the base_version, then `publish_files` with the slug, base_version and file list, plus shared_live and artifact_title.
  4. Run `python3 -I tools/preview/build.py --published`. It saves `/mnt/project-files/preview/last-published.json`, which drives the NEW badges.
  5. Send Wes a PushNotification.
- Merge rule: main is the base. A `hub/*` branch ahead of main supplies the hub files. A `game/<id>` branch ahead of main supplies `public/games/<id>/` and its games.json entry. The newest `ideas/*` branch supplies the ideas. The preview rewrites back-to-hub links and shows a "Private preview, not live" note. `--live` builds the same merge without these preview tweaks.
- Latest: build 32, about 15:55 UTC 2026-12-10.
- **The preview collects no play data** (no db declared), and Wes plays there mostly.

---

## 10. Gameplay data

- **Inside Claude artifacts:** each game has its own `claude.use("db")` collection (listed per game above). Read it with `db_list` or `db_query`, then run the game's `tools/analyse.js`. Exo Core is the reference pattern: seed plus input log, outcome numbers, a random run id.
- **On the live website:** the backend is ready, but **no game sends usage yet**. Each game needs the `usage` POST, gated on `localStorage cg:shareData === "1"`, as described in BACKEND.md.
- Always anonymous: a random session id, and no names, typed text, exact location or device ids.

---

## 11. Backend (Google Apps Script on backendclaude0@gmail.com)

- **Status: LIVE.** Wes deployed it 2026-12-10 at about 15:41–15:47 UTC. Smoke tests passed for ping, captures list, votes, export refusal without the key, and feedback; there's one test row with game "backend-test" in the feedback tab. Capture upload isn't tested yet, because a test picture would show publicly. The data pull with the read key was tested at 15:48.
- Owner account: **backendclaude0@gmail.com** (Wes's dedicated Google account for Claude projects; older notes, SETUP.md and Code.gs comments say "claudebackend0", which is wrong). Claude can't sign in, so Wes does anything in the Google UI. The "Claude Games backend" Drive folder is shared with Wes's main Google account, so the Claude Google Drive connector can read and write it.
- Web app URL: in `public/games.json` (`backend`, `captures`, `usage`) and in SECRETS.md. The deployment ID, Drive folder link, spreadsheet link and **READ KEY are only in `/mnt/project-files/SECRETS.md`**.
- Code: `tools/backend/Code.gs`. Setup steps: `tools/backend/SETUP.md`. Formats: `BACKEND.md`.
- **Updating the backend:**
  1. Edit Code.gs on a branch.
  2. Wes pastes it into the Apps Script project "Claude Games backend" (signed in as backendclaude0) and saves.
  3. He picks **Deploy > Manage deployments > pencil > Version: New version > Deploy**. The URL stays the same.
  4. Never pick "New deployment": that changes the URL, and games.json and SECRETS.md would both need updating plus a hard publish.
- Endpoints, all POSTed as `Content-Type: text/plain` JSON to avoid a CORS preflight (Apps Script can't answer one):
  - `capture` {game, version, data: dataURL ≤ 2 MB}
  - `usage` {game, version, session, platform, data ≤ 40 KB}
  - `feedback` {game, version, platform, text ≤ 2000}
  - `suggest` {name, text, platforms}
  - `vote` {kind vouch|interest, id, session}
  - GETs: `?limit=120[&game=id]` for the captures list and `?action=votes` for votes. Export needs the read key.
- Storage: Drive folder "Claude Games backend" holds `captures/<game>/`, `captures/_pending/` and "Docs (how it works)", plus the spreadsheet "Claude Games data" with tabs usage, feedback, suggestions, votes, captures and summary. Wes can read the spreadsheet directly.
- Daily caps: 300 captures, 20k usage rows, 1k feedback, 300 suggestions, 5k votes.
- Moderation: setting `AUTO_APPROVE_CAPTURES = false` and redeploying holds new captures in `_pending` until Wes drags them into the game's folder. Deleting a picture from Drive removes it from the hub within 5 min.
- Pulling data (Claude): `CG_BACKEND_URL=<url> CG_BACKEND_KEY=<key> python3 -I tools/backend/pull.py` writes to `data-pull/`, which is git-ignored and must never be committed. The sandbox network allows script.google.com and script.googleusercontent.com. The first request after a cold start can take about 60 s, so use `curl -L -m 100`.
- If the read key leaks: change it in the script, redeploy as a new version, and update SECRETS.md and memory.

---

## 12. Ideas pipeline

- Concept cartridges on the hub come from `public/ideas.json` + `public/ideas/<id>/{spine,label}.jpg`. **200 ideas** as of batch 6. Source: `games-src/ideas/`:
  - `IDEATION.md`: the method, plus a "Lessons" section;
  - `pool.py`, `pool4.py`, `pool5.py`, ...: the idea data;
  - `scenes*.py`: the art;
  - `build.py`: renders the art, the json and `batches/batch-N.md`.
  
  Run it with `python3 -I games-src/ideas/build.py` from the repo root.
- Method: seeds (a verb plus a system, inversion or constraint card), then a toy test, then the core loop, then a score out of 25 (Novelty/Toy/Feel/Breadth/Platform), then a filter (novelty ≥ 3, no clash with existing games, distinct verbs).
- Lessons from round 2:
  - device-native beats screen-native;
  - real beats made-up;
  - the five-second wow;
  - toy first, game optional;
  - personal hooks.
  
  Losers: job simulators, story-heavy ideas, known genres with a new skin, feel the browser can't deliver (no vibration on iPhone), and filler from volume drift.
- Batches:
  - 1: 10 ideas.
  - 2: +4, 3 retired.
  - 3: +25.
  - 4: +50. 25 phone-first and 25 PC-first, with `primary` + `platforms` fields, emoji poster art and a MADE FOR pill.
  - 5: +50, same split, plus Wes's "Spy Text".
  - 6: +64 with gold-star spines, 200 total.
  
  All are live.
- Next batch: a new branch `ideas/batch-N` off the latest one, a new `poolN.py` added to the loop in pool.py, with the rows carrying the batch number. When an idea becomes a real game, mark it in pool.py so the build skips it. Paused until Wes asks.

---

## 13. Choosing what to build next (groundwork, not switched on)

`DECISIONS.md` + `tools/decisions/weights.json` + `rank.py`:
- **New-game score** = source (human 3.0, Claude 1.0) + 1.0 per vouch + 0.4 per "interested" + 0.04 × generator score + a waiting bonus (0.1 per week, max 1) + 0.3 if the idea works on both platforms.
- **Improve-game score** = 0.5 + 0.05 per session (last 7 days) + 0.6 per feedback message (last 30 days) + 0.1 per capture + 1.5 if the game has fewer than 5 versions. Glimmerkin is multiplied by 0.1.
- **Picking:** one of the top 10 is drawn with probability ∝ e^score, seeded by the date. Set `pick.mode:"top"` to always take the highest.
- **A cycle:** pull.py, then rank.py, read the feedback, plan, build on a branch, soft publish. Going live stays Wes's call. Only run this if Wes switches it on.

---

## 14. Roadmap and open items

1. Ship `docs/handover` (this doc + diagram) with the next hard publish.
2. Per-game **captures + usage + feedback**, one game at a time, following BACKEND.md (Exo Core first, most likely). Then test a real capture upload end to end.
3. **Exo Core wishlist** (7.1). Exo is the main focus.
4. Netlify is retired (builds skipped). Wes can delete the site in its dashboard whenever; old exo-core-tidal links then stop working.
5. Hub: version history (archive), roadmap content, real captures in the band.
6. Paused games' next steps: Glasshouse v0.3, Echo db data, Prism marble mode, Rattle polish, Flood your town v0.2, Red Button rounds.
7. The auto-pick cycle (13), only if Wes switches it on.
8. Small fix: correct "claudebackend0" to "backendclaude0" in tools/backend/SETUP.md and the Code.gs comments.

---

## 15. Claude project specifics (for a Claude taking over)

- Project "Website Games". The coordinator talks to Wes in the project chat; each game has its own thread. Only the coordinator can start threads.
- Project memory: `/channel_private/`. MEMORY.md is the index; there are topic files hub.md, preview.md, backend.md, exo-core.md, echo.md, rattle.md, flood-your-town.md, glasshouse.md, glimmerkin.md, prism-lab.md, ideas.md and gameplay-data.md.
- Shared files: `/mnt/project-files/`, which holds HANDOVER.md, SECRETS.md, `handover/` (diagram + guide), `hub/` (screenshots, zips, templates), `ideas/` (batch contact sheets) and `preview/last-published.json`.
- Google Drive connector: reaches the shared "Claude Games backend" folder, including "Docs (how it works)" (id 1eOqBDGUXlkKWHMbaeMQ--eikU0vxRWET).
- Older HUB.md and GAMES_GUIDE.md copies were uploaded to threads as files. The repo versions are newer: use those.

---

## 16. Known issues and gotchas

- **Claude artifacts block network fetches and outside images** (Flood your town shows only Demo town there, and backend calls fail). They also **block motion sensors** (Rattle tilt) and **downloads** (the hub's Download icon). Test those features on the live site.
- Artifacts can't attach files from /tmp, so publish from copies under /home/user.
- A db artifact needs `declare_capabilities` first and a manual thumb.jpg.
- The preview hub collects no play data, and Wes mostly plays there, so real data is thin.
- The Claude sandbox proxy:
  - blocks curl to *.netlify.app (use WebFetch);
  - drops the Overpass tunnel;
  - can't push tags;
  - only gives shallow clones (fetch with explicit refspecs, push with `-c push.negotiate=true`).
  
  Playwright needs the system Chrome.
- GitHub Pages lives under a subpath, so any absolute `/...` link breaks. Keep everything relative.
- Inside an artifact, navigating the frame (for example Play) can crash it, so test pages open games in a new tab.
- `games.json` is the one shared file, so conflicts happen there at publish time. Each owner touches only its own entry; the hub/infra branches own the top-level keys.
- Prism Lab saves are keyed by level name. Exo Core bots must be re-recorded after core changes.
- `tools/deploy.sh`, `.netlify/netlify.toml` and the guide's old deploy line are obsolete.
- The repo is public: check every commit for secrets.

---

## 17. How to take over in the first hour

1. Read this file and look at the diagram. Then read `HUB.md`, `GAMES_GUIDE.md`, `BACKEND.md` and `DECISIONS.md` on main.
2. Read `/mnt/project-files/SECRETS.md` for keys and account details, and keep them out of the repo.
3. If you're a Claude in the project, run `memory_list /channel_private/` and read MEMORY.md plus the topic files.
4. Clone shallow, list the branches with `git ls-remote --heads origin`, and compare them with section 6. Anything newer means work happened after this doc: read those commits.
5. Check the live site (WebFetch `https://261207w.github.io/Claude-Games/games.json`) and the last Pages run (section 5).
6. Open the preview hub link and confirm it loads.
7. Check that the backend responds (`curl -L -m 100 "<backend URL>?action=votes"`).
8. Ask Wes, in one short plain message, what he wants worked on, and offer the idle list (section 14). Stay in low credit mode unless he lifts it.
9. Work on the right branch, ship test artifacts and soft publishes, report the version plus "not yet published", and **update this file** (all three copies) whenever anything here changes.

---

## 18. Changelog of this document
- v2.7 (2026-12-11 03:55): publish #11, Spectrogram 0.1.0 demo; cartridge process template in games-src/_templates/CARTRIDGE-PROCESS.md.
- v2.6 (2026-12-11 01:20): publish #10, Warhead 0.1.0 live (out of demo per Wes), hub 3.5.4. Backend Code.gs still not redeployed (ratings land as "[rating]" feedback rows).
- v2.5 (2026-12-10 21:00): publish #9, kit 1.0.1 hides the capture/feedback corner button everywhere (Wes: in the way); game threads must copy games-src/_kit/cg-kit.js 1.0.1, not older copies. Flood 0.3.0 on phone.
- v2.4 (2026-12-10 20:58): publish #8, hub 3.5.2 (3D console slot, voted ideas leave shelf with Undo, localStorage hubVoted), Flood your town 0.2.0 + Rattle 0.2.0 promoted out of demo. Warhead next.
- v2.3 (2026-12-10 20:25): publish #7, hub 3.4.0: 4-way rating (vote kind "rate", value 2/1/-1/-2) replaces Vouch; tools/backend/Code.gs updated for it and needs Wes to redeploy (paste + Manage deployments > New version) (until then ratings fall back to "[rating]" feedback rows). Captures banner now Settings > Experimental. Echo promoted out of demo.
- v2.2 (2026-12-10 20:30): publish #6 (hub 3.3.1: Vaporwave + Forest themes, new sounds). New rule: hub version bumps on every push to main. Publish #5 main = 04a9af8.
- v2.1 (2026-12-10 17:00): publish #5. Demo category + rule, hub 3.3.0 (DEMOS section, platform limits), 3 demo games (7.9), Netlify retired, branches updated.
- v2.0 (2026-12-10 16:10): full rewrite after publish #4 and the GitHub Pages switch. New sections on hosting and how to update the live site, a publish history, an updated backend (live; account is backendclaude0), Drive copies, 200 ideas, Claude project specifics, and secrets moved to SECRETS.md.
- v1.2 (2026-12-10): diagram + plain-English guide added (docs/).
- v1.1 (2026-12-10): backend deployed; secrets moved to the private SECRETS.md.
- v1.0 (2026-12-10): first full handover (merged to main in publish #4).
