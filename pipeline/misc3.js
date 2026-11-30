// ---------- misc3: chase camera that stops at walls, fences and trunks; parked cars off props and walls; snow on blades and model roofs ----------
// camera: the boom from the player's head to desiredCam's point is cut at the first obstacle (building walls, fence segments, props >= .15 m radius, .5 m clear), never shorter than half the boom; the point is then pushed .8 m off building walls;
// a shorter boom is taken at once (frame's lerp smooths it), a longer one comes back at ~2.5/s. Leaves are not tested: trees3 fades them.
const M3={t:0,k:1,x:0,z:0};
function m3Block(x,y,z,m,near){
  const hh=y-GY(x,z),b=world.inBuilding(x,z);
  if(b)return b.top>hh-.3;
  const c=world.collide(x,z,m);
  if(c.hit){const w=world.inBuilding(c.x-c.hit.nx*(m+.1),c.z-c.hit.nz*(m+.1));if(w?w.top>hh-.3:hh<2.4)return true;}
  const ci=Math.floor(x/8),cj=Math.floor(z/8);
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
    if(hh<1.9)for(const s of walls.get(i+','+j)||[]){const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1),0,1);
      if((x-s[0]-dx*t)**2+(z-s[1]-dz*t)**2<m*m)return true;}
    for(const p of props.get(i+','+j)||[])if(p.r>=.15&&!p.down&&!(p.tree&&near)&&hh<(p.h||6)&&(x-p.x)**2+(z-p.z)**2<(p.r+m*.6)**2)return true;}
  return false;
}
{const d0=desiredCam;desiredCam=function(out){
  d0(out);if(camMode===1||!world)return;
  const now=performance.now(),dt=Math.min(.25,(now-M3.t)/1000),ox=player.x,oz=player.z,oy=GY(ox,oz)+1.4,dx=out.x-ox,dy=out.y-oy,dz=out.z-oz;M3.t=now;
  let t=1;
  for(let i=1;i<=8;i++){let s=i/8;if(!m3Block(ox+dx*s,oy+dy*s,oz+dz*s,.5,s<.33))continue;
    let lo=(i-1)/8;for(let j=0;j<5;j++){const m=(lo+s)/2;if(m3Block(ox+dx*m,oy+dy*m,oz+dz*m,.5*Math.min(1,m*3)+.02,m<.33))s=m;else lo=m;}
    t=Math.max(lo,.5);break;}
  const jump=dt>=.25||Math.hypot(ox-M3.x,oz-M3.z)>3;M3.x=ox;M3.z=oz;
  M3.k=jump||t<M3.k?t:M3.k+(t-M3.k)*(1-Math.exp(-dt*2.5));
  let x=ox+dx*M3.k,z=oz+dz*M3.k;const w=world.collide(x,z,.8);if(w.hit){x=w.x;z=w.z;}
  let y=Math.max(oy+dy*M3.k,GY(x,z)+.5);const d=Math.hypot(x-ox,z-oz);
  // a wall just behind the player pushes the point into him: hold .8 m back along the boom and lift it over the shoulder
  if(d<.8){const h=Math.hypot(dx,dz)||1;x=ox+dx/h*.8;z=oz+dz/h*.8;y=Math.max(y,oy+.5+(.8-d)*1.5);}
  out.set(x,y,z);
};}

// parked cars: a car whose 4 x 1.6 m box meets a building wall, a fence or another car's outline, a prop footprint or a trunk is dropped, with its outline walls
function m3Cars(){
  const L=PARKED.cars,gone=new Set(),H=[];
  const sites=typeof P2!=='undefined'?P2.sites.filter(q=>q.s[1]>.3).map(q=>({x:q.x,z:q.z,ux:Math.cos(q.h),uz:-Math.sin(q.h),hu:q.s[0]/2,hv:q.s[2]/2})):[];
  const sat=(c,fx,fz,o)=>{
    for(const[ax,az]of[[fx,fz],[fz,-fx],[o.ux,o.uz],[-o.uz,o.ux]]){
      const d=(o.x-c.x)*ax+(o.z-c.z)*az,ra=2*Math.abs(fx*ax+fz*az)+.8*Math.abs(fz*ax-fx*az),rb=o.hu*Math.abs(o.ux*ax+o.uz*az)+o.hv*Math.abs(-o.uz*ax+o.ux*az);
      if(Math.abs(d)>ra+rb)return false;}
    return true;};
  const segBox=(x0,z0,x1,z1)=>{let t0=0,t1=1;const dx=x1-x0,dz=z1-z0;
    for(const[p,q]of[[-dx,x0+2],[dx,2-x0],[-dz,z0+.8],[dz,.8-z0]]){if(!p){if(q<0)return false;continue;}const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}}
    return true;};
  for(const c of L){
    const fx=Math.sin(c.h),fz=Math.cos(c.h),ci=Math.floor(c.x/8),cj=Math.floor(c.z/8);let bad=false;
    for(const a of[-1.3,0,1.3])if(world.collide(c.x+fx*a,c.z+fz*a,.72).hit){bad=true;break;}
    for(const o of sites)if(!bad&&Math.hypot(o.x-c.x,o.z-c.z)<8&&sat(c,fx,fz,o))bad=true;
    for(let i=ci-1;i<=ci+1&&!bad;i++)for(let j=cj-1;j<=cj+1&&!bad;j++){
      for(const p of props.get(i+','+j)||[]){if(p.r<.2||p.down)continue;const dx=p.x-c.x,dz=p.z-c.z,a=Math.abs(dx*fx+dz*fz)-2,b=Math.abs(dx*fz-dz*fx)-.8;
        if(Math.hypot(Math.max(a,0),Math.max(b,0))<p.r){bad=true;break;}}
      if(!bad)for(const s of walls.get(i+','+j)||[]){const x0=s[0]-c.x,z0=s[1]-c.z,x1=s[2]-c.x,z1=s[3]-c.z;
        if(segBox(x0*fx+z0*fz,x0*fz-z0*fx,x1*fx+z1*fz,x1*fz-z1*fx)){bad=true;break;}}}
    if(!bad)continue;
    gone.add(c);
    const k=[[2.2,.9],[2.2,-.9],[-2.2,.9],[-2.2,-.9]].map(([a,b])=>[c.x+fx*a+fz*b,c.z+fz*a-fx*b]),near=(x,z)=>k.some(q=>Math.abs(q[0]-x)<.2&&Math.abs(q[1]-z)<.2);
    for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const l=walls.get(i+','+j);if(!l)continue;
      for(let n=l.length-1;n>=0;n--)if(near(l[n][0],l[n][1])&&near(l[n][2],l[n][3]))l.splice(n,1);}
  }
  M3.dropped=[...gone].map(c=>[Math.round(c.x),Math.round(c.z)]);
  if(!gone.size)return;
  for(let i=L.length-1;i>=0;i--)if(gone.has(L[i]))L.splice(i,1);
  addParkedCars([]);
}
{const sw=startWorld;startWorld=function(){const r=sw.apply(this,arguments);m3Cars();return r;};}

// snow: blades hide as the cover closes (they kept 20 % height and speckled the white); the merged buildings (houseshade's shader) take snow on steeper roofs;
// the GLB landmark and house models, which had no snow code, take it on faces that look up (patched before fixshader compiles them)
const m3Rep=(sh,k,a,b)=>{if(!sh[k].includes(a))throw new Error('misc3: anchor missing: '+a);sh[k]=sh[k].split(a).join(b);};
{const b=buildGrass;buildGrass=function(){b();
  const m=grass.mesh.material,o=m.onBeforeCompile,k=m.customProgramCacheKey.call(m);
  m.onBeforeCompile=sh=>{o(sh);m3Rep(sh,'vertexShader','(1.-.8*uSnow)','(1.-smoothstep(.3,.8,uSnow))');};
  m.customProgramCacheKey=()=>k+'m3';m.needsUpdate=true;};}
{const f=hsShader;hsShader=function(sh){f(sh);sh.fragmentShader=sh.fragmentShader.split('uSnow*smoothstep(.55,.85,vUp)').join('uSnow*smoothstep(.3,.6,vUp)');};}
const M3_MODEL=/^(lm|gv|aiv|house5a|pastas|zemaitis|kultura|savivaldybe|policija|sportas|maxima)/,M3_SKIP=/bare|park|drive|pave|_f_|^lm2/;
function m3Roof(m){
  const o=m.onBeforeCompile,k=m.customProgramCacheKey.call(m);
  m.onBeforeCompile=function(sh,r){o.call(m,sh,r);sh.uniforms.uSnow=ENV.roof;
    const v=sh.vertexShader,f=sh.fragmentShader;
    sh.vertexShader=v.replace('#include <common>','#include <common>\nvarying float vM3;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvM3=normalize(mat3(modelMatrix)*objectNormal).y;');
    sh.fragmentShader=f.replace('#include <common>','#include <common>\nvarying float vM3;uniform float uSnow;')
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.94,.96),uSnow*smoothstep(.3,.6,vM3)*.9);');};
  m.customProgramCacheKey=()=>k+'m3roof';m.needsUpdate=true;
}
function m3Scan(){if(!world)return;
  for(const g of worldGroup.children){if(!M3_MODEL.test(g.name)||M3_SKIP.test(g.name))continue;
    g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.userData.m3||/^g_/.test(o.name))return;o.userData.m3=1;
      const m=o.material;if(Array.isArray(m)||!m||!m.isMeshLambertMaterial&&!m.isMeshStandardMaterial&&!m.isMeshPhongMaterial||m.transparent)return;
      let in_=false;for(let p=o;p&&p!==g.parent;p=p.parent)if(p.name==='building'||p.name==='house'||/^mesh_/.test(p.name))in_=true;
      if(in_&&!m.userData.m3){m.userData.m3=1;m3Roof(m);}});}
}
// fixshader's warm-up and its late-GLB path both call fsCompile first, so the patched programs are built behind the boot screen
{const c=fsCompile;fsCompile=function(){m3Scan();return c.apply(this,arguments);};}
