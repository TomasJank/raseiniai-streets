"""Swimming and wading instead of drowning, cars that float and sink to the bottom, streams in carved channels.
Splices swim.js before the boot block (it wraps walk, water3Depth, sinkStep, updateTraffic, charTick, camFeel, desiredCam and
others at runtime). Runs after carentry and doors, before fixshader.

usage: add_swim.py page.html   (edits in place)
"""
import json, os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
assert '// ---------- fixshader' not in h, 'swim must run before fixshader'
assert '// ---------- carentry' in h or 'const CE={' in h, 'swim needs carentry'


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


# the cadastre's piped stretches (GKODAS ...op0): no open water there
g = json.load(open(os.path.join(here, 'geo', 'grpk.json'), encoding='utf-8'))
pipes = [[round(v, 1) for q in p for v in q] for s in g['streams'] if str(s.get('GKODAS', '')).endswith('op0') for p in s['paths']
         if any(abs(q[0]) < 2900 and abs(q[1]) < 2900 for q in p)]
js = open(os.path.join(here, 'swim.js'), encoding='utf-8').read().replace('/*SW_PIPE*/[]', json.dumps(pipes, separators=(',', ':')))
rep('// ---------- boot ----------', js + '// ---------- boot ----------')
# streams, ditches and the cadastre's narrower streams become channels (swChanBuild); rivers keep their sheet
rep("const ww={river:12,canal:8,stream:3,ditch:1.6,drain:1.6}[t.waterway];ribbon(GR,pts,ww+3.5,0.024,[.27,.30,.19]);ribbon(WA,pts,ww,0.03,[.09,.16,.17]);mm.waterLines.push({pts,w:ww});",
    "const ww={river:12,canal:8,stream:t.name?2.6:2,ditch:1,drain:1}[t.waterway];if(ww>=8||PHONE){ribbon(GR,pts,ww+3.5,0.024,[.27,.30,.19]);ribbon(WA,pts,ww,0.03,[.09,.16,.17]);}else swChan.push({pts,w:ww,k:t.waterway});mm.waterLines.push({pts,w:ww});")
rep("const flush=()=>{if(run.length>1){ribbon(WA,run,w,.03,W3_COL);mm.waterLines.push({pts:run,w});}run=[];};",
    "const flush=()=>{if(run.length>1){if(w>=8||PHONE)ribbon(WA,run,w,.03,W3_COL);else swChan.push({pts:run,w,k:'grpk'});mm.waterLines.push({pts:run,w});}run=[];};")
open(path, 'w', encoding='utf-8').write(h)
print('swim ok: %d piped stretches' % len(pipes))
