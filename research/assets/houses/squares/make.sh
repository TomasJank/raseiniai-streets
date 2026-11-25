#!/bin/sh
# rebuild pipeline/lmsquare/zemaitis.glb: Blender model + baked atlas, then meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/zemaitis_build}; out="$here/../../../../pipeline/lmsquare"; mkdir -p "$w" "$out"
/opt/homebrew/bin/blender -b --python "$here/build_zemaitis.py" -- "$w" | grep 'zemaitis'
npx -y gltfpack@0.25.0 -i "$w/zemaitis_raw.glb" -o "$out/zemaitis.glb" -cc -kn -km -vpf
ls -l "$out/zemaitis.glb"
