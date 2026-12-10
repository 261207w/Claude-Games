# How Claude Games works (plain English)

For Wes. Last updated 2026-12-10. The picture `how-it-works.png` shows the same thing.

## The short version
Your games live in one GitHub folder (the "repo"). Claude makes changes there. When you say **hard publish**, Claude copies the finished work onto the `main` branch, and the website updates itself within about a minute. When you say **soft publish**, Claude refreshes a private Claude page so you can play the newest builds for free, and nothing changes on the real website.

## The pieces
1. **The repo (GitHub, 261207w/Claude-Games).** Holds everything: the hub, every game, the art, the build tools and the notes. It has "branches", like drafts:
   - `main` is the real website. Whatever is on main is what people see.
   - `game/<name>` is one draft per game (for example `game/exo-core`). Claude works here.
   - `hub/redesign` is the draft of the shelf screen. `ideas/batch-N` holds the idea cartridges. `infra/backend` holds the data backend and the hosting setup. `tools/preview` holds the preview builder. `docs/handover` holds the handover notes.
2. **The website.** One hub page that looks like a shelf of game cartridges, a folder per game, and a list file (`games.json`) that tells the hub which games exist, their versions and their art. Every game has its own folder and a Back to games hub button, so one broken game can't break another.
3. **Hosting (where the website lives).**
   - **GitHub Pages** (the main host, live since 10 December): free, with no publish limit. The address is 261207w.github.io/Claude-Games.
   - **Netlify** (the old host, kept as a backup): exo-core-tidal.netlify.app. It updates from the same push but only allows about 20 publishes a month. 4 have been used so far this month.
4. **Previews (free testing).** One private Claude page shows the hub plus the newest build of every game: that's the **soft publish**. Each game also has its own private test page. These pages can't use the internet, motion sensors or downloads, so a few features (Rattle tilt, real towns in Flood your town) only work on the real site.
5. **The backend (your backendclaude0 Google account).** A small free Google Apps Script that the website sends things to: pictures players choose to share, anonymous play data (only if they switch it on), feedback messages, game suggestions and votes on ideas. It saves them into a Drive folder called "Claude Games backend": picture folders for each game, plus a spreadsheet, "Claude Games data", with one tab per kind of data. It runs on its own with no Claude needed.
6. **Claude reading the data.** Claude downloads the spreadsheet with a private read key, sees how each game is being played and what people say, and can rank what to build next. Ideas suggested by real people count three times as much as Claude's own. You still make the decisions.
7. **The ideas shelf.** Claude invents game ideas with a written method and scores them. They show up on the hub as see-through "idea" cartridges that people can vouch for. 136 ideas so far.

## Things only you do
- Say **soft publish** (free preview) or **hard publish** (real website).
- Anything signed in as backendclaude0: updating the backend script, deleting a shared picture, reading the spreadsheet yourself.
- GitHub settings, like switching on Pages.

## Where things are written down
- **HANDOVER.md**: everything an AI or developer needs to take over. It's in the project files and in the repo.
- **SECRETS.md**: keys, the backend address and account details. It's in the project files only, never on GitHub, so keep it private.
- **HUB.md, GAMES_GUIDE.md, BACKEND.md**: the detailed rules in the repo.

## If Claude disappears
Give a new AI the project files and tell it: "Read HANDOVER.md, then SECRETS.md, and carry on." The website and backend keep running without Claude either way.
