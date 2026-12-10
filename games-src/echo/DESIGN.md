# Echo design notes

## The four directions considered (2026-12-10)
1. **Hunted** (prototype A): stealth horror. Blind Listeners hunt by sound; every pulse is a risk.
2. **Resonance** (prototype B): calm, musical. Crystals hum and sing when pulsed; the dark remembers what you've seen; music builds.
3. **Sonar Diver**: arcade descent down a deep-sea trench, pinging sonar to dodge rocks and collect creatures. Dropped: plays like a regular runner once you can see.
4. **Echo Chamber Puzzles**: pulses bounce to reveal hidden switches. Dropped: too close to Prism Lab's reflection puzzles.

## Prototype verdict
- A had real stakes and the best moments (a red silhouette appearing at the end of a corridor), but silent crystals made searching feel random and every pulse felt punishing.
- B was beautiful and relaxing but had no tension; a map-aware test bot cleared every run, and the memory glow undid the darkness.
- Combined build keeps A's Listeners and their clicking, B's humming/singing crystals, 3D audio and music layers, adds a quiet ping vs loud pulse choice (the core risk/reward) and footstep ripples. Memory glow dropped.
- Bot tests (map-aware, never hides): quiet pinging survives far longer than spamming big pulses; depth 4+ needs actual evading.

## Research (v0.2.0): similar see-by-sound games
- Dark Echo (2D top-down, sound as lines, noise draws monsters), Perception (blind lead, cane taps, a Presence hunts noise), Stifled (real microphone, VR), Scanner Sombre (lidar dots that stay), Lurking (student game, sound reveals and attracts).
- What they share: seeing costs noise, noise draws danger, nearly all horror.
- Echo's distinct angle: tuning. Sound has a note; the world answers only to the right note. Stealth becomes a listening/matching puzzle, not just "be quiet". Colour-coded notes keep it readable without sound.

## v0.3.0 notes rethink (Wes: notes felt like obstacles for their own sake; tapping felt menial)
- Footsteps are the main sight; the call is the deliberate big moment.
- Your note is a stance: tune to a Listener to be silent to it and able to stun it, or tune to a crystal to find it through walls and make it light the way. Several Listeners of different colours make the choice tense.

## v0.4.0 rethink (Wes: notes too much to learn, loop dull, levels should use the echo more)
- Notes removed. Core is walk-to-see + one call.
- Environment carries the variety: chasms (absence of dots), water (loud, wide light), bells (call-triggered light + lure), drips (ambient light), caverns.
- Loop: runs (die = back to depth 1), light shards = lifetime currency, 21 dot styles unlocked by milestones (see src/skins.js), dev mode unlocks all.
- Note for tests: the map-aware bot walks straight into Listeners (it can't dodge), so it dies early from depth 2; humans can see them in step light.

## Ideas backlog
- Decoy stones to throw (make noise somewhere else).
- Hiding alcoves; Listeners that patrol set routes.
- Levels with water (slows you, loud footsteps) and open caverns.
- Daily seed, time trial.
