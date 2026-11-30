// edges checks, shots and timing: node test_edges.mjs out.html base.html [shotdir]
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [out,base,shots='/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/work/edges/shots']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;fs.mkdirSync(shots,{recursive:true});
const o='function drawMini(){';
const api=`window.__t={get world(){return world},get GY(){return GY},get EDGE(){return typeof EDGE==='undefined'?null:EDGE},get worldGroup(){return worldGroup},get waterMat(){return waterMat},get PHONE(){return PHONE},get hasG(){return typeof EDGE_G!=='undefined'},
view(from,to){tod=13;weather.kind='clear';weather.amt=weather.want=0;
  for(const c of world.cars)c.g.visible=false;for(const m of pedMesh)m.visible=false;
  const gp=GY(to[0],to[2]);sun.position.set(to[0]+105,gp+85,to[2]+65);sun.target.position.set(to[0],gp,to[2]);sun.target.updateMatrixWorld();
  for(let i=0;i<40;i++)updateEnv(.05);
  camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();if(typeof perfTick==='function'){perfT=0;perfTick(.016);}
  gfxRender();return renderer.domElement.toDataURL('image/png');},
// GPU time (timer query) of n blocks of frame pairs drawn by draw(on) in the order off, on, on, off: water2 redraws its
// reflection every other frame, so a pair holds one of each, and the block cancels a drift in the GPU clock (or another job on
// the GPU; no sync between blocks, as the GPU idling for one shifts its clock). [median frame on, median frame off, median over blocks of the on-minus-off difference per frame]
async ab(n,draw){const gl=renderer.getContext(),x=gl.getExtension('EXT_disjoint_timer_query_webgl2'),px=new Uint8Array(4),qs=[],ON=[0,0,1,1,1,1,0,0];if(!x)return null;
  for(let i=0;i<8*n;i++){const q=gl.createQuery();gl.beginQuery(x.TIME_ELAPSED_EXT,q);draw(ON[i&7]);gl.endQuery(x.TIME_ELAPSED_EXT);qs.push(q);}gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  await new Promise(r=>setTimeout(r,300));if(gl.getParameter(x.GPU_DISJOINT_EXT))return null;
  const t=qs.map(q=>gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6),md=a=>a.sort((u,v)=>u-v)[a.length>>1],d=[];
  for(let k=0;k<n;k++){let s=0;for(let j=0;j<8;j++)s+=(ON[j]?1:-1)*t[k*8+j];d.push(s/4);}
  return[md(t.filter((v,i)=>ON[i&7])),md(t.filter((v,i)=>!ON[i&7])),md(d)];},
// pixels the mask turns near-black (luminance under 20) from plainly lit (40 or more), so a dark water's change of hue to mud of
// the same brightness is not counted: drawn with the mask moved
// out of reach and back, two frames each so water2's every-other-frame reflection is the same in both; also the masked view as a PNG
dark(from,to){this.view(from,to);const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,U=this.EDGE&&this.EDGE.U.uEdgeC.value,c=U&&U.clone();
  const grab=on=>{if(U)U.set(on?c.x:1e9,on?c.y:1e9);gfxRender();gfxRender();const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;};
  const off=grab(0),on=grab(1),url=renderer.domElement.toDataURL('image/png'),lum=(a,i)=>.3*a[i]+.59*a[i+1]+.11*a[i+2];let n=0;
  for(let i=0;i<on.length;i+=4)if(lum(on,i)<20&&lum(off,i)>=40)n++;return{n,px:w*h,url};},
// the mask's share of a frame: the same frame with the mask moved out of reach (every edge branch skipped)
maskAB(n){const U=EDGE.U.uEdgeC.value,c=U.clone();return this.ab(n,on=>{U.set(on?c.x:1e9,on?c.y:1e9);gfxRender();}).finally(()=>U.copy(c));},
// gmap old and new over the same 40 m of ground: pixels the new one draws near-black where the old one was plainly lit
gmapDark(cx,cz){const fs='varying vec2 vP;void main(){gl_FragColor=vec4(gmap(vec2('+cx+'.+vP.x*20.,'+cz+'.+vP.y*20.)),1.);}',
    mk=g=>new THREE.ShaderMaterial({uniforms:GMAP.U,vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:g+'\\n'+fs}),
    q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),S=new THREE.Scene(),gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;q.frustumCulled=false;S.add(q);
  const shot=g=>{q.material=mk(g);renderer.setRenderTarget(null);renderer.render(S,camera);const a=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);q.material.dispose();return a;};
  const o=shot(GMAP_GLSL),n=shot(EDGE_G),lum=(a,i)=>.3*a[i]+.59*a[i+1]+.11*a[i+2];let k=0;for(let i=0;i<n.length;i+=4)if(lum(n,i)<20&&lum(o,i)>=40)k++;return k;},
// gmap old against new over a whole screen of ground 40 m across (every pixel on the four-texel path)
gmapAB(n){const fs='varying vec2 vP;void main(){gl_FragColor=vec4(gmap(vec2(vP.x*20.+200.,vP.y*11.+350.)),1.);}',
    mk=g=>new THREE.ShaderMaterial({uniforms:GMAP.U,vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:g+'\\n'+fs}),
    M=[mk(GMAP_GLSL),mk(EDGE_G)],q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),M[0]),S=new THREE.Scene();q.frustumCulled=false;S.add(q);
  return this.ab(n,on=>{q.material=M[on];renderer.setRenderTarget(null);renderer.render(S,camera);});},
maskMs(){const E=this.EDGE;if(!E||!E.rt)return null;const gl=renderer.getContext(),px=new Uint8Array(4),a=[];
  for(let i=0;i<5;i++){E.c.set(1e9,1e9);const t=performance.now();edgeMask();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return a[2];}};`;
// raised sheet edges, from the QA sweep of the combined build (qa90 edges.json): the paving and soil bite at (-159.5, 811) where
// the old discard opened a black slit, a road by a pond, a square's paving, and the roads detector's two highest ribbon edges.
// Each from 1.6 m on foot and from .3 m, 4 m short of the edge (QA's ped and low views).
const RAISED=[['A',-159.5,811,-156.5,811,-1.57],['B',-158.5,810,-160.19,807.52,.6],['C',670,118.7,671.55,121.27,-2.6],['D',-215,-432,-217.8,-433.09,1.2],
  ['E',1068.59,703.61,1067.15,700.98,.5],['F',155.81,-1447.44,154.37,-1450.07,.5]];
// eye level (1.65 m) on foot: pavement by grass, pavement by bare soil, soil and grass, two pond shores
const V=[['pave_grass',[220.22,9.03,348.05],[215.75,6.93,363.8]],['pave_soil',[27.89,1.03,123.57],[19.85,-1.16,137.84]],
  ['soil_grass',[-78.58,-2.84,129.79],[-71.44,-4.26,115.05]],['pond_a',[887.04,8.69,1822.12],[877.19,5.44,1823.82]],['pond_b',[-2421.41,-13.39,411.14],[-2430.38,-16.08,415.55]]];
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const errs=[],res={};
// phone: a coarse pointer, so PHONE is set: the gmap change only, no mask
for(const [tag,file] of [['before',base],['after',out],['phone',out]]){
  const h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');
  fs.writeFileSync(dir+`_edges_${tag}.html`,h.replace(o,api+o));
  const p=await b.newPage(tag==='phone'?{isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:2}:{viewport:{width:1280,height:720}});
  // fixed quality level, so perf3's auto steps do not move the timing
  await p.addInitScript('window.__GFX={level:0,auto:false};');
  p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(tag+': '+m.text().slice(0,300))});
  await p.goto('file://'+dir+`_edges_${tag}.html`,{timeout:300000});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});await p.waitForTimeout(4000);
  res[tag]=await p.evaluate(([V,RAISED])=>{const T=__t,r={urls:{}};
    for(const [n,f,t] of V){if(T.PHONE&&n!=='pave_grass'&&n!=='pond_a')continue;T.view(f,t);r.urls[n]=T.view(f,t);}
    const E=T.EDGE;if(E){let sheets=0;T.worldGroup.traverse(o=>{if(o.isMesh&&o.material.userData&&o.material.userData.edges)sheets++;});
      const inMask=new Set(E.scene.children.map(q=>q.geometry));let missed=0;
      for(const o of T.worldGroup.children)if(o.isMesh&&(o.material===T.waterMat||o.material.userData.edges&&o.name!=='roadpaint')&&!inMask.has(o.geometry))missed++;
      r.edge={rt:!!E.rt,meshes:E.scene.children.length,sheets,missed,water:!!T.waterMat.userData.edges,near:Math.hypot(E.c.x-V[4][1][0],E.c.y-V[4][1][2])<E.step};}
    r.dark={};
    for(const [id,tx,tz,px,pz,ph] of RAISED){if(T.PHONE)break;const G=T.GY,t=[tx,G(tx,tz)+.2,tz],lx=tx-Math.sin(ph)*4,lz=tz-Math.cos(ph)*4;
      for(const [v,f] of [['ped',[px,G(px,pz)+1.6,pz]],['low',[lx,G(lx,lz)+.3,lz]]]){const d=T.dark(f,t);r.urls[`raised${id}_${v}`]=d.url;r.dark[`raised${id}_${v}`]=d.n/d.px;}}
    for(const [n,f,t] of V.filter(v=>/pond/.test(v[0]))){if(T.PHONE)break;const d=T.dark(f,t);r.dark[n]=d.n/d.px;}
    if(T.hasG){r.gmapDark={};for(const [id,tx,tz] of RAISED)r.gmapDark[id]=T.gmapDark(Math.round(tx),Math.round(tz));}
    return r;},[V,RAISED]);
  if(tag==='after')for(const [w,hh,k] of [[1280,720,'720'],[2560,1440,'1440']]){await p.setViewportSize({width:w,height:hh});await p.waitForTimeout(1500);
    res[tag]['t'+k]=await p.evaluate(async V=>{const o={};for(const v of [V[0],V[3]]){__t.view(v[1],v[2]);o['mask_'+v[0]]=await __t.maskAB(60);}o.gmap_fullscreen=await __t.gmapAB(60);return o;},V);}
  if(tag==='phone'){res[tag].phone=await p.evaluate(()=>__t.PHONE);await p.close();continue;}
  res[tag].maskMs=await p.evaluate(()=>__t.maskMs());
  await p.close();
}
await b.close();
const fails=[];const chk=(n,ok,i)=>{console.log(n,ok?'ok':'FAIL',i??'');if(!ok)fails.push(n);};
for(const t of ['before','after','phone'])for(const [n,u] of Object.entries(res[t].urls))fs.writeFileSync(`${shots}/${t}_${n}.png`,Buffer.from(u.split(',')[1],'base64'));
const A=res.after,B=res.before,E=A.edge||{};
chk('maskBuilt',E.rt&&E.meshes>0&&E.sheets>0&&E.water,JSON.stringify(E));
chk('maskFollowsCamera',E.near);
// swim adds the stream channels' water after buildExtra: every water and sheet mesh must have its mask copy
chk('maskHasEveryWaterAndSheet',E.missed===0,'missed '+E.missed);
// a bite shows ground at the sheet's own height, never the gap under a raised sheet or bank under the water: no near-black
// pixels the mask adds (.02% of the frame is about 180 px at 720p; the old slit at A was several hundred)
for(const [n,v] of Object.entries(A.dark))chk('noDarkBites_'+n,v<=2e-4,`${(v*100).toFixed(3)}% of the frame near-black with the mask only`+(B.dark[n]!=null?` (base ${(B.dark[n]*100).toFixed(3)}%)`:''));
// gmap where three or four classes meet (the paving, soil and grass corner at A): never near-black
for(const [n,v] of Object.entries(A.gmapDark||{}))chk('gmapNoBlack_'+n,v===0,v+' px near-black that the old gmap drew lit'+(B.gmapDark?` (base ${B.gmapDark[n]})`:''));
{const P=res.phone,e=P.edge||{};chk('phoneNoMask',P.phone&&!e.rt&&e.sheets===0&&!e.water,JSON.stringify({phone:P.phone,...e}));}
// budget: the mask's branches under .5 ms a frame at 1440p, gmap's four taps under .5 ms over a whole 1440p screen of ground
for(const k of ['720','1440'])for(const [n,v] of Object.entries(A['t'+k])){const d=v?v[2]:NaN;
  chk(`gpuCost_${n}_${k}`,d<(k==='720'?.25:.5),`GPU ms on ${v?.[0].toFixed(3)} off ${v?.[1].toFixed(3)} (+${d.toFixed(3)})`);}
console.log('mask refresh ms',A.maskMs==null?'-':A.maskMs.toFixed(2));
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log('shots',shots);
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');process.exit(fails.length?1:0);
