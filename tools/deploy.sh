#!/bin/sh
# Saves the hub to GitHub, then publishes public/ to https://exo-core-tidal.netlify.app
cd "$(dirname "$0")/.." || exit 1
git add -A && git commit -qm "${1:-Update games}" ; git push -q origin main 2>&1 | tail -2
netlify deploy --prod --dir public --site 7eebf7ea-29e6-44ab-ab96-3e8b0846f24e
