#!/bin/sh
# rebuild pipeline/maxima/maxima.glb: Blender model + baked atlas, then meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/maxima_build}; mkdir -p "$w" "$here/../../../../pipeline/maxima"
/opt/homebrew/bin/blender -b --python "$here/build_maxima.py" -- "$w" | grep 'maxima'
npx -y gltfpack@0.25.0 -i "$w/maxima_raw.glb" -o "$here/../../../../pipeline/maxima/maxima.glb" -cc -kn -km -vpf
ls -l "$here/../../../../pipeline/maxima/maxima.glb"
