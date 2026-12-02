// water4 checks, shots and timing: node test_water4.mjs out.html base.html [shotdir]   (Metal; exits 1 on a failed check)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [out,base,shots='/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/work/water4/shots']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;fs.mkdirSync(shots,{recursive:true});
const o='function drawMini(){';
const api=`window.__t={get world(){return world},get GY(){return GY},get PERF(){return PERF},get scene(){return scene},
  get W4(){return typeof W4==='undefined'?null:W4},get W4U(){return typeof W4U==='undefined'?null:W4U},get w4Ponds(){return typeof w4Ponds==='undefined'?[]:w4Ponds},
  get waterMesh(){return water2Mesh},get chanWater(){return world.swChan?world.swChan.water:null},get w4RT(){return typeof w4RT==='undefined'?null:w4RT},water3At,w3Body,inWater,
prog(m){const pr=renderer.properties.get(m.material).currentProgram;if(!pr)return '';const gl=renderer.getContext();return gl.getAttachedShaders(pr.program).map(x=>gl.getShaderSource(x)).join('');},
views(){const W=world,bx=(x,z)=>W.w3.find(b=>b.L!=null&&x>b.bb[0]&&x<b.bb[2]&&z>b.bb[1]&&z<b.bb[3]),b=bx(582,85),c=bx(381,-255),cen=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
  const shore=(b,dir)=>{const[cx,cz]=cen(b.p);let v=b.p[0],bs=-1e9;for(const q of b.p){const s=(q[0]-cx)*dir[0]+(q[1]-cz)*dir[1];if(s>bs){bs=s;v=q;}}
    const dx=v[0]-cx,dz=v[1]-cz,l=Math.hypot(dx,dz);return[[v[0]+dx/l*4,b.L+3.2,v[1]+dz/l*4],[cx,b.L,cz]];};
  const l=W.waterLines.reduce((m,l)=>l.w>m.w||l.w===m.w&&l.pts.length>m.pts.length?l:m);let i=l.pts.length>>1;while(i<l.pts.length-2&&Math.hypot(l.pts[i+1][0]-l.pts[i][0],l.pts[i+1][1]-l.pts[i][1])<12)i++;
  const a=l.pts[i],q=l.pts[i+1],w=l.w,L=Math.hypot(q[0]-a[0],q[1]-a[1]),ux=(q[0]-a[0])/L,uz=(q[1]-a[1])/L,px=a[0]-ux*6-uz*(w/2+2.5),pz=a[1]-uz*6+ux*(w/2+2.5),tx=a[0]+ux*25,tz=a[1]+uz*25;
  let bcx=0,bcz=0,bd=-1;for(let x=b.bb[0];x<b.bb[2];x+=3)for(let z=b.bb[1];z<b.bb[3];z+=3)if(w3Body(x,z)===b){let d=1e9;for(const r of[b.p,...b.H])for(const q of r)d=Math.min(d,Math.hypot(q[0]-x,q[1]-z));if(d>bd){bd=d;bcx=x;bcz=z;}}
  return{pond:shore(b,[0,1]),river:[[px,GY(px,pz)+2.2,pz],[tx,GY(tx,tz),tz]],small:shore(c,[1,0]),
    fill:[[bcx-8,b.L+7,bcz],[bcx+12,b.L,bcz+1]]};},
view(from,to,opt={}){
  tod=opt.tod??13;weather.kind=opt.rain?'rain':'clear';weather.amt=weather.want=opt.rain?1:0;
  for(const c of world.cars)c.g.visible=false;for(const m of pedMesh)m.visible=false;
  sun.target.position.set(to[0],to[1],to[2]);sun.target.updateMatrixWorld();
  for(let i=0;i<40;i++)updateEnv(.05);
  camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();perfT=0;perfTick(.016);
  for(let i=0;i<3;i++)gfxRender();return renderer.domElement.toDataURL('image/png');},
px(){const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);gfxRender();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
  const m=[0,0,0];for(let y=0;y<h*.4;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;m[0]+=p[i];m[1]+=p[i+1];m[2]+=p[i+2];}const n=w*Math.floor(h*.4);return m.map(v=>v/n);},
// the water meshes alone, ten draws per sample; one forced mirror render (before only); scene renders and draw calls over two frames
wms(n){const gl=renderer.getContext(),px=new Uint8Array(4),W=[water2Mesh,...(typeof w4Ponds==='undefined'?[]:w4Ponds)],a=[];
  for(let i=0;i<n;i++){const t=performance.now();for(let k=0;k<10;k++)for(const m of W)renderer.render(m,camera);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push((performance.now()-t)/10);}a.sort((x,y)=>x-y);return a[a.length>>1];},
mirms(n){const gl=renderer.getContext(),px=new Uint8Array(4),a=[];for(let i=0;i<n;i++){w4Mirror.last=null;const t=performance.now();w4Mirror();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return a[a.length>>1];},
calls(){const R=renderer,r0=R.render;let n=0,c=0;R.render=function(){r0.apply(this,arguments);n++;c+=R.info.render.calls;};try{gfxRender();gfxRender();}finally{R.render=r0;}return{renders:n,calls:c};},
ms(n){const gl=renderer.getContext(),a=[],px=new Uint8Array(4);for(let i=0;i<n;i++){const t=performance.now();gfxRender();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return a[a.length>>1];}};`;
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const errs=[],res={};
const load=async(tag,file,ctx={})=>{const h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');
  fs.writeFileSync(dir+`_water4_${tag}.html`,h.replace(o,api+o));
  const c=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,...ctx});const p=await c.newPage();
  await p.addInitScript(()=>{window.__GFX={auto:false};});
  p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(tag+': '+m.text().slice(0,300))});
  await p.goto('file://'+dir+`_water4_${tag}.html`,{timeout:300000});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('loader').hidden,null,{timeout:300000});await p.waitForTimeout(4000);
  fs.unlinkSync(dir+`_water4_${tag}.html`);return p;};
const fails=[];const chk=(n,ok,i)=>{console.log(ok?'PASS':'FAIL',n,JSON.stringify(i??''));if(!ok)fails.push(n);};
const LOOKS=[['noon',{tod:13}],['dusk',{tod:19.6}],['night',{tod:23}],['rain',{tod:13,rain:1}]];
for(const [tag,file] of [['before',base],['after',out]]){
  const p=await load(tag,file);
  const V=await p.evaluate(()=>__t.views());
  for(const v of ['pond','river','small'])for(const [k,opt] of LOOKS){const u=await p.evaluate(([f,t,o])=>__t.view(f,t,o),[...V[v],opt]);fs.writeFileSync(`${shots}/${tag}_${v}_${k}.png`,Buffer.from(u.split(',')[1],'base64'));}
  fs.writeFileSync(`${shots}/${tag}_fill_noon.png`,Buffer.from((await p.evaluate(V=>__t.view(...V.fill),V)).split(',')[1],'base64'));
  const r=res[tag]={};
  // pond filling the screen, 1280x720: median of 7 samples each (whole frame incl. post, the water meshes alone, one forced mirror render)
  r.t=await p.evaluate(V=>{__t.view(...V.fill);const rep=f=>{const a=[];for(let i=0;i<7;i++)a.push(f());a.sort((x,y)=>x-y);return +a[3].toFixed(2);},m=__t.w4RT!==null;
    const t={frame:rep(()=>__t.ms(20)),water:rep(()=>__t.wms(10))};
    if(m){t.mirror=rep(()=>__t.mirms(10));__t.PERF.level=4;t.frameNoMirror=rep(()=>__t.ms(20));__t.PERF.level=0;}t.calls=__t.calls();return t;},V);
  // pond-surface triangles (all three vertices at their body's level) in the merged and pond meshes; swim moved the stream ribbons into its channels.
  // Their area per pond against its outline's area: a lost or doubled triangle shows as a gap; a count would be pinned to the outlines
  r.waterVerts=await p.evaluate(()=>{const ar=r=>{let s=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];s+=p[0]*q[1]-q[0]*p[1];}return Math.abs(s)/2;},A=new Map();let n=0;
    for(const m of[__t.waterMesh,...__t.w4Ponds]){const P=m.geometry.attributes.position.array;
    for(let j=0;j<P.length;j+=9){const b=__t.w3Body((P[j]+P[j+3]+P[j+6])/3,(P[j+2]+P[j+5]+P[j+8])/3);if(b&&b.L!=null&&[1,4,7].every(k=>Math.abs(P[j+k]-b.L)<1e-3)){n++;
      A.set(b,(A.get(b)||0)+Math.abs((P[j+3]-P[j])*(P[j+8]-P[j+2])-(P[j+6]-P[j])*(P[j+5]-P[j+2]))/2);}}}
    const B=__t.world.w3.filter(b=>b.L!=null);let gap=0,at=null;
    for(const b of B){const d=Math.abs((A.get(b)||0)-ar(b.p)+b.H.reduce((s,r)=>s+ar(r),0));if(d>gap){gap=d;at=b.bb.map(Math.round);}}
    return{n,ponds:B.length,drawn:A.size,gap:+gap.toFixed(4),at};});
  if(tag==='after'){
    r.ponds=await p.evaluate(()=>__t.w4Ponds.map(q=>{const P=q.geometry.attributes.position.array;let bad=0;for(let i=1;i<P.length;i+=3)if(Math.abs(P[i]-q.userData.L)>1e-3)bad++;return{n:P.length/3,bad};}));
    r.merged=await p.evaluate(()=>{const g=__t.waterMesh.geometry,P=g.attributes.position.array,F=g.attributes.aFlow&&g.attributes.aFlow.array,big=new Set(__t.w4Ponds.map(q=>q.userData.L));
      const cw=__t.chanWater,P2=cw?cw.geometry.attributes.position.array:P,F2=cw?cw.geometry.attributes.aFlow.array:F;
      let inBig=0,pondFlow=0,river=0,flowing=0,down=0,up=0;const deep=(x,z)=>[[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]].every(([u,v])=>__t.water3At(x+u,z+v));
      for(let j=0;j<P.length;j+=9){const b=__t.w3Body((P[j]+P[j+3]+P[j+6])/3,(P[j+2]+P[j+5]+P[j+8])/3);if(b&&b.L!=null&&big.has(b.L)&&[1,4,7].every(k=>Math.abs(P[j+k]-b.L)<1e-3))inBig++;}
      for(let v=0;v<P.length/3;v++){const x=P[v*3],z=P[v*3+2],fx=F[v*2],fz=F[v*2+1],f=Math.hypot(fx,fz);
        if(deep(x,z)&&f)pondFlow++;if(cw||__t.water3At(x,z))continue;
        if(!__t.world.waterLines.some(l=>l.w>=3.5&&l.pts.some(q=>Math.hypot(q[0]-x,q[1]-z)<l.w)))continue;
        river++;if(f)flowing++;}
      if(cw)for(let v=0;v<P2.length/3;v++){river++;if(Math.hypot(F2[v*2],F2[v*2+1]))flowing++;}
      // each stream line with a drop of 1 m or more end to end: the flow at its middle points from the high end to the low end
      for(const l of __t.world.waterLines){const P0=l.pts[0],P1=l.pts[l.pts.length-1],dr=__t.GY(P0[0],P0[1])-__t.GY(P1[0],P1[1]);if(Math.abs(dr)<1)continue;
        const m=l.pts[l.pts.length>>1],n=l.pts[(l.pts.length>>1)-1]||l.pts[1];let bv=-1,bd=1e9;
        for(let v=0;v<P2.length/3;v+=1){const d=Math.hypot(P2[v*3]-m[0],P2[v*3+2]-m[1]);if(d<bd&&Math.hypot(F2[v*2],F2[v*2+1])){bd=d;bv=v;}}
        if(bv<0||bd>l.w)continue;const s=(F2[bv*2]*(m[0]-n[0])+F2[bv*2+1]*(m[1]-n[1]))*Math.sign(dr);if(s>0)down++;else up++;}
      return{inBig,pondFlow,river,flowing,down,up,hasFlow:!!F2,chan:!!cw};});
    r.progs=await p.evaluate(()=>[__t.prog(__t.waterMesh),__t.prog(__t.w4Ponds[0])].map(s=>({sea:/w4Sea/.test(s),mirror:/W4_MIRROR|uW4Mir/.test(s),oct:(s.match(/i<(\d)/)||[])[1],len:s.length})));
    r.sameMat=await p.evaluate(()=>__t.w4Ponds.every(q=>q.material===__t.waterMesh.material));
    r.amp=await p.evaluate(V=>{const A=o=>{__t.view(...V.small,o);return __t.W4U.uW4Amp.value;};return{day:A({tod:13}),rain:A({tod:13,rain:1}),night:A({tod:23})};},V);
  }
  await p.close();
}
// phone path: coarse pointer, two octaves
{const p=await load('phone',out,{isMobile:true,hasTouch:true});
  res.phone=await p.evaluate(()=>({coarse:matchMedia('(pointer:coarse)').matches,mirror:!!__t.w4RT,oct:(__t.prog(__t.waterMesh).match(/i<(\d)/)||[])[1]}));
  await p.close();}
await b.close();
const A=res.after,B=res.before;console.log(JSON.stringify(res));
chk('big ponds get their own flat meshes',A.ponds.length>=4&&A.ponds.every(q=>q.n>0&&!q.bad),A.ponds);
chk('no pond triangle is lost or doubled',A.waterVerts.drawn===A.waterVerts.ponds&&A.waterVerts.ponds>=B.waterVerts.ponds&&A.waterVerts.gap<.05,{before:B.waterVerts,after:A.waterVerts});
chk('merged mesh keeps no big-pond triangle',A.merged.inBig===0,A.merged.inBig);
chk('rivers and stream channels flow, ponds do not',A.merged.hasFlow&&A.merged.pondFlow===0&&A.merged.flowing>A.merged.river*.8,A.merged);
chk('flow runs downhill',A.merged.down>=10&&A.merged.up<=A.merged.down*.1,{down:A.merged.down,up:A.merged.up});
chk('big ponds draw with the small ponds\' material and program, no mirror',A.sameMat&&A.progs[0].sea&&!A.progs[0].mirror&&A.progs[0].len===A.progs[1].len&&A.progs[0].oct==='3',{sameMat:A.sameMat,progs:A.progs});
chk('no mirror pass: fewer scene renders than with the mirror',!A.t.mirror&&A.t.calls.renders<B.t.calls.renders,{before:B.t.calls,after:A.t.calls});
chk('rain roughens, night calms',A.amp.rain>A.amp.day*1.5&&A.amp.night<A.amp.day*.6,A.amp);
chk('phone: coarse pointer, 2 octaves, no mirror',res.phone.coarse&&res.phone.mirror===false&&res.phone.oct==='2',res.phone);
console.log('ms, pond filling the screen at 1280x720 (median of 7)',JSON.stringify({before:B.t,after:A.t}));
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');process.exit(fails.length?1:0);
