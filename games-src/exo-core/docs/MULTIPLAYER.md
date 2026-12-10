# Two-player modes: improvement and balance notes

## Versus (now)
- Both players have the same fixed medium build. Enemies you destroy are sent to the other side after a 54 tick flight, never sent back, at a golden-angle spread so they do not stack.
- Natural spawn count is 45 percent of single player.

Ideas:
- Send strength should scale with what you destroyed: a brute or juggernaut sent counts for more than a dart. Right now every kill sends one enemy of the same type, so strong enemies are already the best weapon, but kills of tough enemies are rare. Consider a send cap of 3 per second so a shockwave cannot bury the other side.
- Comeback: the player behind (fewer lives) gets a slightly longer flight time on enemies sent to them (up to 90 ticks) so they can recover.
- Stalemate breaker: after 90 seconds, natural spawn density rises 5 percent every 10 seconds so a perfect-defence draw cannot last forever.
- Sent enemies should be visible one second earlier (the comet already shows; add a landing marker on the target side).
- Show who sent what in the replay (colour the comet by sender).
- Bot strengths: novice is beatable by a new player, pro should beat most humans. Tune with tools/mptest.js by playing bot against bot and checking the winner split (aim for roughly 50 / 50 between equal bots).

## Co-op (now)
- One core, two shields, both 28 percent smaller, spinning in opposite directions. Lives are shared.
- Risk: the second shield sits at its own radius, so the two players can park at the same angle and one becomes useless. Idea: a small push-apart (the shields cannot overlap by more than a third), or a bonus when they cover opposite sides.
- Score and lives are shared, so a weak partner drags a strong one down. Idea: a revive. A shield that fails to catch anything for 20 seconds goes dim, and the partner can re-light it by catching 5 in a row.
- Balance knob: arc scale 0.72 (in gyre-core.js, arcK). Raise to 0.8 if co-op feels too hard with two newcomers, lower if two experienced players find it easy.
- Different roles: player 2 could get the satellites and player 1 the sword, so the two feel different instead of identical mirrored shields.
