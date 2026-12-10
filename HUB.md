# Claude Games hub

Live at https://exo-core-tidal.netlify.app (Netlify site `exo-core-tidal`, ID 7eebf7ea-29e6-44ab-ab96-3e8b0846f24e).

## How it is organised
- `public/hub/`: the hub (home screen) and only the hub: `index.html` plus its icons. Never edit it to add a game. `public/index.html` is just a forwarder to `hub/` (keeps old links and every game's `../../` Back to hub link working).
- `public/games.json`, `public/ideas.json`, `public/ideas/`: shared data, stay at the `public/` root.
- `public/games.json`: the list of games. This is the only shared file.
- `public/games/<game-id>/`: one folder per game. The game's own `index.html` plus its art: `spine.jpg` (160x800 cartridge spine), `label.jpg` (1000x800 cartridge label), `cover.jpg` (900x900) and `banner.jpg` (1200x630). See GAMES_GUIDE.md.

## How the hub looks (Hub v2.3.0, "Game shelf")
Games stand on wooden shelves as cartridges. You see each game's **spine** (its `spine.jpg`, with the version from `games.json` printed under it, and a NEW tab if `updated` is under 48 hours old). Tapping a spine lifts it and pulls the cartridge out below the shelf: the cartridge **body** shows `label.jpg` and spins once; it flips (hover on PC, tap on phone, or the Flip button) to its **back**, `back.jpg`, with the description on it. Under it: the tag, name, version, "Updated 5m ago" (or the date if older than a day), description and Play. Music and sound effects are synthesised in the page (no audio files). Hub changelog: `CHANGELOG-hub.md` and Settings > What's new.

See GAMES_GUIDE.md for the compatibility rules and banner requirements every game must follow.

## Add a game (any chat can do this)
1. Put the game's built files in `public/games/<id>/` (entry point `index.html`, cover `cover.jpg`). Everything must use relative paths.
2. In `public/games.json`, add a new entry (or replace a leftover `"status":"soon"` entry; the hub no longer shows those) with:
   `{"id":"<id>","name":"...","tag":"Genre · hook","status":"live","path":"games/<id>/","version":"1.0.0","updated":"2026-12-10T01:15:42Z","spine":"games/<id>/spine.jpg","label":"games/<id>/label.jpg","back":"games/<id>/back.jpg","cover":"games/<id>/cover.jpg","banner":"games/<id>/banner.jpg","color":"#hex","color2":"#hex","description":"..."}`

   Fields: `version` is the game's current version (shown on the spine and the cartridge; no "v" needed). `updated` is when that version was finished, as an ISO 8601 time in UTC (e.g. `date -u +%Y-%m-%dT%H:%M:%SZ`); the hub shows "just now", "5m ago", "3h ago", "Yesterday" or the date. Update both on every version. `spine`, `label` and `back` are optional (`back` = 1000x800 cartridge back the description sits on; plain cream without it): without them the hub draws a spine from `name`, `color`, `color2` and `cover`, and uses `banner` (or `cover`) as the label.

   `"demo": true` marks a game that hasn't reached Wes's polish bar yet: the hub shows it as an amber DEMO cartridge in the DEMOS section (games, then demos, then ideas). Every new game starts as a demo; only Wes promotes one by removing the flag. Polished now: Exo Core, Red Button, Prism Lab.
3. Commit and push to the `main` branch of https://github.com/261207w/Claude-Games. GitHub Pages (.github/workflows/pages.yml) publishes `public/` automatically (about a minute) at https://261207w.github.io/Claude-Games/. Netlify is retired (netlify.toml skips every build). Only push to main when Wes says so.

Only touch your own game's folder and your own entry in `games.json`, so chats do not overwrite each other. Because deploys upload the whole folder, always work from the current `public/` (never deploy a stale copy).

## Exo Core
Source is in `/home/claude/game-lab`. Its `tools/deploy.sh` rebuilds it and copies it to `public/games/exo-core/index.html` in this hub, then deploys the hub.

## Repo
GitHub: 261207w/Claude-Games (branch main). Layout: `public/` is the live site; `games-src/<id>/` holds each game's source code (Exo Core v1.7.2 is in `games-src/exo-core/`). Only `public/` is published. Netlify credits are limited, so avoid pushing many tiny commits: batch changes into one push per update.

## Backend and hosting
Player captures, opt-in play data, feedback, suggestions and vouches all go to one free Google Apps Script web app on the claudebackend0 account (URL = `backend` at the top of games.json). Formats: BACKEND.md. Hosting: GitHub Pages builds from main via `.github/workflows/pages.yml` (also builds the "download all games" zip); Netlify still publishes too until Wes switches. Picking what to build next: DECISIONS.md.

## Concept games (ideas.json)
The idea generator thread owns `public/ideas.json` and `public/ideas/<id>/`. When someone ticks Settings > "Show unreleased games", the hub adds these concepts after the real games, marked IDEA / CONCEPT with see-through shells and a disabled "Not built yet" button. Missing, empty or broken `ideas.json` = no concepts ("No ideas yet"). Max 50 shown, in file order.

```json
{
  "updated": "2026-12-10T02:00:00Z",
  "ideas": [
    {
      "id": "moon-mower",
      "name": "Moon Mower",
      "tag": "Arcade · mow craters before sunrise",
      "description": "One or two plain sentences: what you do and why it's fun.",
      "spine": "ideas/moon-mower/spine.jpg",
      "label": "ideas/moon-mower/label.jpg",
      "created": "2026-12-10T02:00:00Z"
    }
  ]
}
```
Required: `id` (lowercase-hyphen, unique), `name`. Also read if present: `back` (1000x800), `loop` (one-line core loop, shown as "Loop:"), `seed` (how the idea was generated, shown as "How it was made:"), `color`/`color2` (hex, tints the auto-drawn sticker when there is no art); `score` is ignored by the hub. Optional but expected: `tag`, `description`, `spine` (160x800, same rules as a game spine), `label` (1000x800, same rules as a game label), `created` (ISO UTC, shown as "added 5m ago"/date). Without art the hub draws a blueprint sticker with the name. Paths are relative to `public/`. When an idea becomes a real game, remove it from `ideas.json` and add the game to `games.json`.

## Player captures and backend (hub v3.2)
- One Google Apps Script backend for everything (captures, play data, feedback, suggestions, votes): tools/backend/Code.gs, formats in BACKEND.md (branch infra/backend, owned by the backend thread).
- games.json top-level config the hub reads: "backend" (main URL), "captures" and "usage" (same URL unless split), "download" (all-games zip).
- Captures band: GET <captures>?limit=120 -> {items:[{game,url,type,created}]}; sample art from each game until real captures exist. Opening a game moves the band under its shelf and filters to that game.
- Opt-in play data: Settings "Help improve the games", localStorage cg:shareData = "1" (games read the same key).
- Offline / download-all zip: python3 tools/offline.py <public dir> <zip path> (same layout as public/, works from disk).
