#!/bin/sh
# rebuild pipeline/lmcivic/savivaldybe.glb: Blender model + baked atlas, WebP atlas re-encoded at quality 72, meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/savivaldybe_build}; out="$here/../../../../pipeline/lmcivic"; mkdir -p "$w" "$out"
/opt/homebrew/bin/blender -b --python "$here/build_savivaldybe.py" -- "$w" | grep -E 'savivaldybe|Error|error'
python3 "$here/webpq.py" "$w/savivaldybe_raw.glb" "$w/savivaldybe_q.glb" 72
npx -y gltfpack@0.25.0 -i "$w/savivaldybe_q.glb" -o "$out/savivaldybe.glb" -cc -kn -km -vpf
ls -l "$out/savivaldybe.glb"
