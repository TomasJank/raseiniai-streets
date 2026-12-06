// ---------- weather2: snow that lies and melts, tyre ruts and footprints, rain rings ----------
// ENV.snow is now the lying cover (0..1) that every snow shader shows; it builds up from ENV.fall, the falling intensity
// (what updateEnv used to put in ENV.snow), and melts with weather.temp. Roofs take ENV.roof, a thicker cover.
ENV.fall={value:0};ENV.roof={value:0};
const W2={cover:0};
// pace of the clock and the weather, real minutes unless named otherwise. The light phases are updateEnv's day curve:
// day 07:30-18:30, dusk 18:30-21:00, night 21:00-05:00, dawn 05:00-07:30; the sun keeps its path, only the clock's speed changes.
const PACE={day:45,dusk:4,night:9,dawn:4,
  start:9.5,startClear:15,  // a new game begins at 09:30 (game hour) and stays clear this long
  wx:1/10,                  // the humidity and cloud drift of wxRules runs at this fraction of real time
  ramp:4,                   // rain or snow takes this long to come in or die away fully
  wet:8,dry:12,             // rain or snow, once begun, holds at least `wet`; clear holds at least `dry` after it stops
  white:4,thaw:10};         // heavy snow whitens the town in `white`; at +5 C the cover is gone in `thaw` (rain melts like 2 C more)
const todSec=t=>60*(t>=7.5&&t<18.5?PACE.day/11:t>=18.5&&t<21?PACE.dusk/2.5:t>=21||t<5?PACE.night/8:PACE.dawn/2.5);
// ruts and footprints: 256x256 texels of 0.5 m, addressed by world position mod 128 m; only the window around the player is valid
const W2T={d:new Uint8Array(65536),i:null,j:null,dec:0,dirty:false,c:{value:new THREE.Vector2(1e6,1e6)},u:{value:null}};
{const t=W2T.u.value=new THREE.DataTexture(W2T.d,256,256,THREE.RedFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;}
const W2_GLSL=`
float w2H(vec2 c){return fract(52.9829189*fract(dot(c,vec2(.06711056,.00583715))));}
vec3 w2Rings(vec2 p,float t,float dens){
  vec2 u=p/.8,i0=floor(u);vec3 r=vec3(0.);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 c=i0+vec2(i,j);float tt=t*.8+w2H(c+vec2(13.,29.)),ph=fract(tt);c+=floor(tt)*vec2(7.,3.);
    if(w2H(c+vec2(5.,9.))>dens)continue;
    vec2 q=u-(i0+vec2(i,j)+.2+.6*vec2(w2H(c),w2H(c+vec2(37.,11.))));float l=length(q),s=(l-ph*.7)/.06;
    if(abs(s)<1.){float a=(1.-ph)*(1.-ph);r+=vec3(q/max(l,1e-3)*sin(s*3.1416)*a,cos(s*1.5708)*a);}}
  return r;}`;
// needs uSnow, uTrk, uTrC; pt is the caller's low-frequency noise (0..1), k how readily the surface takes snow, top its whiteness
const W2_SNOW=`
float w2Rut(vec2 p){vec2 q=abs(p-uTrC);return max(q.x,q.y)<63.?texture2D(uTrk,p/128.).r:0.;}
vec3 w2Snow(vec3 c,vec2 p,float k,float pt,float top){float rut=w2Rut(p),a=smoothstep(pt*.7,pt*.7+.3,uSnow*k)*(1.-.8*rut);
  return mix(c*(1.-.3*rut*uSnow),vec3(.92,.93,.95),a*top);}`;
{const o=waterMat.onBeforeCompile;
  w4PondMat.onBeforeCompile=waterMat.onBeforeCompile=function(sh){o(sh);
    Object.assign(sh.uniforms,{uW2Wet:ENV.wet});
    const rep=(k,a,b)=>{if(!sh[k].includes(a))throw new Error('weather2: water anchor missing: '+a);sh[k]=sh[k].replace(a,b);};
    rep('fragmentShader','#include <common>','#include <common>\nuniform float uW2Wet;'+W2_GLSL);
    rep('fragmentShader','vec3 n=normalize(vec3(-g.x,eps,-g.z)),l=uW4Sun;',`vec3 n=normalize(vec3(-g.x,eps,-g.z)),l=uW4Sun;
      #ifndef W2_LITE
      if(uW2Wet>.01&&d<35.){vec3 rr=w2Rings(p,uW4T,uW2Wet*uW2Wet);n=normalize(n+vec3(rr.x,0.,rr.y)*.5*(1.-d/35.));}
      #endif`);
    if(PHONE)sh.fragmentShader='#define W2_LITE\n'+sh.fragmentShader;};
}
// ground: patchy cover (thin on asphalt, thick on grass and soil), ruts through it, puddles and rain rings on wet paving
{const gs=grainShader;grainShader=function(sh){
  gs(sh);Object.assign(sh.uniforms,{uTrk:W2T.u,uTrC:W2T.c,uW2T:ENV.t});
  const rep=(a,b)=>{if(!sh.fragmentShader.includes(a))throw new Error('weather2: ground anchor missing: '+a);sh.fragmentShader=sh.fragmentShader.replace(a,b);};
  rep('uniform float uWet,uSnow;','uniform float uWet,uSnow,uW2T;uniform sampler2D uTrk;uniform vec2 uTrC;'+W2_GLSL+W2_SNOW);
  rep('uWet*.3+uSnow','uWet*.3');
  rep('diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.93,.95),uSnow*(sat<.09?.5:.85));',`
    #ifndef W2_LITE
    if(uWet>.01){float pm=smoothstep(.58,.7,gn(vWXZ*.11+3.7))*step(sat,.09),dd=distance(vWXZ,cameraPosition.xz);diffuseColor.rgb*=1.-.22*pm*uWet;
      if(dd<30.)diffuseColor.rgb+=w2Rings(vWXZ,uW2T,uWet*uWet).z*(.04+.1*pm)*uWet*(1.-dd/30.);}
    #endif
    if(uSnow>0.){float L=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      diffuseColor.rgb=w2Snow(diffuseColor.rgb,vWXZ,sat<.09?(L<.49?.75:.95):1.25,.6*gn(vWXZ*.043+1.3)+.4*gn(vWXZ*.19+7.1),sat<.09?.85:.92);}`);
  if(PHONE)sh.fragmentShader='#define W2_LITE\n'+sh.fragmentShader;
};}
// the hand-made squares (lmsquare) are mapped sheets outside grainShader: the same cover and ruts
function w2Sheet(sh){
  Object.assign(sh.uniforms,{uSnow:ENV.snow,uTrk:W2T.u,uTrC:W2T.c});
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vW2;').replace('#include <project_vertex>','#include <project_vertex>\nvW2=(modelMatrix*vec4(transformed,1.)).xz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vW2;uniform float uSnow;uniform sampler2D uTrk;uniform vec2 uTrC;'+W2_GLSL+W2_SNOW+`
float w2N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(w2H(i),w2H(i+vec2(1,0)),f.x),mix(w2H(i+vec2(0,1)),w2H(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <map_fragment>','#include <map_fragment>\nif(uSnow>0.)diffuseColor.rgb=w2Snow(diffuseColor.rgb,vW2,.95,.6*w2N(vW2*.043+1.3)+.4*w2N(vW2*.19+7.1),.85);');
}
{const d=lmsDrape;lmsDrape=function(){const m=d.apply(this,arguments);if(m)m.material.onBeforeCompile=w2Sheet;return m;};}
// bilinear splat: a diagonal track stays a line instead of a staircase of texels
function w2Stamp(x,z,v){
  const u=x*2-.5,w=z*2-.5,i=Math.floor(u),j=Math.floor(w),fu=u-i,fw=w-j,D=W2T.d;if(Math.abs(i-W2T.i)>126||Math.abs(j-W2T.j)>126)return;
  for(const[a,b,k]of[[0,0,(1-fu)*(1-fw)],[1,0,fu*(1-fw)],[0,1,(1-fu)*fw],[1,1,fu*fw]]){const n=((j+b)&255)*256+((i+a)&255),q=Math.min(255,v*k*2.2)|0;if(D[n]<q){D[n]=q;W2T.dirty=true;}}
}
// moving the window clears the rows and columns that wrap round into it
function w2Recentre(x,z){
  const i=Math.floor(x*2),j=Math.floor(z*2),D=W2T.d;
  if(W2T.i===null||Math.abs(i-W2T.i)>255||Math.abs(j-W2T.j)>255){D.fill(0);W2T.i=i;W2T.j=j;}
  for(;W2T.i<i;W2T.i++){const c=(W2T.i+128)&255;for(let r=0;r<256;r++)D[r*256+c]=0;}
  for(;W2T.i>i;W2T.i--){const c=(W2T.i-129)&255;for(let r=0;r<256;r++)D[r*256+c]=0;}
  for(;W2T.j<j;W2T.j++){const r=(W2T.j+128)&255;D.fill(0,r*256,r*256+256);}
  for(;W2T.j>j;W2T.j--){const r=(W2T.j-129)&255;D.fill(0,r*256,r*256+256);}
  W2T.c.value.set(i/2,j/2);
}
function w2Wheels(c){
  const fx=Math.sin(c.h),fz=Math.cos(c.h),L=c.w2||(c.w2=[]);
  for(let k=0;k<4;k++){const a=k<2?1.25:-1.25,o=k&1?.75:-.75,x=c.x+fx*a+fz*o,z=c.z+fz*a-fx*o,p=L[k];
    if(p){const d=Math.hypot(x-p[0],z-p[1]);if(d<.3)continue;if(d<6)for(let s=.35;s<d;s+=.35)w2Stamp(p[0]+(x-p[0])*s/d,p[1]+(z-p[1])*s/d,230);}
    w2Stamp(x,z,230);L[k]=[x,z];}
}
function w2Feet(p){const q=p.w2f;if(q&&Math.hypot(p.x-q[0],p.z-q[1])<.7)return;p.w2f=[p.x,p.z];if(q)w2Stamp(p.x,p.z,150);}
function w2Env(dt){
  const T=weather.temp??MONTH_T[new Date().getMonth()],fall=ENV.fall.value=ENV.snow.value;
  W2.cover=clamp(W2.cover+dt*(fall/PACE.white-(Math.max(0,T)+2*ENV.wet.value)/5/PACE.thaw)/60,0,1);
  ENV.snow.value=W2.cover;ENV.roof.value=Math.min(1,W2.cover*1.6);
  if(!dt||!world)return;
  const px=player.x,pz=player.z;w2Recentre(px,pz);
  for(const c of world.cars)if(!c.sunk&&(c.x-px)**2+(c.z-pz)**2<3600)w2Wheels(c);
  if(player.mode==='foot')w2Feet(player);
  for(const p of peds)if(p.mode!=='hide'&&(p.x-px)**2+(p.z-pz)**2<3600)w2Feet(p);
  // ruts fade over about two minutes; falling snow fills them faster
  if((W2T.dec+=dt)>.5){W2T.dec=0;const k=1+Math.round(6*fall),D=W2T.d;for(let n=0;n<65536;n++)if(D[n]){D[n]=D[n]>k?D[n]-k:0;W2T.dirty=true;}}
  if(W2T.dirty){W2T.u.value.needsUpdate=true;W2T.dirty=false;}
}
{const u=updateEnv;updateEnv=function(dt){u(dt);w2Env(dt);};}
