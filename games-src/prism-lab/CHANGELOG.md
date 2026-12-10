# Prism Lab changelog

Build: `python3 games-src/prism-lab/build.py` writes `public/games/prism-lab/index.html` from `src/`.
Check levels are solvable: `node games-src/prism-lab/tools/solve.js`.

## v0.9.1 (2026-12-10) — iPhone tap fix
- iPhone: tapping or double-tapping buttons, icons and labels no longer highlights (selects) their text. Long-press menus are off except on links, and double-tap zoom is off on buttons.

## v0.9.0 (2026-12-10) — review round: hints, fair stars
Review of v0.8 (new levels on phone and laptop, solver re-check with realistic precision). Fixes:
- Hints: the level note (i button) has "Show a hint". Each press shows a glowing ghost of where one more piece goes and how it's turned. Keyboard: H. If you've been on a level for 2½ minutes the game suggests it. Hints don't cost stars.
- Fair stars: the solver now only accepts solutions a player can actually set (0.5° steps, with a little slack). Both ways and Sunset had 3-star targets that needed pixel-perfect aim; they're now 3 pieces.
- Every level stores a checked solution, and a test places it in the real game and confirms a 3-star win (all 20 pass).
- Hub art: new cartridge back (back.jpg, 1000x800): plain lab-board navy with a faint dot grid and a soft spectrum in one corner, for the description text to sit on.
- Phone: the level title no longer gets cut off ("Seco…"); the chapter sits on a small line above it.

## v0.8.0 (2026-12-10) — chapters, lens tutorial, Master levels
- Levels are now grouped into 5 chapters: Mirrors, Colour, Splitters, Lenses and Master. Each chapter shows your stars out of the total, and finishing a chapter says so.
- New lens tutorial, "Focus": two beams, one lens, step-by-step hints. Lenses now show their two focal points (F) with a dashed axis while selected, so you can see where light will meet.
- New levels: Periscope (Mirrors), and a new Master chapter: Upside down, Zigzag, Sunset and Secondary (make yellow, cyan and magenta from one beam). 20 levels in total.
- Your progress and stars carry over from older versions.
- Fixed: "Reset progress" now clears stars too.
- Anonymous play data: each level attempt saves a small record (time, number of moves and turns, undos, how close you got, outcome, stars, screen size). No names or accounts. In the Claude test version it goes to the artifact's private database so the next review can use it; on the website it only stays on your device. Summary tool: tools/analyse.js.

## v0.7.0 (2026-12-10) — changelog in the game
- The version number is now a glass button (title screen and Settings) with "View changelog" under it. It opens this changelog inside the game, newest first, in a scrollable panel.
- The in-game changelog is built straight from this file, so it always matches.

## v0.6.0 (2026-12-10) — graphics settings, dial handles, new tray, live menu, glass buttons
- Graphics setting: Auto, Low, Medium, High, Ultra. Controls screen sharpness, how many rainbow wavelengths are drawn, glow layers, sparks, particles, floating dust and (Ultra) bloom. Auto picks High on laptops and Medium on phones, and steps down by itself if the frame rate drops under 40.
- New handles: the selected piece gets a dial ring with 15° ticks and a glowing knob; grab anywhere on the ring to turn. A grip with four arrows in the middle shows it can be moved. Angle shows in a pill. Tapping another piece inside the ring still selects it.
- New tray: each piece shows a real picture of itself with a count badge. Drag a piece straight out of the tray onto the board, or tap to drop it in a free spot. Drag a piece back onto the tray to return it (the tray lights up).
- Main menu: a live light show runs behind the title using the real physics (prisms, lens, splitter and mirror drifting). Touch or move the mouse to aim the light. Shimmering animated logo, buttons slide in.
- Glass buttons everywhere: frosted blur, a highlight that follows your finger/mouse, slow sheen, slight 3D tilt and a jelly wobble when pressed. Low graphics turns the blur off.

## v0.5.0 (2026-12-10) — review round fixes
Review of v0.4 (controls, feel, art, difficulty curve, onboarding). Top fixes:
- Fixed: tapping empty board could nudge or snap the selected piece's angle. Turning by dragging the board now waits for an 8px move and ignores grabs right on the piece's centre.
- Undo: ↶ button under the board (and Z key) steps back through moves, turns, placing and returning pieces.
- Step-by-step hints on level 1 (place → drag into beam → turn → aim) and a tip on the first prism level.
- Tray shows the 3-star target ("★★★ = 2 pieces"). The win card has "Try for ★★★" when you got fewer than 3.
- Light that has gone through a beam splitter is drawn dimmer (it's half the light).
- iPhone: sound also unlocks on touch end (Safari sometimes needs it).
- Slide-to-turn strip label shortened on narrow phones.
Noted for later: drag pieces straight out of the tray; level select by chapter; harder late levels; a tutorial for lenses.

## v0.4.0 (2026-12-10) — splitters, lenses, tray and stars
- New optics: beam splitter (half-silvered mirror, light goes both ways) and lenses (convex focuses, concave spreads) using the thin-lens rule: a ray is bent by its distance from the lens centre divided by the focal length (160).
- Piece tray: pieces start off the board. Tap one in the tray (or press T) to place it; ↩ (or Delete) puts the selected piece back. Placed pieces land in a free spot near the middle.
- Star ratings: 3 stars for solving with par pieces or fewer, 2 for one more, 1 otherwise. Best stars shown in the level list.
- New level set of 14: Bounce, Around the wall, Split the light, Rainbow, Filter, Adding colours, Half and half, Magenta, Newton's trick, Wider, Both ways, Three lasers, Yellow and blue, Cyan. The solver now searches the fewest tray pieces first and sets each par.
- Sandbox has splitters and both lenses.

## v0.3.0 (2026-12-10) — iPhone controls, sound, smoother rainbow
- Controls rebuilt for phones: a dragged piece lifts above your finger so you can see it; drag anywhere on empty board to turn the selected piece (a guide line shows the lever); two-finger twist turns it; a "slide to turn" strip under the board gives fine control (5px = 1°); turned pieces click into multiples of 15°. Pinned pieces turn when dragged. Bigger handle and touch targets. The 1° buttons and next-piece button were replaced by the strip (N still picks the next piece on a keyboard).
- Sound design, all synthesised: ambient lab pad that gains a note for each dot you light, pick-up and drop sounds, ratchet ticks while turning, a rising hum while a dot charges, bell chimes on an A-major scale when a dot fills, a soft drop-off when you lose one, and a bell arpeggio with sparkles on a win. Reverb on everything. Separate Sound effects and Music switches in Settings.
- Rainbow now drawn as filled colour strips with gradients between neighbouring wavelengths, so the spectrum is one smooth band.
- Cartridge spine (160x800) and label (1000x800) art for the new hub shelf; games.json now carries version and updated.

## v0.2.0 (2026-12-10) — rainbow, sandbox, new look
- Prisms now throw a smooth rainbow: 24 extra wavelengths (420–690nm) are traced with real dispersion and drawn blended between the beams. They're visual only; targets still count red, green and blue.
- Dev mode switch in Settings. Turns on a Sandbox (button on the title screen and top of the level list): add prisms, mirrors, six filters, four light colours and seven target colours, move and turn anything, delete with ✕ (or Delete key), clear the board. The sandbox is saved between visits.
- New art: glowing lab board with dotted grid, glass prisms with a rainbow sheen and highlight, metal mirrors on mounts, framed filter glass, laser emitters with a pulsing aperture, sensor-style targets with a segmented ring that fills as they charge, sparks where beams hit, and a particle burst when a dot fills.

## v0.1.0 (2026-12-10) — first beta
- Light puzzle with real 2D optics: mirrors (angle in = angle out), prisms that refract with Snell's law, total internal reflection, and dispersion (refractive index from Cauchy's equation, exaggerated so colours fan out visibly). Light is red 650nm, green 532nm and blue 450nm; white is all three.
- Colour filters (absorb what they don't pass) and additive mixing (red + green = yellow, red + blue = magenta, all three = white).
- 10 levels with a short "lab note" explaining the physics in each; every level checked solvable by an automatic solver.
- Drag pieces to move, drag the blue handle to turn (1° snaps), or use the ⟲/⟳ buttons. Keyboard: N next piece, arrows move, Q/E turn (Shift = fine), R reset, Esc back.
- Board turns sideways in portrait so it fills a phone screen.
- Title and settings show the version; "Back to games hub" on both. Sound and angle display toggles; progress saved.
- Cover and banner art.
