# Hub changelog (public/index.html)

## Hub v3.5.18 (2026-12-18)
- Rattle 0.7.0 (toy box pack). Version bump only.

## Hub v3.5.17 (2026-12-17)
- Listening Post 0.3.0 (Wanted signal each night, 6 new signals). Version bump only.

## Hub v3.5.16 (2026-12-17)
- Listening Post 0.2.0 (night conditions, badges, streaks). Version bump only.

## Hub v3.5.15 (2026-12-11)
- Flood your town 0.6.0 (night mode, giant duck). Version bump only.

## Hub v3.5.14 (2026-12-11)
- Rattle 0.6.0 (Liar's Dice vs goblins). Version bump only.

## Hub v3.5.13 (2026-12-11)
- Glasshouse 0.4.0 (moments, passing buses, passenger requests). Version bump only.

## Hub v3.5.12 (2026-12-11)
- Listening Post 0.1.0 replaces three demos (Spectrogram, Chladni, Interference merged into one game). Old demo links forward to it.

## Hub v3.5.11 (2026-12-11)
- Rattle 0.5.0 (Yatzy score card, custom dice colours). Version bump only.

## Hub v3.5.10 (2026-12-11)
- Flood your town 0.5.0 (disasters, medals, share card). Version bump only.

## Hub v3.5.9 (2026-12-11)
- Glasshouse 0.3.0 (moving bus bingo, sharper glass, Depot). Version bump only.

## Hub v3.5.8 (2026-12-11)
- Rattle 0.4.0 (Pig dice game). Version bump only.

## Hub v3.5.7 (2026-12-11)
- Flood your town 0.4.0 (Arcade mode). Version bump only.

## Hub v3.5.6 (2026-12-11)
- Rattle 0.3.0 (polyhedral dice, styles, stickers, challenges, glitter). Version bump only.

## Hub v3.5.5 (2026-12-11)
- Spectrogram 0.1.0 added as a demo (its idea cartridge removed).

## Hub v3.5.4 (2026-12-11)
- Rating fallback feedback rows now carry the live hub version (read from .setver) instead of a hard-coded "3.4.0".
- Warhead 0.1.0 added as a full game (Wes wanted it out of demo).

## Hub v3.5.3 (2026-12-10)
- Shared kit 1.0.1 in every game: the corner capture/feedback button is hidden by default (data-button="on" brings it back). Opt-in play data unchanged.

## Hub v3.5.2 (2026-12-10)
- Page scrolls smoothly with the pull-out (starts at once, aimed at the drawer's final size) so the cartridge never leaves the screen.
- Flood your town and Rattle promoted out of demo (Wes).
- Hub version chip at the top of the page.
- Classic theme: each shelf is a bay of a wooden bookcase (posts, top rail, plank back panel).
- Tactile sounds (clack/thump helpers; new 'slot' sound for the console insert).
- Fixed: CLAUDE GAMES label off-centre during the open spin (explicit centring).

## Hub v3.5.1 (2026-12-10)
- Fixed: the 3D cartridge copy was drawn above its own box, so it never reached the slot (games looked like they did not go in, ideas stopped halfway then vanished).
- Fixed for Safari: the slot clip now uses clip-path + mask (Safari ignores overflow:hidden on 3D layers), and cartridge side art hides with its face.

## Hub v3.5.0 (2026-12-10)
- The console is now 3D: you see its top with the slot, and cartridges go down into the slot.
- Rate an idea and it sinks all the way into the console and leaves the shelf, with an Undo button for 10 seconds. Real games still go in halfway.
- Smoother start when a cartridge heads for the console (no jump).
- Voted ideas are remembered per device (localStorage hubVoted).

## Hub v3.4.0 (2026-12-10)
- Rate every game and idea with 4 buttons (great, good, not good, bad) instead of Vouch.
- The 3D cartridge itself now slides into the console when you press Play.
- Less repetition: the name, tag and platform no longer repeat under the cartridge, and idea cartridges no longer get a second CONCEPT stamp or platform badge on top of their art.
- NEW tags removed (they also left half a tag on the 3D cartridge's spine).
- Demo cartridges are amber on every side of the 3D model.
- The player captures banner moved to Settings > Experimental features (off by default).
- Settings: the iPhone home-screen steps are folded away.
- Smoother hand-off when a cartridge settles after sliding out of the shelf.
- Opened from the iPhone home screen, the hub now runs full screen with a dark status bar instead of white bars (player feedback).
- Backend: vote kind "rate" with value 2/1/-1/-2 (latest per session counts); votes GET adds rate tallies, old vouches count as +1. Falls back to a "[rating]" feedback row until the new Code.gs is deployed.

## Hub v3.3.1 (2026-12-10)
- Fix: a shelf can now hold both the DEMOS and IDEAS signs (before, the IDEAS sign replaced DEMOS on wide screens).
- Two new themes: Vaporwave (neon grid sunset) and Forest (moss and wood). 10 themes now.
- New synth sounds: chord on theme change, warning blip on picking a DEMO cartridge, low buzz when a game is blocked on this device, whoosh on cartridge flip.
- Rule (Wes): every push to main bumps the hub version at least one patch number, with a changelog line, even when only games changed.

## Hub v3.3.0 (2026-12-10)
- Platform limits: a game whose "platforms" doesn't include this device (phone = coarse pointer with no fine pointer) shows "PC only" / "Phone only" instead of Play. Settings > Ignore platform limits (localStorage hubAnyPlat, off by default) allows it anyway.
- New DEMOS section. games.json entries with "demo": true are games that are still rough: amber cartridges with hazard tape and a DEMO stamp (spine, 3D cartridge with a DEMO tape on the label, and a DEMO tag in the drawer), after a yellow DEMOS warning sign. Shelf order is always games, then demos, then ideas (drag order and most-iterated order apply inside each group).

## Hub v3.2.2 (2026-12-10)
- Ready for the new backend: vouches, suggestions, captures and the opt-in play data go to the Claude Games backend (games.json "backend"); Netlify Forms removed. The play data switch is now "Help improve the games". Opt-in key is localStorage cg:shareData. Formats: BACKEND.md (infra/backend).

## Hub v3.2.1 (2026-12-10)
- Hub files moved into their own folder (hub/). The site's front page forwards there, so old links and every game's Back to hub button still work. Hub page is public/hub/index.html (uses <base href="../"> so data paths stay root-relative); icons in public/hub/. games.json, ideas.json and ideas/ stay at public/ root.

## Hub v3.2.0 (2026-12-10)
- Cartridges match: the 3D cartridge is as thick as the ones on the shelf, and its side is the same spine you see on the shelf.
- Picking a game pulls its cartridge out of the shelf (leaving a gap) and swings it round into view.
- Ideas now fill shelves completely: the rest of the last games shelf, plus a whole new shelf if fewer than 3 fit.
- Roadmap button under the shelves.
- Settings: Share usage data switch (off by default) and a Download all games button (live once the download is set up).
- games.json top-level config the hub reads: "captures", "usage" (POST text/plain JSON events), "download" (zip URL). Opt-in flag shared with games: localStorage "claudeGamesShareData" = "1".

## Hub v3.1.0 (2026-12-10)
- Player captures band under the title: a slow-scrolling strip of screenshots and GIFs shared from the games. It shows sample art from each game until real captures arrive.
- Open a game and the strip glides down under its shelf and shows only that game's pictures.
- Removed the Tilted games option.
- Captures come from a Google Apps Script web app that saves into Wes's Google Drive (games.json "captures" = its URL). See HUB.md "Player captures".

## Hub v3.0.0 (2026-12-10)
- 8 themes in Settings to celebrate 3.0: Classic, 80s Neon, Retro 70s, Modern, Arcade, Deep Space, Toybox and Noir.
- Ideas now fill the rest of the shelf to suit your screen (at least 3), re-picked each visit.
- New "Tilted games" option in Settings (off by default): cartridges lean a bit at random.
- New look for the IDEAS marker: a glowing lightbulb with a dashed line.
- Ideas show PC / MOBILE labels like the real games.
- Console: finished base with feet, no drag bar, and a gentler scroll wobble that moves the right way.

## Hub v2.9.0 (2026-12-10)
- Three random ideas now always sit on the shelf, re-picked every time the page loads. The Settings tickbox is now "Show ALL ideas".
- Cartridges line up exactly with the console slot and slide into the opening.
- The console at the bottom has a new look, wobbles a little as you scroll, and you can drag it up to look at it; it pulls back down when you let go.
- A wooden IDEAS divider separates real games from ideas, and idea cartridges are now see-through teal.

## Hub v2.8.0 (2026-12-10)
- Fixed the crash after pressing Play on the test page (it now opens the game in a new tab there).
- Cartridges are proper solid 3D boxes: all six sides face outward, so no more see-through near side, and the angled top corners have their own faces.
- Version number printed on the cartridge.
- Cartridges tilt depending on where you hold them while turning, and tilt more on mouse hover.
- The console now always peeks up from the bottom of the screen and rises when used. Cartridges go into the slot itself, not behind the console.
- Real games go in halfway, then fade to black. Idea cartridges have a Vouch for this game button: the cartridge gets sucked all the way in, confetti pops out and you get a Vouched! message.
- New + Suggest a game button: write a title and description and it appears on the shelf as an idea cartridge anyone can vouch for.
- Live site: suggestions and vouches go to Netlify Forms (forms "suggest" and "interest"); they show for the person who made them, others see them once added to ideas.json. Test page: shared through the artifact database.

## Hub v2.7.0 (2026-12-10)
- PC and mobile badges on each cartridge (from a new games.json "platforms" field).
- Shelf now starts with the most worked-on games first. Dragging still sets your own order.
- Game ideas get an "I'm interested" button, so Claude can see which ideas people want built.
- 3D flip rebuilt so it works on every browser. Tap or click the cartridge to flip it, or drag it sideways to turn it by hand; it snaps to the front or back when you let go. On a computer it tilts toward your mouse.
- Pressing Play now drops the cartridge into a console that rises from the bottom, then fades to black before the game loads.
- Removed the flip instruction text; the little gold flip symbol is the button now.
- Live site: interest clicks go to Netlify Forms (form "interest"); needs form detection switched on in Netlify. Default order uses games.json "iterations" (falls back to the version number).

## Hub v2.6.1 (2026-12-10)
- Cartridges are solid 3D blocks when they spin and flip: 24px thick, plastic side and top edges with grip ridges show mid-turn, deeper perspective, a slight tilt in the spin, faces darken as they turn away, and the floor shadow narrows edge-on.
- iOS: tapping buttons, the mute/settings icons and cartridges no longer selects or highlights text.
- Safety net: if the shelf fails to draw on some browser, the games show as a plain list of Play buttons instead of vanishing.

## Hub v2.6.0 (2026-12-10)
- Descriptions moved to the back of each cartridge. Flip: hover on a computer, tap the cartridge on a phone, or the Flip button (keyboard too). A gold flip badge and the button text show it can turn. Cartridges spin once when first pulled out (not with reduced motion).
- Optional per-game back.jpg (1000x800) behind the description, with a cream wash for readability; plain cream when missing. Ideas can have one too.
- Drag to rearrange the shelf: mouse drag, or hold 0.35s then drag on touch; gold marker shows where it lands; page scrolls at the edges. Keyboard: Shift+Left/Right. Saved per device; Settings > Reset shelf order.

## Hub v2.5.0 (2026-12-10)
- "Show unreleased games" now shows concept games from public/ideas.json (made by the idea generator thread): own spine, label art, tag and description, stamped IDEA/CONCEPT, see-through shells, "Not built yet". No ideas.json = "No ideas yet". Made-up placeholder names removed. Concepts also show their loop and "How it was made" (seed), and use their own colour when they have no art.
- "Coming soon" cartridges are no longer shown (games.json entries with status "soon" are ignored).

## Hub v2.4.0 (2026-12-10)
- Built for lots of games: each shelf holds as many cartridges as fit the screen width (6 on a phone, up to 15 on a laptop) and new shelves are added below as needed. Tapping a cartridge opens space under its own shelf.
- Settings: "Show unreleased games" tickbox (remembered) fills the shelves to 50 with placeholder cartridges. They are clearly fake: blueprint-grid stickers, see-through shells, a red PROTO stamp, and "Not a real game" instead of Play.

## Hub v2.3.0 (2026-12-10)
- The hub is a game shelf: each game is a cartridge standing on a wooden shelf, spine out. Tapping a spine lifts it and pulls the cartridge out below with its label art, and the description and Play button under it.
- Each spine shows the game's version; the cartridge shows version and "Updated 5m ago / 3h ago / Yesterday / date". NEW tab on games updated in the last 48 hours.
- New games.json fields: version, updated, spine, label (see HUB.md). Templates in games-src/_templates/. Games without art get an automatic spine and label.
- Original synthesised music and sound effects (start after the first tap or key). Mute button top-left, Music and Sound effects toggles in Settings, remembered.
- New cartridge-shaped app icon.
- Keyboard: the shelf is one Tab stop, arrow keys move along it, Tab goes straight to Play, Esc closes.

## Hub v2.2.0 (2026-12-10)
- New "Cartridge shelf" look: every game is a game cartridge with a sticker label, grip ridges and a READY/SOON tab.
- Animated background (slow warm light beams). Cartridges lift on hover and shine their label; on touch they press in and shine when opened.
- Settings now has a "What's new in the hub" changelog. Version shown in the footer and Settings.
- Animations switch off when the device asks for reduced motion.

## Hub v2.1.0 (2026-12-10)
- New Claude Games app icon (claude-games-icon.png 1024px, apple-touch-icon.png 180px, favicon.png).
- Settings button (top-right, clear of the Netlify badge) opens a panel with a Download icon button, plain steps for Add to Home Screen, and the hub version.
- Safari's Add to Home Screen now uses the icon automatically and names it "Claude Games".

## Hub v2.0.0 (2026-12-10)
- Game buttons are now full-width rectangles in a list instead of square icons.
- Tapping a game expands it downward in place to show the banner, description and Play button. Tapping again (or Esc) closes it; only one opens at a time.
- Keyboard: Tab to a game, Enter/Space to open, Tab to Play, Esc to close.
- Laptop/tablet: banner sits beside the description when expanded. Phone: stacked.
- Hub version shown in the footer. Extra space at the bottom keeps the Netlify badge off the list.
- games.json format unchanged; games need no changes.

## Hub v1 
- Original square app-icon grid with pop-out card.
