// ---------- water4: Seascape ripples on every pond and river ----------
/*
 * Wave height and shading adapted from "Seascape" by Alexander Alekseev aka TDM - 2014
 * https://www.shadertoy.com/view/Ms2SD1 (as carried by Sketchbook's WaterShader.js)
 * License Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License.
 * Changes: no height-field ray march (normals only, by forward differences at the surface), centimetre wind ripples,
 * river flow, and the game's sky cube as the reflection.
 */
// display (sRGB) values: base is the deep water, glow the light that comes through a ripple facing the sun
const W4_COL={base:'#16292c',glow:'#cce699'};
const W4_BIG=8000,W4_FLOW=.6;
// look2: the shading below was tuned on display values, so with look2 it mixes display values (the linear sky is
// brought back) and the result is linearised once; mixing in linear made the river pale and the dusk sky blotchy on it
const W4L=typeof LK!=='undefined'&&!!LK.tone;
const W4U={uW4T:{value:0},uW4Sun:{value:new THREE.Vector3(0,1,0)},uW4SunC:{value:new THREE.Color()},uW4Amp:{value:.025},uW4Chop:{value:2},uW4Spd:{value:.35},
    uW4Night:{value:0},uW4Px:{value:1e-4},uW4Base:{value:new THREE.Color()},uW4Glow:{value:new THREE.Color()},
    uW4G0:{value:new THREE.Color()},uW4G1:{value:new THREE.Color()},uW4G2:{value:new THREE.Color()},uW4Sky:{value:null},uW4Cube:{value:0}};
{const o=waterMat.onBeforeCompile,OCT=PHONE?2:3,LIN=W4L?'vec3 w4D(vec3 c){return pow(max(c,0.),vec3(1./2.2));}\n#define W4LIN(c) lk2(c)':'#define w4D(c) (c)\n#define W4LIN(c) (c)';
  waterMat.onBeforeCompile=function(sh){o(sh);Object.assign(sh.uniforms,W4U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
      attribute vec2 aFlow;varying vec2 vFlow;varying vec3 vW4P;`)
      .replace('#include <project_vertex>',`#include <project_vertex>
      vW4P=(modelMatrix*vec4(transformed,1.)).xyz;vFlow=aFlow;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 vFlow;varying vec3 vW4P;
      uniform float uW4T,uW4Amp,uW4Chop,uW4Spd,uW4Night,uW4Px,uW4Cube;uniform vec3 uW4Sun,uW4SunC,uW4Base,uW4Glow,uW4G0,uW4G1,uW4G2;
      uniform samplerCube uW4Sky;
      ${LIN}
      const mat2 w4M=mat2(1.6,1.2,-1.2,1.6);
      float w4Hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float w4Noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
        return -1.+2.*mix(mix(w4Hash(i),w4Hash(i+vec2(1.,0.)),u.x),mix(w4Hash(i+vec2(0.,1.)),w4Hash(i+vec2(1.,1.)),u.x),u.y);}
      float w4Oct(vec2 uv,float ch){uv+=w4Noise(uv);vec2 wv=1.-abs(sin(uv)),sw=abs(cos(uv));wv=mix(wv,sw,wv);return pow(1.-pow(wv.x*wv.y,.65),ch);}
      float w4Sea(vec2 uv,float eps){
        float f=.9,a=uW4Amp,ch=uW4Chop,s=f,h=0.,T=uW4T*uW4Spd;uv.x*=.75;
        for(int i=0;i<${OCT};i++){
          // an octave whose wavelength is under the pixel footprint would only shimmer
          float k=1.-smoothstep(.2,.6,eps*s);if(k<=0.)break;
          h+=(w4Oct((uv+T)*f,ch)+w4Oct((uv-T)*f,ch))*a*k;
          uv=w4M*uv;f*=1.9;s*=3.8;a*=.22;ch=mix(ch,1.,.2);}
        return h;}
      vec3 w4Grad(vec2 p,float eps){float h=w4Sea(p,eps);return vec3(w4Sea(p+vec2(eps,0.),eps)-h,h,w4Sea(p+vec2(0.,eps),eps)-h);}
      vec3 w4SkyC(vec3 r){r.y=max(r.y,0.);if(uW4Cube>.5)return textureCube(uW4Sky,r).rgb;
        float t=.6*(1.-clamp(r.y/.45,0.,1.));return t<.55?mix(uW4G0,uW4G1,t/.55):mix(uW4G1,uW4G2,(t-.55)/.45);}`)
      .replace('#include <opaque_fragment>',`{
      vec3 dv=vW4P-cameraPosition;float d=length(dv);vec3 e=dv/d;
      float eps=max(max(.01,d*d*uW4Px),length(fwidth(vW4P.xz)));vec2 p=vW4P.xz;vec3 g;
      // river: the pattern drifts downstream in two phases half a period apart, so it never stretches at a bend
      if(dot(vFlow,vFlow)>1e-4){float ph=fract(uW4T*.25);
        g=mix(w4Grad(p-vFlow*ph*4.,eps),w4Grad(p-vFlow*fract(ph+.5)*4.+17.3,eps),abs(2.*ph-1.));}
      else g=w4Grad(p,eps);
      vec3 n=normalize(vec3(-g.x,eps,-g.z)),l=uW4Sun;
      float fr=pow(1.-max(dot(n,-e),0.),3.);
      vec3 rf=w4D(w4SkyC(reflect(e,n)));
      vec3 rr=(uW4Base+pow(dot(n,l)*.4+.6,80.)*uW4Glow*.12)*(1.-.75*uW4Night);
      vec3 c=mix(rr,rf,fr);
      c+=uW4Glow*(g.y/max(uW4Amp,1e-4)-1.)*.06*max(1.-d*d*.001,0.)*(1.-uW4Night);
      // a glint on ripples finer than a pixel sparkles as the camera moves: the rougher the normal across the pixel (and the
      // farther), the wider and dimmer the highlight, so it stays a soft path
      float gr=max(clamp(length(fwidth(n))*4.,0.,1.),smoothstep(15.,150.,d));
      c+=pow(max(dot(reflect(e,n),l),0.),mix(160.,18.,gr))*2.*mix(1.,.2,gr)*(1.-.6*uW4Night)*uW4SunC;
      outgoingLight=c;}
      outgoingLight=W4LIN(outgoingLight);
      #include <opaque_fragment>`);};
}
// the big ponds keep their own meshes (nature finds them by w4Ponds) but draw like all water; weather2 still patches w4PondMat
const w4PondMat=waterMat;
let w4Ponds=[];
// called right after the merged water mesh is made: the big ponds move to their own flat meshes,
// every other vertex gets the direction its stream flows (along the nearest stream line, ordered downhill end to end; 0 in a pond)
function water4Build(WA,mm,m){
  const area=b=>{const a=r=>{let s=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];s+=p[0]*q[1]-q[0]*p[1];}return Math.abs(s)/2;};return a(b.p)-b.H.reduce((s,r)=>s+a(r),0);};
  const big=new Map(w3Bodies.filter(b=>b.L!=null&&area(b)>=W4_BIG).map(b=>[b,{b,pos:[],col:[],nor:[]}]));
  const seg=new Map(),C=16,key=(x,z)=>Math.floor(x/C)*100000+Math.floor(z/C);
  for(const r of mm.waterLines){const P=r.pts;if(P.length<2)continue;const s=GY(P[0][0],P[0][1])<GY(P[P.length-1][0],P[P.length-1][1])?-1:1,R=r.w/2+2;
    for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,e=[a[0],a[1],b[0],b[1],(b[0]-a[0])/L*s,(b[1]-a[1])/L*s,R];
      for(let x=Math.floor((Math.min(a[0],b[0])-R)/C);x<=Math.floor((Math.max(a[0],b[0])+R)/C);x++)for(let z=Math.floor((Math.min(a[1],b[1])-R)/C);z<=Math.floor((Math.max(a[1],b[1])+R)/C);z++){const k=x*100000+z;(seg.get(k)||seg.set(k,[]).get(k)).push(e);}}}
  const flow=(x,z)=>{if(water3At(x,z))return[0,0];let bd=1e9,f=[0,0];
    for(const e of seg.get(key(x,z))||[]){const dx=e[2]-e[0],dz=e[3]-e[1],t=clamp(((x-e[0])*dx+(z-e[1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-e[0]-dx*t,z-e[1]-dz*t);
      if(d<e[6]&&d<bd){bd=d;f=[e[4]*W4_FLOW,e[5]*W4_FLOW];}}
    return f;};
  const P=WA.pos,pos=[],col=[],nor=[],fl=[];
  for(let j=0;j<P.length;j+=9){const b=w3Body((P[j]+P[j+3]+P[j+6])/3,(P[j+2]+P[j+5]+P[j+8])/3),o=b&&big.get(b);
    if(o&&P[j+1]===b.L&&P[j+4]===b.L&&P[j+7]===b.L){for(let k=0;k<9;k++){o.pos.push(P[j+k]);o.col.push(WA.col[j+k]);o.nor.push(WA.nor[j+k]);}continue;}
    for(let k=0;k<9;k++){pos.push(P[j+k]);col.push(WA.col[j+k]);nor.push(WA.nor[j+k]);}
    for(let k=0;k<9;k+=3)fl.push(...flow(P[j+k],P[j+k+2]));}
  m.geometry.dispose();m.geometry=mkGeo(pos,col,nor);m.geometry.setAttribute('aFlow',new THREE.Float32BufferAttribute(fl,2));
  w4Ponds=[];for(const o of big.values()){if(!o.pos.length)continue;
    const q=new THREE.Mesh(mkGeo(o.pos,o.col,o.nor),waterMat);q.receiveShadow=true;q.userData.L=o.b.L;m.parent.add(q);w4Ponds.push(q);}
}
function w4Frame(){
  const U=W4U,night=ENV.night.value,wet=ENV.wet.value,K=gfxState.sky;
  U.uW4T.value=ENV.t.value;U.uW4Night.value=night;U.uW4Px.value=.1/renderer.domElement.width;
  U.uW4Sun.value.copy(sun.position).sub(sun.target.position).normalize();U.uW4SunC.value.copy(sun.color);if(W4L)U.uW4SunC.value.convertLinearToSRGB();U.uW4SunC.value.multiplyScalar(sun.intensity);
  // calm wind ripples; rain roughens them, night lays them flat
  U.uW4Amp.value=.025*(1+1.6*wet)*(1-.6*night);U.uW4Chop.value=2+1.5*wet;U.uW4Spd.value=.35*(1+wet);
  for(const[k,v]of[['uW4Base','base'],['uW4Glow','glow']])U[k].value.set(W4_COL[v]);
  for(let i=0;i<3;i++){U['uW4G'+i].value.copy(_sk[i]);if(W4L)U['uW4G'+i].value.convertSRGBToLinear();}
  if(K){U.uW4Sky.value=K.rt.texture;U.uW4Cube.value=1;}
}
{const g0=gfxRender;gfxRender=function(){w4Frame();g0();};}
