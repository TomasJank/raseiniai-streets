// Gvidas outside his house: node test_gvidas.mjs page.html [shots_dir]. Metal; exits 1 on a failed check.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,shots]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let fails=0;const check=(name,ok,info)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(info));if(!ok)fails++;};

const o='function drawMini(){';
const api=`window.__t={get world(){return world},
spot(){const p=storyPts.gvidas;return p&&{x:p.x,z:p.z,px:p.px,pz:p.pz};},
go(x,z){player.mode='foot';player.car=null;personMesh.visible=true;player.x=x;player.z=z;if(fare&&fare!==GV.f){fare=null;mission=null;}},
dbg(){return {mode:player.mode,x:player.x,z:player.z,fare:!!fare,gvf:fare===GV.f,mission:mission&&mission.kind};},
state(){const e=MH.on[FARE_I],mats=[];if(e)e.o.traverse(n=>{if(n.isMesh)mats.push(n.material.name);});
  return {gv:GV.k,fare:!!fare&&fare===GV.f,use:CHAR.use[FARE_I],body:!!e&&e.v.meta.who,mats,lava:!!GV.lava,
    crowd:MH.all.includes(GV.k),mode:CHAR.list[FARE_I]&&CHAR.list[FARE_I].mode};},
taxi(){return startTaxi();},
clear(){mission=null;fare=null;missionCool=1e9;beam.visible=ring.visible=false;},
noon(){tod=13;},
where(){const e=MH.on[FARE_I],st=CHAR.list[FARE_I];return {f:GV.f&&[GV.f.x,GV.f.z,GV.f.h],body:e&&e.o.position.toArray(),rig:st&&st.o.position.toArray(),rot:st&&st.o.rotation.y,pl:[player.x,player.z],spot:storyPts.gvidas};},
// stop the loop, frame Gvidas from f metres in front of him and draw once
// stop the loop, frame Gvidas from f metres away, a radians round from his front, and draw once without the HUD
capeAt(){const e=MH.on[FARE_I];if(!e)return null;const r={};let cape=null,shirt=null;e.o.traverse(n=>{if(n.isSkinnedMesh&&/firecape/.test(n.material.name))cape=n;if(n.isSkinnedMesh&&/t-shirt/.test(n.material.name))shirt=n;});
  const v=new THREE.Vector3(),w=k=>cape.getVertexPosition(k,v).applyMatrix4(cape.matrixWorld).toArray().map(x=>+x.toFixed(3));
  const span=m=>{let lo=1e9,hi=-1e9;for(let k=0;k<m.geometry.attributes.position.count;k++){const y=m.getVertexPosition(k,v).applyMatrix4(m.matrixWorld).y;lo=Math.min(lo,y);hi=Math.max(hi,y);}return[+lo.toFixed(3),+hi.toFixed(3)];};r.cape=span(cape);r.shirt=span(shirt);for(const n of['neck_01','spine_03','spine_02','pelvis','head'])r[n]=e.bone[n].getWorldPosition(v).toArray().map(x=>+x.toFixed(3));
  r.capeBindTop=Array.from(cape.geometry.attributes.position.array.slice(12,15)).map(x=>+x.toFixed(3));r.skinIdx=Array.from(cape.geometry.attributes.skinIndex.array.slice(16,20));r.skinW=Array.from(cape.geometry.attributes.skinWeight.array.slice(16,20)).map(x=>+x.toFixed(2));
  r.jointNames=r.skinIdx.map(i=>cape.skeleton.bones[i]&&cape.skeleton.bones[i].name);r.sameSkeleton=shirt&&cape.skeleton.bones[2]===shirt.skeleton.bones.find(b=>b.name===cape.skeleton.bones[2].name);return r;},
stop(){window.requestAnimationFrame=()=>0;},
still(f,up,a){for(const e of document.querySelectorAll('body>*'))e.style.visibility='hidden';renderer.domElement.style.visibility='visible';
  const p=GV.f,fx=Math.sin(p.h+a),fz=Math.cos(p.h+a),y=GY(p.x,p.z);
  camera.position.set(p.x+fx*f,y+up,p.z+fz*f);camera.lookAt(p.x,y+1.1,p.z);camera.updateMatrixWorld();gfxRender();}};`;
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--allow-file-access-from-files']});
const errs=[];
let h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');h=h.replace(o,api+o);
const tmp=dir+'_gv.html';fs.writeFileSync(tmp,h);
const p=await b.newPage({viewport:{width:900,height:700},deviceScaleFactor:1});
p.on('pageerror',e=>errs.push((e.stack||e.message).slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+tmp);
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('loader').hidden,null,{timeout:300000});
fs.unlinkSync(tmp);
await p.evaluate(()=>__t.noon());
const s=await p.evaluate(()=>__t.spot());
check('his house has a kerb spot',!!s,s);

const far=await p.evaluate(()=>__t.state());
check('his body is embedded and never dealt to the crowd',far.gv>=0&&!far.crowd,far);
check('not shown while the player is across town',!far.fare,far);

// walk up to him: 6 m out on the road side
const dx=s.x-s.px,dz=s.z-s.pz,d=Math.hypot(dx,dz)||1;
await p.evaluate(([x,z])=>__t.go(x,z),[s.px+dx/d*6,s.pz+dz/d*6]);
await p.waitForFunction(()=>{const t=__t.state();return t.body==='gvidas'&&t.lava;},null,{timeout:60000}).catch(()=>{});
console.log('debug',JSON.stringify(await p.evaluate(()=>__t.dbg())));
const near=await p.evaluate(()=>__t.state());
check('near: he takes the fare figure as his MakeHuman body',near.fare&&near.use===1&&near.body==='gvidas',near);
check('he wears the party hat and the fire cape, and the cape glows',near.mats.includes('hat_partyhat')&&near.mats.includes('cape_firecape')&&near.lava,near.mats);
await p.waitForTimeout(1500);
check('he stands idle, whatever the player does',(await p.evaluate(()=>__t.state())).mode==='walk',{});

// a taxi fare takes the figure back
const tx=await p.evaluate(()=>__t.taxi());
await p.waitForTimeout(800);
const taxi=await p.evaluate(()=>__t.state());
check('a taxi fare takes the slot and his body goes',!tx||!taxi.fare&&taxi.body!=='gvidas',{tx,taxi});
await p.evaluate(()=>__t.clear());
await p.waitForFunction(()=>__t.state().body==='gvidas',null,{timeout:30000}).catch(()=>{});
{const t=await p.evaluate(()=>({...__t.state(),...__t.dbg()}));check('and he is back once the fare is gone',t.body==='gvidas',t);}

console.log('cape',JSON.stringify(await p.evaluate(()=>__t.capeAt())));
console.log('where',JSON.stringify(await p.evaluate(()=>__t.where())));
if(shots){fs.mkdirSync(shots,{recursive:true});await p.evaluate(()=>__t.stop());await p.waitForTimeout(300);
  for(const [n,a,f,u] of [['front',.5,4.5,1.9],['side',1.4,4.5,1.9],['back',2.6,4.5,1.9],['backclose',Math.PI,2.2,1.6],['sideclose',1.6,2.2,1.5]]){await p.evaluate(([a,f,u])=>__t.still(f,u,a),[a,f,u]);await p.screenshot({path:`${shots}/gvidas_ingame_${n}.png`});}}
check('no page errors',!errs.length,errs.slice(0,5));
await b.close();process.exit(fails?1:0);
