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
