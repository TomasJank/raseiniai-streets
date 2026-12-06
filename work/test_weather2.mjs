// weather2 checks, shots and timing: node test_weather2.mjs out.html base.html [shotdir]   (Metal; exits 1 on a failed check)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [out,base,shots='/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/work/weather2/shots']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;fs.mkdirSync(shots,{recursive:true});
const o='function drawMini(){';
const api=`window.__t={get world(){return world},get player(){return player},get weather(){return weather},get ENV(){return ENV},get W4(){return typeof W4==='undefined'?null:W4},get w4Ponds(){return w4Ponds},
  get W2(){return typeof W2==='undefined'?null:W2},get W2T(){return typeof W2T==='undefined'?null:W2T},get SURF(){return SURF},get sinkS(){return sinkS},get w3Foot(){return w3Foot},get grass(){return grass},
  get GY(){return GY},get CENTRE(){return CENTRE},get cam(){return camera},get waterMesh(){return water2Mesh},KEY,w3Body,syncCar,renderer,get inWater(){return inWater},get driveCar(){return driveCar},get walk(){return walk},get updateEnv(){return updateEnv},get tod(){return tod},get updateGrass(){return updateGrass},
  get inWater0(){return typeof inWater0==='undefined'?null:inWater0},get w2Ice(){return typeof w2Ice==='undefined'?null:w2Ice},get w2Env(){return typeof w2Env==='undefined'?null:w2Env},
prog(m){const pr=renderer.properties.get(m.material).currentProgram;if(!pr)return '';const gl=renderer.getContext();return gl.getAttachedShaders(pr.program).map(x=>gl.getShaderSource(x)).join('');},
uni(m){return renderer.properties.get(m.material).uniforms;},
// weather held fixed: wxRules only sets the temperature; sim runs that many half-second steps of updateEnv first
env(o={}){wxRules=()=>{weather.temp=o.temp??2;};weather.force=1e9;weather.kind=o.kind||'clear';weather.amt=weather.want=o.amt??0;
  for(let i=0;i<(o.sim||0);i++)updateEnv(.5);
  if(o.cover!=null&&typeof W2!=='undefined')W2.cover=o.cover;if(o.ice!=null&&typeof W4!=='undefined')W4.ice.value=o.ice;
  tod=o.tod??13;weather.kind=o.kind||'clear';weather.amt=weather.want=o.amt??0;for(let i=0;i<3;i++)updateEnv(0);},
look(from,to,cars){for(const c of world.cars)c.g.visible=c===player.car&&!!cars;for(const m of pedMesh)m.visible=false;
  sun.target.position.set(to[0],to[1],to[2]);sun.target.updateMatrixWorld();
  camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();perfT=0;perfTick(.016);updateGrass(0);
  for(let i=0;i<3;i++)gfxRender();return renderer.domElement.toDataURL('image/png');},
px(){const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);gfxRender();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
  let m=0,white=0,n=0;for(let y=0;y<h*.6;y+=2)for(let x=0;x<w;x+=2){const i=(y*w+x)*4,l=(p[i]+p[i+1]+p[i+2])/3;m+=l;n++;if(l>(typeof LK!=='undefined'&&LK.tone?150:170)&&Math.max(p[i],p[i+1],p[i+2])-Math.min(p[i],p[i+1],p[i+2])<30)white++;}
  return{mean:+(m/n).toFixed(1),white:+(white/n).toFixed(3)};},
diff(a){const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);gfxRender();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
  if(!a)return p;let s=0;for(let i=0;i<p.length;i+=4)s+=Math.abs(p[i]-a[i])+Math.abs(p[i+1]-a[i+1])+Math.abs(p[i+2]-a[i+2]);return s/(p.length/4);},
ms(n){const gl=renderer.getContext(),a=[],px=new Uint8Array(4);for(let i=0;i<n;i++){const t=performance.now();gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return a[a.length>>1];},
pond(){const W=world,b=W.w3.find(b=>b.L!=null&&582>b.bb[0]&&582<b.bb[2]&&85>b.bb[1]&&85<b.bb[3]);let bx=0,bz=0,bd=-1;
  const sh=(x,z)=>{let d=1e9;for(const r of[b.p,...b.H])for(let i=0;i<r.length;i++){const a=r[i],c=r[(i+1)%r.length],dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}return d;};
  for(let x=b.bb[0];x<b.bb[2];x+=3)for(let z=b.bb[1];z<b.bb[3];z+=3)if(w3Body(x,z)===b){const d=sh(x,z);if(d>bd){bd=d;bx=x;bz=z;}}
  let v=b.p[0],bs=-1e9;for(const q of b.p)if(q[1]-bz>bs){bs=q[1]-bz;v=q;}const dx=v[0]-bx,dz=v[1]-bz,l=Math.hypot(dx,dz);
  this._sh=sh;return{L:b.L,c:[bx,bz],deep:bd,from:[v[0]+dx/l*4,b.L+3.2,v[1]+dz/l*4],to:[bx,b.L,bz],fill:[[bx-8,b.L+7,bz],[bx+12,b.L,bz+1]]};},
car(x,z,h){const c=player.car||world.cars[0];if(player.mode!=='car'){player.mode='car';player.car=c;}c.x=x;c.z=z;c.h=h;c.speed=0;c.trav=h;c.sunk=null;c.ride=null;syncCar(c);player.x=x;player.z=z;return c;}};`;
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const errs=[],res={};
const load=async(tag,file,ctx={})=>{const h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');
  fs.writeFileSync(dir+`_weather2_${tag}.html`,h.replace(o,api+o));
  const c=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,...ctx});const p=await c.newPage();
  await p.addInitScript(()=>{window.__GFX={auto:false};});
  p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(tag+': '+m.text().slice(0,300))});
  await p.goto('file://'+dir+`_weather2_${tag}.html`,{timeout:300000});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('loader').hidden,null,{timeout:300000});await p.waitForTimeout(4000);
  fs.unlinkSync(dir+`_weather2_${tag}.html`);return p;};
const fails=[];const chk=(n,ok,i)=>{console.log(ok?'PASS':'FAIL',n,JSON.stringify(i??''));if(!ok)fails.push(n);};
const save=(name,u)=>fs.writeFileSync(`${shots}/${name}.png`,Buffer.from(u.split(',')[1],'base64'));
// town: the square from the south-west, above the roofs; snow: falling at full strength (after: on top of a full cover)
const SNOW={kind:'snow',amt:1,temp:-2},STOP={kind:'clear',temp:-2};
for(const [tag,file] of [['before',base],['after',out]]){
  const p=await load(tag,file),r=res[tag]={};
  const V=await p.evaluate(()=>{const[x,z]=[__t.CENTRE.x??__t.CENTRE[0],__t.CENTRE.z??__t.CENTRE[1]],y=__t.GY(x,z);
    return{town:[[x-55,y+28,z+60],[x+10,y,z-5]],pond:__t.pond()};});
  const town=async(name,e)=>{const u=await p.evaluate(([V,e])=>{__t.env(e);return __t.look(...V.town);},[V,e]);save(`${tag}_${name}`,u);return p.evaluate(()=>__t.px());};
  const after=tag==='after';
  r.clear=await town('town_clear',{tod:13});
  r.snowNoon=await town('town_snow_noon',{...SNOW,tod:13,cover:after?1:null});
  r.snowDusk=await town('town_snow_dusk',{...SNOW,tod:19.6,cover:after?1:null});
  // snowfall over: before, the white goes with the flakes; after, it lies until a thaw
  r.stopped=await town('town_snow_stopped',{...STOP,tod:13,cover:after?1:null});
  if(after){r.half=await town('town_cover_half',{...STOP,tod:13,cover:.45});}
  // a cold pond (no ice any more), rain on the open pond
  const P=V.pond;
  const pondShot=async(name,e,car)=>{const u=await p.evaluate(([P,e,car])=>{__t.env(e);if(car){const k=Math.hypot(P.to[0]-P.from[0],P.to[2]-P.from[2]),dx=(P.to[0]-P.from[0])/k,dz=(P.to[2]-P.from[2])/k;__t.car(P.from[0]+dx*16-dz*2,P.from[2]+dz*16+dx*2,Math.atan2(dx,dz)+.7);}const u=__t.look(P.from,P.to,!!car);const st=__t.world.start;__t.car(st[0],st[1],st[2]);return u;},[P,e,car]);save(`${tag}_${name}`,u);};
  await pondShot('pond_cold',{kind:'clear',temp:-8,ice:0,cover:after?.8:null,tod:13},false);
  await pondShot('pond_rain',{kind:'rain',amt:1,temp:8,ice:0,cover:after?0:null,tod:13},false);
  const close=await p.evaluate(P=>{__t.env({kind:'rain',amt:1,temp:8,ice:0,cover:0,tod:13});return __t.look([P.to[0]-3,P.L+2.2,P.to[1]-3],[P.to[0]+4,P.L,P.to[1]+4]);},P);save(`${tag}_pond_rain_close`,close);
  // frame cost: snowy town, cold pond filling the screen, rain on the pond (whole frame incl. post, median of 5 x 20)
  r.ms=await p.evaluate(([V,after])=>{const rep=f=>{const a=[];for(let i=0;i<5;i++)a.push(f());a.sort((x,y)=>x-y);return +a[2].toFixed(2);},P=V.pond,t={};
    __t.env({kind:'snow',amt:1,temp:-2,tod:13,cover:after?1:null});__t.look(...V.town);t.snowTown=rep(()=>__t.ms(20));
    __t.env({kind:'clear',temp:-8,ice:0,cover:after?.8:null,tod:13});__t.look(...P.fill);t.coldPond=rep(()=>__t.ms(20));
    __t.env({kind:'rain',amt:1,temp:8,ice:0,cover:0,tod:13});__t.look(...P.fill);t.rainPond=rep(()=>__t.ms(20));
    __t.env({tod:13,cover:0});__t.look(P.from,P.to);t.shoreGrass=rep(()=>__t.ms(20));
    return t;},[V,after]);
  if(after){
    // the cover builds from snowfall, survives the end of it and melts with the temperature
    r.cover=await p.evaluate(()=>{const T=__t,E=T.ENV,o={};T.W2.cover=0;
      T.env({kind:'snow',amt:1,temp:-2});let s=0;while(E.snow.value<.95&&s<2000){T.updateEnv(.5);s++;}o.toWhiteS=s*.5;o.fall=E.fall.value;
      T.env({kind:'clear',temp:-2});for(let i=0;i<240;i++)T.updateEnv(.5);o.after2minCold=+E.snow.value.toFixed(2);o.fallAfter=E.fall.value;
      T.env({kind:'clear',temp:5});const h0=T.tod;s=0;while(E.snow.value>0&&s<4000){T.updateEnv(.5);s++;}o.thawS=s*.5;o.thawGameH=+((T.tod-h0+24)%24).toFixed(2);return o;});
    r.patchy=await p.evaluate(V=>{const o={};for(const c of[0,.25,.45,.7,1]){__t.env({kind:'clear',temp:-2,tod:13,cover:c});__t.look(...V.town);o[c]=__t.px();}return o;},V);
    // ruts: drive across the square on a full cover, then look down at the tracks; footprints from a walk
    r.ruts=await p.evaluate(V=>{const T=__t,P=T.player;T.env({kind:'clear',temp:-4,tod:13,cover:1});
      const st=T.world.start,c=T.car(st[0],st[1],st[2]);T.KEY.KeyW=true;for(let i=0;i<70;i++){T.driveCar(c,.033);T.updateEnv(.033);}T.KEY.KeyW=false;
      for(let i=0;i<30;i++){T.driveCar(c,.033);T.updateEnv(.033);}
      const D=T.W2T.d,nz=D.reduce((s,v)=>s+(v>0),0),at=(x,z)=>D[((Math.floor(z*2))&255)*256+((Math.floor(x*2))&255)];
      const fx=Math.sin(c.h),fz=Math.cos(c.h),wx=c.x-fx*1.25+fz*.75,wz=c.z-fz*1.25-fx*.75,mx=c.x-fx*6,mz=c.z-fz*6;
      const y=T.GY(c.x,c.z),cam=[[c.x-fx*14+fz*3,y+9,c.z-fz*14-fx*3],[c.x-fx*4,y,c.z-fz*4]];window.__rutCam=cam;
      const u=T.look(...cam,true);const withR=T.diff();const keep=D.slice();D.fill(0);T.W2T.u.value.needsUpdate=true;const dr=T.diff(withR);D.set(keep);T.W2T.u.value.needsUpdate=true;
      return{u,texels:nz,wheel:at(wx,wz),behind:at(mx-fz*.75,mz+fx*.75),drove:+Math.hypot(c.x-st[0],c.z-st[1]).toFixed(1),pixDiff:+dr.toFixed(2)};},V);
    save('after_ruts',r.ruts.u);delete r.ruts.u;
    r.ruts.grassFlat=await p.evaluate(()=>{const T=__t,s=T.prog(T.grass.mesh);return{loop:/uTrail/.test(s),tex:/uTrk/.test(s)};});
    r.feet=await p.evaluate(()=>{const T=__t,P=T.player,D=T.W2T.d;const x0=P.x+40,z0=P.z;P.mode='foot';P.car=null;let hits=0;
      for(let i=0;i<20;i++){P.x=x0+i*.8;P.z=z0;T.updateEnv(.05);}for(let i=2;i<19;i++){const x=x0+i*.8;if(D[((Math.floor(z0*2))&255)*256+((Math.floor(x*2))&255)]>0)hits++;}
      // toroidal window: 200 m on, the old texels are cleared, not shown at the new place
      const kx=Math.floor((x0+8)*2)&255,kz=Math.floor(z0*2)&255,was=D[kz*256+kx];P.x+=200;T.updateEnv(.05);const now=D[kz*256+kx];P.x-=200;T.updateEnv(.05);return{hits,was,afterMove:now};});
    // no ice: a pond stays water at -8 C (walkers and cars sink and drown there as before weather2)
    r.ice=await p.evaluate(P=>{const T=__t,o={},[x,z]=P.c;T.env({kind:'clear',temp:-8});for(let i=0;i<400;i++)T.updateEnv(.5);
      o.inWater=T.inWater(x,z);o.ground=T.world.ground(x,z);o.w4=!!T.W4;o.iceFn=!!T.w2Ice;return o;},P);
    // rain rings: the ring term moves the pond and wet-paving pixels; off when dry
    r.rings=await p.evaluate(V=>{const T=__t,P=V.pond,o={};T.env({kind:'rain',amt:1,temp:8,ice:0,cover:0,tod:13});
      T.look([P.to[0]-3,P.L+2.2,P.to[1]-3],[P.to[0]+4,P.L,P.to[1]+4]);const U=[T.waterMesh,...T.w4Ponds].map(m=>T.uni(m)).filter(Boolean);
      const a=T.diff();const keep=U.map(u=>u.uW2Wet);U.forEach(u=>u.uW2Wet={value:0});const d0=T.diff(a);U.forEach((u,i)=>u.uW2Wet=keep[i]);o.pond=+d0.toFixed(2);
      o.progs=[T.waterMesh,T.w4Ponds[0]].map(m=>({rings:/w2Rings/.test(T.prog(m)),ice:/aShore|uW4Ice/.test(T.prog(m))}));return o;},V);
  }
  await p.close();
}
{const p=await load('phone',out,{isMobile:true,hasTouch:true});
  res.phone=await p.evaluate(()=>{__t.env({kind:'rain',amt:1,temp:8,tod:13});__t.look([0,40,0],[30,0,30]);
    return{coarse:matchMedia('(pointer:coarse)').matches,water:/#define W2_LITE/.test(__t.prog(__t.waterMesh))};});
  await p.close();}
await b.close();
const A=res.after,B=res.before;console.log(JSON.stringify(res));
chk('cover builds in a few minutes of heavy snow',A.cover.toWhiteS>=60&&A.cover.toWhiteS<=300&&A.cover.fall>.9,A.cover);
chk('cover lies after the snow stops (below 0)',A.cover.after2minCold>.9&&A.cover.fallAfter===0,A.cover);
chk('a thaw at +5 C takes a few game hours',A.cover.thawGameH>=2&&A.cover.thawGameH<=5,A.cover.thawGameH);
chk('town stays white after the snow stops (before it vanished)',A.stopped.white>B.stopped.white+.15&&B.stopped.white<B.clear.white+.03,{before:B.stopped,after:A.stopped,clear:B.clear});
const pc=A.patchy;chk('cover is patchy, not a uniform fade',pc['0.45'].white>pc['0'].white+.05&&pc['0.45'].white<pc['1'].white-.05&&pc['0.25'].white<pc['0.45'].white,pc);
chk('ruts: wheels stamp the texture along the path',A.ruts.texels>40&&A.ruts.wheel>100&&A.ruts.drove>8,A.ruts);
chk('ruts show in the snow',A.ruts.pixDiff>.3,A.ruts.pixDiff);
chk('grass reads the rut texture, no trail loop',!A.ruts.grassFlat.loop&&A.ruts.grassFlat.tex,A.ruts.grassFlat);
chk('footprints stamped',A.feet.hits>=12,A.feet);
chk('window wraps without ghosts',A.feet.was>0&&A.feet.afterMove===0,A.feet);
const I=A.ice;
chk('no ice: the pond stays water at -8 C',I.inWater===true&&I.ground!==3&&!I.w4&&!I.iceFn,I);
chk('rain rings change the pond',A.rings.pond>.3&&A.rings.progs.every(q=>q.rings&&!q.ice),A.rings);
chk('phone: lite rings',res.phone.coarse&&res.phone.water,res.phone);
console.log('ms (1280x720, whole frame, median)',JSON.stringify({before:B.ms,after:A.ms}));
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');process.exit(fails.length?1:0);
