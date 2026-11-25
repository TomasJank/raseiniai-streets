// fixed cameras on the Lidl (c8100) or the IKI (c2181): node shots.mjs page.html lidl|iki outDir prefix [view ...]   (Metal GPU, headless)
// Frames (metres): Lidl: origin the east corner, x along the north-east face (Vilniaus g. side) to the north corner (39.5), y in (south-west).
// IKI: origin the east corner, x along the north-east (car park) face to the west end (26.8), y in (south-west). Outside the front is -y.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,which,out,prefix,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const FR={lidl:{o:[-592.0059855629687,-352.23570999980154],U:[-0.907676497083466,-0.4196705572735462],N:[-0.4196705572735462,0.907676497083466]},
  iki:{o:[-463.23203400246604,-293.6495100000559],U:[-0.8870009419996235,-0.4617676135154788],N:[-0.4617676135154788,0.8870009419996235]}};
const VS={lidl:{
  photoWNW:{c:[-20,-24,1.4],t:[22,-4,3.2],tod:14,fov:55},    // Mapillary 2195532451321993 (2026-10-14): on Vilniaus g. east of the house c2186, looking west-north-west
  photoESE:{c:[62,-26,1.4],t:[24,-2,3.5],tod:14,fov:55},   // Mapillary 1124093480066401 (2026-10-14): from the junction end, looking east-south-east
  carpark:{c:[72,14,1.7],t:[38,6,3],tod:14},               // the north-west car park, at the entrance corner
  front:{c:[20,-22,1.7],t:[20,0,3.5],tod:14},              // straight at the glazed front from the road
  back:{c:[10,90,1.7],t:[18,45,4],tod:14},                 // the south-west side (no photo)
  aerial:{c:[90,-70,45],t:[20,25,0],tod:13},
  top:{c:[25,25,130],t:[25,25.01,0],tod:13},
  night:{c:[72,14,1.7],t:[38,6,3],tod:23}},
 iki:{
  photo3450:{c:[1,-17,1.4],t:[15,0,3.2],tod:14,fov:62},  // Mapillary 3450182581808317 (2026-08-07): car park off the east end, along the front
  photo1503:{c:[13,-9,1.3],t:[13,0,2.4],tod:14,fov:70},  // Mapillary 1503819004761384: straight at the doors and the name board
  road:{c:[-16,-24,1.4],t:[16,0,3],tod:14,fov:55},        // Mapillary 1043535368087602: from Vilniaus g., east of the shop
  west:{c:[34,-14,1.6],t:[22,4,3],tod:14},                // the car park's west end, by the yellow house
  back:{c:[-18,36,1.7],t:[10,14,4],tod:14},               // the south-east (yard) side and the back wing, no photo
  aerial:{c:[-35,-45,35],t:[14,15,0],tod:13},
  top:{c:[14,16,100],t:[14,16.01,0],tod:13},
  night:{c:[-5,-15,1.4],t:[16,0,3.5],tod:23,fov:62}}};
const F=FR[which],V=VS[which];
let h=fs.readFileSync(file,'utf8');const a='camFeel(dt);';if(h.split(a).length!==2)throw new Error('hook');
h=h.replace(a,a+'if(window.__cam){camera.position.set(...__cam[0]);camera.lookAt(...__cam[1]);if(__cam[2]&&camera.fov!==__cam[2]){camera.fov=__cam[2];camera.updateProjectionMatrix();}}');
const o='function drawMini(){';h=h.replace(o,'window.__q=s=>eval(s);'+o);
const tmp=path.resolve(out,'_shots.html');fs.writeFileSync(tmp,h);
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1100,height:640}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+tmp,{timeout:300000});
await p.waitForFunction(()=>window.__q&&__q('world&&world.cars.length'),null,{timeout:300000,polling:500});
await p.evaluate(()=>{const L=document.getElementById('loader');if(L)L.hidden=true;for(const e of document.body.querySelectorAll('*'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.setProperty('visibility','hidden','important');});
await p.waitForTimeout(5000);
for(const [name,v] of Object.entries(V)){if(only.length&&!only.includes(name))continue;
  await p.evaluate(([v,F])=>__q(`(()=>{const F=${JSON.stringify(F)},at=q=>[F.o[0]+F.U[0]*q[0]+F.N[0]*q[1],F.o[1]+F.U[1]*q[0]+F.N[1]*q[1]],v=${JSON.stringify(v)},c=at(v.c),t=at(v.t),g=GY(c[0],c[1]);
    tod=v.tod;weather.kind='clear';weather.amt=weather.want=0;
    if(player.mode==='car'){player.mode='foot';}{const dx=t[0]-c[0],dz=t[1]-c[1],l=Math.hypot(dx,dz)||1;player.x=c[0]-dx/l*3;player.z=c[1]-dz/l*3;}
    for(const p of peds){if(Math.hypot(p.x-c[0],p.z-c[1])<60){p.x+=400;p.z+=400;}}
    for(const k of world.cars)if(Math.hypot(k.x-c[0],k.z-c[1])<50&&k!==player.car){k.x+=500;k.g.position.x+=500;}
    window.__cam=[[c[0],g+v.c[2],c[1]],[t[0],GY(t[0],t[1])+v.t[2],t[1]],v.fov||50];})()`),[v,F]);
  await p.waitForTimeout(2500);
  const buf=await p.screenshot({type:'jpeg',quality:88});fs.writeFileSync(`${out}/${prefix}_${name}.jpg`,buf);console.log(name);}
if(errs.length)console.log('ERRORS',[...new Set(errs)].slice(0,8));
await b.close();fs.rmSync(tmp);
