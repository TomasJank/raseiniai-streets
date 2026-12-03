// steps: node test_steps.mjs page.html [shotsDir]   (Metal; writes _steps.html beside itself; exits 1 on a failed check)
// Walks onto stoops, porches and steps across town with real key presses, a jump onto a raised test platform, people and cars
// near them, and the grass map around houses.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,shots]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_steps.html',h.replace(o,`{const pa=poseAt;window.__D=[];poseAt=function(i,look,x,z,...r){const v=pa.call(this,i,look,x,z,...r);__D[i]=[x,z,r[2]];return v;};}
window.__ev=s=>eval(s);`+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_steps.html',{timeout:300000});
await p.waitForFunction(()=>window.__ev&&__ev('world&&world.cars.length&&document.getElementById("loader").hidden'),null,{timeout:300000});
await p.waitForFunction(()=>__ev('worldGroup.children.filter(o=>o.isGroup&&o.name).every(o=>STP.baked.has(o))&&!STP.job'),null,{timeout:120000});
const ev=s=>p.evaluate(s=>__ev(s),s),wait=ms=>p.waitForTimeout(ms),K=p.keyboard;
let fails=0;
const check=async(name,fn)=>{let r;try{r=await fn();}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(r&&r.ok?'PASS':'FAIL',name,JSON.stringify(r));if(!r||!r.ok)fails++;};
const shot=async n=>{if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:`${shots}/${n}.jpg`,type:'jpeg',quality:82});}};
await ev(`$('#help').hidden=true;tod=13;weather.kind='clear';weather.amt=0;weather.want=0;weather.force=999;1`);
const reset=`if(player.mode==='car')enterExit();heat=0;while(cops.length)removeCop(cops[0]);fight.pDown=0;JUMP.air=false;JUMP.y=JUMP.vy=JUMP.pre=JUMP.land=0;`;
const place=(s,d)=>ev(`(()=>{${reset}const s=${JSON.stringify(s)};player.x=s.x+s.ox*${d};player.z=s.z+s.oz*${d};player.h=Math.atan2(-s.ox,-s.oz);player.speed=0;camH=player.h;snapCamera();})()`);
const state=`(()=>{const o=CHAR.list[PLAYER_I].o,g=GY(player.x,player.z)+world.surf.stpBase(player.x,player.z);return{x:player.x,z:player.z,lift:stpAt(player.x,player.z),feet:o.position.y-g,air:JUMP.air};})()`;

// stoops: two default door steps on each of Vilniaus, Maironio and Jurbarko g., the kit's described steps, and the entry of every
// model group with raised cells (church, station, municipality, shops, Gvidas's and Aivaras's houses, ...)
const S=await ev(`(()=>{const C=STP.C,free=(x,z)=>!world.inBuilding(x,z)&&!world.collide(x,z,.45).hit&&!stpCell(Math.floor(x/C),Math.floor(z/C))&&!inWater(x,z);
  const out=[],want={Vilniaus:2,Maironio:2,Jurbarko:2},kit=STP.n.kit;
  STP.boxes.forEach(([p,y],bi)=>{const c=[(p[0][0]+p[2][0])/2,(p[0][1]+p[2][1])/2],a=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2],e=[(p[2][0]+p[3][0])/2,(p[2][1]+p[3][1])/2];
    let ox=e[0]-a[0],oz=e[1]-a[1];const L=Math.hypot(ox,oz);ox/=L;oz/=L;for(let s=.6;s<=3;s+=.3)if(!free(c[0]+ox*s,c[1]+oz*s))return;
    if(y-stpG(c[0],c[1])<.2)return;const st=world.street(c[0],c[1])||'';
    if(bi<kit){out.push({tag:'kit steps '+st,x:c[0],z:c[1],ox,oz});return;}
    const k=Object.keys(want).find(k=>st.includes(k));if(!k||!want[k])return;want[k]--;out.push({tag:'door step '+st,x:c[0],z:c[1],ox,oz});});
  for(const G of worldGroup.children){if(!G.isGroup||!G.name)continue;const b=new THREE.Box3().setFromObject(G);let best=null;
    for(let i=Math.floor(b.min.x/C);i<=Math.floor(b.max.x/C);i++)for(let j=Math.floor(b.min.z/C);j<=Math.floor(b.max.z/C);j++){const r=stpCell(i,j);if(r<.1||r>.5)continue;
      for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){if(stpCell(i+di,j+dj))continue;const x=(i+.5)*C,z=(j+.5)*C;let ok=true;for(let s=1;s<=14&&ok;s++)ok=free(x+di*s*C,z+dj*s*C);if(!ok)continue;
        let n=0;for(let s=1;s<=6;s++)if(stpCell(i-di*s,j-dj*s)>.06)n++;if(!best||n>best.n)best={n,tag:'model '+G.name,x,z,ox:di,oz:dj};}}
    if(best&&best.n>=4)out.push(best);}
  return out;})()`);
console.log('sites',S.length,S.map(s=>s.tag).join('; '));

await check('layer built: default door steps, kit parts, every model group baked',async()=>{
  const r=await ev(`(()=>{let cells=0;for(const a of STP.T.values())for(const v of a)if(v)cells++;return{n:STP.n,cells,surf:!!world.surf.stp,groups:worldGroup.children.filter(o=>o.isGroup&&o.name).length}})()`);
  return{ok:r.n.def>4000&&r.n.kit>=3&&r.n.model>5000&&r.surf,...r};});

const walked=[];
await check('walks onto 10+ stoops, porches and steps: feet on the top, no frame rises more than 0.25 m',async()=>{
  const rows=[];
  for(const [k,s] of S.entries()){
    await place(s,2.6);await wait(800);
    await ev(`(()=>{const u=updateGrass;window.__fr=[];updateGrass=function(dt){u(dt);__fr.push(stpAt(player.x,player.z));};window.__ug=u;})()`);
    await K.down('KeyW');await wait(1000);await K.up('KeyW');await wait(600);
    const fr=await ev(`(()=>{updateGrass=__ug;return __fr;})()`),e=await ev(state),top=await ev(`stpAt(${e.x},${e.z})`),mid=fr.filter(t=>t>.03&&t<top-.03).length;
    let jump=0;for(let i=1;i<fr.length;i++)jump=Math.max(jump,fr[i]-fr[i-1]);
    rows.push({tag:s.tag,top:+top.toFixed(3),feet:+e.feet.toFixed(3),mid,jump:+jump.toFixed(3)});await shot('on_'+String(k).padStart(2,'0'));
    walked.push([s,e]);}
  const good=rows.filter(r=>r.top>.06&&Math.abs(r.feet-r.top)<.03);
  return{ok:good.length>=10&&good.length>=rows.length-1&&rows.every(r=>r.jump<.25),good:good.length,rows};});

await check('walking off a stoop puts him back on the ground',async()=>{
  const rows=[];for(const [s] of walked.slice(0,4)){await place(s,.1);await wait(500);await ev(`player.h+=Math.PI;camH=player.h;1`);
    await K.down('KeyW');await wait(900);await K.up('KeyW');await wait(500);const e=await ev(state);rows.push({lift:+e.lift.toFixed(3),feet:+e.feet.toFixed(3)});}
  return{ok:rows.every(r=>r.lift===0&&Math.abs(r.feet)<.02),rows};});

// a 0.8 m test platform on open lawn (written into the layer the way a model's cells are)
const T=await ev(`(()=>{let x,z,sd=9;const rnd=()=>(sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296;for(let k=0;k<20000;k++){x=rnd()*500-250;z=rnd()*500-250;let ok=true;
    for(let a=-6;a<=6&&ok;a+=.5)for(let c=-3;c<=3&&ok;c+=.5)ok=!world.inBuilding(x+a,z+c)&&!world.collide(x+a,z+c,.5).hit&&!stpCell(Math.floor((x+a)/.2),Math.floor((z+c)/.2))&&!inWater(x+a,z+c)&&Math.abs(GY(x+a,z+c)-GY(x,z))<.3;
    if(ok&&!world.cars.some(q=>Math.hypot(q.x-x,q.z-z)<14))break;}
  const y=GY(x,z)+world.surf.stpBase(x,z)+.8,pts=[[x,z-1.5],[x+3,z-1.5],[x+3,z+1.5],[x,z+1.5]];stpRaster(pts,y);stpEdges(Math.floor(x/.2)-1,Math.floor((x+3)/.2)+1,Math.floor((z-1.5)/.2)-1,Math.floor((z+1.5)/.2)+1);
  return{x,z,ox:-1,oz:0,top:.8};})()`);
await check('a 0.8 m edge stops him walking; a running jump lands him on top; walking off is a fall to the ground',async()=>{
  await place(T,3);await wait(600);await K.down('KeyW');await wait(1600);await K.up('KeyW');await wait(300);
  const walkIn=await ev(state);
  await place(T,4.5);await wait(600);await K.down('ShiftLeft');await K.down('KeyW');await wait(330);await K.press('Space');await wait(500);await K.up('KeyW');await K.up('ShiftLeft');await wait(500);
  const jumped=await ev(state);await shot('platform_on');
  await ev(`player.h+=Math.PI;camH=player.h;1`);await K.down('KeyW');const tr=[];for(let i=0;i<40;i++){await wait(20);tr.push(await ev(state));}await K.up('KeyW');await wait(500);
  const off=await ev(state),fell=tr.some(t=>t.air&&t.feet>.1&&t.lift===0);
  return{ok:walkIn.lift===0&&T.x-walkIn.x>.05&&jumped.lift>.7&&Math.abs(jumped.feet-jumped.lift)<.03&&fell&&off.lift===0&&Math.abs(off.feet)<.03,
    walkIn:{gap:+(T.x-walkIn.x).toFixed(2),lift:walkIn.lift},jumped:{lift:+jumped.lift.toFixed(3),feet:+jumped.feet.toFixed(3)},fell,off:{feet:+off.feet.toFixed(3)},trace:tr.map(t=>[+(t.x-T.x).toFixed(2),+t.feet.toFixed(2),+t.lift.toFixed(2),t.air?1:0])};});

await check('townsfolk: one standing on a stoop is drawn on its top; walkers sent across the test platform go round it',async()=>{
  const [s,e]=walked[0];
  const r=await ev(`(()=>{${reset}player.x=${e.x}+6;player.z=${e.z}+6;const q=peds.find(q=>q.mode!=='hide')||peds[0],i=peds.indexOf(q);q.mode='idle';q.timer=99;q.lead=null;q.grp=null;q.x=${e.x};q.z=${e.z};q.vx=q.vz=0;
    for(let f=0;f<5;f++)updatePeople(1/30);const d=__D[i];return{i,drawnLift:d?(CHAR.list[i]&&CHAR.use[i]?CHAR.list[i].o.position.y:GY(d[0],d[1])+world.surf(d[0],d[1]))-GY(d[0],d[1])-world.surf.stpBase(d[0],d[1]):null,top:stpAt(${e.x},${e.z}),mode:q.mode};})()`);
  const inside=await ev(`(()=>{const T=${JSON.stringify(T)};let n=0,s=0;const W=peds.filter(q=>q.mode!=='hide').slice(0,6);player.x=T.x+12;player.z=T.z;
    W.forEach((q,k)=>{q.mode='goto';q.then=null;q.lead=null;q.grp=null;q.x=T.x-4;q.z=T.z-1+k*.4;q.gx=T.x+6;q.gz=T.z-1+k*.4;q.tx=q.gx;q.tz=q.gz;});
    for(let f=0;f<240;f++){updatePeople(1/30);for(const q of W){s++;if(q.x>T.x+.15&&q.x<T.x+2.85&&Math.abs(q.z-T.z)<1.35)n++;}}return{samples:s,inside:n};})()`);
  return{ok:Math.abs(r.drawnLift-r.top)<.03&&r.top>.1&&inside.inside===0,stand:r,walkers:inside};});

await check('cars keep the old ground: a car over a stoop sits where it sat before',async()=>{
  const [s,e]=walked[0];
  return ev(`(()=>{const c=world.cars.find(c=>c.ai)||world.cars[0],sv=[c.x,c.z,c.h];c.x=${e.x};c.z=${e.z};syncCar(c);const y1=c.g.position.y;STP.car++;syncCar(c);STP.car--;const y0=c.g.position.y;[c.x,c.z,c.h]=sv;syncCar(c);
    return{ok:Math.abs(y1-y0)<1e-6,y1,y0,lift:stpAt(${e.x},${e.z})};})()`);});

await check('grass: blades take ground height only (none up the walls); a GRASS_MASK rectangle clears the grass under it, every step box is one',async()=>{
  return ev(`(()=>{if(!grass)buildGrass();const N=GR_PX,S=GR_S,buf=new Uint16Array(N*N*4),H=THREE.DataUtils.fromHalfFloat;let seed=5;const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const tex=(i,j,c)=>H(buf[(Math.min(N-1,Math.max(0,j))*N+Math.min(N-1,Math.max(0,i)))*4+c]);let blades=0,old=0,now=0,houses=0;
    for(let k=0;k<4000&&houses<8;k++){const x=(rnd()*2-1)*800,z=(rnd()*2-1)*800,b=world.inBuilding(x,z);if(!b||b===true||(b.mxx-b.mnx)*(b.mxz-b.mnz)>300)continue;houses++;
      const cx=(b.mnx+b.mxx)/2,cz=(b.mnz+b.mxz)/2;grassMap(cx,cz);renderer.readRenderTargetPixels(grass.rt,0,0,N,N,buf);
      for(let x=cx-16;x<cx+16;x+=.25)for(let z=cz-16;z<cz+16;z+=.25){const X=((x-cx)/S+.5)*N-.5,Y=((cz-z)/S+.5)*N-.5,i=Math.floor(X),j=Math.floor(Y),fx=X-i,fy=Y-j,
        w=[(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy],q=[[i,j],[i+1,j],[i,j+1],[i+1,j+1]];let g=0,y0=0,s=0,y1=0;
        q.forEach(([a,c],n)=>{const gg=tex(a,c,1),yy=tex(a,c,0);g+=w[n]*gg;y0+=w[n]*yy;if(gg>=.5){s+=w[n];y1+=w[n]*yy;}});if(g<.5)continue;blades++;
        const gy=GY(x,z);if(y0-gy>.5)old++;if(y1/s-gy>.5)now++;}}
    const prog=renderer.info.programs.some(p=>/stpgrass/.test(p.cacheKey));
    let x,z,a=0;const at=()=>{grassMap(x,z);renderer.readRenderTargetPixels(grass.rt,0,0,N,N,buf);return tex(N/2,N/2,1);};
    for(let k=0;k<5000&&a<.5;k++){x=rnd()*600-300;z=rnd()*600-300;if(!world.inBuilding(x,z)&&!world.ground(x,z))a=at();}
    GRASS_MASK.test=[[x,z,1,1,.3]];const c=at();delete GRASS_MASK.test;grassMap(player.x,player.z);
    return{ok:houses>=6&&old>100&&now===0&&prog&&a>.5&&c<.5&&GRASS_MASK.steps.length===STP.boxes.length,stepMasks:GRASS_MASK.steps.length,houses,blades,liftedOverHalfMetre:{linearRead:old,groundTexelsOnly:now},grassProgram:prog,lawnBox:[a,c]};})()`);});

await check('cost: layer lookup per call, bake per model, page errors',async()=>{
  const r=await ev(`(async()=>{const [s]=${JSON.stringify(walked[0]||[{x:0,z:0}])};let t=performance.now(),a=0;for(let k=0;k<1e5;k++)a+=world.surf(s.x+(k%50)*.02,s.z);const near=(performance.now()-t)*10;
    t=performance.now();for(let k=0;k<1e5;k++)a+=world.surf(5000+k*.01,5000);const far=(performance.now()-t)*10;
    const G=worldGroup.children.find(o=>o.name==='lmstation');STP.baked.delete(G);STP.job=null;const n=STP.n.model,tk=stpTick;let tiles=0,tile=0,bake=0;
    stpTick=()=>{};try{for(let done=false;!done;){t=performance.now();done=stpBake(G);const d=performance.now()-t;bake+=d;tile=Math.max(tile,d);if(!tiles&&STP.job)tiles=STP.job.t.length+STP.job.wait;if(!done)await new Promise(r=>setTimeout(r,2));}}finally{stpTick=tk;}STP.n.model=n;
    return{surfNs:{nearStoop:+near.toFixed(1),noStoop:+far.toFixed(1)},bakeStation:{ms:+bake.toFixed(1),tiles,worstTileMs:+tile.toFixed(2)}};})()`);
  // calls of the layer per frame in the street with townsfolk about (the time the layer adds is calls x its cost)
  await ev(`(()=>{const f=stpAt;window.__n=0;stpAt=(x,z)=>{__n++;return f(x,z);};window.__sa=f;const u=updateGrass;window.__ug2=u;window.__fc=0;updateGrass=function(dt){__fc++;return u(dt);};player.x=${(walked[3]||walked[0])[1].x};player.z=${(walked[3]||walked[0])[1].z};})()`);
  await wait(2000);const [calls,frames]=await ev(`(()=>{stpAt=__sa;updateGrass=__ug2;return[__n,__fc];})()`);
  r.perFrame={calls:Math.round(calls/frames),ms:+(calls/frames*r.surfNs.nearStoop/1e6).toFixed(3)};
  return{ok:errs.length===0&&r.surfNs.nearStoop<5000&&r.perFrame.ms<.5,...r,errs:errs.slice(0,3)};});

await b.close();fs.unlinkSync(dir+'_steps.html');
if(fails){console.log(fails+' failed');process.exit(1);}
console.log('all passed');
