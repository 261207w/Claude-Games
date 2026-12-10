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
