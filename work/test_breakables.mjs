// breakables checks: node test_breakables.mjs page.html [shotsDir]
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,shotDir]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_breakables.html',h.replace(o,'window.__e=s=>eval(s);'+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const load=async(opt)=>{const p=await b.newPage(Object.assign({viewport:{width:960,height:540}},opt));
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
  await p.goto('file://'+dir+'_breakables.html',{timeout:300000});
  await p.waitForFunction(()=>window.__e&&__e('world')&&__e('world.cars.length'),null,{timeout:300000});await p.waitForTimeout(3000);
  return{p,errs};};
const {p,errs}=await load();
await p.keyboard.press('KeyH');await p.keyboard.press('KeyW');await p.waitForTimeout(1500);
const fails=[];
const check=async(name,fn,arg)=>{let r;try{r=await p.evaluate(fn,arg);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);return r;};
// page helpers, evaluated inside the game's closure
await p.evaluate(()=>__e(`window.__B={
  near(P,R){const s=P.w,mx=(s[0]+s[2])/2,mz=(s[1]+s[3])/2;return BK.p.filter(Q=>bkSeg(mx,mz,Q.w)[0]<R);},
  // a piece of this kind with 7 m of open ground straight out on one side and 6 m on the other
  spot(kind,avoid,back){
    for(const P of BK.p){if(P.kind!==kind||P.down||(!P.vq.length&&!P.vi.length)||P.L<1||__B.near(P,3.2).length<(back?4:2))continue;const s=P.w,ux=(s[2]-s[0])/P.L,uz=(s[3]-s[1])/P.L,mx=(s[0]+s[2])/2,mz=(s[1]+s[3])/2;
      if(avoid.some(a=>Math.hypot(a[0]-mx,a[1]-mz)<40))continue;
      if(Math.abs(GY(mx+uz*6,mz-ux*6)-GY(mx-uz*6,mz+ux*6))>.8)continue;
      const line=__B.near(P,4);for(const Q of line)bkWallOut(Q.w);
      let best=null;
      for(const sd of[1,-1]){const nx=-uz*sd,nz=ux*sd;let ok=true;
        for(let d=back?-back:1.5;d<=7&&ok;d+=.5)for(const o of[-.7,0,.7]){const x=mx+nx*d+ux*o,z=mz+nz*d+uz*o;
          if(world.inBuilding(x,z)||(typeof water3At==='function'&&water3At(x,z))||collideCar0(x,z,1.15,null).hit){ok=false;break;}}
        if(ok&&!BK.it.some(i=>Math.hypot(i.x-mx,i.z-mz)<6)&&![...parkedNear(mx,mz),...world.cars].some(c=>c!==player.car&&Math.hypot(c.x-mx,c.z-mz)<8)){best={P,mx,mz,nx,nz,ux,uz};break;}}
      for(const Q of line)bkWallIn(Q.w);if(best)return best;}
    return null;},
  place(S,D,v){const c=player.car;c.x=S.mx+S.nx*D;c.z=S.mz+S.nz*D;c.h=c.trav=Math.atan2(-S.nx,-S.nz);c.speed=v;c.pvx=c.pvz=0;c.pspin=0;c.hp=1;syncCar(c);player.x=c.x;player.z=c.z;player.h=c.h;
    for(const o of world.cars)if(o!==c&&Math.hypot(o.x-S.mx,o.z-S.mz)<25){o.x+=60;o.z+=60;}
    for(const q of peds)if(Math.hypot(q.x-S.mx,q.z-S.mz)<35&&q!==__B.wit)q.mode='hide';
    {const y=GY(S.mx,S.mz);window.__cam=[[S.mx+S.ux*3.5-S.nx*7,y+1.9,S.mz+S.uz*3.5-S.nz*7],[S.mx+S.nx*.5,y+.6,S.mz+S.nz*.5]];}
    window.__log=[];window.__fx=[];const L=()=>{if(!window.__log)return;__log.push([(c.x-S.mx)*S.nx+(c.z-S.mz)*S.nz,c.speed]);requestAnimationFrame(L);};L();},
  state(S){const line=__B.near(S.P,8),down=line.filter(Q=>Q.down);return{down:down.length,len:+down.reduce((a,Q)=>a+Q.L,0).toFixed(2),
    gridOut:down.every(Q=>!(walls.get(bkCell(Q.w[0],Q.w[1]))||[]).includes(Q.w)),deb:BK.d.filter(d=>d.st&&down.includes(d.o)).length};}
};
{const f=bkFence;bkFence=function(P,c,v,px,pz){const a=c.speed;f(P,c,v,px,pz);(window.__fx||[]).push({kind:P.kind,v:+v.toFixed(2),a:+a.toFixed(2),b:+c.speed.toFixed(2)});};}
{const g=gfxRender;gfxRender=function(){const C=window.__cam;if(C){camera.position.set(...C[0]);camera.lookAt(...C[1]);camera.updateMatrixWorld();}return g.apply(this,arguments);};}
{const a=addHeat;addHeat=function(v){(window.__wl||(window.__wl=[])).push('heat'+v);return a.apply(this,arguments);};}
{const r=reactSay;reactSay=function(q,k){const o=r.apply(this,arguments);(window.__wl||(window.__wl=[])).push(k+':'+(o?o.t:''));return o;};}
{const f=cxPlay;cxPlay=function(t){(window.__snd||(window.__snd=[])).push(t);return f.apply(this,arguments);};}`));

const runs={},seq='picket40';if(shotDir)fs.mkdirSync(shotDir,{recursive:true});
const drive=async(kind,kmh,tag,coast)=>{
  await p.evaluate(([v,D])=>{__e('bkReset()');__B.place(__S,D,v);},[kmh/3.6,coast?2.6:4.6]);
  const shot=async n=>{if(shotDir&&tag)await p.screenshot({path:`${shotDir}/${tag}_${n}.jpg`,quality:80});};
  await p.waitForTimeout(150);await shot('a');
  await p.keyboard.down('KeyW');const t0=Date.now();let f=0;
  while(Date.now()-t0<2500){if(seq===tag)await shot('seq'+String(f++).padStart(2,'0'));else await p.waitForTimeout(100);if(await p.evaluate(()=>{const l=__log;return l.length&&l[l.length-1][0]<-4;}))break;}
  await p.keyboard.up('KeyW');
  if(seq===tag)for(let i=0;i<6;i++)await shot('seq'+String(f++).padStart(2,'0'));
  await p.evaluate(()=>{const c=__e('player.car');c.speed=0;});await p.waitForTimeout(2600);await shot('b');
  return p.evaluate(()=>{const l=__log;window.__log=null;const st=__B.state(__S),S=__S,line=__B.near(S.P,8).filter(Q=>Q.down),
    deb=__e('BK.d').filter(d=>d.st&&line.includes(d.o)),un=deb.filter(d=>d.st===1).map(d=>[+d.v.length().toFixed(2),+d.p.y.toFixed(2),+(__e('GY')(d.p.x,d.p.z)+__e('world').surf(d.p.x,d.p.z)+d.lo).toFixed(2),+d.q.angleTo(d.fl).toFixed(2)]),settled=deb.every(d=>d.st===3||d.st===2&&Math.abs(d.p.y-__e('GY')(d.p.x,d.p.z)-__e('world').surf(d.p.x,d.p.z)-d.lo)<.06),
    gap=line.every(Q=>{const h=__e('collideCar0')((Q.w[0]+Q.w[2])/2,(Q.w[1]+Q.w[3])/2,.32,null).hit;return!h||!line.some(R=>R.w===h.prop);});
    return{fx:__fx,crossed:l[l.length-1][0]<-3,dEnd:+l[l.length-1][0].toFixed(2),...st,settled,un,gap,snd:(window.__snd||[]).splice(0)};});};
const spots={};const avoid=[];
for(const k of['slat','panel','mesh','picket']){const S=await p.evaluate(([k,a])=>{const s=__B.spot(k,a,k==='slat'?0:5.5);if(!s)return null;const{P,...r}=s;r.i=__e('BK.p').indexOf(P);return r;},[k,avoid]);
  if(S){avoid.push([S.mx,S.mz]);spots[k]=S;}console.log('spot',k,S&&[S.mx.toFixed(1),S.mz.toFixed(1)]);}
const SND={picket:'wood',slat:'wood',mesh:'pole',panel:'wall'},ONLY=process.env.ONLY;
for(const k of ONLY?[]:['picket','mesh','slat','panel']){const S=spots[k];if(!S){fails.push('spot_'+k);continue;}await p.evaluate((S)=>{S.P=__e('BK.p')[S.i];window.__S=S;},S);
  for(const kmh of[20,40,60]){
    if(k==='picket'&&kmh===40)await p.evaluate(()=>{const q=__e('peds').find(q=>q.mode!=='down');const S=__S;q.x=S.mx+S.ux*10-S.nx*3;q.z=S.mz+S.uz*10-S.nz*3;q.h=Math.atan2(S.mx-q.x,S.mz-q.z);q.mode='watch';q.watchT=30;const F=__e('fight');F.x=S.mx;F.z=S.mz;window.__B.wit=q;
      window.__wl=[];__e('BK.heatT=-9');});
    const r=runs[k+kmh]=await drive(k,kmh,k+kmh);if(k==='picket'&&kmh===40)await p.evaluate(()=>{window.__wit=__wl.slice();});const f=r.fx[0];r.slow=f?+(1-f.b/f.a).toFixed(3):0;
    r.ok=!!f&&f.v>=kmh/3.6*.8&&r.down>=1&&r.len<=4.1&&r.gridOut&&r.gap&&r.deb>0&&r.settled&&(k==='slat'||r.crossed)&&r.snd.includes(SND[k]);
    console.log(k,kmh,JSON.stringify(r));if(!r.ok)fails.push(k+kmh);}}
{const sl=k=>[20,40,60].map(v=>runs[k+v]&&runs[k+v].slow||0),m=k=>sl(k).reduce((a,b)=>a+b)/3;
  const r={mesh:sl('mesh'),picket:sl('picket'),slat:sl('slat'),panel:sl('panel')};r.ok=m('mesh')<=m('picket')&&m('picket')<m('slat')&&m('slat')<m('panel')&&m('picket')>.05&&m('panel')<.45;
  console.log('slowdownByType',JSON.stringify(r));if(!r.ok)fails.push('slowdownByType');}
await check('witnessHeatAndShout',()=>({ok:__wit.includes('heat0.25')&&__wit.some(x=>/^bk:\S/.test(x)),wl:__wit}));
// below 12 km/h a fence stays a wall
await p.evaluate((S)=>{S.P=__e('BK.p')[S.i];window.__S=S;},spots.picket);
{const r=await drive('picket',8,null,true);const ok=r.fx.length===0&&r.down===0&&!r.crossed;console.log('slowStaysSolid',JSON.stringify({ok,...r}));if(!ok)fails.push('slowStaysSolid');}
// restore: not while in view, yes once out of view or 150 m off
await drive('picket',40);
await check('restoreNotInView',async()=>{const B=__e('BK');for(const e of B.broken)e.t=-1e9;const c=__e('player.car'),S=__S;c.x=S.mx-S.nx*12;c.z=S.mz-S.nz*12;c.speed=0;__e('syncCar')(c);
  await new Promise(r=>setTimeout(r,1600));return{ok:B.broken.length>0,n:B.broken.length};});
await check('restoreOutOfView',async()=>{const B=__e('BK'),S=__S,line=__B.near(S.P,8),save=line.filter(Q=>Q.down).flatMap(Q=>Q.save.map(x=>[x[0],x[1],x[2]]));
  const deb=B.d.filter(d=>d.st&&line.includes(d.o)).length;const c=__e('player.car');c.x+=200;__e('syncCar')(c);window.__cam=null;
  await new Promise(r=>setTimeout(r,2500));const W=__e('walls');
  return{ok:B.broken.length===0&&line.every(Q=>!Q.down&&(W.get(__e('bkCell')(Q.w[0],Q.w[1]))||[]).includes(Q.w))&&save.every(([g,j,y])=>g.attributes.position.getY(j)===y)&&!B.d.some(d=>d.st&&line.includes(d.o))&&deb>0,deb,quads:save.length};});
// hedges: the car pushes through with a heavy slowdown and a leaf burst; the hedge stays and stays solid on foot
{const S=await p.evaluate(()=>{
  // spot() on a stand-in list of hedge pieces
  const BK=__e('BK'),keep=BK.p;const hs=[...new Set([...BK.hg.values()].flat())].filter(s=>Math.hypot(s[2]-s[0],s[3]-s[1])>=1);
  BK.p=hs.map(s=>({w:s,L:Math.hypot(s[2]-s[0],s[3]-s[1]),kind:'hedge',vq:[1],vi:[],down:false}));let S=null;try{S=__B.spot('hedge',[],5.5);}finally{BK.p=keep;}
  if(!S)return null;window.__S=S;return{x:S.mx,z:S.mz};});
  if(!S)fails.push('hedgeSpot');else{
    await p.evaluate(()=>{const S=__S,y=__e('GY')(S.mx,S.mz);__e('bkReset()');__B.place(S,5,30/3.6);window.__cam=[[S.mx+S.ux*3.5-S.nx*7,y+1.9,S.mz+S.uz*3.5-S.nz*7],[S.mx+S.nx*.5,y+.6,S.mz+S.nz*.5]];});
    await p.keyboard.down('KeyW');let f=0;const t0=Date.now();
    while(Date.now()-t0<3000){if(shotDir)await p.screenshot({path:`${shotDir}/hedge30_seq${String(f++).padStart(2,'0')}.jpg`,quality:80});else await p.waitForTimeout(100);if(await p.evaluate(()=>{const l=__log;return l.length&&l[l.length-1][0]<-4;}))break;}
    await p.keyboard.up('KeyW');
    await check('hedgePushThrough',()=>{const l=__log,S=__S,W=__e('walls');window.__log=null;const v0=l.find(x=>x[0]<3.2)[1],inH=l.filter(x=>Math.abs(x[0])<2.4).map(x=>x[1]),vmin=Math.min(...inH);
      const leaves=__e('BK.d').filter(d=>d.st&&d.drag).length,still=(W.get(__e('bkCell')(S.P.w[0],S.P.w[1]))||[]).includes(S.P.w),foot=!!__e('collideCar0')(S.mx+S.nx*.2,S.mz+S.nz*.2,.42,null).hit;
      return{ok:l[l.length-1][0]<-3&&vmin<v0*.75&&vmin>=2.9&&leaves>0&&still&&foot,v0,vmin,crossed:l[l.length-1][0],leaves,still,foot};});
    await p.evaluate(()=>{window.__cam=null;});}}
// items: tip, shatter, scatter, wobble (a contact at 10 m/s through the same wrapper the car's collision uses)
await check('items',async()=>{const BK=__e('BK'),c=__e('player.car'),W=__e('walls'),Pr=__e('props'),cell=__e('bkCell'),out={};
  const inGrid=o=>Array.isArray(o)?(W.get(cell(o[0],o[1]))||[]).includes(o):(Pr.get(cell(o.x,o.z))||[]).includes(o);
  const up=M=>{const e=M.elements,l=Math.hypot(e[4],e[5],e[6]);return e[5]/(l||1);};
  const picks={};for(const it of BK.it)if(!picks[it.kn]&&Math.hypot(it.x-c.x,it.z-c.z)>20)picks[it.kn]=it;
  for(const kn in picks){const it=picks[kn];const s0=it.set;it.seen=[];it.set=M=>{it.last=M.clone();it.seen.push(up(M));s0(M);};
    c.x=it.x-2.2;c.z=it.z;c.h=c.trav=Math.PI/2;c.speed=10;__e('syncCar')(c);__e('collideCar0')(it.x-.6,it.z,1.05,c);c.speed=0;
    const o={down:it.down,colsOut:it.cols.every(x=>!inGrid(x))};out[kn]=o;
    await new Promise(r=>setTimeout(r,1500));
    const e=it.last&&it.last.elements;o.up=it.last?+up(it.last).toFixed(2):null;o.hidden=!!e&&Math.abs(e[0])+Math.abs(e[5])+Math.abs(e[10])<1e-6;o.deb=BK.d.filter(d=>d.st&&d.o===it).length;
    o.minUp=Math.min(1,...it.seen).toFixed(3);
    const K=it.K.act;o.ok=K==='wobble'?!it.down&&it.cols.every(inGrid)&&+o.minUp<.999:it.down&&o.colsOut&&(K==='tip'?o.up<.35:o.hidden&&o.deb>0);
    const e2=BK.broken.find(x=>x.o===it);if(e2){__e('bkRestore')(e2);o.back=it.cols.every(inGrid)&&!it.down&&it.last.equals(it.m0);o.ok=o.ok&&o.back;}
    it.set=s0;}
  return{ok:Object.keys(out).length>=7&&Object.values(out).every(o=>o.ok),out};});
// a kick on foot breaks a picket
{await p.evaluate((S)=>{S.P=__e('BK.p')[S.i];window.__S=S;},spots.picket);
  await p.evaluate(()=>{const S=__S;__e('bkReset()');const P=__e('player');window.__car=P.car;P.car.x+=30;__e('syncCar')(P.car);P.mode='foot';P.car=null;__e('personMesh').visible=true;
  P.x=S.mx+S.nx*.55;P.z=S.mz+S.nz*.55;P.h=Math.atan2(-S.nx,-S.nz);P.speed=0;window.__snd=[];});
  await p.waitForTimeout(300);await p.keyboard.press('KeyZ');await p.waitForTimeout(900);
  await check('kickBreaksPicket',()=>{const r={ok:__S.P.down&&__snd.includes('wood'),down:__S.P.down,snd:__snd};const P=__e('player');P.mode='car';P.car=__car;__e('personMesh').visible=false;return r;});}
await check('clipsDecoded',()=>{const X=__e('CX');return{ok:X.n.wood===3&&X.n.pot===2&&!!X.buf.wood0&&!!X.buf.pot1&&Object.keys(X.buf).length===15,n:X.n,keys:Object.keys(X.buf).length};});
await check('gridConsistent',()=>{const BK=__e('BK'),W=__e('walls'),cell=__e('bkCell'),find=__e('bkFind'),LL=__e('LL');
  const up=BK.p.every(P=>P.down||(W.get(cell(P.w[0],P.w[1]))||[]).includes(P.w)),jt=BK.p.every(P=>P.w.jt!==undefined),stj=BK.p.filter(P=>isFinite(P.w.jt)).length>100;
  let long=0;for(const S of __e('STREETS'))for(const f of S.fences||[]){if(!__e('BK_F')[f.style])continue;const P=f.ll.map(q=>LL(...q));for(let i=0;i<P.length-1;i++){const w=find(P[i][0],P[i][1],P[i+1][0],P[i+1][1]);if(w&&!BK.p.some(Q=>Q.w===w))long++;}}
  for(const q of __e('world.hedgeSegs'))if(q.length===5&&(q[4]===1.25||q[4]===1.45)&&Math.hypot(q[2]-q[0],q[3]-q[1])>1.6&&find(...q.slice(0,4))&&!BK.p.some(Q=>Q.w===find(...q.slice(0,4))))long++;
  const k={};for(const P of BK.p)k[P.kind]=(k[P.kind]||0)+1;const novis=BK.p.filter(P=>!P.vq.length&&!P.vi.length).length;
  return{ok:up&&jt&&stj&&long===0&&novis/BK.p.length<.01,up,jt,stj,long,pieces:k,novis,items:BK.it.length};});
await check('cost',()=>{const BK=__e('BK'),c=__e('player.car'),S=__S,cc=__e('collideCar0');__e('bkReset()');
  const near=BK.p.filter(P=>Math.hypot(P.w[0]-S.mx,P.w[1]-S.mz)<60).slice(0,40);for(const P of near)__e('bkDown')(P,1,0,12);
  const act=BK.d.filter(d=>d.st===1).length;let t0=performance.now();for(let i=0;i<100;i++)__e('bkUpdate')(1/600);const upd=(performance.now()-t0)/100;
  __e('bkReset()');c.speed=0;const x=S.mx+S.nx*1.2,z=S.mz+S.nz*1.2;
  t0=performance.now();for(let i=0;i<5000;i++)cc(x,z,1.05,null);const a=(performance.now()-t0)/5000;
  t0=performance.now();for(let i=0;i<5000;i++)cc(x,z,1.05,c);const bb=(performance.now()-t0)/5000;
  return{ok:upd<1&&bb-a<.02,updateMs:+upd.toFixed(3),activeDebris:act,collideUs:+(a*1000).toFixed(2),collideWithBreakUs:+(bb*1000).toFixed(2)};});
await p.close();
// phones: smaller debris pool and fewer pieces per break
{const{p:q,errs:e2}=await load({isMobile:true,hasTouch:true});await q.waitForTimeout(1000);
  const r=await q.evaluate(()=>{const BK=__e('BK'),P=BK.p.find(P=>P.kind==='picket');__e('bkDown')(P,1,0,10);return{ok:__e('PHONE')&&BK.d.length===54&&BK.d.filter(d=>d.st).length===3,phone:__e('PHONE'),pool:BK.d.length,perBreak:BK.d.filter(d=>d.st).length};});
  console.log('phone',JSON.stringify(r));if(!r.ok)fails.push('phone');errs.push(...e2);await q.close();}
if(errs.length)fails.push('errors');
console.log('errs',errs);await b.close();
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
