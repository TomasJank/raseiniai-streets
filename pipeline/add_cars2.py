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
# W.surf is what is drawn there (flatAdd, flatAt, gndAt in cars2.js): the highest road ribbon, pavement, car park, apron, pitch,
# square or driveway triangle, else the ground as drawn; no offset by road class, no pavement band
e = "else if(s[4].pave&&dd<hw+2.2)y=Math.max(y,.14);}return y;};"
i = h.index("W.surf=(x,z)=>{const l=surfGrid"); j = h.index(e, i)
assert j - i < 600
h = h[:i] + "W.surf=(x,z)=>{const y=flatAt(W.flat,x,z);return(y===null?gndAt(W,x,z):y)-GY(x,z);};" + h[j + len(e):]
rep("const segGrid=new Map(),CELL=16,", "W.flat={};const segGrid=new Map(),CELL=16,")
rep("const flatMat=new THREE.MeshLambertMaterial({vertexColors:true});", "flatAdd(W.flat,RD);const flatMat=new THREE.MeshLambertMaterial({vertexColors:true});")
rep("add(PV,pvMat,false);sinkGround(PV);", "flatAdd(W.flat,PV);add(PV,pvMat,false);sinkGround(PV);")
rep("add(SQ,pvMat,false);sinkGround(SQ);", "flatAdd(W.flat,SQ);add(SQ,pvMat,false);sinkGround(SQ);")
rep("add(LOT,pvMat,false);sinkGround(LOT);", "flatAdd(W.flat,LOT);add(LOT,pvMat,false);sinkGround(LOT);")
rep("if(YD.pos.length){W.sinkGround(YD);", "if(YD.pos.length){flatAdd(W.flat,YD);W.sinkGround(YD);")
rep("const field=new THREE.Mesh(fg", "flatAdd(world.flat,{pos:fg.toNonIndexed().attributes.position.array});const field=new THREE.Mesh(fg")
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
