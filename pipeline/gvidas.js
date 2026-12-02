// ---------- gvidas: Gvidas stands outside his house (Žvyryno g. 2) in his Šilalės Lūšys #22 jersey, a purple party hat and a fire cape ----------
// he has his own figure slot (GV_I, after the taxi fare's); on: he is out and drawn
// he can be hit (FOE_X in fight2.js) and knocked down, never out: his hp is topped up every frame
// busy: a mission moves him (gvpoker.js); gait and talk are what it has him do; away: he went indoors and stays there until the
// player is 150 m off; carry: the six-pack in his right hand
const GV={k:MH.meta.findIndex(m=>m.who==='gvidas'),f:null,look:null,lava:null,on:false,busy:false,gait:0,ph:0,talk:false,away:false,carry:false,beer:null};
// his house is Jurbarko g. 26 (c1853), across the road from the Žvyryno g. 2 the story first had
SPOTS.gvidas[0]=55.3721465;SPOTS.gvidas[1]=23.1205878;
if(GV.k>=0){
  const id=mhAffine(0,1,1);
  // his own colours: no per-person tint
  GV.look=Object.assign(randomLook(GV_I),{male:true,age:'adult',long:false,skirt:false,who:'gvidas',mh:GV.k,mhN:MH.seq++,mhX:{t:id,l:id,h:id}});
  GV.home=()=>{const p=storyPts.gvidas,x=p.rx??p.x,z=p.rz??p.z,d=typeof GVHOUSE!=='undefined'&&GVHOUSE.door;GV.f=GV.f||{ph:0,look:GV.look};
    // just outside his gate, facing the car park; without the house model, on his kerb facing the road
    Object.assign(GV.f,d&&d.gate?{x:d.gate.x+d.out[0]*.9,z:d.gate.z+d.out[1]*.9,h:Math.atan2(d.out[0],d.out[1])}:{x:x+(p.px-x)*.7,z:z+(p.pz-z)*.7,h:Math.atan2(x-p.px,z-p.pz)});return GV.f;};
  const tick0=storyTick;
  // 120 m: the nearest pick-up ring (Švilpa's) is 350 m away and a friend shows up 150 m from it
  storyTick=function(c,slow){
    tick0(c,slow);
    const p=storyPts.gvidas;if(!p)return;
    // errands to his house end in his car park, in front of the gate (rx, rz keep the road spot his street place is measured from)
    const st=typeof GVHOUSE!=='undefined'&&GVHOUSE.door&&GVHOUSE.door.stop;
    if(st&&p.rx==null){p.rx=p.x;p.rz=p.z;p.x=st.x;p.z=st.z;}
    if(GV.busy)return;
    const d=Math.hypot(p.px-player.x,p.pz-player.z);
    if(GV.away){if(d<150){GV.on=false;return;}GV.away=false;}
    if(!GV.on&&d<120){GV.home().mode=null;GV.on=true;mhApply(GV.look,GV_I);}
    else if(GV.on&&d>130)GV.on=false;
  };
  // near a house drawn from a model (Aivaras's porch, his own steps) he stands on what is under him, not inside it
  const _gvRay=new THREE.Raycaster(),_gvO=new THREE.Vector3(),_gvD=new THREE.Vector3(0,-1,0);
  function gvLift(x,z){
    const gy=GY(x,z);let top=0;
    for(const H of[typeof AIVH!=='undefined'&&AIVH,typeof GVHOUSE!=='undefined'&&GVHOUSE]){
      if(!H||!H.group||!H.door||Math.hypot(H.door.x-x,H.door.z-z)>8)continue;
      _gvRay.set(_gvO.set(x,gy+1.6,z),_gvD);_gvRay.far=1.7;
      const hit=_gvRay.intersectObject(H.group,true)[0],u=hit?hit.point.y-gy:0;if(u>top&&u<1.3)top=u;}
    return top;}
  const char0=charTick;
  // updatePeople poses everyone, then calls charTick
  charTick=function(){
    const on=GV.on&&GV.f,f=GV.f;
    FOE_X.length=0;
    if(f){f.hp=99;if(on&&!GV.busy)FOE_X.push(f);
      if(f.mode==='stagger'&&(f.stag-=pedDt)<=0||f.mode==='down'&&(f.timer-=pedDt)<=0)f.mode=null;}
    if(on)poseAt(GV_I,GV.look,GV.f.x,GV.f.z,GV.f.h,0,gvLift(GV.f.x,GV.f.z),GV.f.ph+=pedDt*4,0,true);else hidePed(GV_I);
    char0();
    if(!CHAR.ready)return;
    CHAR.use[GV_I]=on&&Math.hypot(GV.f.x-camera.position.x,GV.f.z-camera.position.z)<CHAR.near?1:0;
    // hidePed only parks the instanced figure
    if(!on&&CHAR.list[GV_I]&&CHAR.list[GV_I].o.visible)charHide(GV_I);
    if(MH.ready&&!GV.lit){GV.lit=true;
      MH.vars[GV.k].scene.traverse(n=>{if(!n.isMesh||!/firecape/.test(n.material.name))return;
        const m=n.material,t=m.map;t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;
        m.emissive.setRGB(1,1,1);m.emissiveMap=t;m.emissiveIntensity=.45;m.needsUpdate=true;GV.lava=t;});}
    if(!GV.beer){const b=GV.beer=new THREE.Group(),M=c=>new THREE.MeshLambertMaterial({color:c});
      b.add(new THREE.Mesh(new THREE.BoxGeometry(.26,.15,.17),M(0x8a5a2b)));
      for(let i=0;i<6;i++){const n=new THREE.Mesh(new THREE.CylinderGeometry(.022,.03,.12,6),M(0x5a2e0c));n.position.set(-.08+(i%3)*.08,.13,i<3?-.04:.04);b.add(n);}
      b.visible=false;scene.add(b);}
    const e=MH.on[GV_I],hand=on&&GV.carry&&e&&e.v.meta.who&&e.bone.hand_r;GV.beer.visible=!!hand;
    if(hand){hand.getWorldPosition(GV.beer.position);GV.beer.position.y-=.1;GV.beer.rotation.set(0,GV.f.h,0);}
    // the lava creeps down the cape
    if(GV.lava&&on)GV.lava.offset.y=(GV.lava.offset.y+pedDt*.05)%1;
  };
  // his slot has no person behind it, so the mannequin would copy the player's fights and falls: he just stands
  const anim0=charAnim;
  charAnim=function(st,dt){
    if(st.look===GV.look){const f=GV.f,m=f&&f.mode;
      st.mode=m==='down'||m==='stagger'?m:GV.talk&&!GV.gait?'talk':'walk';st.gait=m?0:GV.gait;st.swingAt=null;st.talk=GV.talk;st.pr=1;
      if(f&&f.rxN!==st.rxSeen){st.rxSeen=f.rxN;if(f.rxClip&&m!=='down'){charOne(st,f.rxClip);st.snap=true;}}}
    return anim0(st,dt);};
  // he is drawn standing like a fare; a mission walks him, with his own stride phase
  const pose0=poseAt;
  poseAt=function(i,look,x,z,h,fall,lift,ph,gait,...r){if(look===GV.look){gait=GV.gait;ph=GV.ph;}return pose0(i,look,x,z,h,fall,lift,ph,gait,...r);};
}
