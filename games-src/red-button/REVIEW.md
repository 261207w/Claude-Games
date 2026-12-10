# Red Button evaluation pass (after v0.4.0, 2026-12-10)

Method: scripted real play of a fresh save on iPhone size (390x844, touch, ~7 taps/s for 25s, buying the first affordable thing), the economy sim (4 play styles), screenshots at 4 sizes, a code/UX read, and five review lenses. Research: Kongregate "Math of Idle Games" (Pecorella), Eric Guan "Idle Game Design Principles", plus well-known genre patterns (unfolding UI, threshold multipliers, attention rewards that never punish, prestige that unlocks mechanics).

## Reviews (score /10)
- First-time iPhone player (4/10): "I tapped, it melted. Tapped again, melted again." 4 melts in 25s; 79 of 175 taps did nothing. Vent isn't explained. Heat bar, vent, 3 tabs and x1/x10/Max all appear at once. Yellow focus ring sits on the button on touch.
- Idle-game veteran (6/10): numbers feel right, first buy in 3s, pairs are nice. But no visible long goal: rebuild is hidden in Stats, and +3% per rubber is a weak hook. Upgrades are mostly multipliers.
- Game-feel critic (7/10): squash, rings, tiers and music land. Floating numbers stack into a blob at speed; the melt is loud but there's no warning before it; the toast covers the ticker.
- Economy analyst (6/10): something affordable at all times, active wait max 95s. Idle-only players wait ~2 min around 45 min with nothing to check in for. Lucky buttons vanish if you're not there.
- Accessibility/UX (6/10): keyboard, 44px targets, reduced motion OK. Space presses even while a shop button is focused (Enter buys); heat state is colour plus multiplier text (fine); the counter isn't announced (fine, would be spammy).

## Patterns from the genre (not content)
1. Unfold the interface: start with almost nothing and reveal each system when it becomes useful.
2. Attention rewards should never punish: bonuses for being there, not penalties for tapping.
3. Show the next goal at all times (a progress bar to the next unlock).
4. Threshold milestones shift which generator is best, so the shop keeps changing.
5. Prestige should preview early and unlock new mechanics, not just a multiplier; later runs go faster.
6. Return visits are a key moment: make coming back feel like opening a present.

## Top 5 problems
1. Heat punishes new players (melts in ~6s at a normal tapping speed, no warning, 45% of taps wasted).
2. Everything shows at once, no onboarding, vent unexplained.
3. No visible goal or reason to care past ~20 min; rebuild hidden and weak.
4. Idle path thin at 40–55 min; nothing rewards checking in.
5. Polish bugs: focus ring on touch, stacked float numbers, toast over ticker.

## Top 5 opportunities
1. Unfolding UI as onboarding (shop, heat, vent, tabs appear one at a time).
2. The button's voice doubles as the tutorial and the personality.
3. Always-visible "next goal" chip, including rebuild progress.
4. Return presents: lucky buttons stack up while you're away and wait for you.
5. Rebuilds that change the button and unlock a new mechanic each time.

## Revised plan
- v0.5 "First five minutes": unfolding UI; heat retune (gentler start, 85% warning pulse + alarm, short forgiving first melt); button voice for tutorial + reactions (milestones, 60s neglect, melts); next-goal chip; return presents; polish fixes.
- v0.6 "Surprise and story": 3 rare events (decoy button, gold rush, power cut); odd-behaviour achievements; maintenance-log story paced to the first rebuild.
- v0.7 "Rebuild loop": rebuild previewed from minute one; each rebuild = new material/skin + one new mechanic (e.g. auto-vent valve, second mini-button, overclock); later runs faster.
