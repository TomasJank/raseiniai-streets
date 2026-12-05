// ---------- carpaint: clear-coat paint, glass, chrome, rubber, lamp lenses and road dirt on the cars4 fleet ----------
// Same Lambert programs and draw calls as before; carlook's shading is switched off and replaced. Each texel is classed by
// the paint mask (sharpened, the masks are 128-256 px over the body) and its own colour: paint, glass (dark, above the belt),
// bright neutral trim (metal), dark rubber and plastic, and lamp lenses at the ends. Reflections: the sky cube gfx renders
// above a darker skyline band and the ground, by Schlick Fresnel; a sharp sun glint; paint albedo capped so white keeps
// its shading. Cheap path (phones, perf level >= 3, no sky cube): the sky from the hemisphere light instead of the cube.
const _cpV=new THREE.Vector4(),_cpW=new THREE.Vector4(),_cpX=new THREE.Vector4(),CP={gly:{value:cpGlyphs()},q:{get value(){return!PHONE&&PERF.level<3&&gfxState.sky?1:0;}},env:{get value(){return gfxState.sky?gfxState.sky.rt.texture:null;}},
  vars:'varying vec3 vCpP,vCpN;uniform samplerCube uCpEnv;uniform float uCpQ,uCpLen,uCpWet,uCpSnow,uCpNight,uCpGl,uCpBelt;uniform vec4 uCpDz,uCpDy,uCpPl;uniform float uCpSeed;uniform sampler2D uCpGly;varying float vCpS;float cpK,cpG,cpM,cpR,cpD,cpS,cpN,cpA;',
  defs:`float cpH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
float cpV(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(cpH(i),cpH(i+vec2(1,0)),f.x),mix(cpH(i+vec2(0,1)),cpH(i+1.),f.x),f.y);}
float cpFl(float L){return min(mix(L,1.,.75*smoothstep(.45,.8,L)),1.15);}
vec3 cpEnv(vec3 r){vec3 hs=vec3(.5),hg=vec3(.15);
#if NUM_HEMI_LIGHTS>0
hs=hemisphereLights[0].skyColor;hg=hemisphereLights[0].groundColor;
#endif
vec3 g=vec3(dot(hg,vec3(.3,.59,.11))),s=1.3*(uCpQ>.5?textureCube(uCpEnv,r).rgb:hs*mix(.75,.45,saturate(r.y))),sl=mix(g,hs,.35)*.4;
vec2 d=r.xz/max(length(r.xz),1e-4);float h=.03+.1*cpV(d*4.+7.)+.04*cpV(d*13.),w=.008+fwidth(r.y);
return r.y>0.?mix(sl,s,smoothstep(h-w,h+w,r.y)):mix(sl,g*.35,smoothstep(0.,.1,-r.y));}
`};
// whether the model's paint mask carries the glass flag in its green channel (research/assets/vehicles/cars4/glassmask.py: green
// differs from red somewhere); read once from the mask image
function cpGl(F){if(!F||!F.mask)return 0;if(F.cpGl!==undefined)return F.cpGl;const im=F.mask.image;if(!im||!im.complete||!im.width)return 0;
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
  const d=x.getImageData(0,0,c.width,c.height).data;let g=0;for(let i=0;i<d.length;i+=4)if(d[i+1]!==d[i]){g=1;break;}return F.cpGl=g;}
// the doors' outline as doors.js cuts it (doorSplit: DOOR_TUNE or DOOR_DEF, the door bottom from the side's lowest point between
// the wheels), for the seams: front edge zF at the belt and zT at the window top, rear edge zB at the bottom and zBt at the
// window top, door bottom y0, belt yb, window top y1; the rear door's rear edge zR (in front of the rear wheel arch) where the
// front door is a four-door's (under 1.2 m long, 0.6-1.1 m from its rear edge to the arch), else none. Once per body geometry
function cpDoor(F){const M=F&&F.M,g=F&&(F.hi?F.hi.paint:F.paint);if(!M||!M.wheels||!g||DOOR_TUNE[M.key]===0)return null;if(F.cpDoorG===g)return F.cpDoor;
  const P=g.attributes.position.array,[zf,zr]=M.axles,r=M.r,hw=M.dims[1]/2,H=M.dims[2],D=DOOR_DEF;let ys=1e9;
  for(let i=0;i<P.length;i+=3)if(Math.abs(P[i])>hw*.8&&P[i+2]<zf-r-.2&&P[i+2]>zr+r+.2&&P[i+1]>.05)ys=Math.min(ys,P[i+1]);
  const zd=zf-r-D.f,[zF,zT,zB,zBt,yb,y1,yo]=DOOR_TUNE[M.key]||[zd,zd-D.a*(H*(1-D.b)-D.t),zd-D.L,zd-D.L,H*D.b,H-D.t],y0=yo||(ys<1e9?ys:r*.7)+D.s;
  const zR=zr+r+.06,four=zF-zB<1.2&&zB-zR>.6&&zB-zR<1.1;F.cpDoorG=g;return F.cpDoor={z:[zF,zT,zB,zBt],y:[y0,yb,y1,four?zR:-99]};}
// number plates: three letters and three digits in one canvas, each glyph a 48 x 72 cell (the 26 letters, then 0-9)
function cpGlyphs(){const c=document.createElement('canvas');c.width=36*48;c.height=72;const x=c.getContext('2d');x.font='bold 92px Arial, Helvetica, sans-serif';
  x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].forEach((g,i)=>{x.save();x.translate(i*48+24,40);x.scale(Math.min(.7,44/x.measureText(g).width),1);x.fillText(g,0,0);x.restore();});
  const t=new THREE.CanvasTexture(c);t.flipY=false;t.anisotropy=4;return t;}
// where each end's plate goes (once per body geometry and texture): the end's outermost surface (facing along the car either
// way: some shells are wound inside out) over |x|<.3 m on a
// 2 cm x 1 cm grid, and among the 54 x 12 cm windows on it between 15 cm and the belt, with nothing standing 4 cm proud right
// above: a blank plate the texture shows, else the window whose middle is an even patch of texture unlike the rows above and
// below (a plate recess), else the flattest. An end whose texture already shows a plate gets none: [front y, innermost z, rear y, innermost z], y 0 for none
function cpPlate(F){const g=F&&(F.hi?F.hi.paint:F.paint),im=F&&F.tex&&F.tex.image,mk=F&&F.mask&&F.mask.image;
  if(!g||!F.M||!im||!im.width||F.mask&&!(mk&&mk.width))return null;if(F.cpPlG===g&&F.cpPlI===im)return F.cpPl;
  const P=g.attributes.position.array,N=g.attributes.normal.array,U=g.attributes.uv.array,I=g.index.array,H=F.M.dims[2],nx=31,ny=Math.round(H*100),px=i=>{
    const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return{d:x.getImageData(0,0,i.width,i.height).data,w:i.width,h:i.height};};
  const T=px(im),K=mk&&px(mk),at=(q,u,v)=>{const x=Math.min(q.w-1,Math.max(0,u*q.w|0)),y=Math.min(q.h-1,Math.max(0,v*q.h|0)),i=(y*q.w+x)*4;return q.d[i]*.3+q.d[i+1]*.59+q.d[i+2]*.11;},out=[];
  for(const d of[1,-1]){const Z=new Float32Array(nx*ny).fill(NaN),L=new Float32Array(nx*ny).fill(NaN),Q=new Uint8Array(nx*ny),V=new Float32Array(nx*ny*2);
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;if(Math.abs(N[a+2]+N[b+2]+N[c+2])<.9)continue;
      const x0=Math.min(P[a],P[b],P[c]),x1=Math.max(P[a],P[b],P[c]),y0=Math.min(P[a+1],P[b+1],P[c+1]),y1=Math.max(P[a+1],P[b+1],P[c+1]);if(x1<-.3||x0>.3)continue;
      const ux=P[b]-P[a],uy=P[b+1]-P[a+1],vx=P[c]-P[a],vy=P[c+1]-P[a+1],cz=ux*vy-uy*vx;if(Math.abs(cz)<1e-9)continue;
      for(let j=Math.max(0,Math.ceil(y0*100)),je=Math.min(ny-1,Math.floor(y1*100));j<=je;j++)for(let i=Math.max(0,Math.ceil((x0+.3)*50)),ie=Math.min(nx-1,Math.floor((x1+.3)*50));i<=ie;i++){
        const qx=i/50-.3-P[a],qy=j/100-P[a+1],w1=(qx*vy-qy*vx)/cz,w2=(ux*qy-uy*qx)/cz;if(w1<-1e-6||w2<-1e-6||w1+w2>1+1e-6)continue;
        const z=P[a+2]+w1*(P[b+2]-P[a+2])+w2*(P[c+2]-P[a+2]),q=j*nx+i;if(!(z*d<=Z[q]*d)){Z[q]=z;const A=I[t]*2,B=I[t+1]*2,C=I[t+2]*2,u=U[A]+w1*(U[B]-U[A])+w2*(U[C]-U[A]),v=U[A+1]+w1*(U[B+1]-U[A+1])+w2*(U[C+1]-U[A+1]);
          L[q]=at(T,u,v);Q[q]=K&&at(K,u,v)>128?1:0;V[q*2]=u;V[q*2+1]=v;}}}
    // the texture sampled every 5 mm over |x|<.12, row by row: a plate already there is a run of 2-9 cm of rows on a light ground
    // that strokes cross at least six times (text), with an even (or unsampled) row within 4 cm above and below; a grille's bars
    // run taller or on a dark ground, slats cross none
    const tx=(x,y)=>{const fx=(x+.3)*50,fy=y*100,i=Math.floor(fx),j=Math.floor(fy),a=fx-i,b=fy-j;if(i<0||j<0||i+1>=nx||j+1>=ny)return-1;let u=0,v=0;
        for(const[q,w]of[[j*nx+i,(1-a)*(1-b)],[j*nx+i+1,a*(1-b)],[(j+1)*nx+i,(1-a)*b],[(j+1)*nx+i+1,a*b]]){if(L[q]!==L[q]||Q[q])return-1;u+=V[q*2]*w;v+=V[q*2+1]*w;}return at(T,u,v);},
      rows=[],mean=[];for(let y=.12;y<.64*H;y+=.005){let mn=999,mx=-1,r=[];for(let x=-.12;x<=.12;x+=.005)r.push(tx(x,y));const all=r.length;r=r.filter(l=>l>=0);for(const l of r){mn=Math.min(mn,l);mx=Math.max(mx,l);}
        const h=(mn+mx)/2;let cr=0,lit=0;for(let k=0;k<r.length;k++){lit+=r[k]>=h;if(k)cr+=(r[k]<h)!==(r[k-1]<h);}mean.push(r.reduce((a,b)=>a+b,0)/Math.max(1,r.length));rows.push(r.length<.7*all?3:mx-mn<40?1:mx-mn>50&&cr>=6&&lit>.4*r.length?2:0);}
    let shown=false;for(let k=0;k<rows.length&&!shown;k++)if(rows[k]===2&&rows[k-1]!==2){let e=k;while(rows[e+1]===2)e++;
      const br=a=>a.some(v=>v===1||v===3);if(e-k>=3&&e-k<=17&&br(rows.slice(Math.max(0,k-8),k))&&br(rows.slice(e+1,e+9)))shown=true;k=e;}
    const W=[],band=(j0,j1)=>{let s=0,n=0;for(let j=j0;j<=j1;j++)for(let i=3;i<=27;i++){const l=L[j*nx+i];if(l===l){s+=l;n++;}}return n>20?s/n:NaN;};
    for(let j=15;j+15<=Math.min(ny-1,Math.round(.64*H*100));j++){let lo=1e9,hi=-1e9,ok=true;
      for(let jj=j;jj<=j+12;jj++)for(let i=2;i<=28;i++){const z=Z[jj*nx+i];if(z!==z)ok=false;else{lo=Math.min(lo,z);hi=Math.max(hi,z);}}
      // its middle's texture (not paint): mean and spread, against the 3 rows above and below
      let n=0,s=0,s2=0,over=false;
      for(let jj=j+2;jj<=j+10;jj++)for(let i=3;i<=27;i++){const q=jj*nx+i,l=L[q];if(l!==l||Q[q])continue;n++;s+=l;s2+=l*l;}
      for(let jj=j+13;jj<=j+16&&ok;jj++)for(let i=2;i<=28;i++)if((Z[jj*nx+i]-(d>0?hi:lo))*d>.04)over=true;
      const m=n?s/n:0,sd=n?Math.sqrt(Math.max(0,s2/n-m*m)):0,up=band(j+13,j+15),dn=band(j-3,j-1);
      W.push({j,ok:ok&&!over,f:hi-lo,z:d>0?lo:hi,ct:ok&&n>.5*225&&sd<18&&up===up&&dn===dn?Math.min(Math.abs(m-up),Math.abs(m-dn)):0});}
    // a blank plate in the texture: 7-13 cm of even light rows that are not paint
    let blank=null;for(let k=0;k<rows.length;k++)if(rows[k]===1&&mean[k]>170){let e=k;while(rows[e+1]===1&&mean[e+1]>170)e++;
      if(e-k>=13&&e-k<=25){const j=Math.round(12+(k+e)/2*.5)-6,w=W.find(w=>w.j===j);if(w&&w.ok&&!blank)blank=w;}k=e;}
    const flat=W.filter(w=>w.ok&&w.f<.05),ct=flat.reduce((b,w)=>w.ct>(b?b.ct:30)?w:b,null),fl=W.filter(w=>w.ok).reduce((b,w)=>!b||w.f<b.f-.002?w:b,null);
    const p=shown?null:blank||ct||fl;
    out.push(p?p.j/100+.06:0,p?p.z:0);}
  F.cpPlG=g;F.cpPlI=im;return F.cpPl=out;}
function cpPatch(m,mask,inst,F){
  if(!m||m.userData.cp)return m;m.userData.cp=true;
  const ob=m.onBeforeCompile,T=mask?inst?'vColor.rgb':'uPaint':'vec3(1.)';
  m.onBeforeCompile=function(sh){ob.call(this,sh);
    Object.assign(sh.uniforms,{uCpBelt:{get value(){const M=F&&F.M;return M?(DOOR_TUNE[M.key]||[])[4]||DOOR_DEF.b*M.dims[2]:0;}},uCpGly:CP.gly,uCpSeed:{get value(){return m.userData.seed||0;}},uCpPl:{get value(){const p=cpPlate(F);return p?_cpX.set(...p):_cpX.set(0,0,0,0);}},uCpDz:{get value(){const d=cpDoor(F);return d?_cpV.set(...d.z):_cpV.set(0,0,0,0);}},uCpDy:{get value(){const d=cpDoor(F);return d?_cpW.set(...d.y):_cpW.set(0,0,0,-99);}},uCpGl:{get value(){return cpGl(F);}},uCpEnv:CP.env,uCpQ:CP.q,uCpLen:{value:F?F.len/2:9},uCpWet:ENV.wet,uCpSnow:ENV.snow,uCpNight:ENV.night});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCpP,vCpN;varying float vCpS;uniform float uCpSeed;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCpP=position;vCpN=normal;vCpS=uCpSeed;\n#ifdef USE_INSTANCING\nvCpS=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.545);\n#endif\n');
    let f=sh.fragmentShader.replace('#include <lights_lambert_pars_fragment>',THREE.ShaderChunk.lights_lambert_pars_fragment)
      .replace('#include <common>','#include <common>\n'+CP.vars).replace('void main() {',CP.defs+'void main() {')
      .replace('float k=texture2D(uMask,vMapUv).r,','float k=smoothstep(.25,.75,texture2D(uMask,vMapUv).r),').replace('T*min(L,1.6)','T*cpFl(L)')
      .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
        '$&\n{vec3 h=normalize(directLight.direction+geometryViewDir);float nh=saturate(dot(geometryNormal,h));\nreflectedLight.directSpecular+=irradiance*(cpS+(1.-cpS)*pow(1.-saturate(dot(geometryViewDir,h)),5.))*(cpA*pow(nh,cpN)+.05*cpK*pow(nh,40.));}')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
cpK=cpG=cpM=cpR=cpD=cpS=cpA=0.;cpN=30.;
if(vMapUv.x<1.5){vec3 a=sampledDiffuseColor.rgb,T=${T};float l=dot(a,vec3(.3,.59,.11)),s=max(a.r,max(a.g,a.b))-min(a.r,min(a.g,a.b)),y=vCpP.y;
${inst?'':'#ifdef USE_INSTANCING\n  y=.35;\n#endif\n'}  cpK=${mask?'smoothstep(.25,.75,texture2D(uMask,vMapUv).r)':'0.'};float o=1.-cpK;
  // glass: the mask's glass flag where the model has one (dark trim above the belt stays trim: pillars, frames, seals), else dark
  // texels above 0.8-0.92 m; never below the belt (the doors' belt line), so never on a wheel (instanced wheels read y .35), a
  // grille, a bonnet vent or a hubcap's dark gaps
  cpG=o*step(uCpBelt-.03,y)*${mask?'(uCpGl>.5?smoothstep(.3,.7,texture2D(uMask,vMapUv).g):smoothstep(.8,.92,y)*(1.-smoothstep(.16,.3,l)))':'smoothstep(.8,.92,y)*(1.-smoothstep(.16,.3,l))'};
  cpR=o*(1.-cpG)*(1.-smoothstep(.07,.2,l))*(1.-smoothstep(.55,.8,y));
  cpM=o*(1.-cpG)*smoothstep(.4,.58,l)*(1.-smoothstep(.06,.14,s))*(1.-smoothstep(.84,.94,l));
  float n=cpV(vCpP.zy*vec2(2.3,7.)+vCpP.x*1.7)*.6+cpV(vCpP.xz*3.1+vCpP.y*5.)*.4;
  // door seams on the side panels' paint, exactly on the cut's planes (front, its slanted top part, rear, bottom; the rear door's rear edge
  // below the belt), and a short dark handle 10 cm under the belt behind each door's rear edge
  if(uCpDz.x!=0.&&abs(vCpP.x)>.3&&abs(normalize(vCpN).x)>.55){vec3 q=vCpP;float zF=uCpDz.x,zT=uCpDz.y,zB=uCpDz.z,zBt=uCpDz.w,y0=uCpDy.x,yb=uCpDy.y,y1=uCpDy.z,zR=uCpDy.w,
      a=(zF-zT)/(y1-yb),p=(zBt-zB)/(y1-y0),ef=max(q.z-zF,a*(q.y-yb)+q.z+.05-zF),er=zB+p*(q.y-y0)-q.z,eb=y0-q.y,et=q.y-y1,
      w=.0035+.7*length(fwidth(q)),in1=step(max(max(ef,er),max(eb,et)),w),sm=in1*(1.-smoothstep(w*.5,w,min(min(abs(ef),abs(er)),abs(eb))));
    float hz=zB+p*(q.y-y0);sm=max(sm,step(.04,q.z-hz)*step(q.z-hz,.16)*step(yb-.125,q.y)*step(q.y,yb-.095));
    if(zR>-90.){float er2=zR-q.z,ef2=q.z-hz;sm=max(sm,step(q.y,yb)*step(y0-w,q.y)*(1.-smoothstep(w*.5,w,abs(er2)))*step(ef2,w)*step(-1.2,ef2));
      sm=max(sm,step(.04,q.z-zR)*step(q.z-zR,.16)*step(yb-.125,q.y)*step(q.y,yb-.095));
      sm=max(sm,step(q.y,y0+w)*step(y0-w,q.y)*step(zR,q.z)*step(q.z,hz));}
    diffuseColor.rgb*=1.-.72*sm*cpK;}
  // number plates (cars.js's Lithuanian layout, 52 x 11 cm in a black rim: the blue band, three letters, a gap, three digits),
  // laid on the end's own surface from the front (uCpPl.xy: centre height, innermost z) and the rear (zw); letters from the car
  if(abs(vCpP.x)<.268){float d=sign(vCpP.z),py=d>0.?uCpPl.x:uCpPl.z,pz=d>0.?uCpPl.y:uCpPl.w;vec3 q=vCpP;
    if(py>0.&&abs(q.y-py)<.059&&q.z*d>pz*d-.02&&abs(normalize(vCpN).z)>.4){float x=q.x*d,y=q.y-py+.055;vec3 c=vec3(.92,.92,.9);
      if(abs(x)>.26||y<0.||y>.11)c=vec3(.03);else if(x<-.22)c=vec3(.02,.12,.5);
      else{float i=floor((x+.2)/.064),fx=(x+.2-i*.064)/.045;
        if(i>=0.&&i<7.&&i!=3.&&fx<1.&&y>.02&&y<.09){float h=fract(sin((i+1.)*91.7+vCpS*1e3)*43758.5),gl=i<3.?floor(h*26.):26.+floor(h*10.);
          c=mix(c,vec3(.02),texture2D(uCpGly,vec2((gl+fx)/36.,(.09-y)/.07)).a);}}
      diffuseColor.rgb=c;cpK=cpG=cpM=cpR=0.;}}
  cpD=(.4+.45*max(uCpWet,uCpSnow))*(.35+.65*fract(sin(dot(T,vec3(12.99,78.23,37.72)))*43758.5))*((1.-smoothstep(.12,.6,y+.3*n-.15))*(.5+.5*n)+.1*n)*(1.-.7*cpG);
  diffuseColor.rgb=min(diffuseColor.rgb,vec3(1.-.2*cpK))*(1.-.3*cpR-.5*cpM-.4*cpG);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.28,.26),.8*cpD);
  cpS=.05*cpK+.06*cpG+.6*cpM+.025*(1.-cpK-cpG-cpM);cpA=(3.*(cpK+cpG)+1.5*cpM+.3*max(0.,1.-cpK-cpG-cpM-cpR))*(1.-.9*cpD);cpN=mix(mix(40.,2000.,cpK+cpG),90.,cpM);
  ${inst?'':`float e=step(uCpLen-.75,abs(vCpP.z))*step(.25,abs(vCpP.x))*step(.25,y)*step(y,1.1)*o;
  totalEmissiveRadiance+=e*smoothstep(.2,.5,uCpNight)*(step(vCpP.z,0.)*smoothstep(.2,.4,a.r-max(a.g,a.b))*a*1.2+step(0.,vCpP.z)*smoothstep(.55,.75,l)*(1.-smoothstep(.08,.16,s))*vec3(.6,.57,.5));`}}`)
      .replace('#include <envmap_fragment>',`if(vMapUv.x<1.5){float c=saturate(dot(normal,geometryViewDir)),f=pow(1.-c,5.),g=pow(1.-c,3.);
  vec3 rw=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix),e=cpEnv(rw);
  // glass: two soft light streaks across the reflection, fixed to the reflected direction so they slide over the glass as the
  // car or the camera moves (a uniform sky read as a flat pane)
  e+=cpG*vec3(.85,.9,1.)*(.35*pow(max(0.,1.-abs(fract(rw.y*1.7+rw.x*.55+rw.z*.35)-.5)*7.),3.)+.15*pow(max(0.,1.-abs(fract(rw.y*3.1-rw.x*.4+.3)-.5)*9.),3.));
  float F=(cpK*(.08+.75*g)+cpG*(.14+.8*g)+cpM*(.35+.45*f)+max(0.,1.-cpK-cpG-cpM-cpR)*(.02+.3*f)+cpR*.03*f)*(1.-.85*cpD)*(1.+.25*uCpWet);
  outgoingLight=outgoingLight*(1.-.45*F)+e*F*mix(vec3(1.),sampledDiffuseColor.rgb*sampledDiffuseColor.rgb*2.,cpM)+reflectedLight.directSpecular;}
#include <envmap_fragment>`);
    // carlook's spec line and reflection stay in the text but do nothing
    if(f.includes('clS=.35*clK'))f=f.replace('#include <lights_lambert_fragment>','clS=0.;clK=0.;clG=0.;\n#include <lights_lambert_fragment>');
    sh.fragmentShader=f;};
  // cars4's hand-set keys stay: every material holding them is patched here, so the text per key is still one
  m.needsUpdate=true;return m;
}
{const paint=cars4Paint,byTex=new Map();
  const fleet=()=>[...Object.values(CARS4.models),...Object.values(CARS4.extra),...(CARS4.police?[CARS4.police]:[])];
  cars4Paint=function(tex,mask,base,inst){if(!byTex.size)for(const F of fleet())byTex.set(F.tex,F);return cpPatch(paint.apply(this,arguments),mask,inst,byTex.get(tex));};
  if(CARS4.on)for(const F of fleet()){cpPatch(F.mat,F.mask,false,F);
    for(const t of[F.tex,F.mask])if(t){t.anisotropy=PHONE?4:16;if(t.image)t.needsUpdate=true;}}}
// the night glow quads (and the braking tail) reach the bloom threshold: x2.5 in linear, as look2 does for emissive
{const lo=CARS2_LAMP.onBeforeCompile;CARS2_LAMP.onBeforeCompile=function(sh){lo.call(this,sh);
  sh.fragmentShader=sh.fragmentShader.replace('diffuseColor.rgb*=mix(vec3(uHead),uTail,vTail);','$&diffuseColor.rgb*=1.5;');};}
