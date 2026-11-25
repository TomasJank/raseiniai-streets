#!/bin/sh
# rebuild pipeline/lmvil3/vil3{a,b}.glb: Blender model + baked atlas, then meshopt compression
# usage: sh make.sh [work_dir] [a|b]
set -e; here=$(cd "$(dirname "$0")" && pwd); mkdir -p "$here/../../../../pipeline/lmvil3"
w=${1:-/tmp/vil3_build}; [ $# -gt 0 ] && shift; for k in ${*:-a b}; do
  /opt/homebrew/bin/blender -b --python "$here/build_vil3.py" -- "$w/$k" $k | grep 'vil3'
  npx -y gltfpack@0.25.0 -i "$w/$k/vil3${k}_raw.glb" -o "$here/../../../../pipeline/lmvil3/vil3$k.glb" -cc -kn -km -vpf
  ls -l "$here/../../../../pipeline/lmvil3/vil3$k.glb"
done
