#!/bin/sh
# Publishes the whole hub (public/) to https://exo-core-tidal.netlify.app
cd "$(dirname "$0")/.."; git add -A && git commit -m "Update games" && git push
