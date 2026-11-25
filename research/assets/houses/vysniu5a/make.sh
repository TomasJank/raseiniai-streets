#!/bin/sh
# rebuild pipeline/house5a/house5a.glb: Blender model + baked atlas, then meshopt compression and a WebP atlas
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/house5a_build}; mkdir -p "$w"
/opt/homebrew/bin/blender -b --python "$here/build_house.py" -- "$w" | grep 'house5a'
npx -y gltfpack@0.25.0 -i "$w/house5a_raw.glb" -o "$here/../../../../pipeline/house5a/house5a.glb" -cc -kn -km -vpf
ls -l "$here/../../../../pipeline/house5a/house5a.glb"
