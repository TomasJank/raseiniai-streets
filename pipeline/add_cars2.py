"""Low-poly GLB fleet behind the car seam (cars2.js). The GLBs are embedded by add_assets.py (manifest entries car2_*),
so this step must run after `assets`; it wraps makeCarMesh, addParkedCars, spawnCop and makeCop by rename.

usage: add_cars2.py page.html   (edits in place; appended after fight2 in build.sh)
"""
import os, sys

path = sys.argv[1]
h = open(path, encoding='utf-8').read()
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cars2.js'), encoding='utf-8').read()


def rep(old, new):
    global h
    assert h.count(old) == 1, (h.count(old), old[:80])
    h = h.replace(old, new)


assert 'id="asset_car2_sedan"' in h, 'run add_assets.py first (manifest car2_* entries)'
rep("function makeCarMesh(color,G=carGeo){", "function makeCarMesh0(color,G=carGeo){")
rep("function addParkedCars(list){", "function addParkedCars0(list){")
rep("function spawnCop(){", "function spawnCop0(){")
rep("function makeCop(x,z,h){", "function makeCop0(x,z,h){")
# flat areas into W.surf (flatAdd, flatAt in cars2.js): inside one its drawn height, or a road ribbon over it; not the pavement band
rep(";let y=0;if(l)for(const s of l){const dx=s[2]-s[0]", ";let y=0,pv=0;if(l)for(const s of l){const dx=s[2]-s[0]")
rep("else if(s[4].pave&&dd<hw+2.2)y=Math.max(y,.14);}return y;};", "else if(s[4].pave&&dd<hw+2.2)pv=.14;}const f=flatAt(W,x,z);return f===null?Math.max(y,pv):y?Math.max(y,f):f;};")
rep("for(const g of FAC.aprons){const p=g.map(q=>P(q));flatPoly(RD,p,.044,ROADCOL[1]);}", "for(const g of FAC.aprons){const p=g.map(q=>P(q)),n0=RD.pos.length;flatPoly(RD,p,.044,ROADCOL[1]);flatAdd(W,RD,n0);}")
rep("flatPoly(RD,p,.045,ROADCOL[1]);\n      const R=facRect(p);", "const n0=RD.pos.length;flatPoly(RD,p,.045,ROADCOL[1]);flatAdd(W,RD,n0);\n      const R=facRect(p);")
rep("if(col)flatPoly(RD,p,.05,col);", "if(col){const n0=RD.pos.length;flatPoly(RD,p,.05,col);flatAdd(W,RD,n0);}")
rep("flatPoly(LOT,(W.lotPoly=", "const n0=LOT.pos.length;flatPoly(LOT,(W.lotPoly=")
rep(",.085,ROADCOL[2]);", ",.085,ROADCOL[2]);flatAdd(W,LOT,n0);")
rep("quad(start,end,path?1.3:2.8,.03,", "const n0=YD.pos.length;quad(start,end,path?1.3:2.8,.03,")
rep(":hs<.8?[.55,.53,.5]:[.42,.42,.41]);", ":hs<.8?[.55,.53,.5]:[.42,.42,.41]);flatAdd(W,YD,n0);")
# parked cars stand as syncCar puts a car (a car taken from the spot starts there), not at the centre GY their callers pass;
# every call, so a flat area drawn after a car was listed still counts
rep("for(const c of list)PARKED.cars.push({x:c[0],y:c[1],z:c[2],h:c[3],c:c[4],k:c[5]!=null?c[5]%LOT_GEOS.length:Math.floor(hash(c[0]*.71+c[2]*1.37)*LOT_GEOS.length)});",
    "for(const c of list)PARKED.cars.push({x:c[0],y:c[1],z:c[2],h:c[3],c:c[4],k:c[5]!=null?c[5]%LOT_GEOS.length:Math.floor(hash(c[0]*.71+c[2]*1.37)*LOT_GEOS.length)});\n"
    "  {const o={g:new THREE.Object3D(),spin:0,steer:0};o.g.userData.wheels=[];\n"
    "    for(const c of PARKED.cars){o.x=o.wx=c.x;o.z=o.wz=c.z;o.h=c.h;syncCar(o);c.y=o.g.position.y;c.q=o.g.quaternion.clone();}}")
rep("Q.setFromAxisAngle(Y_AXIS,c.h);M.compose(V.set(c.x,c.y,c.z),Q,S1);", "M.compose(V.set(c.x,c.y,c.z),c.q,S1);")
rep("// ---------- boot ----------", js + "\n// ---------- boot ----------")

open(path, 'w', encoding='utf-8').write(h)
print('cars2 ok')
