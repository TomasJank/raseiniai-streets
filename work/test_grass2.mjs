// grass2 checks, shots and timing: node test_grass2.mjs out.html base.html [shotdir]   (Metal; exits 1 on a failed check)
// Tufts are drawn alone from above into a float target (world height in red) over 60 m squares at a lawn, a verge by parked cars,
// a street, a yard, Gvidas's house and a pond, and every covered pixel is checked against the grass map, GRASS_MASK, buildings
// and water. Cost is GPU time (timer queries) of whole frames with the grass on and off taking turns.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [out,base,shots='/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/work/grass2/shots']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;fs.mkdirSync(shots,{recursive:true});
const o='function drawMini(){';
const api=`window.__t={get world(){return world},get ok(){return typeof grass!=='undefined'&&!!grass},get G2(){return typeof G2==='undefined'?null:G2},get PHONE(){return PHONE},
clear(){tod=13;weather.kind='clear';weather.amt=weather.want=0;weather.force=999;for(const c of world.cars)c.g.visible=false;for(const m of pedMesh)m.visible=false;},
view(from,to,px,pz,pre){this.clear();player.x=px??to[0];player.z=pz??to[2];if(pre)pre();
  const gp=GY(to[0],to[2]);sun.position.set(to[0]+105,gp+85,to[2]+65);sun.target.position.set(to[0],gp,to[2]);sun.target.updateMatrixWorld();
  for(let i=0;i<40;i++)updateEnv(.05);camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();updateGrass(.016);
  if(typeof perfTick==='function'){perfT=0;perfTick(.016);}
  gfxRender();return renderer.domElement.toDataURL('image/png');},
spots(){const g=(x,z,d)=>[x,GY(x,z)+d,z],S={};
  S.lawn=[g(-236.5,7.7,1.65),g(-224.5,9.7,.2)];
  {const [x,z,h]=[-519.98,-224.36,1.019],fx=Math.sin(h),fz=Math.cos(h),a=[x-fx+fz*5.5,z-fz-fx*5.5],b=[x+fx*.5+fz*1.2,z+fz*.5-fx*1.2];S.verge=[g(a[0],a[1],2.6),g(b[0],b[1],.3)];}
  {const A=[-143.5,202.7],B=[-181.9,251.9],L=Math.hypot(B[0]-A[0],B[1]-A[1]),dx=(B[0]-A[0])/L,dz=(B[1]-A[1])/L,cx=A[0]+dx*14-dz*1.6,cz=A[1]+dz*14+dx*1.6,c=world.cars[0];
    S.chase=[g(cx-dx*6.5,cz-dz*6.5,2.4),g(cx+dx*8,cz+dz*8,.9),cx,cz,()=>{c.g.visible=true;c.g.position.set(cx,GY(cx,cz),cz);c.g.rotation.set(0,Math.atan2(dx,dz),0);c.g.updateMatrixWorld(true);}];}
  {const [x,z,h]=[466.9,368.4,-2.258],fx=Math.sin(h),fz=Math.cos(h);S.yard=[g(x-fx*9-fz*3,z-fz*9+fx*3,1.65),g(x+fx*4,z+fz*4,.6)];}
  return S;},
// the tufts alone from above (perf2 takes small far meshes off layer 0, which the grass map's camera also sees, so the camera
// goes to the spot first): [covered, on no grass, in a mask, in a building, in water, height off the ground out of range, max height]
probe(cx,cz){const G=G2,N=GR_PX,S=GR_S,M=384,E=30,hm=new Uint16Array(N*N*4),H=THREE.DataUtils.fromHalfFloat;
  player.x=cx;player.z=cz;camera.position.set(cx,GY(cx,cz)+1.7,cz);camera.updateMatrixWorld();perfT=0;perfTick(.016);grassMap(cx,cz);renderer.readRenderTargetPixels(grass.rt,0,0,N,N,hm);
  const rt=new THREE.WebGLRenderTarget(M,M,{type:THREE.FloatType}),buf=new Float32Array(M*M*4),cam=new THREE.OrthographicCamera(-E,E,E,-E,1,3000);cam.up.set(0,0,-1);
  cam.position.set(cx,1500,cz);cam.lookAt(cx,0,cz);cam.updateMatrixWorld();
  const m0=G.mesh.material,m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{m0.onBeforeCompile(sh);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\\nvarying float vWY;').replace('#include <project_vertex>','#include <project_vertex>\\nvWY=(modelMatrix*vec4(transformed,1.)).y;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\\nvarying float vWY;').replace('#include <dithering_fragment>','#include <dithering_fragment>\\ngl_FragColor=vec4(vWY,1.,0.,1.);');};
  m.customProgramCacheKey=()=>'g2probe';
  const sc=new THREE.Scene(),q=new THREE.Mesh(G.mesh.geometry,m);q.frustumCulled=false;sc.add(q);grass.U.uCam.value.set(cx,cz);
  const was=renderer.getRenderTarget(),cc=new THREE.Color(),ca=renderer.getClearAlpha();renderer.getClearColor(cc);
  renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(sc,cam);renderer.readRenderTargetPixels(rt,0,0,M,M,buf);
  renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);rt.dispose();m.dispose();
  const tx=(x,z,c)=>{const i=Math.floor((x-cx)/S*N+N/2),j=Math.floor((cz-z)/S*N+N/2);return H(hm[(Math.min(N-1,Math.max(0,j))*N+Math.min(N-1,Math.max(0,i)))*4+c]);};
  const L=[];for(const k in GRASS_MASK)for(const r of GRASS_MASK[k])if(Math.abs(r[0]-cx)<E+20&&Math.abs(r[1]-cz)<E+20)L.push(r);
  const inMask=(x,z)=>L.some(([mx,mz,hx,hz,a])=>{a=a||0;const dx=x-mx,dz=z-mz,u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a);return Math.abs(u)<hx-.6&&Math.abs(v)<hz-.6;});
  // a footprint or water outline and the mesh drawn for it differ by up to a metre; the grass map follows the drawn mesh
  const deep=f=>(x,z)=>f(x,z)&&f(x+1,z)&&f(x-1,z)&&f(x,z+1)&&f(x,z-1);const bld=deep((x,z)=>world.inBuilding(x,z)),wat=deep((x,z)=>inWater(x,z));
  // props, found independently of grass2's own pass: instances of instanced meshes (not InstancedMesh2) whose base is within 60 cm
  // of the ground and under 3 m tall, as boxes in their own space; in = 30 cm inside the box (a tuft leans up to that far over an
  // edge), ring = up to 60 cm outside it
  const P=new Map(),Mx=new THREE.Matrix4(),A=new THREE.Vector3(),B=new THREE.Vector3(),V=new THREE.Vector3(),ck=(x,z)=>Math.floor(x/2)+','+Math.floor(z/2);
  worldGroup.traverse(o=>{if(!o.isInstancedMesh||o.isInstancedMesh2||!o.visible||!o.count)return;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;o.updateMatrixWorld();
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,Mx);Mx.premultiply(o.matrixWorld);A.set((b.min.x+b.max.x)/2,b.min.y,(b.min.z+b.max.z)/2).applyMatrix4(Mx);
      if(Math.abs(A.x-cx)>E+4||Math.abs(A.z-cz)>E+4)continue;B.set((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)/2).applyMatrix4(Mx);
      if(Math.abs(A.y-GY(A.x,A.z))>=.6||B.y-A.y>=3)continue;const q={inv:Mx.clone().invert(),b,s:Mx.getMaxScaleOnAxis(),y:A.y,o,i},R=b.max.distanceTo(b.min)*q.s/2+.6;
      for(let x=A.x-R;x<=A.x+R+2;x+=2)for(let z=A.z-R;z<=A.z+R+2;z+=2){const k=ck(x,z);if(!P.has(k))P.set(k,[]);P.get(k).push(q);}}});
  const at=(x,z)=>{let st=0;for(const q of P.get(ck(x,z))||[]){V.set(x,q.y+.05,z).applyMatrix4(q.inv);const b=q.b,d=.3/q.s,e=.6/q.s;
      if(V.x>b.min.x+d&&V.x<b.max.x-d&&V.z>b.min.z+d&&V.z<b.max.z-d)return q;if(V.x>b.min.x-e&&V.x<b.max.x+e&&V.z>b.min.z-e&&V.z<b.max.z+e)st=1;}return st;};
  // a box is not a footprint (a bench's gap, a cross's arms): a tuft pixel inside one counts if a ray from above meets that instance
  const rc=new THREE.Raycaster(),hit=(rc.layers.enableAll(),(x,z,q)=>{rc.set(V.set(x,q.y+5,z),new THREE.Vector3(0,-1,0));return rc.intersectObject(q.o,false).some(h=>h.instanceId===q.i);});
  const r={cov:0,noGrass:0,mask:0,building:0,water:0,prop:0,badH:0,maxH:0,masks:L.length,props:0,ring:[0,0],grass:[0,0],ex:[]};
  for(const l of P.values())r.props+=l.length;
  for(let j=0;j<M;j++)for(let i=0;i<M;i++){const p=(j*M+i)*4,c=buf[p+1]>=.5,x=cx-E+(i+.5)/M*2*E,z=cz+E-(j+.5)/M*2*E,st=P.size?at(x,z):0;
    if(tx(x,z,1)>=.5){r.grass[0]++;if(c)r.grass[1]++;if(st===1){r.ring[0]++;if(c)r.ring[1]++;}}
    if(!c)continue;r.cov++;if(st.o&&hit(x,z,st)){r.prop++;if(r.ex.length<4)r.ex.push(['prop',+x.toFixed(2),+z.toFixed(2)]);}
    let g=false,gy=0,gd=1e9;
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const xx=x+a*S/N,zz=z+b*S/N;if(tx(xx,zz,1)>=.5){g=true;const d=a*a+b*b;if(d<gd){gd=d;gy=tx(xx,zz,0);}}}
    if(!g){r.noGrass++;continue;}
    const ex=k=>{r[k]++;if(r.ex.length<4)r.ex.push([k,+x.toFixed(2),+z.toFixed(2)]);};if(inMask(x,z))ex('mask');if(bld(x,z))ex('building');if(wat(x,z))ex('water');
    const dh=buf[p]-gy;r.maxH=Math.max(r.maxH,dh);if(dh<-.15||dh>.95)r.badH++;}
  // tuft cover just outside props against cover on all grass of the square (1 = no bald ring)
  r.ringRatio=r.ring[0]>200?+((r.ring[1]/r.ring[0])/(r.grass[1]/r.grass[0])).toFixed(2):null;
  r.cov/=M*M;grass.cx=1e9;return r;},
// GPU time (timer query) of frames drawn by draw(on) in off,on,on,off blocks: water2 refreshes its reflection every other frame,
// so plain alternation charged that to whichever side got the odd frames (1.8 ms on identical frames). [median on, median off,
// median block difference]
async ab(n,draw){const gl=renderer.getContext(),x=gl.getExtension('EXT_disjoint_timer_query_webgl2'),px=new Uint8Array(4),qs=[],P=[0,1,1,0];if(!x)return null;
  for(let i=0;i<4*n;i++){const q=gl.createQuery();gl.beginQuery(x.TIME_ELAPSED_EXT,q);draw(P[i&3]);gl.endQuery(x.TIME_ELAPSED_EXT);qs.push(q);if(i%8==7)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);}
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);await new Promise(r=>setTimeout(r,300));if(gl.getParameter(x.GPU_DISJOINT_EXT))return null;
  const t=qs.map(q=>gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6),md=a=>a.sort((u,v)=>u-v)[a.length>>1],d=[];
  for(let i=0;i<t.length;i+=4)d.push((t[i+1]+t[i+2]-t[i]-t[i+3])/2);
  return[md(t.filter((v,i)=>P[i&3])),md(t.filter((v,i)=>!P[i&3])),md(d)];},
// tufts on/off, blades on/off and tufts against blades in one page; the base page has only the blades
async cost(n){const T=this.G2,M=grass.mesh,r={};
  const set=(tufts,on)=>{M.visible=on;if(T&&T.mesh){T.mesh.visible=tufts;M.material.visible=!tufts;}};
  if(T&&T.mesh)r.tufts=await this.ab(n,on=>{set(true,!!on);gfxRender();});
  r.blades=await this.ab(n,on=>{set(false,!!on);gfxRender();});
  if(T&&T.mesh)r.vs=await this.ab(n,on=>{set(!!on,true);gfxRender();});
  updateGrass(0);return r;},
// the same with only the grass, the ground under it and the lights drawn (layer 3, no shadow-map update): small frames, so the
// grass's own share is resolved where the whole frame's noise from other GPU work on the machine hides it
async iso(n){const T=this.G2&&this.G2.mesh,M=grass.mesh,L=[],r={};scene.traverse(o=>{if(o.isLight||o===M||o===T||o.isMesh&&o.userData.grass){o.layers.enable(3);L.push(o);}});
  const cl=camera.layers.mask,au=renderer.shadowMap.autoUpdate;camera.layers.set(3);renderer.shadowMap.autoUpdate=false;
  const go=k=>{M.visible=k>0;if(T){T.visible=k===2;M.material.visible=k===1;}renderer.setRenderTarget(null);renderer.render(scene,camera);};
  try{if(T)r.tufts=await this.ab(n,on=>go(on?2:0));r.blades=await this.ab(n,on=>go(on?1:0));if(T)r.vs=await this.ab(n,on=>go(on?2:1));}
  finally{camera.layers.mask=cl;renderer.shadowMap.autoUpdate=au;for(const o of L)o.layers.disable(3);updateGrass(0);}return r;},
// a yard with props: the first woodpile frame (yardprops)
ypSpot(){const m=worldGroup.children.find(o=>o.name==='yp_frame'&&o.count),M=new THREE.Matrix4(),v=new THREE.Vector3();m.getMatrixAt(0,M);v.setFromMatrixPosition(M.premultiply(m.matrixWorld));return[v.x,0,v.z];},
checks(){const T=this,r={},G=T.G2;
    {const gl=renderer.getContext(),px=new Uint8Array(4),t=[];for(let i=0;i<5;i++){const a=performance.now();grassMap(873+i*40,-231);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t.push(performance.now()-a);}t.sort((x,y)=>x-y);r.mapMs=t[2];grass.cx=1e9;}
    r.count=G.mesh.geometry.instanceCount;r.tris=G.mesh.geometry.index.count/3*r.count;r.bladeTris=grass.mesh.geometry.attributes.position.count/3;
    T.clear();updateGrass(0);r.lvl0={tufts:G.mesh.visible&&grass.mesh.visible,bladesDrawn:grass.mesh.material.visible};
    // levels 4-5: nothing drawn and the grass map not rendered either
    const L=PERF.level,gm=grassMap;let maps=0;grassMap=function(){maps++;return gm.apply(this,arguments);};PERF.level=4;grass.cx=1e9;
    try{updateGrass(0);r.lvl4={grass:grass.mesh.visible,maps};}finally{grassMap=gm;PERF.level=L;}grass.cx=1e9;updateGrass(0);
    // levels 2-3 draw a thinned share of the tufts, level 1 all of them
    r.lvls={};try{for(const l of [1,2,3]){PERF.level=l;updateGrass(0);r.lvls[l]=[G.mesh.geometry.instanceCount,G.w?G.w.value:1];}}finally{PERF.level=L;updateGrass(0);}
    const S=T.spots();r.spots={};
    for(const [k,c] of [['lawn',S.lawn[0]],['verge',S.verge[1]],['chase',S.chase[1]],['yard',S.yard[1]],['gvhouse',[54.33,0,572.54]],['pond',[877.19,0,1823.82]],['cemeteryA',[873,0,-231]],['cemeteryB',[644,0,544]],['yardProps',T.ypSpot()]])r.spots[k]=T.probe(c[0],c[2]);
    // a 4 x 4 m test rectangle on the lawn
    GRASS_MASK.test=[[S.lawn[1][0],S.lawn[1][2],2,2,.4]];r.spots.maskTest=T.probe(S.lawn[1][0],S.lawn[1][2]);delete GRASS_MASK.test;
    const sn=ENV.snow.value;ENV.snow.value=1;r.snow=T.probe(S.lawn[0][0],S.lawn[0][2]).cov;ENV.snow.value=sn;
    return r;},
// an open field from chase height, tufts on and off: per 5 m band of lawn (an id pass: the ground's grass alone, its height in
// red) the share of pixels whose luminance changes by more than 10/255
carpet(){const T=this.G2?this.G2.mesh:grass.mesh,cv=renderer.domElement,w=cv.width,h=cv.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  this.view([-1484,GY(-1484,-1176)+2.2,-1176],[-1468.69,GY(-1468.69,-1139.04)+1.5,-1139.04]);const grab=on=>{T.visible=on;for(let i=0;i<3;i++)gfxRender();x.drawImage(cv,0,0);return x.getImageData(0,0,w,h).data;},A=grab(true),B=grab(false);T.visible=true;
  const rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.FloatType}),buf=new Float32Array(w*h*4),blk=new THREE.MeshBasicMaterial({color:0}),saved=[];
  scene.traverse(o=>{if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return;saved.push([o,o.material,o.visible]);
    if(o===T||o===grass.mesh||!o.isMesh||o.isInstancedMesh2||!o.visible){o.visible=false;return;}o.material=o.isInstancedMesh?blk:o.userData.grass?grass.hm:grass.block;});
  const was=renderer.getRenderTarget(),cc=new THREE.Color(),ca=renderer.getClearAlpha();renderer.getClearColor(cc);renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(rt,0,0,w,h,buf);
  renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);rt.dispose();blk.dispose();for(const [o,m,v] of saved){o.material=m;o.visible=v;}
  const n=[],ch=[],d=new THREE.Vector3(),cp=camera.position,L=(D,q)=>.2126*D[q]+.7152*D[q+1]+.0722*D[q+2];
  for(let j=0;j<h;j+=2)for(let i=0;i<w;i+=2){const p=(j*w+i)*4;if(buf[p+1]<.5)continue;d.set((i+.5)/w*2-1,(j+.5)/h*2-1,.5).unproject(camera).sub(cp);if(d.y>=0)continue;
    const k=Math.floor((buf[p]-cp.y)/d.y*Math.hypot(d.x,d.z)/5),q=((h-1-j)*w+i)*4;if(k<0||k>=24)continue;n[k]=(n[k]||0)+1;ch[k]=(ch[k]||0)+(Math.abs(L(A,q)-L(B,q))>10);}
  return n.map((v,k)=>v>=40?+(ch[k]/v).toFixed(2):null);},
phone(){return{phone:PHONE,tufts:!!(this.G2&&this.G2.mesh),grass:grass.mesh.visible,mapped:grass.cx!==1e9};},
cpu(n){const t=performance.now();for(let i=0;i<n;i++)updateGrass(.016);return(performance.now()-t)/n*1000;}};`;
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const errs=[],res={};
for(const [tag,file] of [['before',base],['after',out],['phone',out]]){
  const h=fs.readFileSync(file,'utf8');if(h.split(o).length!==2)throw new Error('hook');
  fs.writeFileSync(dir+`_grass2_${tag}.html`,h.replace(o,api+o));
  const p=await b.newPage(tag==='phone'?{isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:2}:{viewport:{width:1280,height:720}});
  await p.addInitScript('window.__GFX={level:0,auto:false};');
  p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(tag+': '+m.text().slice(0,300))});
  await p.goto('file://'+dir+`_grass2_${tag}.html`,{timeout:300000});
  await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.ok,null,{timeout:300000});await p.waitForTimeout(4000);
  if(tag==='phone'){res.phone=await p.evaluate(()=>__t.phone());await p.close();continue;}
  res[tag]=await p.evaluate(()=>{const S=__t.spots(),r={urls:{}};for(const k in S){__t.view(...S[k]);__t.view(...S[k]);r.urls[k]=__t.view(...S[k]);}return r;});
  if(tag==='after')res.after.probe=await p.evaluate(()=>__t.checks());
  res[tag].carpet=await p.evaluate(()=>__t.carpet());
  for(const [w,hh,k] of [[1280,720,'720'],[2560,1440,'1440']]){await p.setViewportSize({width:w,height:hh});await p.waitForTimeout(1500);
    res[tag]['t'+k]=await p.evaluate(async()=>{const S=__t.spots(),o={};for(const v of ['lawn','chase']){__t.view(...S[v]);o[v]=await __t.cost(250);o[v+'Iso']=await __t.iso(250);}return o;});}
  res[tag].cpu=await p.evaluate(()=>{__t.view(...__t.spots().lawn);return __t.cpu(3000);});
  await p.close();
}
await b.close();
const fails=[];const chk=(n,ok,i)=>{console.log(ok?'PASS':'FAIL',n,i??'');if(!ok)fails.push(n);};
for(const t of ['before','after'])for(const [n,u] of Object.entries(res[t].urls))fs.writeFileSync(`${shots}/${t}_${n}.png`,Buffer.from(u.split(',')[1],'base64'));
const P=res.after.probe;
console.log('tufts',P.count,'triangles',P.tris,'(blades',P.bladeTris+')','grass map refresh ms',P.mapMs.toFixed(1));
chk('desktopLevel0TuftsOnly',P.lvl0.tufts&&!P.lvl0.bladesDrawn,JSON.stringify(P.lvl0));
chk('level4NoGrass',!P.lvl4.grass&&P.lvl4.maps===0,JSON.stringify(P.lvl4));
// software renderer, level 2: tufts 26-35% of the frame at 99200 (v93-int), the budget is about 12% (2026-12-04)
chk('level2TuftBudget',P.lvls[1][0]===P.count&&P.lvls[2][0]<=40000&&P.lvls[3][0]<=P.lvls[2][0]&&P.lvls[2][1]>1,JSON.stringify(P.lvls));
chk('phoneNoGrass',res.phone.phone&&!res.phone.tufts&&!res.phone.grass&&!res.phone.mapped,JSON.stringify(res.phone));
// at most 1 covered pixel in 5000 off the rules (a blade tip blown past the 60 cm allowance)
// footprints and water outlines only approximate the drawn walls and water the grass map follows (a tuft by a wall drawn inside
// its footprint), so those two get 1 in 1000
for(const [k,r] of Object.entries(P.spots)){const n=r.cov*384*384,lim=Math.max(2,n/5000);
  chk('onlyOnGrass_'+k,r.noGrass<=lim&&r.mask<=lim&&r.building<=n/1000&&r.water<=n/1000,JSON.stringify(r));
  chk('followsGround_'+k,r.badH<=lim,`maxH ${r.maxH.toFixed(2)} off ${r.badH}`);
  if(r.props)chk('noTuftsInProps_'+k,r.prop<=lim,`props ${r.props} tuft px inside ${r.prop}`);
  // the cemeteries are lawn and slabs only; yards' props stand by sheds, fences and their own GRASS_MASK margins (printed only)
  if(/^cemetery/.test(k))chk('noBaldRing_'+k,r.ringRatio>.8,`cover within 60 cm of props / cover on all grass: ${r.ringRatio}`);
  else if(r.ringRatio!=null)console.log('ring',k,r.ringRatio);}
for(const k of ['cemeteryA','cemeteryB','yardProps'])chk('propsFound_'+k,P.spots[k].props>(k==='yardProps'?2:50),P.spots[k].props);
chk('lawnCovered',P.spots.lawn.cov>.1,P.spots.lawn.cov.toFixed(3));
chk('maskTestHasMask',P.spots.maskTest.masks>0);
chk('hiddenUnderSnow',P.snow===0,P.snow);
// the far lawn is the same grass: the changing share holds out to 60 m (no band under .3 of the 10-20 m one, 45-60 m at least .4 of
// it) and is gone past 105 m
{const C=res.after.carpet,m=(a,b)=>{const v=C.slice(a/5,b/5).filter(x=>x!=null);return v.reduce((s,x)=>s+x,0)/v.length;},near=m(10,20),mid=C.slice(4,12).filter(x=>x!=null);
  console.log('carpet before',res.before.carpet.map(x=>x??'-').join(' '),'after',C.map(x=>x??'-').join(' '));
  chk('farCarpet',m(45,60)>=.4*near&&Math.min(...mid)>=.3*near&&m(105,120)<=.03,`10-20 m ${near.toFixed(2)} 45-60 m ${m(45,60).toFixed(2)} min 20-60 m ${Math.min(...mid)} 105-120 m ${m(105,120).toFixed(3)}`);}
// budget, from the grass-only frames: tufts over blades (paired directly) at most the blades' own share plus .6 ms. The tufts cost
// goes with their count, not their pixels: a 720p grass-only frame costs as much as a 1440p one, and hiding most of them early in
// the vertex shader saved nothing (2026-12-03)
const f=x=>x?`${x[0].toFixed(2)}/${x[1].toFixed(2)} (+${x[2].toFixed(3)})`:'-';
for(const k of ['720','1440'])for(const v of ['lawn','chase']){const A=res.after['t'+k][v],B=res.before['t'+k][v],AI=res.after['t'+k][v+'Iso'],BI=res.before['t'+k][v+'Iso'];
  console.log(`gpu ${k} ${v} whole frame: tufts ${f(A.tufts)}  blades ${f(A.blades)}  blades(base page) ${f(B.blades)}  tufts vs blades ${f(A.vs)}`);
  console.log(`gpu ${k} ${v} grass only:  tufts ${f(AI.tufts)}  blades ${f(AI.blades)}  blades(base page) ${f(BI.blades)}  tufts vs blades ${f(AI.vs)}`);
  const ref=Math.max(AI.blades?AI.blades[2]:0,BI.blades?BI.blades[2]:0);
  chk(`gpuBudget_${v}_${k}`,AI.vs&&AI.vs[2]<=ref+.6,`tufts-blades +${AI.vs?.[2].toFixed(3)} blades +${ref.toFixed(3)}`);}
console.log(`cpu updateGrass mean us: before ${res.before.cpu.toFixed(1)} after ${res.after.cpu.toFixed(1)}`);
chk('cpuSame',res.after.cpu<res.before.cpu+20,'');
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log('shots',shots);
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');process.exit(fails.length?1:0);
