# Echo changelog

## v0.3.0 (2026-12-10) — walk to see, not yet published
- Footsteps now light the world: every step sends a small pulse in your current note colour. No more tapping all the time.
- Sneak: push the stick gently (or hold Shift) for slower, smaller, quieter steps.
- The Pulse button is now a single deliberate call: one big pulse with a short cooldown (no tap/hold).
- Notes reworked into a real choice: being on a Listener's colour means it can't hear your steps and your call stuns it; on the wrong colour your steps and calls draw it in. Crystals of your colour sing back and light up the area around them, and your call shows them through walls. You trade off hunting a crystal vs hiding from a Listener.
- Tuned walls removed (they were a lock-and-key chore).
- Particle amount slider now goes up to 6x; particles are about 45% bigger by default and the size slider goes up to 3x.
- Bot test: a bot that switches notes deliberately clears depths 5, 6 and 8 that a note-ignoring bot dies on.

## v0.2.0 (2026-12-10) — tuning, not yet published
- New core idea: your pulse has a note. Low (purple), Mid (blue), High (green). Change it with the note button, 1/2/3, R or the mouse wheel.
- Crystals have a colour: a pulse in their note makes them sing and shows them through walls; other notes barely touch them.
- Tuned walls block some corridors (from depth 2). Hit one with a pulse in its colour to shatter it.
- Listeners have a coloured core. A big pulse in the same note stuns one for 5 seconds; a big pulse in the wrong note sends it straight at you. After a stun it wakes retuned to a new note.
- Depth 1 is a tutorial with no Listeners; Listeners start at depth 3.
- Settings: particle amount (0.5x to 3x, default 1x is the old amount) and particle size sliders.
- Phones: a faint resting joystick shows bottom-left so it's obvious where your thumb goes.

## v0.1.0 (2026-12-10) — first playable, not yet published
- First-person 3D maze in total darkness, drawn only as glowing dots when sound hits it (three.js point cloud, real line-of-sight so walls block pulses).
- Quiet ping (tap) and loud big pulse (hold and release): the big one shows far more and shows crystals through walls, but Listeners hear it from much further away.
- Footsteps give a tiny ripple at your feet.
- Humming crystals with 3D sound; they chime when a pulse reaches them. Each one collected adds a layer to the music. Collect all to open the gold exit.
- Listeners: blind, tall red figures. They wander, come to your loud sounds, and click (red ripples) to find you. Inside their click range with line of sight, they hunt you until you break line of sight.
- Endless depths: mazes grow and more Listeners appear. Deepest depth is saved.
- Touch (left thumb move, right thumb look, tap/hold pulse, Pulse button), keyboard (WASD/arrows, Q/E, Space, Esc) and mouse (drag look, click/hold pulse).
- Settings: volume, look speed, gentle flashes, touch controls on laptop. Version on title and in settings. Back to games hub on title and pause.
- Auto-lowers resolution if a device struggles; capped at 60fps.
