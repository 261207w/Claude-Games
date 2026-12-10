# How Claude picks what to work on (foundation, not running yet)

Goal: one day Claude acts as the site's backend developer, choosing which suggested game to build next and which existing game to improve, using what players actually do and say. **This is not switched on.** Today Wes decides, and this file plus the tools are the groundwork. Nothing here is needed for the site to keep working: the site is static files plus a free Apps Script, and runs forever with zero Claude tokens.

## Inputs
| Signal | Where it comes from | Stored in |
|---|---|---|
| Claude's ideas | idea generator thread | `public/ideas.json` (`score` = generator's own rating) |
| Human suggestions | hub "+ Suggest a game" | backend `suggestions` tab (`source: human`) |
| Vouches, "I'm interested" | hub idea cartridges | backend `votes` tab |
| Play data (opt-in) | every game | backend `usage` tab |
| Feedback text | every game's menu | backend `feedback` tab |
| Shared captures | every game (opt-in) | backend `captures` tab + Drive folders |

## The weights (`tools/decisions/weights.json`, Wes can edit any number)
**New game score** = source weight (**human 3.0**, Claude 1.0) + 1.0 per unique vouch + 0.4 per unique "interested" + 0.04 × generator score + up to 1.0 for waiting a while (0.1/week) + platform bonus (works on both 0.3). Votes are de-duplicated per browser session and capped at 50 so one keen person can't swamp it.

**Improve-game score** = 0.05 per play session in the last 7 days + 0.6 per feedback message in the last 30 days + 0.1 per shared capture + 1.5 if the game has had fewer than 5 versions, + 0.5 base. Back-burner games (Glimmerkin, by Wes's choice) are multiplied by 0.1.

**Picking:** the top 10 of each list get a chance proportional to e^(score), and one is drawn at random (seeded by the date so the same day gives the same answer). Higher score = more likely, not guaranteed, so newer or quieter ideas still get a turn. Set `pick.mode` to `"top"` to always take the highest.

## How Claude runs a cycle (when Wes turns it on)
1. `python3 -I tools/backend/pull.py` (URL + read key from project memory) to fetch fresh data.
2. `python3 -I tools/decisions/rank.py` to get both lists and today's picks.
3. Read the picked game's feedback rows and play data (`data-pull/games/<id>/`), and the picked idea's text.
4. Decide: build the picked new game, or improve the picked existing one. Write a short plan with the reasons (scores, the feedback that drove it).
5. Do the work on its own branch following HUB.md, GAMES_GUIDE.md and BACKEND.md, refresh the private preview ("soft publish").
6. **Going live stays Wes's call** until he explicitly says otherwise. Hosting on GitHub Pages makes a live push free, so the remaining limit is Claude's usage, not the host.
7. Mark the suggestion `built` (or `rejected` with a reason) in the backend `suggestions` tab's `status` column, so it leaves the list.

## Rules that never change
- Human-written suggestions outrank Claude's own at equal support.
- Nothing personal is collected; play data is opt-in, feedback is typed by choice.
- If the backend is down, games and the hub still work; only captures, votes and feedback pause.
