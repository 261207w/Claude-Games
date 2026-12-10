# Private preview (Claude artifact)

A private copy of the hub and every game, built from the newest work on every
branch, so it can be tested on laptop and iPhone without a Netlify publish.

Refresh ("Claude publish"):

    python3 -I tools/preview/build.py

That fetches all branches, builds `../claude-games-preview/` next to the repo,
and prints the file list. Claude then republishes it with the `publish_files`
tool to the same artifact (slug in project memory, mode "replace"), so the link
never changes.

Rules it follows: main is the base; a `hub/*` branch ahead of main supplies the
hub's own files; each `game/<id>` branch ahead of main supplies
`public/games/<id>/` and its games.json entry. Nothing is pushed.
Inside the preview, game links point to `index.html` and every "back to hub"
returns to the preview hub instead of the live site.
