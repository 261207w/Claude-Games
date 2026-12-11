## v0.1.0 (2026-12-11) First cartridge
- Paint on the top panel (time runs left to right, pitch goes up). Press Play and you hear your picture: every painted row is a pure note, loud where the paint is bright.
- The bottom panel is a real spectrum analyser listening to that sound. It draws only what it hears, so your picture comes back out of the audio, live, with a Clarity score.
- Stamps: type a message (up to 12 letters) or drop a heart, star, smile, waves, rings or stairs.
- Share: a secret link hides your picture until your friend presses Play; save the sound as a .wav (it works in any spectrogram app, the same trick musicians use to hide pictures in songs); save a picture of both panels.
- Brush sizes, eraser, undo, clear, loop playback, and a note that follows your finger while you paint (can be turned off in Settings).
- Touch, mouse, or keyboard only: arrows move a cursor, hold Space to paint, X to erase, Enter plays, Z undoes, T opens stamps.

## v0.0.0 (2026-12-11) Pipeline step 4: the final pick
- Prototype A (paint a sound) won. Bot test: text played through it came back out of the analyser with an 82-84% match. It's a toy with no fail state, it's built on real physics, and the reveal is a "film it and send it" moment, all things Wes's own favourite games share.
- Lessons carried into the cartridge: a secret link turns the toy into a message (approach 2 folded in); the analyser view must be a real-looking spectrogram, not blocks; synthesis has to be fast on phones (phasor maths, 24 kHz).
- Not built this time: the static decoder puzzles (approach 7). Jelly Carry and Hot Air stay as prototypes for later.

## v-0.1 (2026-12-11) Pipeline step 3: three tiny demos
- A, Spectrogram "paint and play": works first time. Text in, the same text out of a real FFT. Strongest wow per line of code.
- B, Hot Air "one-button flight": the slow burner overshoots by about 70 m either way, and a sinking balloon drifts about 300 m before it lands. A scripted pilot failed most landings. Feels laggy without a predicted-path aid. Needs design work before it's fun.
- C, Jelly "carry": the first version fell apart standing still. Jelly rings slid off each other until contact friction was made sticky. After the fix, carrying the stack across a laptop screen in about a second spills it and two seconds is safe: a real skill window, but on a phone in portrait the table is too close to matter.

## v-0.2 (2026-12-11) Pipeline step 2: 10 approaches each, best 3 kept
- Spectrogram: kept paint-and-play, secret message, static decoder (from 10 including a whistle painter, photo to sound and a spectral duel).
- Hot Air: kept one-button flight, a wind-layer puzzle and a no-fail drift tour (from 10 including real-weather winds and parcel drops).
- Jelly: kept carry, stack and a poke toy (from 10 including moulds, bowling and tilt-to-balance).
- Picked one per idea to prototype, each the riskiest "is this fun?" question.

## v-0.3 (2026-12-11) Pipeline step 1: three ideas from player ratings
- Pulled every idea rating from the backend. Ten ideas had the top rating (double thumbs up).
- Picked Spectrogram (top score, 27/30), Hot Air (phone and PC, one button) and Jelly (phone-first physics), three different kinds of play. Topple Town, ASCII Cam and Paper Planes were left out for clashes, camera limits or heavy interface. Full reasoning is in PROCESS.md.
