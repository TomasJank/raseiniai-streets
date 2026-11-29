// ---------- houseshade: contact shadow, weathering and darker glass on the procedural buildings (add_houseshade.py) ----------
// Everything is computed per pixel in the shared building material; no new attribute, texture, mesh or draw call.
// Per-building weathering amount (hash of the wall or roof colour plus a 90 m noise) is worked out per vertex.
// Reads: position, normal, color, uv (vMapUv), sty, tex (vTx) and the facade atlas, so it works on the one merged mesh and on
// spatial chunks that share its material.
//
// Height above the wall foot and depth below the wall top come from three moments of the vertex height. Every wall triangle
// has its corners on two levels (foot and top; a gable: base and apex; a roof face: eave and ridge), so interpolating
// y, y^2 and y^3 across it gives the mean, variance s2 and third central moment k3 of a two-point distribution, from which
// both levels follow: r=k3/s2=(1-2t)d, d=sqrt(r^2+4 s2), height above the low level = (d-r)/2. y is taken relative to the
// camera so the cubes stay small. 1.8% of wall triangles (side walls under single-slope roofs) have three levels and get an
// approximate answer.
const HS={U:{hsQ:{get value(){return typeof PERF!=='undefined'&&PERF.level>=4?0:1;}},hsAO:{get value(){return GFX.ao?1:0;}}},mats:new WeakSet()};
function hsShader(sh){
  if(sh.vertexShader.includes('vHm'))return; // the kit mesh's material runs the merged mesh's hook as well
  Object.assign(sh.uniforms,HS.U);sh.uniforms.hsPart={value:0};
  const rep=(k,a,b)=>{if(sh[k].split(a).length!==2)throw new Error('houseshade: shader anchor missing: '+a);sh[k]=sh[k].replace(a,b);};
  rep('vertexShader','#include <common>','#include <common>\nvarying vec4 vHm;float hsH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'+
    'float hsV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsH(i),hsH(i+vec2(1,0)),f.x),mix(hsH(i+vec2(0,1)),hsH(i+vec2(1,1)),f.x),f.y);}');
  rep('vertexShader','vWN=normalize(mat3(modelMatrix)*normal);','vWN=normalize(mat3(modelMatrix)*normal);{float y=vWP.y-cameraPosition.y,hb=hsH(floor(color.rg*31.)+floor(color.b*31.)*vec2(.37,.71));vHm=vec4(y*y,y*y*y,hb,(.35+.65*hb)*(.5+hsV(vWP.xz*.011+hb*7.)));}');
  rep('fragmentShader','float gM=0.;',`float gM=0.;
varying vec4 vHm;uniform float hsQ,hsAO,hsPart;float hsA=9.,hsB=9.,hsD=0.,hsG=0.;vec3 hsN;
void hsLev(){hsN=normalize(vWN);float m=vWP.y-cameraPosition.y,s2=max(vHm.x-m*m,0.),r=(vHm.y-m*(3.*s2+m*m))/max(s2,1e-6),d=sqrt(r*r+4.*s2);
  hsD=d;hsA=r>0.?2.*s2/(d+r):.5*(d-r);hsB=r>0.?.5*(d+r):2.*s2/max(d-r,1e-6);}`);
  rep('fragmentShader','vec3 tM=texM();','hsLev();vec3 tM=texM();');
  // glass: darker, with the reveal's shadow along the top and left edge (one more atlas read, glass pixels only). Glass coverage is a
  // smooth function of the filtered atlas texel, so pane edges antialias instead of flipping per pixel
  rep('fragmentShader','totalEmissiveRadiance+=vec3(1.,.74,.42)*uNight*step(.42,hh)*(.5+.5*hh);}',`totalEmissiveRadiance+=vec3(1.,.74,.42)*uNight*step(.42,hh)*(.5+.5*hh);}
      hsG=tx.a*smoothstep(.01,.08,tx.b-tx.r);vec2 hgx=dFdx(vMapUv)*sc,hgy=dFdy(vMapUv)*sc;
      if(hsG>.01){float rv=0.;if(hsQ>.5&&length(vWP-cameraPosition)<90.){vec4 t2=textureGrad(map,auv+vec2(-2./2048.,4./512.),hgx,hgy);rv=1.-t2.a*smoothstep(.01,.08,t2.b-t2.r);}
        diffuseColor.rgb=mix(diffuseColor.rgb,tx.rgb*vec3(.58,.64,.72)*(1.-.5*rv),hsG);}`);
  // weathering, before snow covers it: plinth splash band and eave streaks on walls, tint and moss or rust patches on roofs.
  // Unstyled triangles (gables, sheds, churches) take the wall terms at about half strength: a gable's base sits on the wall top,
  // not on the ground, and nothing in the mesh tells the two apart
  rep('fragmentShader','diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.94,.96),uSnow*smoothstep(.55,.85,vUp)*.9);',`float hsW=abs(hsN.y)<.2&&hsD>.3&&hsPart<.5?(vSty>-.5?1.:.45):0.;{
    float hb=vHm.z,w=vHm.w,far=1.-smoothstep(50.,110.,length(vWP-cameraPosition));
    if(hsW>0.){
      float u=dot(vWP.xz,vec2(hsN.z,-hsN.x)),pl=1.-smoothstep(.2,.6,hsA+.18*fn(vec2(u*1.3,3.))),k=w*(1.-hsG)*hsW;
      diffuseColor.rgb*=1.-k*pl*vec3(.26,.28,.31);
      if(hsQ>.5){float st=smoothstep(.5,.85,fn(vec2(u*1.9,vWP.y*.3)))*exp(-hsB*.45)*far;diffuseColor.rgb*=1.-.22*k*st;}
    }else if(hsN.y>.2){
      float tv=max(vTx,0.)+.001,met=step(6.5,tv)*step(tv,7.5)+step(9.5,tv)*step(tv,10.5),p=fn(vWP.xz*.42+hb*13.)*fn(vWP.xz*.13+5.)*1.6,
        low=(1.-smoothstep(0.,1.6,hsA))*step(.3,hsD);
      diffuseColor.rgb*=.9+.2*hb;
      if(hsN.y>.95)diffuseColor.rgb*=1.-.14*smoothstep(.35,.7,p)*w;  // flat roofs: damp stains
      else if(met>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.25,.16)*(.8+.4*fn(vWP.xz*1.7)),smoothstep(.5,.78,p+.2*low)*step(.4,hb)*min(w,1.)*.6);
      else diffuseColor.rgb*=mix(vec3(1.),vec3(.7,.76,.56),smoothstep(.36,.66,p+.25*low)*min(w,1.));
      if(hsD>.3)diffuseColor.rgb*=(1.-.18*exp(-hsB*6.))*(1.-.15*exp(-hsA*3.));
    }}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.94,.96),uSnow*smoothstep(.55,.85,vUp)*.9);
    // contact shadow at the wall foot and under the eave, on at every quality level; lighter while GTAO also runs
    if(hsW>0.){float ao=(1.-.5*exp(-hsA*2.5))*(1.-.35*exp(-hsB*3.)*(1.-smoothstep(6.,10.,hsD)));diffuseColor.rgb*=1.-(1.-ao)*hsW*(hsAO>.5?.6:1.);}`);
}
{const bw=buildWorld;buildWorld=function(ways,meta){const W=bw(ways,meta);
  worldGroup.traverse(o=>{const m=o.material,a=o.geometry&&o.geometry.attributes;
    if(!(o.isMesh&&a&&a.sty&&a.tex&&m)||HS.mats.has(m))return;HS.mats.add(m);const old=m.onBeforeCompile;
    // the kit's windows, doors and porches are quads in front of the wall: their foot is not the ground, so no wall terms
    m.onBeforeCompile=a.kfr?sh=>{old(sh);hsShader(sh);sh.uniforms.hsPart.value=1;}:sh=>{old(sh);hsShader(sh);};m.needsUpdate=true;});
  return W;};}
