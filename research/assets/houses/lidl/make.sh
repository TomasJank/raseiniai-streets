#!/bin/sh
# rebuild pipeline/lmshops/lidl.glb: Blender model + baked atlas, then meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/lidl_build}; mkdir -p "$w" "$here/../../../../pipeline/lmshops"
/opt/homebrew/bin/blender -b --python "$here/build_lidl.py" -- "$w" | grep 'lidl\|Error\|rror'
npx -y gltfpack@0.25.0 -i "$w/lidl_raw.glb" -o "$here/../../../../pipeline/lmshops/lidl.glb" -cc -kn -km -vpf
ls -l "$here/../../../../pipeline/lmshops/lidl.glb"
