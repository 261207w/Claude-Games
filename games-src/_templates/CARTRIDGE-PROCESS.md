# How a new cartridge is made (standard since 2026-12-11)

First run: Spectrogram (`games-src/spectrogram/PROCESS.md`). Copy its shape for every new game.

1. **Pick 3 ideas from player ratings.** Pull ratings from the backend (`tools/backend/pull.py`; hub ratings may still be feedback rows `[rating] idea <id> <score>`). Take the top band, break ties by idea score, phone + PC, no clash with existing games, three different kinds of play, buildable with no servers. Write down why each runner-up was left out.
2. **10 approaches per idea.** Each one a different answer to "what is the player actually doing?". Score each 1-5 on Fun in 5 seconds / Depth / Buildable. Keep the best 3 per idea with a line on why.
3. **Choose 3 approaches to prototype** (usually one per idea), each the riskiest "is this fun?" question.
4. **Tiny demos.** One file, tabs per demo, one screen, no menus, about 100 lines each. Measure each with a scripted bot in headless Chrome as well as by eye; write down numbers, not impressions.
5. **Build the final cartridge** from the winner, folding in the best kept approaches. Use the demo shell (`games-src/_demo-shell/`), kit 1.0.1, `demo: true`, polished non-gameplay visuals, no overlapping UI.
6. **Changelog tells the story.** The pipeline goes in CHANGELOG.md as entries *before* 0.0.0 (v-0.3 ideas, v-0.2 approaches, v-0.1 demos, v0.0.0 final pick), then v0.1.0 is the first playable cartridge.
7. **Ship it like any game.** Art via `make_art.py`, games.json entry, remove the idea from ideas.json (and mark it built in its pool file), private test artifact, hand the branch to the hub thread to publish.

Keep the losing prototypes in the game's `prototypes/` folder with their findings: they're the starting point when those ideas come back.
