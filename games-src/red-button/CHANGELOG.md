# Red Button changelog

The game is a single file: `public/games/red-button/index.html` (no build step).

## v0.8.0 "Ready for humans" (2026-12-10)
- The game has an ending. Once your button is Gold, a new section in the Stats tab shows the machine downstairs filling up with presses. Reach 100 B presses in one run and you can "Wake the machine": a 150-press finale where the button glows, the screen shakes and the sound climbs, then an ending screen with the story's conclusion, your lifetime stats and a short song. You can keep playing afterwards, and your button keeps a soft starlight glow.
- 3 new maintenance log entries lead to the ending (15 in total), plus a new achievement: The last press.
- The goal chip shows how close the machine is once you reach Gold.
- iPhone: tapping fast no longer highlights text, emoji or buttons, and long-presses no longer open the copy menu.
- Smoother on phones: the screen only updates text when it changes, and effects run at the same speed on 60Hz and 120Hz screens (they used to run double speed on newer iPhones).
- Self-review. Fun: there is finally something to aim for, and the finale is a proper payoff for the story. Flat: the trip to the ending is long (simulated: about 2 to 3 hours of active play), and the late game between Obsidian and the finale is mostly waiting. Next: watch the play data for where people stop, then tighten the late game.

## v0.7.0 "Rebuild loop" (2026-12-10)
- Every rebuild now remakes the button in a new material with its own new trick: Rubber (auto-vent at 85%, can be switched off in Settings), Brass (TURBO button: charges over 90s, helpers x3 for 15s, key T), Glass (every press echoes for half value), Obsidian (each vent doubles helpers for 30s), Gold (lucky buttons and events twice as often).
- Rebuilds are worth more and get faster: rubber now counts only this run's presses, every rubber is +10% (was +3%), and each rebuild makes everything 5% cheaper (up to 30%). Simulated runs: about 41, 36, 25, 20 and 18 minutes for rebuilds 1 to 5.
- A "Rebuilt in ..." screen tells you what changed. The Stats tab previews the next material and its trick.
- 4 new maintenance log entries, one per material, continue the story downstairs.
- 3 new achievements: Brass band, Glass act, Heart of gold.
- Anonymous play data: when played in the Claude test page, the game saves a short, nameless summary of each session (how long, what was bought when, vents, melts, events, rebuilds, screen size) so the next review can use real play instead of guesses. Nothing is sent from the website.
- Self-review. Fun: rebuilding finally feels like a reward, not a reset, and each material changes how you play for a while. Flat: after Gold there is nothing new, and there is no ending yet. Next: v0.8 adds late-game content and a real ending, polishes iPhone, and fixes the worst problems from a fresh-eyes review.

## v0.6.0 "Surprise and story" (2026-12-10)
- Maintenance log: 8 entries found as you press (Stats tab) reveal who installed the button in Room 9, what the cable under the floor powers, and why it must keep being pressed. The 7th lands right as the first rebuild unlocks; the 8th waits on the other side.
- Rare events every 3–7 minutes (after 3 minutes of play): a runaway decoy button (catch it in 4 taps), a 20s gold rush (presses x4), and a power cut (helpers stop; press 15 times to restart them for a x5 surge, or wait 15s).
- The button's voice now matches the story: new musings, melt and idle lines, reactions to every log entry.
- 7 new achievements for odd behaviour: Patience (no press for a minute), Caught the decoy, Gold digger, Electrician, Archivist, Night shift (play after midnight), Speed demon (15 presses in 2s).
- New "How this was made" page (title screen and Settings): the honest timeline of how the game was designed by AI.
- Version is now a button: tap it to read this changelog in the game.
- Phone portrait gives the button a bit more room.
- Self-review. Fun: the log gives a real reason to reach the rebuild, and power cuts make idle players do something. Flat: the rebuild itself is still just "+3%, start again", which undercuts the story's promise. Next: v0.7 makes each rebuild change the button and unlock a new mechanic.

## v0.5.0 "First five minutes" (2026-12-10)
- Heat is now opt-in danger: a built-in safety valve stops heat at 90%, so the button can't melt. After a few vents you can buy "Remove Safety Valve" to go past 90% (presses x1.5 more up there), with a pulsing warning and alarm from 85%. A normal tapper never melts in the first 5 minutes (fresh test at 7 taps/s: 0 melts, every tap counts; v0.4 had 4 melts in 25s).
- The game unfolds: you start with just the button and the counter. Per-second, the heat bar, the VENT button, tabs and buy x10/Max appear as they become useful.
- The button talks. Its lines teach you each system as it appears and react to milestones, melting, lucky buttons and being ignored for a minute.
- "Next: ..." goal with a progress bar is always on screen.
- Return presents: every 2 minutes away leaves a lucky button (up to 3) that waits for you instead of vanishing.
- Polish: no yellow focus ring on touch, press numbers spread out instead of stacking, pop-ups moved to the top bar (and queue one at a time), lucky button avoids the heat bar and text.
- Self-review. Fun: the first minute now teaches itself and feels generous; tapping never feels punished. Flat: the voice is helpful but not yet funny or mysterious, and there's no story pull toward the rebuild. Next: v0.6 adds rare surprise events, odd achievements and the slow reveal of who installed the button.

## v0.4.0 "Choices" (2026-12-10)
- VENT button (or V): cash in all your heat at once for a burst of presses. Higher heat = much bigger vent, but hit 100% and it melts first. Heat is now a gamble, not just "tap fast".
- Risk-taker upgrades: Pressure Gauge (vents x2), Red Line (presses x2 above 90% heat), Meltdown Bonus (melting fires a free vent + 15s x3 afterglow), Steam Turbine (vents x3).
- Helper pairs: Cat Toys, Oil Change, Assembly Line, Lunar Chant, Event Horizon. Each one of A boosts B by 2% and vice versa, so buying them in step pays.
- Fewer, juicier upgrades: the 50 plain "x2" upgrades are now 33 named ones (x2, x3, x4 per helper, e.g. Catnip, V12, Many Worlds). Old saves get the old upgrades refunded.
- New mid-game helper: Button Mime (3.6M). Closes the 40–55 min dead zone.
- New achievements: Let off steam, Pressure cooker, Meltdown x10.
- Pacing (sim, realistic active player): longest wait for a good purchase in the first hour 95s (was ~4 min); first rebuild ready at ~38–44 min.
- Self-review. Fun: venting at 95% is a proper heart-in-mouth moment, and pairs make the shop feel like a puzzle. Flat: still no reason to care about the button as a character, and idle-only players still wait ~2 min around 45 min. Next: v0.5 gives the button a personality and adds rare surprise events.

## v0.3.0 "Feel" (2026-12-10)
- The button squashes, springs back and recoils on every press; the base flexes with it.
- Press sound has 4 heat tiers: thump + click when cool, then a tick, a sparkle and a sizzle layer as it heats up.
- Screen shake above 75% heat, big shake + orange flash + shockwave when it melts.
- Every press sends a shockwave ring and a soft flash (visual "haptics", since iPhone web can't vibrate). Press numbers pop in and grow with heat.
- Mega press: every 100th press is worth x10, with a gold flash, big burst and fanfare.
- Original music loop (A minor, 112 BPM): bass and kick to start, hats join at 5/s, arpeggio at 200/s, pad at 20K/s, claps while the button is hot. New Music on/off setting.
- Pacing: Button Factory, Order of the Press and Moon Piston are cheaper, so the mid-game arrives sooner (factory ~27 min, monks ~48 min).
- New cartridge art for the hub shelf: spine.jpg and label.jpg.
- Self-review. Fun: pressing now has real weight, and the heat tiers make you hear yourself getting hotter. Flat: around 40–55 min the best purchase is still a 3–4 minute save (there's always something cheap to buy, but nothing exciting), and heat is still just "tap fast". Next: v0.4 makes heat a real choice (vent it for a burst) and adds helper pairs.

## v0.2.1 (2026-12-10)
- Away earnings now run at full speed (was half), for up to 24 hours (was 8).

## v0.2.0 (2026-12-10)
- Now a clicker game. Presses are money: spend them on 10 kinds of "pressers" that press the button for you.
- Heat: tapping fast heats the button and multiplies every press up to x5. Hit 100% and it melts and locks for 3 seconds.
- Lucky gold button pops up every 1–2.5 minutes: frenzy (x7 income), jackpot, or click storm (x15 presses).
- 62 upgrades (presser doublers, thumb, heat and lucky upgrades), unlocked as you play.
- Rebuild the Button: reset for rubber, +3% to everything per rubber, forever. First one is ready after about 40–45 minutes.
- 20 achievements, +1% income each. Earnings while away at half speed, up to 8 hours (changed in v0.2.1).
- Buy x1 / x10 / Max. Stats tab. Silly news ticker.
- Keyboard: Space presses, 1–0 buy pressers, G grabs the lucky button, Esc settings.
- Progress saves on the device. Presses from v0.1 carry over.
- Balance tested with a simulation of four play styles; layout tested at 390x844, 844x390, 768x1024, 1280x720.

## v0.1.0 (2026-12-10)
- First version: a test game to prove the hub workflow.
- Big red button with press counter, best streak (presses within 0.6s), milestone messages and confetti.
- Title screen and settings both show the version and a "Back to games hub" button; a "‹ Games hub" button stays top-left during play.
- Settings: sound on/off, vibration on/off (Android only), reset presses.
- Controls: tap, click, or Space/Enter. Esc opens/closes settings.
- Cover and banner art.
