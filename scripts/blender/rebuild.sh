#!/bin/sh
set -eu
file=${1:-/tmp/Cognitive-Core.blend}
blender -b -t 2 --python-exit-code 1 -P scripts/blender/choreography.py -- "$file"
blender -b "$file" -t 2 --python-exit-code 1 -P scripts/blender/bake.py -- src/core/tracks.ts
