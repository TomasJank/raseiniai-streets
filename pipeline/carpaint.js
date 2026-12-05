// ---------- carpaint: clear-coat paint, glass, chrome, rubber, lamp lenses and road dirt on the cars4 fleet ----------
// Same Lambert programs and draw calls as before; carlook's shading is switched off and replaced. Each texel is classed by
// the paint mask (sharpened, the masks are 128-256 px over the body) and its own colour: paint, glass (dark, above the belt),
// bright neutral trim (metal), dark rubber and plastic, and lamp lenses at the ends. Reflections: the sky cube gfx renders
// above a darker skyline band and the ground, by Schlick Fresnel; a sharp sun glint; paint albedo capped so white keeps
// its shading. Cheap path (phones, perf level >= 3, no sky cube): the sky from the hemisphere light instead of the cube.
const CP={gly:{value:cpGlyphs()},q:{get value(){return!PHONE&&PERF.level<3&&gfxState.sky?1:0;}},env:{get value(){return gfxState.sky?gfxState.sky.rt.texture:null;}},
  vars:'varying vec3 vCpP,vCpN;uniform samplerCube uCpEnv;uniform float uCpQ,uCpLen,uCpWet,uCpSnow,uCpNight,uCpGl,uCpBelt;uniform vec4 uCpPl;uniform sampler2D uCpGly;flat varying float vCpS,vCpI;float cpK,cpG,cpM,cpR,cpD,cpS,cpN,cpA;',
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
// number plates: three letters and three digits in one canvas, each glyph a 48 x 72 cell (the 26 letters, then 0-9)
function cpGlyphs(){const c=document.createElement('canvas');c.width=36*48;c.height=72;const x=c.getContext('2d');x.font='bold 92px Arial, Helvetica, sans-serif';
  x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].forEach((g,i)=>{x.save();x.translate(i*48+24,40);x.scale(Math.min(.7,44/x.measureText(g).width),1);x.fillText(g,0,0);x.restore();});
  const t=new THREE.CanvasTexture(c);t.flipY=false;t.anisotropy=4;return t;}
function cpPatch(m,mask,inst,F){
  if(!m||m.userData.cp)return m;m.userData.cp=true;
  const ob=m.onBeforeCompile,T=mask?inst?'vColor.rgb':'uPaint':'vec3(1.)';
  m.onBeforeCompile=function(sh){ob.call(this,sh);
    Object.assign(sh.uniforms,{uCpBelt:{get value(){const M=F&&F.M;return M?(DOOR_TUNE[M.key]||[])[4]||DOOR_DEF.b*M.dims[2]:0;}},uCpGly:CP.gly,uCpAt:{get value(){return m.userData.at||(m.userData.at=new THREE.Vector2());}},uCpPl:{value:new THREE.Vector4(...(F&&F.M.plate||[0,0,0,0]))},uCpGl:{get value(){return cpGl(F);}},uCpEnv:CP.env,uCpQ:CP.q,uCpLen:{value:F?F.len/2:9},uCpWet:ENV.wet,uCpSnow:ENV.snow,uCpNight:ENV.night});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCpP,vCpN;flat varying float vCpS,vCpI;uniform vec2 uCpAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCpP=position;vCpN=normal;vec2 cpAt=uCpAt;vCpI=0.;\n#ifdef USE_INSTANCING\ncpAt=instanceMatrix[3].xz;vCpI=1.;\n#endif\nvCpS=fract(sin(dot(cpAt,vec2(12.9898,78.233)))*43758.545);\n');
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
  // number plates (cars.js's Lithuanian layout, 52 x 11 cm in a black rim: the blue band, three letters, a gap, three digits),
  // laid on the end's own surface from the front (uCpPl.xy: centre height, innermost z; fleet.json plate) and the rear (zw);
  // letters from where the car was put (a parked one's instance, a moving one's newCar spot: the same place when it is taken).
  // The glyphs are sampled with the plate's own gradients: the cells' jumps in uv picked the smallest mip, a box round each letter
  vec2 cpDx=dFdx(vCpP.xy),cpDy=dFdy(vCpP.xy);
  if(abs(vCpP.x)<.268){float d=sign(vCpP.z),py=d>0.?uCpPl.x:uCpPl.z,pz=d>0.?uCpPl.y:uCpPl.w;vec3 q=vCpP;
    if(py>0.&&abs(q.y-py)<.059&&q.z*d>pz*d-.02&&abs(normalize(vCpN).z)>.4){float x=q.x*d,y=q.y-py+.055;vec3 c=vec3(.92,.92,.9);
      if(abs(x)>.26||y<0.||y>.11)c=vec3(.03);else if(x<-.22)c=vec3(.02,.12,.5);
      else{float i=floor((x+.2)/.064),fx=(x+.2-i*.064)/.045;
        if(i>=0.&&i<7.&&i!=3.&&fx<1.&&y>.02&&y<.09){float h=fract(sin((i+1.)*91.7+vCpS*1e3)*43758.5),gl=i<3.?floor(h*26.):26.+floor(h*10.);
          c=mix(c,vec3(.02),textureGrad(uCpGly,vec2((gl+fx)/36.,(.09-y)/.07),vec2(cpDx.x*d/1.62,-cpDx.y/.07),vec2(cpDy.x*d/1.62,-cpDy.y/.07)).a);}}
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
  // glass seen face on (side windows from the chase camera) reflects at least .24: at .14 it went near-black under any sky
  // dimmer than a clear noon (overcast, late afternoon), the windscreen beside it pale
  float F=(cpK*(.08+.75*g)+cpG*max(.14+.8*g,.24)+cpM*(.35+.45*f)+max(0.,1.-cpK-cpG-cpM-cpR)*(.02+.3*f)+cpR*.03*f)*(1.-.85*cpD)*(1.+.25*uCpWet);
  // wheels (the instanced draw; USE_INSTANCING is defined for the vertex shader only) reflect the sky grey: its blue read as blue hubcap gaps
  ${inst?'':'e=mix(e,vec3(dot(e,vec3(.3,.59,.11))),vCpI);'}  outgoingLight=outgoingLight*(1.-.45*F)+e*F*mix(vec3(1.),sampledDiffuseColor.rgb*sampledDiffuseColor.rgb*2.,cpM)+reflectedLight.directSpecular;}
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
