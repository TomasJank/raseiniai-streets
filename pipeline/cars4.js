// ---------- cars4: textured Sketchfab cars behind the cars2/cars3 seam ----------
// Each model is a .bin (body, one wheel) and a texture atlas made offline by research/assets/vehicles/cars4/convert.mjs.
// Paint is recoloured per car through a paint mask made offline (models without a mask keep their texture); the wheels (cut out of the body offline where the model had them fused)
// spin and steer through cars2's wheel instancing. Lamps are glow quads that only add light at night (and the tail when braking).
// Paint: the texel's lightness against the model's own paint colour (uBase), carried onto the target colour, where the
// mask says paint; bright reflections fade to their own grey, so no trace of the old hue is left. White (1,1,1) as the target means the texture's own colour.
// The target comes from a uniform (moving cars) or the per-instance colour (parked cars).
// A model whose paint is one flat material is stored with that paint grey (M.own is its real colour), so on it every colour is exact.
// Detailed models carry two versions: the .bin is the distant one, a deflated close-up one is unpacked after the world shows and drawn within 40 m.
// underside colours (cars4Under): floor, exhaust, engine, arch liner (mud), tank, axle; a vertex with u >= 2 takes colour u-2
const CARS4_UNDER=[0x2a2b2d,0x58534c,0x161718,0x4a3b2b,0x3c3d40,0x36373a];
const cars4UnderFrag=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <alphamap_fragment>','#include <alphamap_fragment>\nif(vMapUv.x>1.5){vec3 C['+CARS4_UNDER.length+']=vec3[]('+
  CARS4_UNDER.map(h=>{const c=new THREE.Color(h);return'vec3('+[c.r,c.g,c.b].map(v=>v.toFixed(4)).join()+')';}).join()+');diffuseColor.rgb=C[int(vMapUv.x)-2];}');};
function cars4Paint(tex,mask,base,inst,col=0xffffff){
  const m=new THREE.MeshLambertMaterial({map:tex,vertexColors:inst});
  if(!mask){m.customProgramCacheKey=()=>'cars4under'+(inst?'i':'');m.onBeforeCompile=cars4UnderFrag;return m;}
  const u={uMask:{value:mask},uBase:{value:new THREE.Color(...base)},uPaint:{value:new THREE.Color(col)}};m.userData.paint=u.uPaint.value;
  m.customProgramCacheKey=()=>'cars4paint'+(inst?'i':'');
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);cars4UnderFrag(sh);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uMask;uniform vec3 uBase,uPaint;')
      .replace('#include <color_fragment>',`{vec3 T=${inst?'vColor.rgb':'uPaint'};if(T.r+T.g+T.b<2.99){float k=texture2D(uMask,vMapUv).r,L=dot(diffuseColor.rgb,vec3(.3,.59,.11))/max(dot(uBase,vec3(.3,.59,.11)),.03);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(T*min(L,1.6),vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),smoothstep(1.4,2.6,L)),k);}}`);};
  return m;
}
// a Lithuanian car park around 2005-2015: silver, greys, black and dark blue first; 0xffffff keeps the model's own colour
// [colour, weight]: silver, greys and black lead as on a real street, then the 1990s-2000s metallics (teal, emerald, plum, deep blue,
// copper, olive) and the odd bright one; 0xffffff keeps the model's own photo paint
const CARS4_PALETTE=[[0xb7bbbf,5],[0x8d9196,3],[0x5e6268,3],[0x17181a,4],[0x1e2d4f,3],[0xe6e6e1,3],[0x2b3b31,2],[0x5a181c,2],[0xa6976f,1],[0x9b2420,2],[0x2c6fb4,1],[0xffffff,3],
  [0x1f4a4f,2],[0x1d5a3a,1],[0x4a1c33,1],[0x2a4b8d,1],[0x7f97ad,1],[0x8a4a26,1],[0x5d5a3a,1],[0x3b2a4a,1],[0xc9a227,.5]];
const cars4Colour=h=>{let t=CARS4_PALETTE.reduce((a,c)=>a+c[1],0)*h;for(const[c,w]of CARS4_PALETTE)if((t-=w)<0)return c;return 0xffffff;};
// a model whose photo paint only takes dark (or light) colours cleanly shows its own colour instead of the others
const cars4Tone=(F,c)=>{const t=F.M&&F.M.tone,l=((c>>16&255)*.3+(c>>8&255)*.59+(c&255)*.11)/255;return t==='dark'&&l>.45||t==='light'&&l<.3?0xffffff:c;};
const cars4Bytes=id=>{const s=atob(document.getElementById(id).textContent.trim()),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b;};
// Underside: the converted shells are open below (made to be seen from above), so a flipped car showed its cabin and its
// wheels hanging on nothing. Added to the body part of both versions at load: a floor pan at sill height inset from the
// body's sides, notched at the wheels, mud wheel-arch liners and inner walls, an axle beam per axle, an engine block,
// a fuel tank ahead of the rear axle, an exhaust with a muffler on the left. Every face points down or outward and is
// single sided, so from above (and through the windows) nothing changes. Vehicles with wheels fused in (fixed) get none.
function cars4Under(q,M){
  if(!M.wheels)return q;
  const S=q.P,[zf,zr]=M.axles,t=M.track,r=M.r,hw=M.dims[1]/2,P=[],N=[],U=[],I=[],n0=S.length/3;
  // sill bottom: the lowest body point out at the sides between the arches
  let ys=1e9;for(let i=0;i<S.length;i+=3)if(Math.abs(S[i])>hw*.8&&S[i+2]<zf-r-.2&&S[i+2]>zr+r+.2)ys=Math.min(ys,S[i+1]);
  const yF=Math.min(Math.max(ys<1e9?ys+.04:r*.7,.12),r-.04),dd=Math.min(.12,yF-.08);
  // the body's half width low down (wb) and at floor height (wf), per 10 cm along the car, sampled along the triangle edges:
  // a low-poly sill is one long edge with no vertex in most bins
  const z0=-M.dims[0]/2-.1,nb=Math.ceil((M.dims[0]+.2)/.1),wb=new Float32Array(nb),wf=new Float32Array(nb),I0=q.I;
  const put0=(x,y,z)=>{if(y>=yF+.3)return;const k=Math.floor((z-z0)/.1);if(k<0||k>=nb)return;x=Math.abs(x);wb[k]=Math.max(wb[k],x);if(y<yF+.12)wf[k]=Math.max(wf[k],x);};
  for(let t=0;t<I0.length;t+=3)for(let e=0;e<3;e++){const a=I0[t+e]*3,b=I0[t+(e+1)%3]*3;if(S[a+1]>=yF+.3&&S[b+1]>=yF+.3)continue;
    const n=Math.ceil(Math.hypot(S[b]-S[a],S[b+1]-S[a+1],S[b+2]-S[a+2])/.05);for(let j=0;j<=n;j++){const u=j/n;put0(S[a]+(S[b]-S[a])*u,S[a+1]+(S[b+1]-S[a+1])*u,S[a+2]+(S[b+2]-S[a+2])*u);}}
  const wMin=(A,z)=>{const k=Math.floor((z-z0)/.1);let w=1e9;for(let j=k-1;j<=k+1;j++)w=Math.min(w,j>=0&&j<nb?A[j]:0);return w;},wAt=z=>wMin(wb,z);
  // nothing underneath reaches wider than the body's own vertices within 15 cm along the car (where a sparse side has none, the
  // narrower neighbour)
  const hv=new Map();for(let i=0;i<S.length;i+=3){const k=Math.round(S[i+2]/.05);hv.set(k,Math.max(hv.get(k)||0,Math.abs(S[i])));}
  const hk=[...hv.keys()].sort((a,b)=>a-b),cap=z=>{const k0=Math.round(z/.05);let w=0;for(let k=k0-3;k<=k0+3;k++)w=Math.max(w,hv.get(k)||0);if(w)return w;
    const lo=hk.filter(k=>k<k0).pop(),hi=hk.find(k=>k>k0);return lo==null||hi==null?0:Math.min(hv.get(lo),hv.get(hi));};
  // arch liner radius: just inside the fender lip (the nearest body point above the hub, out at the wheel)
  const xi=t-.2,arch=M.axles.map(a=>{let d=1e9;for(let i=0;i<S.length;i+=3){const x=Math.abs(S[i]),y=S[i+1],e=Math.hypot(y-r,S[i+2]-a);if(x>t-.15&&y>r&&e>r+.02)d=Math.min(d,e);}
    const R=Math.min(Math.max(d-.01,r+.03),r+.14),a0=Math.asin(Math.max(-.9,(yF-r)/R));const h=R*Math.cos(a0);let c=9;for(let z=a-h;z<=a+h;z+=.05)c=Math.min(c,cap(z));return{a,R,a0,h,xo:Math.min(Math.max(t+.05,wAt(a)-.02),c-.005)};});
  const put=(v,n,c)=>{P.push(...v);N.push(...n);U.push(2.5+c,.5);};
  // a polygon (fan) whose face points along `out`
  const poly=(V,out,c)=>{const n=new THREE.Vector3().subVectors(new THREE.Vector3(...V[1]),new THREE.Vector3(...V[0])).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...V[2]),new THREE.Vector3(...V[0])));
    if(n.dot(new THREE.Vector3(...out))<0)V=V.slice().reverse();const nn=new THREE.Vector3(...out).normalize().toArray(),b=n0+P.length/3;
    for(const v of V)put(v,nn,c);for(let k=1;k<V.length-1;k++)I.push(b,b+k,b+k+1);};
  // a box without its top (hidden under the floor)
  const box=(x0,x1,y0,y1,za,zb,c)=>{const v=(x,y,z)=>[x,y,z];poly([v(x0,y0,za),v(x1,y0,za),v(x1,y0,zb),v(x0,y0,zb)],[0,-1,0],c);
    poly([v(x0,y0,za),v(x0,y1,za),v(x0,y1,zb),v(x0,y0,zb)],[-1,0,0],c);poly([v(x1,y0,za),v(x1,y1,za),v(x1,y1,zb),v(x1,y0,zb)],[1,0,0],c);
    poly([v(x0,y0,za),v(x1,y0,za),v(x1,y1,za),v(x0,y1,za)],[0,0,za<zb?-1:1],c);poly([v(x0,y0,zb),v(x1,y0,zb),v(x1,y1,zb),v(x0,y1,zb)],[0,0,za<zb?1:-1],c);};
  // floor: stations every 10 cm and at the arch edges, between the ends of the body's low part
  let zA=1e9,zB=-1e9;for(let k=0;k<nb;k++)if(wb[k]>.3){zA=Math.min(zA,z0+k*.1);zB=Math.max(zB,z0+k*.1+.1);}zA+=.12;zB-=.12;
  const st=[];for(let z=zA;z<zB;z+=.1)st.push(z);st.push(zB);for(const A of arch)st.push(A.a-A.h-.001,A.a-A.h+.001,A.a+A.h-.001,A.a+A.h+.001);
  // the floor reaches the skin at floor height or 5 cm inside the low body, whichever is wider, within 20 cm along the car (no slot
  // to see into the shell through where a sill rises)
  // a 10 cm station with no body vertex within 15 cm (a low-poly sill) is skipped: the floor spans it from its neighbours
  const near=z=>{const k0=Math.round(z/.05);for(let k=k0-3;k<=k0+3;k++)if(hv.has(k))return true;return false;},keep=new Set([zA,zB,...arch.flatMap(A=>[A.a-A.h-.001,A.a-A.h+.001,A.a+A.h-.001,A.a+A.h+.001])]);
  const zs=st.filter(z=>z>=zA&&z<=zB&&(keep.has(z)||near(z))).sort((a,b)=>a-b),k1=z=>clamp(Math.floor((z-z0)/.1),0,nb-1),fw=z=>{let w=0;for(let j=-2;j<=2;j++){const k=clamp(k1(z)+j,0,nb-1);w=Math.max(w,wf[k]-.01,wb[k]-.05);}w=Math.min(w,cap(z)-.005);for(const A of arch)if(Math.abs(z-A.a)<A.h)w=Math.min(xi,cap(z)-.005);return w;};
  // a station narrower than both neighbours by 1.5 cm (an inner vertex by a door gap) is skipped too: it notched the floor
  for(let k=zs.length-2;k>0;k--)if(!keep.has(zs[k])&&fw(zs[k])<Math.min(fw(zs[k-1]),fw(zs[k+1]))-.015)zs.splice(k,1);
  // and one in line with its neighbours (within 1 cm) adds nothing but triangles
  for(let k=zs.length-2;k>0;k--){const a=zs[k-1],m=zs[k],c=zs[k+1];if(!keep.has(m)&&Math.abs(fw(m)-fw(a)-(fw(c)-fw(a))*(m-a)/(c-a))<.01)zs.splice(k,1);}
  for(let k=0;k+1<zs.length;k++){const a=zs[k],b=zs[k+1],wa=fw(a),wc=fw(b);if(wa<.2||wc<.2||b-a<1e-4)continue;poly([[-wa,yF,a],[wa,yF,a],[wc,yF,b],[-wc,yF,b]],[0,-1,0],0);}
  // wheel arches: a liner over each wheel and an inner wall facing it
  for(const A of arch)for(const sx of[-1,1]){const n=8,arc=[];for(let k=0;k<=n;k++){const g=A.a0+(Math.PI-2*A.a0)*k/n;arc.push([r+A.R*Math.sin(g),A.a+A.R*Math.cos(g)]);}
    for(let k=0;k<n;k++){const[y1,z1]=arc[k],[y2,z2]=arc[k+1];poly([[sx*xi,y1,z1],[sx*A.xo,y1,z1],[sx*A.xo,y2,z2],[sx*xi,y2,z2]],[0,r-(y1+y2)/2,A.a-(z1+z2)/2],3);}
    poly([[sx*xi,yF,A.a],...arc.map(([y,z])=>[sx*xi,y,z])],[sx,0,0],3);}
  for(const a of M.axles)box(-(t-.1),t-.1,r-.035,r+.035,a-.04,a+.04,5);
  box(-.32,.32,yF-dd,yF+.2,zf-.3,Math.min(zf+.42,zB),2);
  const tz=zr+arch[1].h+.05;box(-.2,.48,yF-dd*.6,yF+.02,tz,Math.min(tz+.5,zf-arch[0].h-.35),4);
  // the muffler beside the tank and the pipe ending in it: behind the rear axle they hung below the rear bumper, a dark box
  // in plain sight of the chase camera (the models carry their own tail pipe tips)
  const xe=-Math.min(.4,t-.32),zm=Math.min(tz+.52,zf-arch[0].h-.35);box(xe-.13,xe+.13,yF-dd,yF-.01,tz,zm,1);box(xe-.025,xe+.025,yF-.07,yF-.02,zf-.3,zm,1);
  const nv=n0+P.length/3,cat=(A,B,T)=>{const o=new T(A.length+B.length);o.set(A);o.set(B,A.length);return o;};
  return{P:cat(S,P,Float32Array),N:cat(q.N,N,Float32Array),U:cat(q.U,U,Float32Array),I:cat(q.I,I,nv>65535?Uint32Array:Uint16Array),under:I.length/3};
}
// the far wheel of a model with a close-up version came out of decimation as a 100-triangle lump: turning, its lowest point rises
// and sinks by up to 6 cm (v70, p406, e90, w210), and its uvs are scattered over the atlas. It is turned again: 12 sides at radius
// r over the old tyre's width (the tread 1 cm low between corners). M.wuv: the u,v of a flat tyre texel for the tread and the inner
// face, then the centre and the u,v extent per r of a picture of the close-up wheel seen face on, baked offline into a free square
// of the atlas (and the near texture; the masks cleared there), for the outer face
function cars4Round(W,r,wuv){
  const S=12,P=W.P;let x0=1,x1=-1;for(let i=0;i<P.length;i+=3)if(Math.hypot(P[i+1],P[i+2])>.85*r){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);}
  // x, radius, picture or tyre texel, normal along the axle or out from it; a ring repeats where its uv or normal changes
  const rings=[[x1,0,1,1],[x1,1,1,1],[x1,1,0,0],[x0,1,0,0],[x0,1,0,1],[x0,0,0,1]],Q=[],N=[],U=[],I=[];
  for(const[x,k,t,f]of rings)for(let s=0;s<S;s++){const a=s/S*2*Math.PI,c=Math.cos(a),n=Math.sin(a);Q.push(x,c*k*r,n*k*r);N.push(...(f?[Math.sign(x),0,0]:[0,c,n]));
    U.push(...(t?[wuv[2]+n*k*wuv[4],wuv[3]-c*k*wuv[5]]:[wuv[0],wuv[1]]));}
  const v=i=>new THREE.Vector3(Q[i*3],Q[i*3+1],Q[i*3+2]),e=new THREE.Vector3();
  for(let j=0;j<rings.length-1;j++)for(let s=0;s<S;s++){const a=j*S+s,b=j*S+(s+1)%S;
    for(const t of[[a,b,b+S],[a,b+S,a+S]]){const[A,B,C]=t.map(v),m=A.clone().add(B).add(C);e.subVectors(B,A).cross(C.sub(A));if(e.lengthSq()<1e-12)continue;
      I.push(...(e.dot(m)<0?[t[0],t[2],t[1]]:t));}}
  return{P:new Float32Array(Q),N:new Float32Array(N),U:new Float32Array(U),I:new Uint16Array(I)};}
// the two parts of a .bin (body, wheel) as geometries, and the parked twin: the four wheels baked into the body
function cars4Geos(b,M,wuv){
  const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);let o=0;
  const part=()=>{const n=dv.getUint32(o,true),m=dv.getUint32(o+4,true);o+=8;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),I=new Uint16Array(m);
    for(let i=0;i<n*3;i++,o+=2)P[i]=dv.getInt16(o,true)/1000;for(let i=0;i<n*3;i++,o++)N[i]=dv.getInt8(o)/127;for(let i=0;i<n*2;i++,o+=2)U[i]=dv.getUint16(o,true)/65535;for(let i=0;i<m;i++,o+=2)I[i]=dv.getUint16(o,true);
    return{P,N,U,I};};
  const geo=q=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(q.P,3));g.setAttribute('normal',new THREE.BufferAttribute(q.N,3));
    g.setAttribute('uv',new THREE.BufferAttribute(q.U,2));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(q.P.length).fill(1),3));g.setIndex(new THREE.BufferAttribute(q.I,1));g.userData.keep=true;return g;};
  const B=cars4Under(part(),M);let W=part();if(wuv&&W.I.length)W=cars4Round(W,M.r,wuv);
  const lot={P:[],N:[],U:[],I:[]};const add=(q,f)=>{const n=lot.P.length/3;for(let i=0;i<q.P.length;i+=3){const[x,y,z]=f(q.P[i],q.P[i+1],q.P[i+2]);lot.P.push(x,y,z);const[a,c,d]=f(q.N[i],q.N[i+1],q.N[i+2],1);lot.N.push(a,c,d);}
    for(const u of q.U)lot.U.push(u);for(const k of q.I)lot.I.push(k+n);};
  add(B,(x,y,z)=>[x,y,z]);
  if(W.I.length)for(const z of M.axles)for(const sx of[-1,1])add(W,(x,y,zz,n)=>n?[sx*x,y,sx*zz]:[sx*x+sx*M.track,y+M.r,sx*zz+z]);
  const paint=geo(B);paint.userData.under=B.under||0;
  return{paint,wheel:W.I.length?geo(W):null,lot:geo({P:new Float32Array(lot.P),N:new Float32Array(lot.N),U:new Float32Array(lot.U),I:new Uint32Array(lot.I)})};
}
function cars4Model(key,M){
  const G=cars4Geos(cars4Bytes('asset_cars4_'+key),M,M.wuv);
  // lamps: head quads (z>0) white, tail (z<0) red, in the cars2 lamp material
  // a lamp may carry a 7th value, z at its x1 end: the quad then slants with a lens that sweeps back round the corner
  // reverse lamps: the inboard third of each tail box, white, 3 cm behind it (a lens that wraps forward hides that end of the box plane)
  const rev=M.lamps.filter(l=>l[5]<0).map(([x0,y0,x1,y1,z,d,z1=z])=>{const w=(x1-x0)/3,a=Math.abs(x0)<Math.abs(x1),zx=x=>z+(z1-z)*(x-x0)/(x1-x0);return a?[x0,y0,x0+w,y1,zx(x0)-.03,-2,zx(x0+w)-.03]:[x1-w,y0,x1,y1,zx(x1-w)-.03,-2,zx(x1)-.03];});
  const lp=[],lc=[],li=[];for(const[x0,y0,x1,y1,z,d,z1=z]of[...M.lamps,...rev]){const n=lp.length/3,c=d>0?[1,.95,.82]:d<-1?[1,1,1]:[.9,.08,.05];
    lp.push(x0,y0,z,x1,y0,z1,x1,y1,z1,x0,y1,z);for(let k=0;k<4;k++)lc.push(...c);li.push(...(d>0?[n,n+1,n+2,n,n+2,n+3]:[n,n+2,n+1,n,n+3,n+2]));}
  const flat=(P,C,I)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(P.length),3));
    g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C),3));g.setIndex(I);g.userData.keep=true;return g;};
  const lamps=flat(lp,lc,li),trim=flat(new Array(9).fill(0),new Array(9).fill(1),[0,1,2]);
  const img=(id,type)=>{const t=new THREE.Texture();t.flipY=false;const im=new Image();im.onload=()=>{if(t.userData.hi)return;t.image=im;t.needsUpdate=true;};im.src=ASSETS.src(id,type);return t;};
  const tex=img('asset_cars4_'+key+'_tex','image/jpeg');tex.anisotropy=4;const mask=M.mask?img('asset_cars4_'+key+'_mask','image/png'):null;
  G.paint.userData.cars4=G.lot.userData.cars4=key;
  const F={paint:G.paint,trim,lamps,wheel:G.wheel||trim,axles:M.axles,track:M.track,r:M.r,glb:true,key,tex,mask,cars4:true,base:new THREE.Color(...(M.base||M.paint)),own:M.own,
    mat:cars4Paint(tex,mask,M.base,false),color:new THREE.Color(...M.paint),len:M.dims[0],wid:M.dims[1],M,rev};
  // collision circles along the vehicle's own length: cars2's five were laid out for a 4.5 m car and serve cars up to 5 m
  if(F.len>5){const e=F.len/2-.9,n=Math.ceil(2*e/.68);F.offs=Array.from({length:n+1},(_,i)=>-e+2*e*i/n);}
  F.mat.userData.keep=true;
  F.lot={paint:G.lot,trim,axles:M.axles,glb:true,cars4:key};
  return F;
}
// Lithuanian police livery of the 2000s (Wikimedia Commons: "Police car in Jonava" 2011, "Volkswagen Jetta police (Lithuania)" 2011):
// white, a green band along the waist, POLICIJA on the doors and the bonnet. Drawn in the paint shader, projected in the car's
// own frame (sides along x, bonnet down y), so it follows the body on both versions and reads the right way round on each side.
// CARS4_LIVERY: band [y0, y1] (m), door text [z centre, width, y0, y1], bonnet text [z0, z1, half width]
function cars4Police(F){
  const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.font='bold 112px Arial, Helvetica, sans-serif';
  x.textAlign='center';x.textBaseline='middle';x.fillText('POLICIJA',512,68,1000);
  const t=new THREE.CanvasTexture(c);t.flipY=false;t.anisotropy=8;
  const L=CARS4_LIVERY,m=cars4Paint(F.tex,F.mask,[F.base.r,F.base.g,F.base.b],false,L.white),ob=m.onBeforeCompile;
  const u={uLiv:{value:t},uGreen:{value:new THREE.Color(L.green)},uInk:{value:new THREE.Color(L.ink)},uBand:{value:new THREE.Vector2(...L.band)},uDoor:{value:new THREE.Vector4(...L.door)},uHood:{value:new THREE.Vector3(...L.hood)}};
  m.customProgramCacheKey=()=>'cars4police';
  m.onBeforeCompile=sh=>{ob(sh);Object.assign(sh.uniforms,u);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLp,vLn;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLp=position;vLn=normal;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLp,vLn;uniform sampler2D uLiv;uniform vec3 uGreen,uInk,uHood;uniform vec2 uBand;uniform vec4 uDoor;')
      .replace('#include <alphamap_fragment>',`{float k=step(.5,texture2D(uMask,vMapUv).r);vec3 n=normalize(vLn);
        if(abs(n.x)>.55&&abs(n.y)<.6&&vLp.y>uBand.x&&vLp.y<uBand.y)diffuseColor.rgb=mix(diffuseColor.rgb,uGreen,k);
        float a=0.;
        if(abs(n.x)>.5){float s=sign(vLp.x),u=.5+s*(uDoor.x-vLp.z)/uDoor.y,v=(uDoor.w-vLp.y)/(uDoor.w-uDoor.z);if(u>0.&&u<1.&&v>0.&&v<1.)a=texture2D(uLiv,vec2(u,v)).a;}
        if(n.y>.5&&vLp.z>uHood.x&&vLp.z<uHood.y&&abs(vLp.x)<uHood.z)a=texture2D(uLiv,vec2(.5+vLp.x/(2.*uHood.z),(vLp.z-uHood.x)/(uHood.y-uHood.x))).a;
        diffuseColor.rgb=mix(diffuseColor.rgb,uInk,a*k);}
#include <alphamap_fragment>`);};
  m.userData.keep=true;return m;
}
// the colour a car is drawn in: white means the model's own, which a flat-paint model keeps in F.own
const cars4Own=(F,c)=>c===0xffffff&&F.own!=null?F.own:c;
const CARS4=(()=>{
  const S={models:{},extra:{},on:false,hi:false};if(!CARS2.on)return S;S.on=true;
  // traffic share per model
  const MIX=CARS4_MIX;
  for(const F of CARS2.inst)scene.remove(F.inst);
  for(const k in CARS4_FLEET){const F=cars4Model(k,CARS4_FLEET[k]);if(!(k in MIX)){S.extra[k]=F;continue;}S.models[k]=F;
    F.inst=new THREE.InstancedMesh(F.wheel,F.mat,4*96);F.inst.count=0;F.inst.frustumCulled=false;F.inst.userData.keep=true;scene.add(F.inst);}
  // the police car: never in the mix; skodaGeo (what spawnCop/makeCop ask for) becomes it, liveried by cars4Police
  const P=S.police=CARS4_POLICE&&S.extra[CARS4_POLICE];
  if(P){const a=P.paint.attributes.position.array;let top=0;for(let i=0;i<a.length;i+=3)if(Math.abs(a[i])<.35)top=Math.max(top,a[i+1]);
    // the bar stands on the middle of the flat of the roof
    let zs=0,n=0;for(let i=0;i<a.length;i+=3)if(Math.abs(a[i])<.35&&a[i+1]>top-.03){zs+=a[i+2];n++;}
    // the roof height is the full model's (the distant version's roof sits a few cm lower)
    Object.assign(P,{police:true,roof:Math.max(top,P.M.dims[2]),roofZ:zs/n,hood:top,mat:cars4Police(P)});
    P.inst=new THREE.InstancedMesh(P.wheel,P.mat,4*24);P.inst.count=0;P.inst.frustumCulled=false;P.inst.userData.keep=true;
    CARS2.swap.set(skodaGeo,P);CARS2.police=P;}
  const keys=Object.keys(MIX),weighted=keys.flatMap(k=>Array(MIX[k]).fill(S.models[k]));
  for(const[G,F]of CARS2.swap)if(!F.police)CARS2.swap.set(G,weighted[0]);
  // the player's starting car (carGeo, the hand-built Audi 80) becomes the Sketchfab Audi 80
  if(S.models.audi80)CARS2.swap.set(carGeo,S.models.audi80);
  TRAFFIC_GEOS.splice(0,TRAFFIC_GEOS.length,...weighted);
  LOT_GEOS.splice(0,LOT_GEOS.length,...keys.map(k=>S.models[k].lot));
  // the police car keeps its wheels drawn (the cars3 Octavia, when no police model is in the data)
  Object.assign(CARS2,{models:S.models,inst:[...keys.map(k=>S.models[k]),...(CARS2.police?[CARS2.police]:[])],
    lotPick:c=>keys.indexOf(weighted[Math.floor(hash(c[0]*.71+c[2]*1.37)*weighted.length)].key)});
  if(CARS2.police)scene.add(CARS2.police.inst);
  S.bus=S.extra[CARS4_BUS];
  return S;
})();
{const make=makeCarMesh;makeCarMesh=function(color,G){const g=make(color,G),F=g.userData.car2;if(!F||!F.cars4)return g;
  const ch=g.userData.body.children,lm=ch[4],m=lm.material,tail=ch[3],before=lm.onBeforeRender;
  // police: the livery is in the material; cars2's hood lettering goes, its bar moves to this roof
  if(F.police){ch[5].visible=false;ch[6].position.z=F.roofZ;}
  // the garage's respray assigns a plain colour material to the body: take its colour for the textured paint instead
  // one material per car and colour (one per car without a mask): its number plate's letters come from where newCar put it (carpaint)
  const mats=new Map(),at=g.userData.plateAt=new THREE.Vector2();
  const matFor=c=>{c=F.mask?cars4Own(F,c):0;if(!mats.has(c)){const q=cars4Paint(F.tex,F.mask,[F.base.r,F.base.g,F.base.b],false,c);q.userData.keep=true;q.userData.at=at;mats.set(c,q);}return mats.get(c);};
  // the player's starting car keeps the model's own grey; traffic takes a palette colour
  let cur=F.police?F.mat:matFor(!G&&color===0x74767a?0xffffff:cars4Tone(F,cars4Colour(hash(color+':'+F.key))));
  Object.defineProperty(ch[0],'material',{configurable:true,get:()=>cur,set:v=>{cur=v&&v.color&&!v.map?(F.police?F.mat:matFor(v.color.getHex())):v;}});
  m.blending=THREE.AdditiveBlending;m.depthWrite=false;m.transparent=true;
  // glow by night; by day only a braking tail lamp shows
  lm.onBeforeRender=function(){before.apply(this,arguments);const k=clamp(ENV.night.value*1.25,0,1),u=m.userData;u.uHead.value*=k;u.uTail.value.multiplyScalar(tail.material.color.r>1?1:k);};
  return g;};}
{const nc=newCar;newCar=function(x,z){const c=nc.apply(this,arguments),a=c.g.userData.plateAt;if(a)a.set(x,z);return c;};}
// parked cars: instanced through parked2, textured; a detailed model gets its close-up version within 40 m
function cars4Parked(){
  const cp=camera.position,band=(l,lo,hi)=>{const X=Float32Array.from(l,c=>c.x),Y=Float32Array.from(l,c=>c.y),Z=Float32Array.from(l,c=>c.z);
    return i=>{const h=(X[i]-cp.x)**2+(Z[i]-cp.z)**2,d=h+(Y[i]-cp.y)**2;return h<160000&&d>=lo&&d<hi;};};
  const far=PARKED2[PARKED2.length-1],out=[];
  for(const m of PARKED2){out.push(m);const k=m.geometry.userData.cars4;if(!k||!m.material.vertexColors)continue;const F=CARS4.models[k];
    m.material=cars4Paint(F.tex,F.mask,[F.base.r,F.base.g,F.base.b],true);
    if(!F.hi)continue;const l=PARKED.cars.filter(c=>LOT_GEOS[c.k]===F.lot);
    m.onFrustumEnter=band(l,1600,14400);
    const h=new IM2(F.hi.lot.clone(),m.material,{capacity:l.length,renderer});
    h.addInstances(l.length,(o,i)=>{const c=l[i];o.position.set(c.x,c.y,c.z);o.quaternion.copy(c.q);o.color=c.c;});
    h.computeBVH();h.onFrustumEnter=band(l,0,1600);h.castShadow=!PHONE;h.frustumCulled=false;worldGroup.add(h);out.splice(out.length-1,0,h);}
  // the far silhouette stays last
  out.splice(out.indexOf(far),1);out.push(far);PARKED.meshes=PARKED2=out;
  // far silhouettes take the car's colour, or the model's own where it keeps its texture
  const col=new THREE.Color();if(far&&far.setColorAt)PARKED.cars.forEach((c,i)=>{const G=LOT_GEOS[c.k],F=G&&CARS4.models[G.cars4];if(F)far.setColorAt(i,c.c===0xffffff||!F.mask?F.color:col.setHex(c.c));});
}
{const build=parked2Build;parked2Build=function(){build();cars4Parked();};}
// parked cars: a palette colour from the spot, so the same place shows the same car on every load
{const park=addParkedCars;addParkedCars=function(list){return park(!CARS4.on?list:list.map(c=>{const d=c.slice(),F=CARS4.models[LOT_GEOS[CARS2.lotPick(c)].cars4];d[4]=F.mask?cars4Own(F,cars4Tone(F,cars4Colour(hash(c[0]*3.17+c[2]*1.91)))):0xffffff;return d;}));};}
// a van is longer than the five circles cars2 collides with: every vehicle brings its own row
{const offs=o=>{const F=o.g?o.g.userData.car2:CARS4.models[(LOT_GEOS[o.k]||0).cars4];return F&&F.offs||CAR_O;};
  carOverlap=function(a,b,R){let best=null;const fa=Math.sin(a.h),ga=Math.cos(a.h),fb=Math.sin(b.h),gb=Math.cos(b.h),B=offs(b);
    for(const i of offs(a))for(const j of B){const dx=a.x+fa*i-b.x-fb*j,dz=a.z+ga*i-b.z-gb*j,d2=dx*dx+dz*dz;if(d2>=R*R||d2<1e-6)continue;const d=Math.sqrt(d2);if(!best||R-d>best.ov)best={ov:R-d,nx:dx/d,nz:dz/d};}
    return best;};}
// the route bus (one bus looping the stops, with its own driving and a collision as long as it is) wears the Sketchfab coach
{const box=busMesh;busMesh=function(){const F=CARS4.bus;if(!F)return box();
    const g=new THREE.Group(),b=new THREE.Mesh(F.paint,F.mat);b.castShadow=true;g.add(b);g.userData.wheels=[];
    for(const z of F.axles)for(const x of[-F.track,F.track]){const w=new THREE.Mesh(F.wheel,F.mat);w.position.set(x,F.r,z);w.rotation.order='YXZ';if(x<0)w.rotation.y=Math.PI;g.add(w);g.userData.wheels.push(w);}
    return g;};
  const place=placeBus;placeBus=function(dt){place(dt);const W=bus.mesh.userData.wheels;if(W)for(const w of W)w.rotation.x=(w.position.x<0?-1:1)*bus.s/CARS4.bus.r;};}
// vehicles that only stand (CARS4_STATIC: key -> [lat, lon, heading in degrees]): one mesh each and their outline as walls
{const build=buildBus;buildBus=function(){build();const B=world.box;
    for(const k in CARS4_STATIC){const F=CARS4.extra[k];if(!F)continue;
      for(const[la,lo,deg]of CARS4_STATIC[k]){const[x,z]=LL(la,lo),h=deg*Math.PI/180;if(x<B.minX||x>B.maxX||z<B.minZ||z>B.maxZ)continue;
        const m=new THREE.Mesh(F.lot.paint,F.mat);m.position.set(x,GY(x,z)+world.surf(x,z),z);m.rotation.y=h;m.castShadow=true;worldGroup.add(m);
        const s=Math.sin(h),c=Math.cos(h),q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+c*u*F.wid/2+s*v*F.len/2,z-s*u*F.wid/2+c*v*F.len/2]);
        for(let i=0;i<4;i++)addWall(...q[i],...q[(i+1)%4]);}}};}
// close-up versions: unpacked off the main path, then swapped in by distance (bodies and wheels of moving cars here, parked cars in cars4Parked)
// phones keep the distant versions only
if(CARS4.on){const lod=[...Object.values(CARS4.models),...(CARS4.police?[CARS4.police]:[])].filter(F=>F.M.lod&&!PHONE);
  Promise.all(lod.map(async F=>{const u=new Uint8Array(await new Response(new Blob([await ASSETS.bytes('agz_cars4_'+F.key)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    const G=cars4Geos(u,F.M);G.lot.userData.cars4hi=F.key;F.hi=G;
    F.instHi=new THREE.InstancedMesh(G.wheel||F.trim,F.mat,4*24);F.instHi.count=0;F.instHi.frustumCulled=false;F.instHi.userData.keep=true;scene.add(F.instHi);})).then(()=>{
    if(!lod.length)return;CARS4.hi=true;if(IM2&&PARKED2.length){for(const m of PARKED2)m.dispose();parked2Build();}
    const pre=scene.onBeforeRender,post=scene.onAfterRender,p=new THREE.Vector3();let nest=0;
    scene.onBeforeRender=function(r,s,cam){pre.call(this,r,s,cam);if(nest++)return;const e=cam.matrixWorld.elements,cx=e[12],cy=e[13],cz=e[14];
      for(const g of CARS2.live){const F=g.userData.car2,b=g.userData.body.children[0];if(!F.hi||b.userData.base)continue;
        p.setFromMatrixPosition(g.matrixWorld);const d=(p.x-cx)**2+(p.y-cy)**2+(p.z-cz)**2,hi=b.geometry===F.hi.paint;
        if(d<1600&&!hi)b.geometry=F.hi.paint;else if(d>1936&&hi)b.geometry=F.paint;}
      for(const F of lod){const I=F.inst,a=I.instanceMatrix.array,H=F.instHi,ha=H.instanceMatrix.array;let n=0,k=0;
        for(let i=0;i<I.count;i++){const o=i*16;if((a[o+12]-cx)**2+(a[o+13]-cy)**2+(a[o+14]-cz)**2<1764&&k<96){ha.set(a.subarray(o,o+16),k++*16);}else{if(n!==i)a.copyWithin(n*16,o,o+16);n++;}}
        I.count=n;I.visible=n>0;H.count=k;if(H.visible=k>0)H.instanceMatrix.needsUpdate=true;}};
    scene.onAfterRender=function(){post.apply(this,arguments);nest--;};});}
// near textures (the same layout at 4x the texels, models with M.hiTex): swapped into the shared texture and mask objects one model at a time
// a few seconds after boot; phones keep the small ones. The size changes, so the old GL texture is dropped first.
if(CARS4.on&&!PHONE){const fl=[...(CARS4.police?[CARS4.police]:[]),...Object.values(CARS4.models)].filter(F=>F.M.hiTex),
    swap=(t,id,type)=>new Promise(res=>{const im=new Image();im.onload=()=>{t.dispose();t.userData.hi=1;t.image=im;t.needsUpdate=true;res();};im.onerror=res;im.src=ASSETS.src(id,type);});
  (async()=>{await new Promise(r=>setTimeout(r,4000));
    for(const F of fl){await swap(F.tex,'asset_cars4_'+F.key+'_texhi','image/webp');if(F.mask)await swap(F.mask,'asset_cars4_'+F.key+'_maskhi','image/png');await new Promise(r=>setTimeout(r,300));}})();}
// the flashing red and blue lamps of a cop (spawnCop/makeCop) go to the middle of this roof too
{const bar=cars2Bar;cars2Bar=function(c){bar(c);const F=c&&c.bar&&c.g.userData.car2;if(F&&F.roofZ!=null)for(const l of c.bar)l.position.z=F.roofZ;};}
