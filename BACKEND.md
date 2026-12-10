# Claude Games backend: what every game and the hub send

The site itself is static files (GitHub Pages / Netlify). The only moving part is one free Google Apps Script web app on the claudebackend0 Google account, which stores everything in that account's Drive. No Claude, no tokens and no paid service are needed for any of it to keep running. Script and setup: `tools/backend/` (Code.gs, SETUP.md).

## Where the URL lives
`public/games.json`, top level: `"backend": "https://script.google.com/macros/s/.../exec"`. The same URL is also written as `"captures"` and `"usage"` for the hub's older field names. Read it with `fetch("../../games.json")` from a game. **If it's missing or the request fails, skip quietly: never block play, never show an error screen.**

Every POST is `fetch(url, {method:"POST", headers:{"Content-Type":"text/plain"}, body: JSON.stringify({...})})` (text/plain avoids a CORS preflight, which Apps Script can't answer). Replies are JSON `{ok:true}` or `{ok:false, error}`.

## The easy way: the drop-in kit (all games use it from 10 Dec 2026)
`games-src/_kit/cg-kit.js` does all three things below in one file. Copy it into the game's own folder (`public/games/<id>/cg-kit.js`, so each game stays self-contained) and load it first in `<head>`, before the game's own scripts:
```html
<script src="cg-kit.js" data-game="<id>" data-version="<x.y.z>"></script>
```
Options: `data-pos="tr|tl|br|bl"` (corner, default top-right), `data-dx` / `data-dy` (extra px to move it clear of the game's own buttons), `data-capture="off"` (games drawn in HTML rather than a canvas). It adds a 44 px camera button that opens "Capture & feedback": Save picture, the Auto-share toggle, the play-data toggle (same `cg:shareData` key as the hub) and the feedback box. With auto-share on it uploads a screenshot about 40 s in, then every 3 min (max 4 a visit, 8 uploads total), plus whenever the game calls `cgKit.moment("game-over")`. Games can add their own numbers to the play data with `cgKit.usage({score, wave})`. It forces `preserveDrawingBuffer` on WebGL so screenshots aren't blank. **When you rebuild a game from its source, keep this script tag and bump its data-version.**

## The three things every game adds

### 1. Save + share captures
As written in GAMES_GUIDE.md "Captures and sharing": a Save image button (and Make GIF where motion matters), and an opt-in toggle, off by default, **"Share captures with Claude Games"** (localStorage `<game-id>:shareCaps`). When on, after a save also send
`{action:"capture", game:"<id>", version:"<x.y.z>", data:"data:image/jpeg;base64,..."}`. png/jpeg/gif/webp, max 2 MB (downscale stills to 1280 px wide JPEG; GIFs about 4 s at 480 px).

### 2. Opt-in usage data
The hub owns one site-wide switch in its Settings: **"Help improve the games (send anonymous play data)"**, off by default, stored as localStorage `cg:shareData` = `"1"`. Games are on the same site, so they read it directly. A game may show the same toggle in its own settings, writing the same key. Only when it's `"1"`:
```js
{action:"usage", game:"<id>", version:"<x.y.z>", session:"<random id per page load>", platform:"phone"|"tablet"|"pc", data:{...}}
```
`data` is the game's own summary (under 40 KB as JSON), the same things its Claude-artifact play data already records (see project memory gameplay-data): run length, score, how far they got, how they died or quit, input type, screen size. Send at natural ends (game over, leaving to the menu, `pagehide`); for `pagehide` use `navigator.sendBeacon(url, new Blob([body], {type:"text/plain"}))`. Nothing personal: no names, no typed text, no exact location, no device IDs. Random session id only.

### 3. Feedback box
In the game's menu/settings: a **Feedback** section with a text box (max 2000 characters) and a Send button. Sending is the player's own choice, so it needs no extra toggle. Send `{action:"feedback", game:"<id>", version:"<x.y.z>", platform, text}`, then clear the box and show "Thanks, sent ✓" (or "Couldn't send, try later"). Later this becomes short preset questionnaires; keep the box anyway. A line under it: "Don't include personal info."

All three must keep the usual rules: 44 px targets, touch/keyboard/mouse, `user-select:none` on buttons (but the text box must stay typeable).

## What the hub sends and reads
- `GET <backend>?limit=120[&game=<id>]` -> `{items:[{game,url,type,created}]}` for the captures banner (newest first, cached 5 min).
- `GET <backend>?action=votes` -> `{votes:{"<id>":{vouch:n, interest:n, rate:{"2":n,"1":n,"-1":n,"-2":n}, score:n}}}`. Ratings count each browser's latest rating per item; old vouches count as +1.
- `POST {action:"suggest", name, text, platforms:["pc","phone"]}` -> `{ok, id}` from "+ Suggest a game". Stored as a human-written suggestion.
- `POST {action:"vote", kind:"rate", value:2|1|-1|-2, id:"<game-or-idea-id>", target:"game"|"idea", session}` from the hub's 4-way rating under every cartridge (hub 3.4). Old kinds "vouch"/"interest" still accepted.
- `POST {action:"feedback", game:"hub", ...}` if the hub has its own feedback box.
- The `cg:shareData` toggle above.
These replace the Netlify Forms (which don't work on GitHub Pages).

## Storage (Drive of claudebackend0, folder "Claude Games backend")
- `captures/<game-id>/` one folder per game, public pictures. `captures/_pending/` waits for approval when approval mode is on.
- Spreadsheet "Claude Games data": tabs `usage`, `feedback`, `suggestions`, `votes`, `captures`, every row tagged with its game, plus a `summary` tab of counts by game.
- Limits per day for the whole site: 300 captures, 20,000 usage rows, 1,000 feedback, 300 suggestions, 5,000 votes. Apps Script's free quota is far above this.

## Moderation risk
Captures, feedback and suggestions are public write endpoints: anyone who finds the URL can send things. Daily limits stop floods. Captures go live automatically by default (games only send their own canvas, but a determined person could post any image). If that ever happens, set `AUTO_APPROVE_CAPTURES = false` (SETUP.md) so nothing shows until Wes approves it. Feedback and suggestions are never shown publicly by the backend; a suggestion only appears on the hub for everyone once it's added to `ideas.json`.

## How Claude reads the data
`CG_BACKEND_URL=<url> CG_BACKEND_KEY=<read key> python3 -I tools/backend/pull.py` downloads every tab to `data-pull/all/<type>.json` and splits usage/feedback/captures into `data-pull/games/<id>/`. The URL and read key are in project memory (backend.md). `data-pull/` is git-ignored; never commit it. The read key only allows reading; the export endpoint refuses anything without it.
