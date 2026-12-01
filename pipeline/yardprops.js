// ---------- yardprops: yard things that stand where they belong and look made (add_yardprops.py, research/reports/yardprops.md) ----------
// Firewood is a stacked pile of split logs on two rails, under a lean-to of wavy slate or a tarp, beside the shed door instead of over it.
// Shed and garage doors are framed leaves with hinges and a handle instead of flat quads. Yard things keep clear of doors, fences and
// each other and sit on the lowest corner of their footprint; solid ones take the grass blades and flowers out from under them
// through GRASS_MASK, a shared list the grass map reads (other steps add their own named lists).
// sink: the drawn ground lies about 2.6 cm under GY on average (blade map heights); legs (tables, benches) go a little deeper.
// mg: the mask's margin, as the blade shader reads the .31 m map bilinearly
const YP={doors:[],dg:new Map(),byB:new Map(),st:[],sink:.02,legs:.04,mg:.2,drop:{door:0,fence:0},moved:0};

// GRASS_MASK.<owner> = [[x, z, half width, half depth, yaw], ...]: no blades or flowers inside these rectangles. Whoever loads first
// installs the drawing; each owner replaces only its own list.
if(!window.GRASS_MASK){window.GRASS_MASK={};
  const mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying float vY;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vY=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'varying float vY;void main(){gl_FragColor=vec4(vY,0.,0.,1.);}'});
  const geo=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),sc=new THREE.Scene(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3();
  let mesh=null;
  const gm=grassMap;grassMap=function(cx,cz){gm(cx,cz);
    const L=[],R=GR_S*.75;for(const k in GRASS_MASK)for(const q of GRASS_MASK[k])if(Math.abs(q[0]-cx)<R&&Math.abs(q[1]-cz)<R)L.push(q);if(!L.length)return;
    if(!mesh||mesh.instanceMatrix.count<L.length){if(mesh)sc.remove(mesh);mesh=new THREE.InstancedMesh(geo,mat,Math.max(256,L.length*2));mesh.frustumCulled=false;sc.add(mesh);}
    L.forEach((q,i)=>mesh.setMatrixAt(i,M.compose(V.set(q[0],GY(q[0],q[1])+.5,q[1]),Q.setFromAxisAngle(Y_AXIS,q[4]||0),S.set(q[2],1,q[3]))));
    mesh.count=L.length;mesh.instanceMatrix.needsUpdate=true;
    const was=renderer.getRenderTarget(),ac=renderer.autoClear;renderer.setRenderTarget(grass.rt);renderer.autoClear=false;
    try{renderer.render(sc,grass.cam);}finally{renderer.autoClear=ac;renderer.setRenderTarget(was);}};}

// ---- textures: drawn once, greyscale detail under vertex colours (look2: display values, NoColorSpace) ----
function ypTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),I=g.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=Math.max(0,Math.min(255,draw(x,y)*255)),o=(y*w+x)*4;I.data[o]=I.data[o+1]=I.data[o+2]=v;I.data[o+3]=255;}
  g.putImageData(I,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t;}
const ypN=(x,y)=>hash(x*12.9898+y*78.233);
function ypNs(x,y){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=ypN(i,j),b=ypN(i+1,j),c=ypN(i,j+1),d=ypN(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
// wood: 256 x 128. [0,128) end grain, rings round the centre, dark bark band at the rim; [128,192) bark; [192,256) split face
YP.woodTex=ypTex(256,128,(x,y)=>{
  if(x<128){const dx=x-63.5,dy=y-63.5,r=Math.hypot(dx,dy)/60,a=Math.atan2(dy,dx),rr=r*(1+.04*ypNs(a*3+5,r*4));
    if(rr>.86)return .3+.12*ypN(x,y)+(rr<.89?.25:0);const ring=Math.pow(.5+.5*Math.sin(rr*44+2*ypNs(a*2,rr*6)),3),crack=Math.abs(Math.sin(a*1.5+.7))<.025&&rr>.25?.55:1;
    return(.9-.2*ring+.05*ypN(x,y))*(rr<.06?.8:1)*crack;}
  if(x<192){const u=x-128;return .62+.22*ypNs(u*.15,y*.6)+.1*ypN(x,y)-(ypNs(u*.5,y*.08)>.78?.35:0);}
  const u=x-192;return .8+.1*ypNs(u*.9,y*.04)+.06*ypNs(u*3,y*.2)+.04*ypN(x,y);});
// doors: 256 x 256. [0,192) six vertical boards with grooves and grain; [192,256) painted or galvanised: flat with a little mottle
YP.doorTex=ypTex(256,256,(x,y)=>{
  if(x<192){const b=Math.floor(x/32),u=x%32;if(u<2)return .38;return .78+.1*ypNs(u*.25+b*7,y*.03)+.07*ypNs(u*1.5+b*3,y*.15)+.04*ypN(x,y)-(Math.hypot(u-16,(y+b*41)%97-48)<4?.25:0);}
  return .9+.06*ypNs(x*.1,y*.1)+.03*ypN(x,y);});
YP.woodMat=new THREE.MeshLambertMaterial({map:YP.woodTex,vertexColors:true});YP.woodMat.userData.keep=true;
YP.doorMat=new THREE.MeshLambertMaterial({map:YP.doorTex,vertexColors:true});YP.doorMat.userData.keep=true;

// ---- geometry helpers: non-indexed triangles with flat normals, vertex colours and uvs ----
const ypG=()=>({p:[],n:[],c:[],u:[]});
function ypTri(G,a,b,c,ca,ua,ub,uc){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],l=Math.hypot(...n)||1;
  G.p.push(...a,...b,...c);for(let k=0;k<3;k++){G.n.push(n[0]/l,n[1]/l,n[2]/l);G.c.push(...ca);}G.u.push(...ua,...ub,...uc);}
const ypQuad=(G,a,b,c,d,col,ua,ub,uc,ud)=>{ypTri(G,a,b,c,col,ua,ub,uc);ypTri(G,a,c,d,col,ua,uc,ud);};
// a box from its 8 corners' ranges, uv rect [u0,v0,u1,v1] on every face; faces listed in `f` (x-,x+,y-,y+,z-,z+ as 'lrbtkf')
function ypBox(G,x0,x1,y0,y1,z0,z1,col,uv,f='lrtkf'){const[u0,v0,u1,v1]=uv,U=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
  const P=(x,y,z)=>[x,y,z];
  if(f.includes('f'))ypQuad(G,P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1),col,...U);
  if(f.includes('k'))ypQuad(G,P(x1,y0,z0),P(x0,y0,z0),P(x0,y1,z0),P(x1,y1,z0),col,...U);
  if(f.includes('l'))ypQuad(G,P(x0,y0,z0),P(x0,y0,z1),P(x0,y1,z1),P(x0,y1,z0),col,...U);
  if(f.includes('r'))ypQuad(G,P(x1,y0,z1),P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),col,...U);
  if(f.includes('t'))ypQuad(G,P(x0,y1,z1),P(x1,y1,z1),P(x1,y1,z0),P(x0,y1,z0),col,...U);
  if(f.includes('b'))ypQuad(G,P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1),col,...U);}
function ypGeo(G,s){const g=new THREE.BufferGeometry(),p=Float32Array.from(G.p);if(s)for(let i=0;i<p.length;i+=3){p[i]/=s[0];p[i+1]/=s[1];p[i+2]/=s[2];}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(G.n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(G.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(G.u,2));
  if(s)g.computeVertexNormals();g.userData.keep=true;g.computeBoundingSphere();return g;}

// ---- the firewood pile (malkų rietuvė) ----
// one split log: a wedge of a round log (pith at the apex, bark on the arc), bbox centred on (a,b) across its axis, len along it.
// ax 'z': axis along the pile's depth, front cap only (the back is against the wall); 'x': along the pile, both caps.
const YP_WOOD=[// end grain, bark, split face
  [[.86,.76,.58],[.88,.87,.83],[.9,.82,.66]],// birch
  [[.84,.58,.4],[.46,.41,.37],[.84,.63,.46]],// alder
  [[.85,.72,.5],[.43,.31,.23],[.9,.78,.57]],// spruce / pine
  [[.66,.6,.52],[.5,.45,.4],[.68,.62,.54]]];// last year's, greyed
function ypLog(G,ax,a,b,c,len,R,th,rot,sp,k){
  const n=3,pts=[[0,0]];for(let i=0;i<=n;i++){const f=rot+i*th/n;pts.push([Math.cos(f)*R,Math.sin(f)*R]);}
  let mn=[1e9,1e9],mx=[-1e9,-1e9];for(const q of pts)for(let j=0;j<2;j++){mn[j]=Math.min(mn[j],q[j]);mx[j]=Math.max(mx[j],q[j]);}
  const o=[a-(mn[0]+mx[0])/2,b-(mn[1]+mx[1])/2],W=YP_WOOD[sp],t=x=>x.map(v=>Math.min(1,v*k));
  const P=(q,e)=>ax==='z'?[q[0]+o[0],q[1]+o[1],c+e]:[c+e,q[1]+o[1],q[0]+o[0]];
  const cap=(e,dir)=>{const C=t(W[0]),uc=[.25,.5],us=q=>[.25+q[0]/R*.235,.5+q[1]/R*.47];
    for(let i=1;i<=n;i++){const A=pts[0],B=pts[i],D=pts[i+1],rel=q=>[q[0]-pts[0][0],q[1]-pts[0][1]];
      if(dir>0===(ax==='z'))ypTri(G,P(A,e),P(B,e),P(D,e),C,uc,us(rel(B)),us(rel(D)));else ypTri(G,P(A,e),P(D,e),P(B,e),C,uc,us(rel(D)),us(rel(B)));}};
  cap(len/2,1);if(ax==='x')cap(-len/2,-1);
  const vl=len/.45;
  for(let i=0;i<pts.length;i++){const A=pts[i],B=pts[(i+1)%pts.length],bark=i>0&&i<=n,C=t(bark?W[1]:W[2]),u0=bark?.5+.06*(i-1):.75+.08*(i?1:0),u1=u0+(bark?.06:.08),
      a0=P(A,-len/2),b0=P(B,-len/2),b1=P(B,len/2),a1=P(A,len/2);
    if(ax==='x')ypQuad(G,a0,a1,b1,b0,C,[u0,0],[u0,vl],[u1,vl],[u1,0]);else ypQuad(G,a0,b0,b1,a1,C,[u0,0],[u1,0],[u1,vl],[u0,vl]);}
}
// the pile in metres: x along the wall (length L), y up, z out from the wall; back of the box at z = -D/2. Logs .38-.44 m long stand in
// rows on two rails; both ends are cross-stacked columns, the usual way to keep a pile standing without posts.
function ypPileLogs(L,D,top,seed,tarp){
  const G=ypG(),zb=-D/2,r=(i)=>hash(seed*7.31+i*.913),cw=.38;let i=0;
  const mix=[r(-1)<.55?0:1,r(-2)<.5?2:3];
  const sp=()=>{const q=r(i++);return q<.45?mix[0]:q<.8?mix[1]:q<.92?0:3;};
  let y=.1;for(let row=0;y<top-.05;row++){const hy=.095+.02*r(i++);
    // cross-stacked ends: layers alternate along z and along x
    for(const e of[-1,1]){const x0=e<0?-L/2:L/2-cw;
      if(row%2===0){for(let k=0;k<3;k++){const R=.075+.02*r(i++),len=.4+.04*r(i++);ypLog(G,'z',x0+(k+.5)*cw/3,y+hy/2,zb+len/2+.005,len,R,Math.PI/2+.6*r(i++),r(i++)*TAU,sp(),.88+.24*r(i++));}}
      else for(let k=0;k<3;k++){const R=.075+.02*r(i++),len=cw-.01;ypLog(G,'x',(k+.5)*.42/3+zb+.005,y+hy/2,x0+cw/2,len,R,Math.PI/2+.6*r(i++),r(i++)*TAU,sp(),.88+.24*r(i++));}}
    const n=Math.round((L-2*cw)/.118);
    for(let k=0;k<n;k++){const R=.07+.03*r(i++),len=.38+.06*r(i++),x=-L/2+cw+(k+.5)*(L-2*cw)/n+(r(i++)-.5)*.02;
      ypLog(G,'z',x,y+hy/2+(r(i++)-.5)*.015,zb+len/2+.005,len,R,Math.PI/2+.9*r(i++),r(i++)*TAU,sp(),.88+.24*r(i++));}
    y+=hy;}
  // two rails under the rows, and the dark inside, so the gaps between logs do not show the wall
  for(const z of[zb+.08,zb+.32])ypBox(G,-L/2-.04,L/2+.04,0,.09,z-.045,z+.045,[.36,.31,.26],[.8,.2,.82,.22],'lrtkf');
  ypBox(G,-L/2+.05,L/2-.05,.1,y-.06,zb+.02,zb+.3,[.13,.1,.08],[.76,.1,.78,.12],'ft');
  if(tarp){// a tarp over the top, hanging down the front and the ends, held by two logs
    const c=tarp,nx=10,nz=4,hang=.2,H=(u,v)=>y+.03+.03*Math.sin(u*9+v*5)*(1-Math.abs(v-.5)),X=u=>-L/2-.03+(L+.06)*u,Z=v=>zb+(.47)*v;
    for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){const u0=a/nx,u1=(a+1)/nx,v0=b/nz,v1=(b+1)/nz;
      ypQuad(G,[X(u0),H(u0,v1),Z(v1)],[X(u1),H(u1,v1),Z(v1)],[X(u1),H(u1,v0),Z(v0)],[X(u0),H(u0,v0),Z(v0)],c,[.8,.2],[.82,.2],[.82,.22],[.8,.22]);}
    for(let a=0;a<nx;a++){const u0=a/nx,u1=(a+1)/nx,f=u=>.02*Math.sin(u*31),zf=Z(1)+.01;
      ypQuad(G,[X(u0),H(u0,1)-hang+f(u0),zf+.02],[X(u1),H(u1,1)-hang+f(u1),zf+.02],[X(u1),H(u1,1),zf],[X(u0),H(u0,1),zf],c.map(v=>v*.85),[.8,.2],[.82,.2],[.82,.22],[.8,.22]);}
    for(const e of[-1,1])for(let b=0;b<nz;b++){const v0=b/nz,v1=(b+1)/nz,x=e*(L/2+.04),u=e<0?0:1,A=[x,H(u,v0),Z(v0)],B=[x,H(u,v1),Z(v1)],C=[x+e*.01,H(u,v1)-hang,Z(v1)],D2=[x+e*.01,H(u,v0)-hang,Z(v0)];
      if(e<0)ypQuad(G,A,D2,C,B,c.map(v=>v*.8),[.8,.2],[.82,.2],[.82,.22],[.8,.22]);else ypQuad(G,A,B,C,D2,c.map(v=>v*.8),[.8,.2],[.82,.2],[.82,.22],[.8,.22]);}
    for(const x of[-L*.25,L*.2])ypLog(G,'x',zb+.25,H(.5,.5)+.06,x,.7,.08,Math.PI,0,2,.9);}
  return G;
}
// what stays when the logs are scattered: posts, a beam, a ledger on the wall and wavy slate
function ypPileFrame(L,D){
  const G=ypG(),zb=-D/2,wd=[.5,.42,.33],flat=[.8,.2,.82,.22];

  const zf=zb+.5,hf=1.58,hb=1.84;
  for(const e of[-1,1]){const x=e*(L/2-.02);ypBox(G,x-.035,x+.035,0,hf-.1,zf-.035,zf+.035,wd,flat);}
  ypBox(G,-L/2-.08,L/2+.08,hf-.12,hf,zf-.04,zf+.04,wd,flat,'lrtbkf');
  ypBox(G,-L/2-.08,L/2+.08,hb-.14,hb-.02,zb-.08,zb-.05,wd,flat,'lrtbf');
  // wavy asbestos-cement slate, grey, from the wall to 15 cm past the beam, a wave every 15 cm, with a flat underside
  const z0=zb-.08,z1=zf+.17,y0=hb,y1=hf+(hf-hb)*(z1-zf)/(zf-z0)+.02,X0=-L/2-.12,X1=L/2+.12,nw=Math.round((X1-X0)/.15),seg=nw*4,sl=[.62,.63,.6];
  const yAt=(z)=>y0+(y1-y0)*(z-z0)/(z1-z0),wv=x=>.022*Math.sin((x-X0)/.15*TAU);
  for(let s=0;s<seg;s++){const xa=X0+(X1-X0)*s/seg,xb=X0+(X1-X0)*(s+1)/seg;
    ypQuad(G,[xa,yAt(z1)+wv(xa),z1],[xb,yAt(z1)+wv(xb),z1],[xb,yAt(z0)+wv(xb),z0],[xa,yAt(z0)+wv(xa),z0],sl,[.8,.2],[.82,.2],[.82,.22],[.8,.22]);}
  ypQuad(G,[X0,yAt(z0)-.025,z0],[X1,yAt(z0)-.025,z0],[X1,yAt(z1)-.025,z1],[X0,yAt(z1)-.025,z1],sl.map(v=>v*.8),[.8,.2],[.82,.2],[.82,.22],[.8,.22]);
  ypQuad(G,[X0,yAt(z1)-.025,z1],[X1,yAt(z1)-.025,z1],[X1,yAt(z1)+.022,z1],[X0,yAt(z1)+.022,z1],sl.map(v=>v*.9),[.8,.2],[.82,.2],[.82,.22],[.8,.22]);
  return G;
}
// three looks: a long and a short pile under slate, a short one under a tarp. s = the box [length, height, depth]; p2Load gets these
const YP_PILE=[{key:'logs',L:2.2,roof:1},{key:'logs_tarp',L:1.3,tarp:1}];
{const r0=P2.kinds.logs&&P2.kinds.logs[0];
  if(r0){const D=.62,V=[];for(const v of YP_PILE){const top=v.roof?1.34:1.2,s=[v.L,v.roof?1.86:top+.08,D],tc=[.2,.33,.56];
      const r=v.key==='logs'?Object.assign(r0,{s}):{key:v.key,kind:'logs',s};r.yp={geo:ypGeo(ypPileLogs(v.L,D,top,v.L*13.1,v.tarp?tc:null),s),frame:v.roof?ypGeo(ypPileFrame(v.L,D),s):null};V.push(r);}
    P2.kinds.logs=V;}}
// hay: two round bales in film, or a stack of small square bales; the dog house: a plank kennel with a felt roof
function ypCyl(G,x,y,z,r,len,col,capCol,n=18){const P=(a,e)=>[x+e,y+Math.sin(a)*r,z+Math.cos(a)*r];
  for(let i=0;i<n;i++){const a0=i/n*TAU,a1=(i+1)/n*TAU,u0=.76+.2*i/n,u1=.76+.2*(i+1)/n;
    ypQuad(G,P(a0,-len/2),P(a0,len/2),P(a1,len/2),P(a1,-len/2),col,[u0,0],[u0,1],[u1,1],[u1,0]);
    for(const e of[-1,1]){const c=[x+e*len/2,y,z],A=P(a0,e*len/2),B=P(a1,e*len/2),ua=[.25+Math.cos(a0)*.235,.5+Math.sin(a0)*.47],ub=[.25+Math.cos(a1)*.235,.5+Math.sin(a1)*.47];
      if(e<0)ypTri(G,c,A,B,capCol,[.25,.5],ua,ub);else ypTri(G,c,B,A,capCol,[.25,.5],ub,ua);}}}
function ypBales(round){const G=ypG();
  if(round){const f=[[.9,.91,.88],[.24,.36,.24],[.13,.13,.14]][Math.floor(hash(round*5.1)*3)];for(const x of[-.63,.63])ypCyl(G,x,.6,0,.6,1.2,f,f.map(v=>v*.92));return G;}
  const st=[.86,.75,.45],tw=[.5,.32,.2],b=(x,y,z,k)=>{const c=st.map(v=>v*k);ypBox(G,x-.45,x+.45,y,y+.36,z-.23,z+.23,c,[.76,0,1,1],'lrtkf');
    for(const t of[-.22,.22])ypBox(G,x+t-.012,x+t+.012,y-.002,y+.362,z-.235,z+.235,tw,[.8,.2,.82,.22],'tkf');};
  b(-.46,0,-.24,1);b(.46,0,-.24,.95);b(-.46,0,.24,.93);b(.46,0,.24,1.04);b(-.2,.36,0,1.02);b(.5,.36,.05,.9);return G;}
function ypKennel(){const G=ypG(),w=.36,d=.42,h=.56,rt=.9,c=[.55,.4,.27],rf=[.2,.19,.2],pl=[0,0,.75,1];
  ypBox(G,-w-.03,w+.03,0,.05,-d,d,[.3,.24,.18],[.8,.2,.82,.22],'lrtkf');ypBox(G,-w,w,.05,h,-d,d,c,pl,'lrkf');
  for(const e of[-1,1]){const z=e*d,A=[-w,h,z],B=[w,h,z],C=[0,rt-.03,z];e>0?ypTri(G,A,B,C,c,[0,.6],[.75,.6],[.37,1]):ypTri(G,B,A,C,c,[.75,.6],[0,.6],[.37,1]);}
  for(const e of[-1,1]){const x0=e*(w+.07),y0=h-.05,P=(x,y,z)=>[x,y,z],zz=d+.06,t=.025,yr=rt;
    if(e>0){ypQuad(G,P(x0,y0,zz),P(x0,y0,-zz),P(0,yr,-zz),P(0,yr,zz),rf,[.8,.2],[.82,.2],[.82,.22],[.8,.22]);ypQuad(G,P(x0,y0-t,zz),P(x0,y0-t,-zz),P(x0,y0,-zz),P(x0,y0,zz),rf,[.8,.2],[.82,.2],[.82,.22],[.8,.22]);}
    else{ypQuad(G,P(x0,y0,-zz),P(x0,y0,zz),P(0,yr,zz),P(0,yr,-zz),rf,[.8,.2],[.82,.2],[.82,.22],[.8,.22]);ypQuad(G,P(x0,y0-t,-zz),P(x0,y0-t,zz),P(x0,y0,zz),P(x0,y0,-zz),rf,[.8,.2],[.82,.2],[.82,.22],[.8,.22]);}
    if(e<0)ypQuad(G,P(x0,y0-t,zz),P(0,yr-t,zz),P(0,yr,zz),P(x0,y0,zz),rf.map(v=>v*.8),[.8,.2],[.82,.2],[.82,.22],[.8,.22]);else ypQuad(G,P(x0,y0,zz),P(0,yr,zz),P(0,yr-t,zz),P(x0,y0-t,zz),rf.map(v=>v*.8),[.8,.2],[.82,.2],[.82,.22],[.8,.22]);}
  // the round-topped opening, and the board under it
  const dk=[.03,.03,.03],z=d+.004,ow=.15,oy=.4;ypQuad(G,[-ow,.07,z],[ow,.07,z],[ow,oy,z],[-ow,oy,z],dk,[.8,.2],[.82,.2],[.82,.22],[.8,.22]);
  for(let i=0;i<6;i++){const a0=i/6*Math.PI,a1=(i+1)/6*Math.PI;ypTri(G,[0,oy,z],[Math.cos(a0)*ow,oy+Math.sin(a0)*ow,z],[Math.cos(a1)*ow,oy+Math.sin(a1)*ow,z],dk,[.8,.2],[.82,.2],[.82,.22]);}
  return G;}
for(const[k,r]of(P2.kinds.bale||[]).entries()){r.s=k?[1.86,.74,.94]:[2.5,1.2,1.22];r.yp={geo:ypGeo(k?ypBales(0):ypBales(1+hash(k)),r.s)};}
for(const r of P2.kinds.doghouse||[]){r.s=[.88,.9,.98];r.yp={geo:ypGeo(ypKennel(),r.s),mat:YP.doorMat};}
// the split-log debris breakables throws when a pile scatters
BK_D.log=[.11,.1,.42];
{const ld=p2Load;p2Load=function(r,mesh,then){if(!r.yp)return ld(r,mesh,then);mesh.geometry=r.yp.geo;mesh.material=r.yp.mat||YP.woodMat;mesh.visible=true;if(mesh.isInstancedMesh)mesh.boundingSphere=null;if(then)then();};}

// ---- doors: the kit's default shed and garage doors (defDoor) get a frame, depth, hinges and a handle ----
// in the wall's frame: s along the wall from a, o out of the wall, y up
function ypDoorGeo(G,d){
  const{a,u,n}=d,P=(s,o,y)=>[a[0]+u[0]*s+n[0]*o,y,a[1]+u[1]*s+n[1]*o];
  const box=(s0,s1,o0,o1,y0,y1,col,uv)=>{const c=[[s0,o0],[s1,o0],[s1,o1],[s0,o1]];
    ypQuad(G,P(s0,o1,y0),P(s1,o1,y0),P(s1,o1,y1),P(s0,o1,y1),col,[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]);
    ypQuad(G,P(s0,o1,y1),P(s1,o1,y1),P(s1,o0,y1),P(s0,o0,y1),col.map(v=>v*1.05),[uv[0],uv[3]],[uv[2],uv[3]],[uv[2],uv[3]],[uv[0],uv[3]]);
    ypQuad(G,P(s0,o0,y0),P(s0,o1,y0),P(s0,o1,y1),P(s0,o0,y1),col.map(v=>v*.85),[uv[0],uv[1]],[uv[0],uv[1]],[uv[0],uv[3]],[uv[0],uv[3]]);
    ypQuad(G,P(s1,o1,y0),P(s1,o0,y0),P(s1,o0,y1),P(s1,o1,y1),col.map(v=>v*.85),[uv[2],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[2],uv[3]]);
    ypQuad(G,P(s0,o0,y0),P(s1,o0,y0),P(s1,o1,y0),P(s0,o1,y0),col.map(v=>v*.7),[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[1]],[uv[0],uv[1]]);};
  // a strip from (s0,y0) to (s1,y1), w wide, o0..o1 out: the diagonal brace
  const strip=(s0,y0,s1,y1,w,o0,o1,col)=>{const l=Math.hypot(s1-s0,y1-y0),ns=-(y1-y0)/l*w/2,ny=(s1-s0)/l*w/2,q=[[s0+ns,y0+ny],[s1+ns,y1+ny],[s1-ns,y1-ny],[s0-ns,y0-ny]],f=.84,uv=[[f,.1],[f,.9],[f+.02,.9],[f+.02,.1]];
    ypQuad(G,P(q[3][0],o1,q[3][1]),P(q[2][0],o1,q[2][1]),P(q[1][0],o1,q[1][1]),P(q[0][0],o1,q[0][1]),col,uv[0],uv[1],uv[2],uv[3]);
    for(let i=0;i<4;i++){const A=q[i],B=q[(i+1)%4];ypQuad(G,P(A[0],o0,A[1]),P(A[0],o1,A[1]),P(B[0],o1,B[1]),P(B[0],o0,B[1]),col.map(v=>v*.85),uv[0],uv[1],uv[2],uv[3]);}};
  const{sm,dw,dh,yd,col}=d,L=sm-dw/2,R=sm+dw/2,iron=[.13,.13,.13],flat=[.8,.2,.98,.98],side=d.side;
  if(d.kind==='shed'){const fc=col.map(v=>Math.min(1,v*1.18+.04)),fw=.07;
    box(L-fw,L,0,.04,yd-.01,yd+dh+fw,fc,[0,0,.12,1]);box(R,R+fw,0,.04,yd-.01,yd+dh+fw,fc,[0,0,.12,1]);box(L-fw,R+fw,0,.04,yd+dh,yd+dh+fw,fc,[0,0,.12,.1]);
    box(L+.003,R-.003,0,.022,yd,yd+dh-.004,col,[0,0,.75,1]);
    const lc=col.map(v=>v*.9),y1=yd+dh*.17,y2=yd+dh*.83;
    for(const y of[y1,y2])box(L+.03,R-.03,.022,.045,y-.05,y+.05,lc,[0,.3,.75,.34]);
    strip(side>0?L+.06:R-.06,y1+.05,side>0?R-.06:L+.06,y2-.05,.09,.022,.042,lc);
    const hs=side>0?L:R;for(const y of[y1,y2]){box(side>0?hs+.0:hs-.34,side>0?hs+.34:hs,.045,.05,y-.02,y+.02,iron,flat);box(side>0?hs-.065:hs+.025,side>0?hs-.025:hs+.065,.04,.055,y-.03,y+.03,iron,flat);}
    const hx=side>0?R-.1:L+.1,hy=yd+1.02;box(hx-.012,hx+.012,.022,.06,hy-.08,hy+.08,iron,flat);box(hx-.05,hx+.05,.022,.03,hy+.1,hy+.13,iron,flat);
    return;}
  // garage: steel angle frame, two leaves with an edge lip and a rib, three hinges a side, a handle and the padlock hasp
  const fc=d.frame||[.24,.24,.23],fw=.06;
  box(L-fw,L,0,.05,yd-.02,yd+dh+fw,fc,flat);box(R,R+fw,0,.05,yd-.02,yd+dh+fw,fc,flat);box(L-fw,R+fw,0,.05,yd+dh,yd+dh+fw,fc,flat);
  const mid=sm,gap=.008;
  for(const[s0,s1]of[[L+.004,mid-gap],[mid+gap,R-.004]]){box(s0,s1,0,.025,yd+.004,yd+dh-.004,col,[.8,0,.98,1]);
    const lip=col.map(v=>v*.92);box(s0,s1,.025,.032,yd+dh-.05,yd+dh-.004,lip,flat);box(s0,s1,.025,.032,yd+.004,yd+.05,lip,flat);box(s0,s0+.04,.025,.032,yd+.05,yd+dh-.05,lip,flat);box(s1-.04,s1,.025,.032,yd+.05,yd+dh-.05,lip,flat);
    box(s0+.04,s1-.04,.025,.031,yd+dh*.5-.03,yd+dh*.5+.03,lip,flat);}
  for(const e of[-1,1])for(const f of[.15,.5,.85]){const s=e<0?L:R,y=yd+dh*f;box(s-.025,s+.025,.03,.075,y-.06,y+.06,iron,flat);}
  box(mid+.05,mid+.07,.032,.075,yd+1-.12,yd+1+.12,iron,flat);box(mid-.06,mid+.06,.032,.045,yd+1.2,yd+1.25,iron,flat);
}
{const dd=defDoor;defDoor=function(W,w,sm,dw,dh,col,frame,step,lift){
  const x=w.a[0]+w.u[0]*sm,z=w.a[1]+w.u[1]*sm,b=W.inBuilding(x-w.n[0]*.3,z-w.n[1]*.3),rec={x,z,ux:w.u[0],uz:w.u[1],nx:w.n[0],nz:w.n[1],w:dw,b};
  if(step){const r=dd.apply(this,arguments);if(r)YP.doors.push(Object.assign(rec,{depth:1.2,kind:'house'}));return r;}
  const g=GY(x,z),top=w.ta+(w.tb-w.ta)*sm/w.L,yd=Math.max(w.yb+.02,g+lift);
  if(yd+dh+.15>top||W.inBuilding(x+w.n[0]*1.2,z+w.n[1]*1.2))return false;
  YP.doors.push(Object.assign(rec,{depth:frame?3:1.1,kind:frame?'garage':'shed',a:w.a,u:w.u,n:w.n,sm,dw,dh,yd,col,frame}));return true;};}
// buildExtra runs inside buildWorld (spawnCars), before the kit lays its doors: the yard needs them, so they are laid from P2_SITES.logs
// and the kit's own call later only does what was built after that
{const bw=buildWorld;buildWorld=function(...a){YP.doors=[];YP.early=false;YP.gnd=null;return bw.apply(this,a);};}
{const dp=defPost;defPost=function(W){if(YP.early&&!DEF.walls.size)return;const n0=YP.doors.length;dp(W);
  // three door models (shed hinged left or right, garage), instanced per 400 m tile so each tile is culled on its own.
  // Garage doors are scaled to their opening and tinted per door (the model's leaves are white, its frame and iron dark)
  const D=YP.doors.slice(n0).filter(d=>d.a);if(!D.length)return;
  const tpl=d=>{const G=ypG();ypDoorGeo(G,Object.assign({a:[0,0],u:[1,0],n:[0,1],sm:0,yd:0},d));return ypGeo(G);};
  YP.doorGeo=YP.doorGeo||[tpl({kind:'shed',dw:.85,dh:1.85,col:[.38,.27,.18],side:1}),tpl({kind:'shed',dw:.85,dh:1.85,col:[.38,.27,.18],side:-1}),tpl({kind:'garage',dw:2.2,dh:2,col:[1,1,1],frame:[.24,.24,.23]})];
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),C=new THREE.Color(),T=new Map();
  for(const d of D){const g=d.kind==='garage'?2:hash(d.sm*7.7+d.a[0])<.5?0:1,k=g+'|'+Math.floor(d.x/400)+'|'+Math.floor(d.z/400);(T.get(k)||T.set(k,[]).get(k)).push(d);}
  for(const[k,L]of T){const g=+k[0],m=new THREE.InstancedMesh(YP.doorGeo[g],YP.doorMat,L.length);
    L.forEach((d,i)=>{m.setMatrixAt(i,M.compose(V.set(d.x,d.yd,d.z),Q.setFromAxisAngle(Y_AXIS,Math.atan2(d.n[0],d.n[1])),g===2?S.set(d.dw/2.2,d.dh/2,1):S.set(1,1,1)));m.setColorAt(i,g===2?C.setRGB(...d.col):C.setRGB(1,1,1));});
    m.computeBoundingSphere();m.name='yp_doors';m.castShadow=false;m.receiveShadow=true;worldGroup.add(m);}};}

// ---- placement ----
// rectangle of a place: centre, yaw h (rotation.y), half sizes
const ypCorners=(x,z,h,w,d,sh=0,n=1)=>{const c=Math.cos(h),s=Math.sin(h),o=[];for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const a=(i/n-.5)*(w-2*sh),b=(j/n-.5)*(d-2*sh);o.push([x+a*c+b*s,z-a*s+b*c]);}return o;};
// a door's swing and the way to it: d.depth metres out, the door's width plus half a metre each side
function ypAtDoor(x,z,h,w,d){const i0=Math.floor(x/8),j0=Math.floor(z/8);for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++)for(const D of YP.dg.get(i+','+j)||[]){if(Math.abs(x-D.x)>6||Math.abs(z-D.z)>6)continue;
  const ex=(Math.abs(Math.cos(h)*D.ux-Math.sin(h)*D.uz)*w+Math.abs(Math.sin(h)*D.ux+Math.cos(h)*D.uz)*d)/2,ed=(Math.abs(Math.cos(h)*D.nx-Math.sin(h)*D.nz)*w+Math.abs(Math.sin(h)*D.nx+Math.cos(h)*D.nz)*d)/2,
    al=(x-D.x)*D.ux+(z-D.z)*D.uz,out=(x-D.x)*D.nx+(z-D.z)*D.nz;if(Math.abs(al)<D.w/2+.5+ex&&out-ed<D.depth&&out+ed>-.2)return true;}return false;}
// a fence, hedge or wall line (the collision grid) through the footprint; own: segments to ignore
function ypCrossed(x,z,h,w,d,own){const c=Math.cos(h),s=Math.sin(h),i0=Math.floor(x/8),j0=Math.floor(z/8),inn=(px,pz,m)=>{px-=x;pz-=z;return Math.abs(px*c-pz*s)<w/2+m&&Math.abs(px*s+pz*c)<d/2+m;};
  for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++)for(const q of walls.get(i+','+j)||[]){if(own&&own(q))continue;if(inn(q[0],q[1],.05)&&inn(q[2],q[3],.05))continue;
    const L=Math.hypot(q[2]-q[0],q[3]-q[1]),n=Math.max(1,Math.ceil(L/.1));for(let t=0;t<=n;t++)if(inn(q[0]+(q[2]-q[0])*t/n,q[1]+(q[3]-q[1])*t/n,-.04))return true;}
  return false;}
// the height to stand at: the lowest corner of the footprint, a little in, so no corner floats over the drawn ground
const ypSeat=(x,z,h,w,d)=>{const H=YP.gnd||GY;return Math.min(...ypCorners(x,z,h,w,d,Math.min(.05,w/4,d/4)).map(([a,b])=>H(a,b)),H(x,z))-YP.sink;};
// the ground as drawn: the 24 m ground grid (interpolated as its triangles are) and the green sheets over it, whichever is on top,
// and never over GY (swim cuts its stream channels into GY only).
// GY is the DEM; the drawn ground lies a few cm (by ponds and slopes up to a metre) under it. Built once the world is final.
function ypGndBuild(){
  const G=[],C=16,cell=new Map();let plane=null;
  for(const o of worldGroup.children){if(!o.isMesh||!o.userData.grass)continue;const g=o.geometry;if(g.parameters&&g.parameters.widthSegments){plane=o;continue;}
    const P=g.attributes.position,I=g.index,n=(I?I.count:P.count)/3,base=G.length/9;
    for(let t=0;t<n;t++){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<3;k++){const i=I?I.getX(t*3+k):t*3+k,x=P.getX(i),z=P.getZ(i);G.push(x,P.getY(i),z);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
      for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const k=i*65536+j;(cell.get(k)||cell.set(k,[]).get(k)).push(base+t);}}}
  const pg=plane&&plane.geometry,pp=pg&&pg.attributes.position,gw=pg&&pg.parameters.width,gd=pg&&pg.parameters.height,nx=pg&&pg.parameters.widthSegments,nz=pg&&pg.parameters.heightSegments;
  return(x,z)=>{let y=-1e9;
    if(pp){const fx=(x+gw/2)/(gw/nx),fz=(z+gd/2)/(gd/nz),ix=Math.floor(fx),iz=Math.floor(fz);
      if(ix>=0&&iz>=0&&ix<nx&&iz<nz){const u=fx-ix,v=fz-iz,row=nx+1,a=iz*row+ix,b=a+row,d=a+1,c=b+1,ha=pp.getZ(u+v<=1?a:c),hb=pp.getZ(b),hd=pp.getZ(d);
        y=u+v<=1?ha+(hd-ha)*u+(hb-ha)*v:ha+(hb-ha)*(1-u)+(hd-ha)*(1-v);}}
    for(const t of cell.get(Math.floor(x/C)*65536+Math.floor(z/C))||[]){const o=t*9,x0=G[o],z0=G[o+2],x1=G[o+3],z1=G[o+5],x2=G[o+6],z2=G[o+8],dd=(z1-z2)*(x0-x2)+(x2-x1)*(z0-z2);if(Math.abs(dd)<1e-9)continue;
      const l0=((z1-z2)*(x-x2)+(x2-x1)*(z-z2))/dd,l1=((z2-z0)*(x-x2)+(x0-x2)*(z-z2))/dd,l2=1-l0-l1;if(l0<-1e-6||l1<-1e-6||l2<-1e-6)continue;y=Math.max(y,l0*G[o+1]+l1*G[o+4]+l2*G[o+7]);}
    return Math.min(y,GY(x,z));};}

// firewood against one shed in eight, as props2 picked them: on a wall (longest first) in a stretch clear of its doors and corners,
// 8 cm off the wall, the longest look that fits; none against garages
P2_SITES.logs=function(){if(DEF.on&&DEF.walls.size&&!YP.early){YP.early=true;defPost(world);}
  YP.byB=new Map();YP.dg=new Map();for(const d of YP.doors){(YP.byB.get(d.b)||YP.byB.set(d.b,[]).get(d.b)).push(d);const k=Math.floor(d.x/8)+','+Math.floor(d.z/8);(YP.dg.get(k)||YP.dg.set(k,[]).get(k)).push(d);}
  for(const b of world.buildings){if(b.kind!=='shed'||b.look||hash(b.mnx*.41+b.mnz*.67)>=.12)continue;
    const D=YP.byB.get(b)||[];if(D.some(d=>d.kind==='garage'))continue;
    for(const e of objEdges(b.pts).sort((p,q)=>q.L-p.L)){if(e.L<2.1)break;
      const busy=D.filter(d=>Math.abs((d.x-e.a[0])*e.nx+(d.z-e.a[1])*e.nz)<.1).map(d=>{const t=(d.x-e.a[0])*e.ux+(d.z-e.a[1])*e.uz;return[t-d.w/2-.3,t+d.w/2+.3];});
      const free=[];let t0=.3;for(const[p,q]of busy.sort((p,q)=>p[0]-q[0])){if(p>t0)free.push([t0,p]);t0=Math.max(t0,q);}if(e.L-.3>t0)free.push([t0,e.L-.3]);
      free.sort((p,q)=>(q[1]-q[0])-(p[1]-p[0]));let done=false;
      for(const[f0,f1]of free){const span=f1-f0,V=P2.kinds.logs,fit=V.map((r,i)=>i).filter(i=>V[i].s[0]<=span),vi=fit[Math.floor(hash(b.mnz*.7+b.mxx*.3)*fit.length)];if(vi==null)continue;
        const r=V[vi],tc=f0+span*(.5+(hash(b.mnx*.3)-.5)*.6*(1-r.s[0]/span)),t=clamp(tc,f0+r.s[0]/2,f1-r.s[0]/2),o=.08+r.s[2]/2,x=e.a[0]+e.ux*t+e.nx*o,z=e.a[1]+e.uz*t+e.nz*o,h=Math.atan2(e.nx,e.nz);
        if(!objOut(b,e.a[0]+e.ux*t,e.a[1]+e.uz*t,e.nx,e.nz)||ypCrossed(x,z,h,r.s[0],r.s[2])||ypAtDoor(x,z,h,r.s[0],r.s[2]))continue;
        if(p2Take('logs',x,z,h,0,true,vi)){done=true;break;}}
      if(done)break;}}};
// yard things props2 placed: none in front of a door or across a fence; dog houses within half a metre of a wall turn to it, 10 cm off
const YP_P2=/^(well|mailbox|doghouse|bale|dumpster|kiosk|logs)$/;
{const bl=P2_SITES.bale;P2_SITES.bale=function(){bl();
  for(let i=P2.sites.length;i--;){const q=P2.sites[i];if(!YP_P2.test(q.r.kind))continue;const[w,,d]=q.s;
    if(ypAtDoor(q.x,q.z,q.h,w,d)){P2.sites.splice(i,1);YP.drop.door++;continue;}
    if(ypCrossed(q.x,q.z,q.h,w,d)){P2.sites.splice(i,1);YP.drop.fence++;continue;}
    if(q.r.kind==='doghouse'){const b=world.inBuilding(q.x-Math.sin(q.h)*(d/2+.6),q.z-Math.cos(q.h)*(d/2+.6));if(!b||b===true)continue;
      let best=null;for(const e of objEdges(b.pts)){const t=clamp((q.x-e.a[0])*e.ux+(q.z-e.a[1])*e.uz,0,e.L),gx=e.a[0]+e.ux*t,gz=e.a[1]+e.uz*t,dd=Math.hypot(q.x-gx,q.z-gz);if(!best||dd<best.dd)best={e,t,dd};}
      if(!best||best.dd-d/2>.5||best.t<w/2+.1||best.t>best.e.L-w/2-.1)continue;const{e,t}=best,o=.1+d/2,x=e.a[0]+e.ux*t+e.nx*o,z=e.a[1]+e.uz*t+e.nz*o,h=Math.atan2(e.nx,e.nz);
      if(!ypCrossed(x,z,h,w,d)&&!ypAtDoor(x,z,h,w,d)&&p2Free(x,z,h,w,d,true)){q.x=x;q.z=z;q.h=h;YP.moved++;}}}};}
// the objects step's ground things: none in front of a door, rain barrels and gas bottles 6 cm off their wall, all seated
{const om=objMeshes;objMeshes=function(){
  for(let i=OBJ.sites.length;i--;){const q=OBJ.sites[i];if(q.wall)continue;const[w,,d]=q.r.s;
    if(q.post){q.m[13]=GY(...q.post)-YP.sink;continue;}
    if(ypAtDoor(q.x,q.z,q.h,w,d)){OBJ.sites.splice(i,1);YP.drop.door++;continue;}
    if((q.r.kind==='rainbarrel'||q.r.kind==='gasbottle')&&q.b){const rad=q.r.kind==='rainbarrel'?Math.min(w,d)/2:d/2;
      for(const e of objEdges(q.b.pts)){const t=(q.x-e.a[0])*e.ux+(q.z-e.a[1])*e.uz;if(t<-rad||t>e.L+rad)continue;const o=(q.x-e.a[0])*e.nx+(q.z-e.a[1])*e.nz,need=rad+.06;
        if(o>0&&o<need){q.x+=e.nx*(need-o);q.z+=e.nz*(need-o);YP.moved++;}}}
    const y=ypSeat(q.x,q.z,q.h,w,d)-(q.r.kind==='gtable'?YP.legs:0),e=q.m;q.y=y;const M=new THREE.Matrix4().fromArray(e);M.elements[12]=q.x;M.elements[13]=y;M.elements[14]=q.z;q.m=Float32Array.from(M.elements);}
  om();};}
// props2's places (and the street files' benches, bins, boxes...) seated on their lowest corner; runs before breakables reads the matrices
const YP_SEAT=/^(well|mailbox|doghouse|bale|dumpster|kiosk|logs|bench|bin|planter|box|bell|fence_picket|fence_panel|sign_crossing|sign_giveway|sign_main|play|lamp|bollard)$/;
// lower: only move things down, after swim has cut its stream channels into GY (that happens once buildWorld's own buildExtra has run)
function ypSeatAll(lower){
  const M=new THREE.Matrix4(),by=new Map(),bk=(x,z,y)=>{if(!lower)return;for(const it of BK.it)if(Math.abs(it.x-x)<1e-3&&Math.abs(it.z-z)<1e-3)it.m0.elements[13]=y;};for(const m of worldGroup.children)if(m.isInstancedMesh&&m.userData.props2)(by.get(m.userData.props2)||by.set(m.userData.props2,[]).get(m.userData.props2)).push(m);
  for(const{r,l}of P2.rows.values()){if(!YP_SEAT.test(r.kind)||!l.length)continue;const e0=l[0].m4.elements;
    const m=(by.get(r.key)||[]).find(m=>{if(m.count!==l.length)return false;m.getMatrixAt(0,M);return Math.abs(M.elements[12]-e0[12])+Math.abs(M.elements[14]-e0[14])<1e-3;});if(!m)continue;
    l.forEach((q,i)=>{const e=q.m4.elements,sx=Math.hypot(e[0],e[1],e[2]),sz=Math.hypot(e[8],e[9],e[10]),h=Math.atan2(e[8],e[10]),y=(/^(sign_|lamp|bollard)/.test(r.kind)?(YP.gnd||GY)(e[12],e[14])-YP.sink:/^fence_/.test(r.kind)?ypSeat(e[12],e[14],h,sx,.02):ypSeat(e[12],e[14],h,sx,sz))-(r.kind==='bench'?YP.legs:0);
      if(lower&&y>e[13]-.005)return;e[13]=y;m.setMatrixAt(i,q.m4);bk(e[12],e[14],y);});
    m.instanceMatrix.needsUpdate=true;}
  if(lower)for(let i=OBJ.sites.length;i--;){const q=OBJ.sites[i];if(q.wall||q.post)continue;
    // a stream channel cut after objPlace can leave a footprint on its bank: seated on the low corner it would sink a metre into the high side
    const g=ypCorners(q.x,q.z,q.h,q.r.s[0],q.r.s[2],Math.min(.05,q.r.s[0]/4,q.r.s[2]/4)).map(([a,b])=>GY(a,b));
    if(Math.max(...g)-Math.min(...g)>.5){OBJ.sites.splice(i,1);const e=OBJ.meshes.find(e=>e.r===q.r);e.list.splice(e.list.indexOf(q),1);
      for(const c of q.col||[])Array.isArray(c)?bkWallOut(bkFind(...c)||c):bkPropOut(c);
      const it=BK.it.find(it=>Math.abs(it.x-q.x)<1e-3&&Math.abs(it.z-q.z)<1e-3);if(it){BK.it.splice(BK.it.indexOf(it),1);const l=BK.ig.get(bkCell(it.x,it.z));l.splice(l.indexOf(it),1);}
      OBJ.cx=1e9;continue;}
    const y=ypSeat(q.x,q.z,q.h,q.r.s[0],q.r.s[2])-(q.r.kind==='gtable'?YP.legs:0);if(y<q.m[13]-.005){q.m[13]=y;bk(q.x,q.z,y);OBJ.cx=1e9;}}}
// after breakables has cut the fences: a piece that runs through a building is taken out for good
function ypFences(){
  const M=new THREE.Matrix4().makeScale(0,0,0),gs=new Set();YP.clip=0;
  BK.p=BK.p.filter(P=>{const s=P.w,inn=[.25,.5,.75].some(t=>{const b=world.inBuilding(s[0]+(s[2]-s[0])*t,s[1]+(s[3]-s[1])*t);return b&&b!==true;});
    if(inn){bkWallOut(s);for(const[g,o]of P.vq){const p=g.attributes.position;for(const[j,k]of[[2,1],[4,1],[5,0]])p.setY(o+j,p.getY(o+k));gs.add(g);}
      for(const[m,i]of P.vi){m.setMatrixAt(i,M);m.instanceMatrix.needsUpdate=true;}YP.clip++;return false;}
    return true;});
  BK.g=new Map();for(const P of BK.p)bkCells(P.w,.5,c=>bkPut(BK.g,c,P));
  for(const g of gs){g.attributes.position.needsUpdate=true;g.computeBoundingSphere();}}
{const bi=bkInit;bkInit=function(){ypSeatAll(false);bi();ypFences();};}
{const bw=buildWorld;buildWorld=function(...a){const W=bw.apply(this,a);YP.gnd=ypGndBuild();ypSeatAll(true);
  // garden fence quads (laid at GY by breakables): feet down to the drawn ground
  const gs=new Set();for(const P of BK.p)for(const[g,o]of P.vq){const p=g.attributes.position;for(const j of[0,1,3]){const y=YP.gnd(p.getX(o+j),p.getZ(o+j))-.03;if(y<p.getY(o+j)){p.setY(o+j,y);gs.add(g);}}}
  for(const g of gs){g.attributes.position.needsUpdate=true;g.computeBoundingSphere();}
  // the street files' fence boards and wire (cut into pieces by breakables) down by as much as the ground sags under the piece;
  // every piece's saved matrices re-read, so a restored piece comes back where it now stands
  for(const P of BK.p){const s=P.w,d=Math.max(...[0,.5,1].map(t=>{const x=s[0]+(s[2]-s[0])*t,z=s[1]+(s[3]-s[1])*t;return GY(x,z)-YP.gnd(x,z);}));
    for(const[m,i,m0]of P.vi){if(m.userData.bk&&d>.03){m0.elements[13]-=d;m.setMatrixAt(i,m0);m.instanceMatrix.needsUpdate=true;}else m.getMatrixAt(i,m0);}}
  ypFrames();return W;};}
// after the whole yard is laid: the pile frames (rails, posts, slate) as one InstancedMesh per look, and the grass mask
const YP_MASK=/^(well|mailbox|doghouse|bale|dumpster|kiosk|logs|planter|box|bell|bin|rainbarrel|gasbottle|ac)$/;
function ypFrames(){for(const m of YP.st)worldGroup.remove(m);YP.st=[];const by=new Map();
  for(const{r:rw,l}of P2.rows.values())if(rw.yp&&rw.yp.frame)for(const q of l)(by.get(rw)||by.set(rw,[]).get(rw)).push(q.m4);
  for(const[rw,L]of by){const m=new THREE.InstancedMesh(rw.yp.frame,YP.woodMat,L.length);L.forEach((M,i)=>m.setMatrixAt(i,M));m.castShadow=!PHONE;m.receiveShadow=true;m.name='yp_frame';
    m.computeBoundingSphere();worldGroup.add(m);YP.st.push(m);}}
{const be=buildExtra;buildExtra=function(){const r=be.apply(this,arguments);if(!world)return r;
  ypFrames();const mask=[];
  for(const{r:rw,l}of P2.rows.values()){
    if(YP_MASK.test(rw.kind))for(const q of l){const e=q.m4.elements;mask.push([e[12],e[14],Math.hypot(e[0],e[1],e[2])/2+YP.mg,Math.hypot(e[8],e[9],e[10])/2+YP.mg,Math.atan2(e[8],e[10])]);}}
  for(const q of OBJ.sites)if(!q.wall&&!q.post&&YP_MASK.test(q.r.kind))mask.push([q.x,q.z,q.r.s[0]/2+YP.mg,q.r.s[2]/2+YP.mg,q.h]);
  GRASS_MASK.yardprops=mask;if(grass)grass.cx=1e9;return r;};}
