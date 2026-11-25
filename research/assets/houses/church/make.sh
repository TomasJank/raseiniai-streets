#!/bin/sh
# rebuild pipeline/lmchurch/{church,cerkve}.glb: Blender model + baked atlas, then meshopt compression
# usage: sh make.sh [church|cerkve ...]   [work_dir=...] (work files default to /tmp/lmchurch_build)
set -e; here=$(cd "$(dirname "$0")" && pwd); out="$here/../../../../pipeline/lmchurch"; mkdir -p "$out"
for m in ${@:-church cerkve}; do w=${work_dir:-/tmp/lmchurch_build}/$m; mkdir -p "$w"
  /opt/homebrew/bin/blender -b --python "$here/build_churches.py" -- $m "$w" | grep -E "^($m|Error|Traceback)|Error" || true
  npx -y gltfpack@0.25.0 -i "$w/${m}_raw.glb" -o "$out/$m.glb" -cc -kn -km -vpf
  ls -l "$out/$m.glb"; done
