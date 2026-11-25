#!/bin/sh
# rebuild pipeline/aivhouse/aivhouse.glb: Blender model + baked atlas, WebP atlas re-encoded at quality 72, meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/aivhouse_build}; out="$here/../../../../pipeline/aivhouse"; mkdir -p "$w" "$out"
/opt/homebrew/bin/blender -b --python "$here/build_aivaras.py" -- "$w" | grep -E 'aivhouse|Error|error'
python3 "$here/../pastas/webpq.py" "$w/aivhouse_raw.glb" "$w/aivhouse_q.glb" 72
npx -y gltfpack@0.25.0 -i "$w/aivhouse_q.glb" -o "$out/aivhouse.glb" -cc -kn -km -vpf
ls -l "$out/aivhouse.glb"
