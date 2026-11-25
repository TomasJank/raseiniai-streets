#!/bin/sh
# rebuild pipeline/lmpost/pastas.glb: Blender model + baked atlas, WebP atlas re-encoded at quality 72, meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/pastas_build}; out="$here/../../../../pipeline/lmpost"; mkdir -p "$w" "$out"
/opt/homebrew/bin/blender -b --python "$here/build_pastas.py" -- "$w" | grep -E 'pastas|Error|error'
python3 "$here/webpq.py" "$w/pastas_raw.glb" "$w/pastas_q.glb" 72
npx -y gltfpack@0.25.0 -i "$w/pastas_q.glb" -o "$out/pastas.glb" -cc -kn -km -vpf
ls -l "$out/pastas.glb"
