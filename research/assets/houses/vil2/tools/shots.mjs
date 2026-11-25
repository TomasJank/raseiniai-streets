// cameras on the two blocks: node shots.mjs page.html outDir prefix [view ...]   (Metal GPU, headless)
// A view is either a photo place {lat,lon,hd,f,eye} (f = focal as a fraction of the long side, 0.8 = 64 deg; 4:3 frame), or a block frame
// {id, c:[r,b,h], t:[r,b,h]} (r along the street face from its left corner seen from the street, b back into the plot, h above ground).
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out,prefix,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const V=JSON.parse(fs.readFileSync(new URL('./views.json',import.meta.url)));
let h=fs.readFileSync(file,'utf8');const a='camFeel(dt);';if(h.split(a).length!==2)throw new Error('hook');
h=h.replace(a,a+'if(window.__cam){camera.position.set(...__cam[0]);camera.lookAt(...__cam[1]);if(__cam[2]&&camera.fov!==__cam[2]){camera.fov=__cam[2];camera.aspect=__cam[3];camera.updateProjectionMatrix();}}');
const o='function drawMini(){';h=h.replace(o,'window.__q=s=>eval(s);'+o);
const tmp=path.resolve(out,'_shots.html');fs.writeFileSync(tmp,h);
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1024,height:768}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+tmp);
await p.waitForFunction(()=>window.__q&&__q('world&&world.cars.length'),null,{timeout:300000,polling:500});
await p.evaluate(()=>{const L=document.getElementById('loader');if(L)L.hidden=true;for(const e of document.body.querySelectorAll('*'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.setProperty('visibility','hidden','important');});
await p.waitForTimeout(6000);
for(const [name,v] of Object.entries(V)){if(only.length&&!only.includes(name))continue;
  await p.evaluate(v=>__q(`(()=>{const v=${JSON.stringify(v)};let c,t,eye=v.eye||1.4,tz;
    if(v.id){const r=FX.recs.find(q=>q.id===v.id),P=r.pts,A={c2909:[1,2],c2904:[3,2]}[v.id],p1=P[A[0]],p2=P[A[1]],l=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),R=[(p2[0]-p1[0])/l,(p2[1]-p1[1])/l],N=[R[1],-R[0]],
      at=q=>[p1[0]+R[0]*q[0]+N[0]*q[1],p1[1]+R[1]*q[0]+N[1]*q[1]];c=at(v.c);t=at(v.t);const g=GY(c[0],c[1]);window.__cam=[[c[0],g+v.c[2],c[1]],[t[0],GY(t[0],t[1])+v.t[2],t[1]],v.fov||50,1024/768];}
    else{const a=v.hd*Math.PI/180,[x0,z0]=LL(v.lat,v.lon),x=x0-Math.sin(a)*(v.back||0)+(v.dx||0),z=z0+Math.cos(a)*(v.back||0)+(v.dz||0),g=GY(x,z);c=[x,z];window.__cam=[[x,g+eye,z],[x+Math.sin(a)*10,g+eye-(v.tilt||0.1),z-Math.cos(a)*10],2*Math.atan(.5/(4/3)/(v.f||.8))*180/Math.PI,1024/768];}
    tod=v.tod||13;weather.kind='clear';weather.amt=weather.want=0;
    renderer.setPixelRatio(1);renderer.setSize(1024,768,false);
    if(player.mode==='car'){player.mode='foot';}player.x=c[0];player.z=c[1]+3;
    for(const p of peds){if(Math.hypot(p.x-c[0],p.z-c[1])<90){p.x+=400;p.z+=400;}}
    for(const k of world.cars)if(Math.hypot(k.x-c[0],k.z-c[1])<90&&k!==player.car){k.x+=500;k.g.position.x+=500;}
  })()`),v);
  await p.waitForTimeout(2500);
  const buf=await p.screenshot({type:'jpeg',quality:88});fs.writeFileSync(`${out}/${prefix}_${name}.jpg`,buf);console.log(name);}
if(errs.length)console.log('ERRORS',[...new Set(errs)].slice(0,8));
await b.close();fs.rmSync(tmp);
