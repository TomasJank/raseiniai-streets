#!/bin/sh
# rebuild pipeline/lmmaxx/lmmaxx.glb: Blender model + baked atlas, then meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/maximax_build}; o="$here/../../../../pipeline/lmmaxx"; mkdir -p "$w" "$o"
/opt/homebrew/bin/blender -b --python "$here/build_maximax.py" -- "$w" | grep -E 'maximax|Error|Traceback' || true
npx -y gltfpack@0.25.0 -i "$w/maximax_raw.glb" -o "$o/lmmaxx.glb" -cc -kn -km -vpf
ls -l "$o/lmmaxx.glb"
