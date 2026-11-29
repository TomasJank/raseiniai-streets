"""Court basketball hoops from the objects step's hoop2 model (hoops.js): the base's box hoops are taken out of buildStadium.
usage: add_hoops.py page.html   (edits in place; after objects)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


assert 'function objPlace(' in h, 'hoops needs objects'
assert 'objPlace=function(){op();const r=(OBJ.kinds.hoop' not in h, 'hoops already added'
rep("""      if(sp==='basketball'||sp==='multi'){const per=hoops>=4?2:1;
        for(const e of[-1,1])for(let k=0;k<per;k++){const t=per===1?0:(k?.25:-.25)*R.W,b=R.L/2-.3,[px,pz]=R.at(e*b,t),[ax,az]=R.at(e*(b-.55),t),[qx,qz]=R.at(e*(b-1.1),t),[rx,rz]=R.at(e*(b-1.5),t);
          put('steel',px,pz,1.9,hd,.13,3.8,.13);put('steel',ax,az,3.5,hd,.08,.08,1.1);put('board',qx,qz,3.45,hd,1.8,1.05,.05);put('rim',rx,rz,3.05,hd,.45,.03,.45);addWall(px-.1,pz,px+.1,pz);}}
      else if(""", """      if(sp==='basketball'||sp==='multi'){}
      else if(""")
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hoops.js'), encoding='utf-8').read()
rep('// ---------- boot ----------', js + '// ---------- boot ----------')
open(path, 'w', encoding='utf-8').write(h)
print('hoops ok: %d B js' % len(js))
