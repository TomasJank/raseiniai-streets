// fixed cameras on the bus station (c5290 + canopy c7167): node shots.mjs page.html outDir prefix [view ...]   (Metal GPU, headless)
// Station frame: origin the south corner of c5290 (where the box meets the canopy on the bus side), x along the south-east face
// towards the street (the box is x 0..20.9, the canopy x -30.4..0), y metres in towards the north-west (negative = out over the bays).
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out,prefix,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const V={
  photoA:{c:[31.7,-18.1,1.6],t:[9,4,3.2],tod:15,fov:44},     // Commons "Raseiniai, autob. stotis" (2019): east of the box, bus road and barriers
  photoB:{c:[-36,20,1.6],t:[-6,5,3.4],tod:15,fov:50},        // Commons "Raseiniai, a. stotis" (2019): from the loop road north-west of the canopy's end, along the departure bays
  arrivals:{c:[-40,-13,1.6],t:[-8,3,3.2],tod:15,fov:50},     // south-west, along the arrivals side
  street:{c:[36,12,1.7],t:[16,6,3],tod:15},                  // the street on the north-east, at the entrance
  nw:{c:[-8,30,1.7],t:[-6,6,3],tod:15},                      // the north-west road and car park side
  platform:{c:[-27,4,1.7],t:[0,5,2.5],tod:15},               // under the canopy, looking along the platform to the hall
  aerial:{c:[-60,-48,42],t:[-6,5,0],tod:13},
  top:{c:[-6,6,110],t:[-6,6.01,0],tod:13},
  night:{c:[31.7,-18.1,1.6],t:[9,4,3.2],tod:23,fov:44},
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
  await p.evaluate(v=>__q(`(()=>{const o=[-294.23203470499124,-87.05025000014075],U=[0.6211250425988191,-0.7837114784514868],N=[-0.7837114784514868,-0.6211250425988191],
    at=q=>[o[0]+U[0]*q[0]+N[0]*q[1],o[1]+U[1]*q[0]+N[1]*q[1]],v=${JSON.stringify(v)},c=at(v.c),t=at(v.t),g=GY(c[0],c[1]);
    tod=v.tod;weather.kind='clear';weather.amt=weather.want=0;
    if(player.mode==='car'){player.mode='foot';}{const dx=t[0]-c[0],dz=t[1]-c[1],l=Math.hypot(dx,dz)||1;player.x=c[0]-dx/l*3;player.z=c[1]-dz/l*3;}
    for(const p of peds){if(Math.hypot(p.x-c[0],p.z-c[1])<60){p.x+=400;p.z+=400;}}
    for(const k of world.cars)if(Math.hypot(k.x-c[0],k.z-c[1])<50&&k!==player.car){k.x+=500;k.g.position.x+=500;}
    window.__cam=[[c[0],g+v.c[2],c[1]],[t[0],GY(t[0],t[1])+v.t[2],t[1]],v.fov||50];})()`),v);
  await p.waitForTimeout(2500);
  const buf=await p.screenshot({type:'jpeg',quality:88});fs.writeFileSync(`${out}/${prefix}_${name}.jpg`,buf);console.log(name);}
if(errs.length)console.log('ERRORS',[...new Set(errs)].slice(0,8));
await b.close();fs.rmSync(tmp);
