// ---------- gvpoker: Gvidas takes his beer indoors, texts, rides to poker at Aivaras's (Gintaro g. 18), loses it all, takes cigarettes without paying, and the player shakes off the police ----------
// A story mission (mission.kind 'story' with gv set, so poker rings, N and endStory treat it as one) run by a little scene player:
// while he walks or talks outside the car the camera frames him between black bars, the controls freeze, and his lines play in
// the Leonas voice (add_gvpoker.py) with subtitles. Doors are {node,x,z,out,hingeOpen}: his and Aivaras's come from the house
// models (gvhouse.js, aivhouse.js), the petrol station's is a glass leaf made here.
const GVP_LINES={
  beer:['Uo, ačiū, seneliukai, įkalsiu vieną ir eisim voidveikeriu po Wildą pabarstyt.'],
  text:['Blė, seni, manau, žinok, yra geras šansas pas Aivarą pokerį laimėt. Jaučiu, kad mano diena.','Pisiu all in.','Gal nuvežtum mane pas Aivarą?'],
  ride:['Šiandien iš Aivaro viską išlupsiu, kurva, pamatysi.','Turiu triuką, kurva, jie dar dėkos man, kai pinigus atiduos.','Grįšiu su pilnom kišenėm, blet, Aivaras liks su tuščia pinigine.'],
  lost:['Eik tu nachui, viską prapisau.','Nu kurva kurva kaip neina.','Vežk į degalinę, kurva, be cigaretės numirsiu.'],
  shop:['Blet, pamiršau susimokėt.','Gazuok nachui, gazuok!'],
  free:['Pasisekė, kurva. Dabar bent parūkysiu.'],
  home:['Ačiū, seni. Rytoj revanšas, blet, rytoj tikrai mano diena.'],
  // riding along he reacts to the driving (gvpReact): a crash, real speed, a hard stop, a red light, a pedestrian knocked down
  crash:['Atsargiau, blet!','Ką tu darai, nachui?!','Mašiną sudaužysi, kurva!'],
  fast:['Nu va, dabar važiuojam!','Kaip raketa, seni!'],
  brake:['Ei, lėčiau, blet!','Vos per stiklą neišskridau.'],
  redlight:['Seni, raudona buvo!','Policija pamatys, durniau.'],
  ped:['Žmogų partrenkei, blet!','Seni, ar tu aklas?'],
  // the same moments with the police on them: more panic, used while there are stars
  crash_chase:['Blet, atsargiau, jie čia pat!','Nesudaužyk, nachui, pagaus mus!'],
  fast_chase:['Varyk, seni, varyk, jie vejasi!','Gazuok, kurva, dar truputį!'],
  brake_chase:['Ką tu stabdai?! Varyk!','Nestok, nachui, pagaus!'],
  redlight_chase:['Dar ir per raudoną, kurva!','Dabar tai mus tikrai sušaudys!'],
  ped_chase:['Blet, žmogus! Varyk, varyk!','Dabar tai jau tikrai sėsim, kurva!'],
  // the police loudspeaker, angrier with every star
  cops1:['Policija! Sustokite!','Vairuotojau, sustokite prie kelkraščio!','Sumažinkite greitį ir sustokite!'],
  cops2:['Sakau, sustok! Nedaryk nesąmonių!','Stok, kam sakau!','Neapsimetinėk, kad negirdi! Stok!'],
  cops3:['Tu ką, visai pakvaišai? Sustok!','Stok, nes bus blogai!','Visiems ekipažams: pažeidėjas bėga, blokuokit sankryžas!','Vis tiek pagausim, girdi?!']};
const GVP_CHASE=300;
const GVP_S={id:'gvpoker',title:'Gvidas ir pokeris',pay:900,steps:[{say:['Gvidas namie','Rytoj revanšas.']}]};
const GVP={stage:null,wait:0,ringT:-1,ring:null,sp:null,scene:null,cine:false,cam:null,lines:[],sub:0,gap:0,data:null,buf:new Map(),busted:false,shopDoor:null};
{
  const css=document.createElement('style');
  css.textContent=`.gvpBar{position:fixed;left:0;right:0;height:0;background:#000;z-index:5;pointer-events:none;transition:height .5s}
#gvpBarT{top:0}#gvpBarB{bottom:0}body.gvpCine .gvpBar{height:11vh}body.gvpCine :is(#tl,#tr,#bl,#br,#touch,#prompt){visibility:hidden}
#gvpSub{position:fixed;left:50%;bottom:calc(11vh + 18px);transform:translateX(-50%);max-width:min(760px,90vw);z-index:6;pointer-events:none;
  font:600 clamp(16px,2.2vw,22px)/1.35 var(--body,system-ui);color:#fff;text-align:center;text-shadow:0 2px 4px #000,0 0 2px #000;opacity:0;transition:opacity .2s}
#gvpSub.on{opacity:1}#gvpSub b{color:#ffb74d}body:not(.gvpCine) #gvpSub{bottom:120px}
#gvpPhone{position:fixed;right:18px;bottom:150px;width:min(270px,70vw);z-index:6;background:#101418;border:2px solid #2a3138;border-radius:22px;padding:12px 12px 14px;
  box-shadow:0 10px 30px rgba(0,0,0,.5);font:14px/1.35 var(--body,system-ui);color:#e8edf2;transform:translateY(30px);opacity:0;transition:transform .35s,opacity .35s;pointer-events:none}
#gvpPhone.on{transform:none;opacity:1}#gvpPhone h4{margin:0 0 8px;font-size:13px;letter-spacing:.06em;color:#9fb0bf;text-align:center}
#gvpPhone p{margin:6px 0 0;background:#24303a;border-radius:14px 14px 14px 4px;padding:7px 10px;animation:gvpIn .3s}
@keyframes gvpIn{from{opacity:0;transform:translateY(6px)}}`;
  document.head.appendChild(css);
  for(const id of['gvpBarT','gvpBarB','gvpSub','gvpPhone']){const e=document.createElement('div');e.id=id;if(id.startsWith('gvpBar'))e.className='gvpBar';document.body.appendChild(e);}
}
// ---- speech: the clip if there is one (else silent), subtitles as long as it lasts
function gvpClip(text,horn){
  // the clips may arrive after boot (a split build loads them later): read them once they are there
  if(!GVP.data){const el=document.getElementById('gvpVoice');if(el)GVP.data=JSON.parse(el.textContent);}
  if(!GVP.data)return 0;
  const d=GVP.data[text];if(!d)return 0;
  if(snd&&!muted){let b=GVP.buf.get(text);
    if(!b){const s=atob(d[0]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);b=AC.decodeAudioData(a.buffer).catch(()=>null);GVP.buf.set(text,b);}
    b.then(x=>{if(!x||!snd||muted)return;const s=AC.createBufferSource(),g=AC.createGain();g.gain.value=horn?2.4:1.8;s.buffer=x;
      if(horn){const bp=AC.createBiquadFilter(),ws=AC.createWaveShaper(),c=new Float32Array(256);bp.type='bandpass';bp.frequency.value=1700;bp.Q.value=1.1;
        for(let i=0;i<256;i++){const v=i/128-1;c[i]=Math.tanh(v*3);}ws.curve=c;s.connect(bp);bp.connect(ws);ws.connect(g);}
      else s.connect(g);g.connect(snd.master);s.start();});}
  return d[1];}
function gvpSay(lines,who){GVP.lines.push(...lines.map(t=>({t,who})));}
function gvpTalk(dt){
  const sub=$('#gvpSub');
  if(GVP.sub>0){GVP.sub-=dt;if(GVP.sub<=0){sub.classList.remove('on');GVP.gap=.35;}return;}
  if(GVP.gap>0){GVP.gap-=dt;return;}
  GV.talk=false;
  const q=GVP.lines.shift();if(!q)return;const t=q.t,cop=q.who==='cop';
  sub.innerHTML=cop?'<b style="color:#6fb6ff">Policija:</b> ':'<b>Gvidas:</b> ';sub.appendChild(document.createTextNode(t));sub.classList.add('on');
  GVP.sub=Math.max(gvpClip(t,cop)+.4,1.4+t.length*.045);GV.talk=!cop;}
const gvpQuiet=()=>!GVP.lines.length&&GVP.sub<=0;
// ---- the phone: each text lands once the voice of the one before has finished; returns when the last has
function gvpText(){
  const ph=$('#gvpPhone');ph.innerHTML='<h4>GVIDAS</h4>';ph.classList.add('on');
  gvpClip('');let at=.6;
  for(const t of GVP_LINES.text){const when=at;setTimeout(()=>{const p=document.createElement('p');p.textContent=t;ph.appendChild(p);notes([[988,.06],[1319,.09]],'sine',.1);gvpClip(t);},when*1000);
    at+=(GVP.data&&GVP.data[t]?GVP.data[t][1]:1.5)+.9;}
  setTimeout(()=>ph.classList.remove('on'),(at+4)*1000);
  return at;}
// ---- places
const gvpAt=(lat,lon)=>{const [x,z]=LL(lat,lon);return{x,z};};
// the shop's door faces its fuel canopy (OSM building=roof c5688), not the back street
const GVP_AIVARAS=[55.3724376,23.1401998],GVP_SHOP=[55.3706917,23.1327616],GVP_CANOPY=[55.3709091,23.1329703];
const gvpHouse=()=>typeof GVHOUSE!=='undefined'&&GVHOUSE.door||null,gvpAiv=()=>typeof AIVH!=='undefined'&&AIVH.door||null;
// where the car stops for a door: the road straight out from it
const gvpKerb=d=>d.stop||onRoad(d.x+d.out[0]*6,d.z+d.out[1]*6,2,60)||{x:d.x+d.out[0]*6,z:d.z+d.out[1]*6};
// a door with no model: the middle of the road-facing wall of the building at (or, for a point that is a sign or an address
// off the outline, nearest to) lat/lon
function gvpWallDoor(lat,lon,name,face){
  const [x,z]=LL(lat,lon),cen=b=>[b.pts.reduce((s,p)=>s+p[0],0)/b.pts.length,b.pts.reduce((s,p)=>s+p[1],0)/b.pts.length];
  const bo=name&&world.buildings.find(b=>b.name===name)||world.buildings.find(b=>x>=b.mnx&&x<=b.mxx&&z>=b.mnz&&z<=b.mxz&&pip(x,z,b.pts))||
    world.buildings.reduce((m,b)=>{const c=cen(b),d=Math.hypot(c[0]-x,c[1]-z);return d<40&&(!m||d<m.d)?{b,d}:m;},null)?.b;
  if(!bo)return null;
  const [cx,cz]=cen(bo);let f=null;
  for(let i=0;i<bo.pts.length;i++){const a=bo.pts[i],b=bo.pts[(i+1)%bo.pts.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<3)continue;
    const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;let nx=uz,nz=-ux;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}
    const n=!face&&nearestNode(mx+nx*6,mz+nz*6,5),d=face?Math.hypot(mx+nx*6-face[0],mz+nz*6-face[1]):(n?Math.hypot(n.x-mx,n.z-mz):1e9)-L*.3;
    if(!f||d<f.d)f={mx,mz,nx,nz,d,y:GY(mx,mz)};}
  if(!f)return null;
  return{node:null,x:f.mx+f.nx*.8,z:f.mz+f.nz*.8,out:[f.nx,f.nz],f};}
// the petrol station's shop front on the wall that faces the road: aluminium frame, glass panes either side, a glass double door
// whose right leaf swings open; the car stops on the forecourt in front of it
function gvpShopDoor(){
  if(GVP.shopDoor)return GVP.shopDoor;
  const d=gvpWallDoor(...GVP_SHOP,'Baltic Petroleum',LL(...GVP_CANOPY));if(!d)return null;
  const f=d.f,th=Math.atan2(f.nx,f.nz),lx=Math.cos(th),lz=-Math.sin(th),y=f.y;
  const alu=new THREE.MeshLambertMaterial({color:0xa9b0b5}),glass=new THREE.MeshLambertMaterial({color:0x4f6a7a});
  const front=new THREE.Group(),box=(w,h,dp,m,x,yy,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,dp),m);o.position.set(x,yy,z);front.add(o);return o;};
  box(4.4,2.75,.06,alu,0,1.375);
  for(const s of[-1,1])box(1.05,2.3,.08,glass,s*1.55,1.25);
  box(.86,2.2,.08,glass,-.45,1.15);
  const g=new THREE.Group(),leaf=new THREE.Mesh(new THREE.BoxGeometry(.86,2.2,.06),glass),bar=new THREE.Mesh(new THREE.BoxGeometry(.04,.6,.04),alu);
  leaf.position.set(-.43,1.15,0);bar.position.set(-.75,1.1,.06);g.add(leaf,bar);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(4.4,.72),new THREE.MeshBasicMaterial({map:canvasTex(512,84,c=>{c.fillStyle='#163f8c';c.fillRect(0,0,512,84);
    c.fillStyle='#fff';c.font='700 44px Barlow, "Segoe UI", sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('BALTIC PETROLEUM',256,44);})}));
  sg.position.set(0,3.2,.05);front.add(sg);
  // the dark doorway the right leaf uncovers when it swings out (the building has no inside, the wall would show)
  const hole=new THREE.Mesh(new THREE.PlaneGeometry(.86,2.2),new THREE.MeshBasicMaterial({color:0x101214}));hole.position.set(.45,1.15,.035);front.add(hole);
  front.position.set(f.mx+f.nx*.06,y,f.mz+f.nz*.06);front.rotation.y=th;
  g.position.set(f.mx+f.nx*.1+lx*.88,y,f.mz+f.nz*.1+lz*.88);g.rotation.y=th;
  worldGroup.add(front,g);
  // under the canopy: inBuilding counts its roof, but roof-only footprints have no walls to hit
  const stop={x:d.x+d.out[0]*5,z:d.z+d.out[1]*5};
  // the right leaf swings out where it can be seen, and he walks through its half of the doorway, not the fixed left leaf
  return GVP.shopDoor={node:g,x:d.x+lx*.45,z:d.z+lz*.45,out:d.out,hingeOpen:1.4,stop};}
// the station is a shop with its front and sign from the start, not a blank box; fuel canopies (building=roof) are not sheds to
// stack firewood by
{const bs=buildingSpec;buildingSpec=(w,pts,area)=>{const sp=bs(w,pts,area),t=w.tags;
  if(t.name==='Baltic Petroleum'){sp.sty=STY.shop;sp.windows=true;sp.wall=[.94,.94,.93];}
  if(t.building==='roof')sp.kind='commercial';return sp;};
  const sw0=startWorld;startWorld=function(...a){GVP.shopDoor=null;sw0(...a);gvpShopDoor();};}
// the mission's target: the ring, the beam, the HUD line and the map blip
function gvpTarget(x,z,lbl,name){
  GVP.tx=x;GVP.tz=z;mission.x=x;mission.z=z;$('#mLbl').textContent=GVP_S.title;$('#mTarget').textContent=lbl+' · '+name;
  const gy=GY(x,z);beam.visible=ring.visible=true;beam.position.set(x,gy+23,z);ring.position.set(x,gy+.15,z);}
function gvpNoTarget(){beam.visible=ring.visible=false;if(mission){mission.x=mission.z=NaN;}}
// the side of the car he gets in and out on: the one nearer where he is going
function gvpCarDoor(tx,tz){
  const c=player.car,fx=Math.sin(c.h),fz=Math.cos(c.h),a={x:c.x+fz*1.6,z:c.z-fx*1.6},b={x:c.x-fz*1.6,z:c.z+fx*1.6};
  return Math.hypot(a.x-tx,a.z-tz)<Math.hypot(b.x-tx,b.z-tz)?a:b;}
// ---- scenes: a list of steps run one after another, each done when it returns true
function gvpScene(steps,done){
  GVP.scene={steps,i:0,t:0,done};GVP.cine=true;document.body.classList.add('gvpCine');GV.busy=true;}
function gvpShow(x,z){GV.home();GV.on=true;Object.assign(GV.f,{x,z});mhApply(GV.look,GV_I);}
function gvpHide(){GV.on=false;GV.gait=0;}
// frame a stretch of his walk from the side, 4.5 m out: on the street side (nearer the car), unless that is inside a building
function gvpFrame(ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz)||1,mx=(ax+bx)/2,mz=(az+bz)/2,c=player.car||player;
  const sides=[1,-1].map(s=>({x:mx-dz/L*4.5*s,z:mz+dx/L*4.5*s})).sort((p,q)=>Math.hypot(p.x-c.x,p.z-c.z)-Math.hypot(q.x-c.x,q.z-c.z));
  GVP.cam=sides.find(p=>!world.inBuilding(p.x,p.z))||sides[0];}
// a door from outside, a little to one side
const gvpFrameDoor=d=>{GVP.cam={x:d.x+d.out[0]*4.5-d.out[1]*1.8,z:d.z+d.out[1]*4.5+d.out[0]*1.8};GVP.look={x:d.x,z:d.z};};
// his walks go round walls, fences and buildings: a leg that would cut through one becomes a grid search, pulled tight
function gvpLeg(a,b){
  const P=6,x0=Math.min(a.x,b.x)-P,z0=Math.min(a.z,b.z)-P,x1=Math.max(a.x,b.x)+P,z1=Math.max(a.z,b.z)+P,S=[];
  for(let i=Math.floor(x0/8);i<=Math.floor(x1/8);i++)for(let j=Math.floor(z0/8);j<=Math.floor(z1/8);j++)S.push(...(walls.get(i+','+j)||[]));
  for(const o of world.buildings)if(o.mxx>x0&&o.mnx<x1&&o.mxz>z0&&o.mnz<z1)o.pts.forEach((p,i)=>{const q=o.pts[(i+1)%o.pts.length];S.push([p[0],p[1],q[0],q[1]]);});
  const free=(x,z)=>!world.inBuilding(x,z)&&S.every(s=>{const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)>.3;});
  const see=(p,q)=>{const n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.2);for(let k=1;k<n;k++)if(!free(p.x+(q.x-p.x)*k/n,p.z+(q.z-p.z)*k/n))return false;return true;};
  if(see(a,b))return[b];
  const G=.4,W=Math.ceil((x1-x0)/G)+1,id=(x,z)=>Math.round((x-x0)/G)+Math.round((z-z0)/G)*W,pt=k=>({x:x0+(k%W)*G,z:z0+Math.floor(k/W)*G});
  const s=id(a.x,a.z),e=id(b.x,b.z),from=new Map([[s,-1]]),q=[s],ok=new Map();
  for(let h=0;h<q.length&&!from.has(e);h++){const c=pt(q[h]);
    for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const x=c.x+dx*G,z=c.z+dz*G;if(x<x0||x>x1||z<z0||z>z1)continue;
      const n=id(x,z);if(from.has(n))continue;if(n!==e){if(!ok.has(n))ok.set(n,free(x,z));if(!ok.get(n))continue;}from.set(n,q[h]);q.push(n);}}
  // ponytail: no way round within 6 m of the leg: he walks it straight
  if(!from.has(e))return[b];
  const pts=[b];for(let k=from.get(e);k!==s;k=from.get(k))pts.unshift(pt(k));
  const res=[];let p=a;
  for(let i=0;i<pts.length;){let j=pts.length-1;while(j>i&&!see(p,pts[j]))j--;res.push(pts[j]);p=pts[j];i=j+1;}
  return res;}
const gvpIn=(d,k)=>({x:d.x-d.out[0]*k,z:d.z-d.out[1]*k});
const GVP_STEP={
  show:(a)=>{gvpShow(a.x,a.z);GV.f.h=Math.atan2(a.tx-a.x,a.tz-a.z);if(a.door)gvpFrameDoor(a.door);else gvpFrame(a.x,a.z,a.tx,a.tz);return true;},
  // walk a path, quick enough to take no more than `max` seconds (a jog when it is long)
  go:(a,t,dt)=>{const f=GV.f;
    // keep: a step through a doorway, which the house's own wall would block
    if(t===0&&!a.keep){let p=f;a.path=a.path.flatMap(q=>{const r=gvpLeg(p,q);p=q;return r;});}
    if(t===0){let L=0,p=f;for(const q of a.path){L+=Math.hypot(q.x-p.x,q.z-p.z);p=q;}a.v=Math.min(3.6,Math.max(a.v||1.5,L/(a.max||6)));a.i=0;
      if(!a.keep)gvpFrame(f.x,f.z,a.path[a.path.length-1].x,a.path[a.path.length-1].z);}
    let step=a.v*dt;
    while(a.i<a.path.length){const q=a.path[a.i],dx=q.x-f.x,dz=q.z-f.z,d=Math.hypot(dx,dz);
      if(d<=step){f.x=q.x;f.z=q.z;step-=d;a.i++;continue;}
      f.h=Math.atan2(dx,dz);f.x+=dx/d*step;f.z+=dz/d*step;break;}
    if(a.i>=a.path.length){GV.gait=0;return true;}
    GV.gait=a.v>2.2?.75:.4;GV.ph+=dt*(a.v>2.2?9:6);return false;},
  face:(a)=>{GV.f.h=Math.atan2(a.x-GV.f.x,a.z-GV.f.z);return true;},
  // speech runs on while he walks; wait:true holds the scene until he has finished
  say:(a,t)=>{if(t===0)gvpSay(a.lines);return!a.wait||t>0&&gvpQuiet();},
  wait:(a,t)=>t>=a.s,
  hide:()=>{GVP.look={x:GV.f.x,z:GV.f.z};gvpHide();return true;},
  door:(a,t)=>{const d=a.d;if(!d||!d.node)return true;if(d.base==null)d.base=d.node.rotation.y;
    const k=Math.min(1,t/.45),e=k*k*(3-2*k);d.node.rotation.y=d.base+d.hingeOpen*(a.open?e:1-e);return k>=1;},
  frameDoor:(a)=>{gvpFrameDoor(a.d);return true;},
  // black for a moment, with a card saying how much later it is
  cut:(a,t)=>{fade(Math.min(1,t*3,Math.max(0,(a.s-t)*3)));const sub=$('#gvpSub');
    if(a.card&&t>.3&&t<a.s-.3&&!sub.classList.contains('on')){sub.textContent=a.card;sub.classList.add('on');}
    if(a.card&&t>a.s-.3)sub.classList.remove('on');
    if(t>=a.s){fade(0);if(a.card)sub.classList.remove('on');return true;}return false;},
  do:(a)=>{a.fn();return true;}};
// into a house: to the step, open, in, gone, shut. Out of one: open, out, shut behind him. Without a door, to the wall and gone.
const gvpEnter=(d,max)=>d?[{k:'go',path:[...(d.gate?[d.gate]:[]),{x:d.x,z:d.z}],max},{k:'door',d,open:true},{k:'go',path:[gvpIn(d,1.2)],max:1,keep:true},{k:'hide'},{k:'door',d,open:false}]:[];
const gvpExit=(d)=>d?[{k:'frameDoor',d},{k:'door',d,open:true},{k:'show',...gvpIn(d,1.2),tx:d.x,tz:d.z,door:d},{k:'go',path:[{x:d.x,z:d.z}],max:1,keep:true},{k:'door',d,open:false}]:[];
// from the door back to the car: out through the gate first
const gvpBack=(d,cd)=>[...(d&&d.gate?[d.gate]:[]),cd];
function gvpScenes(dt){
  const S=GVP.scene;if(!S)return;
  // the car waits and the player watches
  for(const k in KEY)KEY[k]=false;if(player.car)player.car.speed=0;
  for(;;){const a=S.steps[S.i];
    if(!GVP_STEP[a.k](a,S.t,dt)){S.t+=dt;return;}
    S.i++;S.t=0;dt=0;
    if(S.i>=S.steps.length){GVP.scene=null;GVP.cine=false;GVP.cam=null;GVP.look=null;document.body.classList.remove('gvpCine');S.done&&S.done();return;}}}
// ---- the beer run's end: he comes out, takes the six-pack from the car and carries it indoors
function gvpBeer(){
  const d=gvpHouse(),c=player.car;if(!c||!storyPts.gvidas)return;
  const cd=gvpCarDoor(d?d.x:storyPts.gvidas.px,d?d.z:storyPts.gvidas.pz);
  GVP.stage='beer';GV.carry=false;
  // standing out by his gate already: he walks over from there instead of coming out of the house he was not in
  const out=GV.on&&!GV.away&&GV.f;
  gvpScene(d?[...(out?[{k:'show',x:GV.f.x,z:GV.f.z,tx:cd.x,tz:cd.z},{k:'go',path:[cd],max:2}]:[...gvpExit(d),{k:'go',path:gvpBack(d,cd),max:2}]),{k:'do',fn:()=>{GV.carry=true;}},{k:'wait',s:.3},{k:'say',lines:GVP_LINES.beer},
      {k:'show',...(d.gate||cd),tx:d.x,tz:d.z,door:d},...gvpEnter(d,1.8)]
    :[{k:'show',...cd,tx:c.x,tz:c.z},{k:'do',fn:()=>{GV.carry=true;}},{k:'say',lines:GVP_LINES.beer,wait:true}],
    ()=>{GV.carry=false;GV.busy=false;GV.away=!!d;GVP.stage=null;});
}
// ---- the mission
function gvpStart(){
  fare=null;cargo=1;missionCool=0;GVP.busted=false;
  mission={kind:'story',gv:true,s:GVP_S,i:0,pax:true,time:0,x:NaN,z:NaN};
  const out=GV.on&&!GV.away,d=gvpHouse(),f=GV.home(),cd=gvpCarDoor(d?d.x:f.x,d?d.z:f.z);GVP.stage='board';
  // indoors: he comes out of his door and through the gate; already out by the gate (or no house model): he walks over from there
  const inside=d&&!out;
  gvpScene([...(inside?gvpExit(d):[{k:'show',x:f.x,z:f.z,tx:cd.x,tz:cd.z}]),{k:'go',path:inside?gvpBack(d,cd):[cd],max:4},{k:'hide'}],()=>{
    GV.away=false;GVP.stage='toPoker';const a=gvpAivTarget();gvpTarget(a.x,a.z,'Nuvežk Gvidą','Pas Aivarą');GVP.rideT=4;GVP.rideI=0;});
  $('#mLbl').textContent=GVP_S.title;$('#mTarget').textContent='Gvidas lipa į mašiną';
}
const gvpAivDoor=()=>gvpAiv()||gvpWallDoor(...GVP_AIVARAS);
const gvpAivTarget=()=>{const d=gvpAivDoor();return d?gvpKerb(d):gvpAt(...GVP_AIVARAS);};
function gvpArrive(){
  const c=player.car;
  if(GVP.stage==='toPoker'){
    const d=gvpAivDoor(),cd=gvpCarDoor(d.x,d.z);GVP.stage='poker';gvpNoTarget();GVP.lines.length=0;
    gvpScene([{k:'show',...cd,tx:d.x,tz:d.z},...gvpEnter(d,5),{k:'cut',s:2.4,card:'Po minutės…'},...gvpExit(d),
      {k:'say',lines:GVP_LINES.lost.slice(0,2)},{k:'go',path:gvpBack(d,cd),max:4.5,v:2.6},{k:'hide'}],()=>{
      GVP.stage='toShop';GVP.rideT=1.5;GVP.after=[GVP_LINES.lost[2]];const s=gvpShopDoor(),k=s?gvpKerb(s):gvpAt(...GVP_SHOP);gvpTarget(k.x,k.z,'Nuvežk parūkyt','Baltic Petroleum');});
  }else if(GVP.stage==='toShop'){
    const d=gvpShopDoor(),cd=gvpCarDoor(d.x,d.z);GVP.stage='shop';gvpNoTarget();
    gvpScene([{k:'show',...cd,tx:d.x,tz:d.z},...gvpEnter(d,4.5),{k:'cut',s:1.6},...gvpExit(d),{k:'go',path:[cd],max:3,v:3},{k:'hide'}],()=>{
      // he sits a while before it dawns on him
      GVP.stage='dawn';GVP.dawnT=5;$('#mTarget').textContent='Gvidas grįžo su cigaretėm';});
  }else if(GVP.stage==='toHome'){
    const d=gvpHouse(),f=GV.home(),tx=d?d.x:f.x,tz=d?d.z:f.z,cd=gvpCarDoor(tx,tz);GVP.stage='home';gvpNoTarget();
    gvpScene([{k:'show',...cd,tx,tz},{k:'face',x:c.x,z:c.z},{k:'say',lines:GVP_LINES.home,wait:1},{k:'wait',s:.6},
      ...(d?gvpEnter(d,5):[{k:'go',path:[{x:tx,z:tz}],max:5},{k:'face',x:storyPts.gvidas.px,z:storyPts.gvidas.pz}])],
      ()=>{GV.busy=false;GV.away=!!d;GVP.stage=null;endStory(true);});
  }
}
function gvpUpdate(dt){
  if(GVP.scene)return;
  const c=player.mode==='car'?player.car:null;
  if(GVP.stage==='dawn'){if((GVP.dawnT-=dt)<=0){GVP.stage='escape';GVP.escT=0;gvpSay(GVP_LINES.shop);addHeat(2.2-heat%1);}return;}
  if(GVP.stage==='escape'){
    // the chase lasts at least GVP_CHASE s: shaking them off or a respray before that only brings them back
    const left=GVP_CHASE-(GVP.escT+=dt),el=$('#mTarget'),txt=left>0?'Policija neatstoja · '+fmtTime(left):'Pabėk nuo policijos · Garažas irgi tinka';
    if(el.textContent!==txt)el.textContent=txt;
    if(left>0&&!GVP.busted){if(stars()<2){heat=2.2;showWanted();}return;}
    if(stars()>0)return;
    if(GVP.busted){toast(GVP_S.title+': nepavyko','Policija pagavo. Gvidas parėjo pėsčias.');gvpEnd();mission=null;missionCool=2;return;}
    const d=gvpHouse(),k=d?gvpKerb(d):storyPts.gvidas;GVP.stage='toHome';gvpTarget(k.x,k.z,'Parvežk Gvidą namo','Pas Gvidą');gvpSay(GVP_LINES.free);return;}
  // he brags on the way to the table; the line he had left goes after the shop door shuts
  if(GVP.stage==='toPoker'&&(GVP.rideT-=dt)<=0&&GVP.rideI<GVP_LINES.ride.length){gvpSay([GVP_LINES.ride[GVP.rideI++]]);GVP.rideT=9;}
  if(GVP.after&&(GVP.rideT-=dt)<=0){gvpSay(GVP.after);GVP.after=null;}
  if(!/^to/.test(GVP.stage))return;
  const d=Math.hypot(GVP.tx-player.x,GVP.tz-player.z);
  $('#mDist').textContent=d>=1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m';$('#mTime').textContent='';
  if(!c){if(d<30&&!GVP.told){GVP.told=true;toast('Gvidas laukia mašinoj','Grįžk prie vairo.');}return;}
  if(d<8&&Math.abs(c.speed)<2.5){GVP.told=false;gvpArrive();}
}
function gvpEnd(){
  if(GVP.scene){GVP.scene=null;document.body.classList.remove('gvpCine');fade(0);}
  GVP.cine=false;GVP.cam=null;GVP.look=null;GVP.stage=null;GVP.after=null;GVP.lines.length=0;GV.busy=false;GV.talk=false;GV.carry=false;gvpHide();
}
// ---- the police shout through the loudspeaker while one is close behind, a line every 6-10 s, never twice running
function gvpCops(dt){
  if(GVP.cine||!stars()||!gvpQuiet()||(GVP.copT=(GVP.copT??3)-dt)>0)return;
  if(!cops.some(c=>Math.hypot(c.x-player.x,c.z-player.z)<70))return;
  const L=GVP_LINES[stars()>=3?'cops3':stars()>=2?'cops2':'cops1'].filter(t=>t!==GVP.copLast),t=L[Math.random()*L.length|0];
  GVP.copLast=t;gvpSay([t],'cop');GVP.copT=6+Math.random()*4;}
// ---- hooks
{
  // Aivaras lives at Gintaro g. 18: the poker ring goes to his drive
  buildPoker=function(){
    if(poker)worldGroup.remove(poker.ring,poker.sp);poker=null;
    const k=gvpAivTarget(),n=gvpAiv()&&gvpAiv().stop||onRoad(k.x,k.z,2,120);if(!n)return;
    const r=ringOf(MARK_COL.poker,6);r.position.set(n.x,GY(n.x,n.z)+.3,n.z);worldGroup.add(r);
    poker={x:n.x,z:n.z,ring:r,sp:sign('Pokeris su Aivaru','poker',n.x,n.z,5)};};
  // a story errand done once is gone for good (the save keeps the count); Gvidas's beer run ends with his scene
  const marks0=placeStoryMarks;
  placeStoryMarks=function(){marks0();
    for(const m of storyMarks.filter(m=>m.s.id==='alus'&&storyRuns('alus'))){worldGroup.remove(m.ring,m.sp);storyMarks.splice(storyMarks.indexOf(m),1);}};
  const end0=endStory;
  endStory=function(done){const m=mission;end0(done);if(done&&m&&m.s&&m.s.id==='alus')gvpBeer();};
  const um0=updateMission;
  updateMission=function(dt){
    gvpTalk(dt);gvpCops(dt);
    // the story is built before the house models: once Aivaras's drive exists, the poker ring moves onto it
    if(poker&&gvpAiv()&&gvpAiv().stop&&(poker.x!==gvpAiv().stop.x||poker.z!==gvpAiv().stop.z))buildPoker();
    if(GVP.stage&&GVP.stage!=='beer'&&!(mission&&mission.gv))gvpEnd();// N, or the story ended it
    gvpScenes(dt);
    if(mission&&mission.gv){gvpUpdate(dt);return;}
    // after the beer run he texts, once (the save remembers); the ring at his house shows once his last text is in
    const free=!mission||mission.kind!=='story',p=storyPts.gvidas;
    if(!save.gvpText&&storyRuns('alus')&&!storyRuns('gvpoker')&&free&&!race&&!GVP.scene&&p&&(GVP.wait+=dt)>4){save.gvpText=1;store();GVP.ringT=gvpText();}
    if(save.gvpText&&!GVP.ring&&p&&GVP.ringT<0)GVP.ringT=0;
    if(GVP.ringT>=0&&!GVP.ring&&(GVP.ringT-=dt)<0){const k=(gvpHouse()&&gvpKerb(gvpHouse()))||p,r=ringOf(MARK_COL.story,6);r.position.set(k.x,GY(k.x,k.z)+.3,k.z);worldGroup.add(r);
      GVP.ring=r;GVP.rx=k.x;GVP.rz=k.z;GVP.sp=sign(GVP_S.title,'story',k.x,k.z,5);GVP.left=false;}
    if(GVP.ring){const dd=Math.hypot(GVP.rx-player.x,GVP.rz-player.z),on=free&&!race&&!storyRuns('gvpoker')&&!GVP.scene;
      GVP.ring.visible=GVP.sp.visible=on&&dd<600;if(dd>12)GVP.left=true;
      const c=player.mode==='car'?player.car:null;
      if(on&&GVP.left&&dd<7&&c&&Math.abs(c.speed)<3&&!GVP.stage){if(mission)mission=null;beam.visible=ring.visible=false;gvpStart();return;}}
    um0(dt);};
  const cam0=camFeel;
  camFeel=function(dt){cam0(dt);
    // the camera follows him, or holds on the door he is behind
    if(GVP.cine&&GVP.cam&&GV.f){const f=GV.on||!GVP.look?GV.f:GVP.look,gy=GY(f.x,f.z);camera.position.set(GVP.cam.x,Math.max(gy,GY(GVP.cam.x,GVP.cam.z))+2.2,GVP.cam.z);camera.lookAt(f.x,gy+1.3,f.z);}};
  const press0=press;
  press=function(code){if(GVP.cine&&code!=='KeyV')return;press0(code);};
  const toast0=toast;
  toast=function(big,small){if((big==='Policija sugavo'||big==='Mašina nutempta')&&GVP.stage==='escape')GVP.busted=true;return toast0(big,small);};
}
// ---- Gvidas reacts to the driving while he rides along. One line at a time, never over another of his lines, at most one every
// 6 s and the same kind every 20 s, so he comments rather than nags. The check runs before gvpUpdate, whose chase branch returns early.
const GVP_RIDE=new Set(['toPoker','toShop','escape','toHome']);
const GVR={t:0,last:{},sp:0,fastT:0,i:{}};
function gvpReact(k){
  // with the police on them he panics: the chase version of the line, and a little sooner after the last one
  const chase=stars()>0&&GVP_LINES[k+'_chase'];if(chase)k+='_chase';
  if(!GVP_RIDE.has(GVP.stage)||GVP.cine||player.mode!=='car'||GVR.t>0||pedClock-(GVR.last[k]??-1e9)<(chase?12:20)||!gvpQuiet())return false;
  const L=GVP_LINES[k],i=GVR.i[k]=((GVR.i[k]??-1)+1)%L.length;gvpSay([L[i]]);GVR.last[k]=pedClock;GVR.t=chase?4:6;return true;}
function gvpReactTick(dt){
  GVR.t=Math.max(0,GVR.t-dt);
  if(!GVP_RIDE.has(GVP.stage)||player.mode!=='car'||!(dt>0)){GVR.fastT=0;return;}
  const s=Math.abs(player.car.speed),acc=(s-GVR.sp)/dt;GVR.sp=s;
  GVR.fastT=s>23?GVR.fastT+dt:0;// 23 m/s = 83 km/h, held 2 s
  if(GVR.fastT>2)gvpReact('fast');
  if(acc<-11&&s>3)gvpReact('brake');}
{const ci0=carImpact,ro0=runOver,t0=toast,gu0=gvpUpdate;
  carImpact=function(c,n,closing){const r=ci0(c,n,closing);if(c===player.car&&closing>6)gvpReact('crash');return r;};
  runOver=function(p){const was=p.mode;ro0(p);if(was!=='down'&&p.mode==='down')gvpReact('ped');};
  toast=function(big,small){if(String(big).startsWith('Važiavai per raudoną'))gvpReact('redlight');return t0(big,small);};
  gvpUpdate=function(dt){gvpReactTick(dt);return gu0(dt);};}
