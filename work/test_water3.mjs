// water3: node test_water3.mjs page.html   (exits 1 on a failed assertion; writes _water3.html beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get fight(){return fight},get cops(){return cops},get GY(){return GY},get scene(){return scene},
get w3Foot(){return w3Foot},get TREES(){return TREES},get PARKED(){return PARKED},get WATER2(){return WATER2},get water2List(){return water2List},get waterMat(){return waterMat},
inWater,water3At,get peds(){return peds},updatePeople,press,resetPed,startTalk,startTaxi,edgesNear,get fare(){return fare},get mission(){return mission},set mission(v){mission=v},get water3Depth(){return water3Depth},get walk(){return walk},get updateTraffic(){return updateTraffic},newCar,removeCop,pedTarget,KEY,pip,get SW(){return typeof SW!=='undefined'?SW:null},get w3D0(){return typeof w3D0!=='undefined'?w3D0:water3Depth}};`;
fs.writeFileSync(dir+'_water3.html',h.replace(o,api+o));
const g=JSON.parse(fs.readFileSync('/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/pipeline/geo/grpk.json','utf8'));
const box={x:2806,z:2784};
const pip=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const edge=(x,z,rs)=>{let d=1e9;for(const r of rs)for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}return d;};
const split=w=>{const parts=[];for(const r of w.rings){const host=parts.find(p=>pip(r[0][0],r[0][1],p.o));if(host)host.h.push(r);else parts.push({o:r,h:[]});}return parts;};
const pole=({o,h})=>{let b=null,bd=-1;const xs=o.map(q=>q[0]),zs=o.map(q=>q[1]);
  for(let x=Math.min(...xs);x<Math.max(...xs);x+=2)for(let z=Math.min(...zs);z<Math.max(...zs);z+=2)if(pip(x,z,o)&&!h.some(r=>pip(x,z,r))){const d=edge(x,z,[o,...h]);if(d>bd){bd=d;b=[x,z];}}return{p:b,d:bd};};
const inBox=w=>w.rings[0].some(q=>Math.abs(q[0])<box.x&&Math.abs(q[1])<box.z);
const named=g.water.filter(w=>w.VARDAS&&inBox(w)).map(w=>({name:w.VARDAS,...pole(split(w)[0])}));
const cen=r=>[r.reduce((s,q)=>s+q[0],0)/r.length,r.reduce((s,q)=>s+q[1],0)/r.length];
const islands=g.water.filter(w=>w.SHAPE_Area>=300&&inBox(w)).flatMap(w=>split(w).flatMap(p=>p.h.map(cen).filter(c=>p.h.some(r=>pip(c[0],c[1],r)))));
const centre=g.water.find(w=>w.VARDAS==='Raseinių II tvenkinys');const II=split(centre)[0];
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:900,height:600}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_water3.html');
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:120000});await p.waitForTimeout(1500);
await p.evaluate(()=>{document.getElementById('loader').hidden=false;});
let fails=0;
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(r&&r.ok?'PASS':'FAIL',name,JSON.stringify(r));if(!r||!r.ok)fails++;return r;};

await check('named ponds are water at their middle',([pts])=>{const bad=pts.filter(q=>!__t.inWater(q.p[0],q.p[1]));return{ok:pts.length>=6&&!bad.length,n:pts.length,bad:bad.map(q=>q.name)};},[named]);
await check('second centre pond: middle is water, its island is not',([m,ic])=>{const isl=__t.inWater(ic[0],ic[1]);return{ok:__t.inWater(m[0],m[1])&&!isl,middleWater:__t.inWater(m[0],m[1]),island:isl};},[pole(II).p,cen(II.h[0])]);
await check('every island of every pond over 300 m2 is dry land',([c])=>{const bad=c.filter(q=>__t.inWater(q[0],q[1]));return{ok:c.length>=2&&!bad.length,islands:c.length,wet:bad.length};},[islands]);
await check('pond count',()=>{const W=__t.world;return{ok:W.w3.length>=250&&W.water.length===W.ponds.length,bodies:W.w3.length,water:W.water.length,ponds:W.ponds.length,streams:W.waterLines.length};});
await check('no tree, parked car or other car stands in water',()=>{const W=__t.world,iw=__t.inWater;let trees=0,inst=0;
  for(const t of W.treeData)if(iw(t[0],t[1]))trees++;
  for(const t of __t.TREES){const m=t.Tk,a=m.instanceMatrix.array;for(let i=0;i<m.count;i++)if(iw(a[i*16+12],a[i*16+14]))inst++;}
  const parked=__t.PARKED.cars.filter(c=>iw(c.x,c.z)).length,cars=W.cars.filter(c=>iw(c.x,c.z)).length;
  return{ok:W.treeData.length>1000&&!trees&&!inst&&!parked&&!cars,trees,inst,parked,cars,treeCount:W.treeData.length};});
await check('no pavement walking target lies in water',()=>{const W=__t.world;let n=0,bad=0;
  for(const e of W.edges){if(e.cls>2)continue;for(const side of[-1,1])for(const t of[0,.25,.5,.75,1]){n++;const q=__t.pedTarget({e,t,side,lane:0,avo:0});if(__t.inWater(q[0],q[1]))bad++;}}
  return{ok:n>1000&&!bad,checked:n,bad};});
await check('one matte material, no mirror plane',()=>{const S=__t.scene;let water=0,other=0,mirror=0;
  S.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(m&&m.uniforms&&(m.uniforms.mirrorSampler||m.uniforms.reflectionSampler))mirror++;if(m===__t.waterMat)water++;});
  return{ok:water>=1&&!mirror&&!__t.WATER2.planes&&!__t.water2List.length,waterMeshes:water,mirror,planes:__t.WATER2.planes,water2:__t.water2List.length};});
await check('on foot: a wade, then swimming past the shallow band; never the old drowning',([from,to])=>{
  const T=__t,P=T.player;T.fight.pDown=0;P.mode='foot';P.car=null;P.x=from[0];P.z=from[1];P.h=Math.atan2(to[0]-from[0],to[1]-from[1]);T.KEY.KeyW=true;
  let trig=null,drown=false;for(let i=0;i<300&&!trig;i++){T.walk(.05);if(T.w3Foot)drown=true;if(T.SW.swim)trig={bank:+T.w3D0(P.x,P.z).toFixed(2)};}
  for(let i=0;i<60;i++){T.walk(.05);if(T.w3Foot)drown=true;}
  T.KEY.KeyW=false;return{ok:!!trig&&!drown&&T.SW.swim&&trig.bank>1.5&&trig.bank<3,trig,drown};},
  (()=>{const o=split(g.water.find(w=>w.VARDAS==='Raseinių III tvenkinys'))[0],q=pole(split(g.water.find(w=>w.VARDAS==='Raseinių III tvenkinys'))[0]).p;
    let v=o.o[0],bd=1e9;for(const r of o.o){const d=Math.hypot(r[0]-q[0],r[1]-q[1]);if(d<bd){bd=d;v=r;}}
    const u=[(q[0]-v[0])/bd,(q[1]-v[1])/bd];return[[v[0]-u[0]*4,v[1]-u[1]*4],q];})());
await check('on foot: placed in deep water he swims; spent and far from the bank he goes under and wakes on dry land nearby',([m])=>{
  const T=__t,P=T.player;T.fight.pDown=0;P.mode='foot';P.car=null;P.x=m[0];P.z=m[1];for(let i=0;i<4;i++)T.walk(.05);const swim=T.SW.swim,early=!!T.w3Foot;
  T.SW.st=0;T.SW.ex=30;T.walk(.05);let seen=!!T.w3Foot,t=0;for(;t<300&&T.w3Foot;t++)T.walk(.05);
  const d=Math.hypot(P.x-m[0],P.z-m[1]);
  return{ok:swim&&!early&&seen&&!T.inWater(P.x,P.z)&&d<80&&t<300,swim,seen,secs:+(t*.05).toFixed(2),dist:+d.toFixed(1)};},[named.find(q=>/Raseinių I /.test(q.name)).p]);
await check('a traffic car placed in water sinks to the bottom, then is put back on a street',([m])=>{
  const T=__t,W=T.world,c=W.cars.find(q=>q.ai&&q!==T.player.car),n=W.cars.length;c.x=m[0];c.z=m[1];c.speed=9;let sunk=false,low=0;
  for(let i=0;i<240;i++){T.updateTraffic(.05);if(c.sw){sunk=true;low=Math.max(low,c.sw.lv-c.g.position.y);}}
  const rest=c.sw&&c.sw.rest>0;c.sw.rt=241;T.updateTraffic(.05);
  const away=Math.hypot(c.x-m[0],c.z-m[1]);
  return{ok:sunk&&rest&&low>1.5&&!c.sw&&!c.sunk&&!!c.ai&&!T.inWater(c.x,c.z)&&away>100&&W.cars.length===n,sunk,rest,drop:+low.toFixed(2),away:Math.round(away),cars:[n,W.cars.length]};},[named.find(q=>/Raseinių I /.test(q.name)).p]);
await check('a police car placed in water sinks and leaves the chase at once',([m])=>{
  const T=__t,W=T.world,c=T.newCar(m[0],m[1],0,0xcfd2d3);c.cop=true;T.cops.push(c);const n=W.cars.length;
  for(let i=0;i<4;i++)T.updateTraffic(.05);const left=!T.cops.includes(c);for(let i=0;i<200;i++)T.updateTraffic(.05);c.sw.rt=241;T.updateTraffic(.05);
  return{ok:left&&!W.cars.includes(c)&&W.cars.length===n-1,left,cars:[n,W.cars.length]};},[named.find(q=>/Raseinių I /.test(q.name)).p]);
await check('a car left in water by the player goes under and is removed later',([m])=>{
  const T=__t,W=T.world,c=T.newCar(m[0],m[1],0,0x24406e),n=W.cars.length;let under=false;
  for(let i=0;i<240;i++){T.updateTraffic(.05);if(c.sw&&c.sw.under)under=true;}c.sw.rt=241;T.updateTraffic(.05);
  return{ok:under&&!W.cars.includes(c)&&W.cars.length===n-1,under};},[named.find(q=>/Raseinių I /.test(q.name)).p]);
// people beside a pond, moved by something other than their walking target: 7 walkers on the bank pavement and the horn, a punch,
// a chat on the pavement point nearest the water; 8 s at 30 fps, nobody's spot in water on any frame
await check('nobody on foot ends up in a pond: horn, punch and a chat beside ponds 200 and 261',([spots])=>{
  const T=__t,P=T.player,W=T.world,iw=T.inWater,out={};let ok=true;
  for(const [id,sx,sz] of spots)for(const how of['horn','punch','talk']){
    for(const q of T.peds){q.mode='hide';q.lead=null;q.grp=null;q.hp=null;}T.fight.victims=[];T.fight.pDown=0;P.hp=5;P.mode='foot';P.car=null;P.speed=0;
    let W0=null;for(let r=.25;r<20&&!W0;r+=.25)for(let a=0;a<64;a++){const x=sx+Math.cos(a*Math.PI/32)*r,z=sz+Math.sin(a*Math.PI/32)*r;if(T.water3At(x,z)){W0=[x,z,r];break;}}
    const ux=(W0[0]-sx)/W0[2],uz=(W0[1]-sz)/W0[2];let best=null,bd=1e9;
    for(const e of T.edgesNear(sx,sz)){const A=W.graph.get(e.a),B=W.graph.get(e.b),L=Math.hypot(B.x-A.x,B.z-A.z);
      for(let t=0;t<=1;t+=Math.min(1,.5/L))for(const side of[-1,1]){const q=T.pedTarget({e,t,side,lane:0,avo:0}),d=Math.hypot(q[0]-sx,q[1]-sz);if(d<bd){bd=d;best={e,t,side,L};}}}
    const free=()=>T.peds.find(q=>q.mode==='hide'&&!q.mine),mem=[];
    for(let i=-3;i<=3;i++){const q=free();T.resetPed(q);Object.assign(q,{e:best.e,t:Math.max(0,Math.min(1,best.t+i*2.5/best.L)),side:best.side,dir:i&1?1:-1,mode:'walk',hp:null,ko:0,mine:1});
      const v=T.pedTarget(q);q.x=q.sx=v[0];q.z=q.sz=v[1];mem.push(q);}
    const step=n=>{for(let i=0;i<n;i++){T.updatePeople(1/30);for(const q of T.peds)if(q.mode!=='hide'&&iw(q.x,q.z))bad.push([q.mode,+q.x.toFixed(2),+q.z.toFixed(2)]);}},bad=[];
    let did;
    if(how==='horn'){P.x=sx-ux*5;P.z=sz-uz*5;P.h=Math.atan2(ux,uz);step(15);T.KEY.KeyQ=true;step(1);T.KEY.KeyQ=false;did=mem.filter(q=>q.mode==='flee').length;step(224);}
    else if(how==='punch'){P.x=sx-ux*2.2;P.z=sz-uz*2.2;P.h=Math.atan2(ux,uz);const v=free();T.resetPed(v);
      Object.assign(v,{x:P.x+ux*.9,z:P.z+uz*.9,h:P.h+Math.PI,mode:'idle',timer:999,hp:null,ko:0,mine:1,seen:1e9});v.sx=v.x;v.sz=v.z;step(2);T.press('KeyX');step(1);did=v.mode;step(237);}
    else{P.x=sx-ux*12;P.z=sz-uz*12;const m=mem.slice(0,3);for(const q of mem.slice(3))q.mode='hide';T.startTalk(m,sx,sz);did=m.filter(q=>iw(q.tx,q.tz)).length;bad.push(...Array(did).fill('spot'));step(240);}
    for(const q of T.peds)q.mine=0;
    out[id+'_'+how]={provoked:did,wetFrames:bad.length,first:bad[0]};if(bad.length||how==='horn'&&!did||how==='punch'&&did==='idle')ok=false;}
  for(const q of T.peds)q.mode='hide';
  return{ok,...out};},[[['pond200',182.15,-1457.46],['pond261',657.98,125.62]]]);
await check('no taxi fare waits in a pond: every kerb spot startTaxi could pick in water is fed to it first',()=>{
  const T=__t,W=T.world,G=W.graph,P=T.player,E=W.edges.filter(e=>e.cls<=1),R=Math.random,wet=[];
  E.forEach((e,i)=>{const A=G.get(e.a),B=G.get(e.b);if(!A||!B)return;const dx=B.x-A.x,dz=B.z-A.z,L=Math.hypot(dx,dz);if(L<12)return;
    const mx=(A.x+B.x)/2,mz=(A.z+B.z)/2,off=e.w/2+1.6;for(const s of[1,-1])if(T.inWater(mx-dz/L*off*s,mz+dx/L*off*s))wet.push([i,s,mx,mz]);});
  const got=[];for(const [i,s,mx,mz] of wet){P.x=mx+300;P.z=mz;const q=[(i+.5)/E.length,s>0?.25:.75];Math.random=()=>q.length?q.shift():R();
    try{T.startTaxi();}finally{Math.random=R;}const f=T.fare;got.push(f&&T.inWater(f.x,f.z)?[+f.x.toFixed(1),+f.z.toFixed(1)]:0);}
  T.mission=null;const inW=got.filter(Boolean);return{ok:wet.length>0&&!inW.length,candidates:wet.length,fareInWater:inW};});
await check('no console errors',()=>({ok:true}));
if(errs.length){console.log('FAIL console errors',errs.slice(0,4));fails++;}
await b.close();fs.unlinkSync(dir+'_water3.html');console.log(fails?'FAILED '+fails:'PASS');process.exit(fails?1:0);
