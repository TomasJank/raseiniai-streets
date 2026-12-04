// ---------- grass2: tufts of blades near the camera in place of the single blades (add_grass2.py) ----------
// Desktop below quality level 4. A tuft is three crossed cards with a drawn blade cluster, alpha tested. Like the blades they
// wrap around the camera in the vertex shader and read the grass map (stpHM: grass texels only, so the edges step's map,
// GRASS_MASK, the step boxes and the houses' layer-7 floors all hold), but in squares of 40, 60 and 100 m half width laid
// over each other. Every tuft is whole out to 25 m, so a piece of lawn has the same tufts from 25 m until the player stands on
// it (squares that thinned out nearer, 9 and 20 m ones over the rest, had the lawn fill up and grow under him as he ran); past
// that the 40 m square thins out by 38 m and the others by 57 and 95 m, and a tuft's top fans out (twice as wide by 60 m, its
// foot as before, so it does not sink into a bank), so the fewer far ones still cover the lawn. Each square drops its tufts one
// by one over its outer part, a tuft shrinking away over its own turn, so neither a square's edge nor the grass's edge shows.
// Over 65-95 m tufts get shorter (to .35) and flatter in shade: the last ones are about 2 px tall on a 1440p screen, the
// colour of the lawn behind them. natCl (nature's clumps) makes them shorter and sparser in places, taller elsewhere; the same
// clump tint goes on the ground's grass, which is also the tufts' palette colour, so the far ground and the near tufts are one
// lawn. Phones and levels 4-5 get no 3D grass (the blades are gone) and no grass map.
const G2={T:[[40,57600],[60,21600],[100,20000]],mesh:null,lo:[.3,2.4]};
const g2Lo=()=>PHONE||PERF.level>=4;
const G2C=GMAP_TOWN.match(/vec3\([^)]*\)/)[0];
function g2Tex(){
  // blades fan out from a narrow base; base at row 0 (v=0); rgb only shades blade against blade
  const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),rnd=mulberry(11);
  for(let i=0;i<38;i++){const x0=S*(.5+(rnd()-.5)*.36),x1=S*(.5+(rnd()-.5)*.7),y1=S*(1-.55*rnd()*rnd())-3,w=S*(.016+.014*rnd()),
      bx=x0+(x1-x0)*.3+(rnd()-.5)*S*.06,v=Math.round(140+115*rnd());
    g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(x0-w,0);g.quadraticCurveTo(bx-w*.6,y1*.5,x1,y1);g.quadraticCurveTo(bx+w*.6,y1*.5,x0+w,0);g.fill();}
  const d=g.getImageData(0,0,S,S).data;for(let i=0;i<d.length;i+=4)if(d[i+3]<8)d[i]=d[i+1]=d[i+2]=200;
  const t=new THREE.DataTexture(new Uint8Array(d.buffer),S,S);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
  t.anisotropy=4;t.needsUpdate=true;return t;
}
function g2Build(){
  const P=[],UV=[],I=[];
  // the cards lean out (alternate sides), so from above a tuft is not three lines
  for(let k=0;k<3;k++){const a=k*Math.PI/3,c=Math.cos(a),s=Math.sin(a),n=k*4,l=k&1?-.32:.32;
    for(const [u,y] of [[0,0],[1,0],[0,1],[1,1]]){const f=(u-.5)*(y?.85:.4);P.push(c*f-s*l*y,y,s*f+c*l*y);UV.push(u,y);}
    I.push(n,n+1,n+2,n+1,n+3,n+2);}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aUv',new THREE.Float32BufferAttribute(UV,2));g.setIndex(I);
  const n=G2.T.reduce((s,t)=>s+t[1],0),a=new Float32Array(n*4);let i=0;
  for(const [R,N] of G2.T)for(let j=0;j<N;j++,i++)a.set([(Math.random()*2-1)*R,(Math.random()*2-1)*R,Math.random(),R],i*4);
  g.setAttribute('aI',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=G2.n=n;
  // levels 2-3 draw the first G2.lo[0] of the same tufts listed in a fixed shuffled order: an even share of every square
  const q=mulberry(23),ord=Array.from({length:n},(_,j)=>j),b=new Float32Array(n*4);
  for(let j=n-1;j>0;j--){const k=Math.floor(q()*(j+1)),t=ord[j];ord[j]=ord[k];ord[k]=t;}
  ord.forEach((o,j)=>b.set(a.subarray(o*4,o*4+4),j*4));G2.aI=[g.attributes.aI,new THREE.InstancedBufferAttribute(b,4)];
  const U=Object.assign({uG2T:{value:g2Tex()},uG2W:G2.w={value:1}},grass.U),S=GR_S.toFixed(1);
  // two programs: levels 0-1 keep the shader as it was (any change to it moved pixels), levels 2-3 add the wider tufts
  const mk=wide=>{const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});m.userData.keep=true;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aI;attribute vec2 aUv;uniform sampler2D uHM;uniform vec2 uC,uCam;uniform float uT,uSnow,uWind;${wide?'uniform float uG2W;':''}uniform sampler2D uTrk;uniform vec2 uTrC;varying vec2 vU2;varying vec3 vC2;varying float vF;
${NAT_GLSL}`)
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
    .replace('#include <begin_vertex>',`float R=aI.w,r=aI.z,r2=fract(r*31.7),r3=fract(r*57.3);vec2 rel=mod(aI.xy-uCam+R,2.*R)-R,wp=uCam+rel;float d=length(rel);
vec2 hu=vec2(wp.x-uC.x,uC.y-wp.y)/${S}+.5;vec4 hm=texture2D(uHM,hu);
float cl=natCl(wp),k=smoothstep(0.,.3,(1.-smoothstep(max(25.,.55*R),.95*R,d))*(.5+.5*smoothstep(.15,.6,cl))-r2);
float fe=smoothstep(65.,95.,d),h=(.2+.2*r3)*(.5+cl*cl)*mix(1.,.35,fe)*(1.-.55*texture2D(uHM,hu).b)*k*step(.5,hm.g)*step(0.,hu.x)*step(hu.x,1.)*step(0.,hu.y)*step(hu.y,1.)*(1.-smoothstep(.3,.8,uSnow));
{vec2 tq=abs(wp-uTrC);if(max(tq.x,tq.y)<63.)h*=1.-.8*texture2D(uTrk,wp/128.).r;}
float e=${(.4/GR_S).toFixed(5)},ge=min(min(texture2D(uHM,hu+vec2(e,0.)).g,texture2D(uHM,hu-vec2(e,0.)).g),min(texture2D(uHM,hu+vec2(0.,e)).g,texture2D(uHM,hu-vec2(0.,e)).g));
float w=(.55+.3*r)*sqrt(k)*mix(.35,1.,smoothstep(.5,.95,hm.g))*mix(.6,1.,smoothstep(.2,.9,ge)),ya=r*44.;vec2 cs=vec2(cos(ya),sin(ya));
${wide?'vec2 eW=vec2(e*uG2W,0.);w*=1.+(uG2W-1.)*smoothstep(.5,.95,min(min(texture2D(uHM,hu+eW).g,texture2D(uHM,hu-eW).g),min(texture2D(uHM,hu+eW.yx).g,texture2D(uHM,hu-eW.yx).g)));':''}float y=position.y;vec2 o=mat2(cs.x,cs.y,-cs.y,cs.x)*position.xz*w*mix(1.,2.,smoothstep(25.,60.,d)*y);float gu=.5+.5*sin(uT*1.1-dot(wp,vec2(.23,.14)));
o+=(vec2(.8,.6)*(.25+.75*gu)*.45+.2*vec2(sin(uT*2.3+r*40.),cos(uT*1.9+r*30.)))*uWind*h*y*y;
vU2=aUv;vF=fe;vC2=${G2C}*mix(vec3(.88,.92,.94),vec3(1.12,1.08,1.06),cl)*mix(vec3(.8,.88,.92),vec3(1.06,1.03,.94),r3);
vec3 transformed=vec3(wp.x+o.x,hm.r+h*y*(1.-.15*y*uWind),wp.y+o.y);
if(h<.01)transformed=vec3(wp.x,hm.r-50.,wp.y);`);
    // both faces lit as if facing up, as the blades were: the ground they stand on is lit the same way
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uG2T;varying vec2 vU2;varying vec3 vC2;varying float vF;')
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
vec4 t2=texture2D(uG2T,vU2);if(t2.a*(1.+.3*max(0.,log2(max(length(dFdx(vU2)),length(dFdy(vU2)))*256.)))<.5)discard;`)
      .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;')
      .replace('#include <color_fragment>','diffuseColor.rgb=vC2*mix((.7+.4*t2.r)*mix(.55,1.,smoothstep(0.,.8,vU2.y)),.87,vF);');};
  stpHMPatch(m,wide?'stpgrass2w':'stpgrass2');return m;},m=mk(false);G2.m=[m,mk(true)];
  // the map's blue is 1 on the OSM cemetery and pitch sheets (their vertex colours): mown, so tufts there are about half as tall
  const hm=grass.hm,fs=hm.fragmentShader,j=fs.lastIndexOf(',0.,1.);}');if(j<0)throw new Error('grass2: grass map anchor missing');
  hm.vertexColors=true;hm.vertexShader=hm.vertexShader.replace('void main(){','varying float vM;void main(){vM=step(distance(color,vec3(.33,.42,.28)),.005)+step(distance(color,vec3(.35,.52,.3)),.005);');
  hm.fragmentShader='varying float vM;\n'+fs.slice(0,j)+',vM,1.);}'+fs.slice(j+10);hm.needsUpdate=true;
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;
  // a child, so whatever hides the blades (first person, water reflections, grassOn) hides the tufts
  grass.mesh.add(mesh);grass.mesh.material.visible=false;G2.mesh=mesh;
  // never drawn: keeps the levels 2-3 program in every compile of the scene (fixshader), so a level change does not wait on it
  const h=new THREE.Mesh(g,G2.m[1]);h.visible=false;h.frustumCulled=false;h.receiveShadow=true;mesh.add(h);
}
{const b=buildGrass;buildGrass=function(){b();if(!PHONE)g2Build();};}
// levels 2-3 (a level can change while playing): G2.lo[0] of the tufts, each G2.lo[1] times as wide where the lawn reaches that
// far round it, so a lawn stays covered and no wider tuft reaches over a path or a wall. Levels 0-1 draw as before
{const u=updateGrass;updateGrass=function(dt){u.apply(this,arguments);const m=G2.mesh;if(!m)return;const lo=PERF.level>=2,g=m.geometry;
  if(g.attributes.aI!==G2.aI[+lo])g.setAttribute('aI',G2.aI[+lo]);m.material=G2.m[+lo];g.instanceCount=lo?Math.round(G2.n*G2.lo[0]):G2.n;G2.w.value=lo?G2.lo[1]:1;};}
// GTAO's normal pass draws with one override material, without the tufts' vertex shader: all their cards stood stacked at the
// world origin (Vilniaus g. at Bažnyčios g.) in its depth, and the AO drew them there as a flat black shape
{const f=perfAOVis;perfAOVis=function(){f.call(this);const m=G2.mesh;if(m&&m.visible){m.visible=false;this._visibilityCache.push(m);}};}
// grassMap hides every InstancedMesh (a tree's crown would clear the grass under it), so tufts stood through grave slabs, bales,
// doghouses and yard props. The ones standing on the ground (sampled instances' bases within 60 cm of GY) and under 3 m tall are
// drawn in after it as non-grass, whatever layer perf2's cull left them on. InstancedMesh2 (parked cars) draws through its own
// matrix texture and is left out.
{const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,
    vertexShader:'varying float vY;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vY=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'varying float vY;void main(){gl_FragColor=vec4(vY,0.,0.,1.);}'}),
  K=new WeakMap(),M=new THREE.Matrix4(),A=new THREE.Vector3(),B=new THREE.Vector3();
  const prop=o=>{let k=K.get(o);const v=o.instanceMatrix.version;if(k&&k.n===o.count&&k.v===v&&k.g===o.geometry)return k.ok;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
    const b=g.boundingBox,n=o.count,s=Math.max(1,n>>3);let on=0,tried=0;o.updateMatrixWorld();
    for(let i=0;i<n;i+=s){o.getMatrixAt(i,M);M.premultiply(o.matrixWorld);A.set((b.min.x+b.max.x)/2,b.min.y,(b.min.z+b.max.z)/2).applyMatrix4(M);
      B.set((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)/2).applyMatrix4(M);tried++;
      if(Math.abs(A.y-GY(A.x,A.z))<.6&&B.y-A.y<3)on++;}
    const ok=tried>0&&on*2>tried;K.set(o,{n,v,g,ok});return ok;};
  const gm=grassMap;grassMap=function(cx,cz){gm(cx,cz);
    const G=grass,saved=[];let any=false;
    worldGroup.traverse(o=>{if(!o.isMesh&&!o.isPoints&&!o.isLine&&!o.isSprite)return;saved.push([o,o.material,o.visible,o.layers.mask]);
      if(o.isInstancedMesh&&!o.isInstancedMesh2&&o.visible&&o.count&&!Array.isArray(o.material)&&prop(o)){o.material=mat;o.layers.enable(0);any=true;}else o.visible=false;});
    if(any){const was=renderer.getRenderTarget(),ac=renderer.autoClear;renderer.setRenderTarget(G.rt);renderer.autoClear=false;
      try{renderer.render(worldGroup,G.cam);}finally{renderer.autoClear=ac;renderer.setRenderTarget(was);}}
    for(const [o,m,v,l] of saved){o.material=m;o.visible=v;o.layers.mask=l;}};}
// the ground's grass takes the tufts' clump tint, none under snow
{const sw=startWorld;startWorld=function(){const res=sw.apply(this,arguments);
  const g=worldGroup.children.find(o=>o.isMesh&&o.userData.grass&&o.geometry.parameters),m=g&&g.material;
  if(m&&!m.userData.g2){const o=m.onBeforeCompile;m.userData.g2=1;
    m.onBeforeCompile=function(sh,r){o.call(this,sh,r);
      const f=sh.fragmentShader.replace('#include <common>','#include <common>\n'+NAT_GLSL.replace(/\bn([hv])\(/g,'g2$1(')),j=f.lastIndexOf('diffuseColor.rgb*=.86+');
      if(j<0)throw new Error('grass2: ground anchor missing');
      sh.fragmentShader=f.slice(0,j)+'diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.88,.92,.94),vec3(1.12,1.08,1.06),natCl(vWXZ)),smoothstep(0.,.03,diffuseColor.g-max(diffuseColor.r,diffuseColor.b))*(1.-uSnow));\n'+f.slice(j);};
    m.needsUpdate=true;}
  return res;};}
