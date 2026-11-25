// fixed cameras on the squares: node shots.mjs page.html outDir prefix [view ...]   (Metal GPU, headless)
// Cameras are [east, height above ground, south] metres from an anchor (lat, lon): x east, z south, as the game.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out,prefix,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const MON=[55.3811914,23.1170424],NGS=[55.37996,23.11481],PARK=[55.3839,23.1215];
const V={
  // the Commons photo of 10 July 2022 (Zidikai1): south-west of the monument on the paving, looking north-east at the municipality
  photo:{a:MON,c:[-7.8,1.5,11.8],t:[0,4.6,0],tod:15,fov:58},
  // the 2009 photo (E.giedraitis): about 25 m out in front, a little to the right
  photo09:{a:MON,c:[-12.2,1.6,21.2],t:[0,4.2,0],tod:12,fov:40},
  nw:{a:MON,c:[-18,1.7,-14],t:[0,4,0],tod:15},
  ne:{a:MON,c:[16,1.7,-12],t:[0,4,0],tod:15},
  se:{a:MON,c:[16,1.7,14],t:[0,4,0],tod:15},
  close:{a:MON,c:[-6,1.7,6],t:[0,4.5,0],tod:15,fov:60},
  aerial:{a:MON,c:[-60,45,55],t:[-12,0,0],tod:13},
  top:{a:MON,c:[-12,140,0],t:[-12,0,-.01],tod:13,fov:40},
  top2:{a:MON,c:[-12,75,12],t:[-12,0,11.99],tod:13,fov:60},
  beds:{a:MON,c:[-30,12,5],t:[-14,0,-20],tod:13,fov:60},
  night:{a:MON,c:[-7.8,1.5,11.8],t:[0,4.6,0],tod:23,fov:58},
  ngs:{a:NGS,c:[-30,1.7,25],t:[0,1,0],tod:14},
  ngs_top:{a:NGS,c:[0,120,0],t:[0,0,-.01],tod:13,fov:45},
  ngs_aerial:{a:NGS,c:[-45,35,45],t:[0,0,0],tod:13},
  park_top:{a:PARK,c:[0,260,0],t:[0,0,-.01],tod:13,fov:45},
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
  await p.evaluate(v=>__q(`(()=>{const v=${JSON.stringify(v)},[ax,az]=LL(...v.a),c=[ax+v.c[0],az+v.c[2]],t=[ax+v.t[0],az+v.t[2]],g=GY(c[0],c[1]);
    tod=v.tod;weather.kind='clear';weather.amt=weather.want=0;
    if(player.mode==='car'){player.mode='foot';}player.x=c[0]+.01;player.z=c[1]+.01;
    for(const p of peds){if(Math.hypot(p.x-c[0],p.z-c[1])<60){p.x+=400;p.z+=400;}}
    for(const k of world.cars)if(Math.hypot(k.x-c[0],k.z-c[1])<40&&k!==player.car){k.x+=500;k.g.position.x+=500;}
    window.__cam=[[c[0],g+v.c[1],c[1]],[t[0],GY(t[0],t[1])+v.t[1],t[1]],v.fov||null];})()`),v);
  await p.waitForTimeout(2500);
  const buf=await p.screenshot({type:'jpeg',quality:88});fs.writeFileSync(`${out}/${prefix}_${name}.jpg`,buf);console.log(name);}
if(errs.length)console.log('ERRORS',[...new Set(errs)].slice(0,8));
await b.close();fs.rmSync(tmp);
