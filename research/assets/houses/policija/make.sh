#!/bin/sh
# rebuild pipeline/lmpublic/policija.glb: Blender model + baked atlas, WebP atlas re-encoded at quality 72, meshopt compression
# usage: sh make.sh [work_dir]
set -e; here=$(cd "$(dirname "$0")" && pwd); w=${1:-/tmp/policija_build}; out="$here/../../../../pipeline/lmpublic"; mkdir -p "$w" "$out"
/opt/homebrew/bin/blender -b --python "$here/build_policija.py" -- "$w" | grep -E 'policija|Error|Traceback' || true
python3 "$here/../savivaldybe/webpq.py" "$w/policija_raw.glb" "$w/policija_q.glb" 72
npx -y gltfpack@0.25.0 -i "$w/policija_q.glb" -o "$out/policija.glb" -cc -kn -km -vpf
ls -l "$out/policija.glb"
