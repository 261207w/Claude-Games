# Glasshouse retrospective (v0.2 -> v0.3, 11 Dec 2026)

## What was wrong
- Wes: "the core gameplay loop kinda sucks but the mechanic is compelling", and the glass resolution was too low.
- v0.2 was a checklist: wipe the whole window, then tap the 3-5 things. No choices, no anticipation, nothing to come back for. Wiping everything was always the best move.
- The fog grid was coarse (cells of R/3.3, 6-11 px), so wipe edges looked soft and blocky on phones.
- No play data was ever recorded (Wes played via the preview hub, which has no database).

## Research that fed the redesign
- Car bingo / I-Spy on long drives: the fun is anticipation, things are fleeting and you call them out before they pass.
- Hidden Folks: tiny tap reactions everywhere make people-watching itself rewarding.
- TOEM: a stamp card of small requests gives a calm goal structure and a reason to look at everything.
- Hidden-object design notes (wooga): fairness needs decoys that are close but explainable, and items that are findable, not pixel hunts.
- Outside games: real top-deck bus riding (you only see a stretch at a time, wipe a peephole, stops are pauses), bingo halls (lines and the full-house rush), loyalty stamp cards.

## Ideas considered (picked in bold)
1. **Moving street + wipe ahead** (anticipation, only some of the window can be clear when it matters).
2. **3x3 bingo card with lines and full house** (choices: which squares to chase when two pass at once).
3. **Fares + Depot with upgrades and cosmetic window styles** (Wes wants stores, styles, variations).
4. **Tap reactions** on anyone (toy feel, no fail state).
5. Passenger requests ("can you see my dog?"), TOEM-style. Saved for v0.4.
6. Fleeting moments (a kiss under a lamp, fireworks, a shooting star) that only happen once. v0.4.
7. Photo mode: wipe a frame and snap a picture for the sketchbook. Later.
8. Steam-drawing: draw on the glass for points/shapes. Rejected, drifts from spotting.
9. Time-attack per stop (old loop with a timer). Rejected, that was the problem.
10. Passing double-decker bus with its own passengers looking back. v0.4 candidate.

## Next round (v0.4) plan
- Fleeting moments and a passing bus.
- Passenger requests from the seat behind you.
- Sound polish: stop announcements, doors, wiper-like squeaks, music bleed from shops.
- Use real play data from the test artifact (runs collection) to tune speed and how often items appear.
