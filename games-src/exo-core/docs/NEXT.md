# Next up (written when the token budget ran low)

Not built yet, in priority order:
1. (DONE in 1.7, tune the payout numbers after playing) End-of-run finale (classic runs only): the camera zooms in on the core, it shimmers, then explodes and pays out shards and coins using the score multiplier. Shards come ONLY from this, at slightly higher rates than now; coins come from this and from play. Draw many more coin sprites when they drop.
2. (DONE in 1.7) Score multiplier shown on a ring just outside the spawn radius, with x2 / x4 / x8 pop-up animations as each tier is earned.
3. (First version DONE in 1.7: faux-3D Solid style, needs polish and more objects) Experimental features toggle in Settings plus the 3D style (see docs/THREE_D.md). The toggle is off by default and only reveals the 3D style in the Styles page.
4. Code cleanup: split gyre-view.js into menu, shop, play and multiplayer files; break up the lines over 400 characters; merge the five menu-button drawing functions; write docs/ARCHITECTURE.md.
5. Co-op / versus improvements (see docs/MULTIPLAYER.md).
6. Gameplay notes and powerup ideas doc, sandbox mode and reverse mode design docs (asked for at 22:43).
7. Font-size pass across styles, wave picker redesign, suffocation / anti-hold mechanic.
8. Check the co-op shields again on a real phone: I fixed the drawing width, but if anything still looks wrong send me what you see.

## Powerups asked for at 23:45 (not built yet; they change the core, so the bot recordings must be regenerated with node tools/mkbots.js, about 10 minutes)
All unlocked by default. For first-time players, introduce them one at a time (one new kind per few waves, with the existing NEW toast), using the same INTRO schedule idea as enemies.
1. LASER: a beam from the core that sweeps around on its own (not tied to the shield); destroys whatever it touches. Needs a duration (about 6 s), a sweep pattern (slow random drift with changes of direction), a kill check per tick (angle within a thin band, any radius), and a drawn beam.
2. MINI TWIN ("Buddy"): more common than Twin Shield, half-size ghost shield opposite the main one. First hit to the core halves it, the second hit removes it. No timer.
3. SEESAW TWIN: a twin shield that extends when the main shield retracts (arc length of the twin = base + (base - main arc fraction)); same length of time as Twin.
4. MINI SENTINEL ("Pickets"): more common than Sentinel, smaller, stays until you take a hit, stackable up to 3, and drops often come in pairs.
5. Longer shields overall: raise PDUR for wide, twin and the new shields by about 25 percent (wide 720 to 900, twin 600 to 750).
6. Update: POWERS list, PDUR, drop weights, collect(), step effects, drawing, codex entries, NODEICON/PCOL, the "drops" lane unlock text (these are unlocked by default so they do not need nodes), and tools/mptest.js plus invariants.
- Netlify: live site https://exo-core-tidal.netlify.app, redeploy with tools/deploy.sh (logged in as the user's account).

## Hub
The site root is now the Claude Games hub (/home/claude/hub, see HUB.md there). Exo Core lives at /games/exo-core/. tools/deploy.sh rebuilds the game and redeploys the whole hub.
