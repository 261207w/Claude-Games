# Exo Core (formerly Gyre): everything you've asked for, organised

Last updated: 9 Dec 2026. Status key: DONE (built and tested) / PLANNED / PARKED (remembered, not to be built until you ask).

Published versions of the same artifact, so you can roll back if something breaks:

| Version | What it is |
|---|---|
| 5 | **1 Major changes**: bouncer, elements, skill tree, shards vs coins, zombies, themes, menu, sentinel, death screen, settings, replays list |
| 6 | **2 Supplementary changes**: music, colourways, stats, camera sway, circular title |
| 7 | **3 Polish pass**: pacing, checkpoints, codex, readability, new enemy art, sword rework, drops lane, dev mode, bot arena, rename |
| 8 | **4 Fair play + arena**: fair spawning, perfect bot, Bot Arena v2 + designer, cinematic title, GIF export, zen replays, shop/UI tweaks |
| 9 | **5 Menus + polish**: nested menus, camera transitions, match-start flash, background bots, sharper GIFs |
| 10 | **6 Menu redesign** (game v1.5): orb/tile menu, play page, back button, floating bot games; see docs/CHANGELOG.md |
| 11 | **7 Code cleanup**: no behaviour change; annotated and tidied (still to come) |

---

## The polish pass (your messages from 19:48)

| Request | Status |
|---|---|
| Rename the game to Exo Core | DONE (title, menu, page title; your saved data keeps working) |
| Balance: a lot was thrown at once; progression pacing | DONE. New enemy types arrive on a slow fixed schedule (one every ~2 waves, wave 3 to 23). Cut the Gnat and Hive enemies. Cut 3 powerups (Auto Aim, Reach, Gold Rush). Max one powerup per wave. Elements arrive one at a time (waves 11, 13, 15, 17). |
| Shards much less frequent | DONE. Shards are only awarded every third wave, so upgrades take real play to afford. |
| Checkpoint every 5 waves, start from any you've reached | DONE. Menu gets a START WAVE button once you've reached wave 6. Checkpoint runs only earn shards for waves beyond your previous best, so they can't be farmed. |
| In-game encyclopedia that unlocks as you meet things | DONE. CODEX in the menu: enemies, elements and powerups; each entry shows "?" until you meet it. |
| Visual clarity / readability across styles | DONE (first round): a soft plate and colour ring under every enemy; huge backdrop elements (sun, light rays, radar sweep) dimmed; fewer particles, popups and less shake. Overlapping text fixed on the screens I audited. |
| Each enemy and element has one fixed design, the same in every style | DONE. Every enemy has its own silhouette and details (dart kite, swift arrow with speed streaks, drifter with a spiral, splitter showing three inner dots, mine with spikes and a blinking light, bouncer with a bumper, zigzag lightning, phantom ghost, orbiter with a moon, charger with a flame tail, brute and juggernaut armour). Elements are overlays: flames, acid drips, ice spikes, sparks. Styles only change colours now. The old Zombie-only art was removed so zombies follow the same rule. |
| Sword was bad: rework | DONE. The sword is a straight blade from the core out to the edge, so you only aim the angle, not the radius. It spins faster, has a small guard shield, and sweeps with a soft fan instead of the odd arc trail. Duration cut from 10 s to 8 s of danger time. |
| Magnet pulled enemies to where you were | DONE. It now makes your shield magnetic: a much bigger catch zone. Nothing is pulled. |
| Powerups should be bought, tied to the skill tree | DONE. New DROPS lane in the skill tree. You start with Wide, Slow, Armour and Life only. Twin, Nova, Magnet + Double, Chain, Sword, then Freeze + Sentinel are bought in order. |
| Replay: pick the style while watching | DONE. A STYLE button in the replay viewer cycles through the styles you own. |
| Dev mode toggle in Settings: everything unlocked, separate from real data | DONE. Unlocks all styles, upgrades, codex, checkpoints and colourways. Dev runs use a completely separate save (coins, upgrades, stats, replays) and are recorded in a separate database collection. |
| Reset my save (with dev tools) | DONE. With dev mode on, Settings shows RESET DEV SAVE and RESET REAL SAVE (each needs a second tap to confirm). |
| Bot arena: watch ~25 bots play at once | DONE. BOT ARENA in the menu plays 25 recorded bot runs live (5 upgrade levels x skill levels), with a fast-forward button. |
| Share replays more easily | PLANNED (you said leave it if it's big). |
| Have bots try it and look at my gameplay | DONE. See below. |

### What the bots found (8 runs per row)

| Build | Median wave reached |
|---|---|
| No upgrades (good player) | 10: a clear wall |
| Mid-tree upgrades | 13 |
| Full tree, powerups not unlocked (earlier test) | 17 |
| Full tree and all powerups unlocked | 22 (average player), 29 (good player) |

Your own runs reached waves 7 to 13, so the wall at about 10 matches how you play. The new Drops lane makes the end game much stronger than before, mainly through the sword.

---

## Earlier rounds

Everything from the earlier lists is built: skill tree with shards, coins for styles, 18 styles, elemental variants, death screen layout, settings, saved replays with a clear Save button, louder sound, music, colourways, stats, camera sway, circular title, sentinel and satellites.

Known gaps:
- **Music** is generated in code (four simple looping tracks), because my sandbox can't download free music. The song picker is real and tracks can be swapped later.
- **Theme-linked sound** exists in a simple form (each style changes the waveform of the sound effects).
- **Colourways** are automatic recolours, not hand-made palettes.
- **Old saved replays** from before this version may not match the new rules; the viewer says so.
- **GIF export** was never built.

---

## Parked ideas (remembered, not building yet)

- **Idle fork**: starts like Exo Core, then becomes an automation game (cookie clicker / faceminer style). You buy automated spinners, eventually an array of them.
- End-of-run GIF export.
- Boss waves.
- Easier replay sharing.

---

## How we test

- `tools/invariants.js`: 24 runs checking nothing escapes the arena, replays repeat exactly, no NaN.
- `tools/sweep3.js`: planner bots at several skill levels and upgrade sets, to tune difficulty.
- `tools/mkbots.js`: records the 25 bot runs used by the Bot Arena (re-run after any rule change).
- Browser screenshots of every screen at phone portrait, phone landscape and laptop sizes.
- Your runs are recorded to the artifact's database; dev-mode runs go to a separate collection.

## Final balance numbers (polish pass, core v2, sword 480 ticks)
- No upgrades: wall near wave 10. Mid tree: median wave 13 (good player, 12-14).
- Full tree + Drops lane: median wave 27 (22-31) for a good player. Still strong late game; watch for further tuning.
- Bot arena recordings: FULL presets ~17-18 average.


## Round 4 (your 20:40 notes)
| Request | Status |
|---|---|
| Spawns felt random / sometimes impossible | DONE. A fairness pass checks every blockable shot against where the shield can physically be (it only turns one way, at a limited speed), delaying or nudging shots that could not be reached. The perfect bot takes about half the hits it did before (wave 4+: 0.25 vs 0.42 per wave; wave 10+: 0.50 vs 0.88) and dies far less. |
| Perfect bot, and watch it | DONE. tools/oracle.js (beam search with full knowledge of the spawn schedule). Seven perfect-style bots are in the arena. |
| Analyse my play | DONE, see chat summary (tools/analyse.js). |
| Shop: upgrades first, two halves obvious | DONE. Upgrades tab first, labels say "spend shards" / "spend coins". |
| Remove tempo upgrades | DONE (lane removed; old saves ignore them). |
| Start level looks like a level select | PLANNED (START WAVE picker is still the tap-to-cycle button). |
| Rings move instead of the core | DONE. Core is fixed; each background ring breathes and drifts. |
| Drops lane distinguished | DONE. Gold dashed panel labelled POWERUPS. |
| Zen replays | DONE. Leaving a zen run (or pressing R) saves it. |
| GIF export | DONE. GIF button in the replay viewer records the world, encodes in-page, saves through the download capability. |
| Bot Arena: battlefield circle, hover/click zoom, info, no plastered names | DONE. 37 bots in a filled circle. |
| Design-a-bot panel + cheats | DONE. Reaction, wobble, foresight, build, lives, infinite health, start wave. |
| Cinematic title, style switch, return to it | DONE. Menu has TITLE SCREEN. |
| Enemy text buggy across styles | PARTLY. Font sizes in some styles still need a pass. |
| Enclosures only after a dual-shield chance | NOT NEEDED so far: the fairness pass covers it. Revisit if halfrings still feel unfair. |

## Later: anti-hold pressure (suffocation)
With dev mode and everything unlocked the player can just hold click and never die. Late game needs an incentive to keep acting, e.g. a suffocation meter that fills while the shield stays parked / the player does nothing new and is relieved by kills, pickups or moving. BIG task, not started.

## Later: two-player modes (idea from 2026-12-09, do NOT start until asked)
- VERSUS: two game instances side by side (PC: left/right halves, any key on the left half of the keyboard = P1, right = P2; or keyboard vs mouse option). Far fewer enemies; a defeated enemy is sent on an arc to the other player. Phone: one player top, one bottom, field shrunk, touch on that half = that player.
- CO-OP: normal single-player rules, each player controls one shield; shields spin in opposite directions, visually distinct, smaller than default. Ignores the skill tree: fixed medium build with all powerups unlocked.
- Both modes get an opponent toggle: FRIEND (local) / AI novice / AI medium / AI pro (reuse the bot brain). Needs PC vs phone detection for the control layout.
