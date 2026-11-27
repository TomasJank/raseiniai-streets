// groundtex checks, shots and timing: node test_groundtex.mjs out.html base.html [shotdir]
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [out,base,shots='/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/work/groundtex/shots']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;fs.mkdirSync(shots,{recursive:true});
const o='function drawMini(){';
const api=`window.__t={get world(){return world},get player(){return player},get GY(){return GY},get GRT(){return typeof GRT==='undefined'?null:GRT},get PHONE(){return PHONE},resetToRoad,
size(w,h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();},
view(from,to,opt={}){
  tod=opt.tod??13;weather.kind=opt.rain?'rain':'clear';weather.amt=weather.want=opt.rain?1:0;
  for(const c of world.cars)c.g.visible=c===player.car&&!!opt.car;for(const m of pedMesh)m.visible=false;
  const gx=to[0],gz=to[2],gp=GY(gx,gz);sun.position.set(gx+105,gp+85,gz+65);sun.target.position.set(gx,gp,gz);sun.target.updateMatrixWorld();
  for(let i=0;i<40;i++)updateEnv(.05);
  camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();if(typeof perfTick==='function'){perfT=0;perfTick(.016);}renderer.render(scene,camera);
  const u=renderer.domElement.toDataURL('image/png');return u;},
ms(n){const gl=renderer.getContext(),a=[],px=new Uint8Array(4);for(let i=0;i<n;i++){const t=performance.now();gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return a[a.length>>1];}};`;
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const errs=[],res={};
for(const [tag,file] of [['before',base],['after',out]]){
  const h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');
  fs.writeFileSync(dir+`_groundtex_${tag}.html`,h.replace(o,api+o));
  const p=await b.newPage({viewport:{width:1280,height:720}});
  p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(tag+': '+m.text().slice(0,300))});
  await p.goto('file://'+dir+`_groundtex_${tag}.html`,{timeout:300000});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});await p.waitForTimeout(4000);
  res[tag]=await p.evaluate(async()=>{
    const T=__t,W=T.world,G=T.GY;T.resetToRoad();const c=T.player.car,s=Math.sin(c.h),k=Math.cos(c.h),x=c.x,z=c.z,y=G(x,z),r={urls:{}};
    const st=url=>new Promise(res=>{const im=new Image();im.onload=()=>{const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d');g.drawImage(im,0,0);
      const d=g.getImageData(0,0,im.width,im.height).data,m=[0,0,0];let det=0,n=0;
      for(let i=0;i<d.length;i+=4){m[0]+=d[i];m[1]+=d[i+1];m[2]+=d[i+2];}
      for(let yy=2;yy<im.height-2;yy+=3)for(let xx=2;xx<im.width-2;xx+=3){const i=(yy*im.width+xx)*4,j=i+8;det+=Math.abs(d[i+1]-d[j+1]);n++;}
      const px=d.length/4;res({m:m.map(v=>v/px),det:det/n});};im.src=url;});
    const V=[['street',[x-s*5,y+1.7,z-k*5],[x+s*30,y+.5,z+k*30],{}],['chase',[x-s*4.3+k*3.6,y+.95,z-k*4.3-s*3.6],[x+s*.1,y+.62,z+k*.1],{car:1}],['close',[x-s*2,y+3,z-k*2],[x+s*10,y,z+k*10],{}],['top',[x,y+55,z+.01],[x,y,z],{}]];
    for(const rain of [0,1])for(const [n,f,t,o] of V){const u=T.view(f,t,{...o,rain});r.urls[n+(rain?'_wet':'_day')]=u;r[n+(rain?'_wet':'_day')]=await st(u);}
    T.view([x,y+3,z],[x+s*30,y,z+k*30]);window.__cam=[[x,y+3,z],[x+s*30,y,z+k*30]];
    r.grt=T.GRT?{loaded:T.GRT.loaded}:null;return r;});
  for(const [w,h,k] of [[1280,720,'ms720'],[2560,1440,'ms1440']]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(1500);
    res[tag][k]=await p.evaluate(()=>{__t.view(...__cam);const a=[];for(let r=0;r<3;r++)a.push(__t.ms(40));return Math.min(...a);});}
  await p.close();
}
await b.close();
const fails=[];const chk=(n,ok,i)=>{console.log(n,ok?'ok':'FAIL',i??'');if(!ok)fails.push(n);};
for(const t of ['before','after'])for(const [n,u] of Object.entries(res[t].urls))fs.writeFileSync(`${shots}/${t}_${n}.png`,Buffer.from(u.split(',')[1],'base64'));
const A=res.after,B=res.before;
chk('tilesLoaded',A.grt&&A.grt.loaded);
for(const n of ['street_day','chase_day','top_day','street_wet','top_wet']){
  const dm=A[n].m.map((v,i)=>Math.abs(v-B[n].m[i])/B[n].m[i]);
  chk('mean_'+n,Math.max(...dm)<.08,dm.map(v=>v.toFixed(3)).join(','));
  chk('detail_'+n,A[n].det>B[n].det*1.15,`${B[n].det.toFixed(2)} -> ${A[n].det.toFixed(2)}`);
}
console.log('render ms (median, incl post)',JSON.stringify({before:[B.ms720,B.ms1440],after:[A.ms720,A.ms1440]}));
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');process.exit(fails.length?1:0);
