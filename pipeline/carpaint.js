// ---------- carpaint: clear-coat paint, glass, chrome, rubber, lamp lenses and road dirt on the cars4 fleet ----------
// Same Lambert programs and draw calls as before; carlook's shading is switched off and replaced. Each texel is classed by
// the paint mask (sharpened, the masks are 128-256 px over the body) and its own colour: paint, glass (dark, above the belt),
// bright neutral trim (metal), dark rubber and plastic, and lamp lenses at the ends. Reflections: the sky cube gfx renders
// above a darker skyline band and the ground, by Schlick Fresnel; a sharp sun glint; paint albedo capped so white keeps
// its shading. Cheap path (phones, perf level >= 3, no sky cube): the sky from the hemisphere light instead of the cube.
const _cpV=new THREE.Vector4(),_cpW=new THREE.Vector4(),CP={q:{get value(){return!PHONE&&PERF.level<3&&gfxState.sky?1:0;}},env:{get value(){return gfxState.sky?gfxState.sky.rt.texture:null;}},
  vars:'varying vec3 vCpP,vCpN;uniform samplerCube uCpEnv;uniform float uCpQ,uCpLen,uCpWet,uCpSnow,uCpNight,uCpGl,uCpBelt;uniform vec4 uCpDz,uCpDy;float cpK,cpG,cpM,cpR,cpD,cpS,cpN,cpA;',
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
function cpPatch(m,mask,inst,F){
  if(!m||m.userData.cp)return m;m.userData.cp=true;
  const ob=m.onBeforeCompile,T=mask?inst?'vColor.rgb':'uPaint':'vec3(1.)';
  m.onBeforeCompile=function(sh){ob.call(this,sh);
    Object.assign(sh.uniforms,{uCpBelt:{get value(){const M=F&&F.M;return M?(DOOR_TUNE[M.key]||[])[4]||DOOR_DEF.b*M.dims[2]:0;}},uCpDz:{get value(){const d=cpDoor(F);return d?_cpV.set(...d.z):_cpV.set(0,0,0,0);}},uCpDy:{get value(){const d=cpDoor(F);return d?_cpW.set(...d.y):_cpW.set(0,0,0,-99);}},uCpGl:{get value(){return cpGl(F);}},uCpEnv:CP.env,uCpQ:CP.q,uCpLen:{value:F?F.len/2:9},uCpWet:ENV.wet,uCpSnow:ENV.snow,uCpNight:ENV.night});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCpP,vCpN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCpP=position;vCpN=normal;');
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
