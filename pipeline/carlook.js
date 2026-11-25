// ---------- carlook: clear-coat paint and glass on the cars4 fleet ----------
// cars4 paint was Lambert only: a dark car was a flat silhouette and the windows grey card. Paint (the recolour mask) and
// glass (dark texels above the belt line, not paint) get a sun highlight and, by Schlick fresnel, the sky cube gfx already
// renders for the background: one cube lookup more in the shared cars4 programs. Phones (no sky cube) keep plain Lambert.
if(GFX.sky){const env={get value(){return gfxState.sky?gfxState.sky.rt.texture:null;}},paint=cars4Paint,
    lit=THREE.ShaderChunk.lights_lambert_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
      '$&\nreflectedLight.directSpecular+=irradiance*BRDF_BlinnPhong(directLight.direction,geometryViewDir,geometryNormal,vec3(1),clN)*clS;');
  cars4Paint=function(tex,mask){const m=paint.apply(this,arguments),ob=m.onBeforeCompile;
    m.onBeforeCompile=sh=>{ob(sh);sh.uniforms.uEnv=env;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vClY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvClY=position.y;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform samplerCube uEnv;varying float vClY;float clK,clG,clS,clN;')
        .replace('#include <lights_lambert_pars_fragment>',lit)
        .replace('#include <lights_lambert_fragment>',`clK=clG=0.;if(vMapUv.x<1.5){clK=${mask?'texture2D(uMask,vMapUv).r':'0.'};
  clG=(1.-clK)*smoothstep(.82,.95,vClY)*(1.-smoothstep(.15,.28,dot(sampledDiffuseColor.rgb,vec3(.3,.59,.11))));}
clS=.35*clK+.4*clG;clN=mix(40.,120.,clG);
#include <lights_lambert_fragment>`)
        .replace('#include <envmap_fragment>',`if(clK+clG>0.){float c=pow(1.-saturate(dot(normal,geometryViewDir)),5.);
  vec3 e=textureCube(uEnv,inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix)).rgb;
  outgoingLight=mix(outgoingLight*(1.-.35*clG),e,clK*(.03+.5*c)+clG*(.04+.7*c))+reflectedLight.directSpecular;}
#include <envmap_fragment>`);};
    return m;};}
