// game shots from world positions: node shots.mjs page.html outDir views.json   (Metal GPU, headless, HUD hidden)
// views.json: {name:{c:[x,hAboveGround,z], t:[x,hAboveGround,z], fov, tod}}  or photo mode {lat,lon,ang,h,fov,t:[dist,height]}
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out,list]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const V=JSON.parse(fs.readFileSync(list,'utf8'));
let h=fs.readFileSync(file,'utf8');const a='camFeel(dt);';if(h.split(a).length!==2)throw new Error('hook');
h=h.replace(a,a+'if(window.__cam){camera.position.set(...__cam[0]);camera.lookAt(...__cam[1]);if(__cam[2]&&camera.fov!==__cam[2]){camera.fov=__cam[2];camera.updateProjectionMatrix();}}');
const o='function drawMini(){';h=h.replace(o,'window.__q=s=>eval(s);'+o);
const tmp=path.resolve(out,'_shots.html');fs.writeFileSync(tmp,h);
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1100,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+tmp);
await p.waitForFunction(()=>window.__q&&__q('world&&world.cars.length'),null,{timeout:300000,polling:500});
await p.evaluate(()=>{const L=document.getElementById('loader');if(L)L.hidden=true;for(const e of document.body.querySelectorAll('*'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.setProperty('visibility','hidden','important');});
await p.waitForTimeout(6000);
const v_labels=process.env.LABELS?process.env.LABELS.split(','):null;
for(const [name,v] of Object.entries(V)){
  await p.evaluate(v=>__q(`(()=>{const v=${JSON.stringify(v)};let c,t;
    if(v.lat!==undefined){let[x,z]=LL(v.lat,v.lon);const A=v.ang*Math.PI/180;if(v.snap){let best=400,bx=x,bz=z;for(const e of world.edges){const P=world.graph.get(e.a),Q=world.graph.get(e.b),dx=Q.x-P.x,dz=Q.z-P.z,t=Math.max(0,Math.min(1,((x-P.x)*dx+(z-P.z)*dz)/(dx*dx+dz*dz||1))),px=P.x+dx*t,pz=P.z+dz*t,d=(px-x)**2+(pz-z)**2;if(d<best){best=d;bx=px+Math.cos(A)*e.w/4;bz=pz+Math.sin(A)*e.w/4;}}x=bx;z=bz;}c=[x,GY(x,z)+(v.h||1.4),z];t=v.look?[v.look[0],GY(v.look[0],v.look[1])+(v.look[2]||4),v.look[1]]:[x+Math.sin(A)*30,c[1]+(v.t||0),z-Math.cos(A)*30];}
    else{c=[v.c[0],GY(v.c[0],v.c[2])+v.c[1],v.c[2]];t=[v.t[0],GY(v.t[0],v.t[2])+v.t[1],v.t[2]];}
    tod=v.tod||13;weather.kind='clear';weather.amt=weather.want=0;
    if(player.mode==='car'){player.mode='foot';}player.x=c[0]+30;player.z=c[2]+30;
    for(const p of peds){if(Math.hypot(p.x-c[0],p.z-c[2])<80){p.x+=400;p.z+=400;}}
    for(const k of world.cars)if(Math.hypot(k.x-c[0],k.z-c[2])<50&&k!==player.car){k.x+=500;k.g.position.x+=500;}
    window.__cam=[c,t,v.fov||null];})()`),v);
  await p.waitForTimeout(2500);
  if(v_labels){await p.evaluate(ids=>__q(`(()=>{document.querySelectorAll('.lbl').forEach(e=>e.remove());camera.updateMatrixWorld();for(const id of ${JSON.stringify(ids)}){const r=FX.recs.find(q=>q.id===id);if(!r)continue;let x=0,z=0;for(const q of r.pts){x+=q[0];z+=q[1];}x/=r.pts.length;z/=r.pts.length;const w=new THREE.Vector3(x,GY(x,z)+3,z).project(camera);if(w.z>1)continue;const d=document.createElement('div');d.className='lbl';d.textContent=id;d.style.cssText='position:fixed;visibility:visible;background:#ff0;color:#000;font:14px sans-serif;padding:1px 3px;z-index:99;left:'+((w.x+1)/2*innerWidth)+'px;top:'+((1-w.y)/2*innerHeight)+'px';document.body.appendChild(d);}})()`),v_labels);await p.waitForTimeout(300);}
  const buf=await p.screenshot({type:'jpeg',quality:88});fs.writeFileSync(`${out}/${name}.jpg`,buf);console.log(name);}
if(errs.length)console.log('ERRORS',[...new Set(errs)].slice(0,8));
await b.close();fs.rmSync(tmp);
