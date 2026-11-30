// ---------- fixcar: the driven car keeps its body; a car left rolling hits poles and signs ----------
// perf2 skips updateMatrix for anything whose position, rotation, scale and parent are unchanged, so such an object only follows a
// parent that moved when the scene update forces it. carentry asks the driven car's body for its world rotation every frame
// (getWorldQuaternion -> updateWorldMatrix(true,false)), which moves the car's groups and clears their flags without touching
// the children: the scene update then forced nothing, and the body mesh stayed where the car was entered while the wheels drove
// off. A partial update that moved an object now leaves it flagged, so the scene update still carries its children along.
{const P=THREE.Object3D.prototype,uw=P.updateWorldMatrix;
  P.updateWorldMatrix=function(up,uc,f){if(uc===true)return uw.call(this,up,uc,f);
    // a second partial update in the same frame changes nothing but would clear the first one's flag
    const E=this.matrixWorld.elements,was=this.matrixWorldNeedsUpdate,a=E[0],b=E[1],c=E[2],d=E[4],e=E[5],g=E[6],h=E[8],i=E[9],j=E[10],x=E[12],y=E[13],z=E[14];
    uw.call(this,up,uc,f);
    if(was||x!==E[12]||y!==E[13]||z!==E[14]||a!==E[0]||b!==E[1]||c!==E[2]||d!==E[4]||e!==E[5]||g!==E[6]||h!==E[8]||i!==E[9]||j!==E[10])this.matrixWorldNeedsUpdate=true;};}
// a car left rolling (bail-out, or a driver who ran off) only stopped at walls and buildings and went straight through poles, signs,
// bins and trunks. It now gets the driven car's own test (front and back circles): a fast car knocks them over (collideCar's
// snapTree), a slow one runs into them head-on and stops.
{const c0=ceCoast;ceCoast=function(dt){const c=CE.coast;c0(dt);
  if(!c||c===player.car||!world.cars.includes(c)||!c.speed)return;
  const sg=Math.sign(c.speed),fx=Math.sin(c.h)*sg,fz=Math.cos(c.h)*sg;let hit=false;
  for(const o of[1.25,-1.25]){const px=c.x+fx*sg*o,pz=c.z+fz*sg*o,r=collideCar(px,pz,1.05,c);if(!r.hit)continue;c.x+=r.x-px;c.z+=r.z-pz;
    const q=r.hit.prop;if(q&&q.r!=null&&!q.down&&fx*r.hit.nx+fz*r.hit.nz<-.3)hit=true;}
  if(hit){c.speed=0;CE.coast=null;}
  syncCar(c);};}
