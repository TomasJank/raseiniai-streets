// climb: node test_climb.mjs page.html [shotsDir]   (Metal; writes _climb.html beside itself; exits 1 on a failed check)
// Real key presses: Space beside a parked car climbs onto its roof, walking off the roof is a fall; Space at a 1.8 m test wall
// mantles onto it, walking along it stays up; Space at a real fence vaults it; Space at a low shed climbs onto its roof; a running
// jump into a 2 m ledge grabs it; Space in the open is still a plain jump.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,shots]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_climb.html',h.replace(o,'window.__ev=s=>eval(s);'+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_climb.html',{timeout:300000});
await p.waitForFunction(()=>window.__ev&&__ev('world&&world.cars.length&&document.getElementById("loader").hidden&&CHAR.ready&&CLB.clips'),null,{timeout:300000});
await p.waitForTimeout(2000);
const ev=s=>p.evaluate(s=>__ev(s),s),wait=ms=>p.waitForTimeout(ms),K=p.keyboard;
let fails=0;
const check=async(name,fn)=>{let r;try{r=await fn();}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(r&&r.ok?'PASS':'FAIL',name,JSON.stringify(r));if(!r||!r.ok)fails++;};
const shot=async n=>{if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:`${shots}/${n}.jpg`,type:'jpeg',quality:82});}};
await ev(`$('#help').hidden=true;tod=13;weather.kind='clear';weather.amt=0;weather.want=0;weather.force=999;1`);
// stand at x,z facing h; the far parked traffic stays where it is
const place=(x,z,h)=>ev(`(()=>{if(player.mode==='car')enterExit();heat=0;while(cops.length)removeCop(cops[0]);fight.pDown=0;clReset();
  Object.assign(JUMP,{air:false,y:0,vy:0,pre:0,land:0,feet:0});player.x=${x};player.z=${z};player.h=${h};player.speed=0;camH=player.h;snapCamera();CLB.lx=player.x;CLB.lz=player.z;})()`);
const state=`(()=>{const P=player,g=cbG(P.x,P.z);return{x:+P.x.toFixed(2),z:+P.z.toFixed(2),e:+CLB.e.toFixed(3),air:JUMP.air,y:+JUMP.y.toFixed(3),mv:!!CLB.mv,feet:+(g+CLB.e+JUMP.y).toFixed(3)}})()`;
const space=async()=>{await K.down('Space');await wait(60);await K.up('Space');};
const walkFor=async(ms,run)=>{if(run)await K.down('ShiftLeft');await K.down('KeyW');await wait(ms);await K.up('KeyW');if(run)await K.up('ShiftLeft');};
// an open spot: no building, collision, water or car within r, ground within .3 m of level
const OPEN=`const open=(x,z,r)=>{for(let a=-r;a<=r;a+=.5)for(let c=-r;c<=r;c+=.5){if(world.inBuilding(x+a,z+c)||world.collide(x+a,z+c,.5).hit||inWater(x+a,z+c)||Math.abs(GY(x+a,z+c)-GY(x,z))>.3)return false;
  const L=walls.get(Math.floor((x+a)/8)+','+Math.floor((z+c)/8))||[];if(L.some(s=>{const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x+a-s[0])*dx+(z+c-s[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x+a-s[0]-dx*t,z+c-s[1]-dz*t)<.6;}))return false;}
  return!world.cars.some(q=>Math.hypot(q.x-x,q.z-z)<r+3);};`;

// 1. a parked car with open ground beside it
const car=await ev(`(()=>{${OPEN}let best=null;for(const c of PARKED.cars){const rx=Math.cos(c.h),rz=-Math.sin(c.h);for(const s of[1,-1]){const x=c.x+rx*s*2.6,z=c.z+rz*s*2.6;
  if(Math.hypot(c.x-player.x,c.z-player.z)>600||!open(x,z,1)||CLB.pn(x,z).some(q=>q!==c&&Math.hypot(q.x-x,q.z-z)<3.2))continue;const d=Math.hypot(c.x-player.x,c.z-player.z);if(!best||d<best.d)best={d,x,z,h:Math.atan2(-rx*s,-rz*s),cx:c.x,cz:c.z,ch:c.h};}}return best;})()`);
await check('Space beside a parked car climbs onto its roof',async()=>{
  if(!car)return{ok:false,why:'no car'};
  await place(car.x+Math.sin(car.h),car.z+Math.cos(car.h),car.h);await wait(500);await shot('car_0');
  await space();await wait(250);await shot('car_1');await wait(250);await shot('car_2');await wait(1100);const s=await ev(state);await shot('car_3');
  const top=await ev(`clCarTop(CLB.pn(${s.x},${s.z}).find(q=>Math.hypot(q.x-(${car.cx}),q.z-(${car.cz}))<.01),${s.x},${s.z})`);
  return{ok:!s.mv&&!s.air&&s.e>1.1&&s.e<1.7&&top!==null&&Math.abs(s.feet-top)<.05,...s,roof:top&&+top.toFixed(3)};});
await check('walking off the car roof is a fall to the ground',async()=>{
  await ev(`player.h+=Math.PI;camH=player.h;1`);const tr=[];await K.down('KeyW');for(let i=0;i<30;i++){await wait(30);tr.push(await ev(state));}await K.up('KeyW');await wait(600);const s=await ev(state);await shot('car_off');
  return{ok:tr.some(t=>t.air&&t.y>.5)&&!s.air&&s.e===0&&Math.hypot(s.x-car.cx,s.z-car.cz)>1.2,end:s,fell:tr.filter(t=>t.air).length};});

// 2. a 1.8 m test wall (a box mesh in worldGroup, 4 x 0.5 m) on open ground
// the wall, the run-up and the walk off its end at least 1 m clear of any step in the surface he stands on (a road or pavement
// edge): a landing on one is the surface stepping under a falling body, not the climb; and no tree within 3 m (its canopy is in
// the climb's height field)
const wall=await ev(`(()=>{${OPEN}const P=player,clear=(x,z)=>{if(world.trees.some(t=>Math.hypot(Math.max(x-4-t[0],0,t[0]-x-7),Math.max(z-3-t[1],0,t[1]-z-2.5))<3))return false;const s0=world.surf(x,z);for(let a=-4;a<=7;a+=.25)for(let c=-3;c<=2.5;c+=.25)if(Math.abs(world.surf(x+a,z+c)-s0)>.03)return false;return true;};
  for(let k=0;k<4000;k++){const a=k*2.399,r=8+k*.25,x=P.x+Math.sin(a)*r,z=P.z+Math.cos(a)*r;if(!open(x,z,4)||!clear(x,z))continue;
  const g=GY(x,z),m=new THREE.Mesh(new THREE.BoxGeometry(4,1.8,.5),new THREE.MeshLambertMaterial({color:0x9a8f80}));m.position.set(x,g+.9,z);m.name='test_wall';worldGroup.add(m);m.updateMatrixWorld();
  return{x,z,g};}return null;})()`);
await check('Space at a 1.8 m wall mantles onto it; walking along stays up; off the end is a fall',async()=>{
  if(!wall)return{ok:false,why:'no spot'};
  await place(wall.x,wall.z-.75,0);await wait(400);await shot('wall_0');await space();await wait(300);await shot('wall_1');await wait(300);await shot('wall_2');await wait(1100);
  const on=await ev(state);await shot('wall_3');
  await ev(`player.h=Math.PI/2;camH=player.h;1`);const tr=[];await K.down('KeyW');for(let i=0;i<40;i++){await wait(30);tr.push(await ev(state));}await K.up('KeyW');await wait(700);
  const off=await ev(state);await shot('wall_off');
  const along=tr.filter(t=>t.x<wall.x+1.8);
  return{ok:Math.abs(on.feet-wall.g-1.8)<.06&&Math.abs(on.z-wall.z)<.25&&along.length>5&&along.every(t=>Math.abs(t.feet-wall.g-1.8)<.06)&&tr.some(t=>t.air)&&!off.air&&off.e===0,on,off};});

// 3. a real garden picket fence (no height in the collision data), open on both sides: Space vaults it
const fence=await ev(`(()=>{${OPEN}const P=player,L=(world.hedgeSegs||[]).filter(s=>s[4]===1.25&&Math.hypot(s[2]-s[0],s[3]-s[1])>1);
  L.sort((a,b)=>Math.hypot((a[0]+a[2])/2-P.x,(a[1]+a[3])/2-P.z)-Math.hypot((b[0]+b[2])/2-P.x,(b[1]+b[3])/2-P.z));
  for(const s of L.slice(0,600)){const mx=(s[0]+s[2])/2,mz=(s[1]+s[3])/2,l=Math.hypot(s[2]-s[0],s[3]-s[1]),nx=-(s[3]-s[1])/l,nz=(s[2]-s[0])/l;
    if(!open(mx+nx*1.8,mz+nz*1.8,.5)||!open(mx-nx*1.8,mz-nz*1.8,.5))continue;const y=cbG(mx+nx*1.2,mz+nz*1.2);clBake(mx,mz,y);
    if(clF(mx+nx*.3,mz+nz*.3)>y+.3||clF(mx-nx*.3,mz-nz*.3)>y+.3)continue;const t=clFence(mx,mz,-nx,-nz,y);if(t>.9&&t<1.7)return{x:mx+nx*1.1,z:mz+nz*1.1,h:Math.atan2(-nx,-nz),mx,mz,nx,nz,top:t,street:world.street(mx,mz)};}
  return null;})()`);
await check('Space at a fence vaults it and lands on the far side',async()=>{
  if(!fence)return{ok:false,why:'no fence'};
  await place(fence.x,fence.z,fence.h);await wait(400);await shot('fence_0');await space();await wait(200);await shot('fence_1');await wait(200);await shot('fence_2');await wait(800);
  const s=await ev(state);await shot('fence_3');const side=(s.x-fence.mx)*fence.nx+(s.z-fence.mz)*fence.nz;
  return{ok:side<-.4&&!s.air&&!s.mv&&s.e<.05,side:+side.toFixed(2),...s,fence};});

// 4. a low shed: a building no more than 2.4 m over the ground whose roof the field sees, approached square to its longest open edge
const shed=await ev(`(()=>{${OPEN}const P=player,B=world.buildings.filter(b=>Math.hypot(b.mnx-P.x,b.mnz-P.z)<900).sort((a,b)=>Math.hypot(a.mnx-P.x,a.mnz-P.z)-Math.hypot(b.mnx-P.x,b.mnz-P.z));
  for(const b of B){const p=b.pts;let g=1e9;for(const q of p)g=Math.min(g,GY(q[0],q[1]));if(b.top>2.5||b.top<1.6)continue;
    for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<3)continue;let nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l;
      const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;if(world.inBuilding(mx+nx*.3,mz+nz*.3)){nx=-nx;nz=-nz;}if(!open(mx+nx*1.5,mz+nz*1.5,.6))continue;
      const y=cbG(mx+nx*.7,mz+nz*.7);clBake(mx,mz,y);const t=clF(mx-nx*.6,mz-nz*.6);if(!(t-y>1.4&&t-y<2.2))continue;
      return{x:mx+nx*.7,z:mz+nz*.7,h:Math.atan2(-nx,-nz),mx,mz,nx,nz,roof:t-y,kind:b.kind,top:b.top,street:world.street(mx,mz)};}}return null;})()`);
await check('Space at a low shed climbs onto its roof',async()=>{
  if(!shed)return{ok:false,why:'no shed'};
  await place(shed.x,shed.z,shed.h);await wait(400);await shot('shed_0');await space();await wait(300);await shot('shed_1');await wait(300);await shot('shed_2');await wait(1300);
  const s=await ev(state);await shot('shed_3');const inside=await ev(`!!world.inBuilding(${s.x},${s.z})`);
  return{ok:inside&&s.e>1.4&&!s.air&&!s.mv,inside,...s,shed};});

// 5. a running jump into the side of the test wall from 3 m grabs the ledge (body lift + reach)
await check('a running jump at a wall grabs the ledge and climbs up',async()=>{
  await place(wall.x,wall.z-3.4,0);await wait(400);await K.down('ShiftLeft');await K.down('KeyW');await wait(220);await space();
  let grab=false;for(let i=0;i<30&&!grab;i++){await wait(20);grab=await ev('!!CLB.mv');}await K.up('KeyW');await K.up('ShiftLeft');await wait(1800);const s=await ev(state);
  return{ok:grab&&Math.abs(s.feet-wall.g-1.8)<.06,grab,...s};});

await check('Space in the open is a plain jump',async()=>{
  await place(wall.x+6,wall.z,0);await wait(400);await space();await wait(150);const s=await ev(state);await wait(600);const e=await ev(state);
  return{ok:s.air&&!s.mv&&!e.air&&e.e===0,mid:s,end:e};});

await check('a bake costs a few ms',async()=>{const r=await ev(`(()=>{const t=[];for(let i=0;i<6;i++){const a=performance.now();clBake(player.x+i*13,player.z,GY(player.x,player.z));t.push(performance.now()-a);}return t.map(v=>+v.toFixed(1));})()`);
  return{ok:Math.max(...r.slice(1))<25,ms:r};});
// stepped from here on: rAF stopped, frames at 1/60 s; per frame his body's hips, head and torso lean (pelvis to neck, toward the heading)
await ev(`window.__J=(()=>{window.requestAnimationFrame=()=>0;let vt=performance.now();
  const at=n=>{const e=MH.on[PLAYER_I],b=e&&e.bone[n];return b?b.getWorldPosition(new THREE.Vector3()).toArray():null;};
  const J={log:[],step(n,keys=[],stop){for(const k in KEY)KEY[k]=false;for(const k of keys)KEY[k]=true;
    for(let i=0;i<n;i++){vt+=1000/60;frame(vt);const P=player,m=CLB.mv,hip=at('pelvis'),nk=at('neck_01');
      J.log.push({hip,head:at('Head'),hands:[at('hand_l'),at('hand_r')],ht:m&&m.ht||null,hw:m&&m.hw||0,K:m&&m.K?m.K.length:0,lean:hip&&nk?Math.atan2((nk[0]-hip[0])*Math.sin(P.h)+(nk[2]-hip[2])*Math.cos(P.h),nk[1]-hip[1])*57.3:0,
        f:m?(m.t>m.ta?'pull':'hang'):JUMP.pre?'pre':JUMP.land||CLB.land?'land':JUMP.air?'air':''});
      if(stop&&stop())break;}
    for(const k in KEY)KEY[k]=false;return J.log.length;}};return J;})();1`);
const run=s=>ev(`(()=>{const J=__J,done=()=>!CLB.mv&&!JUMP.air&&!JUMP.pre&&!JUMP.land&&!CLB.land;${s}})()`);
const look=i=>ev(`(()=>{let n=0;while(MH.pl.indexOf(MH.player)!==${i}&&n++<5)press('KeyL');__J.step(30);return MH.pl.indexOf(MH.player);})()`);
// the largest one-frame jump (|p[i-1]-2p[i]+p[i+1]|, cm) of the hips and head over the frames of a climb, a take-off or a landing and
// the frames either side of one starting or ending (mid-air is left out: jump.js pushes a falling body out of a car's side)
const jumps=L=>{const r={hip:0,head:0};for(let i=1;i<L.length-1;i++){const f=[L[i-1].f,L[i].f,L[i+1].f];
  if(!f.some(x=>x&&x!=='air')&&f[0]===f[2])continue;
  for(const k of['hip','head']){const[a,b,c]=[L[i-1][k],L[i][k],L[i+1][k]];if(a&&b&&c)r[k]=Math.max(r[k],Math.hypot(...b.map((v,j)=>2*v-a[j]-c[j]))*100);}}
  return{hip:+r.hip.toFixed(1),head:+r.head.toFixed(1)};};
// a 0.55 m block (3 x 1.5 m) on open ground beside the wall: a step up (lower ones steps.js walks up)
const step=await ev(`(()=>{${OPEN}const P=player;for(let k=0;k<4000;k++){const a=k*2.399+1,r=14+k*.25,x=P.x+Math.sin(a)*r,z=P.z+Math.cos(a)*r;if(!open(x,z,4))continue;
  const g=GY(x,z),m=new THREE.Mesh(new THREE.BoxGeometry(3,.55,1.5),new THREE.MeshLambertMaterial({color:0x8a8f80}));m.position.set(x,g+.275,z+.75);m.name='test_step';worldGroup.add(m);m.updateMatrixWorld();
  return{x,z,g};}return null;})()`);
const moves={};
for(const[i,who]of[[0,'him'],[1,'her']]){
  if(await look(i)!==i){moves[who]=null;continue;}
  const M=moves[who]={};
  await place(wall.x,wall.z-.75,0);
  M.wall=JSON.parse(await run(`J.log=[];J.step(20);press('Space');J.step(240,[],done);J.step(30);const up=J.log.filter(q=>q.f==='pull').map(q=>q.lean);
    player.h=Math.PI/2;J.step(150,['KeyW'],()=>JUMP.land>0);J.step(40);return JSON.stringify({log:J.log,lean:Math.max(...up)});`));
  await place(car.x+Math.sin(car.h),car.z+Math.cos(car.h),car.h);
  M.car=JSON.parse(await run(`J.log=[];J.step(20);press('Space');J.step(240,[],done);J.step(30);J.step(200,['KeyW'],()=>CLB.e<.05&&JUMP.land>0);J.step(40);return JSON.stringify({log:J.log});`));
  if(fence){await place(fence.x,fence.z,fence.h);M.fence=JSON.parse(await run(`J.log=[];J.step(20);press('Space');J.step(240,[],done);J.step(40);return JSON.stringify({log:J.log});`));}
  await place(wall.x+6,wall.z,0);
  M.jump=JSON.parse(await run(`J.log=[];J.step(20);press('Space');J.step(120,[],()=>JUMP.land>0);J.step(40);return JSON.stringify({log:J.log});`));
  if(step){await place(step.x,step.z-1,0);M.step=JSON.parse(await run(`J.log=[];J.step(20);press('Space');J.step(120,[],done);J.step(30);return JSON.stringify({log:J.log,e:CLB.e});`));}
}
// limits from the fixed build (2026-12-01: hips 8-13 cm, head 9-15 cm where a run-up stops dead at the hang or a fall lands), v91 30-60 cm
await check('no one-frame jump of the hips or head as a climb, vault, jump or landing starts or ends',async()=>{
  const out={};let ok=true;
  for(const who in moves){if(!moves[who]){ok=false;out[who]='no look';continue;}
    for(const k in moves[who]){const j=out[who+'_'+k]=jumps(moves[who][k].log);if(j.hip>16||j.head>18)ok=false;}}
  return{ok,...out};});
await check('her torso leans over the edge as his does mid-climb',async()=>{
  const a=moves.him&&moves.him.wall.lean,c=moves.her&&moves.her.wall.lean;
  return{ok:a>30&&Math.abs(a-c)<6,him:a&&+a.toFixed(1),her:c&&+c.toFixed(1)};});
// high climbs: from the grab until the hips are over the edge both hands stay on it (wrists at the target over the top, cm)
await check('hands stay on the edge from the grab until the hips are over it',async()=>{
  const out={};let ok=true;
  for(const who in moves)for(const k of['wall','car']){const L=moves[who]&&moves[who][k].log.filter(q=>q.ht&&q.hw>.99);if(!L||!L.length){ok=false;out[who+'_'+k]='no grab';continue;}
    const d=Math.max(...L.flatMap(q=>q.hands.map((h,j)=>Math.hypot(...h.map((v,i)=>v-q.ht[j][i])))))*100;out[who+'_'+k]={frames:L.length,cm:+d.toFixed(1)};if(d>4)ok=false;}
  return{ok,...out};});
await check('a 0.55 m block is a step up: no hang, no clip leap, up in one go',async()=>{
  if(!step)return{ok:false,why:'no spot'};const out={};let ok=true;
  for(const who in moves){const M=moves[who]&&moves[who].step;if(!M){ok=false;continue;}
    const hang=M.log.filter(q=>q.f==='hang').length,K=Math.max(...M.log.map(q=>q.K));out[who]={hang,keys:K,e:+M.e.toFixed(3)};if(hang||K!==2||Math.abs(M.e-.55)>.05)ok=false;}
  return{ok,...out};});
// a garden well (props2's well_492: a stone ring under a little roof; collision a ring 1.9 m high) is walked round, never climbed:
// as her, walking at it from 8 sides for 3 s with Space every half second, she never comes inside the collision ring, never starts
// a climb and she never stands or hangs more than a step over the ground (CLB.e; Space's plain jump there is not counted) (v93: up
// through the roof onto it, pushed off by the ring, and the fall's ledge grab climbs again)
await check('a garden well is walked round: never inside it, never climbed',async()=>{
  const r=JSON.parse(await run(`const P=player,q=P2.sites.filter(q=>q.r.key==='well_492').sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0],R=q.col[0].r;
    let inside=9,climbs=0,rise=0,n=0,was=null;
    for(let k=0;k<8;k++){const a=k*Math.PI/4;P.x=q.x-Math.sin(a)*3;P.z=q.z-Math.cos(a)*3;P.h=camH=a;P.speed=0;clReset();Object.assign(JUMP,{air:false,y:0,vy:0,pre:0,land:0,feet:0});
      CLB.lx=P.x;CLB.lz=P.z;snapCamera();J.step(k?10:40);
      J.step(180,['KeyW'],()=>{if(++n%30===0)press('Space');if(CLB.mv&&CLB.mv!==was)climbs++;was=CLB.mv;
        inside=Math.min(inside,Math.hypot(P.x-q.x,P.z-q.z)-R);rise=Math.max(rise,CLB.e);});}
    return JSON.stringify({who:MH.pl.indexOf(MH.player),inside:+inside.toFixed(2),climbs,rise:+rise.toFixed(2)});`));
  return{ok:r.who===1&&r.inside>0&&!r.climbs&&r.rise<.6,...r};});
// standing on a parked car rests on its drawn top: dropped from 40 cm over the bonnet, roof and boot of four models (on the centre
// line, rays onto the body drawn there), the feet come to rest within 5 cm of it (v93: one roof-high box per car, 20 cm over a 206's bonnet)
await check('on a parked car the feet rest on its drawn bonnet, roof and boot',async()=>{
  for(let i=0;i<60&&!(await ev('CARS4.hi'));i++)await wait(1000);
  const r=JSON.parse(await run(`const P=player,out={},M=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});let ok=true;
    for(const k of['p206_2000','w210','v70','sprinter']){let c=null,bd=1e9;
      for(const q of PARKED.cars){const G=LOT_GEOS[q.k],d=Math.hypot(q.x-P.x,q.z-P.z);if(G&&G.cars4===k&&d<bd&&!world.inBuilding(q.x,q.z)&&!world.trees.some(t=>Math.hypot(t[0]-q.x,t[1]-q.z)<6)&&!PARKED.cars.some(o=>o!==q&&Math.hypot(o.x-q.x,o.z-q.z)<5)){bd=d;c=q;}}
      if(!c){ok=false;out[k]='no car';continue;}
      const F=CARS4.models[k],B=(F.hi||F).paint;if(!B.boundingBox)B.computeBoundingBox();const s=Math.sin(c.h),co=Math.cos(c.h),zf=B.boundingBox.max.z,zb=B.boundingBox.min.z;
      const m=new THREE.Mesh(F.hi?F.hi.lot:F.lot.paint,M);m.position.set(c.x,c.y,c.z);m.quaternion.copy(c.q);m.updateMatrixWorld(true);
      const top=(x,z)=>{const h=new THREE.Raycaster(new THREE.Vector3(x,c.y+8,z),new THREE.Vector3(0,-1,0)).intersectObject(m);return h.length?h[0].point.y:NaN;};
      for(const[n,u]of[['bonnet',zf-.45],['roof',(zf+zb)/2-.2],['boot',zb+.25]]){const x=c.x+s*u,z=c.z+co*u,t=top(x,z);
        P.x=x;P.z=z;P.h=camH=c.h+Math.PI/2;P.speed=0;clReset();Object.assign(JUMP,{air:false,y:0,vy:0,pre:0,land:0,feet:0});CLB.lx=x;CLB.lz=z;snapCamera();
        CLB.e=t+.4-cbG(x,z);J.step(90);const f=cbG(P.x,P.z)+CLB.e+JUMP.y,g=f-top(P.x,P.z);
        out[k+'_'+n]=+(g*100).toFixed(1);if(!(Math.abs(g)<=.05)||JUMP.air||CLB.mv)ok=false;}}
    return JSON.stringify({ok,...out});`));
  return r;});
// climbing onto a standing car (her; front, side and rear of a w210 and a v70, front and side of a 206: its hatch is too steep to
// find a landing on from every spot): walked 1 s into it, then Space, no joint of hers comes
// nearer the drawn body than the body's own radius round it less 3 cm (rays along the car's axes onto it; v93: legs through the nose)
await check('climbing onto a car: her body stays out of the bodywork',async()=>{
  await look(1);
  const r=JSON.parse(await run(`${OPEN}const P=player,M=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),RC=new THREE.Raycaster(),out={};let ok=true,spot=null;RC.far=8;
    for(let k=0;k<4000&&!spot;k++){const a=k*2.399+2,r=20+k*.25,x=P.x+Math.sin(a)*r,z=P.z+Math.cos(a)*r;if(open(x,z,6)&&!world.trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<9))spot=[x,z];}
    const PTS=[['pelvis',.13],['spine_03',.13],['hand_l',.035],['hand_r',.035],['calf_l',.065],['calf_r',.065],['foot_l',.06],['foot_r',.06],['thigh_l|calf_l',.08],['thigh_r|calf_r',.08],['calf_l|foot_l',.055],['calf_r|foot_r',.055]];
    const bp=(B,n)=>{const[a,b]=n.split('|'),v=B[a].getWorldPosition(new THREE.Vector3());return b?v.lerp(B[b].getWorldPosition(new THREE.Vector3()),.5):v;};
    for(const[key,sides]of[['p206_2000','fs'],['w210','fsr'],['v70','fsr']]){const F=CARS4.models[key],c=newCar(spot[0],spot[1],.7,0x8d9196,F);c.ai=null;if(F.hi)c.g.userData.body.children[0].geometry=F.hi.paint;syncCar(c);c.g.updateMatrixWorld(true);
      const b0=c.g.userData.body.children[0],mesh=new THREE.Mesh(b0.geometry,M);mesh.matrixAutoUpdate=false;mesh.matrixWorld.copy(b0.matrixWorld);
      const s=Math.sin(c.h),co=Math.cos(c.h),D=[[s,0,co],[-s,0,-co],[co,0,-s],[-co,0,s],[0,1,0],[0,-1,0]].map(v=>new THREE.Vector3(...v));
      const pen=(p,r)=>{const d=D.map(v=>{RC.set(p,v);const h=RC.intersectObject(mesh,false);return h.length?h[0].distance:Infinity;});return d.slice(0,5).every(x=>x<Infinity)?Math.min(...d.slice(0,5))+r:Math.max(0,r-Math.min(...d));};
      const B=b0.geometry.boundingBox||(b0.geometry.computeBoundingBox(),b0.geometry.boundingBox);
      for(const[side,u,w]of[['front',B.max.z+2,0],['side',(B.max.z+B.min.z)/2,B.max.x+2],['rear',B.min.z-2,0]].filter(q=>sides.includes(q[0][0]))){
        P.x=c.x+s*u+co*w;P.z=c.z+co*u-s*w;P.h=camH=Math.atan2(c.x-P.x,c.z-P.z);P.speed=0;clReset();Object.assign(JUMP,{air:false,y:0,vy:0,pre:0,land:0,feet:0});CLB.lx=P.x;CLB.lz=P.z;snapCamera();J.step(20);
        let worst=0,part='';const take=()=>{const e=MH.on[PLAYER_I];for(const[n,rr]of PTS){const v=pen(bp(e.bone,n),rr);if(v>worst){worst=v;part=n;}}};
        let wk=0;J.step(60,['KeyW'],()=>{if(++wk>30)take();});J.step(6);press('Space');const up=!!CLB.mv;
        for(let n=0;CLB.mv&&n<240;n++){J.step(1);take();}J.step(30);
        out[key+'_'+side]={cm:+(worst*100).toFixed(1),part,up,on:CLB.car===c};if(worst>.03||!up||CLB.car!==c)ok=false;}
      worldGroup.remove(c.g);world.cars.splice(world.cars.indexOf(c),1);}
    return JSON.stringify({ok,...out});`));
  return r;});
console.log('errors',JSON.stringify(errs.slice(0,6)));
await b.close();
if(errs.length)fails++;
if(fails){console.log('FAIL',fails);process.exit(1);}
console.log('PASS');
