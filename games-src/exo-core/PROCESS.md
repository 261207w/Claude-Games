# How the game was made: Gyre

One request, one constraint (plays the same on phone and laptop with no mouse), four rounds of build-test-revise. Everything below was automated; the tools are in `tools/` and re-runnable.

# Brief

**Request:** automate the whole game-making process. Only fixed design constraint from the user:
the game must play the same on a phone as on a laptop with no mouse.

**Process requested:**
1. 15 ideas
2. pick the most fun few, build a lightweight version of each ("both")
3. test, learn, then combine or improve
4. repeat: mock up, test, a few cycles
5. penultimate revision = the big push; final revision = final improvements only
6. document it

## Interpreting the one constraint

"Plays the same on phone and laptop with no mouse" gives three hard rules:

| Rule | Meaning |
|---|---|
| R1. One input signal | The simulation only ever sees `held: boolean` per tick. Touch anywhere, any key, or a mouse button all collapse to that one signal. No pointer position, no hover, no second button. |
| R2. Same rules at any screen size | Fixed logical playfield, scaled to fit. Aspect ratio never changes what is on screen that matters to play. |
| R3. Deterministic sim | Fixed 60 Hz timestep, seeded RNG. A given input sequence gives an identical game on any device. This is also what makes bot testing meaningful. |

## What "testing" means here (honest limits)

I can't playtest feel. What I can do, cheaply and repeatably:
- run thousands of seeded games with **bots of different skill and reaction time**
- measure properties that correlate with a game being good or bad:
  skill gap, learnability, dominant-strategy exploits, pacing, input density, death variety
- verify **input parity** (keyboard vs touch vs mouse produce the same held signal) in a real headless browser
- screenshot at phone and laptop sizes

Bots find broken and degenerate games well. They can't tell you whether it's *fun*. That last call is yours.

---

# Round 0: fifteen ideas

All are one-button (R1). "Orientation" = how naturally the playfield survives portrait phone and landscape laptop (R2).

1. **Tether Climb** — vertical climb. Hold to grab the nearest anchor and swing, release to fling. Rising lava.
2. **Ring Guard** — a shield orbits your core; tap reverses its spin. Projectiles close in from all sides.
3. **Dive & Glide** — rolling hills. Hold to dive down slopes for speed, release to launch off crests.
4. **Gravity Flip Runner** — auto-run through corridors; tap flips gravity.
5. **Echo Lap** — dash around a loop; your previous laps replay as ghost hazards.
6. **Pendulum Painter** — swing a brush ball over a canvas to paint tiles; low pressure, art-flavoured.
7. **Sand Pour** — a nozzle sweeps back and forth; tap to pour. Fill vessels with falling sand.
8. **Pulse Orbit** — rhythm: rings contract onto targets, tap on the beat.
9. **Blob Split** — tap splits you in two, tap again merges. Thread both halves through gaps.
10. **Lane Courier** — three-lane runner; tap cycles lane (1-2-3-2-1).
11. **Parry Duel** — enemies telegraph; tap to parry in the window, roguelite upgrades.
12. **Firefly Herd** — hold to glow and attract fireflies, release to scatter. Jar them, dodge bats.
13. **Stack Slice** — drop a sliding block; overhang gets trimmed.
14. **Planet Hop** — auto-walk round a small planet; tap to jump to the next one.
15. **Curve Snake** — hold turns one way, release the other; grow by collecting, die on your own tail.

---

# Round 1: two lightweight prototypes

Prototypes: **Tether Climb** (idea 1) and **Ring Guard** (idea 2). Picked as the top two weighted scores *and* because they test
different things: continuous physics control vs discrete timing.

Each is ~150 lines of pure deterministic sim + a minimal canvas view. Bots drive the sim headlessly.

## Bot results (median over seeded runs; time cap 90-120 s)

### Ring Guard R1  (12 runs)
| bot | score | survival |
|---|---|---|
| idle / hold / mash / metronome (naive) | 0-1 | ~7 s |
| planner, perfect timing | 525 | 57 s |
| planner, ~150 ms delay + 2-tick jitter | 320 | 44 s |
| planner, ~250 ms delay + 4-tick jitter | 281 | 40 s |
| planner, ~400 ms delay + 8-tick jitter | 225 | 36 s |

### Tether Climb R1  (8 runs)
| bot | score (m) | survival |
|---|---|---|
| naive bots | 9-14 | 1-9 s |
| planner, perfect timing | 801 | 88% reached 120 s |
| planner, any human-ish timing noise | 10-25 | 5-9 s |

## What the tests found

**Ring Guard**
- Naive strategies all lose in ~7 s. No dominant cheese strategy.
- Skill ladder is smooth: 2.3x score from sloppy to perfect. Good, forgiving. A one-tick error moves the shield 0.04 rad against a 0.62 rad half-width.
- Presses/s 0.85-1.5: busy but not frantic.
- Problem: **everyone dies inside a minute**, even the perfect bot. Difficulty ramp is too steep, so there's no long-run mastery.
- Problem: **one decision shape** (when to reverse). Depth will have to come from enemy variety, not from the core mechanic.

**Tether Climb**
- First build: *no bot could climb* past the first anchor. Physics fix: lower gravity, angular-momentum-conserving reel-in. Then the perfect bot climbs fine.
- Then the perfect bot's line turned out to be an **exploit**: release and re-grab resets rope length, then reeling in multiplies speed again. Rapid micro-tapping pumps unlimited energy. Any timing noise (even one tick) breaks it.
- So the apparent "perfect play" isn't something a human can do, and the thing a human *can* do (slow swings) isn't rewarded.
- Single-tick releases are catastrophic (detach + re-attach resets everything). That also means one dropped touch frame on a phone would wreck a swing. This is a **phone-vs-keyboard parity risk**.

**Both, from the browser check** (touch / key / mouse at 390x844, 844x390, 1440x900, 1280x720)
- Input parity OK: all methods start the game, no errors, held-tick counts within 35-38 of each other for the same scripted taps.
- Layout problem: Tether's 450x800 column is only 0.49x scale in phone landscape; Ring Guard's 600x600 arena has so much empty space that the shield looks tiny on a phone. Playfield should fill the **short side** of the screen.

## Decision

Ring Guard is the better *base*: robust, forgiving, readable, same on every input. Tether Climb has the better *feel* (analog, momentum) but is broken as designed.

Take what each proved:

| From | Keep |
|---|---|
| Ring Guard | arena that suits any orientation, readable radial threats, forgiving timing, combos, fast restarts |
| Tether Climb | analog hold-duration control, angular-momentum "spin up when reeled in", a rope you can see |
| Tether Climb (avoid) | micro-tap pumping, single-tick catastrophic releases, tall narrow playfield |

**Combine them.** Next prototype: a core defended by a warden on a tether. Hold = reel in (tight, fast orbit), release = pay out (wide, slow orbit). The tether is a rotating blade.
Radius is an integral of the button, so a one-tick glitch moves it ~2 px. No exploit surface.

---

# Round 2: merge (Gyre)

**Concept:** a fragile core, a warden on a tether circling it. **Hold = reel in** (tight orbit, fast spin, wide angular coverage).
**Release = pay out** (wide orbit, slow spin, narrow coverage, more reach and time). One signal, but *two* things to control: where the shield is, and how it is moving.

Taken from Ring Guard: radial threats, arc shield, lives, combos, forgiving timing.
Taken from Tether Climb: analog hold-duration control, spin-speed from radius (angular-momentum feel), visible rope.
Dropped from Tether Climb: the micro-tap exploit surface. Radius is the integral of the button, so one dropped touch frame moves it ~2 px and nothing breaks.

## Iterations inside the round

| Ver | Change | Bot result | Learned |
|---|---|---|---|
| v0 | Tether is a thin rotating **blade** that kills what it touches | Perfect bot dies at 22 s. Survival ~23 s for every blade/orb width tried | Maths: a thin sweep only catches ~20% of radial shots by passive coverage, so no parameter would fix it. Concept was wrong, not the numbers |
| v1 | Warden carries an **arc shield** at its orbit radius. Crossing the radius in either direction (shot arrives, or shield expands over it) can block | Perfect 35 s, still too harsh. Planner was also myopic (horizon shorter than shot flight time) | Improved the bot first so I wasn't tuning against a bad opponent |
| v2 | Better planner (2.5 s horizon, two-phase holds). Sweep over arc width / speed / burst rate. Picked ARC 110, V0 80, GAP0 1.7, BURST 0.1 | Clean ladder: novice 21 s, average 46 s, good 77 s, perfect 104 s. Naive tight 12 s, wide 8 s | Neither stance is dominant. Radius is used: perfect bot mean r 102, sd 43; time split tight 38% / mid 28% / wide 34% |
| v2b | **Fairness fix.** Shots spawned at r=260, outside the 420 square. Portrait phones would see them from top/bottom but not from the sides; laptops the reverse | After fix (440 square, spawn r=214): perfect 82 s, good 50 s, average 31 s, novice 16 s | Every gameplay object must be inside the logical square from the moment it exists. Became a hard rule and a test |

## Round 2 bot ladder (final v2b, 10 runs)

| bot | score | survival |
|---|---|---|
| naive hold-forever (tight) | ~7 | 12 s |
| naive release-forever (wide) | 0 | 8 s |
| naive mash / metronome | 0-2 | 8-10 s |
| planner ~400 ms delay, 8-tick jitter | 12 | 16 s |
| planner ~250 ms delay, 4-tick jitter | 121 | 31 s |
| planner ~150 ms delay, 2-tick jitter | 348 | 50 s |
| planner perfect | 589 | 82 s |

- Skill ladder is monotone with real separation. No stance exploit.
- Input density ~1 press/s. Comfortable.
- Perfect bot is *not* immortal: ramp is steep enough to end every run, so there's a ceiling to chase.

## Browser check (touch / key / mouse x phone portrait, phone landscape, laptop 1440x900, laptop 1280x720)
- Starts on first press everywhere. Held-tick counts for the same scripted taps: 37-40 across methods. No console errors.
- Scale: 0.93 on both phone orientations, 2.14 on laptop. The action now fills the short side on every screen (Ring Guard R1: 0.65; Tether R1: 0.49 in landscape).

## Problems carried into Round 3
1. **Shallow content.** One shot type. The stance (radius) dimension is used, but nothing *forces* variety in how.
2. Difficulty after the fairness fix is steep for a first-timer: the average human-ish bot lasts 31 s.
3. HUD sits on the logical square, so in portrait it floats mid-screen. Should anchor to screen edges.
4. Zero feedback or juice: no particles, sound, haptics, hit-stop, screen shake.
5. No onboarding.

## Round 3 plan (the big push)
Enemy types that make each stance good at something and bad at something else; designed waves with breathers; a heal mechanic so skilled runs can go long; full audio/haptic/particle pass; onboarding; edge-anchored HUD; persistent best score.

---

# Round 3: the big push (penultimate revision)

Goal: take Gyre from "a mechanic" to "a game". Everything below went in this round.

## What was added

**Gameplay depth**
- Six enemy types, each rewarding or punishing a stance:
  | Type | Shape | Behaviour | Why it matters |
  |---|---|---|---|
  | Dart | circle | straight in | baseline |
  | Swift | triangle | 1.8x speed, telegraphed by an edge chevron 0.6 s before it appears | wants fast reel-in (wide arc, quick reposition) |
  | Drifter | diamond | spirals while closing in | the arc has to *lead* it; spin speed matters |
  | Splitter | hexagon | breaks into 3 darts at radius 128 | kill it far out (wide stance) or face a triple |
  | Mine | square + fuse ring | stops at radius 98, detonates after 1.7 s | punishes sitting still: the arc must cross radius 98 at the right angle |
  | Star | gold star | harmless, worth 5 | lure: tempts you out of position |
- Wave director: designed patterns (stream, fan, pincer, spiral, half-ring) mixed by wave, a 2.5 s breather between waves, flawless wave heals 1 life, score multiplier from combos, "far kill" bonus.
- Same director is fully deterministic, so bots, replays and daily-seed style features all work.

**Feel and polish**
- Particles, screen shake, hit-stop (4 frames) on core hits, haptics (`navigator.vibrate`), shield afterimage trail, glow.
- WebAudio synth (no assets): pentatonic kill notes that climb with combo, hit/boom/split/heal/wave sounds, and a drone whose pitch follows the shield's spin.
- Wave colour shift, mine fuse ring, enemy shapes distinct (not colour-only).

**UX / device parity**
- HUD anchored to screen edges with safe-area insets (notch aware), not to the playfield.
- Stance meter on the left edge (WIDE / TIGHT).
- Attract-mode title screen that demonstrates the control; first-run coaching text that changes as you hold/release.
- Pause (button, `P`, auto on blur/tab hide), mute (button, `M`), best score saved, `prefers-reduced-motion` disables shake/hit-stop.
- Any key / any touch / any mouse button is the one input. Settings buttons are separate DOM elements and are *not* gameplay input.

## Tests run this round

| Test | Result |
|---|---|
| Bot ladder (8 runs per level, 400 s cap) | novice wave 3 (25 s), average wave 4 (37 s), good wave 6 (52 s), perfect wave 7 (66 s). Monotone. |
| Input parity (real CDP touch, mouse, keyboard; portrait, landscape, laptop) | ALL PASS: 6 presses registered everywhere, 4 ms tap registers via latch, multi-touch holds until last finger lifts, blur releases and pauses |
| Invariants (24 runs) | ALL HOLD: every entity inside the logical square from spawn, replay determinism, clone equivalence, no NaN |
| Screenshots (phone portrait, laptop) | Title / play / game-over rendered; HUD at screen edges |

## Bugs the tests caught this round
1. Title-screen demo kept running on the game-over state, so the hearts "healed" behind CORE LOST. Fixed: attract only runs in `ready`.
2. Combo label overlapped its progress bar.
3. First parity test failed because my criteria were absolute and the CDP touch path adds ~2 ticks of latency per release. Criteria made relative. (Real devices may differ; logged as a known unknown.)

## Findings that drive Round 4 (final improvements only)

1. **New enemies are barely seen.** Across all bot runs combined: splitters killed 1-2, mines 1-2. Runs end around wave 6-7, just when those types arrive. A feature nobody meets is wasted. -> Introduce each new type in its first wave with a guaranteed teaching moment, and flatten the ramp so players reach them.
2. **Swifts are the top killer** for every skill level (the bots can't see the telegraph; humans can). Ease slightly anyway.
3. **Pincers and spirals** cause most remaining deaths at waves 5-7. Push pincers later.
4. Heals ~1 per run on average: flawless-heal is working as a gentle lifeline.
5. Input density ~0.9 presses/s: comfortable.

No new features in Round 4.

---

# Round 4: final improvements (no new features)

Changes, all driven by Round 3 test findings:
| Finding | Fix | Result |
|---|---|---|
| New enemies barely met (splitter 1-2 kills, mine 1-2 across all bot runs) | First wave a type is available guarantees two of them, spaced out. Ramp flattened (speed +3.2/wave, was +4; fewer shots per wave; pincers from wave 6, spirals from wave 4; fewer swifts) | Best bot: mine kills 2 -> 17, star 5 -> 23, reaches wave 9 (was 7). Good bot wave 7 (was 6) |
| Swifts top killer at every skill | Telegraph chevron already in; ramp eased | still top killer for bots (they can't see telegraphs); humans can |
| iOS only unlocks audio on touch *release* | audio init also on pointerup | n/a (needs real iPhone) |
| No keyboard way to pause besides P | Esc pauses too | |
| Combo text overlapped bar, title demo corrupted game-over state | fixed in R3 pass | verified in screenshots |

Final verification on the shipped build:
- Invariants: ALL HOLD (24 runs, every entity inside logical square, deterministic replay, clone-equivalent, no NaN)
- Parity: ALL PASS (touch portrait, touch landscape, keyboard, mouse)
- Five viewport shapes (390x844, 844x390, 820x1180, 1440x900, 1280x720): render, no console errors
- Final bot ladder (8 runs): novice wave 4 / 33 s, average wave 4 / 39 s, good wave 7 / 72 s, perfect wave 9 / 86 s. Naive bots die in 5-13 s.

---

## Idea scoring (round 0)
| # | Idea | fun | 1-btn | orient | depth | novel | light | **score /5** |
|---|---|---|---|---|---|---|---|---|
| 1 | Tether Climb | 5 | 5 | 5 | 4 | 3 | 3 | **4.45** |
| 2 | Ring Guard | 4 | 5 | 5 | 4 | 3 | 5 | **4.36** |
| 3 | Blob Split | 4 | 5 | 4 | 4 | 4 | 3 | **4.09** |
| 4 | Echo Lap | 4 | 4 | 4 | 4 | 5 | 3 | **4.00** |
| 5 | Curve Snake | 4 | 5 | 5 | 3 | 2 | 4 | **4.00** |
| 6 | Planet Hop | 4 | 5 | 4 | 3 | 4 | 2 | **3.82** |
| 7 | Dive & Glide | 5 | 5 | 2 | 3 | 2 | 3 | **3.64** |
| 8 | Parry Duel | 3 | 5 | 4 | 4 | 2 | 3 | **3.64** |
| 9 | Pulse Orbit | 3 | 5 | 5 | 2 | 2 | 4 | **3.55** |
| 10 | Pendulum Painter | 3 | 4 | 4 | 3 | 3 | 4 | **3.45** |
| 11 | Sand Pour | 3 | 5 | 4 | 3 | 3 | 2 | **3.45** |
| 12 | Firefly Herd | 3 | 4 | 4 | 3 | 4 | 2 | **3.36** |
| 13 | Gravity Flip Runner | 3 | 5 | 3 | 2 | 1 | 5 | **3.18** |
| 14 | Stack Slice | 2 | 5 | 5 | 1 | 1 | 5 | **3.09** |
| 15 | Lane Courier | 2 | 4 | 3 | 2 | 1 | 5 | **2.73** |

Weights: {"fun":3,"oneButtonFit":2,"orientation":2,"depth":2,"novelty":1,"lightweight":1}

## Trajectory in one table
| Stage | Build | What the tests said | Decision |
|---|---|---|---|
| R1 | Ring Guard | robust, forgiving, smooth skill ladder; shallow; all die <1 min | keep as base |
| R1 | Tether Climb | physics unwinnable, then exploitable by micro-tapping; fragile to a dropped touch frame | keep the analog feel, drop the rest |
| R2 | Gyre v0 blade | thin sweep catches ~20% of shots; no parameter helps | concept wrong, switch to arc |
| R2 | Gyre v1-v2b | clean ladder, radius genuinely used, fairness bug (spawn outside screen) found and fixed | merge works |
| R3 | Gyre big push | 6 enemy types, waves, juice, audio, UX; parity + invariants tests added | content barely met by players |
| R4 | Gyre final | intro waves, flatter ramp, small fixes | ship |

## Re-running the tests
```
node tools/lab.js gyre 10 300 label      # bot ladder (LAB_DIR=r3)
node tools/diag.js 8 500                 # who kills whom, per skill
node tools/invariants.js r3/gyre-core.js # fairness / determinism
python3 tools/parity.py final/gyre.html  # touch vs mouse vs key
python3 tools/viewports.py final/gyre.html logs/shots/x
node build.js out.html Title "#080b17" shared/shell.js r3/gyre-core.js r3/gyre-fx.js r3/gyre-view.js
```

## What this process cannot tell you
- Whether it is fun. Bots measure skill gap, exploits, pacing, fairness; they cannot feel anything. The "perfect" bot is a 2.5 s look-ahead planner, not a perfect player.
- Real-device feel: touch latency on actual phones, iOS audio unlock, haptics (Android only), thermal/perf on old phones. Headless Chromium only.
- Whether the difficulty suits you. Wave 1-3 should be gentle; if not, `P.V0`, `P.VW`, `P.NW` in `r3/gyre-core.js` are the dials.
