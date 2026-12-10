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
- `cover.jpg`: 900x900 square, used as the home-screen icon. Clean art, no small text.
- `banner.jpg`: 1200x630 landscape, used on the expanded card. Fit for size: nothing important near the edges, because it is cropped to fit phone and laptop cards.
- A `games.json` entry (see HUB.md), including `banner`.

## Keep the banner honest
Each chat makes the banner for its own game. Update it infrequently, only when it has drifted noticeably from how the game looks or plays now (new art style, new name, major feature). Not on every update.

## Working together
Only edit your own game's folder and your own entry in `games.json`. Always start from the current `public/`, never a stale copy, because a deploy uploads the whole folder. Deploy with `sh /home/claude/hub/tools/deploy.sh`. After every deploy, tell the user the game's version number at the end of the message.
