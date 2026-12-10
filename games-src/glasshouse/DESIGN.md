# Glasshouse design notes

The game is one file: public/games/glasshouse/index.html (no build step). This folder holds notes, art script and changelog.

## Pitch
Top deck of a night bus, fogged window. Wipe the glass to spot the things on your ticket in the street below before the fog returns and the bus moves on.

## Plan (coordinator-directed, Wes looks at v0.3)
- v0.1: wiping feels wonderful (fog grid, finger trails, refog from edges, breath puffs, rim water -> drips, rain lenses) + one spotting round.
- v0.2: the loop: a route of stops, varied streets and weather, more things to spot, sketchbook collection, reason to come back. Anonymous play data (artifact db).
- v0.3: polish, sound, art, iPhone feel, self-review.

## How it works
- Fog: density grid (cell ~R/3.3 px). Wipe stamps reduce density with soft falloff; removed water is deposited on a rim (more below) so drips form at wipe edges. Regrowth is faster near window edges (edgeK). Breath = gaussian puffs near the bottom middle.
- Render: scene canvas (static street bg + dynamic people/rain) -> fog layer = blurred scene (two downscales) + tint + speckle pattern, masked by the density grid (destination-in) -> drips (lens = flipped sample of the scene) -> rings -> window frame overlay.
- Spotting: quick tap (<14px, <380ms) = spot attempt. Needs target box at least 50% clear. Decoys give a reason ("That umbrella is blue.").
- Keyboard: arrows/WASD move a finger ring, hold Space to wipe, Enter to tap, Esc menu.
- Art: python3 -I games-src/glasshouse/make_art.py renders spine/label/back/cover/banner from the real game.

## v0.2 additions
- Routes (ROUTES) are lists of [theme, weather]. Themes in THEMES (high, market, theatre, seafront). Targets in TARGETS with where (pave/window/sign/road/rail), ok(theme,wx), move speed, decoys. RARES are never on the ticket.
- Flow: title -> startRoute -> beginStop (mode 'arriving', street slides in) -> 'play' -> leave() ('leaving') -> stopDone -> next stop or routeEnd.
- Save (localStorage glasshouse.save): seen counts, rare counts, best per route, unlocked routes.
- Play data: claude.use('db') collection 'runs', one doc per ride (id random). Only works in the Claude artifact (db capability declared there). Read it with the db_list tool on the test artifact slug for reviews.
