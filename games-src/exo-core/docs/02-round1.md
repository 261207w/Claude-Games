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
