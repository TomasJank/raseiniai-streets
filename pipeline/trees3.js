// ---------- trees3: leaf-card crowns near the camera, light through leaves ----------
// Within T3.R m of the camera a crown is ~80 alpha-tested cards (one instanced draw per crown shape) instead of the faceted
// blob. Over the last T3.band m (by the crown centre's distance from the game camera, in the beauty and the shadow pass alike)
// the cards shrink one by one into the crown centre while the blob grows out of it, so nothing pops and nothing stipples.
// Cards shade like a soft ball (normals 85% toward the cloud's),
// wind turns their leaf texture (shimmer without vertex motion) and the sun shines through them when looked against.
const T3={R:[60,60,55,45,35,0],band:10,core:.75,top:.18,n:[1,1,1,.7,.7,0],cap:4096,move:4,
  // display colours, multiplying each tree's own crown colour: side away from the sun, side facing it; light through leaves; snow.
  // core: the blob's scale inside a card crown seen from above, top: the cards' lift there
  shade:[.88,.9,1],sun:[1.14,1.1,1.1],through:.55,snow:[.92,.93,.95],
  // sky light through the leaves, seen from under a crown
  sky:.9,
  // spruce and thuja within near (m, per level) are drawn as a denser cloud of smaller boughs, handed over across the last nb m
  // card by card: the far cloud fills in over the first half before the near one thins out over the second (two clouds half
  // shrunk together left the crown full of holes mid-band)
  near:[18,18,0,0,0,0],nb:4,
  // spruce shade from the stem to the whorl tips (about 1 on average, so the crown keeps its brightness), bough undersides
  depth:[.75,1.2,1],
  // spruce snow: share on a bough's underside (seen from below), more of it toward the tip; trees4's cone impostors' snow
  // against the broadleaf ones, to match these cards at the hand-over
  under:[.5,.3,.3],
  // set by trees4, which draws the far crowns: the blob is then only the top-down core, shaded as the inside of the crown
  imp:false,coreSh:.85};

let t3=null;
const T3GL={
  pars:'uniform vec3 uCam3;uniform vec2 uF3;',
  // a point of the spruce cloud: 0 on the stem, 1 at the tips of its whorl (trees2's tiered cone envelope); a cheap value noise
  rf:'float t3Rf(vec3 p){float e=max(max(0.,(.05-p.y)/.55),max((.32-p.y)/.5*.74,(.5-p.y)/.42*.46));return length(p.xz)/(min(1.,e)*1.08+.06);}\n',
  vn:'float t3H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float t3Vn(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(t3H(i),t3H(i+vec2(1.,0.)),f.x),mix(t3H(i+vec2(0.,1.)),t3H(i+1.),f.x),f.y);}\n',
  // a spruce card's bough: one of the three in the texture's G channel, by the card's phase
  uvN:'vec2((floor(vPh3*2.999)+clamp(vU3.x,.02,.98))/3.,vU3.y)',
  // leaves pass sky light through to the side under them: the hemisphere light from the far side
  lambert:THREE.ShaderChunk.lights_lambert_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
    'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\nvec3 sc3=normalize(directLight.direction+geometryNormal*.3);\nreflectedLight.directDiffuse+=directLight.color*material.diffuseColor*uTr3*pow(saturate(dot(geometryViewDir,-sc3)),3.);')
    .replace('reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );','reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n#if NUM_HEMI_LIGHTS>0\nreflectedLight.indirectDiffuse+=getHemisphereLightIrradiance(hemisphereLights[0],-geometryNormal)*BRDF_Lambert(material.diffuseColor)*'+T3.sky.toFixed(3)+';\n#endif'),
  fade:'vec3 c3=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float vF3=smoothstep(uF3.x,uF3.y,distance(c3,uCam3));',
  // 0 at eye level, 1 looking down on the crown
  top:'smoothstep(.3,.6,(uCam3.y-c3.y)/max(distance(c3,uCam3),1.))',
  // foliage within 1.5 m of the camera or near the line to the player thins out, so the chase camera never sits in a wall of
  // leaves. View space: the camera is the origin, uPv3 the player (half a metre short of him), set per render
  nearV:'varying vec3 vV3;',nearP:'#include <project_vertex>\nvV3=mvPosition.xyz;',
  nearF:'uniform vec3 uPv3;varying vec3 vV3;float t3Near(){float t=clamp(dot(vV3,uPv3)/max(dot(uPv3,uPv3),1e-4),0.,1.);return min(smoothstep(.6,1.5,length(vV3)),smoothstep(.4,1.,length(vV3-uPv3*t)));}\n',
  // a solid core (blob, the old hedge mesh) has no leaf alpha to thin: it opens where the cards are mostly gone
  nearCut:'#include <clipping_planes_fragment>\nif(t3Near()<.5)discard;',
  near(sh,U,cut){sh.uniforms.uPv3=U.uPv3;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+this.nearV).replace('#include <project_vertex>',this.nearP);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+this.nearF);if(cut)sh.fragmentShader=sh.fragmentShader.replace('#include <clipping_planes_fragment>',this.nearCut);}};
// R: broadleaf leaves as a soft distance field, G: three spruce boughs side by side (a card takes one, T3UV), B/A: a shade per
// leaf / along the bough
function t3Tex(){
  // many small leaves (about 15-25 cm on a street lime), so a crown overhead reads as foliage and not as paper cut-outs
  const S=1024,d=new Uint8Array(S*S*4),rnd=mulberry(7),L=[];
  for(let i=0;i<380;i++){const a=rnd()*6.28,r=.42*Math.sqrt(rnd()),b=rnd()*6.28;L.push([.5+Math.cos(a)*r,.5+Math.sin(a)*r,Math.cos(b),Math.sin(b),.03+.013*rnd(),.015+.006*rnd(),.3+.7*rnd()]);}
  for(let i=2;i<d.length;i+=4)d[i]=199;
  for(const [cx,cy,ca,sa,hl,hw,s] of L){const e=hl+hw;
    for(let y=Math.max(0,Math.floor((cy-e)*S));y<Math.min(S,Math.ceil((cy+e)*S));y++)for(let x=Math.max(0,Math.floor((cx-e)*S));x<Math.min(S,Math.ceil((cx+e)*S));x++){
      const dx=(x+.5)/S-cx,dy=(y+.5)/S-cy,u=dx*ca+dy*sa,w=-dx*sa+dy*ca,t=Math.min(1,Math.abs(u)/hl),wd=hw*Math.pow(1-t*t,.75);
      const f=clamp(.3+.7*Math.min((wd-Math.abs(w))/hw,(hl-Math.abs(u))/hw*.6),0,1)*255,o=(y*S+x)*4;if(f>d[o]){d[o]=f;d[o+2]=s*255;}}}
  // boughs: twigs per bough, twig slant, twig width, twig curl toward the tip, bough length, sideways bend of the stem
  const BV=[[15,3,.5,0,1,0],[10,3.8,.4,5,1,.05],[19,2.6,.55,0,.8,-.04]];
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const c=Math.floor(x*3/S),[nt,sl,w0,cu,ln,bd]=BV[c],px=(x-c*S/3+.5)/(S/3),py=(y+.5)/S,o=(y*S+x)*4,t=py-.06;let b=0,tw=1;
    const q=t/(.88*ln),ax=Math.abs(px-.5-bd*q*q);
    if(t>0&&q<1){const wd=.3*Math.sin(Math.PI*Math.pow(q,.75))*(.78+.22*((q*13)%1));
      // side twigs angled (and curled) to the tip with gaps between them, needle-serrated edges, ragged lengths; the stem solid
      const p=q*nt-ax*sl-ax*ax*cu,n=Math.round(p),f=Math.abs(p-n),lf=.85+.3*hash(n*7.3+c*13+(px>.5?3.1:0)),hw=w0*(1-.45*Math.min(1,ax/Math.max(wd*lf,.01)));
      b=clamp(.3+.7*(wd-ax)/.08,0,1);if(ax>.014)b=Math.min(clamp(.3+.7*(wd*lf-ax)/.04,0,1),clamp(.3+.7*(hw-f+.07*Math.sin(ax*1178+n))/.1,0,1));tw=1-f*2;}
    d[o+1]=b*255;d[o+3]=(.6+.4*Math.min(1,ax*5))*(.8+.2*tw)*255;}
  // plain mipmaps average the leaf field down under the alpha test and a crown thins out with distance: each level's leaf
  // channels are scaled so as much of the card passes as at full size (Castaño, "Computing alpha mipmaps")
  const M=[{data:d,width:S,height:S}],cov=(a,c,k)=>{let n=0;for(let i=c;i<a.length;i+=4)if(a[i]*k>=77)n++;return n/(a.length/4);},c0=[cov(d,0,1),cov(d,1,1)];
  for(let s=S/2,p=d.slice();s>=1;s/=2){const q=new Float32Array(s*s*4);
    for(let y=0;y<s;y++)for(let x=0;x<s;x++)for(let c=0;c<4;c++){const i=(y*2*s*2+x*2)*4+c,w=s*2*4;q[(y*s+x)*4+c]=(p[i]+p[i+4]+p[i+w]+p[i+w+4])/4;}
    const o=new Uint8Array(s*s*4);for(let i=0;i<q.length;i++)o[i]=q[i];
    for(let c=0;c<2;c++){let lo=1,hi=8;for(let k=0;k<14;k++){const m=(lo+hi)/2;if(cov(q,c,m)<c0[c])lo=m;else hi=m;}for(let i=c;i<q.length;i+=4)o[i]=Math.min(255,q[i]*hi);}
    M.push({data:o,width:s,height:s});p=q;}
  const tx=new THREE.DataTexture(d,S,S);tx.mipmaps=M;tx.generateMipmaps=false;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.magFilter=THREE.LinearFilter;tx.anisotropy=4;tx.needsUpdate=true;return tx;}
// A cloud of n leaf cards in a unit volume, to be placed and sized by an InstancedMesh's instance matrices (a scaled 'ball' is
// any ellipsoid). Shapes: 'ball' (radius 1), 'weep' (trees2's weeping crown), 'cone' (trees2's tiered spruce, y -.5 to .5,
// drawn for a crown about 3.2 times taller than wide), {box:L} (L long on x, 1 wide, y -.5 to .5 with a half-round top).
function t3Cloud(shape,n=80){
  const box=shape.box,rnd=mulberry(box?14:{ball:11,weep:12,cone:13,cone2:15}[shape]),P=[],N=[],UV=[],PH=[],I=[],q=new THREE.Quaternion(),e=new THREE.Euler(),V=(x,y,z)=>new THREE.Vector3(x,y,z),v=V();
  // a card spanned by ax (texture u) and ay (texture v) round c; ys squashes y after (spruce: built in true proportions);
  // normal 85% the given one, 15% the corner's own position, as in folio's Foliage.js
  const card=(c,ax,ay,w,h,n,ys=1)=>{const b=P.length/3,ph=rnd();n.normalize();
    for(const [a,bb] of[[-1,-1],[1,-1],[-1,1],[1,1]]){v.copy(c).addScaledVector(ax,a*w/2).addScaledVector(ay,bb*h/2);v.y*=ys;P.push(v.x,v.y,v.z);v.multiplyScalar(.15).addScaledVector(n,.85);N.push(v.x,v.y,v.z);UV.push((a+1)/2,(bb+1)/2);PH.push(ph);}
    I.push(b,b+1,b+2,b+2,b+1,b+3);};
  const ball=()=>{const r=1-Math.pow(rnd(),3),a=rnd()*6.28,z=rnd()*2-1,s=Math.sqrt(1-z*z);return[Math.cos(a)*s*r,z*r,Math.sin(a)*s*r];};
  const dn=shape==='cone2';
  if(shape!=='cone'&&!dn)for(let i=0;i<n;i++){let x,y,z,nx,ny,nz;
    if(box){do{x=(rnd()-.5)*box;y=rnd()-.5;z=rnd()-.5;}while(y>0&&y*y+z*z>.25);const ex=Math.max(0,Math.abs(x)-box/2+.5)*Math.sign(x);nx=ex;ny=y>0?y:-.15;nz=z;}
    else{[x,y,z]=ball();x*=.95;y*=.95;z*=.95;nx=x;ny=y;nz=z;}
    if(shape==='weep'){const s=y<0?1+.35*Math.min(1,-y*1.6):1-.12*y;x*=s;z*=s;y=y<0?y*1.25:y*.85;}
    const hang=shape==='weep'&&y<-.1;q.setFromEuler(e.set(hang?(rnd()-.5)*.5:rnd()*6.28,rnd()*6.28,hang?(rnd()-.5)*.5:rnd()*6.28));
    card(V(x,y,z),V(1,0,0).applyQuaternion(q),V(0,1,0).applyQuaternion(q),.72,hang?1.05:.72,shape==='weep'?V(x,y+(hang?.3:0),z):V(nx,ny,nz));}
  // spruce: whorls of drooping boughs out to trees2's tiered cone, drawn about 3.2 times taller than wide
  else{const env=y=>Math.max(0,(.05-y)/.55,(.32-y)/.5*.74,(.5-y)/.42*.46),K=3.2;
    for(let k=0;k<(dn?28:16);k++){const y=-.48+k*(dn?.034:.06),R=Math.min(1,env(y)),m=Math.max(dn?4:3,Math.round(R*(dn?15:10))),a0=rnd()*6.28;
      for(let j=0;j<m;j++){const a=a0+j*6.28/m+(rnd()-.5)*.5,ca=Math.cos(a),sa=Math.sin(a),l=R*1.08+.06,t=.2+rnd()*.25,d=V(ca*Math.cos(t),-Math.sin(t),sa*Math.cos(t));
        if(dn)for(const f of[.27,.73])card(V(0,y*K,0).addScaledVector(d,l*f),V(-sa,0,ca),d,(l*.6+.1)*.62,l*.56,V(ca,1.8,sa),1/K);
        else card(V(0,y*K,0).addScaledVector(d,l*.5),V(-sa,0,ca),d,l*.6+.1,l,V(ca,1.8,sa),1/K);}}
    for(let j=0;j<2;j++)card(V(0,.44*K,0),V(j,0,1-j),V(0,1,0),.14,.2*K,V(j?.3:0,1.8,j?0:.3),1/K);}
  // shuffled so a shorter draw range is still an even subset
  const cards=I.length/6,ord=[...Array(cards).keys()].sort(()=>rnd()-.5),J=[];for(const k of ord)J.push(...I.slice(k*6,k*6+6));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setAttribute('aPh',new THREE.Float32BufferAttribute(PH,1));g.setAttribute('aDn',new THREE.Float32BufferAttribute(new Float32Array(PH.length).fill(dn?1:0),1));g.setIndex(J);g.userData.cards=cards;return g;}
// Shared by every leaf-card look: the leaf texture and the uniforms (game camera, fade band, sun direction, wind, light through
// leaves). Made on first use, so another step can use the cards without trees3Init having run.
let t3S=null;
function t3Shared(){
  if(!t3S)t3S={U:{uCam3:{value:new THREE.Vector3()},uF3:{value:new THREE.Vector2(-2,-1)},uL3:{value:new THREE.Vector3(0,1,0)},uLeaf:{value:t3Tex()},uWind3:{value:.4},uTr3:{value:T3.through},uPv3:{value:new THREE.Vector3()},uT:ENV.t,uSnow:ENV.snow,uSn3:{value:new THREE.Vector3(...T3.under)},uFn3:{value:new THREE.Vector2(-2,-1)},uDp3:{value:new THREE.Vector3(...T3.depth)}},mats:{}};
  return t3S;}
// One shared pair per look: {mat} a Lambert material for an InstancedMesh of t3Cloud cards (colour per instance through
// instanceColor), {depth} its customDepthMaterial so shadows follow the leaves. look 'leaf' (broadleaf) or 'needle' (spruce
// bough); fade: the cards dither out past T3.R by instance centre, handing over to a blob (off for a volume drawn only as cards).
// The shading reads the card's unit-volume position (darker low and deep inside), so the geometry stays unit-sized and the
// instance matrix sizes it. Snow on a spruce bough lies on its top face inside its outline, not in the needle notches, so the
// needles show through it and under it.
function t3Mat(look,fade){
  const S=t3Shared(),key=look+fade;if(S.mats[key])return S.mats[key];
  const U=S.U,add=(sh,...k)=>{for(const n of k)sh.uniforms[n]=U[n];},C=x=>`vec3(${x.map(v=>v.toFixed(3))})`;
  const def={T3A:look==='needle'?'g':'r',T3S:look==='needle'?'a':'b'};if(look==='needle')def.T3N='';if(fade)def.T3FADE='';
  const vert=(sh,wind)=>sh.vertexShader.replace('#include <common>','#include <common>\n'+T3GL.pars+'attribute float aPh;attribute float aDn;uniform vec2 uFn3;uniform float uT,uWind3;uniform vec3 uL3;varying vec2 vU3;varying vec3 vLp3;varying float vNy3,vTop3,vPh3;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvPh3=aPh;'+T3GL.fade+'\n#ifdef T3FADE\ntransformed*=1.-'+(T3.imp?'smoothstep(.05+aPh*.55,.45+aPh*.55,vF3)':'smoothstep(aPh*.6,aPh*.6+.4,vF3)')+';\n#endif\n#ifdef T3N\nfloat fn3=smoothstep(uFn3.x,uFn3.y,distance(c3,uCam3));transformed*=aDn>.5?1.-smoothstep(.5+aPh*.45,.54+aPh*.45,fn3):smoothstep(.01+aPh*.45,.05+aPh*.45,fn3);\n#endif\nvLp3=position;'+(wind?'float a3=sin(uT*(1.1+aPh)+aPh*40.+c3.x*.21+c3.z*.17)*uWind3*.55;vU3=mat2(cos(a3),sin(a3),-sin(a3),cos(a3))*(uv-.5)+.5;':'vU3=uv;'));
  const frag='vec4 l3=texture2D(uLeaf,'+(look==='needle'?T3GL.uvN:'vU3')+');if(l3.T3A<.3)discard;';
  const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});m.defines=def;
  m.onBeforeCompile=sh=>{add(sh,'uCam3','uF3','uL3','uLeaf','uWind3','uTr3','uT','uSnow','uSn3','uFn3','uDp3');
    sh.vertexShader=vert(sh,true).replace('vLp3=position;','vLp3=position;vNy3=inverseTransformDirection(transformedNormal,viewMatrix).y;\n#ifdef T3FADE\nvTop3='+T3GL.top+';\n#else\nvTop3=0.;\n#endif\n').replace('#include <shadowmap_vertex>','#ifdef USE_SHADOWMAP\nvec4 wp3=worldPosition;worldPosition.xyz+=uL3*2.;\n#endif\n#include <shadowmap_vertex>\n#ifdef USE_SHADOWMAP\nworldPosition=wp3;\n#endif');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uLeaf;uniform float uSnow,uTr3;uniform vec3 uSn3,uDp3;varying vec2 vU3;varying vec3 vLp3;varying float vNy3,vTop3,vPh3;'+T3GL.rf+T3GL.vn)
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+frag)
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=(.68+.32*smoothstep(-1.,.9,vLp3.y))*mix(.8,1.,smoothstep(.1,.85,length(vLp3)))*(.72+.42*l3.T3S)*(.86+.2*smoothstep(.3,1.,l3.T3A))*(1.+'+T3.top+'*vTop3);\n#ifdef T3N\nfloat rf3=smoothstep(.2,.95,t3Rf(vLp3)),n3=t3Vn(vU3*vec2(7.,22.)+vPh3*31.);\ndiffuseColor.rgb*=mix(uDp3.x,uDp3.y,rf3)*(gl_FrontFacing?1.:uDp3.z)*(.88+.24*fract(vPh3*3.7))*mix(vec3(.94,1.04,.92),vec3(1.05,.97,1.06),fract(vPh3*7.31));\ndiffuseColor.rgb=mix(diffuseColor.rgb,'+C(T3.snow)+'*(.86+.14*vPh3)*mix(.6,1.,rf3),uSnow*.9*smoothstep(-.3,.45,vNy3)*(gl_FrontFacing?1.:min(1.,uSn3.x+uSn3.y*vU3.y))*smoothstep(.55,.85,l3.g)*smoothstep(.38,.62,n3));\n#else\ndiffuseColor.rgb=mix(diffuseColor.rgb,'+C(T3.snow)+',uSnow*.9*smoothstep(-.3,.45,vNy3));\n#endif')
      .replace('#include <normal_fragment_begin>','float faceDirection=gl_FrontFacing?1.:-1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n#if NUM_DIR_LIGHTS>0\ndiffuseColor.rgb*=mix('+C(T3.shade)+','+C(T3.sun)+',smoothstep(0.,1.,dot(normal,directionalLights[0].direction)));\n#endif')
      .replace('#include <lights_lambert_pars_fragment>',T3GL.lambert).replace('if(l3.T3A<.3)discard;','if(l3.T3A*t3Near()<.3)discard;');
    T3GL.near(sh,U);};
  const dm=new THREE.MeshDepthMaterial();dm.defines=def;
  dm.onBeforeCompile=sh=>{add(sh,'uCam3','uF3','uLeaf','uFn3');sh.vertexShader=vert(sh,false);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uLeaf;varying vec2 vU3;varying float vPh3;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+frag);};
  return S.mats[key]={mat:m,depth:dm};}
function trees3Init(W){
  if(PHONE||!W.treeData||!W.treeData.length||!W.treeData.every(t=>t.cr&&t.k!=null))return;
  const crown=W.treeData[0].cr[0].material,U=t3Shared().U,add=(sh,...k)=>{for(const n of k)sh.uniforms[n]=U[n];};
  // the blob grows out of the crown centre as the cards shrink into it, in colour and in the shadow map. Seen from above, where
  // the card crown is see-through to its shaded inside and reads darker and lacier, a core blob (not casting shadows) fills it.
  const ob=crown.onBeforeCompile,fadeBlob=(sh,core)=>{add(sh,'uCam3','uF3');
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+T3GL.pars).replace('#include <begin_vertex>','#include <begin_vertex>\n'+T3GL.fade+
      (T3.imp?'float s3=0.;':'float s3=smoothstep(0.,.5,vF3);')+(core?'s3=max(s3,'+T3.core+'*'+T3GL.top+(T3.imp?'*(1.-smoothstep(0.,.5,vF3))':'')+');':'')+'transformed*=s3;');};
  // as a core only, the blob's blocky per-cell shade would show through the leaves as facets: a leaf-sized speckle instead
  crown.onBeforeCompile=sh=>{ob(sh);fadeBlob(sh,true);T3GL.near(sh,U,true);if(T3.imp)sh.fragmentShader=sh.fragmentShader.replace('*(.8+.35*lh(floor(vLp*9.)))','*'+T3.coreSh+'*(.82+.3*lh(floor(vLp*34.)))');};
  const blobDepth=new THREE.MeshDepthMaterial();blobDepth.onBeforeCompile=sh=>fadeBlob(sh,false);
  for(const t of TREES)if(t.L&&t.L.material===crown)t.L.customDepthMaterial=blobDepth;
  const mk=shape=>{const {mat,depth}=t3Mat(shape==='ball'||shape==='weep'?'leaf':'needle',true),M=new THREE.InstancedMesh(t3Cloud(shape),mat,T3.cap);M.instanceMatrix.setUsage(THREE.DynamicDrawUsage);M.count=0;M.visible=false;
    M.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(T3.cap*3),3);M.instanceColor.setUsage(THREE.DynamicDrawUsage);
    M.frustumCulled=false;M.castShadow=M.receiveShadow=true;M.customDepthMaterial=depth;worldGroup.add(M);return M;};
  const grid=new Map();for(const t of W.treeData){const k=Math.floor(t[0]/16)+','+Math.floor(t[1]/16);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(t);}
  // one mesh per trees2 crown slot: round, weeping, tiered cone
  const m=[mk('ball'),mk('weep'),mk('cone'),mk('cone2')];t3={U,m,ao:[...m,...TREES.map(t=>t.L).filter(m=>m&&m.material===crown)],grid,x:1e9,y:0,z:0,L:-1,dirty:true};
}
function trees3Update(){
  if(!t3S)return;
  const L=PERF.level,R=T3.R[L],cp=camera.position,U=t3S.U;
  if(R>0)U.uF3.value.set(R-T3.band,R);else U.uF3.value.set(-2,-1);
  const Rn=T3.near[L];if(Rn>0)U.uFn3.value.set(Rn-T3.nb,Rn);else U.uFn3.value.set(-2,-1);
  U.uCam3.value.copy(cp);
  const pv=U.uPv3.value.set(player.x,GY(player.x,player.z)+1.1,player.z);
  if(typeof FPH!=='undefined'&&FPH.on||pv.distanceTo(cp)>14)pv.set(0,0,0);
  else{camera.updateMatrixWorld();pv.applyMatrix4(camera.matrixWorldInverse);const l=pv.length();pv.multiplyScalar(Math.max(0,l-.5)/l);}U.uL3.value.subVectors(sun.position,sun.target.position).normalize();U.uWind3.value=.4+.6*(weather.kind==='clear'?0:weather.amt);
  const S=t3;if(!S)return;
  if(!S.dirty&&S.L===L&&Math.hypot(cp.x-S.x,cp.y-S.y,cp.z-S.z)<T3.move)return;
  S.dirty=false;S.L=L;S.x=cp.x;S.y=cp.y;S.z=cp.z;
  for(const M of S.m){M.count=0;M.geometry.setDrawRange(0,Math.round(M.geometry.userData.cards*T3.n[L])*6);}
  const r=R+T3.move+2,i0=Math.floor((cp.x-r)/16),i1=Math.floor((cp.x+r)/16),j0=Math.floor((cp.z-r)/16),j1=Math.floor((cp.z+r)/16);
  if(R>0)for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=S.grid.get(i+','+j);if(!l)continue;
    for(const t of l){const [B,k]=t.cr,a=B.instanceMatrix.array,o=k*16,d=Math.hypot(a[o+12]-cp.x,a[o+13]-cp.y,a[o+14]-cp.z);if(d>r)continue;
      const s=T2K[t.k].slot;for(const M of s===2&&Rn>0&&d<=Rn+T3.move+2?[S.m[2],S.m[3]]:[S.m[s]]){if(M.count>=T3.cap)continue;
      M.instanceMatrix.array.set(a.subarray(o,o+16),M.count*16);M.instanceColor.array.set(B.instanceColor.array.subarray(k*3,k*3+3),M.count*3);M.count++;}}}
  for(const M of S.m){M.visible=M.count>0;M.instanceMatrix.needsUpdate=M.instanceColor.needsUpdate=true;}
}
const _gfxRender3=gfxRender;
gfxRender=function(){trees3Update();_gfxRender3();};
// a falling crown moves every frame: its cards follow
const _updateFalling3=updateFalling;
updateFalling=function(dt){_updateFalling3(dt);if(t3&&falling.some(f=>!f.done))t3.dirty=true;};
// GTAO's normal pass draws with one override material: a card would be a solid square there and a faded-out blob would still
// darken the leaves and sky in front of it, so crowns stay out of it (trunks, ground and walls keep their AO)
const _perfAOVis3=perfAOVis;
perfAOVis=function(){_perfAOVis3.call(this);if(t3)for(const M of t3.ao)if(M.visible){M.visible=false;this._visibilityCache.push(M);}};
