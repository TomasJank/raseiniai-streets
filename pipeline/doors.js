// ---------- doors: the front doors open when the player gets in or out, and swing after a bail-out ----------
// The GLB bodies are one shell without door parts. A car the player uses gets its own copy of the body (the way a dent does:
// userData.base keeps the shared one, so LOD and fixCar treat it as a dented car), cut along planes into the shell and the two
// front doors: the side skin between the front wheel arch and the B-pillar, from above the sill to the roof gutter, window
// included. Each door hangs on a pivot at its front edge inside the paint mesh, so it sways and sags with the sprung body,
// takes the body's material (paint, livery, respray) and shares its vertex buffer (dents reach it).
// The cabin: the download's own interior where it has one (cars4's M.int, desktop, after boot), else one built from the cut's numbers
// and the shell's inner surface (seats, dash, wheel, console, carpet, headliner) in a 1990s velour palette; door cards on the doors.
// Near the camera (desktop) the car's glass turns see-through: the body draws without its glass and a transparent pass draws the
// glass over the cabin. Elsewhere the cabin is drawn only while a door is open.
// DOOR_TUNE per model, read off side views (work/doors/shots/grid), in metres: [front edge at the belt, front edge at the window
// top (behind the A-pillar), rear edge at the bottom, rear edge at the window top, belt height, window top, door bottom (else
// 10 cm above the lowest side point)]; 0 = no doors (the cut looks bad). A model not listed gets DOOR_DEF: the front edge 10 cm behind the front arch, 1.05 m long.
const DOOR_DEF={f:.1,L:1.05,s:.1,b:.64,t:.1,a:1.2},DOOR_OPEN=1.13,DOOR_IN=.35,DOOR_SHUT=.3;
const DOOR_TUNE={audi80:[.91,.36,-.19,-.19,.92,1.32],passat_b3:[.97,.46,-.05,-.05,.9,1.32],sedan79:[.95,.31,-.22,-.22,.87,1.27],
  wagon79:[.94,.3,-.24,-.24,.86,1.34],primera:[1,.45,-.14,-.17,.86,1.28],ibiza2:[.6,.27,-.55,-.53,.8,1.19],sprinter:[1.53,1.3,.6,.6,1.23,2.06,.52],
  a4_b55:[.93,.36,-.15,-.17,.9,1.33],e46_roh:[.9,.39,-.17,-.17,.89,1.29],e34:[.92,.45,-.15,-.17,.85,1.28],e90:[1,.35,-.12,-.12,.86,1.3],
  zafira_a:[.94,.47,-.07,-.1,.96,1.51],accord7:[.98,.43,-.14,-.17,.87,1.32],v70:[.92,.45,-.16,-.2,.92,1.34],w124:[.95,.38,-.32,-.33,.86,1.31],
  w210:[.95,.41,-.09,-.12,.87,1.29],megane2_gt:[.97,.5,-.05,-.1,.9,1.36],p206_2000:[.74,.2,-.57,-.55,.84,1.3],p406:[.94,.35,-.14,-.17,.88,1.3],
  punto1:[.75,.12,-.56,-.55,.84,1.3],octavia2_pol:[.94,.46,-.08,-.12,.86,1.28],
  golf4_r32:[.81,.3,-.46,-.41,.83,1.24],lada2107:[.91,.61,-.01,-.01,.89,1.31],w140:[.93,.42,-.17,-.12,.94,1.4],e36_m3:[.75,.24,-.42,-.47,.85,1.21],
  a8_d3:[1.08,.6,-.02,-.04,.92,1.31],octavia1u:[.91,.42,-.12,-.13,.91,1.33],mazda626:[.86,.42,-.16,-.17,.9,1.32]};
// interior palettes (display values): velour insert, bolster, plastic, carpet, headliner, door card
const CAB_PAL=[{ins:0x84868c,bol:0x56585e,pla:0x404246,car:0x333437,top:0xb8b5ad,card:0x87898e},
  {ins:0xb09c78,bol:0x8a785e,pla:0x655b4d,car:0x4e4437,top:0xc8bda5,card:0xad9c80},
  {ins:0x6c7586,bol:0x4b5261,pla:0x3a3e48,car:0x2d3038,top:0xadafb5,card:0x707989}];
// models whose paint mask also covers the windows (their glass is found by colour alone), the glass's texel luminance range where
// it is not [0, .22] (lighter glass, a baked gradient up to .41 on the Primera, paint from .5), and models without see-through glass
// (the E34's driver's-side lower panels face inwards and the cabin showed through them)
const CAB_MASKGLASS={audi80:1,primera:1},CAB_GLASSL={ibiza2:[0,.45],primera:[0,.45],audi80:[0,.42]},CAB_NOGLASS={e34:1};
const DOORS={cache:new WeakMap(),cars:new Set(),ms:{},wheelTurn:1.3,
  cabin:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),none:new THREE.MeshBasicMaterial({visible:false}),
  back:new THREE.MeshLambertMaterial({color:0x34363a,side:THREE.BackSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})};
DOORS.cabin.userData.keep=DOORS.none.userData.keep=DOORS.none.userData.cab=DOORS.back.userData.keep=DOORS.back.userData.cab=true;
// the cabin is in the shell's shade: the sun counts .55, sky light in full but mostly grey (not the sky's blue); at night with the
// engine on, the dash glows (gauges, radio) and lights the front of the cabin faintly (at .6 a pale headliner by the windscreen glared)
{const U=DOORS.cu={uDash:{value:0},uZd:{value:0}};DOORS.cabin.customProgramCacheKey=()=>'cabin';
  DOORS.cabin.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float glow;varying float vGl;varying vec3 vCbP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGl=glow;vCbP=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uDash,uZd;varying float vGl;varying vec3 vCbP;')
      .replace('#include <lights_lambert_pars_fragment>',THREE.ShaderChunk.lights_lambert_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','vec3 irradiance = .55 * dotNL * directLight.color;'))
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uDash*(vGl*vec3(1.,.55,.2)+diffuseColor.rgb*.12*smoothstep(-1.6,0.,vCbP.z-uZd));')
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse=mix(vec3(dot(reflectedLight.indirectDiffuse,vec3(.3,.59,.11))),reflectedLight.indirectDiffuse,.35);\n#include <aomap_fragment>');};}
// the shared cabin (owner 2026-12-04, trial): seat, bench, dash and steering wheel of one Sketchfab interior (cars4/cabin.bin, made
// by research/assets/vehicles/cars4/cabin.py), placed by each car's own numbers in cabBuild; its atlas also textures the lining
// (one flat texel, LT, shaded by the palette's greys) and the door cards (the model's front door card, UC). Every car takes it:
// the downloads' interiors are not unpacked while it is in the page
// (read on first use: the asset blocks follow the script)
function cab1(){if(cab1.v===undefined){cab1.v=document.getElementById('asset_cars4_cabin')?(()=>{const b=cars4Bytes('asset_cars4_cabin'),dv=new DataView(b.buffer,b.byteOffset,b.byteLength);let o=0;
  const part=()=>{const n=dv.getUint32(o,true),m=dv.getUint32(o+4,true);o+=8;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),I=new Uint16Array(m);
    for(let i=0;i<n*3;i++,o+=2)P[i]=dv.getInt16(o,true)/1000;for(let i=0;i<n*3;i++,o++)N[i]=dv.getInt8(o)/127;for(let i=0;i<n*2;i++,o+=2)U[i]=dv.getUint16(o,true)/65535;
    for(let i=0;i<m;i++,o+=2)I[i]=dv.getUint16(o,true);return{P,N,U,I};};
  const t=new THREE.Texture();t.flipY=false;const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;};im.src=ASSETS.src('asset_cars4_cabin_tex','image/jpeg');
  return{seat:part(),bench:part(),dash:part(),wheel:part(),tex:t,LT:[.8125,.8125],UC:[.502,.764,.749,.52],
    pal:{ins:0xffffff,bol:0xffffff,pla:0x5a5a5a,car:0x6e6e6e,top:0xffffff,card:0xffffff}};})():null;if(cab1.v)DOORS.cabin.map=cab1.v.tex;}return cab1.v;}
// read once the page is parsed, so the texture has loaded before the first door opens (an unloaded map drew the cabin black)
if(document.readyState==='loading')addEventListener('DOMContentLoaded',cab1);else cab1();
// polygon clipping against a convex set of planes (inside where a*x+b*y+c*z+d<=0): [inside polygon, outside pieces];
// new vertices are appended to the arrays of A (U may be null)
function doorClip(A,poly,planes){
  const{P,N,U,C}=A,rest=[],dist=(v,q)=>q[0]*P[v*3]+q[1]*P[v*3+1]+q[2]*P[v*3+2]+q[3];
  const mid=(i,j,t)=>{const k=P.length/3;for(let c=0;c<3;c++){P.push(P[i*3+c]+(P[j*3+c]-P[i*3+c])*t);N.push(N[i*3+c]+(N[j*3+c]-N[i*3+c])*t);C.push(C[i*3+c]+(C[j*3+c]-C[i*3+c])*t);}
    if(U)for(let c=0;c<2;c++)U.push(U[i*2+c]+(U[j*2+c]-U[i*2+c])*t);return k;};
  for(const q of planes){const a=[],b=[];
    for(let k=0;k<poly.length;k++){const i=poly[k],j=poly[(k+1)%poly.length],di=dist(i,q),dj=dist(j,q);
      if(di<=0)a.push(i);else b.push(i);if(di<=0!==dj<=0){const m=i<j?mid(i,j,di/(di-dj)):mid(j,i,dj/(dj-di));a.push(m);b.push(m);}}
    if(b.length>2)rest.push(b);poly=a;if(poly.length<3)return[[],rest];}
  return[poly,rest];
}
const doorFan=(p,o)=>{for(let k=1;k+1<p.length;k++)o.push(p[0],p[k],p[k+1]);};
// the cut: each side's door region is a convex set of planes; a triangle that reaches into it on that side gives its inside part
// to the door and the rest to the body (left whole when it did not face out, gutters, creases and shut faces stepped the door's
// edge along their triangles), unless it lies deep in the cabin whichever way it faces (a pane across the W124's and Punto's
// cabin at the belt swung out with the door); a piece left outside the skin by the mirror goes with the door too (slivers of the
// Punto's mirror mount stayed on the body)
function doorSplit(g,M){
  const ga=g.attributes,A={P:Array.from(ga.position.array),N:Array.from(ga.normal.array),U:Array.from(ga.uv.array),C:Array.from(ga.color.array)},
    P=A.P,src=g.index.array,[zf,zr]=M.axles,r=M.r,hw=M.dims[1]/2,H=M.dims[2],D=DOOR_DEF;
  let ys=1e9;for(let i=0;i<P.length;i+=3)if(Math.abs(P[i])>hw*.8&&P[i+2]<zf-r-.2&&P[i+2]>zr+r+.2&&P[i+1]>.05)ys=Math.min(ys,P[i+1]);
  const zd=zf-r-D.f,[zF,zT,zB,zBt,yb,y1,yo]=DOOR_TUNE[M.key]||[zd,zd-D.a*(H*(1-D.b)-D.t),zd-D.L,zd-D.L,H*D.b,H-D.t],y0=yo||(ys<1e9?ys:r*.7)+D.s;
  const a=(zF-zT)/(y1-yb),p=(zBt-zB)/(y1-y0);
  // the body's half width at the belt and under the gutter, behind the mirror (the mirror starts about 45 cm behind the front edge)
  const wAt=(lo,hi)=>{for(const e of[0,.3]){let w=0;for(let i=0;i<P.length;i+=3)if(P[i+1]>lo-e&&P[i+1]<hi&&P[i+2]>zB-.05&&P[i+2]<zF-.45)w=Math.max(w,Math.abs(P[i]));if(w)return w;}return hw;};
  const wb=wAt(yb-.3,yb+.05),wt=wAt(y1-.15,y1),n0=P.length/3;
  const field=cabField(P,src);field.z0=Math.max(zB,zBt);field.yb=yb;field.r=r;
  // wheel houses: cars4Under's liner (radius at most r + .14) and inner wall (x = track - .2); the arch openings reach further out
  field.arch=M.axles.map(a=>[a,r+.3,M.track-.2]);
  const PL={},body=[],door={1:[],'-1':[]},inner=[],zh=Math.max(zB,zBt)+.32,zq=Math.max(zr-.05,Math.min(zr+.3,zh-1.05)),ci=[wt-.12,yb-.03,y1-.04,zq-.2,zF-.1];
  // the slanted front edge sits 5 cm behind the A-pillar line: the pillar's skin stays on the body (an open door left a hole there)
  const isDeep=(x,y,z,o,u)=>{if(o>.5||u>.5)return false;if(y>=yb)return Math.abs(x)<wb+(wt-wb)*(y-yb)/(y1-yb)-.12;const h=field.hx(z,y,x<0?-1:1);return h!==undefined&&Math.abs(x)<h-.1;};
  for(const s of[1,-1])PL[s]=[[0,-1,0,y0],[0,1,0,-y1],[0,0,1,-zF],[0,a,1,.05-zF-a*yb],[0,p,-1,zB-p*y0],[-s,0,0,.3]];
  // a side panel below the belt facing in with nothing facing out beyond it (the E34's driver's side) showed the cabin from outside:
  // turned round, on copies of its vertices
  const tri=Array.from(src),fo=new Map(),fk=(s,z,y)=>s*1e7+Math.round(z/.05)*4096+Math.round(y/.05),fn=t=>{const q=k=>tri[t+k]*3,d=c=>
    (P[q(1)+(c+1)%3]-P[q(0)+(c+1)%3])*(P[q(2)+(c+2)%3]-P[q(0)+(c+2)%3])-(P[q(1)+(c+2)%3]-P[q(0)+(c+2)%3])*(P[q(2)+(c+1)%3]-P[q(0)+(c+1)%3]);const n=[d(0),d(1),d(2)];
    return n[0]/(Math.hypot(...n)||1)*Math.sign(P[q(0)]+P[q(1)]+P[q(2)]);};
  for(let t=0;t<tri.length;t+=3){if(fn(t)<.3)continue;const a=tri[t]*3,b=tri[t+1]*3,c=tri[t+2]*3,L=Math.max(Math.hypot(P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]),Math.hypot(P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2])),q=Math.max(1,Math.ceil(L/.04));
    for(let u=0;u<=q;u++)for(let v=0;u+v<=q;v++){const f=k=>P[a+k]+(P[b+k]-P[a+k])*u/q+(P[c+k]-P[a+k])*v/q,x=f(0),key=fk(Math.sign(x),f(2),f(1));fo.set(key,Math.max(fo.get(key)||0,Math.abs(x)));}}
  const outer=(x,y,z)=>{let w=0;for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)w=Math.max(w,fo.get(fk(Math.sign(x),z+dz*.05,y+dy*.05))||0);return w;};
  for(let t=0;t<tri.length;t+=3){if(fn(t)>-.3)continue;const v=[0,1,2].map(k=>tri[t+k]);if(v.some(i=>P[i*3+1]>yb||Math.abs(P[i*3])<.4||outer(P[i*3],P[i*3+1],P[i*3+2])>Math.abs(P[i*3])+.02))continue;
    const w=v.map(i=>{for(let c=0;c<3;c++){P.push(P[i*3+c]);A.N.push(-A.N[i*3+c]);A.C.push(A.C[i*3+c]);}A.U.push(A.U[i*2],A.U[i*2+1]);return P.length/3-1;});tri[t]=w[0];tri[t+1]=w[2];tri[t+2]=w[1];}
  const mir=(s,x,y,z)=>y>yb-.02&&y<y1+.1&&z>zB&&z<zF&&x*s>wb+(wt-wb)*(y-yb)/(y1-yb)+.03;
  for(let t=0;t<tri.length;t+=3){const i=tri[t],j=tri[t+1],k=tri[t+2];
    const ux=P[j*3]-P[i*3],uy=P[j*3+1]-P[i*3+1],uz=P[j*3+2]-P[i*3+2],vx=P[k*3]-P[i*3],vy=P[k*3+1]-P[i*3+1],vz=P[k*3+2]-P[i*3+2],
      nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nl=Math.hypot(nx,ny,ux*vy-uy*vx)||1;
    let done=false;
    // a mirror (outside the body's side above the belt, by the front edge) goes whole to the door, before the clipping can split it
    const cx=(P[i*3]+P[j*3]+P[k*3])/3,cy=(P[i*3+1]+P[j*3+1]+P[k*3+1])/3,cz=(P[i*3+2]+P[j*3+2]+P[k*3+2])/3;
    if(cy>yb-.02&&cy<y1+.1&&cz>zB&&cz<zF&&Math.min(P[i*3+2],P[j*3+2],P[k*3+2])>zB-.03)for(const s of[1,-1])if(cx*s>wb+(wt-wb)*(cy-yb)/(y1-yb)+.03){door[s].push(i,j,k);done=true;break;}
    // whatever lies wholly inside a door's region goes with it (handle recesses, sill tops, inner panes): it floated in the opening;
    // trim more than 10 cm inside the skin (12 cm above the belt: the mirror is wider than the sail) is left out: it hung off the open
    // door. Not if it faces out (the E34's door skin sits 15 cm in, its outer panels face inwards) or up (windscreen corners)
    const deep=isDeep(cx,cy,cz,nx*Math.sign(cx)/nl,ny/nl);
    if(!done)for(const s of[1,-1])if(PL[s].every(q=>[i,j,k].every(v=>q[0]*P[v*3]+q[1]*P[v*3+1]+q[2]*P[v*3+2]+q[3]<=1e-4))){(deep?inner:door[s]).push(i,j,k);done=true;break;}
    if(!done&&!deep)for(const s of[1,-1]){if(nx*s/nl<.25&&(cx*s<=0||isDeep(cx,cy,cz,0,0)))continue;const[poly,rest]=doorClip(A,[i,j,k],PL[s]);if(poly.length<3)continue;
      const f=[];doorFan(poly,f);for(let q=0;q<f.length;q+=3){const c=k=>(P[f[q]*3+k]+P[f[q+1]*3+k]+P[f[q+2]*3+k])/3;(isDeep(c(0),c(1),c(2),nx*s/nl,ny/nl)?inner:door[s]).push(f[q],f[q+1],f[q+2]);}
      for(const q of rest){const f=[],m=k=>q.reduce((a,v)=>a+P[v*3+k],0)/q.length;doorFan(q,f);(mir(s,m(0),m(1),m(2))?door[s]:body).push(...f);}done=true;break;}
    // shell bits lying wholly inside the cabin (a shelf, a pane) are left out: they showed through the glass and the open door; not
    // glass facing up 20 cm over the belt (a windscreen reaching back over the dash left a hole); a shelf sits at the belt
    if(!done&&[i,j,k].every(v=>Math.abs(P[v*3])<ci[0]&&P[v*3+1]>ci[1]&&P[v*3+1]<ci[2]&&P[v*3+2]>ci[3]&&P[v*3+2]<ci[4])&&
      !(ny/nl>.3&&cy>yb+.2)){inner.push(i,j,k);done=true;}
    if(!done)body.push(i,j,k);}
  // the door's edge: its outline turned 7 cm into the car, in the body's material, so an open door shows its thickness
  // (outline edges found by position: the clip makes its own vertices on each side of a shared edge); only along the cut: the
  // downloads' unwelded seams inside the door are open edges too, and their edges stood off it as shards
  const onCut=(s,i,j)=>PL[s].slice(0,5).some(q=>[i,j].every(v=>Math.abs(q[0]*P[v*3]+q[1]*P[v*3+1]+q[2]*P[v*3+2]+q[3])<.003));
  const{N,U,C}=A,cp=(i,dx,o)=>{P.push(P[i*3]+dx,P[i*3+1],P[i*3+2]);N.push(...o);U.push(U[i*2],U[i*2+1]);C.push(C[i*3],C[i*3+1],C[i*3+2]);return P.length/3-1;};
  const edgeAt={};for(const s of[1,-1]){const L=door[s],E=new Map(),key=i=>Math.round(P[i*3]*1e3)+','+Math.round(P[i*3+1]*1e3)+','+Math.round(P[i*3+2]*1e3);
    edgeAt[s]=L.length;for(let t=0;t<L.length;t+=3)for(let e=0;e<3;e++){const i=L[t+e],j=L[t+(e+1)%3],ki=key(i),kj=key(j);if(ki===kj)continue;const k=ki<kj?ki+'|'+kj:kj+'|'+ki;E.set(k,E.has(k)?null:[i,j,t]);}
    for(const v of E.values()){if(!v)continue;const[i,j,t]=v;if(s*P[i*3]<.5||s*P[j*3]<.5||!onCut(s,i,j))continue;
      const g=k=>[0,1,2].map(c=>P[L[t+k]*3+c]),[a,b,c]=[g(0),g(1),g(2)],n=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2])),
        o=new THREE.Vector3(P[j*3]-P[i*3],P[j*3+1]-P[i*3+1],P[j*3+2]-P[i*3+2]).cross(n).normalize().toArray(),i0=cp(i,0,o),j0=cp(j,0,o),i1=cp(i,-s*.07,o),j1=cp(j,-s*.07,o);
      L.push(i0,i1,j1,i0,j1,j0);}}
  const n=P.length/3,I=a=>n>65535?Uint32Array.from(a):Uint16Array.from(a);
  // the hinge: the door's outermost point near its front edge, below the belt
  const hinge={};for(const s of[1,-1]){let x=.5;for(const v of door[s])if(P[v*3+2]>zF-.15&&P[v*3+1]<yb)x=Math.max(x,s*P[v*3]);hinge[s]=[s*(x-.01),zF];}
  return{P:new Float32Array(P),N:new Float32Array(A.N),U:new Float32Array(A.U),C:new Float32Array(A.C),body:I(body),door:{1:I(door[1]),'-1':I(door[-1])},inner:I(inner),hinge,edgeAt,
    field,cab:{},box:{y0,y1,yb,zF,zT,zB,zBt,ys,wb,wt,added:n-n0}};
}
// the shell's inside, from points every 4.5 cm over its triangles, on 5 cm cells: half width by (z, y) per side (the E34's sides
// differ by 15 cm below the belt), front-most and rear-most
// z by (x, y), top y by (x, z). clamp(x,y,z,'xyz') moves a point 3 cm inside the shell along those axes (a cell without shell keeps its neighbours' bound);
// the windscreen counts only ahead of z0 (the B-pillar), the rear window only behind it. Along z a point up to 20 cm over the belt also
// stays where the shell's top is above it (a dash stood through a high bonnet, a shelf through a low boot lid; higher up the roof's
// curve held a headliner back into the side windows), and out of the wheel houses (arch: [axle z, radius, inner wall x]). Across,
// inside the narrowest of the shell at its height and 10 cm above (the E34's left sill is open on top: the trim showed in the gap)
function cabField(P,I,inn){const c=.05,K=(a,b)=>Math.round(a/c)*4096+Math.round(b/c),hx={1:new Map(),'-1':new Map()},zf=new Map(),zr=new Map(),yt=new Map();
  const put=(m,k,v,mx)=>{const o=m.get(k);if(o===undefined||(mx?v>o:v<o))m.set(k,v);};
  const d=(a,b)=>Math.hypot(P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]);
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,e=I[t+2]*3,n=Math.max(1,Math.ceil(Math.max(d(a,b),d(b,e),d(a,e))/.045));
    for(let i=0;i<=n;i++)for(let j=0;i+j<=n;j++){const u=i/n,v=j/n,x=P[a]+(P[b]-P[a])*u+(P[e]-P[a])*v,y=P[a+1]+(P[b+1]-P[a+1])*u+(P[e+1]-P[a+1])*v,z=P[a+2]+(P[b+2]-P[a+2])*u+(P[e+2]-P[a+2])*v;
      put(hx[x<0?-1:1],K(z,y),Math.abs(x),!inn);put(zf,K(x,y),z,1);put(zr,K(x,y),z,0);put(yt,K(x,z),y,1);}}
  // the cell and its ring; if both are empty, the nearest ring (up to 3 cells) that has shell
  const look=(m,a,b,mx)=>{const i=Math.round(a/c),j=Math.round(b/c);for(let r=1;r<4;r++){let v;
    for(let p=-r;p<=r;p++)for(let q=-r;q<=r;q++){if(r>1&&Math.max(Math.abs(p),Math.abs(q))<r)continue;const o=m.get((i+p)*4096+j+q);if(o!==undefined&&(v===undefined||(mx?o<v:o>v)))v=o;}
    if(v!==undefined)return v;}};
  const F={hx:(z,y,s)=>{const a=s<0?undefined:look(hx[1],z,y,1),b=s>0?undefined:look(hx[-1],z,y,1);return a===undefined?b:b===undefined?a:Math.min(a,b);},zf:(x,y)=>look(zf,x,y,1),zr:(x,y)=>look(zr,x,y,0),yt:(x,z)=>look(yt,x,z,1)};
  const W=new Map(),under=(x,y,d)=>{const k=Math.round(x/c)*4096+Math.round(y/c)*2+(d>0);let v=W.get(k);
    if(v===undefined){v=F.z0;for(let i=0;i<120;i++){const t=yt.get(K(x,v+d*c))??F.yt(x,v+d*c);if(t===undefined||t<y+.03)break;v+=d*c;}W.set(k,v);}return v;};
  F.ytc=(x,z)=>yt.get(K(x,z))??F.yt(x,z);F.under=under;F.clamp=(x,y,z,f,m=.03)=>{const X=()=>{const s=x<0?-1:1,a=F.hx(z,y,s),b=F.hx(z,y+.1,s),v=a===undefined?b:b===undefined?a:Math.min(a,b);if(v!==undefined&&Math.abs(x)>v-m)x=Math.sign(x)*Math.max(0,v-m);};
    // nothing out at the wheel inside an arch's disc: it showed between the tyre and the arch; behind the inner wall it is hidden
    for(const[a,R,w]of F.arch||[])if(Math.abs(x)>w-m&&Math.hypot(Math.max(0,y-F.r),z-a)<R)x=Math.sign(x)*(w-m);
    if(f.includes('x'))X();
    if(f.includes('y')){const v=F.yt(x,z);if(v!==undefined&&y>v-m)y=v-m;X();}
    // 'Y': under the shell's top in the point's own cell only (the neighbours' pulled a headliner edge down into the side windows)
    if(f.includes('Y')){const v=F.ytc(x,z);if(v!==undefined&&y>v-m)y=v-m;X();}
    if(f.includes('z')){let v=F.zf(x,y)??F.zf(0,y);if(v>F.z0&&z>v-m)z=v-m;v=F.zr(x,y)??F.zr(0,y);if(v<F.z0&&z<v+m)z=v+m;}
    // 'w': the walk under the shell's top alone (with 'z' too)
    if(/[zw]/.test(f)&&y<F.yb+.2){z=z>F.z0?Math.min(z,under(x,y,1)-m):Math.max(z,under(x,y,-1)+m);X();}return[x,y,z];};
  return F;
}
// geometry with per-vertex colour and dash glow: parts are three geometries placed by a matrix; the linings' vertices (cl: the axes) are
// then moved m inside the shell, everything else 1 cm
function cabGeo(){const P=[],N=[],C=[],G=[],L=[],U=[],col=new THREE.Color(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  return{P,N,C,G,L,U,cl:'',
    add(geo,pos,rot,c,gl=0){geo=geo.index?geo.toNonIndexed():geo;m.compose(new THREE.Vector3(...pos),q.setFromEuler(e.set(...(rot||[0,0,0]))),new THREE.Vector3(1,1,1));geo.applyMatrix4(m);
      col.setHex(c);const a=geo.attributes.position.array,n=geo.attributes.normal.array;for(let i=0;i<a.length;i++){P.push(a[i]);N.push(n[i]);}for(let i=0;i<a.length/3;i++){C.push(col.r,col.g,col.b);G.push(gl);L.push(this.cl);if(cab1())U.push(...cab1().LT);}},
    // a part of the shared cabin through f (position) and fn (normal), in white under its texture; gl(u,v) its dash glow
    part(q,f,fn=(x,y,z)=>[x,y,z],gl=()=>0){for(const i of q.I){P.push(...f(q.P[i*3],q.P[i*3+1],q.P[i*3+2]));N.push(...fn(q.N[i*3],q.N[i*3+1],q.N[i*3+2]));
      C.push(1,1,1);U.push(q.U[i*2],q.U[i*2+1]);G.push(gl(q.U[i*2],q.U[i*2+1]));L.push(this.cl);}},
    box(x0,x1,y0,y1,z0,z1,c,seg=[1,1,1],gl=0,rot){this.add(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0,...seg),[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],rot,c,gl);},
    done(F,m=.03){if(F)for(let i=0;i<P.length;i+=3){const l=L[i/3],v=F.clamp(P[i],P[i+1],P[i+2],l||'xyz',l?m:.01);P[i]=v[0];P[i+1]=v[1];P[i+2]=v[2];}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('glow',new THREE.Float32BufferAttribute(G,1));
      if(cab1())g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.userData.keep=true;return g;}};
}
// a seat in its own frame (hip point at the origin, facing +z): cushion and backrest with raised bolsters, velour inserts, headrest on posts
function cabSeat(g,x,y,z,w,pal,head,floor,rec=.26){const{ins,bol}=pal,h=w/2,b=h-.08,cb=Math.min(.13,y-floor-.01),T=(px,py,pz,a)=>[x+px,y+py*Math.cos(a)-pz*Math.sin(a),z+py*Math.sin(a)+pz*Math.cos(a)];
  const part=(x0,x1,y0,y1,z0,z1,c,a=0)=>g.add(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0,2,1,2),T((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,a),[a,0,0],c);
  part(-h,-b,-cb,.04,.02,.5,bol);part(b,h,-cb,.04,.02,.5,bol);part(-b,b,-cb,0,.03,.47,ins);part(-h,h,-cb,.01,.46,.52,bol);
  if(y-cb>floor+.03)g.box(x-h+.05,x+h-.05,floor,y-cb+.01,z+.04,z+.46,pal.pla);
  const r=-rec;part(-h,-b,0,.5,-.13,.02,bol,r);part(b,h,0,.5,-.13,.02,bol,r);part(-b,b,.02,.47,-.11,-.01,ins,r);part(-h+.01,h-.01,.47,.53,-.13,.01,bol,r);
  for(const hx of head){part(hx-.06,hx-.045,.53,.58,-.07,-.05,pal.pla,r);part(hx+.045,hx+.06,.53,.58,-.07,-.05,pal.pla,r);part(hx-.13,hx+.13,.58,.75,-.11,-.01,bol,r);}
}
// what the driver's pose needs, in the car frame (carentry reads them through ceGeom / DOORS.geom): seat (cushion top under the
// hips), floor, footZ (furthest forward a shoe goes), wheel (hub, rim tilt from upright, radius); the built cabin's, cabSrc fits a
// download's. The cushion is at most 0.90 m under the liner over the head (a 1.80 m driver); the floor reaches cars4Under's pan.
// Once per cut, a copy each call (cabSrc changes it)
function cabNums(S,M){if(!S.cab.num){const B=S.box,xs=clamp(.2*M.dims[1],.36,.5),zh=Math.max(B.zB,B.zBt)+.32,pan=Math.min(Math.max(B.ys<1e9?B.ys+.04:M.r*.7,.12),M.r-.04),
    w={x:xs,y:B.yb-.04,z:zh+.5,tilt:.45,r:.19};
    // a fist on the rim's top reaches 2 cm over it and 7 cm ahead (the top is .171 over the hub, .083 ahead): under the windscreen
    // (cabTop is 5 cm under the shell); the Lada's short door put it 5 cm through the glass while steering
    for(let i=0;i<20&&cabTop(S,xs,w.z+.153)<w.y+.141;i++)w.z-=.01;
    const r=cabSlide(S,{x:xs,y:Math.min(B.y0+.24,B.yb-.33),z:zh+.14},w);
    S.cab.num={seat:r.seat,slid:r.slid,floor:Math.min(B.y0-.02,pan+.03),footZ:B.zF+.37,wheel:r.wheel};}
  return JSON.parse(JSON.stringify(S.cab.num));}
// the seat slid forward (up to 18 cm, the hub no closer than 30 cm) until the wheel is in reach; else cabReach moves the wheel
function cabSlide(S,s0,w){const at=dz=>({x:s0.x,y:Math.min(s0.y,cabLiner(S,s0.x,s0.z+dz-.2)-.9),z:s0.z+dz});
  for(let i=0;i<=18;i++){const s=at(i/100);if(i&&Math.hypot(w.x-s.x,w.y-s.y,w.z-s.z)<.3)break;if(cabReach(w,s)===w)return{seat:s,wheel:w,slid:i/100};}
  const s=at(0);return{seat:s,wheel:cabReach(w,s),slid:0};}
// (the shell's top as carentry's ceCeil finds it, the lowest round the head)
const cabLiner=(S,x,z)=>Math.min(...[-.08,0,.08].flatMap(dx=>[-.1,0,.1].map(dz=>cabTop(S,x+dx,z+dz))));
function cabTop(S,x,z){const P=S.P;let y=-1;for(const I of[S.body,S.door[1],S.door[-1]])for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;if(Math.max(P[a+1],P[b+1],P[c+1])<1)continue;
    const d=(P[b+2]-P[c+2])*(P[a]-P[c])+(P[c]-P[b])*(P[a+2]-P[c+2]);if(Math.abs(d)<1e-12)continue;const l1=((P[b+2]-P[c+2])*(x-P[c])+(P[c]-P[b])*(z-P[c+2]))/d,l2=((P[c+2]-P[a+2])*(x-P[c])+(P[a]-P[c])*(z-P[c+2]))/d;
    if(l1>=0&&l2>=0&&l1+l2<=1)y=Math.max(y,l1*P[a+1]+l2*P[b+1]+(1-l1-l2)*P[c+1]);}return(y>0?y:9)-.05;}
// a wheel the arms reach (hands at ten to two, turned 1.1 rad either way, within 58 cm of the shoulders), else the built one moved there
function cabReach(w,s){const ok=w=>{for(let a=-1.1;a<1.2;a+=.55)for(const[th,d]of[[Math.PI/6,.2],[5*Math.PI/6,-.2]]){const u=w.r*Math.cos(th+a),v=w.r*Math.sin(th+a);
    if(Math.hypot(w.x+u-s.x-d,w.y+v*Math.cos(w.tilt)-s.y-.54,w.z+v*Math.sin(w.tilt)-s.z+.02)>.58)return false;}return true;};
  if(ok(w))return w;for(const dz of[.43,.36,.5])for(const dy of[.4,.35,.3,.45]){const q={x:s.x,y:Math.min(w.y,s.y+dy),z:s.z+dz,tilt:.45,r:.19};if(ok(q))return{...q,moved:true};}
  return{...w,unreached:true};}
// the wheel's frame: at the hub, local z along the column (the rim in local xy)
const cabWheelAt=(o,w)=>{o.position.set(w.x,w.y,w.z);o.rotation.set(w.tilt,0,0);return o;};
// the interior built from the cut's numbers, kept inside the shell by the field; the driver sits on the +x side at carentry's seat
// (zB + .4); the door cards are in the car frame, placed on the doors' pivots
function cabBuild(S,M,pal){const C1=cab1();if(C1)pal=C1.pal;
  const{y0,y1,yb,zF}=S.box,zB=Math.max(S.box.zB,S.box.zBt),F=S.field,zr=M.axles[1],N=cabNums(S,M),xs=N.seat.x,fl=N.floor,yc=N.seat.y,zh=zB+.32;
  const g=cabGeo(),yR=F.yt(0,zB)||y1+.05,{wb,wt}=S.box;
  // floor and footwells (carpet), kick panels and rear side trim below the belt (not in the front doors' openings)
  g.cl='xz';g.box(-wb,wb,fl-.02,fl,zr-.2,zF+.5,pal.car,[10,1,Math.ceil((zF+.7-zr)/.08)]);g.box(-wb,wb,fl,yb-.2,zF+.42,zF+.46,pal.car,[10,2,1]);
  for(const s of[1,-1]){g.box(s*(wb-.02),s*wb,fl,yb+.02,zr-.6,zB-.1,pal.card,[1,Math.ceil((yb-fl)/.05),Math.ceil((zB+.5-zr)/.08)]);g.box(s*(wb-.02),s*wb,fl,yb-.12,zF-.08,zF+.4,pal.card,[1,3,3]);}
  // wheel houses closed above cars4Under's liner (the arch opening is larger on some models: the cabin showed through it)
  g.cl='';for(const[a,R,w]of F.arch)for(const s of[1,-1]){const n=10,q=[[F.r,a]];for(let k=0;k<=n;k++)q.push([F.r+R*Math.sin(Math.PI*k/n),a+R*Math.cos(Math.PI*k/n)]);
    q.push([fl,a-R],[fl,a+R],[F.r,a+R]);const P=[];for(let k=1;k+1<q.length;k++)for(const[y,z]of[q[0],q[k],q[k+1]])P.push(s*(w-.01),y,z);
    const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.Float32BufferAttribute(P,3));h.computeVertexNormals();g.add(h,[0,0,0],null,0x2a2b2d);}
  // headliner: from over the rear seat to the windscreen's top (behind the A-pillar, and where the roof turns down: the Sprinter's
  // reached down inside its windscreen), following the roof
  const zq=Math.max(zr-.05,Math.min(zr+.3,zh-1.05));g.cl='xy';g.box(-wt,wt,yR-.02,yR,zq-.15,Math.min(S.box.zT,F.under(0,yR-.08,1))-.03,pal.top,[12,1,10]);
  const zd=zF-.12;let w;
  // the shared cabin: the dash placed by the wheel's hub (as in the model), x stretched so its binnacle is over the wheel and its
  // ends at the belt's width; the wheel in its own frame at radius r; the driver's seat with its hip point on the seat number and
  // its mirror opposite; the bench at zq, stretched across only; a plinth where a seat's base stops above the floor, and nothing
  // under the floor (the W123's seat bases reached 3 cm off the ground and showed under the doors)
  if(C1){g.cl='';const W=N.wheel,Y=v=>Math.max(fl,v),xm=v=>{const a=Math.abs(v);return Math.sign(v)*(a<=1?a*W.x:W.x+(a-1)*(wb-W.x));};
    g.box(-.12,.12,fl,fl+.17,zr+.4,zF+.3,pal.car,[1,1,6]);g.part(C1.dash,(x,y,z)=>[xm(x),Y(W.y+y),W.z+z],undefined,(u,v)=>u<.12&&v>.74?.9:0);
    w=cabGeo();w.part(C1.wheel,(x,y,z)=>[x*W.r,y*W.r,z*W.r]);
    for(const s of[1,-1]){g.part(C1.seat,(x,y,z)=>[s*(xs+x),Y(yc+y),N.seat.z+z],(x,y,z)=>[s*x,y,z]);if(yc-.35>fl+.03)g.box(s*xs-.2,s*xs+.2,fl,yc-.33,N.seat.z-.3,N.seat.z+.2,pal.pla);}
    let b0=9,b1=-9;for(let i=0;i<C1.bench.P.length;i+=3){b0=Math.min(b0,C1.bench.P[i]);b1=Math.max(b1,C1.bench.P[i]);}
    const wq=Math.min(1.4,2*((F.hx(zq+.2,yc)||.8)-.1)),yq=Math.min(y0+.22,yb-.35),k=wq/(b1-b0);
    g.part(C1.bench,(x,y,z)=>[x*k,Y(yq+y),zq+z]);if(yq-.34>fl+.03)g.box(-wq/2,wq/2,fl,yq-.32,zq-.1,zq+.35,pal.pla);
  }else{
    // dash: top at the belt from the knees to the windscreen, binnacle over two gauges, centre stack with a radio, glovebox
    const yd=yb+.03;g.cl='xyz';g.box(-wb,wb,yb-.2,yd,zd,zF+.7,pal.pla,[12,2,4]);g.box(-wb,wb,yd,yd+.012,zd+.12,zF+.7,0x26272a,[12,1,3]);g.cl='';
    g.box(-.12,.12,fl,fl+.17,zr+.4,zF+.3,pal.car,[1,1,6]);
    g.box(xs-.19,xs+.19,yd,yd+.07,zd-.02,zd+.22,0x252629,[2,1,2]);g.box(xs-.17,xs+.17,yb-.1,yd,zd-.005,zd+.01,0x1c1d20);
    for(const dx of[-.085,.085])g.add(new THREE.CylinderGeometry(.052,.052,.006,16),[xs+dx,yb-.035,zd-.008],[Math.PI/2,0,0],0x101113,.9);
    g.box(-.15,.15,fl+.15,yb-.03,zd+.02,zd+.25,pal.pla,[1,2,1]);g.box(-.09,.09,yb-.12,yb-.08,zd+.012,zd+.02,0x121314,[1,1,1],.6);
    g.box(-.09,.09,yb-.2,yb-.16,zd+.012,zd+.02,0x6f7378);g.box(-xs-.16,-xs+.16,yb-.17,yb-.05,zd-.012,zd,pal.card);
    // steering wheel: rim, hub, three spokes in the wheel's frame (a mesh of its own, doorStep turns it), the column into the dash;
    // 26 degrees off upright, the top toward the windscreen
    w=cabGeo();const at=(q,geo,x,y,z,rx,rz,c)=>q.add(geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,0,rz)).setPosition(x,y,z)),[0,0,0],null,c);
    at(w,new THREE.TorusGeometry(.19,.017,6,24),0,0,0,0,0,0x1b1c1e);at(w,new THREE.CylinderGeometry(.06,.065,.05,12),0,0,-.02,Math.PI/2,0,0x232427);
    for(const a of[0,Math.PI,-Math.PI/2])at(w,new THREE.BoxGeometry(.15,.032,.016),Math.cos(a)*.11,Math.sin(a)*.11,-.01,0,a,0x1b1c1e);
    const H=N.wheel;g.add(new THREE.CylinderGeometry(.03,.035,.3,8).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI/2).setPosition(0,0,.16)),[H.x,H.y,H.z],[H.tilt,0,0],0x1b1c1e);
    // gear lever and handbrake on the tunnel
    const zg=zh+.62;g.add(new THREE.CylinderGeometry(.011,.013,.2,6),[0,fl+.27,zg],[-.15,0,0],0x1b1c1e);g.add(new THREE.SphereGeometry(.03,8,6),[0,fl+.37,zg-.015],null,0x232427);
    g.box(-.06,.06,fl+.17,fl+.2,zg-.07,zg+.07,0x1b1c1e);g.box(-.025,.025,fl+.17,fl+.22,zh-.05,zh+.2,0x2a2b2e,[1,1,1],0,[.12,0,0]);
    // seats: two fronts, a rear bench (over the rear axle at the latest), headrests; a parcel shelf behind it
    for(const x of[xs,-xs])cabSeat(g,x,yc,N.seat.z-.14,.5,pal,[0],fl);
    const wq=Math.min(1.4,2*((F.hx(zq+.2,yc)||.8)-.1));
    cabSeat(g,0,Math.min(y0+.22,yb-.35),zq,wq,pal,[-wq/2+.27,wq/2-.27],fl,.3);
  }
  g.cl='xz';g.box(-wb,wb,yb+.01,yb+.03,zq-.6,zq-.28,pal.pla,[10,1,4]);
  return{cabin:g.done(F),wheel:w.done(null),zd,zq,num:N};
}
// door cards: the door's skin below the belt, 1.5 cm in, reversed; armrest, pull handle, map pocket, handle, belt strip, no further
// out than the card itself (the shell's field is narrower at the belt and by the windscreen, wider at the mirror)
function cabCards(S,pal){const{yb,zF,y0}=S.box,zB=Math.max(S.box.zB,S.box.zBt),fl=y0-.02,C1=cab1(),z0=Math.min(S.box.zB,S.box.zBt);if(C1)pal=C1.pal;
  const cards={};for(const s of[1,-1]){const c=cabGeo(),D=S.door[s],e=S.edgeAt[s],P=S.P,col=new THREE.Color(pal.card);
    for(let t=0;t<e;t+=3){const q=k=>D[t+k]*3,u=[0,1,2].map(c=>P[q(1)+c]-P[q(0)+c]),v=[0,1,2].map(c=>P[q(2)+c]-P[q(0)+c]),nx=u[1]*v[2]-u[2]*v[1];
      // only skin facing out (a door's rear edge face, copied in, showed beside the E34's recessed rear door)
      if(nx*s<.3*Math.hypot(nx,u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]))continue;const A={P:[],N:[],U:null,C:[]};for(const k of[0,2,1]){const v=D[t+k];A.P.push(P[v*3]-s*.015,P[v*3+1],P[v*3+2]);A.N.push(-S.N[v*3],-S.N[v*3+1],-S.N[v*3+2]);A.C.push(col.r,col.g,col.b);}
      const[poly]=doorClip(A,[0,1,2],[[0,1,0,-yb],[-s,0,0,.3]]);for(let k=1;k+1<poly.length;k++)for(const q of[poly[0],poly[k],poly[k+1]]){c.P.push(A.P[q*3],A.P[q*3+1],A.P[q*3+2]);c.N.push(A.N[q*3],A.N[q*3+1],A.N[q*3+2]);c.C.push(A.C[q*3],A.C[q*3+1],A.C[q*3+2]);c.G.push(0);c.L.push('');
        // the shared cabin's front door card stretched over the plate: front edge to back, door bottom to belt
        if(C1){const U=C1.UC;c.U.push(U[0]+(zF-A.P[q*3+2])/(zF-z0)*(U[1]-U[0]),U[2]+(A.P[q*3+1]-y0)/(yb-y0)*(U[3]-U[2]));}}}
    if(C1){cards[s]=c.done(null);continue;}
    const F=cabField(c.P,c.P.map((v,i)=>i).slice(0,c.P.length/3),1),zm=(zF+zB)/2,xi=z=>s*((F.hx(z,yb-.2)||S.box.wb)-.015);c.cl='x';
    c.box(xi(zm)-s*.07,xi(zm),yb-.24,yb-.18,zm-.28,zm+.12,pal.bol,[1,1,8]);c.box(xi(zF-.22)-s*.05,xi(zF-.22),yb-.12,yb-.06,zF-.3,zF-.18,0x9a9ea3,[1,1,3]);
    c.box(xi(zm)-s*.045,xi(zm),fl+.12,fl+.24,zm-.3,zm+.25,pal.pla,[1,3,11]);c.box(xi(zm)-s*.015,xi(zm)+s*.005,yb-.03,yb+.005,zB+.05,zF-.05,0x1b1c1e,[1,1,Math.ceil((zF-zB)/.05)]);
    for(let i=0;i<c.P.length;i+=3)if(c.L[i/3]){const v=F.clamp(c.P[i],c.P[i+1],c.P[i+2],'x',0);c.P[i]=v[0];}
    cards[s]=c.done(null);}
  return cards;
}
// a download's interior (cars4 F.int, unpacked bytes): u32 vertex count, u32 index count, i16 xyz mm, i8 normal, u8 rgb, u16 index;
// what lies in a front door's opening goes (the door cards are built, in its colour), the rest is the cabin. The driver's numbers
// (cabNums) are read off it, the built cabin's where that fails (userData.num); its steering wheel is split out (userData.wheel)
function cabSrc(u,S,M){const dv=new DataView(u.buffer,u.byteOffset,u.byteLength),n=dv.getUint32(0,true),m=dv.getUint32(4,true),B=S.box,zB=Math.min(B.zB,B.zBt);let o=8,W;
  const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);for(let i=0;i<n*3;i++,o+=2)P[i]=dv.getInt16(o,true)/1000;for(let i=0;i<n*3;i++,o++)N[i]=dv.getInt8(o,true)/127;
  for(let i=0;i<n*3;i++,o++)C[i]=dv.getUint8(o)/255*.85;const I=[],mc=[0,0,0,0];
  for(let t=0;t<m;t+=3,o+=6){const a=dv.getUint16(o,true),b=dv.getUint16(o+2,true),c=dv.getUint16(o+4,true),x=Math.abs(P[a*3]+P[b*3]+P[c*3])/3,y=(P[a*3+1]+P[b*3+1]+P[c*3+1])/3,z=(P[a*3+2]+P[b*3+2]+P[c*3+2])/3;
    if(x>Math.abs(S.hinge[1][0])-.22&&z>zB-.03&&z<B.zF+.08&&y>B.y0-.1&&y<B.y1){if(y<B.yb){for(let k=0;k<3;k++)mc[k]+=C[a*3+k];mc[3]++;}continue;}I.push(a,b,c);}
  const num=cabNums(S,M),x0=num.seat.x,zS=Math.max(B.zB,B.zBt);W=cabWheelFit(P,I,{x:x0,y:B.yb-.04,z:zS+.82});
  // seat: where the top surface in the driver's column rises onto the backrest (only near the built seat, else the built numbers stay);
  // the floor ahead of the cushion's front (median of the lowest points), the footwell's front the furthest point just above it
  const top=new Map(),bot=new Map(),pts=[];for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,e=I[t+2]*3;if(Math.max(P[a],P[b],P[e])<x0-.3||Math.min(P[a],P[b],P[e])>x0+.3)continue;
    const L=Math.max(Math.hypot(P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]),Math.hypot(P[e]-P[a],P[e+1]-P[a+1],P[e+2]-P[a+2]),Math.hypot(P[e]-P[b],P[e+1]-P[b+1],P[e+2]-P[b+2])),q=Math.max(1,Math.ceil(L/.025));
    for(let i=0;i<=q;i++)for(let j=0;i+j<=q;j++){const f=k=>P[a+k]+(P[b+k]-P[a+k])*i/q+(P[e+k]-P[a+k])*j/q,x=f(0),y=f(1),z=f(2);if(y>B.yb)continue;pts.push(x,y,z);
      if(Math.abs(x-x0)<.12){const k=Math.round(z/.02);if(!(top.get(k)>=y))top.set(k,y);if(!(bot.get(k)<=y))bot.set(k,y);}}}
  const k1=Math.round((zS-.2)/.02);let k=Math.round((zS+.5)/.02);while(k>k1&&!(top.get(k)<B.yb-.2))k--;while(k>k1&&!(top.get(k)>B.yb-.2))k--;
  const ys=[];for(let j=k+5;j<=k+11;j++)if(top.has(j))ys.push(top.get(j));ys.sort((a,b)=>a-b);const yc=ys[ys.length>>1],zc=(k+1)*.02+.14;
  const y1=Math.min(B.y0+.24,B.yb-.33);let cush=null;num.seat={x:x0,y:y1,z:zS+.46};num.seatZ='built';
  if(k>k1&&Math.abs(zc-num.seat.z)<.3&&Math.abs(yc-y1)<.2&&yc>num.floor+.15){cush=yc;let lo=9,hi=-9;for(let i=0;i<pts.length;i+=3)if(Math.abs(pts[i+2]-zc)<.1&&Math.abs(pts[i+1]-yc)<.03){lo=Math.min(lo,pts[i]);hi=Math.max(hi,pts[i]);}
    num.seat={x:hi>lo&&Math.abs((lo+hi)/2-x0)<.1?(lo+hi)/2:x0,y:yc,z:zc};num.seatZ='mesh backrest';
    let kc=k+6;while(kc<k+40&&!(top.get(kc)<yc-.12))kc++;const fs=[];for(let j=kc+2;j<=kc+22;j++)if(bot.has(j))fs.push(bot.get(j));fs.sort((a,b)=>a-b);
    const fl=fs[fs.length>>1];if(fl<yc-.12){num.floor=fl;let zf=-9;for(let i=0;i<pts.length;i+=3)if(Math.abs(pts[i]-x0)<.15&&pts[i+1]<fl+.25&&pts[i+2]>kc*.02)zf=Math.max(zf,pts[i+2]);if(zf>zc+.4)num.footZ=zf-.05;}}
  if(cush==null){const m=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(P,3)).setIndex(I),new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),
      down=(z,y)=>{const h=new THREE.Raycaster(new THREE.Vector3(x0,y,z),new THREE.Vector3(0,-1,0),0,2).intersectObject(m)[0];return h&&h.point.y;},z=num.seat.z,c=down(z,B.yb-.1);
    if(c!=null&&Math.abs(c-y1)<.2&&c<B.yb-.15){cush=c;num.seat={x:x0,y:c,z};const f=down(z+.45,c-.08);if(f!=null&&f<c-.12)num.floor=f;}m.geometry.dispose();}
  // the liner over his head rules (he sits into a higher cushion by sink); a found wheel out of his reach slides the seat, else it
  // stays in the cabin, not turning. Without one the built placeholder (fixed), or if that is out of reach the middle of the
  // download's points where a hub must be, if that is in reach
  let w=W&&W.num;if(!w){const c=num.seat,q=[];for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1]-c.y,z=P[i*3+2]-c.z;if(Math.abs(x-c.x)<.22&&y>.12&&y<.58&&z>.3&&z<.56)q.push(x,y,z);}
    w=num.wheel;if(q.length>60){const m=k=>{let a=0;for(let i=k;i<q.length;i+=3)a+=q[i];return a/(q.length/3);};
      num.wheelEst={x:m(0),y:c.y+clamp(m(1),.25,.45),z:c.z+clamp(m(2),.36,.5),tilt:.45,r:.19};}}
  let sl=W&&cabSlide(S,num.seat,W.num);if(sl&&sl.wheel!==W.num){W=null;sl=null;}
  if(!sl){const s0={...num.seat,y:Math.min(num.seat.y,cabLiner(S,num.seat.x,num.seat.z-.2)-.9)},e=num.wheelEst;
    sl={seat:s0,wheel:cabReach(!W&&e&&cabReach(w,s0)!==w&&cabReach(e,s0)===e?e:w,s0),slid:0};}
  num.seat=sl.seat;num.slid=sl.slid;num.wheel=sl.wheel;num.sink=cush==null?null:cush-num.seat.y;
  if(W){num.wheel=W.num;const V=new Map(),q=[],nn=[],cc=[],ix=[],co=Math.cos(W.num.tilt),si=Math.sin(W.num.tilt);
    for(const t of W.tris)for(let k=0;k<3;k++){const i=I[t+k];let j=V.get(i);if(j===undefined){V.set(i,j=V.size);q.push(...W.loc(i));nn.push(N[i*3],N[i*3+1]*co+N[i*3+2]*si,N[i*3+2]*co-N[i*3+1]*si);cc.push(C[i*3],C[i*3+1],C[i*3+2]);}ix.push(j);}
    const w=W.geo=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute(q,3));w.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));
    w.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));w.setAttribute('glow',new THREE.Float32BufferAttribute(new Float32Array(V.size),1));w.setIndex(ix);w.userData.keep=true;
    const s=new Set(W.tris);let k=0;for(let t=0;t<I.length;t+=3)if(!s.has(t)){I[k++]=I[t];I[k++]=I[t+1];I[k++]=I[t+2];}I.length=k;}
  // kept inside the shell like the built one (trim poked through bonnets, roofs, windows and arches); not 'z': it pulled an Accord's
  // headliner across its side windows
  for(let i=0;i<n*3;i+=3){const v=S.field.clamp(P[i],P[i+1],P[i+2],'xYw',.005);P[i]=v[0];P[i+1]=v[1];P[i+2]=v[2];}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
  g.setAttribute('glow',new THREE.BufferAttribute(new Float32Array(n),1));g.setIndex(I);g.userData.keep=true;
  // the door cards take the colour of the download's own door panels
  // a saturated mean is a material's placeholder colour (the V70's door panels are pure green): the palette's card then
  if(mc[3]>10){const k=new THREE.Color(mc[0]/mc[3],mc[1]/mc[3],mc[2]/mc[3]);if(k.getHSL({}).s<.5)g.userData.card=k.getHex();}g.userData.num=num;g.userData.wheel=W&&W.geo;return g;
}
// a download's steering wheel round where the built one would sit: the largest welded group of triangles 26-50 cm across, flat on a
// plane tilted 9-46 degrees (spokes and hub dish make up to 7 cm), a third of its points on the rim. What lies in that disc is split
// out, in the wheel's frame (cabWheelAt); null if nothing fits (a wheel in one piece with the dash)
function cabWheelFit(P,I,w0){const n=P.length/3,key=new Map(),wid=new Int32Array(n);
  for(let i=0;i<n;i++){const k=Math.round(P[i*3]*500)+','+Math.round(P[i*3+1]*500)+','+Math.round(P[i*3+2]*500);let v=key.get(k);if(v===undefined)key.set(k,v=key.size);wid[i]=v;}
  const par=Int32Array.from({length:key.size},(_,i)=>i),fd=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a;};
  for(let t=0;t<I.length;t+=3){const a=fd(wid[I[t]]);par[fd(wid[I[t+1]])]=a;par[fd(wid[I[t+2]])]=a;}
  const G=new Map();for(let t=0;t<I.length;t+=3){const r=fd(wid[I[t]]);let g=G.get(r);if(!g)G.set(r,g=new Set());for(let k=0;k<3;k++)g.add(I[t+k]);}
  const fit=V=>{let c=[0,0,0],mn=9,mx=-9;for(const i of V){for(let k=0;k<3;k++)c[k]+=P[i*3+k]/V.length;mn=Math.min(mn,P[i*3]);mx=Math.max(mx,P[i*3]);}
    if(V.length<20||Math.abs(c[0]-w0.x)>.2||Math.abs(c[1]-w0.y)>.3||Math.abs(c[2]-w0.z)>.4||mx-mn<.26||mx-mn>.5)return null;
    let best=null;for(let t=.15;t<.8;t+=.01){const ny=-Math.sin(t),nz=Math.cos(t);let s=0,s2=0;for(const i of V){const d=P[i*3+1]*ny+P[i*3+2]*nz;s+=d;s2+=d*d;}const sd=Math.sqrt(Math.max(0,s2/V.length-(s/V.length)**2));if(!best||sd<best.sd)best={t,sd,d:s/V.length};}
    if(best.sd>.07)return null;const co=Math.cos(best.t),si=Math.sin(best.t),uv=V.map(i=>[P[i*3],P[i*3+1]*co+P[i*3+2]*si]);let vl=9,vh=-9;for(const[,v]of uv){vl=Math.min(vl,v);vh=Math.max(vh,v);}
    const cu=(mn+mx)/2,cv=(vl+vh)/2,rr=uv.map(([u,v])=>Math.hypot(u-cu,v-cv)).sort((a,b)=>a-b),R=rr[Math.floor(rr.length*.95)]-.015,ring=rr.filter(r=>r>.75*R).length/rr.length;
    if(R<.12||R>.22||ring<.3)return null;
    return{t:best.t,R,n:V.length,c:[cu,cv*co-best.d*si,cv*si+best.d*co]};};
  let f=null;for(const g of G.values()){const q=fit([...g]);if(q&&(!f||q.n>f.n))f=q;}if(!f)return null;
  const{t,R,c}=f,loc=i=>{const d=[0,1,2].map(k=>P[i*3+k]-c[k]);return[d[0],d[1]*Math.cos(t)+d[2]*Math.sin(t),d[2]*Math.cos(t)-d[1]*Math.sin(t)];},inn=i=>{const[x,y,z]=loc(i);return Math.abs(z)<.1&&Math.hypot(x,y)<R+.03;};
  const tris=[];for(let k=0;k<I.length;k+=3)if(inn(I[k])&&inn(I[k+1])&&inn(I[k+2]))tris.push(k);
  return tris.length>20?{tris,num:{x:c[0],y:c[1],z:c[2],tilt:t,r:R},loc}:null;}
// the car's own cut body and doors (once per car; the cut once per model version)
function doorsFit(c){
  const b=c&&c.g.userData.body.children[0],F=c&&c.g.userData.car2;
  if(!b||!F||!F.cars4||!F.M.wheels||DOOR_TUNE[F.key]===0)return null;
  if(b.userData.doors)return b.userData.doors;
  const dented=b.userData.base&&!b.userData.doorsCut;let raw=b.userData.base||b.geometry;if(!dented&&F.hi&&raw===F.paint)raw=F.hi.paint;
  const t0=performance.now();let S=!dented&&DOORS.cache.get(raw);
  if(!S){S=doorSplit(dented?b.geometry:raw,F.M);if(!dented)DOORS.cache.set(raw,S);DOORS.ms[F.key]=+(performance.now()-t0).toFixed(2);}
  const pos=new THREE.BufferAttribute(S.P.slice(),3),nor=new THREE.BufferAttribute(S.N,3),uv=new THREE.BufferAttribute(S.U,2),cl=new THREE.BufferAttribute(S.C,3);
  const mk=(I,n=nor)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',pos);g.setAttribute('normal',n);g.setAttribute('uv',uv);g.setAttribute('color',cl);g.setIndex(new THREE.BufferAttribute(I,1));return g;};
  if(dented)b.geometry.dispose();else b.userData.base=raw;
  b.geometry=mk(S.body);b.userData.doorsCut=true;
  const pal=Math.floor(hash(F.key+c.g.id*7.31)*CAB_PAL.length),K=S.cab[pal]||(S.cab[pal]={...cabBuild(S,F.M,CAB_PAL[pal]),cards:cabCards(S,CAB_PAL[pal])});
  const D={c,S,F,sp:c.speed,acc:0,box:S.box,near:false,on:false,src:false,z0:K.zq-.5,z1:S.box.zF+.6,cabin:new THREE.Mesh(K.cabin,DOORS.cabin),wa:0};D.cabin.visible=false;b.add(D.cabin);
  D.cabin.onBeforeRender=()=>{const u=DOORS.cu;u.uDash.value=player.mode==='car'&&player.car===c?clamp(ENV.night.value*1.4-.2,0,1):0;u.uZd.value=K.zd;DOORS.cabin.uniformsNeedUpdate=true;};
  // the steering wheel turns in a frame of its own inside the cabin (shown, dented and refitted with it); wa its angle (rad)
  D.wheel={p:cabWheelAt(new THREE.Object3D(),K.num.wheel),m:new THREE.Mesh(K.wheel,DOORS.cabin)};D.wheel.m.onBeforeRender=D.cabin.onBeforeRender;D.wheel.p.add(D.wheel.m);D.cabin.add(D.wheel.p);
  // near the camera the body and doors move to a layer nothing renders and two passes over the same geometry draw them: the glass-less
  // variant (A, also in shadows and grassMap) and the glass (B); body.material stays the shared one for everything else. A material
  // set from outside (grassMap's swap) holds until one of ours is put back: putting back what the getter gave earlier (none, before
  // the glass came on) stuck the passes invisible
  // owner 2026-11-29: tinted glass on every car, the player's too; the see-through passes stay for a later change of mind
  D.glass=false;
  const pass=(g,k)=>{const o=new THREE.Mesh(g),f=()=>{const v=D.on&&cabGlass(b.material,F,D.box.yb,D.z0,D.z1);return v?v[k]:DOORS.none;};let ov=null;
    Object.defineProperty(o,'material',{configurable:true,get:()=>ov||f(),set(v){ov=v&&!v.userData.cab?v:null;}});
    if(k==='B')o.renderOrder=1;else{o.castShadow=b.castShadow;o.receiveShadow=b.receiveShadow;}return o;};
  const glassOf=g=>[pass(g,'A'),pass(g,'B')];
  if(D.glass)b.add(...glassOf(b.geometry));
  for(const s of[1,-1]){const[hx,hz]=S.hinge[s],p=new THREE.Object3D(),d=new THREE.Mesh(mk(S.door[s]));
    // always the body's material (palette, respray, police livery, grassMap's temporary swap: it saves and restores the body
    // before the door, so a door holding a material of its own kept the swapped one)
    Object.defineProperty(d,'material',{configurable:true,get:()=>b.material,set:()=>{}});
    const card=new THREE.Mesh(K.cards[s],DOORS.cabin);card.visible=false;card.onBeforeRender=D.cabin.onBeforeRender;
    p.position.set(hx,0,hz);d.position.set(-hx,0,-hz);card.position.copy(d.position);d.castShadow=b.castShadow;d.receiveShadow=b.receiveShadow;
    if(D.glass)d.add(...glassOf(d.geometry));p.add(d,card);b.add(p);D[s]={p,d,card,a:0,w:0,to:0,tw:null,sw:false,by:null};}
  // the shell is one-sided: its inside (doors too) in a dark trim grey, else an open door and the cabin showed the street
  // through frames, glass and roof (offset back: some downloads carry an inward twin of the glass)
  D.back=[b,D[1].d,D[-1].d].map(o=>{const m=new THREE.Mesh(o.geometry,DOORS.back);m.visible=false;o.add(m);return m;});
  D.hx=S.hinge[1][0];D.L=S.box.zF-Math.min(S.box.zB,S.box.zBt);DOORS.cars.add(c);return b.userData.doors=D;
}
// see-through glass: variant A of a body material draws without the glass and, above the belt round the cabin, the paint's inner side
// too (pillars, frames and roof seen through the glass), variant B only the glass's outer side (some downloads carry an inward twin), transparent, over the cabin.
// From 12 m to 29 m the glass turns opaque and the inner side dithers out, evenly, so the switch to the plain body at 30 / 34 m
// shows nothing. Glass is a dark texel above the belt, not facing up
// or down, and not paint (on models whose mask leaves the windows out). Same programs for every car of a key.
const CAB_V=new WeakMap();
function cabGlass(m,F,yb,z0,z1){if(!m||!m.userData.cp||!m.map||CAB_NOGLASS[F.key])return null;let v=CAB_V.get(m);if(v)return v;
  const U={uCbY:{value:yb},uCbK:{value:CAB_MASKGLASS[F.key]?0:1},uCbZ:{value:new THREE.Vector2(z0,z1)},uCbL:{value:new THREE.Vector2(...(CAB_GLASSL[F.key]||[0,.22]))}};
  const mk=b=>{const q=new THREE.MeshLambertMaterial();q.copy(m);q.userData=Object.assign({},m.userData,{cab:true});q.side=b?THREE.FrontSide:THREE.DoubleSide;if(b){q.transparent=true;q.depthWrite=false;}
    q.customProgramCacheKey=()=>m.customProgramCacheKey()+(b?'|cbB':'|cbA');
    q.onBeforeCompile=function(sh){m.onBeforeCompile.call(this,sh);Object.assign(sh.uniforms,U);const k=sh.fragmentShader.includes('uniform sampler2D uMask');
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCbN;').replace('vCpP=position;','vCpP=position;vCbN=normal;');
      let f=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uCbY,uCbK;uniform vec2 uCbZ,uCbL;varying vec3 vCbN;').replace('#include <map_fragment>',`#include <map_fragment>
{float cbG=0.,cbL=dot(sampledDiffuseColor.rgb,vec3(.3,.59,.11));if(vMapUv.x<1.5)cbG=(1.-smoothstep(uCbL.y-.06,uCbL.y+.06,cbL))*(uCbL.x>0.?smoothstep(uCbL.x-.03,uCbL.x+.03,cbL):1.)*step(uCbY,vCpP.y)*step(abs(normalize(vCbN).y),.94)${k?'*(1.-uCbK*step(.5,texture2D(uMask,vMapUv).r))':''};
if(cbG${b?'<':'>'}.5)discard;${b?'if(dot(vCbN,vec3(vCpP.x,vCpP.y-uCbY,.3*vCpP.z))<0.)discard;':''}${b?'':'if(!gl_FrontFacing&&(vCpP.y<uCbY||vCpP.z<uCbZ.x||vCpP.z>uCbZ.y'+(k?'||texture2D(uMask,vMapUv).r<.5':'')+'||fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)<clamp((length(vViewPosition)-12.)/17.,0.,1.)))discard;'}}`);
      if(b)f=f.replace('#include <opaque_fragment>','diffuseColor.a=mix(.3+.5*pow(1.-saturate(dot(normal,geometryViewDir)),3.),1.,clamp((length(vViewPosition)-12.)/17.,0.,1.));\n#include <opaque_fragment>');
      sh.fragmentShader=f;};return q;};
  CAB_V.set(m,v={A:mk(0),B:mk(1)});return v;}
// dents add up without a bound in dent itself (3 s against a wall crushed a body through its cabin and off its wheels): no vertex
// ends up more than 22 cm from where the model has it. The cabin and the door cards are pushed in with the shell (dent's own
// falloff, on this car's copy), so nothing pokes out of a crushed corner.
const DENT_MAX=.22;
function dentCap(a,o){const A=a.array,n=Math.min(A.length,o.length);let ch=false;
  for(let i=0;i<n;i+=3){const dx=A[i]-o[i],dy=A[i+1]-o[i+1],dz=A[i+2]-o[i+2],d=Math.hypot(dx,dy,dz);if(d>DENT_MAX){const k=DENT_MAX/d;A[i]=o[i]+dx*k;A[i+1]=o[i+1]+dy*k;A[i+2]=o[i+2]+dz*k;ch=true;}}
  if(ch)a.needsUpdate=true;}
{const f=dent;dent=function(c,wx,wz,depth){f(c,wx,wz,depth);const b=c&&c.g.userData.body.children[0];if(!b||depth<.01)return;const D=b.userData.doors;
  if(D)dentCap(b.geometry.attributes.position,D.S.P);else if(b.userData.base)dentCap(b.geometry.attributes.position,b.userData.base.attributes.position.array);
  if(!D)return;
  const ch=Math.cos(c.h),sh=Math.sin(c.h),lx=wx*ch-wz*sh,lz=wx*sh+wz*ch,L=Math.hypot(lx,lz)||1,ux=lx/L,uz=lz/L,t=Math.min(.87/Math.max(1e-3,Math.abs(ux)),2.2/Math.max(1e-3,Math.abs(uz))),px=ux*t,pz=uz*t;
  // (the wheel's vertices are in its own frame: W takes them to the cabin's)
  for(const m of[D.cabin,D[1].card,D[-1].card,D.wheel.m]){if(!m.userData.own){m.userData.orig=m.geometry.attributes.position.array;m.geometry=m.geometry.clone();m.userData.own=true;}const a=m.geometry.attributes.position,v=new THREE.Vector3();
    if(m===D.wheel.m){D.wheel.p.updateMatrix();m.updateMatrix();}const W=m===D.wheel.m?new THREE.Matrix4().multiplyMatrices(D.wheel.p.matrix,m.matrix):null,Wi=W&&W.clone().invert();
    for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);if(W)v.applyMatrix4(W);const d=Math.hypot(v.x-px,(v.y-.6)*.8,v.z-pz);if(d>.7)continue;const k=depth*(1-d/.7)**2;v.set(v.x-ux*k,v.y-k*.25,v.z-uz*k);if(Wi)v.applyMatrix4(Wi);a.setXYZ(i,v.x,v.y,v.z);}
    a.needsUpdate=true;dentCap(a,m.userData.orig);}};}
// a repair puts the shared body back: cut it again
{const f=fixCar;fixCar=function(c){const b=c.g.userData.body.children[0],D=b.userData.doors;f(c);if(!D)return;
  for(const m of[D.cabin,D[1].card,D[-1].card,D.wheel.m])if(m.userData.own)m.geometry.dispose();
  for(const o of b.children.slice())b.remove(o);b.userData.doors=null;b.userData.doorsCut=false;DOORS.cars.delete(c);const E=doorsFit(c);
  if(E)for(const s of[1,-1])Object.assign(E[s],{a:D[s].a,to:D[s].to,sw:D[s].sw,w:D[s].w,by:D[s].by});};}
function doorTo(c,o,open,by){
  const to=open?DOOR_OPEN:0;if(open)o.by=by;if(o.to===to&&(o.tw||!o.sw))return;o.sw=false;o.to=to;
  if(open&&o.a<.05&&CS.ok&&snd)csShot('door_open',soundAt(c.x,c.z,60,1),.45);
  o.tw={a0:o.a,t:0,dur:Math.max(.05,(open?DOOR_IN:DOOR_SHUT)*Math.abs(to-o.a)/DOOR_OPEN),open};
}
function doorShutSound(c){if(CS.ok&&snd)csShot('door_close',soundAt(c.x,c.z,60,1),.5);}
// what holds a door open: carentry's sequences (CE.dopen), a driver who just jumped out of it (and while the player walks up to that door)
function doorWant(c,D,s){
  if(CE.dc===c&&CE.ds===s&&CE.dopen)return'ce';
  // walking back to a door that is still open keeps it open
  if(CE.ph==='walk'&&CE.c===c&&CE.side===s&&D[s].a>.05)return D[s].by||'ce';
  const q=D.npc;if(q&&q.s===s&&q.t>0)return'npc';
  return null;
}
function doorStep(c,dt){
  const D=c.g.userData.body.children[0].userData.doors;if(!D)return;
  const A=(c.speed-D.sp)/dt;D.sp=c.speed;D.acc+=(A-D.acc)*Math.min(1,dt*12);if(D.npc)D.npc.t-=dt;
  const cp=camera.position,b=c.g.userData.body.children[0];D.near=D.glass&&!PHONE&&Math.hypot(c.x-cp.x,c.z-cp.z)<(D.near?34:30);
  D.on=D.near&&!!cabGlass(b.material,D.F,D.box.yb,D.z0,D.z1);const L=D.on?31:0;b.layers.set(L);D[1].d.layers.set(L);D[-1].d.layers.set(L);
  if(!D.src&&D.F.int&&!D.cabin.userData.own){D.src=true;const S=D.S,g=S.cab.src||(S.cab.src=cabSrc(D.F.int,S,D.F.M));D.cabin.geometry=g;
    // the download's own wheel turns if it was found, else it stays in the cabin as it is
    if(g.userData.wheel){D.wheel.m.geometry=g.userData.wheel;cabWheelAt(D.wheel.p,g.userData.num.wheel);}else{D.wheel.m.visible=false;D.wheel.fixed=true;}
    if(g.userData.card!=null){const k=S.cab.srcCards||(S.cab.srcCards=cabCards(S,{...CAB_PAL[0],card:g.userData.card,bol:g.userData.card,pla:g.userData.card}));D[1].card.geometry=k[1];D[-1].card.geometry=k[-1];}}
  let open=false;
  for(const s of[1,-1]){const o=D[s],want=doorWant(c,D,s);
    // the player's hand on the door moves it (carentry's CE.dh); let go, it goes on from there
    if(CE.dh!=null&&(CE.ph==='in'||CE.ph==='out')&&CE.dc===c&&CE.ds===s){if(!o.a&&o.to!==-1&&CS.ok&&snd)csShot('door_open',soundAt(c.x,c.z,60,1),.45);o.a=CE.dh;o.tw=null;o.sw=false;o.to=-1;o.by='ce';}
    else if(want)doorTo(c,o,true,want);else if(!o.sw&&o.to)doorTo(c,o,false);
    if(o.tw){const w=o.tw;w.t+=dt;const u=Math.min(1,w.t/w.dur),e=w.open?1-(1-u)**3:u*u;o.a=w.a0+(o.to-w.a0)*e;
      if(u>=1){o.tw=null;if(!w.open&&!(player.mode==='car'&&player.car===c))doorShutSound(c);if(!w.open)o.by=null;}}
    else if(o.sw){
      // bail-out: the hinge as a damped spring, pushed open as the car slows and shut by the air while it is fast
      const v=c.speed,sa=Math.sin(o.a);o.w+=(-1.5*D.acc*sa-.012*v*v*sa-1.5*o.a-1.2*o.w)*dt;o.a+=o.w*dt;
      if(o.a>DOOR_OPEN){o.a=DOOR_OPEN;o.w*=-.3;}
      if(o.a<0){if(Math.abs(v)<.5){o.a=o.w=0;o.sw=false;o.to=0;o.by=null;doorShutSound(c);}else{o.a=0;o.w*=-.25;}}}
    o.p.rotation.y=-s*o.a;open=open||o.a>.002;}
  // c.steer is already eased (the front wheels take it as it is)
  D.wa=player.mode==='car'&&player.car===c&&!D.wheel.fixed?-clamp(c.steer,-1,1)*DOORS.wheelTurn:0;D.wheel.m.rotation.z=D.wa;
  D.cabin.visible=D[1].card.visible=D[-1].card.visible=open||D.near;
  // and the shell's inside while the cabin shows, and in the player's car off phones (the camera can end up in it)
  const bv=open||D.near||!PHONE&&player.mode==='car'&&player.car===c;for(const m of D.back)m.visible=bv;
}
{const ut=updateTraffic;updateTraffic=function(dt){ut(dt);if(!(dt>0))return;for(const c of DOORS.cars){if(!world.cars.includes(c)){DOORS.cars.delete(c);continue;}doorStep(c,dt);}};}
// carentry's sequences: the car is cut when the walk to it starts (ceGeom) and the door spots come from the cut
// (with the driver's numbers of the cabin the car shows or will show: the download's once it is unpacked, unless dented)
{const f=ceGeom,num=(S,F,own)=>F.int&&!own?(S.cab.src||(S.cab.src=cabSrc(F.int,S,F.M))).userData.num:cabNums(S,F.M),
    fit=(g,B,hx,N)=>({...g,zB:Math.max(B.zB,B.zBt),zF:B.zF,hx,yb:B.yb,wt:B.wt,zT:B.zT,...N});
  ceGeom=function(c){const g=f(c),D=doorsFit(c);return D?fit(g,D.box,D.hx,num(D.S,D.F,D.cabin.userData.own)):g;};
  // the same numbers without cutting the car (the seated driver of a car he never walked into): the cut of its model version, cached
  DOORS.geom=c=>{const g=f(c),b=c.g.userData.body.children[0],F=c.g.userData.car2,D=b.userData.doors;if(D)return fit(g,D.box,D.hx,num(D.S,D.F,D.cabin.userData.own));
    if(!F||!F.cars4||!F.M.wheels||DOOR_TUNE[F.key]===0)return g;let raw=b.userData.base||b.geometry;if(F.hi&&raw===F.paint)raw=F.hi.paint;
    let S=DOORS.cache.get(raw);if(!S)DOORS.cache.set(raw,S=doorSplit(raw,F.M));return fit(g,S.box,S.hinge[1][0],num(S,F,false));};}
// an open door is a panel from its hinge: a body at (x,z) with radius r is pushed out of it (player, pedestrians), and traffic
// brakes for it
function doorOut(x,z,r){
  for(const c of DOORS.cars){if(Math.hypot(x-c.x,z-c.z)>4)continue;const D=c.g.userData.body.children[0].userData.doors;if(!D)continue;
    for(const s of[1,-1]){const o=D[s];if(o.a<.1)continue;const p=ceLoc(c,x,z),hx=s*D.hx,hz=D.box.zF,dx=s*D.L*Math.sin(o.a),dz=-D.L*Math.cos(o.a),
      u=clamp(((p[0]-hx)*dx+(p[1]-hz)*dz)/(dx*dx+dz*dz),0,1),qx=p[0]-hx-dx*u,qz=p[1]-hz-dz*u,d=Math.hypot(qx,qz);
      if(d<r&&d>1e-4){[x,z]=ceAt(c,p[0]+qx/d*(r-d),p[1]+qz/d*(r-d));}}}
  return[x,z];
}
{const w=walk0_;walk0_=function(dt){w(dt);if(player.mode!=='foot'||CE.ph==='in'||CE.ph==='out')return;
  const[x,z]=doorOut(player.x,player.z,.3);if(x!==player.x||z!==player.z){player.x=x;player.z=z;personMesh.position.x=x;personMesh.position.z=z;}};}
{const f=pedPush;pedPush=function(p){f(p);if(p.mode!=='down'&&p.mode!=='stop'&&p.mode!=='sit')[p.x,p.z]=doorOut(p.x,p.z,.4);};}
{const f=idmLead;idmLead=function(x,z,h,hl,self){
  const L=f(x,z,h,hl,self),fx=Math.sin(h),fz=Math.cos(h);
  for(const c of DOORS.cars){if(c===self)continue;const D=c.g.userData.body.children[0].userData.doors;if(!D)continue;
    for(const s of[1,-1]){const a=D[s].a;if(a<.1)continue;
      for(const u of[.5,1]){const[px,pz]=ceAt(c,s*(D.hx+D.L*u*Math.sin(a)),D.box.zF-D.L*u*Math.cos(a)),dx=px-x,dz=pz-z,al=dx*fx+dz*fz;
        if(al<.5||al-hl-.2>=L.gap||Math.abs(dx*fz-dz*fx)>1.6)continue;
        L.gap=al-hl-.2;L.v=0;L.who=c;}}}
  return L;};}
// bail-out: the door flies open; carsound's timed door-close would play while it swings, so its exit sounds are left out here
{const f=ceBail;ceBail=function(c){const ok=CS.ok;CS.ok=false;try{f(c);}finally{CS.ok=ok;}CE.dopen=false;CE.dh=null;if(CE.ph!=='bail'||CE.c!==c)return;
  if(CS.ok&&snd)csShot('door_open',snd.master,.45);
  const D=doorsFit(c);if(!D)return;const o=D[(player.x-c.x)*Math.cos(c.h)-(player.z-c.z)*Math.sin(c.h)>0?1:-1];
  Object.assign(o,{tw:null,sw:true,to:DOOR_OPEN,w:9,by:'bail'});D.sp=c.speed;D.acc=0;};}
// a driver pulled out of his car jumps out of the driver's door (driverRunsOff's side), and leaves it open for a moment
{const f=driverRunsOff;driverRunsOff=function(c){f(c);const D=doorsFit(c);if(!D)return;
  const rx=Math.cos(c.h),rz=-Math.sin(c.h);D.npc={s:world.inBuilding(c.x+rx*2,c.z+rz*2)?-1:1,t:1.2};};}
