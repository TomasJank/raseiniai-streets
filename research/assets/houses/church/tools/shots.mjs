// fixed cameras on the two churches (c92 Ėmimo į Dangų, c219 cerkvė): node shots.mjs page.html outDir prefix [view ...]   (Metal GPU, headless)
// Model-frame cameras: X across the building, Y along it (church: X = east-ish, Y = north toward the towers; cerkvė: Y toward the
// bell tower, north-west), h = metres above the game's ground there. Photo cameras: lat/lon and compass heading of a Mapillary photo.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,out,prefix,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const V={
  // church: Commons 2010 north-front photo (bottom of the steps, north-west of the front)
  ch_north:{b:'ch',c:[-15,52,1.7],t:[-2,22,9],fov:50,tod:16},
  // Mapillary 2109368932968039 from Vytauto Didžiojo g. (its GPS puts the camera inside a house in the game: placed by eye on the road)
  ch_ssw:{b:'ch',c:[-21,-54,1.5],t:[0,-23,10],fov:58,tod:15},
  // the Commons (Vilensija) east view
  ch_east:{b:'ch',c:[42,6,1.6],t:[0,-2,8],fov:60,tod:15},
  // Commons (Vilensija) from the south-east corner of the churchyard
  ch_se:{b:'ch',c:[30,-30,1.7],t:[4,-2,9],fov:55,tod:15},
  ch_w:{b:'ch',c:[-40,-6,1.7],t:[0,0,9],fov:55,tod:15},
  ch_aerial:{b:'ch',c:[70,60,60],t:[0,0,4],fov:45,tod:13},
  ch_top:{b:'ch',c:[-10,0,140],t:[-10,0.01,0],fov:45,tod:13},
  ch_door:{b:'ch',c:[0,40,1.7],t:[0,24,4],fov:55,tod:15},
  ch_night:{b:'ch',c:[-15,52,1.7],t:[-2,22,9],fov:50,tod:23},
  // cerkvė: Commons 2013 tower-front photo (north-west of the tower, close, looking up)
  ce_front:{b:'ce',c:[-6,30,1.6],t:[0,12,9],fov:60,tod:15},
  // Commons 2011 photo: side elevation from the south-west
  ce_side:{b:'ce',c:[-21,-1,1.7],t:[0,0,8],fov:50,tod:15},
  // Mapillary 989345104100073 and 949009430801741, the street north-north-east of the cerkvė, looking south-west
  ce_road:{ll:[55.38380531882,23.120203372813],hd:230.2,f:.876,h:1.4,pitch:8,tod:15},
  ce_road2:{ll:[55.383716568731,23.1200209801],hd:231.3,f:.741,h:1.4,pitch:8,tod:15},
  ce_east:{b:'ce',c:[22,-14,1.7],t:[0,0,7],fov:55,tod:15},
  ce_aerial:{b:'ce',c:[40,-35,40],t:[0,0,4],fov:45,tod:13},
  ce_top:{b:'ce',c:[0,0,90],t:[0,0.01,0],fov:45,tod:13},
  ce_night:{b:'ce',c:[-6,30,1.6],t:[0,12,9],fov:60,tod:23},
};
let h=fs.readFileSync(file,'utf8');const a='camFeel(dt);';if(h.split(a).length!==2)throw new Error('hook');
h=h.replace(a,a+'if(window.__cam){camera.position.set(...__cam[0]);camera.lookAt(...__cam[1]);if(__cam[2]&&camera.fov!==__cam[2]){camera.fov=__cam[2];camera.updateProjectionMatrix();}}');
const o='function drawMini(){';h=h.replace(o,'window.__q=s=>eval(s);'+o);
const tmp=path.resolve(out,'_shots.html');fs.writeFileSync(tmp,h);
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1100,height:825}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+tmp);
await p.waitForFunction(()=>window.__q&&__q('world&&world.cars.length'),null,{timeout:180000,polling:500});
await p.evaluate(()=>{const L=document.getElementById('loader');if(L)L.hidden=true;for(const e of document.body.querySelectorAll('*'))if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.setProperty('visibility','hidden','important');});
await p.waitForTimeout(5000);
for(const [name,v] of Object.entries(V)){if(only.length&&!only.some(k=>name.startsWith(k)))continue;
  await p.evaluate(v=>__q(`(()=>{const v=${JSON.stringify(v)};let c,t,fov=v.fov||null;
    if(v.ll){const q=LL(...v.ll),a=v.hd*Math.PI/180,g=GY(q[0],q[1]);c=[q[0],g+v.h,q[1]];
      t=[q[0]+Math.sin(a)*10,g+v.h+Math.tan(v.pitch*Math.PI/180)*10,q[1]-Math.cos(a)*10];fov=2*Math.atan(.5/(4/3)/v.f)*180/Math.PI;}
    else{const id=v.b==='ch'?'c92':'c219',r=FX.recs.find(q=>q.id===id),P=r.pts,[i,j,ov,ou]=v.b==='ch'?[0,1,150,145]:[7,6,456,475];
      const dx=P[j][0]-P[i][0],dz=P[j][1]-P[i][1],l=Math.hypot(dx,dz),U=[dx/l,dz/l],Vv=[-U[1],U[0]];
      const at=q=>[Vv[0]*(q[0]+ov)+U[0]*(q[1]+ou),Vv[1]*(q[0]+ov)+U[1]*(q[1]+ou)],C=at(v.c),T=at(v.t);
      c=[C[0],GY(C[0],C[1])+v.c[2],C[1]];t=[T[0],GY(T[0],T[1])+v.t[2],T[1]];}
    tod=v.tod;weather.kind='clear';weather.amt=weather.want=0;
    if(player.mode==='car'){player.mode='foot';}player.x=c[0]+3;player.z=c[2]+3;
    for(const p of peds){if(Math.hypot(p.x-c[0],p.z-c[2])<60){p.x+=400;p.z+=400;}}
    for(const k of world.cars)if(Math.hypot(k.x-c[0],k.z-c[2])<40&&k!==player.car){k.x+=500;k.g.position.x+=500;}
    window.__cam=[c,t,fov];})()`),v);
  await p.waitForTimeout(2500);
  const buf=await p.screenshot({type:'jpeg',quality:88});fs.writeFileSync(`${out}/${prefix}_${name}.jpg`,buf);console.log(name);}
if(errs.length)console.log('ERRORS',[...new Set(errs)].slice(0,8));
await b.close();fs.rmSync(tmp);
