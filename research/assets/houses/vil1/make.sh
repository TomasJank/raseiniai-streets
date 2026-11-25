#!/bin/sh
# rebuild pipeline/lmvil1/{c2910,c2911}.glb: Blender models + baked atlases, then meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/vil1_build}; o="$here/../../../../pipeline/lmvil1"; mkdir -p "$w/c2910" "$w/c2911" "$o"
for id in c2910 c2911; do
  /opt/homebrew/bin/blender -b --python "$here/build_vil1.py" -- $id "$w/$id" | grep -E "$id|Error|Traceback" || true
  npx -y gltfpack@0.25.0 -i "$w/$id/${id}_raw.glb" -o "$o/$id.glb" -cc -kn -km -vpf
done
ls -l "$o"
