#!/bin/sh
# rebuild pipeline/lmsport/sportas.glb: Blender model + baked atlas, WebP atlas re-encoded at quality 72, meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/sportas_build}; out="$here/../../../../pipeline/lmsport"; mkdir -p "$w" "$out"
/opt/homebrew/bin/blender -b --python "$here/build_sportas.py" -- "$w" | grep -E 'sportas|Error|error'
python3 "$here/webpq.py" "$w/sportas_raw.glb" "$w/sportas_q.glb" 72
npx -y gltfpack@0.25.0 -i "$w/sportas_q.glb" -o "$out/sportas.glb" -cc -kn -km -vpf
ls -l "$out/sportas.glb"
