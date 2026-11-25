#!/bin/sh
# rebuild pipeline/gvhouse/gvhouse.glb: Blender model + baked atlas, WebP atlas re-encoded at quality 72, meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/gvhouse_build}; out="$here/../../../../pipeline/gvhouse"; mkdir -p "$w" "$out"
/opt/homebrew/bin/blender -b --python "$here/build_zvyryno2.py" -- "$w" | grep -E 'gvhouse|Error|error'
python3 "$here/../pastas/webpq.py" "$w/gvhouse_raw.glb" "$w/gvhouse_q.glb" 72
npx -y gltfpack@0.25.0 -i "$w/gvhouse_q.glb" -o "$out/gvhouse.glb" -cc -kn -km -vpf
ls -l "$out/gvhouse.glb"
