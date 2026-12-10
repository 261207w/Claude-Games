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
