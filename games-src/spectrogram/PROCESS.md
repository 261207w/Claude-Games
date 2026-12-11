# Cartridge pipeline, run 1 (2026-12-11)

The standard way to turn rated ideas into a cartridge. Stages, with what each one produced this time.

## Stage 1: Pick 3 ideas from player ratings
Source: hub idea ratings pulled from the backend (`tools/backend/pull.py`). Hub 3.4 ratings are still stored as feedback notes (`[rating] idea <id> <score>`, scale -1 to 2) until Code.gs is redeployed. 26 ideas rated, all by Wes so far, plus 11 older "vouch" votes.

Top band (rated 2): spectrogram, topple-town, ascii-cam, hot-air, paper-planes, shepherds-whistle, rake, jelly, sundial, wind-up.

Tie-break inside the top band, in order: (1) idea score out of 30 from the Round 2 method, (2) works on both phone and PC, (3) no clash with existing games, (4) three different kinds of play so prototypes teach different things, (5) can be built in a browser without servers or paid data.

| Idea | Score | Why in / out |
|---|---|---|
| **Spectrogram** (draw a sound) | 27 | IN. Highest score, built on real physics, phone + PC, a "show a friend" reveal. |
| Topple Town | 26 | Out for now: needs the real-map pipeline and is a close cousin of Flood Your Town. Good follow-up once Flood's map code settles. |
| ASCII Cam | 25 | Out: PC only, camera is blocked inside Claude test artifacts so Wes can't test it there, and it's close to Spy Text. |
| **Hot Air** (up and down only) | 24 | IN. Phone + PC, one-button control, a real idea (winds change with height). |
| Paper Planes | 24 | Out: the folding UI is a lot of interface before any fun; PC-first. |
| **Jelly** (wobbly stack) | 22 | IN. Phone-first physics toy with a built-in "film it" moment (the wobble and the collapse). |
| Shepherd's Whistle, Rake, Sundial, Wind-up | 21-22 | Kept on the shelf. |

## Stage 2: 10 approaches per idea, best 3 developed
Each approach is a different answer to "what is the player actually doing?". Scored quickly on Fun-in-5-seconds / Depth / Buildable (1-5 each).

### Spectrogram
1. **Paint and play**: paint on a time x pitch canvas, press play, hear it, and watch a real spectrum analyser draw your picture back. (5/3/5)
2. **Secret message**: type text, it becomes sound; send it, the friend "sees" the message only through the analyser. (4/2/5)
3. Whistle painter: draw with your voice through the mic, pitch = height. (5/2/3; mic blocked in artifacts)
4. Match-the-picture puzzles: recreate a target image using sound strokes. (3/4/4)
5. Ear-to-eye quiz: hear a sound, draw what you think its spectrogram looks like. (2/3/4)
6. Spectral step-sequencer: shapes loop as music. (3/4/4)
7. Static decoder: tune filters to dig a hidden picture out of radio noise. (4/3/4)
8. Photo to sound: a photo becomes a sound. (4/1/4; camera issues)
9. Spectral duel: two players paint sounds to cancel each other. (2/3/2)
10. Bird song tracer: trace real bird calls to "sing" them. (3/3/3)

Developed: **1 Paint and play** (the core loop: paint, hear, see it come back; the hook is that the picture really is in the sound); **2 Secret message** (folds into 1 as a "type text" brush and a shareable link); **7 Static decoder** (a goal-driven mode: puzzles where the picture is hidden in noise and you tune a filter band to reveal it).

### Hot Air
1. **One-button flight**: hold to burn, let go to sink. Winds at each height are drawn as moving ribbons; ride them to a landing spot. (5/4/5)
2. Real winds: today's real wind at each height over your town. (4/3/2; needs a weather API)
3. Parcel drops onto rooftops. (3/3/4)
4. Fuel-limited hops between festivals. (3/4/4)
5. Ghost-balloon race. (3/3/3)
6. **Drift tour**: no fail, a calm endless valley, photograph landmarks as you pass. (4/2/5)
7. Tilt the phone to burn. (3/2/3)
8. Flock of balloons, one control. (3/3/3)
9. **Wind-layer puzzle**: hand-made stages where reading the layers is the whole puzzle, like a lock. (3/5/4)
10. Night glow: tethered balloon show, time burns to music. (3/2/4)

Developed: **1 One-button flight** (feel lives in the burner's delay: heat builds and fades slowly, so you plan ahead); **9 Wind-layer puzzle** (stages built from 1's physics); **6 Drift tour** (a toy mode with no fail state).

### Jelly
1. **Stack**: drop jellies onto a plate and build the tallest tower. (4/3/4)
2. **Carry**: a finished tower on a plate; drag the plate to the party table without spilling. (5/4/4)
3. **Poke toy**: one giant jelly to poke, squash and flick, with squelchy sounds. (5/1/5)
4. Mould maker: pour, set, turn out. (3/2/3)
5. Stack then carry, as two halves of one level. (4/4/3)
6. Rhythm steady: tap in time to calm the wobble. (2/3/4)
7. Jelly bowling. (3/2/4)
8. Pass-the-plate party. (2/2/3)
9. Tilt the phone to balance. (4/3/3; motion blocked in artifacts)
10. Jelly slingshot. (3/2/4)

Developed: **2 Carry** (waiter feel: the jellies lag behind the plate, so smooth hands win); **1 Stack** (the build half, risk vs height); **3 Poke** (pure toy, the squish).

## Stage 3: Choose 3 approaches to prototype
One per idea, each the riskiest "is this actually fun?" question, so the tiny demos answer different things:
- **A. Spectrogram: Paint and play** (does the reveal land? is painting sound fun beyond 30 s?)
- **B. Hot Air: One-button flight** (does the burner delay feel good or laggy?)
- **C. Jelly: Carry** (is soft-body wobble readable and fair on a phone?)

Rules for tiny demos: one screen, no menus, under ~120 lines each, one question each, measured with a scripted bot in headless Chrome as well as by eye.

## Stage 4: Tiny demos, measured
All three live in `prototypes/lab.html` (one file, tabs A/B/C); `prototypes/lab-test.js` is the bot that measured them.

| Demo | Question | What the bot found | Verdict |
|---|---|---|---|
| A Paint a sound | Does the reveal land? | Text in, same text out of a real FFT analyser: 82-84% match on the first try. | **Fun now.** Strongest wow per line of code. |
| B Hot air | Does the slow burner feel good? | A scripted pilot overshot its target height by about 70 m each way and drifted about 300 m while sinking; it failed most landings. | Laggy without a predicted-path aid. Needs design work. |
| C Jelly carry | Is the wobble readable and fair? | First build fell apart standing still (jelly slid off jelly). After making contact friction sticky: a 1 s carry across a laptop screen spills, 2 s is safe. | Real skill window, but too short a trip on a phone in portrait. Promising, needs a longer course. |

## Stage 5: Final cartridge
Picked A. Folded in approach 2 (secret message) as stamps + a secret link + a .wav download. Left approach 7 (static decoder puzzles) as the obvious next step. First cartridge = v0.1.0; the pipeline itself is logged in the changelog as v-0.3 to v0.0.0, so the in-game changelog tells the whole story.

Checks done on v0.1.0 (`tools/test.js`, headless Chrome at 390x844, 844x390, 768x1024, 1280x720): no errors, sound builds in about 55 ms, Clarity 93-96% for the starting "hello", nothing overlaps (toolbar, panels, corner buttons), every tool button at least 46 px, secret link round-trips exactly (524 characters for "hello").
Fixed along the way: a faint lower "ghost copy" in the analyser view (about 38 dB down) hidden by narrowing the analyser's decibel range; toolbar overlapping the panels in landscape.

## Ideas left on the bench from this run
- Spectrogram next: static decoder puzzles (approach 7), mic input on the real site (whistle painter), gallery of shared secrets.
- Hot Air: add a dotted "where you'll be in 5 s" path, sharper wind layers, then build the wind-layer puzzle.
- Jelly Carry: a scrolling corridor with bumps and doors so the trip is long enough on phones.
