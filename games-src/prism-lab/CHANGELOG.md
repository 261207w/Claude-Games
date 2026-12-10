# Prism Lab changelog

Build: `python3 games-src/prism-lab/build.py` writes `public/games/prism-lab/index.html` from `src/`.
Check levels are solvable: `node games-src/prism-lab/tools/solve.js`.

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
