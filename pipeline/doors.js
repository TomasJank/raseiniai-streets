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
  punto1:[.75,.12,-.56,-.55,.84,1.3],octavia2_pol:[.94,.46,-.08,-.12,.86,1.28]};
// interior palettes (display values): velour insert, bolster, plastic, carpet, headliner, door card
const CAB_PAL=[{ins:0x84868c,bol:0x56585e,pla:0x404246,car:0x333437,top:0xb8b5ad,card:0x87898e},
  {ins:0xb09c78,bol:0x8a785e,pla:0x655b4d,car:0x4e4437,top:0xc8bda5,card:0xad9c80},
  {ins:0x6c7586,bol:0x4b5261,pla:0x3a3e48,car:0x2d3038,top:0xadafb5,card:0x707989}];
// models whose paint mask also covers the windows (their glass is found by colour alone), and models where dark paint and glass
// cannot be told apart (no see-through glass)
const CAB_MASKGLASS={audi80:1},CAB_NOGLASS={e34:1};
const DOORS={cache:new WeakMap(),cars:new Set(),ms:{},
  cabin:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),none:new THREE.MeshBasicMaterial({visible:false})};
DOORS.cabin.userData.keep=DOORS.none.userData.keep=DOORS.none.userData.cab=true;
// the cabin is in the shell's shade: the sun counts .55, sky light in full but mostly grey (not the sky's blue); at night with the
// engine on, the dash glows (gauges, radio) and lights the front of the cabin faintly
{const U=DOORS.cu={uDash:{value:0},uZd:{value:0}};DOORS.cabin.customProgramCacheKey=()=>'cabin';
  DOORS.cabin.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float glow;varying float vGl;varying vec3 vCbP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGl=glow;vCbP=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uDash,uZd;varying float vGl;varying vec3 vCbP;')
      .replace('#include <lights_lambert_pars_fragment>',THREE.ShaderChunk.lights_lambert_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','vec3 irradiance = .55 * dotNL * directLight.color;'))
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uDash*(vGl*vec3(1.,.55,.2)+diffuseColor.rgb*.6*smoothstep(-1.6,0.,vCbP.z-uZd));')
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse=mix(vec3(dot(reflectedLight.indirectDiffuse,vec3(.3,.59,.11))),reflectedLight.indirectDiffuse,.35);\n#include <aomap_fragment>');};}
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
// the cut: each side's door region is a convex set of planes; a triangle that reaches into it and faces out to that side gives
// its inside part to the door and the rest to the body
function doorSplit(g,M){
  const ga=g.attributes,A={P:Array.from(ga.position.array),N:Array.from(ga.normal.array),U:Array.from(ga.uv.array),C:Array.from(ga.color.array)},
    P=A.P,src=g.index.array,[zf,zr]=M.axles,r=M.r,hw=M.dims[1]/2,H=M.dims[2],D=DOOR_DEF;
  let ys=1e9;for(let i=0;i<P.length;i+=3)if(Math.abs(P[i])>hw*.8&&P[i+2]<zf-r-.2&&P[i+2]>zr+r+.2&&P[i+1]>.05)ys=Math.min(ys,P[i+1]);
  const zd=zf-r-D.f,[zF,zT,zB,zBt,yb,y1,yo]=DOOR_TUNE[M.key]||[zd,zd-D.a*(H*(1-D.b)-D.t),zd-D.L,zd-D.L,H*D.b,H-D.t],y0=yo||(ys<1e9?ys:r*.7)+D.s;
  const a=(zF-zT)/(y1-yb),p=(zBt-zB)/(y1-y0);
  // the body's half width at the belt and under the gutter, behind the mirror (the mirror starts about 45 cm behind the front edge)
  const wAt=(lo,hi)=>{for(const e of[0,.3]){let w=0;for(let i=0;i<P.length;i+=3)if(P[i+1]>lo-e&&P[i+1]<hi&&P[i+2]>zB-.05&&P[i+2]<zF-.45)w=Math.max(w,Math.abs(P[i]));if(w)return w;}return hw;};
  const wb=wAt(yb-.3,yb+.05),wt=wAt(y1-.15,y1),n0=P.length/3;
  const PL={},body=[],door={1:[],'-1':[]},inner=[],zh=Math.max(zB,zBt)+.32,zq=Math.max(zr-.05,Math.min(zr+.3,zh-1.05)),ci=[wt-.12,yb-.03,y1-.04,zq-.2,zF-.1];
  // the slanted front edge sits 5 cm behind the A-pillar line: the pillar's skin stays on the body (an open door left a hole there)
  for(const s of[1,-1])PL[s]=[[0,-1,0,y0],[0,1,0,-y1],[0,0,1,-zF],[0,a,1,.05-zF-a*yb],[0,p,-1,zB-p*y0],[-s,0,0,.3]];
  for(let t=0;t<src.length;t+=3){const i=src[t],j=src[t+1],k=src[t+2];
    const ux=P[j*3]-P[i*3],uy=P[j*3+1]-P[i*3+1],uz=P[j*3+2]-P[i*3+2],vx=P[k*3]-P[i*3],vy=P[k*3+1]-P[i*3+1],vz=P[k*3+2]-P[i*3+2],
      nx=uy*vz-uz*vy,nl=Math.hypot(nx,uz*vx-ux*vz,ux*vy-uy*vx)||1;
    let done=false;
    // a mirror (outside the body's side above the belt, by the front edge) goes whole to the door, before the clipping can split it
    const cx=(P[i*3]+P[j*3]+P[k*3])/3,cy=(P[i*3+1]+P[j*3+1]+P[k*3+1])/3,cz=(P[i*3+2]+P[j*3+2]+P[k*3+2])/3;
    if(cy>yb-.02&&cy<y1+.1&&cz>zB&&cz<zF&&Math.min(P[i*3+2],P[j*3+2],P[k*3+2])>zB-.03)for(const s of[1,-1])if(cx*s>wb+(wt-wb)*(cy-yb)/(y1-yb)+.03){door[s].push(i,j,k);done=true;break;}
    // whatever lies wholly inside a door's region goes with it (handle recesses, sill tops, inner panes): it floated in the opening
    if(!done)for(const s of[1,-1])if(PL[s].every(q=>[i,j,k].every(v=>q[0]*P[v*3]+q[1]*P[v*3+1]+q[2]*P[v*3+2]+q[3]<=1e-4))){door[s].push(i,j,k);done=true;break;}
    if(!done)for(const s of[1,-1]){if(nx*s/nl<.25)continue;const[poly,rest]=doorClip(A,[i,j,k],PL[s]);if(poly.length<3)continue;
      doorFan(poly,door[s]);for(const q of rest)doorFan(q,body);done=true;break;}
    // shell bits lying wholly inside the cabin (a shelf, a pane) are left out: they showed through the glass and the open door
    if(!done&&[i,j,k].every(v=>Math.abs(P[v*3])<ci[0]&&P[v*3+1]>ci[1]&&P[v*3+1]<ci[2]&&P[v*3+2]>ci[3]&&P[v*3+2]<ci[4])){inner.push(i,j,k);done=true;}
    if(!done)body.push(i,j,k);}
  const field=cabField(P,src);field.z0=Math.max(zB,zBt);
  // the door's edge: its outline turned 7 cm into the car, in the body's material, so an open door shows its thickness
  // (outline edges found by position: the clip makes its own vertices on each side of a shared edge)
  const{N,U,C}=A,cp=(i,dx,o)=>{P.push(P[i*3]+dx,P[i*3+1],P[i*3+2]);N.push(...o);U.push(U[i*2],U[i*2+1]);C.push(C[i*3],C[i*3+1],C[i*3+2]);return P.length/3-1;};
  const edgeAt={};for(const s of[1,-1]){const L=door[s],E=new Map(),key=i=>Math.round(P[i*3]*1e3)+','+Math.round(P[i*3+1]*1e3)+','+Math.round(P[i*3+2]*1e3);
    edgeAt[s]=L.length;for(let t=0;t<L.length;t+=3)for(let e=0;e<3;e++){const i=L[t+e],j=L[t+(e+1)%3],ki=key(i),kj=key(j);if(ki===kj)continue;const k=ki<kj?ki+'|'+kj:kj+'|'+ki;E.set(k,E.has(k)?null:[i,j,t]);}
    for(const v of E.values()){if(!v)continue;const[i,j,t]=v;if(s*P[i*3]<.5||s*P[j*3]<.5)continue;
      const g=k=>[0,1,2].map(c=>P[L[t+k]*3+c]),[a,b,c]=[g(0),g(1),g(2)],n=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2])),
        o=new THREE.Vector3(P[j*3]-P[i*3],P[j*3+1]-P[i*3+1],P[j*3+2]-P[i*3+2]).cross(n).normalize().toArray(),i0=cp(i,0,o),j0=cp(j,0,o),i1=cp(i,-s*.07,o),j1=cp(j,-s*.07,o);
      L.push(i0,i1,j1,i0,j1,j0);}}
  const n=P.length/3,I=a=>n>65535?Uint32Array.from(a):Uint16Array.from(a);
  // the hinge: the door's outermost point near its front edge, below the belt
  const hinge={};for(const s of[1,-1]){let x=.5;for(const v of door[s])if(P[v*3+2]>zF-.15&&P[v*3+1]<yb)x=Math.max(x,s*P[v*3]);hinge[s]=[s*(x-.01),zF];}
  return{P:new Float32Array(P),N:new Float32Array(A.N),U:new Float32Array(A.U),C:new Float32Array(A.C),body:I(body),door:{1:I(door[1]),'-1':I(door[-1])},inner:I(inner),hinge,edgeAt,
    field,cab:{},box:{y0,y1,yb,zF,zT,zB,zBt,ys,wb,wt,added:n-n0}};
}
// the shell's inside, from points every 4.5 cm over its triangles, on 5 cm cells: half width by (z, y), front-most and rear-most
// z by (x, y), top y by (x, z). clamp(x,y,z,'xyz') moves a point 3 cm inside the shell along those axes (a cell without shell keeps its neighbours' bound);
// the windscreen counts only ahead of z0 (the B-pillar), the rear window only behind it
function cabField(P,I){const c=.05,K=(a,b)=>Math.round(a/c)*4096+Math.round(b/c),hx=new Map(),zf=new Map(),zr=new Map(),yt=new Map();
  const put=(m,k,v,mx)=>{const o=m.get(k);if(o===undefined||(mx?v>o:v<o))m.set(k,v);};
  const d=(a,b)=>Math.hypot(P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]);
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,e=I[t+2]*3,n=Math.max(1,Math.ceil(Math.max(d(a,b),d(b,e),d(a,e))/.045));
    for(let i=0;i<=n;i++)for(let j=0;i+j<=n;j++){const u=i/n,v=j/n,x=P[a]+(P[b]-P[a])*u+(P[e]-P[a])*v,y=P[a+1]+(P[b+1]-P[a+1])*u+(P[e+1]-P[a+1])*v,z=P[a+2]+(P[b+2]-P[a+2])*u+(P[e+2]-P[a+2])*v;
      put(hx,K(z,y),Math.abs(x),1);put(zf,K(x,y),z,1);put(zr,K(x,y),z,0);put(yt,K(x,z),y,1);}}
  // the cell and its ring; if both are empty, the nearest ring (up to 3 cells) that has shell
  const look=(m,a,b,mx)=>{const i=Math.round(a/c),j=Math.round(b/c);for(let r=1;r<4;r++){let v;
    for(let p=-r;p<=r;p++)for(let q=-r;q<=r;q++){if(r>1&&Math.max(Math.abs(p),Math.abs(q))<r)continue;const o=m.get((i+p)*4096+j+q);if(o!==undefined&&(v===undefined||(mx?o<v:o>v)))v=o;}
    if(v!==undefined)return v;}};
  const F={hx:(z,y)=>look(hx,z,y,1),zf:(x,y)=>look(zf,x,y,1),zr:(x,y)=>look(zr,x,y,0),yt:(x,z)=>look(yt,x,z,1)};
  F.clamp=(x,y,z,f,m=.03)=>{const X=()=>{const v=F.hx(z,y);if(v!==undefined&&Math.abs(x)>v-m)x=Math.sign(x)*Math.max(0,v-m);};if(f.includes('x'))X();
    if(f.includes('y')){const v=F.yt(x,z);if(v!==undefined&&y>v-m)y=v-m;X();}
    if(f.includes('z')){let v=F.zf(x,y)??F.zf(0,y);if(v>F.z0&&z>v-m)z=v-m;v=F.zr(x,y)??F.zr(0,y);if(v<F.z0&&z<v+m)z=v+m;X();}return[x,y,z];};
  return F;
}
// geometry with per-vertex colour and dash glow: parts are three geometries placed by a matrix; the linings' vertices (cl: the axes) are
// then moved inside the shell
function cabGeo(){const P=[],N=[],C=[],G=[],L=[],col=new THREE.Color(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  return{P,N,C,G,cl:'',
    add(geo,pos,rot,c,gl=0){geo=geo.index?geo.toNonIndexed():geo;m.compose(new THREE.Vector3(...pos),q.setFromEuler(e.set(...(rot||[0,0,0]))),new THREE.Vector3(1,1,1));geo.applyMatrix4(m);
      col.setHex(c);const a=geo.attributes.position.array,n=geo.attributes.normal.array;for(let i=0;i<a.length;i++){P.push(a[i]);N.push(n[i]);}for(let i=0;i<a.length/3;i++){C.push(col.r,col.g,col.b);G.push(gl);L.push(this.cl);}},
    box(x0,x1,y0,y1,z0,z1,c,seg=[1,1,1],gl=0,rot){this.add(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0,...seg),[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],rot,c,gl);},
    done(F){if(F)for(let i=0;i<P.length;i+=3)if(L[i/3]){const v=F.clamp(P[i],P[i+1],P[i+2],L[i/3]);P[i]=v[0];P[i+1]=v[1];P[i+2]=v[2];}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('glow',new THREE.Float32BufferAttribute(G,1));g.userData.keep=true;return g;}};
}
// a seat in its own frame (hip point at the origin, facing +z): cushion and backrest with raised bolsters, velour inserts, headrest on posts
function cabSeat(g,x,y,z,w,pal,head,floor,rec=.26){const{ins,bol}=pal,h=w/2,b=h-.08,T=(px,py,pz,a)=>[x+px,y+py*Math.cos(a)-pz*Math.sin(a),z+py*Math.sin(a)+pz*Math.cos(a)];
  const part=(x0,x1,y0,y1,z0,z1,c,a=0)=>g.add(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0,2,1,2),T((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,a),[a,0,0],c);
  part(-h,-b,-.13,.04,.02,.5,bol);part(b,h,-.13,.04,.02,.5,bol);part(-b,b,-.13,0,.03,.47,ins);part(-h,h,-.13,.01,.46,.52,bol);
  g.box(x-h+.05,x+h-.05,floor,y-.12,z+.04,z+.46,pal.pla);
  const r=-rec;part(-h,-b,0,.5,-.13,.02,bol,r);part(b,h,0,.5,-.13,.02,bol,r);part(-b,b,.02,.47,-.11,-.01,ins,r);part(-h+.01,h-.01,.47,.53,-.13,.01,bol,r);
  for(const hx of head){part(hx-.06,hx-.045,.53,.58,-.07,-.05,pal.pla,r);part(hx+.045,hx+.06,.53,.58,-.07,-.05,pal.pla,r);part(hx-.13,hx+.13,.58,.75,-.11,-.01,bol,r);}
}
// the interior built from the cut's numbers, kept inside the shell by the field; the driver sits on the +x side at carentry's seat
// (zB + .4); the door cards are in the car frame, placed on the doors' pivots
function cabBuild(S,M,pal){
  const{y0,y1,yb,zF}=S.box,zB=Math.max(S.box.zB,S.box.zBt),F=S.field,zr=M.axles[1],xs=clamp(.2*M.dims[1],.36,.5),fl=y0-.02,yc=Math.min(fl+.26,yb-.33),zh=zB+.32;
  const g=cabGeo(),yR=F.yt(0,zB)||y1+.05,{wb,wt}=S.box;
  // floor and footwells (carpet), kick panels and rear side trim below the belt (not in the front doors' openings)
  g.cl='xz';g.box(-wb,wb,fl-.02,fl,zr-.2,zF+.5,pal.car,[10,1,14]);g.box(-wb,wb,fl,yb-.2,zF+.42,zF+.46,pal.car,[10,2,1]);
  for(const s of[1,-1]){g.box(s*(wb-.02),s*wb,fl,yb+.02,zr-.6,zB-.03,pal.card,[1,4,10]);g.box(s*(wb-.02),s*wb,fl,yb-.12,zF-.08,zF+.4,pal.card,[1,3,3]);}
  // headliner: from over the rear seat to the windscreen's top (behind the A-pillar), following the roof
  const zq=Math.max(zr-.05,Math.min(zr+.3,zh-1.05));g.cl='xy';g.box(-wt,wt,yR-.02,yR,zq-.15,S.box.zT-.03,pal.top,[12,1,10]);
  // dash: top at the belt from the knees to the windscreen, binnacle over two gauges, centre stack with a radio, glovebox
  const zd=zF-.12,yd=yb+.03;g.cl='xz';g.box(-wb,wb,yb-.2,yd,zd,zF+.7,pal.pla,[12,2,4]);g.box(-wb,wb,yd,yd+.012,zd+.12,zF+.7,0x26272a,[12,1,3]);g.cl='';
  g.box(-.12,.12,fl,fl+.17,zr+.4,zF+.3,pal.car,[1,1,6]);
  g.box(xs-.19,xs+.19,yd,yd+.07,zd-.02,zd+.22,0x252629,[2,1,2]);g.box(xs-.17,xs+.17,yb-.1,yd,zd-.005,zd+.01,0x1c1d20);
  for(const dx of[-.085,.085])g.add(new THREE.CylinderGeometry(.052,.052,.006,16),[xs+dx,yb-.035,zd-.008],[Math.PI/2,0,0],0x101113,.9);
  g.box(-.15,.15,fl+.15,yb-.03,zd+.02,zd+.25,pal.pla,[1,2,1]);g.box(-.09,.09,yb-.12,yb-.08,zd+.012,zd+.02,0x121314,[1,1,1],.6);
  g.box(-.09,.09,yb-.2,yb-.16,zd+.012,zd+.02,0x6f7378);g.box(-xs-.16,-xs+.16,yb-.17,yb-.05,zd-.012,zd,pal.card);
  // steering wheel: rim, hub, three spokes, column into the dash; 26 degrees off upright, the top toward the windscreen
  const W=new THREE.Matrix4().compose(new THREE.Vector3(xs,yb-.04,zh+.5),new THREE.Quaternion().setFromEuler(new THREE.Euler(.45,0,0)),new THREE.Vector3(1,1,1)),
    at=(geo,x,y,z,rx,rz,c)=>g.add(geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,0,rz)).setPosition(x,y,z)).applyMatrix4(W),[0,0,0],null,c);
  at(new THREE.TorusGeometry(.19,.017,6,24),0,0,0,0,0,0x1b1c1e);at(new THREE.CylinderGeometry(.06,.065,.05,12),0,0,-.02,Math.PI/2,0,0x232427);
  for(const a of[0,Math.PI,-Math.PI/2])at(new THREE.BoxGeometry(.15,.032,.016),Math.cos(a)*.11,Math.sin(a)*.11,-.01,0,a,0x1b1c1e);
  at(new THREE.CylinderGeometry(.03,.035,.3,8),0,0,.16,Math.PI/2,0,0x1b1c1e);
  // gear lever and handbrake on the tunnel
  const zg=zh+.62;g.add(new THREE.CylinderGeometry(.011,.013,.2,6),[0,fl+.27,zg],[-.15,0,0],0x1b1c1e);g.add(new THREE.SphereGeometry(.03,8,6),[0,fl+.37,zg-.015],null,0x232427);
  g.box(-.06,.06,fl+.17,fl+.2,zg-.07,zg+.07,0x1b1c1e);g.box(-.025,.025,fl+.17,fl+.22,zh-.05,zh+.2,0x2a2b2e,[1,1,1],0,[.12,0,0]);
  // seats: two fronts, a rear bench (over the rear axle at the latest), headrests; a parcel shelf behind it
  for(const x of[xs,-xs])cabSeat(g,x,yc,zh,.5,pal,[0],fl);
  const wq=Math.min(1.4,2*((F.hx(zq+.2,yc)||.8)-.1));
  cabSeat(g,0,yc-.02,zq,wq,pal,[-wq/2+.27,wq/2-.27],fl,.3);
  g.cl='xz';g.box(-wb,wb,yb+.01,yb+.03,zq-.6,zq-.28,pal.pla,[10,1,4]);
  return{cabin:g.done(F),zd,zq};
}
// door cards: the door's skin below the belt, 1.5 cm in, reversed; armrest, pull handle, map pocket, handle, belt strip
function cabCards(S,pal){const{yb,zF,y0}=S.box,zB=Math.max(S.box.zB,S.box.zBt),F=S.field,fl=y0-.02;
  const cards={};for(const s of[1,-1]){const c=cabGeo(),D=S.door[s],e=S.edgeAt[s],P=S.P,col=new THREE.Color(pal.card);
    for(let t=0;t<e;t+=3){const A={P:[],N:[],U:null,C:[]};for(const k of[0,2,1]){const v=D[t+k];A.P.push(P[v*3]-s*.015,P[v*3+1],P[v*3+2]);A.N.push(-S.N[v*3],-S.N[v*3+1],-S.N[v*3+2]);A.C.push(col.r,col.g,col.b);}
      const[poly]=doorClip(A,[0,1,2],[[0,1,0,-yb],[-s,0,0,.3]]);for(let k=1;k+1<poly.length;k++)for(const q of[poly[0],poly[k],poly[k+1]]){c.P.push(A.P[q*3],A.P[q*3+1],A.P[q*3+2]);c.N.push(A.N[q*3],A.N[q*3+1],A.N[q*3+2]);c.C.push(A.C[q*3],A.C[q*3+1],A.C[q*3+2]);c.G.push(0);}}
    const zm=(zF+zB)/2,xi=z=>s*((F.hx(z,yb-.2)||S.box.wb)-.03);
    c.box(xi(zm)-s*.07,xi(zm),yb-.24,yb-.18,zm-.28,zm+.12,pal.bol,[1,1,2]);c.box(xi(zF-.22)-s*.05,xi(zF-.22),yb-.12,yb-.06,zF-.3,zF-.18,0x9a9ea3);
    c.box(xi(zm)-s*.045,xi(zm),fl+.12,fl+.24,zm-.3,zm+.25,pal.pla,[1,1,2]);c.box(xi(zm)-s*.015,xi(zm)+s*.005,yb-.03,yb+.005,zB+.05,zF-.05,0x1b1c1e,[1,1,4]);
    cards[s]=c.done(null);}
  return cards;
}
// a download's interior (cars4 F.int, unpacked bytes): u32 vertex count, u32 index count, i16 xyz mm, i8 normal, u8 rgb, u16 index;
// what lies in a front door's opening goes (the door cards are built, in its colour), the rest is the cabin
function cabSrc(u,S){const dv=new DataView(u.buffer,u.byteOffset,u.byteLength),n=dv.getUint32(0,true),m=dv.getUint32(4,true),B=S.box,zB=Math.min(B.zB,B.zBt);let o=8;
  const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);for(let i=0;i<n*3;i++,o+=2)P[i]=dv.getInt16(o,true)/1000;for(let i=0;i<n*3;i++,o++)N[i]=dv.getInt8(o,true)/127;
  for(let i=0;i<n*3;i++,o++)C[i]=dv.getUint8(o)/255*.85;const I=[],mc=[0,0,0,0];
  for(let t=0;t<m;t+=3,o+=6){const a=dv.getUint16(o,true),b=dv.getUint16(o+2,true),c=dv.getUint16(o+4,true),x=Math.abs(P[a*3]+P[b*3]+P[c*3])/3,y=(P[a*3+1]+P[b*3+1]+P[c*3+1])/3,z=(P[a*3+2]+P[b*3+2]+P[c*3+2])/3;
    if(x>Math.abs(S.hinge[1][0])-.22&&z>zB-.03&&z<B.zF+.08&&y>B.y0-.1&&y<B.y1){if(y<B.yb){for(let k=0;k<3;k++)mc[k]+=C[a*3+k];mc[3]++;}continue;}I.push(a,b,c);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
  g.setAttribute('glow',new THREE.BufferAttribute(new Float32Array(n),1));g.setIndex(I);g.userData.keep=true;
  // the door cards take the colour of the download's own door panels
  if(mc[3]>10)g.userData.card=new THREE.Color(mc[0]/mc[3],mc[1]/mc[3],mc[2]/mc[3]).getHex();return g;
}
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
  const D={c,S,F,sp:c.speed,acc:0,box:S.box,near:false,on:false,src:false,z0:K.zq-.5,z1:S.box.zF+.6,cabin:new THREE.Mesh(K.cabin,DOORS.cabin)};D.cabin.visible=false;b.add(D.cabin);
  D.cabin.onBeforeRender=()=>{const u=DOORS.cu;u.uDash.value=player.mode==='car'&&player.car===c?clamp(ENV.night.value*1.4-.2,0,1):0;u.uZd.value=K.zd;DOORS.cabin.uniformsNeedUpdate=true;};
  // near the camera the body and doors move to a layer nothing renders and two passes over the same geometry draw them: the glass-less
  // variant (A, also in shadows and grassMap) and the glass (B); body.material stays the shared one for everything else. A material
  // set from outside (grassMap's swap) holds until one of ours is put back: putting back what the getter gave earlier (none, before
  // the glass came on) stuck the passes invisible
  D.glass=!CAB_NOGLASS[F.key];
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
  D.hx=S.hinge[1][0];D.L=S.box.zF-Math.min(S.box.zB,S.box.zBt);DOORS.cars.add(c);return b.userData.doors=D;
}
// see-through glass: variant A of a body material draws without the glass and, above the belt round the cabin, the paint's inner side
// too (pillars, frames and roof seen through the glass), variant B only the glass's outer side (some downloads carry an inward twin), transparent, over the cabin. Glass is a dark texel above the belt, not facing up
// or down, and not paint (on models whose mask leaves the windows out). Same programs for every car of a key.
const CAB_V=new WeakMap();
function cabGlass(m,F,yb,z0,z1){if(!m||!m.userData.cp||!m.map||CAB_NOGLASS[F.key])return null;let v=CAB_V.get(m);if(v)return v;
  const U={uCbY:{value:yb},uCbK:{value:CAB_MASKGLASS[F.key]?0:1},uCbZ:{value:new THREE.Vector2(z0,z1)}};
  const mk=b=>{const q=new THREE.MeshLambertMaterial();q.copy(m);q.userData=Object.assign({},m.userData,{cab:true});q.side=b?THREE.FrontSide:THREE.DoubleSide;if(b){q.transparent=true;q.depthWrite=false;}
    q.customProgramCacheKey=()=>m.customProgramCacheKey()+(b?'|cbB':'|cbA');
    q.onBeforeCompile=function(sh){m.onBeforeCompile.call(this,sh);Object.assign(sh.uniforms,U);const k=sh.fragmentShader.includes('uniform sampler2D uMask');
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCbN;').replace('vCpP=position;','vCpP=position;vCbN=normal;');
      let f=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uCbY,uCbK;uniform vec2 uCbZ;varying vec3 vCbN;').replace('#include <map_fragment>',`#include <map_fragment>
{float cbG=0.;if(vMapUv.x<1.5)cbG=(1.-smoothstep(.16,.28,dot(sampledDiffuseColor.rgb,vec3(.3,.59,.11))))*step(uCbY,vCpP.y)*step(abs(normalize(vCbN).y),.94)${k?'*(1.-uCbK*step(.5,texture2D(uMask,vMapUv).r))':''};
if(cbG${b?'<':'>'}.5)discard;${b?'if(dot(vCbN,vec3(vCpP.x,vCpP.y-uCbY,.3*vCpP.z))<0.)discard;':''}${b?'':'if(!gl_FrontFacing&&(vCpP.y<uCbY||vCpP.z<uCbZ.x||vCpP.z>uCbZ.y'+(k?'||texture2D(uMask,vMapUv).r<.5':'')+'))discard;'}}`);
      if(b)f=f.replace('#include <opaque_fragment>','diffuseColor.a=.3+.5*pow(1.-saturate(dot(normal,geometryViewDir)),3.);\n#include <opaque_fragment>');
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
  for(const m of[D.cabin,D[1].card,D[-1].card]){if(!m.userData.own){m.userData.orig=m.geometry.attributes.position.array;m.geometry=m.geometry.clone();m.userData.own=true;}const a=m.geometry.attributes.position;
    for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),d=Math.hypot(x-px,(y-.6)*.8,z-pz);if(d>.7)continue;const k=depth*(1-d/.7)**2;a.setXYZ(i,x-ux*k,y-k*.25,z-uz*k);}
    a.needsUpdate=true;dentCap(a,m.userData.orig);}};}
// a repair puts the shared body back: cut it again
{const f=fixCar;fixCar=function(c){const b=c.g.userData.body.children[0],D=b.userData.doors;f(c);if(!D)return;
  for(const m of[D.cabin,D[1].card,D[-1].card])if(m.userData.own)m.geometry.dispose();
  for(const o of b.children.slice())b.remove(o);b.userData.doors=null;b.userData.doorsCut=false;DOORS.cars.delete(c);const E=doorsFit(c);
  if(E)for(const s of[1,-1])Object.assign(E[s],{a:D[s].a,to:D[s].to,sw:D[s].sw,w:D[s].w,by:D[s].by});};}
function doorTo(c,o,open,by){
  const to=open?DOOR_OPEN:0;if(open)o.by=by;if(o.to===to&&(o.tw||!o.sw))return;o.sw=false;o.to=to;
  if(open&&o.a<.05&&CS.ok&&snd)csShot('door_open',soundAt(c.x,c.z,60,1),.45);
  o.tw={a0:o.a,t:0,dur:Math.max(.05,(open?DOOR_IN:DOOR_SHUT)*Math.abs(to-o.a)/DOOR_OPEN),open};
}
function doorShutSound(c){if(CS.ok&&snd)csShot('door_close',soundAt(c.x,c.z,60,1),.5);}
// the player in the door's swing on that side (local to the car)
function doorInArc(c,D,s){const[a,b]=ceLoc(c,player.x,player.z);return a*s>D.hx-.2&&Math.hypot(a-s*D.hx,b-D.box.zF)<D.L+.45;}
// what holds a door open: carentry's sequences (CE.dopen), the player still standing in the way after getting out (CE.dhold),
// a driver who just jumped out of it (and while the player walks up to that door)
function doorWant(c,D,s){
  if(CE.dc===c&&CE.ds===s){if(CE.dopen)return'ce';
    if(CE.dhold){if(player.mode==='foot'&&!CE.ph&&doorInArc(c,D,s))return'ce';CE.dhold=false;}}
  // walking back to a door that is still open keeps it open
  if(CE.ph==='walk'&&CE.c===c&&CE.side===s&&D[s].a>.05)return D[s].by||'ce';
  const q=D.npc;if(q&&q.s===s&&q.t>0)return'npc';
  return null;
}
function doorStep(c,dt){
  const D=c.g.userData.body.children[0].userData.doors;if(!D)return;
  const A=(c.speed-D.sp)/dt;D.sp=c.speed;D.acc+=(A-D.acc)*Math.min(1,dt*12);if(D.npc)D.npc.t-=dt;
  // standing in the swing after getting out holds the door open for 2 s at most
  if(CE.dhold&&CE.dc===c){D.ht=(D.ht||0)+dt;if(D.ht>2)CE.dhold=false;}else D.ht=0;
  const cp=camera.position,b=c.g.userData.body.children[0];D.near=D.glass&&!PHONE&&Math.hypot(c.x-cp.x,c.z-cp.z)<(D.near?34:30);
  D.on=D.near&&!!cabGlass(b.material,D.F,D.box.yb,D.z0,D.z1);const L=D.on?31:0;b.layers.set(L);D[1].d.layers.set(L);D[-1].d.layers.set(L);
  if(!D.src&&D.F.int&&!D.cabin.userData.own){D.src=true;const S=D.S,g=S.cab.src||(S.cab.src=cabSrc(D.F.int,S));D.cabin.geometry=g;
    if(g.userData.card!=null){const k=S.cab.srcCards||(S.cab.srcCards=cabCards(S,{...CAB_PAL[0],card:g.userData.card,bol:g.userData.card,pla:g.userData.card}));D[1].card.geometry=k[1];D[-1].card.geometry=k[-1];}}
  let open=false;
  for(const s of[1,-1]){const o=D[s],want=doorWant(c,D,s);
    if(want)doorTo(c,o,true,want);else if(!o.sw&&o.to)doorTo(c,o,false);
    if(o.tw){const w=o.tw;w.t+=dt;const u=Math.min(1,w.t/w.dur),e=w.open?1-(1-u)**3:u*u;o.a=w.a0+(o.to-w.a0)*e;
      if(u>=1){o.tw=null;if(!w.open&&!(player.mode==='car'&&player.car===c))doorShutSound(c);if(!w.open)o.by=null;}}
    else if(o.sw){
      // bail-out: the hinge as a damped spring, pushed open as the car slows and shut by the air while it is fast
      const v=c.speed,sa=Math.sin(o.a);o.w+=(-1.5*D.acc*sa-.012*v*v*sa-1.5*o.a-1.2*o.w)*dt;o.a+=o.w*dt;
      if(o.a>DOOR_OPEN){o.a=DOOR_OPEN;o.w*=-.3;}
      if(o.a<0){if(Math.abs(v)<.5){o.a=o.w=0;o.sw=false;o.to=0;o.by=null;doorShutSound(c);}else{o.a=0;o.w*=-.25;}}}
    o.p.rotation.y=-s*o.a;open=open||o.a>.002;}
  D.cabin.visible=D[1].card.visible=D[-1].card.visible=open||D.near;
}
{const ut=updateTraffic;updateTraffic=function(dt){ut(dt);if(!(dt>0))return;for(const c of DOORS.cars){if(!world.cars.includes(c)){DOORS.cars.delete(c);continue;}doorStep(c,dt);}};}
// carentry's sequences: the car is cut when the walk to it starts (ceGeom) and the door spots come from the cut
{const f=ceGeom,fit=(g,B,hx)=>({...g,zB:Math.max(B.zB,B.zBt),zF:B.zF,hx,yb:B.yb,wt:B.wt,zT:B.zT});
  ceGeom=function(c){const g=f(c),D=doorsFit(c);return D?fit(g,D.box,D.hx):g;};
  // the same numbers without cutting the car (the seated driver of a car he never walked into): the cut of its model version, cached
  DOORS.geom=c=>{const g=f(c),b=c.g.userData.body.children[0],F=c.g.userData.car2,D=b.userData.doors;if(D)return fit(g,D.box,D.hx);
    if(!F||!F.cars4||!F.M.wheels||DOOR_TUNE[F.key]===0)return g;let raw=b.userData.base||b.geometry;if(F.hi&&raw===F.paint)raw=F.hi.paint;
    let S=DOORS.cache.get(raw);if(!S)DOORS.cache.set(raw,S=doorSplit(raw,F.M));return fit(g,S.box,S.hinge[1][0]);};}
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
{const f=ceBail;ceBail=function(c){const ok=CS.ok;CS.ok=false;try{f(c);}finally{CS.ok=ok;}CE.dopen=CE.dhold=false;if(CE.ph!=='bail'||CE.c!==c)return;
  if(CS.ok&&snd)csShot('door_open',snd.master,.45);
  const D=doorsFit(c);if(!D)return;const o=D[(player.x-c.x)*Math.cos(c.h)-(player.z-c.z)*Math.sin(c.h)>0?1:-1];
  Object.assign(o,{tw:null,sw:true,to:DOOR_OPEN,w:9,by:'bail'});D.sp=c.speed;D.acc=0;};}
// a driver pulled out of his car jumps out of the driver's door (driverRunsOff's side), and leaves it open for a moment
{const f=driverRunsOff;driverRunsOff=function(c){f(c);const D=doorsFit(c);if(!D)return;
  const rx=Math.cos(c.h),rz=-Math.sin(c.h);D.npc={s:world.inBuilding(c.x+rx*2,c.z+rz*2)?-1:1,t:1.2};};}
