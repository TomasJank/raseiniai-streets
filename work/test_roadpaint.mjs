// roadpaint: marking flicker before/after, draw calls, shots. node test_roadpaint.mjs out.html base.html [shotdir]
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [out,base,shots='/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/work/roadpaint/shots']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;fs.mkdirSync(shots,{recursive:true});
const o='function drawMini(){';
const api=`window.__t={get world(){return world},get player(){return player},get GY(){return GY},get PHONE(){return PHONE},get scene(){return worldGroup},get renderer(){return renderer},resetToRoad,
setup(opt){tod=opt.tod??13;weather.kind=opt.rain?'rain':'clear';weather.amt=weather.want=opt.rain?1:0;
  for(const c of world.cars)c.g.visible=false;for(const m of pedMesh)m.visible=false;
  const gx=opt.at[0],gz=opt.at[2],gp=GY(gx,gz);sun.position.set(gx+105,gp+85,gz+65);sun.target.position.set(gx,gp,gz);sun.target.updateMatrixWorld();
  for(let i=0;i<40;i++)updateEnv(.05);perfT=0;if(typeof perfTick==='function')perfTick(.016);},
size(w,h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();},
shot(from,to){camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();gfxRender();return renderer.domElement.toDataURL('image/png');},
luma(from,to,box,k){camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();gfxRender();
  const gl=renderer.getContext(),H=gl.drawingBufferHeight,[x0,y0,w,h]=box.map(v=>v*k),d=new Uint8Array(w*h*4);
  gl.readPixels(x0,H-y0-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d);const L=new Float32Array(w*h/k/k);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;L[((y/k|0)*(w/k)+(x/k|0))]+=(.3*d[i]+.59*d[i+1]+.11*d[i+2])/k/k;}return L;},
mk(){const c=worldGroup.children.filter(o=>o.isMesh);const rp=c.find(o=>o.name==='roadpaint');if(rp)return rp;const f=c.filter(o=>o.material===c.find(q=>q.userData&&!q.userData.grass&&q.material.vertexColors&&q.receiveShadow&&!q.castShadow).material&&!o.userData.grass);return f[1];},
calls(){return renderer.info.render.calls;},
uSnow(){const m=worldGroup.children.find(o=>o.name==='roadpaint');if(!m)return null;const pr=renderer.properties.get(m.material).currentProgram;return pr?!!pr.getUniforms().map.uSnow:null;},
ms(n){const gl=renderer.getContext(),a=[],px=new Uint8Array(4);for(let i=0;i<n;i++){const t=performance.now();gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return a[a.length>>1];}};`;
const A0=[207.77,387.17],A1=[123.17,543.49];
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const errs=[],res={};
for(const [tag,file] of [['before',base],['after',out]])for(const phone of [true,false]){
  const k=tag+(phone?'_phone':'_desk'),h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');
  fs.writeFileSync(dir+`_roadpaint_${tag}.html`,h.replace(o,api+o));
  const ctx=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,isMobile:phone,hasTouch:phone});
  const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(k+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(k+': '+m.text().slice(0,300))});
  await p.goto('file://'+dir+`_roadpaint_${tag}.html`,{timeout:300000});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});await p.waitForTimeout(4000);
  res[k]=await p.evaluate(async([A0,A1])=>{
    const T=__t,G=T.GY,r={phone:T.PHONE,urls:{},flick:{}};T.size(1280,720);
    const dx=A1[0]-A0[0],dz=A1[1]-A0[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
    const at=(s,hh)=>[A0[0]+ux*s,G(A0[0]+ux*s,A0[1]+uz*s)+hh,A0[1]+uz*s];
    T.setup({at:at(60,0)});
    r.uSnow=null;
    const flick=(name,mk,box)=>{const cams=[...Array(8).keys()].map(mk),grab=k=>cams.map(([f,t])=>{const m=T.mk();m.visible=true;const a=T.luma(f,t,box,k);m.visible=false;const c=T.luma(f,t,box,k);m.visible=true;return a.map((v,j)=>Math.max(0,v-c[j]));});
      const F=grab(1);T.size(3840,2160);const R=grab(3);T.size(1280,720);
      const n=F[0].length;let bad=0,err=0,sig=0;
      for(let i=0;i<8;i++)for(let j=0;j<n;j++){const e=Math.abs(F[i][j]-R[i][j]);err+=e;sig+=R[i][j];if(e>25)bad++;}
      r.flick[name]={bad,err:+(err/8/n).toFixed(3),sig:+(sig/8/n).toFixed(3),n};};
    const mv=(i,hh,s0=5)=>{const o=.05*Math.sin(i*1.7),p=at(s0+i*.2,hh);return[p[0]-uz*o,p[1],p[2]+ux*o];};
    const far=i=>[mv(i,1.7),at(120,1.7)];
    flick('far',far,[620,360,38,22]);
    flick('farWide',far,[448,360,384,144]);
    flick('graze',i=>[mv(i,.5),at(120,.5)],[620,360,38,22]);
    flick('far2',i=>[mv(i,1.7,40),at(160,1.7)],[620,360,38,22]);
    r.calls=T.scene.children.length;
    r.urls.far_day=T.shot(at(5,1.7),at(120,1.7));
    r.urls.mid_day=T.shot(at(5,2.2),at(60,.3));
    r.urls.near_day=T.shot(at(10,3),at(25,0));
    r.urls.graze_day=T.shot(at(5,.5),at(120,.5));
    T.setup({at:at(60,0),rain:true});r.urls.far_wet=T.shot(at(5,1.7),at(120,1.7));r.urls.near_wet=T.shot(at(10,3),at(25,0));
    T.setup({at:at(60,0),tod:23});r.urls.far_night=T.shot(at(5,1.7),at(120,1.7));r.urls.near_night=T.shot(at(10,3),at(25,0));
    T.setup({at:at(60,0)});T.shot(at(5,1.7),at(120,1.7));r.uSnow=T.uSnow();
    const a=[];for(let q=0;q<3;q++)a.push(T.ms(40));r.ms720=Math.min(...a);
    return r;},[A0,A1]);
  await ctx.close();
}
await b.close();
const fails=[];const chk=(n,ok,i)=>{console.log(n,ok?'ok':'FAIL',i??'');if(!ok)fails.push(n);};
for(const [k,v] of Object.entries(res))for(const [n,u] of Object.entries(v.urls))fs.writeFileSync(`${shots}/${k.replace('_desk','')}_${n}.png`,Buffer.from(u.split(',')[1],'base64'));
for(const k of Object.keys(res))console.log(k,JSON.stringify({phone:res[k].phone,flick:res[k].flick,calls:res[k].calls,ms720:+res[k].ms720.toFixed(2)}));
chk('phonePathIsPhone',res.after_phone.phone&&!res.after_desk.phone);
for(const m of ['phone','desk']){const B=res['before_'+m].flick,Af=res['after_'+m].flick;
  chk('flickerFar_'+m,Af.far.err<=B.far.err,`${B.far.err} -> ${Af.far.err} (bad ${B.far.bad} -> ${Af.far.bad})`);
  chk('flickerWide_'+m,Af.farWide.err<=B.farWide.err,`${B.farWide.err} -> ${Af.farWide.err} (bad ${B.farWide.bad} -> ${Af.farWide.bad})`);
  chk('flickerGraze_'+m,Af.graze.err<=B.graze.err,`${B.graze.err} -> ${Af.graze.err} (bad ${B.graze.bad} -> ${Af.graze.bad})`);
  chk('flickerFar2_'+m,Af.far2.err<=B.far2.err,`${B.far2.err} -> ${Af.far2.err} (bad ${B.far2.bad} -> ${Af.far2.bad})`);
  chk('calls_'+m,res['after_'+m].calls<=res['before_'+m].calls,`${res['before_'+m].calls} -> ${res['after_'+m].calls}`);}
chk('snowWet uniforms reach the strip material',res.after_desk.uSnow===true);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');process.exit(fails.length?1:0);
