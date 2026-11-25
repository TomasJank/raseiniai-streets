// ---------- gvidas: Gvidas stands outside his house (Žvyryno g. 2) in his Šilalės Lūšys #22 jersey, a purple party hat and a fire cape ----------
// ponytail: he borrows the taxi fare's figure while it is free and the player is near; a fare or a friend to pick up takes it back.
// Give him his own slot if he ever has to share the street with a fare.
// busy: a mission moves him (gvpoker.js); gait and talk are what it has him do; away: he went indoors and stays there until the
// player is 150 m off; carry: the six-pack in his right hand
const GV={k:MH.meta.findIndex(m=>m.who==='gvidas'),f:null,look:null,lava:null,busy:false,gait:0,ph:0,talk:false,away:false,carry:false,beer:null};
// his house is Jurbarko g. 26 (c1853), across the road from the Žvyryno g. 2 the story first had
SPOTS.gvidas[0]=55.3721465;SPOTS.gvidas[1]=23.1205878;
if(GV.k>=0){
  const id=mhAffine(0,1,1);
  // his own colours: no per-person tint
  GV.look=Object.assign(randomLook(FARE_I),{male:true,age:'adult',long:false,skirt:false,who:'gvidas',mh:GV.k,mhN:MH.seq++,mhX:{t:id,l:id,h:id}});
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
    if(GV.away){if(d<150){if(fare===GV.f)fare=null;return;}GV.away=false;}
    if(!fare&&d<120){GV.home();fare=GV.f;mhApply(GV.look,FARE_I);}
    else if(fare===GV.f&&d>130)fare=null;
  };
  const char0=charTick;
  charTick=function(){
    char0();
    if(!CHAR.ready)return;
    const on=fare&&fare===GV.f;
    CHAR.use[FARE_I]=on&&Math.hypot(GV.f.x-camera.position.x,GV.f.z-camera.position.z)<CHAR.near?1:0;
    // hidePed only parks the instanced figure
    if(!on&&CHAR.list[FARE_I]&&CHAR.list[FARE_I].o.visible&&CHAR.list[FARE_I].look===GV.look)charHide(FARE_I);
    if(MH.ready&&!GV.lit){GV.lit=true;
      MH.vars[GV.k].scene.traverse(n=>{if(!n.isMesh||!/firecape/.test(n.material.name))return;
        const m=n.material,t=m.map;t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;
        m.emissive.setRGB(1,1,1);m.emissiveMap=t;m.emissiveIntensity=.45;m.needsUpdate=true;GV.lava=t;});}
    if(!GV.beer){const b=GV.beer=new THREE.Group(),M=c=>new THREE.MeshLambertMaterial({color:c});
      b.add(new THREE.Mesh(new THREE.BoxGeometry(.26,.15,.17),M(0x8a5a2b)));
      for(let i=0;i<6;i++){const n=new THREE.Mesh(new THREE.CylinderGeometry(.022,.03,.12,6),M(0x5a2e0c));n.position.set(-.08+(i%3)*.08,.13,i<3?-.04:.04);b.add(n);}
      b.visible=false;scene.add(b);}
    const e=MH.on[FARE_I],hand=on&&GV.carry&&e&&e.v.meta.who&&e.bone.hand_r;GV.beer.visible=!!hand;
    if(hand){hand.getWorldPosition(GV.beer.position);GV.beer.position.y-=.1;GV.beer.rotation.set(0,GV.f.h,0);}
    // the lava creeps down the cape
    if(GV.lava&&on)GV.lava.offset.y=(GV.lava.offset.y+pedDt*.05)%1;
  };
  // the fare slot has no person behind it, so the mannequin would copy the player's fights and falls: he just stands
  const anim0=charAnim;
  charAnim=function(st,dt){if(st.look===GV.look){st.mode=GV.talk&&!GV.gait?'talk':'walk';st.gait=GV.gait;st.swingAt=null;st.talk=GV.talk;st.pr=1;}return anim0(st,dt);};
  // the fare is drawn standing; a mission walks him, with his own stride phase
  const pose0=poseAt;
  poseAt=function(i,look,x,z,h,fall,lift,ph,gait,...r){if(look===GV.look){gait=GV.gait;ph=GV.ph;}return pose0(i,look,x,z,h,fall,lift,ph,gait,...r);};
}
