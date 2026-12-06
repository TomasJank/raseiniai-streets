// ---------- fixshader: one program per distinct patched shader, and every program compiled behind the boot screen ----------
// three.js keys a program on onBeforeCompile.toString(). Closures that inline a captured value into the shader text
// (the landmark `mk` helpers' emissive `e`: Maxima's atlas_glow and atlas_sign) or wrap a different `old` chain share
// that source text, so they got one program and one material drew the other's shader. The key is the patched text.
// Hand-set keys (cars4, clothes, mh*) are own properties and still win.
{const ids={MeshDepthMaterial:'depth',MeshDistanceMaterial:'distance',MeshNormalMaterial:'normal',MeshBasicMaterial:'basic',
    MeshLambertMaterial:'lambert',MeshPhongMaterial:'phong',MeshToonMaterial:'toon',MeshStandardMaterial:'physical',MeshPhysicalMaterial:'physical',
    MeshMatcapMaterial:'matcap',LineBasicMaterial:'basic',LineDashedMaterial:'dashed',PointsMaterial:'points',ShadowMaterial:'shadow',SpriteMaterial:'sprite'},
  P=THREE.Material.prototype,noop=P.onBeforeCompile,K=new WeakMap();
  P.customProgramCacheKey=function(){
    const f=this.onBeforeCompile;if(f===noop)return f.toString();
    let k=K.get(this);if(k&&k.f===f&&k.v===this.version)return k.k;
    const L=THREE.ShaderLib[ids[this.type]]||this,sh={vertexShader:L.vertexShader,fragmentShader:L.fragmentShader,uniforms:{},defines:{}};
    // ponytail: a closure that throws on the stand-in keeps the old key
    let s;try{f.call(this,sh,renderer);s=sh.vertexShader+'\0'+sh.fragmentShader;let h=0x811c9dc5;
      for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);s='fs'+(h>>>0).toString(36)+s.length.toString(36);}catch(e){s=f.toString();}
    K.set(this,{f,v:this.version,k:s});return s;};}

// Warm-up. The boot screen stays up (no frames drawn) while the GLBs asked for during the build stream in, then
// compileAsync builds every material in the scene in parallel, hidden ones included (rain, snow, lamp pools, race ring),
// plus a police car's, and one real frame uploads what is in view and builds the AO-normal and shadow-depth variants.
// A GLB that arrives after that is compiled in the background and drawn once its programs are linked.
// three.js 0.187 swaps PCFSoft for PCF on the first shadow draw, so anything compiled before it (the warm-up, the first
// grass height map) was built for a shadow type never drawn again.
if(renderer.shadowMap.type===THREE.PCFSoftShadowMap)renderer.shadowMap.type=THREE.PCFShadowMap;
const FS={hold:true,cap:window.__FS_CAP??2500,pending:new Set(),ms:0},fsRender=gfxRender;
{const B=document.getElementById('boot');if(B)B.dataset.hold=1;const seen=new WeakSet();
  for(const k of['load','bytes']){const f=ASSETS[k];ASSETS[k]=function(){const p=f.apply(this,arguments);
    if(!seen.has(p)){seen.add(p);if(FS.hold){FS.pending.add(p);const d=()=>FS.pending.delete(p);p.then(d,d);}else p.then(fsLate,()=>{});}return p;};}}
function fsCompile(sync){const S=gfxState;renderer.setRenderTarget(S.comp&&(GFX.ao||GFX.tone)?S.comp.readBuffer:null);
  // the player's looks L switches to are not in the scene until worn
  const pl=MH.pl.map(v=>v.scene).filter(o=>!o.parent);for(const o of pl)scene.add(o);
  const r=sync?renderer.compile(scene,camera):renderer.compileAsync(scene,camera);for(const o of pl)scene.remove(o);renderer.setRenderTarget(null);return r;}
// after its loader has added it, whatever uses a program still linking leaves layer 0 (beauty, AO and shadow passes) until it is ready
let fsQ=0;
function fsLate(){if(fsQ)return;fsQ=1;setTimeout(()=>{fsQ=0;const R=renderer.properties,ready=m=>{const q=R.get(m).currentProgram;return!q||q.isReady();};
  const wait=[...fsCompile(true)].filter(m=>!ready(m)),hid=[];if(!wait.length)return;const w=new Set(wait);
  scene.traverse(o=>{if(o.material&&o.layers.mask&1&&[].concat(o.material).some(m=>w.has(m))){o.layers.disable(0);hid.push(o);}});
  const poll=()=>{if(!wait.every(ready))return setTimeout(poll,10);for(const o of hid)o.layers.enable(0);};poll();});}
const fsFrame=()=>new Promise(r=>requestAnimationFrame(r));
async function fsWarm(){
  const t0=performance.now();let cop=null;
  try{
    for(let quiet=0;quiet<3&&performance.now()-t0<FS.cap;){await fsFrame();
      const gfx=(GFX.ao||GFX.tone)&&!gfxState.comp||GFX.sky&&!gfxState.sky||typeof LK!=='undefined'&&LK.tone&&LK.bloom&&!LKBloom;quiet=FS.pending.size||gfx?0:quiet+1;}
    cop=makeCop(player.x,player.z,0);world.cars.splice(world.cars.indexOf(cop),1);
    await fsCompile();
    // look2's bloom passes run only at night: the warm frame has them on
    const lk=typeof LK!=='undefined'?LK:{},n=lk.night;lk.night=1;fsRender();lk.night=n;
  }finally{if(cop)worldGroup.remove(cop.g);FS.hold=false;FS.ms=performance.now()-t0;const B=document.getElementById('boot');if(B)delete B.dataset.hold;}
}
{let n=0;const sw=startWorld;startWorld=function(){const r=sw.apply(this,arguments);if(!n++)fsWarm();else fsCompile();return r;};}
gfxRender=function(){if(!FS.hold)return fsRender.apply(this,arguments);};
// a quality step that turns sun shadows or AO on or off changes every lit program: the level applies at once, those two
// wait until the new set is compiled
{const pl=perfLevel;let tok=0;perfLevel=function(L){const c=sun.castShadow,a=GFX.ao,t=++tok;pl(L);
  if(!world||FS.hold||c===sun.castShadow&&a===GFX.ao)return;
  const nc=sun.castShadow,na=GFX.ao,p=fsCompile();sun.castShadow=c;GFX.ao=a;
  p.then(()=>{if(t===tok){sun.castShadow=nc;GFX.ao=na;}});};}
