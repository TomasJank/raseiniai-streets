// ---------- edges: soft ground class edges, worn road and pavement edges, shallow shores (add_edges.py) ----------
// The ground map's surface classes were picked from the nearest 1.25 m texel, so grass, soil and paving met in stair steps. gmap now
// weighs the four texels around the point by class (each class scores the bilinear weight of its texels, sharpened), which
// turns a step into a diagonal and a lone texel into a blob, about 5 cm soft at the edge: a wider blend mixes two class colours
// into one groundtex reads as a third surface.
// Desktop only: roads, pavements and yards (the grainShader sheets) and the water are drawn top-down into a mask that follows the
// camera (R paved, G water, 25 cm texels). Where a noise-wobbled point up to 35 cm away falls on bare ground (neither paved nor
// water), a sheet takes the ground map's colour from that point, at its own height, so the grass or soil beside it bites into
// the edge. It does not drop the fragment: the ground under a sheet is sunk below it (sinkGround) and a hole would show the gap.
// The map's colour under the sheet itself is no use: where a road runs over a bank it is the photo's dark water. Water near its
// outline turns muddy and its bites become wet bank (the colour of the ground beyond), both as bright as the water there: water4
// draws its own colour, so the Phong light the water material gets is no guide (in shade it came out four times too dark).
// The ground darkens within about 2 m of the water. Road paint over a bite is dropped, as it lies on the sheet.
const EDGE={S:512,N:2048,step:96,far:[110,140],rt:null,cam:null,scene:new THREE.Scene(),c:new THREE.Vector2(1e9,1e9),
  U:{uEdge:{value:null},uEdgeC:{value:new THREE.Vector2(1e9,1e9)},uEdgeMud:{value:new THREE.Color(.2,.17,.11)}}};
const EDGE_G=GMAP_GLSL.replace(/vec3 cl=texture2D\(uGI,ui\)\.rgb;vec4 cn=[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*cn\.rgb\)\)\);/,
`vec3 cl=texture2D(uGI,ui).rgb,c=cl;float fp=max(length(dx),length(dy))*uGN;
  if(fp<1.2){vec2 g=ui*uGN+j*1.3-.5,f=fract(g);ivec2 b=ivec2(floor(g)),M=textureSize(uGI,0)-1;vec3 C[4];float K[4],w[4];
    for(int q=0;q<4;q++){ivec2 o=ivec2(q&1,q>>1);vec4 t=texelFetch(uGI,clamp(b+o,ivec2(0),M),0);float k=floor((1.-t.a)*16.+.5);
      if(k>.5&&k<5.5){vec3 P=GT[int(k)-1];C[q]=P*clamp(dot(cl,vec3(.3,.59,.11))/dot(P,vec3(.3,.59,.11)),.9,1.1);K[q]=k;}else{C[q]=t.rgb;K[q]=0.;}
      w[q]=(o.x>0?f.x:1.-f.x)*(o.y>0?f.y:1.-f.y);}
    // scores over the best one: where three or four classes meet every score is near .3, and pow(.3,15) fell under the
    // divide's floor and turned the corner black
    float S[4],m=0.;vec3 s=vec3(0);float n=0.;
    for(int q=0;q<4;q++){S[q]=0.;for(int r=0;r<4;r++)S[q]+=K[r]==K[q]?w[r]:0.;m=max(m,S[q]);}
    for(int q=0;q<4;q++){float t=w[q]*pow(S[q]/m,15.);s+=C[q]*t;n+=t;}
    c=s/n;}`);
if(EDGE_G===GMAP_GLSL)throw new Error('edges: gmap anchor missing');
const EDGE_GLSL=`uniform sampler2D uEdge;uniform vec2 uEdgeC;uniform vec3 uEdgeMud;
float egH(vec2 p){p=mod(p,512.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float egN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(egH(i),egH(i+vec2(1,0)),f.x),mix(egH(i+vec2(0,1)),egH(i+vec2(1,1)),f.x),f.y);}
vec2 egUV(vec2 p){return vec2(p.x-uEdgeC.x,uEdgeC.y-p.y)/${EDGE.S}.+.5;}
float egFar(vec2 p){vec2 u=egUV(p);return u==clamp(u,0.,1.)?1.-smoothstep(${EDGE.far[0]}.,${EDGE.far[1]}.,distance(p,cameraPosition.xz)):0.;}
vec2 egW(vec2 p,float R){return p+R*(vec2(egN(p*1.1),egN(p*1.1+31.))+.3*vec2(egN(p*4.3+7.),egN(p*4.3+53.))-.65)/.65;}`;
const edgeRep=(sh,a,b)=>{const i=sh.fragmentShader.lastIndexOf(a);if(i<0)throw new Error('edges: shader anchor missing: '+a);
  sh.fragmentShader=sh.fragmentShader.slice(0,i)+b+sh.fragmentShader.slice(i+a.length);};
// q: the wobbled point; m: paved and water there
const EDGE_Q=p=>`vec2 q=egW(${p},.35*k),m=textureLod(uEdge,egUV(q),0.).rg;`;
function edgeSheet(sh){Object.assign(sh.uniforms,EDGE.U,GMAP.U);
  edgeRep(sh,'#include <common>','#include <common>\n'+EDGE_G+'\n'+EDGE_GLSL);
  edgeRep(sh,'diffuseColor.rgb*=.86+',`{float k=egFar(vWXZ);if(k>0.){${EDGE_Q('vWXZ')}if(max(m.r,m.g)<.5)diffuseColor.rgb=mix(diffuseColor.rgb,gmap(q)*(.94+.12*gn(q*.9)),uGOn);}}\ndiffuseColor.rgb*=.86+`);}
function edgePaint(sh){Object.assign(sh.uniforms,EDGE.U);
  edgeRep(sh,'#include <common>','#include <common>\n'+EDGE_GLSL);
  edgeRep(sh,'void main() {',`void main() {\n{float k=egFar(vWXZ);if(k>0.){${EDGE_Q('vWXZ')}if(max(m.r,m.g)<.5)discard;}}`);}
function edgeGround(sh){Object.assign(sh.uniforms,EDGE.U);
  edgeRep(sh,'#include <common>','#include <common>\n'+EDGE_GLSL);
  // after every colour test (groundtex's class, weather): darkening first flipped shaded grass to another class, near-black
  edgeRep(sh,'#include <emissivemap_fragment>','{float k=egFar(vWXZ);if(k>0.)diffuseColor.rgb*=1.-.3*k*smoothstep(0.,.4,textureLod(uEdge,egUV(vWXZ),3.).g)*(.6+.4*egN(vWXZ*.9));}\n#include <emissivemap_fragment>');}
// L: the water's brightness without its sun glints; mud and bank take their hue only
function edgeWater(sh){Object.assign(sh.uniforms,EDGE.U,GMAP.U);
  edgeRep(sh,'#include <common>','#include <common>\n'+EDGE_G+'\n'+EDGE_GLSL);
  edgeRep(sh,'#include <opaque_fragment>',`{float k=egFar(vW4P.xz);if(k>0.){vec3 Y=vec3(.3,.59,.11);float L=min(dot(outgoingLight,Y),.15);
    ${EDGE_Q('vW4P.xz')}if(m.g<.5){vec3 b=mix(uEdgeMud,gmap(q),uGOn);outgoingLight=b/max(dot(b,Y),.01)*L*.9;}
    else outgoingLight=mix(outgoingLight,uEdgeMud/dot(uEdgeMud,Y)*L*.8,.6*k*(1.-smoothstep(.5,1.,textureLod(uEdge,egUV(vW4P.xz),1.5).g)));}}
#include <opaque_fragment>`);}
const edgeWrap=(m,f)=>{if(!m||m.userData.edges)return;const o=m.onBeforeCompile;m.onBeforeCompile=function(sh,r){o.call(this,sh,r);f(sh);};m.userData.edges=1;m.needsUpdate=true;};
{const b=buildGrass;buildGrass=function(){b();grass.hm.fragmentShader=grass.hm.fragmentShader.replace(GMAP_GLSL,EDGE_G);};}
// after the whole build: swim adds the stream channels' water once buildWorld (and buildExtra inside it) has returned
{const sw=startWorld;startWorld=function(){const res=sw.apply(this,arguments);
  const sheets=[],water=[];let ground=null;
  for(const o of worldGroup.children){if(!o.isMesh)continue;const m=o.material;
    if(o.userData.grass&&o.geometry.parameters)ground=m;else if(m.onBeforeCompile===grainShader)sheets.push(o);else if(m===waterMat)water.push(o);}
  if(ground){const o=ground.onBeforeCompile;ground.onBeforeCompile=function(sh,r){o.call(this,sh,r);sh.fragmentShader=sh.fragmentShader.replace(GMAP_GLSL,EDGE_G);if(!PHONE)edgeGround(sh);};ground.needsUpdate=true;}
  if(PHONE)return res;
  for(const o of sheets)edgeWrap(o.material,edgeSheet);edgeWrap(worldGroup.getObjectByName('roadpaint')?.material,edgePaint);edgeWrap(waterMat,edgeWater);
  EDGE.scene.clear();EDGE.c.set(1e9,1e9);
  const mk=c=>new THREE.MeshBasicMaterial({color:c,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,side:THREE.DoubleSide,fog:false,toneMapped:false}),R=mk(0xff0000),G=mk(0x00ff00);
  for(const[l,m]of[[sheets,R],[water,G]])for(const o of l){o.updateMatrixWorld();const q=new THREE.Mesh(o.geometry,m);q.matrixAutoUpdate=false;q.matrix.copy(o.matrixWorld);EDGE.scene.add(q);}
  return res;};}
// the mask follows the camera in EDGE.step steps
function edgeMask(){
  if(!EDGE.scene.children.length)return;const c=camera.position;if(Math.hypot(c.x-EDGE.c.x,c.z-EDGE.c.y)<EDGE.step)return;
  if(!EDGE.rt){EDGE.rt=new THREE.WebGLRenderTarget(EDGE.N,EDGE.N,{format:THREE.RGFormat,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});
    const h=EDGE.S/2;EDGE.cam=new THREE.OrthographicCamera(-h,h,h,-h,1,3000);EDGE.cam.up.set(0,0,-1);}
  EDGE.c.set(Math.round(c.x),Math.round(c.z));EDGE.cam.position.set(EDGE.c.x,1500,EDGE.c.y);EDGE.cam.lookAt(EDGE.c.x,0,EDGE.c.y);EDGE.cam.updateMatrixWorld();
  const was=renderer.getRenderTarget(),cc=new THREE.Color(),ca=renderer.getClearAlpha();renderer.getClearColor(cc);
  renderer.setRenderTarget(EDGE.rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(EDGE.scene,EDGE.cam);renderer.setRenderTarget(was);renderer.setClearColor(cc,ca);
  EDGE.U.uEdge.value=EDGE.rt.texture;EDGE.U.uEdgeC.value.copy(EDGE.c);
}
{const g0=gfxRender;gfxRender=function(){if(!PHONE)edgeMask();g0.apply(this,arguments);};}
