# Claude Games hub

Live at https://exo-core-tidal.netlify.app (Netlify site `exo-core-tidal`, ID 7eebf7ea-29e6-44ab-ab96-3e8b0846f24e).

## How it is organised
- `public/index.html`: the home screen. Never edit it to add a game.
- `public/games.json`: the list of games. This is the only shared file.
- `public/games/<game-id>/`: one folder per game. The game's own `index.html` plus a `cover.jpg` (900x900 icon) and `banner.jpg` (1200x630 card header).

See GAMES_GUIDE.md for the compatibility rules and banner requirements every game must follow.

## Add a game (any chat can do this)
1. Put the game's built files in `public/games/<id>/` (entry point `index.html`, cover `cover.jpg`). Everything must use relative paths.
2. In `public/games.json`, replace one `"status":"soon"` entry (or add a new one) with:
   `{"id":"<id>","name":"...","tag":"Genre · hook","status":"live","path":"games/<id>/","cover":"games/<id>/cover.jpg","banner":"games/<id>/banner.jpg","color":"#hex","color2":"#hex","description":"..."}`
3. Commit and push to the `main` branch of https://github.com/261207w/Claude-Games. Netlify watches that branch and publishes `public/` automatically (about a minute). No Netlify login is needed. (`sh tools/deploy.sh` also pushes, and additionally deploys directly with the Netlify CLI; only the original workspace has that login, and it is not needed any more.)

Only touch your own game's folder and your own entry in `games.json`, so chats do not overwrite each other. Because deploys upload the whole folder, always work from the current `public/` (never deploy a stale copy).

## Exo Core
Source is in `/home/claude/game-lab`. Its `tools/deploy.sh` rebuilds it and copies it to `public/games/exo-core/index.html` in this hub, then deploys the hub.

## Repo
GitHub: 261207w/Claude-Games (branch main). Layout: `public/` is the live site; `games-src/<id>/` holds each game's source code (Exo Core v1.7.2 is in `games-src/exo-core/`). Only `public/` is published. Netlify credits are limited, so avoid pushing many tiny commits: batch changes into one push per update.
