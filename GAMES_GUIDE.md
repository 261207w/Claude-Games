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
- `public/games/<id>/index.html` (relative paths only)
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
