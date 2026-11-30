// fixcar: the car you walk to and get into keeps its body while you drive; a car left rolling knocks a sign over when fast,
// stops against it when slow, instead of passing through
// node test_fixcar.mjs page.html   (exits 1 on a failed check; writes _fixcar.html beside itself)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname,o='function drawMini(){',t=dir+'_fixcar.html';
const h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');fs.writeFileSync(t,h.replace(o,'window.__ev=s=>eval(s);'+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:960,height:540}}),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+t,{timeout:300000});
await p.waitForFunction(()=>window.__ev&&__ev('world&&world.cars.length&&document.getElementById("loader").hidden&&(typeof CARS4==="undefined"||!CARS4.on||CARS4.hi)'),null,{timeout:300000});
await p.waitForTimeout(3000);
const ev=s=>p.evaluate(s=>__ev(s),s);
const step=`window.__st=n=>{let t=performance.now();for(let i=0;i<n;i++){t+=1000/60;frame(t);}};`;
await ev(`(()=>{${step}window.requestAnimationFrame=()=>0;})()`);
let fails=0;const check=(n,ok,v)=>{console.log(ok?'PASS':'FAIL',n,JSON.stringify(v));if(!ok)fails++;};
// walk up to the parked car nearest the square, E in (carentry's walk, door cut and seat), drive 3 s: the body mesh must be where
// the car is (it stayed where the car was entered while the wheels drove off)
await ev(`(()=>{if(player.mode==='car'){enterExit();__st(60);}const P=PARKED.cars;let c=P[0],bd=1e9;for(const q of P){const d=Math.hypot(q.x-CENTRE[0],q.z-CENTRE[1]);if(d<bd){bd=d;c=q;}}
  player.x=c.x+Math.cos(c.h)*2.4;player.z=c.z-Math.sin(c.h)*2.4;player.h=c.h+Math.PI/2;__st(20);})()`);
await p.keyboard.press('KeyE');let take='foot';for(let i=0;i<40&&take!=='car';i++)take=await ev(`(()=>{__st(10);return player.mode==='car'&&!CE.ph?'car':'foot';})()`);
await p.keyboard.down('KeyW');await ev('__st(180)');await p.keyboard.up('KeyW');
const body=await ev(`(()=>{const c=player.car;if(!c)return null;__st(20);const v=new THREE.Vector3(),b=c.g.userData.body.children[0];
  return{gap:+v.setFromMatrixPosition(b.matrixWorld).distanceTo(new THREE.Vector3().setFromMatrixPosition(c.g.matrixWorld)).toFixed(2)};})()`);
check('tookACar',take==='car',{mode:take});
check('drivenCarKeepsItsBody',body&&body.gap<.5,body);
// a rolling car with nobody in it, aimed at a sign 12 m ahead: fast it knocks the sign over, slow it stops against it
const roll=async(sp,D,ms)=>ev(`(()=>{const c=player.car;if(!c)return null;
  const s=[];for(const l of props.values())for(const q of l)if(q.snap&&!q.down&&q.minSp&&q.minSp>=${ms}&&q.minSp<=7&&q.h&&q.h<5&&Math.hypot(q.x-CENTRE[0],q.z-CENTRE[1])<900)s.push(q);
  let best=null;for(const q of s){for(let k=0;k<8&&!best;k++){const hh=k*.785,x=q.x-Math.sin(hh)*${D},z=q.z-Math.cos(hh)*${D};let ok=true;
    for(let d=0;d<=${D}-2&&ok;d+=.5){const px=x+Math.sin(hh)*d,pz=z+Math.cos(hh)*d;if(world.collide(px,pz,1.3).hit||world.inBuilding(px,pz))ok=false;}if(ok)for(let d=0;d<=${D}+1&&ok;d+=.5){const px=x+Math.sin(hh)*d,pz=z+Math.cos(hh)*d;for(let i=Math.floor(px/8)-1;i<=Math.floor(px/8)+1&&ok;i++)for(let j=Math.floor(pz/8)-1;j<=Math.floor(pz/8)+1&&ok;j++)for(const o of props.get(i+','+j)||[])if(o!==q&&!o.down&&Math.hypot(o.x-px,o.z-pz)<1.6+o.r)ok=false;}
    if(ok)for(const w of[-1,0,1]){const ox=Math.cos(hh)*w,oz=-Math.sin(hh)*w;if(wallCut(x+ox,z+oz,q.x+ox-Math.sin(hh)*.3,q.z+oz-Math.cos(hh)*.3))ok=false;}if(ok)best={q,x,z,hh};}if(best)break;}
  if(!best)return null;c.x=best.x;c.z=best.z;c.h=c.trav=best.hh;c.speed=${sp};syncCar(c);__st(1);c.speed=${sp};ceBail(c);
  let minD=1e9;for(let i=0;i<300;i++){__st(1);const fx=Math.sin(c.h),fz=Math.cos(c.h);for(const o of[1.25,0,-1.25])minD=Math.min(minD,Math.hypot(c.x+fx*o-best.q.x,c.z+fz*o-best.q.z));}
  const r={down:!!best.q.down,minD:+minD.toFixed(2),r:best.q.r,left:+Math.hypot(c.x-best.x,c.z-best.z).toFixed(1)};
  // back in for the next run
  player.x=c.x+Math.cos(c.h)*2;player.z=c.z-Math.sin(c.h)*2;fight.pDown=0;CE.ph=null;CE.coast=null;__st(5);enterExit();__st(60);return r;})()`);
const fast=await roll(12,7,5),slow=await roll(6,3.6,7);
check('rollingCarKnocksSignOver',fast&&fast.down,fast);
check('slowRollingCarStopsAtSign',slow&&!slow.down&&slow.minD>.9,slow);
check('noPageErrors',!errs.length,errs.slice(0,3));
await b.close();fs.unlinkSync(t);console.log(fails?'FAIL '+fails:'PASS');process.exit(fails?1:0);
