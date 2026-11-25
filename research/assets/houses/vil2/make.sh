#!/bin/sh
# rebuild pipeline/lmvil2/{c2909,c2904}.glb: Blender models + baked atlases, then meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/lmvil2_build}; mkdir -p "$w" "$here/../../../../pipeline/lmvil2"
for id in c2909 c2904; do
  /opt/homebrew/bin/blender -b --python "$here/build_vil2.py" -- "$w" $id | grep "$id"
  npx -y gltfpack@0.25.0 -i "$w/${id}_raw.glb" -o "$here/../../../../pipeline/lmvil2/$id.glb" -cc -kn -km -vpf
done
ls -l "$here/../../../../pipeline/lmvil2/"
