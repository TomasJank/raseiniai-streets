// ---------- fun: GPS route line, stunt jumps, photo mode (research/reports/fun.md) ----------
// frame is wrapped once for the time scale (stunt slow-motion, photo pause); camFeel once for the stunt camera, the photo camera and the GPS strip
const FUN={rdt:0,vt:null,rt:null};
const gpsCol='#35d4ff';

// ---------- GPS: A* on the road graph from the player to the waypoint, the race checkpoint or the mission ring ----------
const GPS={R:null,key:'',t:0,chk:0,ci:0,pl:null,left:0,big:0,world:null};
function gpsTarget(){
  if(waypoint)return waypoint;
  if(race&&race.cps&&race.cps[race.i])return race.cps[race.i];
  return mission&&Number.isFinite(mission.x)?mission:null;
}
function gpsAStar(tx,tz){
  const G=world.graph,goal=nearestNode(tx,tz,2);if(!goal)return null;
  const starts=[...G.values()].filter(n=>n.cls<=2&&n.out.length).map(n=>[Math.hypot(n.x-player.x,n.z-player.z),n]).sort((a,b)=>a[0]-b[0]).filter((s,i)=>i<6&&(s[0]<50||!i));
  for(const directed of[true,false]){
    const g=new Map(),prev=new Map(),heap=[],hh=n=>Math.hypot(n.x-goal.x,n.z-goal.z);
    const push=e=>{heap.push(e);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}};
    const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let m=i;const a=2*i+1,b=a+1;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m;}}return t;};
    for(const[d,n]of starts){g.set(n.id,d);push([d+hh(n),n.id]);}
    while(heap.length){
      const[f,k]=pop(),n=G.get(k);if(f-hh(n)>g.get(k)+1e-6)continue;
      if(k===goal.id){const R=[];for(let q=k;q!==undefined;q=prev.get(q))R.push(G.get(q));return R.reverse();}
      for(const o of directed?n.out:roadAdj.get(k)||[]){const m=G.get(o);if(!m)continue;const nd=g.get(k)+Math.hypot(m.x-n.x,m.z-n.z);if(nd<(g.has(o)?g.get(o):Infinity)){g.set(o,nd);prev.set(o,k);push([nd+hh(m),o]);}}
    }
  }
  return null;
}
function gpsFollow(){
  const R=GPS.R,T=gpsTarget();if(!R||!T){GPS.pl=null;return 1e9;}
  let best=1e9,bi=0;
  for(let i=0;i<R.length-1;i++){const a=R[i],b=R[i+1],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((player.x-a.x)*dx+(player.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(player.x-a.x-dx*t,player.z-a.z-dz*t);if(d<best){best=d;bi=i;}}
  GPS.ci=bi;GPS.pl=[{x:player.x,z:player.z},...R.slice(bi+1),{x:T.x,z:T.z}];
  let L=0;for(let i=0;i<GPS.pl.length-1;i++)L+=Math.hypot(GPS.pl[i+1].x-GPS.pl[i].x,GPS.pl[i+1].z-GPS.pl[i].z);GPS.left=L;
  return best;
}
function gpsTick(dt,force){
  if(!world||!roadAdj)return;
  if(GPS.world!==world){GPS.world=world;GPS.R=GPS.pl=null;GPS.key='';}
  const T=gpsTarget();
  if(!T){GPS.R=GPS.pl=null;GPS.key='';return;}
  GPS.t+=dt;GPS.chk+=dt;
  // A* costs 3-4 ms on a phone. A moving target re-plans once it is 20 m from the planned end (or on the 2 s timer), and
  // straying over 25 m from the route only once the player has also moved 20 m since the last plan: on foot on the square
  // away from the roads, every minimap draw (18 a second) planned again
  const plan=()=>{GPS.key='1';GPS.tx=T.x;GPS.tz=T.z;GPS.px=player.x;GPS.pz=player.z;GPS.t=GPS.chk=0;GPS.R=gpsAStar(T.x,T.z);gpsFollow();};
  if(GPS.key===''||Math.hypot(T.x-GPS.tx,T.z-GPS.tz)>20||GPS.t>2){plan();return;}
  if(GPS.chk>.2||force){GPS.chk=0;if(gpsFollow()>25&&Math.hypot(player.x-GPS.px,player.z-GPS.pz)>20)plan();}
  if(waypoint&&Math.hypot(waypoint.x-player.x,waypoint.z-player.z)<14){waypoint=null;wBeam.visible=false;GPS.R=GPS.pl=null;GPS.key='';toast('Atvykote');}
}
function gpsStroke(g,at,lw){
  const pl=GPS.pl;if(!pl||pl.length<2)return;
  g.save();g.lineJoin=g.lineCap='round';g.beginPath();
  pl.forEach((p,i)=>{const q=at(p.x,p.z);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);});
  g.strokeStyle='#0e1513';g.lineWidth=lw*1.8;g.stroke();g.strokeStyle=gpsCol;g.lineWidth=lw;g.stroke();g.restore();
}
// the original drawMini/drawBig draw the map image inside their transform: the route and the jump marks go in right after it, under the dots
function mapHook(g,draw){const d=g.drawImage;g.drawImage=function(...a){d.apply(this,a);if(world&&a[0]===world.map.canvas)draw(a);};}
mapHook(mctx,()=>{
  const W=world,M=W.map,t=mctx.getTransform(),sc=Math.hypot(t.a,t.b),u=mini.width/176;
  gpsStroke(mctx,(x,z)=>[(x-W.box.minX)/M.mpp,(z-W.box.minZ)/M.mpp],3.2*u/sc);
  for(const s of SJ.sites){mctx.fillStyle=SJ.done.has(s.id)?'#9fb3a0':'#ff8a3d';const x=(s.x-W.box.minX)/M.mpp,z=(s.z-W.box.minZ)/M.mpp,r=4*u/sc;
    mctx.beginPath();mctx.moveTo(x,z-r);mctx.lineTo(x+r,z);mctx.lineTo(x,z+r);mctx.lineTo(x-r,z);mctx.closePath();mctx.fill();}
});
mapHook(bigC.getContext('2d'),a=>{
  const W=world,M=W.map,g=bigC.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2),k=a[3]/(M.canvas.width*M.mpp),at=(x,z)=>[a[1]+(x-W.box.minX)*k,a[2]+(z-W.box.minZ)*k];
  gpsStroke(g,at,4*dpr);
  for(const s of SJ.sites){const p=at(s.x,s.z),r=7*dpr;g.fillStyle=SJ.done.has(s.id)?'#9fb3a0':'#ff8a3d';g.strokeStyle='#0e1513';g.lineWidth=2*dpr;
    g.beginPath();g.moveTo(p[0],p[1]-r);g.lineTo(p[0]+r,p[1]);g.lineTo(p[0],p[1]+r);g.lineTo(p[0]-r,p[1]);g.closePath();g.fill();g.stroke();}
});
{const d=drawMini;drawMini=function(){gpsTick(0,true);return d();};}
{const d=drawBig;drawBig=function(){gpsTick(0,true);d();if(SJ.sites.length)$('#bigCount').textContent+=` · Oranžinė: kaskadinis šuolis ${SJ.done.size}/${SJ.sites.length}`;};}

// chevrons on the road 30 to 60 m ahead
const GPS_N=6,gpsGeo=new THREE.ShapeGeometry(new THREE.Shape([[0,1.3],[1.3,-1.1],[0,-.35],[-1.3,-1.1]].map(p=>new THREE.Vector2(...p))));
gpsGeo.rotateX(Math.PI/2);gpsGeo.userData.keep=true;
const gpsMat=new THREE.MeshBasicMaterial({color:0x35d4ff,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});gpsMat.userData.keep=true;
const gpsMesh=new THREE.InstancedMesh(gpsGeo,gpsMat,GPS_N);gpsMesh.frustumCulled=false;gpsMesh.visible=false;gpsMesh.userData.keep=true;scene.add(gpsMesh);
const _gm=new THREE.Matrix4(),_gq=new THREE.Quaternion(),_gp=new THREE.Vector3(),_gs=new THREE.Vector3(1.7,1,1.7),_gy=new THREE.Vector3(0,1,0);
function gpsStrip(){
  const pl=GPS.pl;
  if(PHONE||FPH.on||!pl||player.mode!=='car'||GPS.left<45||Math.hypot(pl[1].x-player.x,pl[1].z-player.z)>80){gpsMesh.visible=false;return;}
  let n=0,s=0,want=30;
  for(let i=0;i<pl.length-1&&n<GPS_N;i++){
    const a=pl[i],b=pl[i+1],l=Math.hypot(b.x-a.x,b.z-a.z);if(l<1e-3)continue;
    while(want<s+l&&n<GPS_N){const t=(want-s)/l,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
      _gq.setFromAxisAngle(_gy,Math.atan2(b.x-a.x,b.z-a.z));_gp.set(x,GY(x,z)+world.surf(x,z)+.14,z);gpsMesh.setMatrixAt(n++,_gm.compose(_gp,_gq,_gs));want+=6;}
    s+=l;
  }
  gpsMesh.count=n;gpsMesh.instanceMatrix.needsUpdate=true;gpsMesh.visible=n>0;
}

// ---------- stunt jumps: kickers on straight roads; the ride() chassis model gives the air time ----------
// lat, lon and travel heading of each lip, picked from the LiDAR heights: roads that straighten for 150 m or more with no junction beyond the lip and the ground falling away after it
const SJ_SITES=[
  {lat:55.380447,lon:23.11962,h:1.1},{lat:55.377193,lon:23.122916,h:-2.66},{lat:55.38304,lon:23.129066,h:-1.86},{lat:55.372777,lon:23.13098,h:.89},
  {lat:55.384328,lon:23.136597,h:2.29},{lat:55.382835,lon:23.105957,h:-1.66},{lat:55.387379,lon:23.107122,h:-1.94},{lat:55.385816,lon:23.099762,h:1.25}];
const SJ_H=.75,SJ_RISE=4.8,SJ_TOP=.4,SJ_HALF=SJ_RISE+SJ_TOP;
const SJ={sites:[],mesh:null,done:new Set(save.stunts||[]),on:null,cam:false,slow:false,real:0,skip:false,cp:new THREE.Vector3(),look:new THREE.Vector3()};
const sjProf=(u,w,hw)=>{const a=Math.abs(u),t=clamp((hw-Math.abs(w))/1.6,0,1);return a>=SJ_HALF?0:SJ_H*(.5+.5*Math.cos(Math.PI*a/SJ_HALF))*t*t*(3-2*t);};
function sjH(x,z){
  let y=0;for(const s of SJ.sites){const dx=x-s.x,dz=z-s.z;if(dx*dx+dz*dz>s.R2)continue;
    const u=dx*s.ux+dz*s.uz,w=dx*s.uz-dz*s.ux;if(Math.abs(w)<=s.hw)y=Math.max(y,sjProf(u,w,s.hw));}
  return y;
}
function sjBuild(W){
  SJ.sites=[];if(SJ.mesh){worldGroup.remove(SJ.mesh);SJ.mesh.geometry.dispose();SJ.mesh=null;}
  if(!W||!W.roadSegs||!W.lat0)return;
  const base=W.surf.sjBase||W.surf;
  SJ_SITES.forEach((c,i)=>{
    const[x,z]=LL(c.lat,c.lon);if(x<W.box.minX||x>W.box.maxX||z<W.box.minZ||z>W.box.maxZ)return;
    let best=null;for(const s of W.roadSegs(x,z)){if(s[4].cls>2)continue;const dx=s[2]-s[0],dz=s[3]-s[1],L2=dx*dx+dz*dz||1,t=clamp(((x-s[0])*dx+(z-s[1])*dz)/L2,0,1),
      px=s[0]+dx*t,pz=s[1]+dz*t,d=Math.hypot(x-px,z-pz);if(d<10&&(!best||d<best.d)){const l=Math.sqrt(L2);best={d,px,pz,ux:dx/l,uz:dz/l,w:s[4].w};}}
    if(!best)return;
    const f=Math.sign(best.ux*Math.sin(c.h)+best.uz*Math.cos(c.h))||1,hw=Math.min(best.w/2,4);
    SJ.sites.push({id:'s'+i,x:best.px,z:best.pz,ux:best.ux*f,uz:best.uz*f,hw,L:SJ_HALF*2,R2:(SJ_HALF+hw+1)**2,name:W.street(best.px,best.pz)||'Raseiniai'});
  });
  if(!SJ.sites.length)return;
  if(!W.surf.sjOn){const s0=W.surf;W.surf=Object.assign((x,z)=>s0(x,z)+sjH(x,z),{sjOn:1,sjBase:s0});}
  const P=[],C=[],gv=ROADCOL[3],rnd=mulberry(11);
  for(const s of SJ.sites){
    const nu=24,nw=Math.round(s.hw*2/.6),V=[];
    for(let i=0;i<=nu;i++)for(let j=0;j<=nw;j++){
      const u=-SJ_HALF+SJ_HALF*2*i/nu,w=-s.hw+s.hw*2*j/nw,x=s.x+s.ux*u+s.uz*w,z=s.z+s.uz*u-s.ux*w,h=sjProf(u,w,s.hw),k=.9+.2*rnd()-.12*h/SJ_H;
      V.push([x,GY(x,z)+base(x,z)+h+.012*Math.min(1,h/.05),z,gv[0]*k,gv[1]*k,gv[2]*k]);}
    for(let i=0;i<nu;i++)for(let j=0;j<nw;j++){const a=V[i*(nw+1)+j],b=V[(i+1)*(nw+1)+j],c=V[(i+1)*(nw+1)+j+1],d=V[i*(nw+1)+j+1];
      for(const q of[a,b,c,a,c,d]){P.push(q[0],q[1],q[2]);C.push(q[3],q[4],q[5]);}}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  mat.onBeforeCompile=sh=>{sh.uniforms.uSnow=ENV.snow;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSnow;').replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.98),uSnow*.9);');};
  mat.customProgramCacheKey=()=>'fun_ramp';mat.userData.keep=true;
  const m=SJ.mesh=new THREE.Mesh(g,mat);
  m.receiveShadow=true;m.castShadow=true;m.name='stunts';worldGroup.add(m);
}
{const f=spawnCars;spawnCars=function(){const r=f.apply(this,arguments);sjBuild(world);return r;};}
// traffic and police brake for a kicker as for a bump: at cruise one in a lane, its outer wheels on the kicker's side slope, can land on its side
{const f=d3Cap;d3Cap=function(c,vb){const a=f(c,vb),B=D3.B;D3.B=SJ.sites;const k=f(c,vb);D3.B=B;return Math.min(a,k);};}
if(typeof ACH!=='undefined'){
  GN.stunt='Šuoliai';LIVE.stunt=()=>SJ.done.size;
  ACH.push(['stunt','Pirmas šuolis','Atlik kaskadinį šuolį',1,true],['stunt','Kaskadininkas','Atlik pusę kaskadinių šuolių',()=>Math.ceil(SJ.sites.length/2)||4,true],['stunt','Visi šuoliai','Atlik visus kaskadinius šuolius',()=>SJ.sites.length||8,true]);
}
const sjUp=s=>Math.cos(s.p)*Math.cos(s.r);
// camera spot: the first of left/right, 10 to 20 m off, 2 to 5 m up with a clear line to three points of the flight (buildings, tree crowns, poles, ground)
const sjTree=(q,x,y,z)=>{const g=GY(q[0],q[1]),dx=x-q[0],dz=z-q[1],h=q[2],r=q[3]*1.5+1;return dx*dx+dz*dz<1.2&&y<g+h||(dx*dx+dz*dz)/(r*r)+((y-g-h*.65)/(h*.4))**2<1;};
function sjClear(x0,y0,z0,x1,y1,z1,TR){
  const n=Math.ceil(Math.hypot(x1-x0,z1-z0,y1-y0)/.7);
  for(let i=1;i<n;i++){const t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t,z=z0+(z1-z0)*t;
    if(y<GY(x,z)+world.surf(x,z)+.3||(y<14&&world.inBuilding(x,z)))return false;
    for(const q of TR)if(sjTree(q,x,y,z))return false;
    const ci=Math.floor(x/8),cj=Math.floor(z/8);
    for(let a=ci-1;a<=ci+1;a++)for(let b=cj-1;b<=cj+1;b++)for(const p of props.get(a+','+b)||[])if(!p.down&&(p.x-x)**2+(p.z-z)**2<(p.r+.4)**2&&y<6)return false;}
  return true;
}
function sjCam(t){
  const g=(u)=>{const x=t.x+t.ux*u,z=t.z+t.uz*u;return[x,GY(x,z)+world.surf(x,z),z];},T=[3,6,9,12,15,18,22].flatMap(u=>[.6,2.4].map(h=>{const p=g(u);return[p[0],p[1]+h,p[2]];}));
  const TR=(world.treeData||[]).filter(q=>Math.hypot(q[0]-t.x-t.ux*10,q[1]-t.z-t.uz*10)<50);
  for(const side of[1,-1])for(const d of[12,16,20,10])for(const al of[8,12,4])for(const h of[3,4.5,2.5]){
    const x=t.x+t.ux*al+t.uz*side*d,z=t.z+t.uz*al-t.ux*side*d,y=GY(x,z)+world.surf(x,z)+h;
    if(world.inBuilding(x,z)||TR.some(q=>sjTree(q,x,y,z))||!T.every(p=>sjClear(x,y,z,p[0],p[1],p[2],TR)))continue;
    return new THREE.Vector3(x,y,z);
  }
  return false;
}
function sjEnd(){SJ.on=null;SJ.cam=SJ.slow=false;SJ.real=0;}
function sjWin(c,s){
  const J=SJ.on,len=Math.hypot(c.x-J.x0,c.z-J.z0),fwd=((c.x-J.x0)*J.s.ux+(c.z-J.z0)*J.s.uz)/(len||1),first=!SJ.done.has(J.s.id);
  if(J.max<.8||len<10||fwd<.7||sjUp(s)<.6){if(J.max>=.8)toast('Šuolis nepavyko','Nusileisk ant ratų ir į priekį.');return;}
  SJ.done.add(J.s.id);save.stunts=[...SJ.done];const pay=first?250:25;cash+=pay;$('#cash').textContent='€'+cash.toLocaleString('en');store();
  toast(`Kaskadinis šuolis ${SJ.done.size}/${SJ.sites.length}`,`${J.s.name} · ${J.max.toFixed(1)} s · ${Math.round(len)} m · +€${pay}`);
  notes([[523,.08],[659,.08],[784,.08],[1047,.25]],'triangle',.14);if(first&&typeof confetti==='function')confetti();
}
function stuntTick(dt){
  const c=player.mode==='car'?player.car:null,s=c&&c.ride,air=s?s.air:0;
  if(!SJ.on){
    if(!air){SJ.skip=false;return;}
    if(SJ.skip||!c)return;
    const fx=Math.sin(c.h),fz=Math.cos(c.h);
    for(const t of SJ.sites){const al=(c.x-t.x)*t.ux+(c.z-t.z)*t.uz,la=(c.x-t.x)*t.uz-(c.z-t.z)*t.ux;
      if(al>-3&&al<16&&Math.abs(la)<t.hw+3&&(fx*t.ux+fz*t.uz)*Math.sign(c.speed||1)>.8&&Math.abs(c.speed)>10){SJ.on={s:t,max:0,land:0,x0:c.x,z0:c.z};return;}}
    SJ.skip=true;return;
  }
  const J=SJ.on;
  if(!c||Math.hypot(c.x-J.x0,c.z-J.z0)>250){sjEnd();return;}
  if(air>0&&(!J.down||air>.25)){
    J.max=Math.max(J.max,air);J.land=0;J.down=false;
    if(J.max>.3&&!SJ.slow){
      SJ.slow=true;SJ.real=0;const t=J.s;
      if(t.cam===undefined)t.cam=sjCam(t);
      if(t.cam){SJ.cam=true;SJ.cp.copy(t.cam);SJ.look.set(c.x,s.y,c.z);}
    }
  }else{
    J.down=true;J.land+=dt;
    if(J.land>.5){if(J.max>0)sjWin(c,s);sjEnd();}
  }
}
{const f=camFeel;camFeel=function(dt){
  f(dt);
  stuntTick(dt);gpsStrip();
  if(SJ.cam&&player.car){
    SJ.look.lerp(_gp.set(player.car.x,player.car.ride?player.car.ride.y:GY(player.car.x,player.car.z),player.car.z),1-Math.exp(-FUN.rdt*9));
    camera.position.copy(SJ.cp);camera.lookAt(SJ.look);camera.fov=45;camera.updateProjectionMatrix();
  }
  if(FPH.on)photoCam();
};}

// ---------- photo mode: K pauses, hides the HUD, frees the camera; Enter saves a PNG ----------
const FPH={on:false,x:0,y:0,z:0,yaw:0,pitch:0,fov:60,tod:0,tod0:0,drag:null,keys:{},shot:false,hidden:false};
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
body.fph>*:not(#stage):not(#fph){display:none!important}
#fph{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:30;background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:10px 14px;font-size:12.5px;min-width:300px;max-width:92vw}
#fph.off{opacity:0;pointer-events:none}
#fph label{display:grid;grid-template-columns:104px 1fr 48px;align-items:center;gap:8px;margin-bottom:6px}#fph input{width:100%}#fph b{text-align:right;font-variant-numeric:tabular-nums}
#fph .h{opacity:.7;margin:4px 0 8px}#fph button{margin-right:8px}`}));
document.body.insertAdjacentHTML('beforeend',`<div id="fph" class="click" hidden><label>Laikas<input id="fphT" type="range" min="0" max="24" step=".05"><b id="fphTv"></b></label>
<label>Matymo kampas<input id="fphF" type="range" min="25" max="100" step="1"><b id="fphFv"></b></label>
<div class="h" id="fphH">WASD judėti · pelė sukti · Space / C aukštyn, žemyn · Shift greičiau · Tab slėpti</div>
<button class="btn small" id="fphS" type="button">Įrašyti (Enter)</button><button class="btn small" id="fphX" type="button">Išeiti (Esc)</button></div>`);
$('#hWorld').insertAdjacentHTML('beforeend','<kbd>K</kbd><span>Foto režimas (Enter – nuotrauka)</span>');
$('#hTips').insertAdjacentHTML('beforeend','<kbd>Šuoliai</kbd><span>Oranžiniai ženklai žemėlapyje: įsibėgėk ir nusileisk ant ratų</span>');
$(document.getElementById('bAch')?'#bAch':'#bHelp').insertAdjacentHTML('afterend','<button class="chip" id="bFoto" type="button">Foto (K)</button>');
const PH_HINT=$('#fphH').textContent;
const phClock=h=>{h=((h%24)+24)%24;return String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*60)).padStart(2,'0');};
function phSync(){$('#fphT').value=tod;$('#fphTv').textContent=phClock(tod);$('#fphF').value=FPH.fov;$('#fphFv').textContent=Math.round(FPH.fov)+'°';}
function photo(v){
  if(v===FPH.on)return;
  if(v&&(!world||!$('#loader').hidden||mapOpen))return;
  FPH.on=v;document.body.classList.toggle('fph',v);$('#fph').hidden=!v;
  if(v){
    const e=new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ');
    Object.assign(FPH,{x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw:e.y,pitch:e.x,fov:camera.fov,tod0:tod,hidden:false,keys:{},drag:null});
    $('#fph').classList.remove('off');$('#fphH').textContent=PH_HINT;
    phSync();
  }else{tod=FPH.tod0;snapCamera();camera.fov=60;camera.updateProjectionMatrix();}
}
$('#fphT').addEventListener('input',e=>{tod=+e.target.value;$('#fphTv').textContent=phClock(tod);});
$('#fphF').addEventListener('input',e=>{FPH.fov=+e.target.value;$('#fphFv').textContent=Math.round(FPH.fov)+'°';});
$('#fphS').addEventListener('click',()=>{FPH.shot=true;});
$('#fphX').addEventListener('click',()=>photo(false));
$('#bFoto').addEventListener('click',()=>photo(!FPH.on));
{const f=press;press=function(code){if(code==='KeyK'){photo(!FPH.on);return;}return f(code);};}
addEventListener('keydown',e=>{
  if(!FPH.on)return;
  e.stopImmediatePropagation();
  const k=e.code;FPH.keys[k]=true;
  if(k==='Escape'||k==='KeyK'||(k==='KeyE'&&!e.isTrusted)){photo(false);return;}
  if(k==='Enter'||(k==='Space'&&!e.isTrusted))FPH.shot=true;
  else if(k==='Tab'){e.preventDefault();FPH.hidden=!FPH.hidden;$('#fph').classList.toggle('off',FPH.hidden);}
  if(k==='Space'||k==='Tab'||k.startsWith('Arrow'))e.preventDefault();
},true);
addEventListener('keyup',e=>{FPH.keys[e.code]=false;},true);
addEventListener('pointerdown',e=>{if(FPH.on&&e.target===renderer.domElement){e.stopImmediatePropagation();FPH.drag={x:e.clientX,y:e.clientY};}},true);
addEventListener('pointermove',e=>{const d=FPH.drag;if(!d)return;FPH.yaw-=(e.clientX-d.x)*.004;FPH.pitch=clamp(FPH.pitch-(e.clientY-d.y)*.004,-1.5,1.5);d.x=e.clientX;d.y=e.clientY;});
addEventListener('pointerup',()=>{FPH.drag=null;});
addEventListener('wheel',e=>{if(!FPH.on||e.target!==renderer.domElement)return;const f=Math.cos(FPH.pitch),s=-Math.sign(e.deltaY)*3;FPH.x-=Math.sin(FPH.yaw)*f*s;FPH.y+=Math.sin(FPH.pitch)*s;FPH.z-=Math.cos(FPH.yaw)*f*s;},{passive:true});
function photoCam(){
  const dt=FUN.rdt,K=FPH.keys,pad=(navigator.getGamepads?[...navigator.getGamepads()].find(p=>p):null),ax=i=>pad&&Math.abs(pad.axes[i])>.15?pad.axes[i]:0;
  const fw=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-ax(1),st=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+ax(0),
    up=(K.Space?1:0)-(K.KeyC?1:0)+(pad?(pad.buttons[7]?pad.buttons[7].value:0)-(pad.buttons[6]?pad.buttons[6].value:0):0),
    sp=(K.ShiftLeft||K.ShiftRight?25:7)*dt,f=Math.cos(FPH.pitch);
  FPH.yaw-=ax(2)*2*dt;FPH.pitch=clamp(FPH.pitch-ax(3)*1.5*dt,-1.5,1.5);
  FPH.x+=(-Math.sin(FPH.yaw)*f*fw+Math.cos(FPH.yaw)*st)*sp;FPH.z+=(-Math.cos(FPH.yaw)*f*fw-Math.sin(FPH.yaw)*st)*sp;FPH.y+=(Math.sin(FPH.pitch)*fw+up)*sp;
  FPH.y=Math.max(FPH.y,GY(FPH.x,FPH.z)+world.surf(FPH.x,FPH.z)+.3);
  camera.position.set(FPH.x,FPH.y,FPH.z);camera.rotation.set(FPH.pitch,FPH.yaw,0,'YXZ');
  if(camera.fov!==FPH.fov){camera.fov=FPH.fov;camera.updateProjectionMatrix();}
}
function photoSave(){
  FPH.shot=false;
  const src=renderer.domElement,c=document.createElement('canvas');c.width=src.width;c.height=src.height;
  const g=c.getContext('2d');g.drawImage(src,0,0);
  const s=Math.max(14,Math.round(c.height/45));g.font=`600 ${s}px Barlow,sans-serif`;g.textAlign='right';g.textBaseline='bottom';
  g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=s/3;g.fillStyle='rgba(255,255,255,.85)';g.fillText('Raseiniai Streets',c.width-s,c.height-s*.8);
  c.toBlob(b=>{const a=document.createElement('a'),d=new Date(),p=n=>String(n).padStart(2,'0');
    a.href=URL.createObjectURL(b);a.download=`raseiniai-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.png`;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);FPH.saved=(FPH.saved||0)+1;
    const h=$('#fphH');h.textContent='Išsaugota: '+a.download;setTimeout(()=>{if(FPH.on)h.textContent=PH_HINT;},2500);},'image/png');
}

{const f0=frame;frame=function(now){
  if(FUN.vt===null)FUN.vt=FUN.rt=now;
  const r=now-FUN.rt;FUN.rt=now;FUN.rdt=Math.min(.1,r/1000);
  if(SJ.slow&&(SJ.real+=FUN.rdt)>3.2)SJ.cam=SJ.slow=false;
  FUN.vt+=r*(FPH.on?0:SJ.slow?.3:1);
  f0(FUN.vt);gpsTick(FUN.rdt);
  if(FPH.shot&&FPH.on)photoSave();
  if(mapOpen&&(GPS.big+=FUN.rdt)>.5){GPS.big=0;drawBig();}
};}
