# Red Button: clicker design notes

## Brainstorm (round 1, v0.2.0)
Ideas considered, best first. ✓ = built in v0.2.0.

1. ✓ Presses as currency: every push of the button earns presses.
2. ✓ Pressers: things you buy that press the button for you (idle income), ten tiers from a spare finger up to the Big Red Void.
3. ✓ Heat: tapping fast heats the button and multiplies each press (up to x5). Hit 100% and it overheats and locks for a few seconds. Skill = keep it hot without melting it. This is the game's own twist.
4. ✓ Lucky button: a gold button pops up now and then. Tap it for a frenzy (x7 income), a jackpot, or a click storm.
5. ✓ Upgrades: each presser doubles at 1/10/25/50/100 owned; thumb upgrades for clicks; heat upgrades; lucky upgrades.
6. ✓ Rebuild the Button (prestige): reset for rubber, each rubber is +2% to everything forever.
7. ✓ Away earnings: half speed for up to 8 hours while the game is closed.
8. ✓ Achievements: each one is +1% income.
9. ✓ Buy x1 / x10 / Max.
10. ✓ Big-number formatting (K, M, B, T...).
11. ✓ News ticker of silly lines that change as you progress.
12. ✓ Keyboard shortcuts: Space presses, 1–0 buy pressers, G grabs the lucky button.
13. Later: button skins unlocked by achievements.
14. Later: daily "button of the day" bonus.
15. Later: rubber shop (spend prestige currency on permanent perks).
16. Later: sound pack that gets louder/heavier with heat.
17. Rejected: hold-to-press (iPhone long-press issues), shaking the phone (needs a permission prompt).

## Balance targets
- First presser within ~15 seconds of play.
- Something to buy roughly every 30–60 seconds early on.
- First Rebuild available in roughly 45–90 minutes of mixed active/idle play.

## Development cycle (Claude owns this game, set 2026-12-10)
Each round (about hourly, one version per round):
1. Review: play through the test harness, re-read the code, check the sim numbers and this backlog.
2. Pick 1–3 changes: a fix or polish item plus at most one new feature.
3. Build, then rerun the automated checks, the economy sim and screenshots at the 4 sizes.
4. Bump the version, add a changelog entry, commit to branch game/red-button (never main).
5. Republish the private test page and post a short note with the link and version.

## Round plan
- v0.3: rubber shop (spend rubber on permanent perks), sound that gets heavier with heat.
- v0.4: button skins unlocked by achievements.
- v0.5: daily button-of-the-day bonus, more pressers/achievements for the late game.
- Ongoing: banner refresh once the look has drifted.
