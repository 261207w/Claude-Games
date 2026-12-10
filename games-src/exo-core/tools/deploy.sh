#!/bin/sh
# Rebuilds Exo Core, puts it in the hub at games/exo-core/, and redeploys the hub (https://exo-core-tidal.netlify.app/games/exo-core/).
cd "$(dirname "$0")/.." && python3 tools/mkartifact.py r6 && HUB=/home/claude/hub && mkdir -p $HUB/public/games/exo-core && cp final/gyre-artifact.html $HUB/public/games/exo-core/index.html && sh $HUB/tools/deploy.sh
