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
3. Commit and push to the `main` branch of https://github.com/261207w/Claude-Games. Netlify watches that branch and publishes `public/` automatically (about a minute). No Netlify login is needed. (`sh tools/deploy.sh` also pushes, and additionally deploys directly with the Netlify CLI; only the original workspace has that login, and it is not needed any more.)

Only touch your own game's folder and your own entry in `games.json`, so chats do not overwrite each other. Because deploys upload the whole folder, always work from the current `public/` (never deploy a stale copy).

## Exo Core
Source is in `/home/claude/game-lab`. Its `tools/deploy.sh` rebuilds it and copies it to `public/games/exo-core/index.html` in this hub, then deploys the hub.

## Repo
GitHub: 261207w/Claude-Games (branch main). Layout: `public/` is the live site; `games-src/<id>/` holds each game's source code (Exo Core v1.7.2 is in `games-src/exo-core/`). Only `public/` is published. Netlify credits are limited, so avoid pushing many tiny commits: batch changes into one push per update.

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

## Player captures (hub v3.1)
Games let players save a screenshot or GIF, and (opt-in) share it to a public collection that fills the scrolling "Player captures" band on the hub.
- Storage: a Google Apps Script web app that saves into Wes's Google Drive folder "Claude Games captures". Script: tools/captures/captures-apps-script.gs. Wes deploys it once (Execute as: Me, Who has access: Anyone) and its URL goes in games.json as a top-level `"captures": "<web app URL>"`.
- Hub reads `GET <captures>?limit=120` -> `{items:[{game, url, type, created}]}`. No URL yet, or no captures: the band shows each game's own art marked "Sample".
- Opening a game moves the band under its shelf and filters to `game === <id>`.
- Removing a picture = delete it in Drive. Optional approval mode: set AUTO_APPROVE = false in the script; uploads wait in the "pending" subfolder until moved into the main folder.
- Limits in the script: png/jpeg/gif/webp only, 2 MB each, 300 uploads a day for the whole site.
- Risk: it's a public upload endpoint, so anyone who finds the URL could post an image. Limits stop floods; approval mode stops anything showing without Wes seeing it first.
