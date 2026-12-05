// carpaint checks (glossy paint, glass, lenses, dirt, cheap path, number plates): node test_carpaint.mjs page.html
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get CARS4(){return CARS4},get CP(){return CP},get S(){return gfxState},get PARKED(){return PARKED},
get ENV(){return ENV},get camera(){return camera},get CARS2_LAMP(){return CARS2_LAMP},THREE,renderer,perfLevel,
env(t,wx){tod=t;weather.kind=wx||'clear';weather.amt=weather.want=wx?1:0;weather.force=1e9;for(let i=0;i<60;i++)updateEnv(.05);},
car(k,col){const m=window.MYCAR||(window.MYCAR=player.car),s=window.SPOT||(window.SPOT=[m.x,m.z,m.h]);
  if(window.CUR&&window.CUR!==m){const i=world.cars.indexOf(CUR);if(i>=0)world.cars.splice(i,1);worldGroup.remove(CUR.g);}
  const F=k==='octavia2_pol'?CARS4.police:CARS4.models[k],c=newCar(s[0],s[1],s[2],0x8d9196,F);c.g.userData.body.children[0].material={color:new THREE.Color(col)};
  for(const q of peds){q.mode='hide';q.lead=null;}for(const p of pedMesh)p.visible=false;
  for(const d of world.cars.slice())if(d!==c&&Math.hypot(d.x-c.x,d.z-c.z)<40){if(d===m){d.x+=2000;d.z+=2000;syncCar(d);continue;}world.cars.splice(world.cars.indexOf(d),1);worldGroup.remove(d.g);}
  player.car=c;player.mode='car';player.x=c.x;player.z=c.z;player.h=c.h;camH=c.h;snapCamera();camera.updateMatrixWorld();return window.CUR=c;},
frame(pre){gfxRender();if(pre)pre();gfxRender();const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,d=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d);return d;},
mask(){const c=window.CUR;c.g.visible=false;const a=this.frame();c.g.visible=true;const b=this.frame(),m=[];
  for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)m.push(i);return m;},
stat(d,m){let r=0,g=0,b=0,cl=0;for(const i of m){r+=d[i];g+=d[i+1];b+=d[i+2];if(d[i]>=250&&d[i+1]>=250&&d[i+2]>=250)cl++;}const n=m.length||1;return{r:r/n,g:g/n,b:b/n,l:(r*.3+g*.59+b*.11)/n,clip:cl/n};},
ms(n=30){const gl=renderer.getContext(),px=new Uint8Array(4),t=[];for(let i=0;i<n;i++){const a=performance.now();gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t.push(performance.now()-a);}
  t.sort((a,b)=>a-b);return +t[n>>1].toFixed(2);},
ev:s=>eval(s),
// the camera 2.5 m off one end of a body (M: its local frame), level with its plate, framing about 0.9 m
aim(M,d,py,pz){const V=THREE.Vector3;this.f0=this.f0||camera.fov;camera.position.copy(new V(0,py,pz+d*2.5).applyMatrix4(M));camera.lookAt(new V(0,py,pz).applyMatrix4(M));camera.fov=20;camera.updateProjectionMatrix();camera.updateMatrixWorld();},
// dark (1) or not (0) at 20 points in each of the six glyph cells of the plate seen from aim
sig(M,d,py,pz){const px=this.frame(),gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,v=new THREE.Vector3(),out=[];
  for(const i of[0,1,2,4,5,6])for(let a=0;a<4;a++)for(let b=0;b<5;b++){v.set((-.2+i*.064+.045*(a+.5)/4)*d,py-.035+.07*(b+.5)/5,pz).applyMatrix4(M).project(camera);
    const k=(Math.round((v.y+1)/2*h)*w+Math.round((v.x+1)/2*w))*4;out.push(px[k]*.3+px[k+1]*.59+px[k+2]*.11<110?1:0);}return out;}};`;
fs.writeFileSync(dir+'_carpaint.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.addInitScript('window.__GFX={level:0};try{localStorage.clear()}catch(e){}');
await p.goto('file://'+dir+'_carpaint.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.CARS4.hi&&__t.S.comp&&__t.S.sky&&!document.querySelector('#boot'),null,{timeout:300000,polling:500});
await p.waitForTimeout(1500);
await p.keyboard.press('KeyH');await p.waitForTimeout(300);
const fails=[];
const check=async(name,fn)=>{let r;try{r=await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};

// a parked car's plate reads the same after the player takes it with E (parked: the instance; then a real car in its place)
{const rows=[];let ok=true;
  await p.evaluate(()=>{window.MYCAR=__t.player.car;__t.ev("tod=13;if(player.mode==='car')enterExit()");});
  await p.waitForFunction(()=>__t.ev("player.mode==='foot'&&!CE.ph"),null,{timeout:8000,polling:100}).catch(()=>{});
  for(let n=0;n<3;n++){
    const a=await p.evaluate(n=>__t.ev(`(()=>{const T=__t,TH=THREE,seen=window.__seen||(window.__seen=[]);for(const q of peds){q.mode='hide';q.lead=null;}for(const m of pedMesh)m.visible=false;
      const o=PARKED.cars.find(q=>{const F=CARS4.models[(LOT_GEOS[q.k]||0).cars4];if(!F||!F.M.plate||!F.M.plate[2]||seen.includes(F.key))return false;
        const M=worldGroup.matrixWorld.clone().multiply(new TH.Matrix4().compose(new TH.Vector3(q.x,q.y,q.z),q.q,new TH.Vector3(1,1,1))),c=new TH.Vector3(0,.8,F.M.plate[3]-3).applyMatrix4(M);
        return!world.cars.some(d=>Math.hypot(d.x-q.x,d.z-q.z)<12)&&!world.inBuilding(c.x,c.z)&&!PARKED.cars.some(r=>r!==q&&Math.hypot(r.x-c.x,r.z-c.z)<3)&&!world.inBuilding(q.x+Math.cos(q.h)*2.5,q.z-Math.sin(q.h)*2.5);});
      if(!o)return null;const F=CARS4.models[LOT_GEOS[o.k].cars4],P=F.M.plate;seen.push(F.key);window.__o=o;
      const M=worldGroup.matrixWorld.clone().multiply(new TH.Matrix4().compose(new TH.Vector3(o.x,o.y,o.z),o.q,new TH.Vector3(1,1,1)));
      player.x=o.x+Math.cos(o.h)*2.5;player.z=o.z-Math.sin(o.h)*2.5;player.h=o.h;T.aim(M,-1,P[2],P[3]);return{key:F.key,s:T.sig(M,-1,P[2],P[3])};})()`),n);
    if(!a){ok=false;rows.push(null);break;}
    await p.keyboard.press('KeyE');await p.waitForFunction(()=>__t.ev("player.mode==='car'&&!CE.ph"),null,{timeout:8000,polling:100}).catch(()=>{});
    const b=await p.evaluate(()=>__t.ev(`(()=>{const c=player.car,F=c.g.userData.car2,P=F.M.plate,B=c.g.userData.body.children[0];c.g.updateMatrixWorld(true);
      const at=Math.hypot(c.x-__o.x,c.z-__o.z);__t.aim(B.matrixWorld,-1,P[2],P[3]);const s=__t.sig(B.matrixWorld,-1,P[2],P[3]);enterExit();return{key:F.key,at,s};})()`));
    await p.waitForFunction(()=>__t.ev("player.mode==='foot'&&!CE.ph"),null,{timeout:8000,polling:100}).catch(()=>{});
    const diff=a.s.reduce((t,v,i)=>t+(v!==b.s[i]),0)/a.s.length,dark=a.s.reduce((t,v)=>t+v,0)/a.s.length;
    rows.push({key:a.key,taken:b.key===a.key&&b.at<1,dark:+dark.toFixed(2),diff:+diff.toFixed(2)});if(b.key!==a.key||b.at>=1||diff>.12||dark<.1)ok=false;}
  await p.evaluate(()=>__t.ev('camera.fov=__t.f0;camera.updateProjectionMatrix()'));
  console.log('plateSameWhenTaken',JSON.stringify({ok,rows}));if(!ok)fails.push('plateSameWhenTaken');}

await check('fleetPatched',()=>{const C=__t.CARS4,F=[...Object.values(C.models),...Object.values(C.extra),C.police],bad=F.filter(f=>!f.mat.userData.cp).map(f=>f.key);
  const an=F.filter(f=>f.tex.anisotropy!==16).map(f=>f.key);return{ok:!bad.length&&!an.length&&F.length>20,n:F.length,bad,an};});
await check('trafficParkedResprayPatched',()=>{const c=__t.car('e46_roh',0x2c6fb4),m=c.g.userData.body.children[0].material;
  const pk=__t.PARKED.meshes.filter(x=>x.geometry.userData.cars4||x.geometry.userData.cars4hi),pb=pk.filter(x=>!x.material.userData.cp).length;
  c.g.userData.body.children[0].material={color:new __t.THREE.Color(0x5a181c)};const r=c.g.userData.body.children[0].material;
  return{ok:m.userData.cp&&m.userData.paint.getHex()===0x2c6fb4&&r.userData.cp&&r.userData.paint.getHex()===0x5a181c&&pk.length>10&&!pb,parked:pk.length,parkedBad:pb};});
await check('shaderCompiles',()=>{__t.car('w124',0x17181a);__t.env(13);__t.frame();const gl=__t.renderer.getContext();let n=0;
  for(const q of __t.renderer.info.programs){for(const s of gl.getAttachedShaders(q.program))if(gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER&&/cpEnv/.test(gl.getShaderSource(s))){n++;if(!gl.getProgramParameter(q.program,gl.LINK_STATUS))return{ok:false};}}
  return{ok:n>0,programs:n};});
// a black car shows the sky: the reflection taken away (env cube black and analytic sky off) darkens it
await check('darkPaintReflects',()=>{__t.car('w124',0x17181a);__t.env(13);const m=__t.mask(),a=__t.stat(__t.frame(),m);
  const E=__t.CP.env,q=Object.getOwnPropertyDescriptor(E,'value');Object.defineProperty(E,'value',{get:()=>null,configurable:true});
  let b;try{b=__t.stat(__t.frame(),m);}finally{Object.defineProperty(E,'value',q);}
  return{ok:m.length>2000&&a.l-b.l>=6,px:m.length,withSky:+a.l.toFixed(1),without:+b.l.toFixed(1)};});
await check('whiteNotBlown',()=>{const out={};let ok=true;for(const[k,t]of[['e46_roh',13],['passat_b3',13],['audi80',13]]){__t.car(k,0xe6e6e1);__t.env(t);const m=__t.mask(),s=__t.stat(__t.frame(),m);out[k]=[+s.l.toFixed(1),+s.clip.toFixed(4)];if(s.clip>.02||s.l<80)ok=false;}return{ok,out};});
await check('lensGlowAtNight',()=>{const c=__t.car('w124',0x17181a);__t.env(23);c.g.userData.body.children[4].visible=false;const m=__t.mask(),N=__t.ENV.night;
  const a=__t.stat(__t.frame(),m),v=N.value;const b=__t.stat(__t.frame(()=>{N.value=0;}),m);N.value=v;c.g.userData.body.children[4].visible=true;
  return{ok:v>.8&&a.r-b.r>=1.5,red:[+a.r.toFixed(2),+b.r.toFixed(2)]};});
await check('lampQuadsBloom',()=>{const s=__t.CARS2_LAMP.onBeforeCompile.toString();return{ok:/\*=1\.5/.test(s)};});
await check('dirtGrowsInRain',()=>{__t.car('e46_roh',0xe6e6e1);__t.env(13);const m=__t.mask(),W=__t.ENV.wet,w=W.value,gl=__t.renderer.getContext(),H=gl.drawingBufferHeight,Wd=gl.drawingBufferWidth;
  let y0=1e9,y1=-1;for(const i of m){const y=Math.floor(i/4/Wd);y0=Math.min(y0,y);y1=Math.max(y1,y);}const lo=m.filter(i=>Math.floor(i/4/Wd)<y0+(y1-y0)*.3);
  const a=__t.stat(__t.frame(()=>{W.value=0;}),lo),b=__t.stat(__t.frame(()=>{W.value=1;}),lo);W.value=w;
  return{ok:lo.length>200&&a.l-b.l>=2,dry:+a.l.toFixed(1),wet:+b.l.toFixed(1),px:lo.length};});
await check('cheapPathLevel3',()=>{__t.perfLevel(3);const q=__t.CP.q.value;__t.car('punto1',0x1e2d4f);__t.env(13);const m=__t.mask(),s=__t.stat(__t.frame(),m);__t.perfLevel(0);
  return{ok:q===0&&__t.CP.q.value===1&&m.length>2000&&s.l>20,q,l:+s.l.toFixed(1)};});
// every car shows a plate at each end fleet.json sets (plate-coloured over the drawn rectangle: grey to white, the blue band, the
// black rim and letters; the paint red), and nothing at an end set to 0 (the render without the plate uniform is the same)
await check('platesWhereSet',()=>{const T=__t,TH=T.THREE,rows={},bad=[];T.env(13);
  for(const k of[...Object.keys(T.CARS4.models),'octavia2_pol']){const c=T.car(k,0xb03030),B=c.g.userData.body.children[0],P=c.g.userData.car2.M.plate||[0,0,0,0];c.g.updateMatrixWorld(true);
    for(const[d,py,pz]of[[1,P[0],P[1]],[-1,P[2],P[3]]]){const M=B.matrixWorld,y=py||(k==='sprinter'?.6:.5),z=pz||d*c.g.userData.car2.len/2;T.aim(M,d,y,z);
      const gl=T.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,v=new TH.Vector3(),q=[[-.268,-.059],[.268,.059]].map(([x,yy])=>{v.set(x,y+yy,z).applyMatrix4(M).project(T.camera);return[(v.x+1)/2*w,(v.y+1)/2*h];});
      const x0=Math.ceil(Math.min(q[0][0],q[1][0]))+2,x1=Math.floor(Math.max(q[0][0],q[1][0]))-2,y0=Math.ceil(Math.min(q[0][1],q[1][1]))+2,y1=Math.floor(Math.max(q[0][1],q[1][1]))-2;
      const A=T.frame(),U=T.renderer.properties.get(B.material).uniforms.uCpPl,v0=U.value;U.value=new TH.Vector4();const Bf=T.frame();U.value=v0;let n=0,col=0,ch=0;
      for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){const i=(yy*w+xx)*4,r=A[i],g=A[i+1],b=A[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);n++;
        if(mx-mn<40||b>r+50&&b>g+20)col++;if(Math.abs(r-Bf[i])+Math.abs(g-Bf[i+1])+Math.abs(b-Bf[i+2])>30)ch++;}
      const e=k+(d>0?'F':'R');rows[e]=py?[+(col/n).toFixed(2),+(ch/n).toFixed(2)]:ch;if(py?col/n<.85||ch/n<.3:ch>0)bad.push(e);}}
  T.ev('camera.fov=__t.f0;camera.updateProjectionMatrix()');return{ok:!bad.length,bad,rows};});
await check('renderMs',()=>{__t.car('e46_roh',0xe6e6e1);__t.env(13);const ms=__t.ms(30),I=__t.renderer.info;I.autoReset=false;I.reset();__t.frame();const r={calls:I.render.calls,tris:I.render.triangles};I.autoReset=true;return{ok:ms<200,ms,...r};});

await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
