# Claude Games: full handover

Last updated: 2026-12-10 15:40 UTC (handover doc v1.2)

This document lets any AI or developer take over Wes's "Claude Games" website with no other context. Read it top to bottom once, then use the "First hour" checklist (section 16). Where this document and the repo disagree, the repo (newest branch) is the truth; fix this document.

**KEEP THIS FILE CURRENT.** Whenever something relevant changes (a game ships a version, a branch is created or merged, a publish happens, a rule from Wes is added, a URL/slug/key location changes, the backend or hosting moves), update `HANDOVER.md` in the same piece of work. Two copies exist and must match:
1. `HANDOVER.md` in the repo root (branch `docs/handover` until Wes merges it to `main`; after that, on whichever branch you are working, merged with your next publish).
2. `/mnt/project-files/HANDOVER.md` in the Claude project's shared folder (the failsafe, always current, never waits for a publish).

Never write secrets (backend read key, tokens, passwords) into this file. **Keys, account names and private links live only in the Claude project's private files: `/mnt/project-files/SECRETS.md`** (never in the repo). If you can't reach that file, ask Wes.

---

## 0. Diagram: how it all fits together

![How Claude Games works](docs/how-it-works.png)

(Source: `docs/how-it-works.svg`. Plain-English version for Wes: `docs/HOW-IT-WORKS.md`. Copies of all three are in the Claude project files; Wes keeps copies in the claudebackend0 Drive folder "Claude Games backend". Redraw the diagram when the architecture changes.)

## 1. What this is, in one paragraph

Wes (GitHub `261207w`, not a coder) makes small browser games with Claude and puts them on one hub website that looks like a shelf of game cartridges. Live site: **https://exo-core-tidal.netlify.app** (Netlify site `exo-core-tidal`, site ID 7eebf7ea-29e6-44ab-ab96-3e8b0846f24e). Repo: **https://github.com/261207w/Claude-Games**. Pushing to `main` publishes the `public/` folder live through Netlify. Every game is a single self-contained `index.html` in `public/games/<id>/`, listed in `public/games.json`. Work happens on per-game branches; going live is batched and only on Wes's say-so, because Netlify publishes are limited. A private Claude artifact ("preview hub") mirrors the newest work on every branch so Wes can play test builds for free.

---

## 2. Wes: who he is and how to work with him

- Not a coder. Plain language, full sentences, never condescending. Sometimes he just wants a tool: be concise, blunt and honest.
- Take initiative on anything reversible (branches, test builds, preview refreshes, file edits), then say what you did. Ask before anything irreversible or that costs a publish.
- Every update message: what you did, what didn't fit, the version number, and whether it is **live** or **not yet published**.
- When a game reaches a pause, end the update with a few suggested next steps across research, new features, bug fixes and code fixes, for Wes to pick from.
- **LOW CREDIT MODE (Wes, 2026-12-10 08:13, still in force):** spend far fewer Claude credits. One thread/game at a time, only on Wes's ask. No autonomous dev cycles, idea batches, proactive rebuilds or "keep rolling" work. This overrides the older "AFK delegation" rule (coordinator soft-publishing freely while he's away).
- He likes: distinctive looks, motion with touch equivalents, sound design, visible version numbers + changelogs, experimental ideas (not "sloppy phone ad" games), real methods behind decisions.
- "STATUS CHECK" from Wes = brief overview: which games are active vs idle, what each active thread is doing, what needs Wes.
- When Wes asks for something to do, give an "idle list": idle games plus their suggested next steps.

### Vocabulary
| Wes says | Means |
|---|---|
| **Soft publish** (old name "Claude publish") | Refresh the private preview hub artifact. Free. |
| **Hard publish** (old name "Full publish") | Push to `main` = live on the website. Costs a Netlify publish. Wes only does this to share with friends. |
| **Release** | Soft publish, unless he explicitly says hard publish. |
| **Test artifact** | The per-game private Claude artifact for one game. |

When something is publishable, show Wes a card with two buttons: **"Soft publish"** and **"Hard publish"** (with what's going out and an estimate of hard publishes left).

---

## 3. Standing rules (every game, every update)

1. **Own your lane.** A game thread touches only `public/games/<id>/`, `games-src/<id>/` and its own entry in `public/games.json`. Never edit the hub to add a game. Always start from current `main` (plus your own branch), never a stale copy.
2. **Branches, not main.** Commit every update, even minor, to the game's branch (`game/<id>`) and push the branch. Push to `main` only when Wes says hard publish (or ask him if a change seems major). When you do publish, batch everything into one push and send Wes a phone notification with the link.
3. **Test artifact every update.** Republish that game's private Claude test artifact (same slug, so the link never changes) and link it. Then refresh the preview hub (soft publish) so it shows the new build. Notify Wes (PushNotification) whenever a new playable build or soft publish is ready, even while he's away; don't batch-hold these.
4. **Version everywhere.** Show the version on the title screen and in settings; bump every update; keep the games.json `version` and `updated` (ISO UTC, `date -u +%Y-%m-%dT%H:%M:%SZ`) current.
5. **Changelog button.** The version number is a button in the game's own style with small "View changelog" text under it, opening a scrollable in-game changelog. Keep `games-src/<id>/CHANGELOG.md` (newest on top) matching the version; most games inject it at build time.
6. **Devices.** Must work on iPhone Safari (portrait, landscape, safe areas/notch) and laptop, with touch-only, keyboard-only and mouse+keyboard. Pointer events, `viewport-fit=cover` + `env(safe-area-inset-*)`, no hover-only features, tap targets ≥ 44 px, `touch-action:none` on canvases, sound only after first input, nothing clipped. Test at **390x844, 844x390, 768x1024, 1280x720**.
7. **iOS no-select rule.** No tap-selectable HTML text/emoji/buttons: `user-select:none` / `-webkit-user-select:none` on everything except real text inputs. Use SVG icons rather than emoji glyphs for small buttons where possible.
8. **Back to games hub** button in every game, relative link `../../` (works on Netlify, GitHub Pages subpath and the offline zip), reachable by touch, mouse and keyboard. Esc on the title screen going to the hub is a nice extra.
9. **Netlify badge.** Keep corner buttons clear of the "Powered by Netlify" badge (bottom-right).
10. **Art.** Each game provides `spine.jpg` 160x800, `label.jpg` 1000x800, `back.jpg` 1000x800 (plain, subtle pattern, readable under text, no text), `cover.jpg` 900x900, `banner.jpg` 1200x630. Templates in `games-src/_templates/`. Refresh art only when the game has drifted noticeably.
11. **Platform tags.** games.json entries carry `"platforms": ["pc","mobile"]` (or just one). Flood your town is `["pc"]`.
12. **Gameplay data.** Every game collects relevant, anonymous play data and the thread reviews it before the next version (section 9).
13. **Captures, usage, feedback** (from hub v3.1/backend): Save image (+ Make GIF where motion matters), opt-in "Share captures with Claude Games" toggle (`<id>:shareCaps`), opt-in usage via hub-wide `cg:shareData`, and a Feedback box. Formats in `BACKEND.md` (section 10). Not yet added to any game: planned "one game at a time".
14. **Originality.** Original games only. No recreations of existing games, characters or IP (Glimmerkin must never use Pokémon/Nintendo/Game Boy names or looks).
15. **Links public** so Wes can share them (the preview hub artifact is public; per-game test artifacts are private by default, Wes shares them himself).

---

## 4. Architecture and folder layout

```
Claude-Games/
├── HANDOVER.md            this file
├── HUB.md                 hub rules + games.json/ideas.json spec (newest copy on hub/redesign)
├── GAMES_GUIDE.md         compatibility + art + captures rules for games (newest on hub/redesign)
├── BACKEND.md, DECISIONS.md   (infra/backend branch) backend formats; next-game picking
├── CHANGELOG-hub.md       hub changelog (shown in hub Settings > What's new)
├── public/                THE WEBSITE (only this is published)
│   ├── index.html         on main: the hub itself (v2.6.1). On hub/redesign: a forwarder to hub/
│   ├── hub/index.html     (hub/redesign) the hub page, uses <base href="../">, + icons
│   ├── games.json         list of games (only shared file)
│   ├── ideas.json, ideas/<id>/{spine,label}.jpg   concept cartridges (ideas branches)
│   └── games/<id>/        index.html + spine/label/back/cover/banner.jpg, fully self-contained
├── games-src/<id>/        each game's source, build scripts, CHANGELOG.md, design notes, tools
├── games-src/_templates/  spine/label templates
├── games-src/ideas/       idea generator (IDEATION.md method, pool*.py, build.py)
├── tools/
│   ├── offline.py         (hub/redesign) offline "download all games" zip builder
│   ├── list-game-versions.py  (hub/redesign) WIP version-history helper
│   ├── deploy.sh          OLD, ignore (deploy = push to main)
│   ├── preview/build.py   (tools/preview) builds the private preview hub
│   ├── backend/           (infra/backend) Code.gs, SETUP.md, pull.py
│   ├── decisions/         (infra/backend) weights.json, rank.py
│   └── build_site.py      (infra/backend) GitHub Pages site + zip builder
└── .github/workflows/pages.yml  (infra/backend) GitHub Pages deploy on push to main
```

Netlify publishes `public/` from `main` automatically (~1 minute) with no login needed. The `.netlify/netlify.toml` on hub/redesign is a leftover from the original workspace; ignore it.

### games.json entry (game)
```json
{"id":"<id>","name":"...","tag":"Genre · hook","status":"live","path":"games/<id>/",
 "version":"1.0.0","updated":"2026-12-10T01:15:42Z",
 "spine":"games/<id>/spine.jpg","label":"games/<id>/label.jpg","back":"games/<id>/back.jpg",
 "cover":"games/<id>/cover.jpg","banner":"games/<id>/banner.jpg",
 "color":"#hex","color2":"#hex","description":"...","platforms":["pc","mobile"],"iterations":1}
```
Top-level keys the hub reads (hub v3.2.2): `title`, `footer`, `backend` (Apps Script URL), `captures` and `usage` (same URL), `download` (zip URL). None of the backend URLs are filled in yet. `status:"soon"` placeholders are hidden by the hub; a new game replaces one or is appended. `iterations` drives default shelf order (most first); fallback derived from version.

---

## 5. Branches (state on 2026-12-10 15:30 UTC)

The repo is cloned **shallow** in Claude sessions; fetch other branches with explicit refspecs:
`git fetch --depth 5 origin "+refs/heads/<b>:refs/remotes/origin/<b>"`. Push with `git -c push.negotiate=true push -u origin <b>`. Git **tags can't be pushed** through the Claude proxy (use a branch instead).

| Branch | Head | What |
|---|---|---|
| `main` | (publish #4) | LIVE. Publish #4 (2026-12-10 ~15:50 UTC): hub 3.2.2 (public/hub/), backend + GitHub Pages workflow, Exo 2.1.1, Flood your town 0.1.0, ideas batch 6 (200), this HANDOVER.md; plus Red Button 0.8.0, Prism 0.9.1, Echo 0.8.0, Glimmerkin 0.1.1, Glasshouse 0.2.0, Rattle 0.1.0 |
| `hub/redesign` | 5529a1a | Hub v3.2.2 (not live), hub moved to public/hub/, offline.py, newest HUB.md/GAMES_GUIDE.md |
| `infra/backend` | 7ba0845 | Apps Script backend, Pages workflow, build_site.py, decision weights (not live) |
| `tools/preview` | 03039e7 | Preview hub builder |
| `ideas/batch-1..5` | batch-5 db858c7 | Concept cartridges; batch-5 has all 136 ideas (each batch branched off the previous) |
| `game/exo-core` | 009b3ce | Exo Core 2.1.1 |
| `game/red-button` | 2a3b937 | Red Button 0.8.0 |
| `game/prism-lab` | 254be9c | Prism Lab 0.9.1 |
| `game/echo` | 08992ba | Echo 0.8.0 (Night Flight) |
| `game/echo-maze` | | Old Echo maze version (v0.1–0.7.1), archive only |
| `game/glasshouse` | e7c8234 | Glasshouse 0.2.0 |
| `game/glimmerkin` | f22736b | Glimmerkin 0.1.1 (back burner) |
| `game/rattle` | 5f9b812 | Rattle 0.1.0 |
| `game/flood-your-town` | 2bdb00b | Flood your town 0.1.0 (888ee60 + ignore build output); not on main at all |
| `docs/handover` | | This document |

**Not yet live (waiting for a hard publish):** nothing as of publish #4. Every branch's work is on main.

### How to do a hard publish (only when Wes says so)
1. Fresh shallow clone; fetch every branch to ship with explicit refspecs.
2. Make a local `release` branch from `origin/main`; merge each branch in (hub, games, ideas, infra). Resolve `public/games.json` by hand: hub branch owns top-level keys + hub fields; each game branch owns its own entry.
3. Test locally (serve `public/` with `python3 -m http.server`, Playwright at the 4 sizes, open each game, check back-to-hub).
4. `git push origin release:main` **once**. Netlify publishes in ~1 minute.
5. Check live with WebFetch (curl to *.netlify.app is blocked from the Claude sandbox).
6. Update the publish count here and in project memory; notify Wes with the link.

**Hard publishes so far: 4** this month (Dec 2026): #1 main 4a4f18d, #2 main 0723dff (02:52 UTC), #3 main b761104 (10:47 UTC), #4 (~15:50 UTC, switch to GitHub Pages; Wes sets Pages Source to GitHub Actions). Netlify free tier is roughly 20 deploys/month; real balance unknown; estimate ~16 left. Once GitHub Pages is the main host, publishes are free and this limit goes away.

---

## 6. The games

General build pattern: edit source in `games-src/<id>/`, run its build, copy the built single file to `public/games/<id>/index.html`, bump version in code + CHANGELOG.md + games.json, commit to `game/<id>`, push branch, republish the test artifact from a copy **under /home/user** (publish_files refuses /tmp), refresh the preview hub.

Testing everywhere: `pip install playwright` and launch with `executable_path="/usr/bin/google-chrome"` (Playwright's browser download is blocked). Serve over `python3 -m http.server`.

Artifacts with play data must have the `db` capability declared (`declare_capabilities`) **before** publishing, and pages with a db get no auto thumbnail, so publish a `thumb.jpg` and add `<link rel="artifact-thumbnail" href="thumb.jpg">`.

### 6.1 Exo Core (`exo-core`), main focus game
- One-button arcade survival: spin a shield round the core, block incoming, combos, cash out. Multiplayer exists and is good (leave it).
- Version: **2.1.1 TIDAL** on branch (009b3ce); 2.1.0 is live. Not yet published: 2.1.1 (relative hub link so it works on Pages).
- Source: `games-src/exo-core/r6/` (current round; r1–r5 are history). Version const `GAME_VERSION` in `r6/gyre-view.js`. Core CV is 5 (bots file must match).
- Build: `cd games-src/exo-core && python3 tools/mkartifact.py r6` → `final/gyre-artifact.html` (keeps the existing file's `<head>`, so edit the head there) → copy to `public/games/exo-core/index.html`.
- Any change to `r6/gyre-core.js`: re-record arena bots `node tools/mkbots.js` (~10 min), then `node tools/mptest.js` and `node tools/invariants.js r6/gyre-core.js` (~5 min).
- Changelog: `docs/CHANGELOG.md` (table + newest section on top), shown in game. Process notes: `PROCESS.md`, `docs/NEXT.md`.
- Title: version button (changelog) + ALL GAMES hub button; Esc on title = hub. Sub-screen back buttons top-left (`backRect/drawBackBtn`).
- Art: `tools/art.py` (spine, label), `tools/art2.py` (cover, banner, back) with PIL.
- Test artifact: slug `3eb52864-bbe0-42f6-9e1f-104337e80694`, https://claude.ai/artifact/8k7pkrGJbPf7jA58bzoy5D (db declared 2026-12-10 10:11).
- Data: artifact db collection `runs` (`runs-dev` in dev mode), saved on pause/menu/game over; seed + run-length-encoded button log = exact replay. Review: `tools/analyse.js` replays runs through the core; bot sims fill gaps.
- Review doc (Claude Doc): https://claude.ai/artifact/B9gQVt8EEhkDMbkrf1ePQC.
- Wes's open wishlist (2.1.0 did carriers bomb/coin/ward, laser + buddy powerups, magnet pull, killed-by card, upgrade callout, iOS fix): more positive and coin-filled modifiers; bomb-modifier enemies (~1/20 upgradable to 1/10, upgradable chain blast radius); more forgiving shield suck-in; eye-catching skill-tree pop-up on death; death screen naming the killer with a diorama + codex entry; extra shield types; Pickets/Seesaw twin (docs/NEXT.md); landscape skill tree is tiny on phones.

### 6.2 Red Button (`red-button`), Claude's own experiment
- Clicker: presses as currency, pressers (idle), heat multiplier with overheat, lucky gold button, upgrades, Rebuild (prestige, rubber), achievements, away earnings (FULL speed, Wes said no half speed), news ticker, an ending/finale.
- Wes put Claude in charge of it (own dev cycle in `games-src/red-button/DESIGN.md`: review → pick 1–3 changes → build → checks/sim/screenshots → bump → commit → test artifact). That hourly cycle is suspended under low credit mode.
- Version **0.8.0** (2a3b937), live. PAUSED; Wes playtests next.
- Single file `public/games/red-button/index.html` (no separate build). In-game changelog injected from `CHANGELOG.md` by `inject_changelog.py` between CHANGELOG markers. The in-game **"How this was made"** page must be updated every version. Tools in `games-src/red-button/tools/` (finale.js, perf.js, analyse.js etc.), review notes in REVIEW.md.
- Test artifact slug `6dca8d79-47af-4e33-a75c-b05a9b81f741` (db declared).
- Data: `TL` object, collection `sessions` (one doc per session, saved every 2 min + on hide). Review: db_list `sessions` to JSON, `node games-src/red-button/tools/analyse.js file.json`. Had 0 sessions as of 08:13 (Wes plays via preview hub, which records nothing).
- Next ideas (DESIGN.md round plan): rubber shop, heat-scaled sound, skins from achievements, daily bonus, late-game pressers.

### 6.3 Prism Lab (`prism-lab`), Wes's own idea
- Light physics puzzle: split white light with prisms, mirrors, lenses, filters; fill colour dots. R650/G532/B450 nm channels, exaggerated Cauchy dispersion, Snell + TIR, additive mix. Board 1000x700, rotated 90° in portrait. 5 chapters, 20 levels, hints = ghost solution pieces, dev-mode sandbox, graphics quality setting.
- Version **0.9.1** (254be9c), live. PAUSED.
- Source `games-src/prism-lab/src/` (engine.js, levels.js, game.js, art.js). `VERSION` in src/game.js. Build: `python3 games-src/prism-lab/build.py` (parses CHANGELOG.md "## vX (date) — title" + "- " bullets into the game).
- After any level change: `node games-src/prism-lab/tools/solve.js` (random solver; rerun before believing NO SOLUTION; par must match; `SOL=1 R=60` regenerates `sol`). Saves keyed by level NAME (renaming loses stars).
- Test artifact `b6365d15-1598-4a3a-a70f-6bcd0348d577`, https://claude.ai/artifact/PW2CzsekeRBGbqr2U3rF5p (db + thumb.jpg; keep the thumbnail tag). `?debug` exposes `PLDebug`.
- Data: `TEL` in game.js, one record per attempt → db `plays` + localStorage `prismlab.plays`; `tools/analyse.js`.
- Next: real play-data review once Wes plays; tilting marble mode (Wes's other idea, to combine).

### 6.4 Echo (`echo`)
- 3D see-by-sound, three.js. v0.8.0 **Night Flight**: bat flies down an endless procedural cave; clicks light it up briefly; moths = more clicks; 5 zones. (Maze version saved on `game/echo-maze`; Wes found mazes not fun.)
- Version **0.8.0** (08992ba), live. PAUSED.
- Build: `cd games-src/echo && npm i && node build.mjs` → copy `dist/index.html` to `public/games/echo/`. Code: src/core.js, main.js, skins.js, template.html. `?debug` → `EchoDebug.runs(n,...)` bot.
- Test artifact `6828d0d6-fe0b-409f-8d29-1cb5c3b989e8`, https://claude.ai/artifact/DrzwYzy4kaSHTv6VRGcNET.
- Data: local only (localStorage `echo.flightData`, last 150 flights). Not yet in an artifact db.
- Next: db play data, Ricochet prototype is the backup concept (DESIGN.md).

### 6.5 Glasshouse (`glasshouse`)
- Wipe the fog off a bus window to spot things: routes N1–N3, four streets, snow, 18 targets, 6 rare sightings, sketchbook.
- Version **0.2.0** (e7c8234), live. PAUSED. v0.3 (polish, sound, art, iPhone feel, self-review) not started.
- Single file `public/games/glasshouse/index.html`; notes/changelog/`make_art.py` in games-src/glasshouse/. Test hooks `window.__gh`.
- Test artifact `a71ee931-fb4e-4cdb-994b-09ea294c8b46`, https://claude.ai/artifact/Mdw8qo7j9b8pcdoxfP1aHb (artifact copy points hub button at live site with target=_top; repo copy uses ../../). Data: db `runs`, one doc per ride.

### 6.6 Rattle (`rattle`)
- Real 3D dice trapped in the phone; tilt to roll (three.js r170 + cannon-es). Fallbacks: drag tilt, flick, arrows/WASD, Space/R.
- Version **0.1.0** (5f9b812), live. Idle.
- Build: `cd games-src/rattle && npm i && node build.mjs` (`--artifact` → dist/artifact.html with thumbnail tag); copy dist/index.html.
- **Claude artifacts block motion sensors**: tilt only works on the real site.
- Test artifact `737dd3f7-47b1-4fa4-a1b1-d7b1a9d2e98c`, https://claude.ai/artifact/FGAJJ3wLYhqnPY1SVCUXMd. Data: db `sessions`.

### 6.7 Flood your town (`flood-your-town`), PC only
- Pick a real place; ~1 mile square (configurable) of satellite ground + 3D buildings in a glass tank; a tap at the top pours a GPU shallow-water sim. Lots of settings; dev mode unlocks max map/water resolution and scale.
- Version **0.1.0** (888ee60), **not on main, not live**. Paused after v0.1.
- Build: `cd games-src/flood-your-town && npm install && node build.mjs` → dist/index.html (+ dist/artifact.html). Art: `python3 -I games-src/flood-your-town/make_art.py` from repo root.
- Data sources (free, no keys): Nominatim search, Esri World Imagery tiles, AWS Terrarium elevation, Overpass buildings (3 mirrors). Artifacts block all outside fetches, so the test artifact only does "Demo town". Overpass fails through the Claude proxy; tests fake it via Playwright routing.
- Test artifact `aa7ba10e-9ad2-4358-813c-538e70c45f37` (db `sessions`). games.json `platforms ["pc"]`, iterations 1.

### 6.8 Glimmerkin (`glimmerkin`), BACK BURNER
- Original creature-catching RPG in a customisable retro handheld frame, made for Wes's brother. Wes doesn't like the genre: **do no work unless Wes asks.** Weighted ×0.1 in decision weights.
- Version **0.1.1** (f22736b), live.
- Build `python3 games-src/glimmerkin/build.py` (asserts VERSION in engine.js == top changelog entry). Art `tools/art.py`. Canvas 160x144, 5x7 bitmap font.
- Test artifact `7d790621-c5ae-4be7-ade7-453f27d93249`, https://claude.ai/artifact/GVeWnHnznXjecNMqrHkaBA. Data: db `plays`, `tools/analyse.js`.

### Adding a new game (checklist)
Build to section 3 rules → `public/games/<id>/` with index.html + all art → games.json entry (replace a "soon" slot or append; include platforms, version, updated, back) → source in `games-src/<id>/` with CHANGELOG.md → branch `game/<id>` → test at 4 sizes → test artifact (db declared + thumb) → preview refresh → tell Wes the version and ask before hard publishing. If the game came from the idea shelf, remove it from ideas (pool note so build skips it).

---

## 7. The hub

- Live: **v2.6.1** (main, `public/index.html`). Branch `hub/redesign`: **v3.2.2** (5529a1a), not live.
- Design: games stand as cartridge **spines** on wooden shelves (version printed, NEW tab if updated < 48 h). Tap/click a spine: cartridge pulls out (leaves a gap), swings round as a solid 6-face 3D box with `label.jpg`; flip (tap/click/drag, snap 0/180) to `back.jpg` with the description; Play = cartridge slides into the console slot (receptacle) at the bottom, fade to black, game opens. Synth music + SFX in WebAudio (no files), mute top-left.
- Settings: music/SFX toggles, 8 themes (`hubTheme`), "Show ALL ideas" (3 random ideas always shown otherwise; ideas fill the rest of the last shelf, plus a new shelf if < 3 fit), "Help improve the games" (`cg:shareData`), Download all games, What's new (CHANGELOG-hub.md), version.
- Ideas: teal see-through cartridges after a lightbulb IDEAS marker; "Vouch for this game" (suck-in + confetti) and "I'm interested"; "+ Suggest a game" makes a local idea cartridge (`hubSug`) and sends to backend. Roadmap button. Captures band under the title (sample art until real captures exist; filters to the opened game). Drag to rearrange (`hubOrder`).
- v3.2.1 moved the hub to `public/hub/index.html` (`<base href="../">`); `public/index.html` forwards; games.json/ideas.json/ideas/ stay at public root.
- v3.2.2 talks only to the Apps Script backend (Netlify Forms removed).
- Hub test artifact (older v2.6 build): https://claude.ai/artifact/8LC3R4sckKddf1NLfAAYSU.
- WIP, paused: version history (play old versions). `tools/list-game-versions.py` finds past versions from main commit subjects; plan = `public/archive/<id>/<ver>/` + `public/versions.json`, injected `<base>` + localStorage key prefix so old builds don't touch new saves.
- Known: "Download icon" does nothing inside artifacts (downloads blocked). A "games missing" report once was likely loading mid-deploy.

---

## 8. Private preview hub (soft publish)

- Public link (never changes): **https://claude.ai/artifact/KMfYSTrLov8o75wPLPbLy9**, slug `94a71fa8-65b1-49c7-80b5-320bd2a69a74`. It is now shared **public**, so republishing needs `shared_live: "public"` and `artifact_title` (read both from `get_artifact`).
- Builder: branch `tools/preview`, `tools/preview/build.py`. Never pushes anything.
- Refresh steps:
  1. Clone to `/home/user/claude-games`, `git fetch origin tools/preview && git checkout tools/preview` (or copy the script).
  2. `python3 -I tools/preview/build.py` → fetches all branches, writes `/home/user/claude-games-preview/`, prints `PUBLISH_FILES=[{as,path}...]`.
  3. `get_artifact` for base_version, then `publish_files` with slug, base_version, `mode:"replace"`, that file list, shared_live/artifact_title.
  4. `python3 -I tools/preview/build.py --published` (writes `/mnt/project-files/preview/last-published.json`; NEW badges = game folder changed since last soft publish).
  5. PushNotification to Wes.
- Merge rule: main is base; `hub/*` ahead of main supplies hub files; `game/<id>` ahead of main supplies `public/games/<id>/` + its games.json entry; `ideas/*` supplies ideas.json + ideas/. Fills missing version/updated. Rewrites game paths to index.html and back-to-hub links to the preview hub; shows "Private preview, not live" note.
- **Needs updating** for hub v3.2.1+ (hub now in public/hub/) before the next soft publish: check the builder still finds the hub, and that it picks the newest ideas branch (batch-5) and game/flood-your-town.
- **The preview records no play data** (no db declared on it). Plays there don't feed any game's review.
- Last soft publish: 2026-12-10 11:48 UTC.

---

## 9. Gameplay data (today)

- Inside Claude artifacts: `claude.use("db")` collections per game (see each game). Only owner/editors can write; read with `db_list`/`db_query`, then each game's `tools/analyse.js`.
- On the live website: **nothing is collected yet** (`claude` doesn't exist there). The Apps Script backend (section 10) is the fix; games must add the `usage` call gated on `cg:shareData`.
- Rules: anonymous, random run/session id, no names, typed text, exact location or device ids.

---

## 10. Backend (Google Apps Script on account claudebackend0)

- Status (2026-12-10 15:47 UTC): **Wes ran setup() and deployed the web app.** URL, deployment ID, Drive folder, spreadsheet and READ KEY are in `/mnt/project-files/SECRETS.md`. Next: put the URL into games.json (`backend`, `captures`, `usage`) on the release, then test each endpoint. Code on branch `infra/backend`.
- Original setup steps, for a rebuild: Wes must do `tools/backend/SETUP.md` signed in as the dedicated Google account **claudebackend0** (Claude can't sign in): paste `tools/backend/Code.gs` into a new Apps Script project, run `setup()` (logs a Drive folder, spreadsheet and a READ KEY), Deploy > Web app, Execute as Me, Access Anyone, send Claude the `/exec` URL and read key.
- After that: put the URL in games.json top-level `backend`, `captures`, `usage`; store URL + read key location in project memory (`/channel_private/backend.md`), **never in the repo or this file**.
- Updating the script: paste, save, Deploy > Manage deployments > edit > New version (URL stays). Never "New deployment" (URL changes).
- Endpoints (all POST `Content-Type: text/plain` JSON to avoid CORS preflight): `capture` {game, version, data:dataURL ≤2 MB}, `usage` {game, version, session, platform, data ≤40 KB}, `feedback` {game, version, platform, text ≤2000}, `suggest` {name, text, platforms}, `vote` {kind vouch|interest, id, session}. GETs: `?limit=120[&game=id]` captures list; `?action=votes`; export needs the read key.
- Storage: Drive folder "Claude Games backend": `captures/<game>/`, `captures/_pending/`; spreadsheet "Claude Games data" tabs usage, feedback, suggestions, votes, captures, summary. Daily caps: 300 captures, 20k usage, 1k feedback, 300 suggestions, 5k votes. `AUTO_APPROVE_CAPTURES` can be set false for moderation.
- Pulling data: `CG_BACKEND_URL=<url> CG_BACKEND_KEY=<key> python3 -I tools/backend/pull.py` → `data-pull/` (git-ignored, never commit).
- The hub's older `tools/captures` script is superseded; formats compatible.

---

## 11. Hosting

- **Netlify** (current live host): site `exo-core-tidal`, publishes `public/` on push to main. ~20 deploys/month free; 3 used in Dec 2026.
- **GitHub Pages** (planned, free, unlimited): workflow `.github/workflows/pages.yml` + `tools/build_site.py` on `infra/backend`. Needs (a) the workflow on main (next hard publish) and (b) Wes setting repo Settings > Pages > Source: "GitHub Actions". URL will be **https://261207w.github.io/Claude-Games/** (a subpath, so every link must be relative). Also serves `claude-games.zip`. Netlify keeps running in parallel until Wes switches.
- **Offline zip**: `python3 tools/offline.py <public dir> <zip>` (hub/redesign). Inlines games.json/ideas.json into the hub, points Play at `games/<id>/index.html`, patches back links for file://, keeps votes local. Latest: `/mnt/project-files/hub/claude-games-offline-v3.2.2.zip`. build_site.py uses offline.py when present.

---

## 12. Ideas pipeline

- Concept cartridges for the hub from `public/ideas.json` + `public/ideas/<id>/{spine,label}.jpg`. Source `games-src/ideas/`: `IDEATION.md` (the method), `pool.py` + `pool4.py`, `pool5.py` (data), scenes*.py (art), `build.py` (renders art + json + `batches/batch-N.md`). Run `python3 -I games-src/ideas/build.py` from repo root.
- Method (Wes asked for a real one): seeds = verb + system/inversion/constraint card → toy test → core loop → score Novelty/Toy/Feel/Breadth/Phone-PC out of 25 → filter (novelty ≥ 3, no clash with existing games, distinct verbs).
- Batches: 1 (10, live), 2 (+4, 3 retired, live), 3 (+25), 4 (+50: 25 phone-first, 25 PC-first, `primary` + `platforms`, emoji poster art, MADE FOR pill), 5 (+50, same split) + Wes's own "Spy Text" = **136 ideas** on `ideas/batch-5`. Batches 3–5 not live.
- Each new batch: new branch `ideas/batch-N` off the previous batch, new `poolN.py` added to the loop in pool.py, rows carry batch number. When an idea becomes a real game, mark it in pool.py so build skips it. Paused (low credit mode) until Wes asks.

---

## 13. Choosing what to build next (planned, not running)

`DECISIONS.md` + `tools/decisions/weights.json` + `rank.py` (infra/backend). New-game score = source (human 3.0, Claude 1.0) + 1.0/vouch + 0.4/interested + 0.04 × generator score + waiting bonus (0.1/week, max 1) + 0.3 if both platforms. Improve-game score = 0.5 + 0.05/session (7 d) + 0.6/feedback (30 d) + 0.1/capture + 1.5 if < 5 versions; Glimmerkin × 0.1. Top 10 drawn with probability ∝ e^score, seeded by date (`pick.mode:"top"` for deterministic). Needs the backend live. Going live stays Wes's call.

---

## 14. Roadmap and open items (priority order as Wes set it)

1. Backend deployed (15:47 UTC); wire its URL into games.json. GitHub Pages switch in progress (Wes enables Settings > Pages after the workflow reaches main).
2. Next hard publish (when Wes says): hub 3.2.2, infra/backend, Exo 2.1.1, Flood your town 0.1.0, ideas batch-5, this HANDOVER.md. Fix the preview builder for the new hub location first and soft publish to check.
3. Per-game captures + usage + feedback, one game at a time (BACKEND.md).
4. Exo Core wishlist (6.1). Exo is the main focus.
5. Hub: version history (archive), roadmap content, real captures.
6. Paused games' next steps: Glasshouse v0.3, Echo db data, Prism marble mode, Rattle polish, Flood your town v0.2, Red Button rounds.
7. Auto-pick weights cycle (section 13) only if Wes turns it on.

---

## 15. Known issues and gotchas

- **Claude artifacts block network fetches and outside images** (Flood your town only shows Demo town there; backend calls fail) and **block motion sensors** (Rattle tilt) and **downloads** (hub Download icon). Test those on the real site.
- Artifacts can't attach files from /tmp; publish from copies under /home/user.
- An artifact with a db needs `declare_capabilities` first and a manual thumb.jpg.
- The preview hub collects no play data; Wes mainly plays there, so real data is thin.
- Claude sandbox proxy: curl to *.netlify.app is blocked (use WebFetch); Overpass tunnel fails; tags can't be pushed; clones are shallow (explicit refspecs); push with `-c push.negotiate=true`; Playwright needs system Chrome.
- Inside an artifact, navigating the frame (e.g. Play) can crash it; test pages open games in a new tab.
- `games.json` is the one shared file: merge conflicts happen there at publish time. Each owner touches only its own entry.
- Prism Lab saves are keyed by level name; Exo Core bots must be re-recorded after core changes.
- `tools/deploy.sh` and the guide's old deploy line are obsolete; deploy = push to main.
- Netlify Forms are gone (don't work on Pages); everything goes to the backend.

---

## 16. How to take over in the first hour

1. Read this file, then `HUB.md`, `GAMES_GUIDE.md` (newest on `hub/redesign`), `BACKEND.md` and `DECISIONS.md` (`infra/backend`).
2. If you are a Claude in the project: `memory_list /channel_private/` and read `MEMORY.md` plus the per-topic files (hub, preview, backend, exo-core, echo, rattle, flood-your-town, glasshouse, glimmerkin, prism-lab, ideas, gameplay-data). They hold the newest notes and where secrets are kept.
3. Clone shallow: `git clone --depth 1 https://github.com/261207w/Claude-Games`; list branches `git ls-remote --heads origin`; fetch the ones you need with explicit refspecs; compare heads with section 5 and note anything newer.
4. Check the live site (WebFetch https://exo-core-tidal.netlify.app) matches main.
5. Open the preview hub link and confirm it loads.
6. Confirm the backend status (URL in games.json? key in memory?) and whether GitHub Pages is on.
7. Ask Wes, in one short plain message, what he wants worked on, offering the idle list (section 14). Stay in low credit mode unless he lifts it.
8. Work on the right branch, ship test artifacts + soft publish, report version + "not yet published", and **update this file** when anything here changes.

---

## 17. Changelog of this document
- v1.2 (2026-12-10): diagram + plain-English guide added (docs/).
- v1.1 (2026-12-10): backend deployed; secrets moved to private SECRETS.md.
- v1.0 (2026-12-10): first full handover.
