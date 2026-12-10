# Website games: rules for every game chat

Read this and HUB.md before building or changing any game for the Claude Games hub (https://exo-core-tidal.netlify.app).

## Compatibility (non-negotiable)
Every game must work on BOTH iPhone (Safari, portrait and landscape, notch/safe areas) and laptop, with all of these input modes:
- Touch only (no mouse, no keyboard)
- Keyboard only (no mouse)
- Mouse and keyboard
- Mouse only where sensible
Rules of thumb: use pointer events (not mouse-only or touch-only), `viewport-fit=cover` plus `env(safe-area-inset-*)`, no hover-only features, tap targets at least 44px, no reliance on right-click, scroll, or hold-to-select, `touch-action:none` on game canvases, prevent iOS zoom/scroll gestures during play, sound starts only after a first tap or key press, and the game scales to any window size without clipping text. Test at 390x844, 844x390, 768x1024 and 1280x720 before publishing.

## Files each game provides
- `public/games/<id>/index.html` (relative paths only). Everything a game needs lives inside its own folder: no files shared with other games or the hub, so one game breaking can't break another. The only links out are Back to hub (`../../`) and reading `../../games.json`.
- `spine.jpg`: **160x800** portrait, the cartridge spine people see on the shelf. Template: `games-src/_templates/spine-template.png`.
  - Put the game's name in its own lettering, running bottom to top (rotate the text 90° anticlockwise), big and bold: on a phone the spine is only about 38px wide.
  - Keep everything important inside the white box (12px in from the sides, 80px in from top and bottom); the ends may be cropped on some screens.
  - Optional small square of cover art near the top. Don't put the version on the art: the hub prints it from `games.json`.
- `label.jpg`: **1000x800** (5:4), the art on the front of the cartridge, shown when the spine is tapped. Template: `games-src/_templates/label-template.png`.
  - Like a real game label: key art plus the game's logo/name. Shown uncropped, but keep it 60px in from every edge (rounded corners and the label border cover the edge).
- `back.jpg`: **1000x800**, the back of the cartridge. The description sits on it (the hub lays a light cream wash over it so text stays readable). Keep it fairly plain: a soft colour or a subtle pattern that fits the game, nothing busy or high-contrast, no text. Without it the back is plain cream.
- `cover.jpg`: 900x900 square. Used for the auto-made spine when there is no `spine.jpg`. Clean art, no small text.
- `banner.jpg`: 1200x630 landscape. Used as the label when there is no `label.jpg`.
- A `games.json` entry (see HUB.md), including `version` and `updated`, which you change on every version.

## Keep the art honest
Each chat makes the spine, label and banner for its own game. Update it infrequently, only when it has drifted noticeably from how the game looks or plays now (new art style, new name, major feature). Not on every update.

## Backend: captures, play data, feedback (every game)
Every game adds: a save image/GIF button with an opt-in "Share captures with Claude Games" toggle, opt-in anonymous play data (only when the hub's site-wide `cg:shareData` switch is on), and a Feedback text box in its menu. Exact formats and rules are in BACKEND.md. The backend URL is `backend` at the top of games.json; if it's missing or fails, skip quietly and never block play.

## Working together
Only edit your own game's folder and your own entry in `games.json`. Always start from the current `public/`, never a stale copy, because a deploy uploads the whole folder. Publishing is limited: work on your own branch and push to main only when Wes says so. On every version, update `version` and `updated` in your `games.json` entry. Tell the user the game's version number at the end of every update message.

## Captures and sharing (every game, from hub v3.1)
1. **Save a picture.** Every game has a way to save what's on screen: a "Save image" button (PNG/JPEG from the game canvas, `canvas.toBlob`) and, where motion matters, "Make GIF" (a short clip, at most about 4 s and 480 px wide, made in the browser, for example with gif.js or a small built-in encoder). Saving downloads to the player's device. On iPhone use the share sheet (`navigator.share({files})`) with a download link as the fallback.
2. **Share section.** Put these in the game's share/settings area with an opt-in toggle, off by default: **"Share captures with Claude Games"**, and a line saying shared pictures appear publicly on the hub. Remember the choice in localStorage (`<game-id>:shareCaps`). Anonymous play data is a separate, hub-wide opt-in: send it only when localStorage `cg:shareData` is `"1"`.
3. **Upload when the toggle is on.** After a save, also send it to the Claude Games backend. Read the URL from games.json (`fetch("../../games.json")` -> `captures`, else `backend`). If there isn't one, skip quietly. Full formats are in BACKEND.md (branch infra/backend).
   ```js
   fetch(url, {method: "POST", headers: {"Content-Type": "text/plain"},
     body: JSON.stringify({action: "capture", game: "<game-id>", version: "<x.y.z>", data: dataUrl})})  // data:image/png|jpeg|gif|webp;base64,...
   ```
   Keep each file under 2 MB: downscale stills to 1280 px wide and save them as JPEG. Show a small "Shared ✓" or "Couldn't share" message, and never block play on it.
4. Only send the game's own canvas: no camera, no player-typed text, nothing personal.
