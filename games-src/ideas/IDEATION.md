# How game ideas are made (the method)

Every batch of ideas for the shelf follows these five steps. Nothing gets on the shelf without passing all five.

The method borrows from three well-tested sources:
- **The four seed wells** (gamedev.net, "Four Basic Methods for Generating Ideas"; Cornell CS 3152 "Idea Formation"): ideas start from a mechanic, a real-world system, a story/role, or a limitation.
- **Toy first** (Kyle Gabler and the Experimental Gameplay Project, "How to Prototype a Game in Under 7 Days"): the core action should be fun to fiddle with before there is any goal. If the toy is not fun, the game will not be.
- **Game jam constraints**: a hard limit (one input, one screen, no words) forces ideas away from the obvious.

## Step 1. Draw seeds
Each idea starts with one **verb card** plus one card from another deck:

| Deck | What it is | Examples |
|---|---|---|
| Verb | A physical action that feels good on a touchscreen AND with a mouse/keys | wipe, fling, tune, shake, push, steer, balance, dim |
| System | Something real that already behaves interestingly | condensation, orbits, roots seeking water, flocking, plate tectonics, gossip |
| Inversion | Flip an assumption of an existing genre | you are the NPC, you are the light not the moth, the map makes the world |
| Constraint | A hard limit | one button, story only through static, no text, 60 seconds |

Write it as `verb + card`, e.g. `wipe + system: condensation`.

## Step 2. Toy test
Ask: with no goal, no score, is the verb itself satisfying for 30 seconds? If you can't describe what makes it feel good, drop the idea.

## Step 3. Add the loop
Give it a goal and three loops:
- **Every few seconds**: what your hands do.
- **Every few minutes**: what you are trying to reach (a level, a run, a day).
- **Across visits**: why you come back.

## Step 4. Score (1 to 5 each, max 25)
- **Novelty**: have I seen this a hundred times in phone ads? (generic = 1)
- **Toy**: how good the verb feels by itself.
- **Fit**: works well with touch only, keyboard only, and mouse; portrait and landscape.
- **Buildable**: one thread can make a good version in a browser, no server.
- **Pitch**: can it be explained in one sentence that makes someone want to try it?

## Step 5. Filter
- Reject anything with Novelty under 3 (Wes dislikes generic phone-ad games).
- Reject clashes with games already on the hub or in progress: Exo Core (one-button shield), Red Button (clicker/idle), Prism Lab (light beams and mirrors), Echo (seeing by sound in the dark), the creature-collector RPG.
- Keep the highest scores, but no two ideas may share the same verb, and the 10 should cover a spread of moods (calm, tense, funny, strange).

## Every batch
- Draw a fresh pool of at least 20 seeds. Score them all and keep the full table in `batches/batch-N.md`.
- Retire the weakest shelf ideas (lowest score, or ones Wes didn't like) and replace them with new winners.
- Each idea on the shelf shows its seed line, so you can see where it came from.

---

# Round 2: what the first 136 ideas taught us (2026-12-10)

Round 1 made 136 ideas in five batches. Looking back at which ones Wes picked, which ones he invented himself, and which ones I cut or retired:

## What the winners had in common
- **Glasshouse** (picked from batch 1 and built): the phone *is* the window. You wipe fog with your actual finger.
- **Rattle** (Wes's own): real 3D dice you roll by tilting and shaking the actual phone.
- **Flood Your Town** (Wes's own): real satellite maps of anywhere, real water. "Watch it happen" spectacle, and it's *your* town.
- **Spy Text** (Wes's own): a trick of perception you'd film and send to a friend. It's a toy and a tool, with no score.
- Wes's earlier games point the same way: Prism Lab is built on real optics, and Echo makes you see with sound.

**Lessons:**
1. **Device-native beats screen-native.** The best ideas use the phone or computer itself: tilt, shake, wipe, the camera, the mic, the clock, the real place you're in. If the idea works just as well as a board game, it's weaker.
2. **Real beats made-up.** Real physics, real maps, real weather, real perception tricks. "This actually works like the real thing" is itself the hook.
3. **The five-second wow.** Would someone film it for a reel? Wes's own ideas all pass this test. Most of my "run a ___" ideas don't.
4. **Toy first, game optional.** Rattle, Flood and Spy Text have no fail state. A great toy doesn't need levels.
5. **Personal hooks.** Your town, your message, your room. Putting the player's own world in it raises the stakes for free.

## What the losers had in common
- **Job simulators and management games** ("run the docks", "program the lifts", "balance the ledger"). There were lots in batches 4 and 5, and none drew interest. They read as work.
- **Story-heavy ideas** (The Last Lift, Night Dial): they need a lot of writing to be good, so they score high on paper and are hard to build well.
- **A known genre with a new skin** (tilt maze, pipes, border checkpoint, transit lines): cut, rightly.
- **Feel the browser can't deliver** (Tumbler relies on haptics, and iPhone Safari can't vibrate): flag these honestly.
- **Volume drift**: as batches got bigger, "cosy craft X" filler crept in. More ideas meant lower quality.

## Round 2 scoring (out of 30)
The same Novelty / Toy / Fit / Buildable, with **Pitch** replaced by two new scores:
- **Reel**: would someone film it and send it to a friend within a minute of trying it?
- **Real**: is it built on something real (physics, data, perception, the device's own sensors, the player's own place)?

New filters: reject anything with Reel under 3 *and* Real under 3. No job or management sims unless the management *is* a toy. Camera and mic ideas must run entirely on the device (nothing uploaded). Round-2 ideas carry `"round": 2` in ideas.json and a small gold star on their spine.
