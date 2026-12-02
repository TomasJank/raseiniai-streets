"""Police that need to see you (sight, delayed witness reports, per-star decay while unseen, search along the last
heading, dispatch out of sight, last-seen circle on the minimap) and IDM traffic following. Splices police2.js, which
wraps addHeat, showWanted, spawnCop0, driveCop, d3Cop, updateSignals, updatePolice, drawMini, d3AI and updateBus at
runtime and replaces blockedAhead and busBlocked.

usage: add_police2.py page.html   (edits in place)
"""
import os, sys

path = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
h = open(path, encoding='utf-8').read()
a = '// ---------- boot ----------'
assert h.count(a) == 1, h.count(a)
h = h.replace(a, open(os.path.join(here, 'police2.js'), encoding='utf-8').read() + a)
# driveCop's route lookahead: a point 16 m along the route from where the car is, not the first node 16 m on from the nearest node
# (that aimed past the next bend from up to half a segment before it and cut it by 3-4 m: off Prabaudos g. onto its pond bank,
# then into the pond's edge, where swim's water rule stopped the patrol dead, again and again)
o = """    let k=c.nk,run=0,a=G.get(k);
    for(let i=0;i<8&&run<16&&field.next.has(k);i++){const nk=field.next.get(k),b=G.get(nk);run+=Math.hypot(b.x-a.x,b.z-a.z);k=nk;a=b;}
    if(a){tx=a.x;tz=a.z;}"""
assert h.count(o) == 1, h.count(o)
h = h.replace(o, """    let k=c.nk,a=G.get(k),p=a,n=G.get(field.next.get(k)),run=n?((a.x-c.x)*(n.x-a.x)+(a.z-c.z)*(n.z-a.z))/Math.hypot(n.x-a.x,n.z-a.z):0;
    for(let i=0;i<8&&run<16&&field.next.has(k);i++){const nk=field.next.get(k),b=G.get(nk);run+=Math.hypot(b.x-a.x,b.z-a.z);k=nk;p=a;a=b;}
    if(a){const l=Math.hypot(a.x-p.x,a.z-p.z),u=l?Math.min(1,Math.max(0,run-16)/l):0;tx=a.x+(p.x-a.x)*u;tz=a.z+(p.z-a.z)*u;}""")
open(path, 'w', encoding='utf-8').write(h)
print('police2 ok')
