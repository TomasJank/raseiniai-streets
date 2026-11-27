// nature checks, shots and timing: node test_nature.mjs out.html base.html [shotdir]   (Metal; exits 1 on a failed check)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [out,base,shots='/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/work/nature/shots']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;fs.mkdirSync(shots,{recursive:true});
const o='function drawMini(){';
const api=`window.__t={get world(){return world},get player(){return player},get ENV(){return ENV},get weather(){return weather},get NAT(){return typeof NAT==='undefined'?null:NAT},get grass(){return grass},get camera(){return camera},get PERF(){return PERF},
  setTod(v){tod=v},
views(){const W=world,b=W.w3.find(b=>b.L!=null&&582>b.bb[0]&&582<b.bb[2]&&85>b.bb[1]&&85<b.bb[3]);let cx=0,cz=0;for(const q of b.p){cx+=q[0]/b.p.length;cz+=q[1]/b.p.length;}
  const shore=(dir,ahead)=>{let v=b.p[0],bs=-1e9;for(const q of b.p){const s=(q[0]-cx)*dir[0]+(q[1]-cz)*dir[1];if(s>bs){bs=s;v=q;}}
    const x=v[0]+dir[0]*4,z=v[1]+dir[1]*4;return[[x,GY(x,z)+1.9,z],[x+dir[0]*ahead,GY(x,z)+.2,z+dir[1]*ahead],[cx,b.L,cz]];};
  let tv=null;{const P=W.start;const T=[...TREES].sort((a,b)=>Math.hypot(a.s.center.x-P[0],a.s.center.z-P[1])-Math.hypot(b.s.center.x-P[0],b.s.center.z-P[1]));
  for(const t of T){const c=t.s.center;if(T.filter(o=>Math.hypot(o.s.center.x-c.x,o.s.center.z-c.z)<40).length<3)continue;
   for(let a=0;a<6.28&&!tv;a+=.5){const x=c.x+Math.cos(a)*6,z=c.z+Math.sin(a)*6;if(W.ground(x,z)===2){const fx=x+Math.cos(a)*7,fz=z+Math.sin(a)*7;tv=[[x,GY(x,z)+2,z],[c.x,GY(c.x,c.z)+.3,c.z]];}}if(tv)break;}}
  return{trees:tv,park:[0,1,2,3].map(i=>shore([[0,1],[1,0],[0,-1],[-1,0]][i],30)),pond:shore([0,1],30)[2],street:[[W.start[0],GY(W.start[0],W.start[1])+3,W.start[1]+9],[W.start[0],GY(W.start[0],W.start[1]),W.start[1]-6]]};},
view(from,to,opt={}){NAT_M(opt.m);tod=opt.tod??13;weather.kind=opt.rain?'rain':opt.snow?'snow':'clear';weather.amt=weather.want=opt.rain||opt.snow?1:0;weather.force=1e9;if(typeof W2!=='undefined')W2.cover=opt.snow?1:0;
  for(const c of world.cars)c.g.visible=false;for(const m of pedMesh)m.visible=false;
  sun.target.position.set(to[0],to[1],to[2]);sun.target.updateMatrixWorld();
  player.x=from[0];player.z=from[2];
  for(let i=0;i<40;i++)updateEnv(.05);
  camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();perfT=0;perfTick(.016);
  for(let i=0;i<4;i++){updateGrass(.016);gfxRender();}return renderer.domElement.toDataURL('image/png');},
ms(n){const gl=renderer.getContext(),a=[],px=new Uint8Array(4);for(let i=0;i<n;i++){const t=performance.now();updateGrass(.016);gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return a[a.length>>1];},
js(n){const t=performance.now();for(let i=0;i<n;i++)updateGrass(.016);return (performance.now()-t)/n;},
step(n,dt=.016){for(let i=0;i<n;i++)updateGrass(dt);}};
function NAT_M(m){if(typeof NAT!=='undefined')NAT.m=m??null;}`;
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const errs=[],res={};
const load=async(tag,file)=>{const h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');
  fs.writeFileSync(dir+`_nature_${tag}.html`,h.replace(o,api+o));
  const c=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1});const p=await c.newPage();
  await p.addInitScript(()=>{window.__GFX={auto:false};});
  p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(tag+': '+m.text().slice(0,300))});
  await p.goto('file://'+dir+`_nature_${tag}.html`,{timeout:300000});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('loader').hidden,null,{timeout:300000});await p.waitForTimeout(4000);
  fs.unlinkSync(dir+`_nature_${tag}.html`);return p;};
const fails=[];const chk=(n,ok,i)=>{console.log(ok?'PASS':'FAIL',n,JSON.stringify(i??''));if(!ok)fails.push(n);};
const save=(f,u)=>fs.writeFileSync(`${shots}/${f}.png`,Buffer.from(u.split(',')[1],'base64'));
const LOOKS=[['jul_noon',{m:6,tod:13},'park'],['may_noon',{m:4,tod:13},'park'],['jul_night',{m:6,tod:23},'pond'],['nov_dawn',{m:10,tod:5.6},'pond'],['oct_street',{m:9,tod:13},'street'],['oct_trees',{m:9,tod:13},'trees'],['oct_park',{m:9,tod:13},'park'],['nov_trees',{m:10,tod:15},'trees'],['jul_snow',{m:6,tod:13,snow:1},'park']];
for(const [tag,file] of [['before',base],['after',out]]){
  const p=await load(tag,file);const V=await p.evaluate(()=>__t.views());
  for(const [k,opt,w] of LOOKS){
    const vs=w==='park'?V.park:w==='pond'?[[V.park[0][0],V.pond]]:w==='trees'?[V.trees]:[V.street];
    for(let i=0;i<vs.length;i++){
      const args=w==='pond'?[[V.park[0][0][0],V.park[0][0][1]+2,V.park[0][0][2]],V.pond]:vs[i];
      save(`${tag}_${k}${vs.length>1?i:''}`,await p.evaluate(([f,t,op])=>__t.view(f,t,op),[args[0],args[1],opt]));}}
  const r=res[tag]={};
  r.park=await p.evaluate(a=>{__t.view(...a,{m:6,tod:13});const rep=f=>{const x=[];for(let i=0;i<7;i++)x.push(f());x.sort((u,v)=>u-v);return +x[3].toFixed(2);};return{frame:rep(()=>__t.ms(15)),js:rep(()=>__t.js(30))};},V.park[0].slice(0,2));
  r.autumn=await p.evaluate(a=>{__t.view(...a,{m:9,tod:13});const rep=f=>{const x=[];for(let i=0;i<7;i++)x.push(f());x.sort((u,v)=>u-v);return +x[3].toFixed(2);};return{frame:rep(()=>__t.ms(15)),js:rep(()=>__t.js(30))};},V.street);
  console.log(tag,JSON.stringify(r));
  if(tag==='after'){
    const s=await p.evaluate(a=>{const out={};
      __t.view(...a,{m:6,tod:13});out.julFl=__t.NAT.fl.visible;out.dbg=[__t.PERF.level,__t.grass.mesh.visible,__t.grass.world===__t.world,__t.NAT.m];
      __t.view(...a,{m:9,tod:13});out.octFl=__t.NAT.fl.visible;
      __t.view(...a,{m:6,tod:13,snow:1});out.snowU=__t.NAT.fl.userData.U.uSnow.value;
      __t.view(...a,{m:6,tod:23});out.ffVis=__t.NAT.ff.visible;out.ffN=__t.NAT.ff.userData.N;
      __t.view(...a,{m:6,tod:13});__t.step(2);out.ffDay=__t.NAT.ff.visible;
      return out;},V.park[0].slice(0,2));
    chk('flowers only May-Aug',s.julFl&&!s.octFl,s);chk('snow uniform wired',s.snowU>.9,s.snowU);
    chk('fireflies on a summer night, not by day',s.ffVis&&!s.ffDay,s);
    const lf=await p.evaluate(a=>{const out={};
      __t.view(...a,{m:9,tod:13});const L=__t.NAT.lf,S=L.S;__t.step(5);
      const alive=()=>{let n=0;for(let i=0;i<L.N;i++)if(S[i*11]<1e8)n++;return n;};out.alive=alive();out.vis=L.im.visible;
      let i=0;while(i<L.N&&S[i*11]>1e8)i++;const c=__t.world.cars[0],sx=c.x,sz=c.z,sp=c.speed,sh=c.h;
      c.x=S[i*11]-1;c.z=S[i*11+2];c.h=Math.PI/2;c.speed=12;const y0=S[i*11+1];__t.step(1);
      out.lifted=S[i*11+4]>0||S[i*11+3]>0.2;out.vx=S[i*11+3];
      c.x=sx;c.z=sz;c.speed=0;c.h=sh;let mx=0;for(let k=0;k<400;k++){__t.step(1);mx=Math.max(mx,S[i*11+1]-y0);}
      out.settled=S[i*11+4]===0&&S[i*11+3]===0&&S[i*11+5]===0&&Math.abs(S[i*11+8])<.01;out.rise=mx;
      __t.view(...a,{m:5,tod:13});__t.step(2);out.junVis=L.im.visible;
      __t.view(...a,{m:9,tod:13,snow:1});__t.step(2);out.snowVis=L.im.visible;
      return out;},V.street);
    chk('leaves populate',lf.alive>100&&lf.vis,lf);chk('car lifts a leaf',lf.lifted,lf);chk('leaf settles',lf.settled&&lf.rise>0,lf);chk('no leaves in June or under snow',!lf.junVis&&!lf.snowVis,lf);
    const mi=await p.evaluate(a=>{__t.view(...a,{m:10,tod:5.6});__t.step(2);const M=[...__t.NAT.mist.values()].flat();return{n:M.length,vis:M.filter(m=>m.visible&&m.material.opacity>.02).length};},V.park[0].slice(0,2));
    console.log('mist dawn',JSON.stringify(mi));
    const mn=await p.evaluate(a=>{__t.view(...a,{m:10,tod:13});__t.step(2);return[...__t.NAT.mist.values()].flat().filter(m=>m.visible).length;},V.park[0].slice(0,2));
    chk('mist at dawn only',mi.vis>0&&mn===0,{mi,mn});
  }
  await p.context().close();
}
chk('no page errors',errs.length===0,errs.slice(0,5));
console.log('ms',JSON.stringify(res));
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
