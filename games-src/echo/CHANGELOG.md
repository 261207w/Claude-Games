# Echo changelog

## v0.8.0 (2026-12-10) — Night Flight (big rework)
- **Echo is now a flying game.** You are a bat racing down an endless black cave. No more mazes.
- Click to throw sound ahead: the cave answers in light, close rock first and far rock a beat later. The light fades fast, so you fly from memory.
- You hold 3 clicks that refill slowly. Wingbeats light only the rock right around you.
- Moths only show when a click hits them. Eat one for points and a click back. You can hear them flutter.
- Graze rock (fly close without touching) for bonus points.
- Five zones every 450 m: the Hollow, the Ribs (pillars), the Veils (red walls with one hole), the Teeth and the Deep. Then it loops, tighter.
- The 21 dot styles are back with new unlocks (distance, moths, grazes, veils). Dev mode still unlocks all.
- Play data (on this device only) now records flights: distance, zone, what you hit, clicks used.
- iPhone: tapping no longer highlights text, the pause button is a drawn icon.
- The old maze version is saved on the branch game/echo-maze.

## v0.7.1 (2026-12-10) — fresh art
- New cover, banner, cartridge spine and label, rendered from the game: a chasm in front, a Listener waiting beyond it.

## v0.7.0 (2026-12-10) — sound and atmosphere
- The cave has a sound now: a low rumble of air and a deep, slowly breathing tone under everything.
- Each twist sounds different: Hungry dark throbs, Flooded rushes with water, Still air hums softly, Shard storm shimmers, Restless has far-off clicks, Bell tower has distant bells, and Crumbling has rock falls that shake the view.
- Listeners breathe. You can hear where each one is, and the breathing gets louder and faster when it's searching, noticing or chasing you.
- Your heartbeat kicks in when a Listener is close, and speeds up the closer it gets.
- Smoother on phones with lots of particles: each pulse now only re-sends the part of the world it touched to the graphics chip, instead of the whole thing.
- If the game runs slowly at a high particle amount, it suggests lowering it.

## v0.6.0 (2026-12-10) — twists and stones
- **Decoy stones:** you carry two per depth. Throw one (STONE button or F) and it clatters where it lands, lighting that spot and pulling Listeners towards it.
- **Depth twists:** from depth 3 every depth rolls one: Hungry dark, Still air, Flooded, Bell tower, Shard storm, Restless or Crumbling. Riskier twists make shards worth double.
- Listeners can never chase faster than you walk, so every chase is escapable (the Hungry dark twist could make them faster than you).
- Play data now also records each depth's twist and stones thrown.

## v0.5.0 (2026-12-10) — fairer Listeners, play data
- Listeners now give a warning: when one notices you it freezes and chitters for a moment before it comes for you, so you have time to move.
- After you shake one off, it loses interest for a few seconds instead of locking straight back on.
- Depth 2 is gentler (longer warning, shorter chase), so the step up from depth 1 isn't a wall.
- New **Play data** screen in Settings: an anonymous record of your runs kept on this device only (depth reached, how each run ended, time per depth), with Copy and Clear. Nothing is sent anywhere.
- Review round with a smarter test bot that dodges Listeners it can see or hear: deaths at depth 2 dropped from 8 in 12 runs to 3 in 12, and average depth reached went from 2.3 to 4.

## v0.4.0 (2026-12-10) — deeper, stranger, collectable
- Simpler: the colour/note system is gone. It's just you, your footsteps and your call.
- Levels now use the echo: **chasms** you can only spot because the floor dots stop (fall in and the run ends), **water** that lights up wide but splashes loudly, **bells** in dead ends that ring when your call hits them (lighting the whole area and luring Listeners away from you), **dripping water** that lights little spots on its own, and big **caverns** with pillars.
- Runs: each run goes as deep as you can survive. Every depth gets a name.
- **Light shards** float around each depth. They count towards unlocks and your lifetime total.
- **Dots**: 21 dot styles (stars, smileys, hearts, cats, ghosts...) unlocked by playing: going deeper, gathering light, ringing bells, escaping Listeners, clearing a depth unheard. Dev mode in Settings unlocks them all while it's on.
- Your call now makes crystals light up the area around them.
- Version button with an in-game changelog (title, pause and settings).
- Run summary when a run ends: depth reached, light gathered, new unlocks.

## v0.3.0 (2026-12-10) — walk to see
- Footsteps now light the world: every step sends a small pulse in your current note colour. No more tapping all the time.
- Sneak: push the stick gently (or hold Shift) for slower, smaller, quieter steps.
- The Pulse button is now a single deliberate call: one big pulse with a short cooldown (no tap/hold).
- Notes reworked into a real choice: being on a Listener's colour means it can't hear your steps and your call stuns it; on the wrong colour your steps and calls draw it in. Crystals of your colour sing back and light up the area around them, and your call shows them through walls. You trade off hunting a crystal vs hiding from a Listener.
- Tuned walls removed (they were a lock-and-key chore).
- Particle amount slider now goes up to 6x; particles are about 45% bigger by default and the size slider goes up to 3x.
- Bot test: a bot that switches notes deliberately clears depths 5, 6 and 8 that a note-ignoring bot dies on.

## v0.2.0 (2026-12-10) — tuning
- New core idea: your pulse has a note. Low (purple), Mid (blue), High (green). Change it with the note button, 1/2/3, R or the mouse wheel.
- Crystals have a colour: a pulse in their note makes them sing and shows them through walls; other notes barely touch them.
- Tuned walls block some corridors (from depth 2). Hit one with a pulse in its colour to shatter it.
- Listeners have a coloured core. A big pulse in the same note stuns one for 5 seconds; a big pulse in the wrong note sends it straight at you. After a stun it wakes retuned to a new note.
- Depth 1 is a tutorial with no Listeners; Listeners start at depth 3.
- Settings: particle amount (0.5x to 3x, default 1x is the old amount) and particle size sliders.
- Phones: a faint resting joystick shows bottom-left so it's obvious where your thumb goes.

## v0.1.0 (2026-12-10) — first playable
- First-person 3D maze in total darkness, drawn only as glowing dots when sound hits it (three.js point cloud, real line-of-sight so walls block pulses).
- Quiet ping (tap) and loud big pulse (hold and release): the big one shows far more and shows crystals through walls, but Listeners hear it from much further away.
- Footsteps give a tiny ripple at your feet.
- Humming crystals with 3D sound; they chime when a pulse reaches them. Each one collected adds a layer to the music. Collect all to open the gold exit.
- Listeners: blind, tall red figures. They wander, come to your loud sounds, and click (red ripples) to find you. Inside their click range with line of sight, they hunt you until you break line of sight.
- Endless depths: mazes grow and more Listeners appear. Deepest depth is saved.
- Touch (left thumb move, right thumb look, tap/hold pulse, Pulse button), keyboard (WASD/arrows, Q/E, Space, Esc) and mouse (drag look, click/hold pulse).
- Settings: volume, look speed, gentle flashes, touch controls on laptop. Version on title and in settings. Back to games hub on title and pause.
- Auto-lowers resolution if a device struggles; capped at 60fps.
