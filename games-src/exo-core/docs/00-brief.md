# Brief

**Request:** automate the whole game-making process. Only fixed design constraint from the user:
the game must play the same on a phone as on a laptop with no mouse.

**Process requested:**
1. 15 ideas
2. pick the most fun few, build a lightweight version of each ("both")
3. test, learn, then combine or improve
4. repeat: mock up, test, a few cycles
5. penultimate revision = the big push; final revision = final improvements only
6. document it

## Interpreting the one constraint

"Plays the same on phone and laptop with no mouse" gives three hard rules:

| Rule | Meaning |
|---|---|
| R1. One input signal | The simulation only ever sees `held: boolean` per tick. Touch anywhere, any key, or a mouse button all collapse to that one signal. No pointer position, no hover, no second button. |
| R2. Same rules at any screen size | Fixed logical playfield, scaled to fit. Aspect ratio never changes what is on screen that matters to play. |
| R3. Deterministic sim | Fixed 60 Hz timestep, seeded RNG. A given input sequence gives an identical game on any device. This is also what makes bot testing meaningful. |

## What "testing" means here (honest limits)

I can't playtest feel. What I can do, cheaply and repeatably:
- run thousands of seeded games with **bots of different skill and reaction time**
- measure properties that correlate with a game being good or bad:
  skill gap, learnability, dominant-strategy exploits, pacing, input density, death variety
- verify **input parity** (keyboard vs touch vs mouse produce the same held signal) in a real headless browser
- screenshot at phone and laptop sizes

Bots find broken and degenerate games well. They can't tell you whether it's *fun*. That last call is yours.
