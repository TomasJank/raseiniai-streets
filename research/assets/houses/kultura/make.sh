#!/bin/sh
# rebuild pipeline/lmcivic/kultura.glb: Blender model + baked atlas, WebP atlas re-encoded at quality 72, meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/kultura_build}; out="$here/../../../../pipeline/lmcivic"; mkdir -p "$w" "$out"
/opt/homebrew/bin/blender -b --python "$here/build_kultura.py" -- "$w" | grep -E 'kultura|Error|error'
python3 "$here/../savivaldybe/webpq.py" "$w/kultura_raw.glb" "$w/kultura_q.glb" 72
npx -y gltfpack@0.25.0 -i "$w/kultura_q.glb" -o "$out/kultura.glb" -cc -kn -km -vpf
ls -l "$out/kultura.glb"
