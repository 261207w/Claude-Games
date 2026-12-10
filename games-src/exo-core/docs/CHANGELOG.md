# Exo Core changelog

Game versions are numbered MAJOR.MINOR. The "Artifact" column is the published version number on the artifact page, so you can roll back to it. Earlier entries are reconstructed from my notes and the round docs, so they are less detailed than the recent ones. Artifact versions 1 to 4 were early builds I did not record names for.

| Game | Artifact | Name | Date |
|---|---|---|---|
| 0.1 | | Round 1: two prototypes | day 1 |
| 0.2 | | Round 2: Gyre (the merge) | day 1 |
| 0.3 | | Round 3: the big push | day 1 |
| 0.4 | 1-4 | Round 4: final improvements, first published builds | day 1-2 |
| 1.0 | 5 | Major changes | 9 Dec |
| 1.1 | 6 | Supplementary changes | 9 Dec |
| 1.2 | 7 | Polish pass | 9 Dec |
| 1.3 | 8 | Fair play + arena | 9 Dec |
| 1.4 | 9 | Menus + polish | 9 Dec |
| 1.5 | 10 | Menu redesign | 9 Dec |
| 1.6 | 11 | Two players | 9 Dec |
| 1.7 | 12 (new link) | Tidal | 9 Dec |
| 1.7.2 | Tidal link v6 | Finale fix, ring, bigger buttons | 10 Dec |
| 1.7.3 | Netlify | Back to games hub button | 10 Dec |
| 1.8.0 | Netlify | Review fixes, batch 1 | 10 Dec |
| 1.9.0 | Netlify | Review fixes, batch 2: balance | 10 Dec |
| 2.0.0 | Netlify | Reasons to come back | 10 Dec |
| 2.1.0 | Netlify | Bombs, laser, death screen | 10 Dec |
| 2.1.1 | Netlify + GitHub Pages | Hub button fix | 10 Dec |

## 2.1.1 "Tidal": hub button fix
- The ALL GAMES button now works wherever the hub is hosted (including the new GitHub Pages site), not only on Netlify.

## 2.1.0 "Tidal": bombs, laser and a better death screen
- Carrier enemies: some enemies carry something, shown by a ring. Bombs (orange ring with a fuse, from wave 2, about 1 in 20) blow up the enemies around them when you block them. Coin carriers (gold ring) pay 5 bonus coins. Ward carriers (blue ring, rare, from wave 4) give you a layer of armour.
- New CARRIERS skill lane: Demolition I and II (bombs up to 1 in 10), Big Bang (bigger blasts), Gold Rush (twice the coin carriers, double pay) and Chain Reaction (bombs set each other off).
- New powerup, LASER: a beam from the core sweeps around on its own for about 6 seconds and destroys anything it touches.
- New powerup, BUDDY: a small ghost shield opposite yours with no timer. Your next hit shrinks it, the one after removes it.
- Wide Shield and Twin Shield last 25% longer.
- The magnet now really pulls: enemies near your shield get dragged along the ring toward it, and anything that slipped inside is pulled back out, so it can't sneak past to the core. The shield is also a little more forgiving just inside the ring while it swings out.
- Death screen: a KILLED BY card shows what got you, with a tiny looping replay of it and its codex line.
- When you can afford a skill, the UPGRADE button on the death screen glows and a NEW SKILL READY! tag bounces above it.
- iPhone: tapping fast no longer highlights the pause and sound buttons or the emoji as text.
- The codex has a new CARRIERS section.

## 2.0.0 "Tidal": reasons to come back (review batch 3)
- Daily challenge: one run a day on the same seed for everyone, no upgrades, from wave 1. Your first daily run each day pays 10 bonus shards.
- Missions: three goals at a time (kills, waves, flawless waves, multiplier, powerups and more). Finishing one pays shards and a new one replaces it. Find them under PLAY > MISSIONS.
- Mastery: on the Missions screen, spare shards buy Mastery ranks, so shards stay useful after the skill tree is full. Each rank adds 5% to the bonus coins at the end of a run.
- Shards now reward clean play: flawless waves pay more than scrappy ones.
- The end-of-run tally counts up, with the coins flying into it, on a dark plate so it's easy to read. Leftover messages no longer cover it.
- Music builds as your multiplier climbs: a beat comes in at x3, a counter-line at x4 and a shimmer at x5. Every song now loops over 8 chords instead of 4.
- New players who keep holding the button get a flashing LET GO card that explains why letting go helps.
- Save backup: Settings > SAVE BACKUP gives you a code to copy somewhere safe and paste back on a new phone or a cleared browser.
- Every screen's back button is now in the same place, top left.
- Co-op: shields are wider, and the first few seconds show which half of the screen (or which keys) each player uses.
- New cover, banner and cartridge back art.

## 1.9.0 "Tidal": review fixes, batch 2 (balance and polish)
- Version button: tap the version number on the title screen to read this changelog.
- No more "hold forever": holding the button for over 1.5 seconds switches off your satellites and the Aegis ghost shield until you let go. With every upgrade, holding the whole time used to reach wave 40+; now it dies around wave 14 to 19.
- The wave 14-16 wall is softer: enemies arrive at most about once a second (later waves last longer instead of getting denser) and speed climbs more gently after wave 8. Swift enemies give a longer warning in later waves.
- Charger, Brute and Juggernaut now arrive at waves 16, 17 and 19 (were 18, 20 and 23), so more players get to meet them.
- Elements are fairer: flaming enemies cost 1 life, not 2. Acid, frost and volt only hurt you if you catch them close to the core, so catching them far out is clean. Descriptions corrected (frost halves your spin, it doesn't freeze it).
- Every block now shows a crisp white pop where it landed.
- Light styles: shard numbers and NEW-enemy messages are readable, and the core stands out on Candy Shop and Permafrost.
- Smoother on phones: drawing resolution capped at 2x (looks the same, much less work) and no full-screen blur on touch screens.
- Saves: the game asks the browser to keep its data, and it can be added to the home screen as an app (home-screen apps keep their saves).
- Background bots now only play behind the menu, not during your run.

## 1.8.0 "Tidal": review fixes, batch 1
- No more freezes: fixed the crash when opening PLAY on a sideways phone, the game now carries on after any drawing error, and damaged save data is cleaned up on load. Older iPhones (iOS 15) no longer freeze on the game-over screen.
- Fixed a bug where the AI partner's planning moved your real Sentinel, which broke co-op/versus-with-bot games and their replays.
- Pause/mute buttons: slightly smaller, clear of the phone's rounded corners, the gap between them no longer swallows taps, and menu screens lay out around them.
- First three runs: a "BLOCK THE ARROWS / protect the core" card at the start, and the hold/release hint stays visible (no longer hidden behind the buttons).
- Tap to skip the death payout after a moment (it used to lock you out for 3.5 seconds).
- After a run, the button says UPGRADE and opens the skill tree on a skill you can afford (otherwise STYLES). The two shop screens are now called SKILLS and STYLES. First runs explain: shards buy skills, coins buy styles. The payout now says BONUS COINS so the two coin numbers make sense.
- A quick double-tap on PLAY no longer starts co-op by accident.
- TAP TO PLAY on touch screens; key hints are hidden for touch players.
- Sound mix: kills are louder and punchier, the background hum is much quieter (and audible on phones), danger warnings are louder, music sits lower and dips when you die, and audio pauses in background tabs.
- Text fixes: Settings now uses full-size rows (with pages on short screens), DEV MODE needs a second tap, skill prices no longer hide under the next skill, coin and shard totals no longer overlap, the duplicate multiplier label by WAVE is gone, NEW-enemy messages no longer cover incoming enemies, and the title logo no longer shows a ghost copy.
- Keyboard: Enter selects and the arrow keys move both ways in every menu (Space tap/hold still works).
- Rewards: Zen pays half coins, capped at 60 per session. Quitting a run from pause now pays the shards you earned. Checkpoint runs pay half-rate shards for the waves you skipped past (they used to pay nothing until you beat your best).

## 1.7.3 "Tidal" (Netlify hub)
- New ALL GAMES button on the title screen (top-left, under the version number) takes you back to the Claude Games hub. Esc on the title screen does the same, so it works keyboard-only too.
- Fixed the page setup for the standalone site: it was missing the phone-screen and text-encoding settings (it relied on the old artifact page for those), so phones now size it properly, notch/safe areas are respected, and symbols like › show correctly.

## 1.7.2 "Tidal" (artifact 5 of the Tidal link, Netlify)
- Version number now shows on the title screen (under CLICK TO PLAY) and at the bottom of Settings.
- Finale: gold coins and blue gems visibly burst out of the core and fall under gravity; counts scale with the payout. Short runs now pay more (shards about 1.4x, plus a coin bonus per wave).
- Removed the WIDE/TIGHT gauge on the left.
- Bottom-right buttons enlarged (68px).
- Multiplier ring is now a quarter arc at the top hugging the spawn ring; a tier-up sends a shockwave from the number round the whole circle.
- Bots are NOT regenerated for the tide change any more: they play by the old rules.
- Not yet built: new powerups (laser, mini twin, seesaw twin, mini sentinel, longer shields), see docs/NEXT.md.

## 1.7 "Tidal" (artifact 12, published as a separate artifact so the 1.6 link keeps its replays)
- Tide: enemies heading for your core slow down a little, and enemies heading for your shield speed up a little. The new skill Tidecaller (end of the OFFENCE column) doubles the effect.
- Co-op fix: the second shield was drawn with the first shield's width, so it looked wider or narrower than it really was. It now draws at its true size.
- Replays are numbered (#1, #2, ...) so you can tell them apart.
- Core version is now 4, so replays and the bot arena recordings from 1.6 and earlier do not play in this build. They stay playable in the 1.6 artifact.
- Bot arena recordings were regenerated for the tide.
- Finale (classic runs): when the core is lost it swells and shimmers, then bursts and pays out shards and coins. Payout uses your wave, your score and your best multiplier of the run. Shards now come ONLY from this finale (a little more than before); coins come from it and from play. Quitting a run early pays no shards.
- The finale now flows out of gameplay: the camera pushes in on the core as it shimmers, then it bursts into hundreds of coin and shard particles with a shockwave and screen shake, and the camera eases back out into the results screen.
- Many more coins fly out when coins drop.
- Score multiplier ring: a ring just outside where enemies spawn fills as your combo builds, shows the current multiplier, and pops a big x number with a ring pulse each time you reach a new tier (x2 to x5).
- Beta 3D style "Solid": hidden until Settings > EXPERIMENTAL FEATURES is ON. Enemies are stacked copies in a darker shade for depth plus a soft highlight from one fixed light, the core is a lit sphere, the shield is a thick bar with a drop shadow and highlight. Same simulation and rotations as the 2D style, so replays are unaffected. The three colourways work through the normal colourway system.
- Name: the game is now "Exo Core Tidal" (version 1.7).

## 1.6 (artifact 11): two players
- VERSUS: two games side by side (top and bottom on a phone held upright, left and right otherwise). Far fewer enemies spawn; when you destroy one it is sent on an arc to the other player. Last core standing wins.
- CO-OP: one game, two shields. The second shield (pink, dashed) spins the opposite way. Both shields are smaller than normal.
- Both modes use a fixed medium build with every powerup unlocked, so the skill tree does not matter. They give no coins, shards or best scores.
- FRIEND or BOT toggle on each card. Bot strength (novice, medium, pro) is in Settings. The bots use the same look-ahead brain as the bot arena.
- Controls on PC: any key on the left of the keyboard is player 1 and any key on the right is player 2, or (Settings) keyboard for player 1 and mouse for player 2. On a phone, touch your half of the screen. Against a bot, everything is yours.
- Replays work for both modes: save from the result screen, watch from Replays (labelled VERSUS or CO-OP).
- Main menu is now radial: PLAY in the middle, the other five entries on a ring around it.
- Changelog is a button in Settings: a scrollable wall of text (drag, mouse wheel, arrow keys).
- Skills and Styles no longer have tabs to jump between them.
- Skills can be switched off after you buy them (hold on a bought skill). Switching one off also switches off everything above it in the same column; switching one on needs the one below it on.
- Phone fixes: bot arena pill and colourway strip clear of the sound button, settings back row removed, menu button hidden on pages that have a back button, title no longer hidden by the back button.
- Background bot games: five instead of eight, about half as visible, and they step fewer ticks per frame.

---

## 1.5 (artifact 10): menu redesign
- Main menu rebuilt: a big glowing PLAY orb, slanted tiles for SKILLS, STYLES, CODEX and SETTINGS, and a REPLAYS pill. Hover zooms a tile and shoves the others aside.
- PLAY opens a page split evenly into SINGLE PLAYER (zen toggle and start-wave chip on the card), CO-OP and VERSUS (friend / bot toggle on each), plus BOT ARENA underneath. Co-op and versus are UI only for now and say "coming soon".
- Skills and Styles are now their own entries (they open the two halves of the shop). Extras is gone; the title screen is reached with the back button.
- One back button, always top-left, on every menu page and on codex, replays, settings and stats. It says where it goes ("TITLE", "MENU", "SETTINGS").
- Pages slide in and out sideways so you can tell how deep you are. Each page also changes the tint and tilt of the background.
- Title lettering now lives in the world, so it follows the same tilted curve as the rings and zooms with the camera. Tagline and blinking text removed.
- Bottom-right buttons cut to pause, menu (only where there is no back button) and sound, and made bigger. The settings and shop buttons are gone.
- Background bot games: eight faint games at random sizes, each tilted and drifting on its own path, drawn without the dark disc so they sit well in every style. They also show behind the menu.
- Settings: BOT STRENGTH (novice / medium / pro) for the future AI modes; two columns in landscape; version number shown at the bottom.

## 1.4 (artifact 9): menus + polish
- Nested menus with a play page, a camera that glides between the title, menu and sub pages, tilted title screen.
- Title screen reduced to "next style" and "click to play".
- Match start: flash, blur and zoom with a start sound; stronger death sound.
- Faint immortal bots behind the field in play (setting: Background Bots).
- Replay GIFs: 432 px wide, adaptive 256-colour palette fitted to each recording, 120 frame cap.
- Zen runs can start from a chosen wave.

## 1.3 (artifact 8): fair play + arena
- Fair spawning: a pass checks every blockable shot against where the shield can reach and delays or rotates unfair ones. Core version bumped to 3 (older saved replays show "OLD VERSION").
- Perfect bot (beam search over the real engine) added; Bot Arena v2 with 37 bots on a hex field, hover push and zoom, click for info.
- Design-a-bot panel with skill, build, reaction, wobble, lives and infinite-health cheats; copy any bot to the designer.
- Cinematic title screen: live bot game behind it, core in the corner, title curved around it, change the title style.
- Replay GIF export; zen runs now save replays; shop split into UPGRADES and STYLES tabs; tempo upgrades removed; rings drift instead of the core moving; drops lane highlighted as POWERUPS.

## 1.2 (artifact 7): polish pass
- Renamed to Exo Core. Slower, fixed schedule for new enemy types; some enemies and powerups cut; elements arrive one at a time.
- Shards only every third wave; checkpoint starts every 5 waves.
- Codex that unlocks as you meet things; fixed enemy art that is the same in every style; readability pass.
- Sword reworked (straight blade, faster, guard shield); magnet now widens your catch zone instead of pulling.
- Powerups bought through a new DROPS lane in the skill tree.
- Dev mode (unlocks everything, separate save); first Bot Arena.

## 1.1 (artifact 6): supplementary changes
- Generated music tracks, colourways per style, lifetime stats screen, gentle camera sway, circular title.

## 1.0 (artifact 5): major changes
- Bouncer enemy and elements, skill tree, shards versus coins, zombies, visual themes, a real menu, sentinel, death screen with replay, settings, replays list.

## 0.4: round 4, final improvements
- Guaranteed first sightings of new enemies; eased difficulty ramp; Esc pauses; iOS audio unlock on touch release; combo text and demo bugs fixed. Invariants and input-parity checks all passing.

## 0.3: round 3, the big push
- Six enemy types (dart, swift, drifter, splitter, mine, and more), powerups, combo, lives, shockwaves, sound, particles.

## 0.2: round 2, Gyre
- Merged the two prototypes: a core with a shield on a tether. Hold reels in (tight, fast, wide coverage), release pays out (wide orbit, slow, long reach). One input signal.

## 0.1: round 1, two prototypes
- Tether Climb and Ring Guard, picked from 15 one-button ideas, each tested with bots. Ring Guard's arc shield and Tether Climb's analogue hold became Gyre.
