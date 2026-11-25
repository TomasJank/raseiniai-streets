// fixed cameras on Maxima XX, Vilniaus g. 93 (building c2134): node shots.mjs page.html outDir prefix [view ...]   (Metal GPU, headless)
// Cameras are in the store frame: r metres to the right along the car-park front (seen from the car park, from its left corner), b metres back into the store (negative = out over the car park).
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out,prefix,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const V={
  corner:{c:[85.7,-19.1,1.7],t:[66.58,0,3.8],tod:15,fov:40},   // the owner's second photo: car park, on the diagonal off the east corner, 27 m out
  se:{c:[52,-34,1.7],t:[50,0,4],tod:15},            // south-east car park, facing the long front
  ne:{c:[89,9,1.7],t:[66.58,17,4],tod:15},          // north-east car park, between the kiosk and the neighbour, facing the short face
  front:{c:[24,-40,1.7],t:[33,0,4.5],tod:15},          // the photo: across the car park, a little left of centre
  left:{c:[-6,-14,1.7],t:[6,-2,2],tod:15},
  aerial:{c:[115,-55,55],t:[45,20,0],tod:13},
  top:{c:[33,22,130],t:[33,22.01,0],tod:13},
  entrance:{c:[74,-4,1.7],t:[66.58,3,2.6],tod:15},  // under the corner canopy: the north-east doors
  night:{c:[85.7,-19.1,1.7],t:[66.58,0,3.8],tod:23,fov:40},
};
let h=fs.readFileSync(file,'utf8');const a='camFeel(dt);';if(h.split(a).length!==2)throw new Error('hook');
h=h.replace(a,a+'if(window.__cam){camera.position.set(...__cam[0]);camera.lookAt(...__cam[1]);if(__cam[2]&&camera.fov!==__cam[2]){camera.fov=__cam[2];camera.updateProjectionMatrix();}}');
const o='function drawMini(){';h=h.replace(o,'window.__q=s=>eval(s);'+o);
const tmp=path.resolve(out,'_shots.html');fs.writeFileSync(tmp,h);
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1100,height:640}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+tmp);
await p.waitForFunction(()=>window.__q&&__q('world&&world.cars.length'),null,{timeout:180000,polling:500});
await p.evaluate(()=>{const L=document.getElementById('loader');if(L)L.hidden=true;for(const e of document.body.querySelectorAll('*'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.setProperty('visibility','hidden','important');});
await p.waitForTimeout(5000);
for(const [name,v] of Object.entries(V)){if(only.length&&!only.includes(name))continue;
  await p.evaluate(v=>__q(`(()=>{const r=FX.recs.find(q=>q.id==='c2134'),P=r.pts,p1=P[2],u=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/l,(b[1]-a[1])/l]},R=u(p1,P[3]),N=u(p1,P[1]),
    at=(q)=>[p1[0]+R[0]*q[0]+N[0]*q[1],p1[1]+R[1]*q[0]+N[1]*q[1]],v=${JSON.stringify(v)},c=at(v.c),t=at(v.t),g=GY(c[0],c[1]);
    tod=v.tod;weather.kind='clear';weather.amt=weather.want=0;
    if(player.mode==='car'){player.mode='foot';}player.x=c[0]-N[0]*2.5;player.z=c[1]-N[1]*2.5;
    for(const p of peds){if(Math.hypot(p.x-c[0],p.z-c[1])<60){p.x+=400;p.z+=400;}}
    for(const k of world.cars)if(Math.hypot(k.x-c[0],k.z-c[1])<40&&k!==player.car){k.x+=500;k.g.position.x+=500;}
    window.__cam=[[c[0],g+v.c[2],c[1]],[t[0],GY(t[0],t[1])+v.t[2],t[1]],v.fov||null];})()`),v);
  await p.waitForTimeout(2500);
  const buf=await p.screenshot({type:'jpeg',quality:88});fs.writeFileSync(`${out}/${prefix}_${name}.jpg`,buf);console.log(name);}
if(errs.length)console.log('ERRORS',[...new Set(errs)].slice(0,8));
await b.close();fs.rmSync(tmp);
