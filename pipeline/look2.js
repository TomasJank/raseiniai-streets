// ---------- look2: sRGB output with a neutral tone curve, night windows by the hour, bloom at night, fog coloured by the sky ----------
// The palette is authored as display values (ColorManagement stays off). Every material turns its colour to linear right
// before lighting (unlit ones at output), lights and sky go linear, and the frame is tone mapped and encoded once. With no
// tone curve a single light gives the old pixel back; what changes is how lights add up and how highlights roll off.
const LK=Object.assign({tone:'neutral',exposure:.88,sat:1.1,bloom:!PHONE,strength:.25},window.__LOOK2||{});
// plain {x,y,z} objects, not Colors: UniformsUtils.clone copies Colors per material but shares plain objects, so one
// write here reaches every material's uniform
const LKU={g0:{x:0,y:0,z:0},g1:{x:0,y:0,z:0},g2:{x:0,y:0,z:0},sun:{x:0,y:1,z:0},sunc:{x:0,y:0,z:0},p:{x:0,y:0,z:0},q:{x:1,y:0,z:0}};
const LK_U={lkG0:{value:LKU.g0},lkG1:{value:LKU.g1},lkG2:{value:LKU.g2},lkSun:{value:LKU.sun},lkSunC:{value:LKU.sunc},lkP:{value:LKU.p},lkQ:{value:LKU.q}};
// lkP: x share of windows lit, y seconds, z ground height under the camera; lkQ.x saturation before the tone curve
const LK_GLSL=`
uniform vec3 lkG0,lkG1,lkG2,lkSun,lkSunC,lkP;
vec3 lk2(vec3 c){c=max(c,vec3(0.));return mix(pow(c*.9478673+.0521327,vec3(2.4)),c*.0773994,vec3(lessThanEqual(c,vec3(.04045))));}
vec3 lkSky(vec3 d){float t=.6*(1.-clamp(d.y/.45,0.,1.));vec3 g=t<.55?mix(lkG0,lkG1,t/.55):mix(lkG1,lkG2,(t-.55)/.45);
  float k=1.5625-1.5*dot(d,lkSun);return g+lkSunC*(.0348/(k*sqrt(k)));}
float lkH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 lkWin(float h){
  float t=fract(h*31.7);vec3 c=t<.45?vec3(1.,.62,.28):t<.7?vec3(1.,.5,.18):t<.9?vec3(1.,.8,.55):vec3(.78,.85,1.);
  if(fract(h*53.7)<.07)c=vec3(.45,.58,1.)*(.5+.5*lkH(vec2(floor(lkP.y*6.),h)));
  return c*(.7+.45*fract(h*11.3))*step(fract(h*7.31),lkP.x);}
`;
if(LK.tone){
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping={agx:THREE.AgXToneMapping,neutral:THREE.NeutralToneMapping}[LK.tone]||THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=LK.exposure;
  const SC=THREE.ShaderChunk,lin='diffuseColor.rgb=lk2(diffuseColor.rgb);totalEmissiveRadiance=2.5*lk2(totalEmissiveRadiance);\n#define LK_LIT\n';
  for(const k in THREE.ShaderLib)Object.assign(THREE.ShaderLib[k].uniforms,LK_U);
  Object.assign(THREE.UniformsLib.fog,LK_U);
  SC.common+=LK_GLSL;
  for(const k of ['lights_lambert_fragment','lights_phong_fragment','lights_toon_fragment','lights_physical_fragment'])SC[k]=lin+SC[k];
  SC.lights_phong_fragment+='material.specularColor=lk2(material.specularColor);\n';
    const grade='{vec3 c=gl_FragColor.rgb;gl_FragColor.rgb=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,lkQ.x),0.);}';
  SC.tonemapping_pars_fragment+='\nuniform vec3 lkQ;\n';
  SC.tonemapping_fragment='#if defined( TONE_MAPPING )\n'+grade+'\n#endif\n'+SC.tonemapping_fragment;
  // fog moves before the tone curve (three applies it after), takes the sky's colour in the view direction plus the sun's
  // forward scatter, and thins with height above the ground under the camera
  SC.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vLkV;\n#endif\n';
  SC.fog_vertex='#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vLkV=mvPosition.xyz*mat3(viewMatrix);\n#endif\n';
  SC.fog_pars_fragment=SC.fog_pars_fragment.replace('varying float vFogDepth;','varying float vFogDepth;varying vec3 vLkV;');
  SC.fog_fragment='';
  SC.opaque_fragment=`#ifndef LK_LIT
outgoingLight=lk2(outgoingLight);
#endif
#ifdef USE_FOG
{float d=length(vLkV);vec3 v=vLkV/max(d,1e-3);
  float ya=max(cameraPosition.y+vLkV.y-lkP.z,0.),yb=max(cameraPosition.y-lkP.z,0.),dy=yb-ya,ea=exp(-ya/90.),eb=exp(-yb/90.),md=abs(dy)>1.?(ea-eb)*90./dy:ea;
#ifdef FOG_EXP2
  float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*md*md);
#else
  // eased in (x^1.5) so a shore 200-300 m away keeps its colours under a light haze
  float fq=smoothstep(fogNear,fogFar,vFogDepth*md),fogFactor=max(fq*sqrt(fq),smoothstep(fogFar*.85,fogFar,vFogDepth));
#endif
  outgoingLight=mix(outgoingLight,lkSky(v),fogFactor);}
#endif
`+SC.opaque_fragment;
  scene.background.colorSpace=THREE.SRGBColorSpace;scene.background.needsUpdate=true;
  for(const f of [w3Fx,waterFx])f.wc.value.convertSRGBToLinear();
  // the building glass mirrors a fixed display-valued sky, and the window glow is replaced by one that follows the hour
  const hs0=hsShader;
  hsShader=function(sh){hs0(sh);sh.fragmentShader=sh.fragmentShader.replace('outgoingLight=mix(outgoingLight,sk,','outgoingLight=mix(outgoingLight,lk2(sk),')
    .replace('totalEmissiveRadiance+=vec3(1.,.74,.42)*uNight*step(.42,hh)*(.5+.5*hh);','totalEmissiveRadiance+=lkWin(hh)*uNight;');};
  // shop fronts: one instance is a whole frontage, so each 3 m bay gets its own hash
  const fd0=fdMat;
  fdMat=function(glow){const m=fd0(glow);if(!glow)return m;const o=m.onBeforeCompile;
    m.onBeforeCompile=sh=>{o(sh);
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLkI;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLkI=vec3(instanceMatrix[3].xz,(position.x+.5)*length(instanceMatrix[0].xyz));');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLkI;')
        .replace('vec3(1.,.78,.5)*uNight*.5*step(','lkWin(lkH(vLkI.xy*.37+floor(vLkI.z/3.)))*uNight*.8*step(');};
    return m;};
}
// share of windows lit by the hour: on one by one through the evening, most out after midnight, a few again before work
const LK_WIN=[[0,.3],[3,.1],[5,.1],[6.5,.3],[8,.08],[10,0],[16,0],[17,.12],[18,.35],[21,.6],[23,.45],[24,.3]];
function lkShare(t){for(let i=1;i<LK_WIN.length;i++){const [a,p]=LK_WIN[i-1],[b,q]=LK_WIN[i];if(t<=b)return p+(q-p)*(t-a)/(b-a);}return .3;}
const _lkc=new THREE.Color();
const lkEnv0=updateEnv;
updateEnv=function(dt){lkEnv0(dt);if(!LK.tone)return;
  const w=weather.kind==='clear'?0:weather.amt,night=ENV.night.value,el=gfxSunEl(),az=Math.atan2(105,65),e=Math.max(el,0)*Math.PI/180;
  for(const c of [sun.color,hemi.color,hemi.groundColor,ENV.sky.value])c.convertSRGBToLinear();
  // in linear the blue sky fill and the orange sun overpower each other: both are pulled toward grey
  for(const [c,k] of [[hemi.color,.65-.4*ENV.snow.value],[sun.color,.35*(1-night)]]){const l=.2126*c.r+.7152*c.g+.0722*c.b;c.lerp(_lkc.setScalar(l),k);}
  hemi.intensity*=1.4;
  [LKU.g0,LKU.g1,LKU.g2].forEach((g,i)=>{_lkc.copy(_sk[i]).convertSRGBToLinear();g.x=_lkc.r;g.y=_lkc.g;g.z=_lkc.b;});
  LKU.sun.x=Math.sin(az)*Math.cos(e);LKU.sun.y=Math.sin(e);LKU.sun.z=Math.cos(az)*Math.cos(e);
  const k=.22*smooth(-6,4,el)*(1-.7*smooth(10,35,el))*(1-.85*w);LKU.sunc.x=sun.color.r*k;LKU.sunc.y=sun.color.g*k;LKU.sunc.z=sun.color.b*k;
  LKU.p.x=lkShare(tod);LKU.p.y=ENV.t.value;LKU.p.z=GY(camera.position.x,camera.position.z);
  renderer.toneMappingExposure=LK.exposure*(1+.1*night);LKU.q.x=LK.sat-.4*night;
  beamM.opacity*=.5;
  // the lamp pools are added light: scaled in display values before the shader linearises them, as the old pipeline added
  // them, and paler, or their dim edge reads as brown on the dark road
  if(poolM.opacity>0){poolM.color.setHex(0xffe8c8).multiplyScalar(poolM.opacity);poolM.opacity=1;}
  LK.night=night;
};
// headlight spots were tuned against display-space walls; in linear they wash the road out
if(LK.tone){const ls0=lampsSet;lampsSet=function(c,lit,brake,rev){ls0(c,lit,brake,rev);for(const l of c.lamps.sl)l.intensity*=.4;};}
let LKBloom=null;
if(LK.tone&&LK.bloom)import('three/addons/postprocessing/UnrealBloomPass.js').then(m=>{LKBloom=m.UnrealBloomPass;}).catch(()=>{});
// sky cube and composer arrive asynchronously from gfx: the sky shader learns the linear gradient once it exists, and the
// bloom goes in before OutputPass. Bloom used to come out black: it adds onto the pass input, and the multisampled target
// is invalidated after each resolve, so the second composer target is made single-sampled (GTAO writes into it, bloom reads it)
function lkPost(){
  const S=gfxState,K=S.sky;
  if(K&&!K.lk){K.lk=1;const m=K.s.material,o=m.onBeforeCompile;
    m.onBeforeCompile=sh=>{o(sh);Object.assign(sh.uniforms,LK_U);
      sh.fragmentShader=LK_GLSL+sh.fragmentShader.replace('gl_FragColor.rgb=mix(gr,sk,uMix);','vec3 lkD=normalize(vWorldPosition-cameraPosition);vec3 lkS=lk2(sk);lkS=vec3(.74,.78,.88)*max(mix(vec3(dot(lkS,vec3(.2126,.7152,.0722))),lkS,1.15),0.);gl_FragColor.rgb=mix(lkSky(lkD),lkS,uMix*smoothstep(0.,.25,lkD.y));');};
    m.needsUpdate=true;K.t=-9;}
  const c=S.comp;if(!c)return;
  if(!c.lk){c.lk=1;const op=c.passes.find(p=>p.isOutputPass);
    if(op){op.material.fragmentShader=op.material.fragmentShader.replace(/gl_FragColor = texture2D\( tDiffuse, vUv \);/,
      '$&\n{vec3 c=gl_FragColor.rgb;gl_FragColor.rgb=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,lkQ.x),0.);}');
      op.material.uniforms.lkQ={value:LKU.q};op.material.needsUpdate=true;}}
  if(LKBloom&&!c.lkb){const sz=renderer.getSize(new THREE.Vector2()),b=c.lkb=new LKBloom(sz.multiplyScalar(.5),LK.strength,.4,1);
    const ss=b.setSize.bind(b);b.setSize=(w,h)=>ss(w/2,h/2);
    // the coarse mips spread lit windows over the whole frame (a brown night sky): only the fine ones are kept
    b.radius=0;b.compositeMaterial.uniforms.bloomFactors.value=[1,.55,.2,.05,0];
    c.renderTarget2.samples=0;c.renderTarget2.dispose();c.insertPass(b,c.passes.findIndex(p=>p.isOutputPass));}
  if(c.lkb){const n=smooth(.25,.75,LK.night||0);c.lkb.strength=LK.strength*n;
    c.lkb.enabled=LK.bloom&&n>.01&&GFX.ao&&!!S.gtao&&!(typeof PERF!=='undefined'&&PERF.level>=2);}
}
if(LK.tone){const r0=gfxRender;gfxRender=function(){lkPost();r0();};}
