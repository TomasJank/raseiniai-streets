#!/bin/sh
# rebuild pipeline/lmshops/iki.glb: Blender model + baked atlas, then meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/iki_build}; mkdir -p "$w" "$here/../../../../pipeline/lmshops"
/opt/homebrew/bin/blender -b --python "$here/build_iki.py" -- "$w" | grep 'iki\|Error\|rror'
npx -y gltfpack@0.25.0 -i "$w/iki_raw.glb" -o "$here/../../../../pipeline/lmshops/iki.glb" -cc -kn -km -vpf
ls -l "$here/../../../../pipeline/lmshops/iki.glb"
