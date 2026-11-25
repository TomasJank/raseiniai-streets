// fixed cameras on Maxima X (building c3293): node shots.mjs page.html outDir prefix [view ...]   (Metal GPU, headless)
// Cameras in the store frame: x along the front (NW face) from the north corner to the west corner, y back into the store
// (negative = out over the main road). The photo views use the Mapillary frames' positions and headings (refs/landmarks/maximax/).
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out,prefix,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const V={
  sw_road:{c:[47.7,-12.4,1.4],t:[37.7,-12.4,1.6],tod:14,fov:50},     // 2413460272482149: main road SW of the store, looking NE
  n_road:{c:[-31.1,-18.8,1.4],t:[-21.1,-18.8,1.6],tod:14,fov:50},    // 2646226002386723: main road N of the store, looking SW
  s_street:{c:[26.7,35,1.4],t:[25.85,25,1.6],tod:14,fov:50},         // 1179395957607119: side street S, looking NW
  se_yard:{c:[27.8,47,1.4],t:[26.9,37,1.6],tod:14,fov:50},           // 803478602745757: further down the side street
  front:{c:[12,-22,1.7],t:[13,0,3.5],tod:14,fov:50},                 // across the main road, facing the front
  entrance:{c:[18.6,-8,1.7],t:[18.6,0,1.8],tod:14,fov:55},
  ne_park:{c:[-16,4,1.7],t:[0,9,3.5],tod:14,fov:55},                 // the car park, facing the NE face
  aerial:{c:[-25,-40,40],t:[10,8,0],tod:13,fov:50},
  aerial_s:{c:[45,45,35],t:[10,8,0],tod:13,fov:50},
  night:{c:[47.7,-12.4,1.4],t:[37.7,-12.4,1.6],tod:23,fov:50},
};
let h=fs.readFileSync(file,'utf8');const a='camFeel(dt);';if(h.split(a).length!==2)throw new Error('hook');
h=h.replace(a,a+'if(window.__cam){camera.position.set(...__cam[0]);camera.lookAt(...__cam[1]);if(__cam[2]&&camera.fov!==__cam[2]){camera.fov=__cam[2];camera.updateProjectionMatrix();}}');
const o='function drawMini(){';h=h.replace(o,'window.__q=s=>eval(s);'+o);
const tmp=path.resolve(out,'_shots.html');fs.writeFileSync(tmp,h);
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1024,height:768}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+tmp);
await p.waitForFunction(()=>window.__q&&__q('world&&world.cars.length'),null,{timeout:300000,polling:500});
await p.evaluate(()=>{const L=document.getElementById('loader');if(L)L.hidden=true;for(const e of document.body.querySelectorAll('*'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.setProperty('visibility','hidden','important');});
await p.waitForTimeout(5000);
for(const [name,v] of Object.entries(V)){if(only.length&&!only.includes(name))continue;
  await p.evaluate(v=>__q(`(()=>{const r=FX.recs.find(q=>q.id==='c3293'),P=r.pts,o=P[5],l=Math.hypot(P[0][0]-o[0],P[0][1]-o[1]),R=[(P[0][0]-o[0])/l,(P[0][1]-o[1])/l],N=[R[1],-R[0]],
    at=(q)=>[o[0]+R[0]*q[0]+N[0]*q[1],o[1]+R[1]*q[0]+N[1]*q[1]],v=${JSON.stringify(v)},c=at(v.c),t=at(v.t),g=GY(c[0],c[1]);
    tod=v.tod;weather.kind='clear';weather.amt=weather.want=0;
    if(player.mode==='car'){player.mode='foot';}player.x=c[0]-N[0]*2.5;player.z=c[1]-N[1]*2.5;
    for(const p of peds){if(Math.hypot(p.x-c[0],p.z-c[1])<60){p.x+=400;p.z+=400;}}
    for(const k of world.cars)if(Math.hypot(k.x-c[0],k.z-c[1])<40&&k!==player.car){k.x+=500;k.g.position.x+=500;}
    window.__cam=[[c[0],g+v.c[2],c[1]],[t[0],GY(t[0],t[1])+v.t[2],t[1]],v.fov||null];})()`),v);
  await p.waitForTimeout(2500);
  const buf=await p.screenshot({type:'jpeg',quality:88});fs.writeFileSync(`${out}/${prefix}_${name}.jpg`,buf);console.log(name);}
if(errs.length)console.log('ERRORS',[...new Set(errs)].slice(0,8));
await b.close();fs.rmSync(tmp);
