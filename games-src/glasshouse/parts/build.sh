#!/bin/sh
# Builds public/games/glasshouse/index.html from these parts. Run from repo root.
cd games-src/glasshouse/parts && cat head3.html world.js draw3.js fog3.js ride3.js extras.js input3.js ui3.js audio3.js loop3.js tail.html > ../../../public/games/glasshouse/index.html
