"""Road markings as continuous strips: the per-dash ribbons are replaced by one strip per line (one mesh), dashes box-filtered in the shader.
Splices roadpaint.js, redirects ribbon(MK,...) into it, and replaces the centre-dash loop with a single strip per way. Run after every other step, before fixshader.

usage: add_roadpaint.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()

def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:60])
    h = h.replace(a, b)

rep("MK=arr(),WA=arr()", "MK=Object.assign(arr(),{strips:1}),WA=arr()")
rep("function ribbon(A,pts,w,y,c){\n", "function ribbon(A,pts,w,y,c){\n  if(A.strips)return markStrip(A,pts,w,y,c);\n")
rep("""        let acc=0;
        for(let i=0;i<pts.length-1;i++){const p=pts[i],q=pts[i+1],dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz);if(L<.1)continue;
          const ux=dx/L,uz=dz/L;
          for(let s=(9-acc%9)%9;s<L;s+=9){const e=Math.min(L,s+3);ribbon(MK,[[p[0]+ux*s,p[1]+uz*s],[p[0]+ux*e,p[1]+uz*e]],.16,y+.006,[.92,.92,.88]);}
          acc+=L;}
""", "        markStrip(MK,pts,.16,y+.006,[.92,.92,.88],9,1/3);\n")
rep("  water2Install(WA,mm.water,worldGroup,GY);", "  buildMarks(worldGroup);\n  water2Install(WA,mm.water,worldGroup,GY);")
rep('// ---------- boot ----------', open(os.path.join(here, 'roadpaint.js'), encoding='utf-8').read() + '// ---------- boot ----------')
open(path, 'w', encoding='utf-8').write(h)
print('roadpaint ok')
