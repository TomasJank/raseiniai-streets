// ---------- mhchars: near townsfolk are MakeHuman people (CC0/CC-BY, generated in Blender with MPFB) ----------
// The player wears one of the Quaternius looks (L switches). Everyone else near the camera keeps an invisible Quaternius rig, so
// chars/clothes/fixgear behaviour and clips are untouched; a MakeHuman body is posed from that rig every frame.
// Retarget: MPFB's game_engine rig has the UAL bone names. Each MakeHuman bone is first swung to point where the UAL bone
// points at rest, then follows the UAL bone's world rotation change from its rest pose.
// One person, one body: a look names its MakeHuman body (look.mh) from the moment it is made, and the far instanced figure is
// coloured, dressed and sized from that body, with the same per-person tint the near shader applies.
const MH={ready:false,busy:false,vars:[],by:{},all:[],cnt:{},seq:0,on:[],ms:0,n:0,pl:[],
  meta:/*MH_META*/[]};
MH.meta.forEach((m,k)=>{if(m.player||m.who)return;MH.all.push(k);(MH.by[m.sex+m.age]||(MH.by[m.sex+m.age]=[])).push(k);});
// MakeHuman textures are far darker than the game's flat colours and go black in shade: lift the dark tones
const MH_LIFT='diffuseColor.rgb=pow(diffuseColor.rgb,vec3(.6))*1.5;',MH_FAR_H=1.756;// top of the instanced figure's hair at look.s=1
const MH_LIN=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);});
// body regions: 0 head, 1 hand, 3 upper arm, 4 forearm by heaviest bone; the trunk and legs by where the cloth is: 2 the middle of the
// trunk from the navel up (its sides go with the upper arm: braces, shoulders), 5 hips, 6 thigh, 7 calf, 8 foot
const MH_BONE=[['head',0],['neck',0],['hand',1],['index',1],['middle',1],['ring',1],['pinky',1],['thumb',1],['spine_02',2],['spine_03',2],['clavicle',2],['upperarm',3],['lowerarm',4],['thigh',6],['calf',7],['foot',8],['ball',8]];
// which palette entry colours each part of the instanced figure (PARTS 0..18; the hat goes by its option)
const MH_PART=['hips','top','skin','skin','hair','hair','uarm','fore','skin','uarm','fore','skin','thigh','shin','shoe','thigh','shin','shoe','skirt'];
const MH_DYE=[[.62,.7,.86],[.9,.8,.62],[.66,.8,.68],[.88,.66,.66],[.55,.56,.6],[.8,.72,.86],[.95,.9,.8],[.5,.58,.74]];
// Every mesh of one body in its bind pose: area and mean drawn colour (after the lift) per region, sampled at triangle centres,
// how low it hangs on the legs (hem) and how far down the arm it reaches (0 shoulder, 1 wrist).
function mhMeasure(root,raw){
  root.updateMatrixWorld(true);
  const J={};root.traverse(n=>{if(n.isBone){const p=n.getWorldPosition(new THREE.Vector3());p.x=Math.abs(p.x);J[n.name.toLowerCase()]=p;}});
  const hip=J.thigh_l.y,knee=J.calf_l.y,ankle=J.foot_l.y,S=J.upperarm_l,W=J.hand_l.clone().sub(S),W2=W.lengthSq(),navel=hip+.25*(J.neck_01.y-hip),side=.55*S.x,fwd=Math.sign(J.ball_l.z-J.foot_l.z)||1,chest=J.spine_03.z*fwd;
  const out=[],v=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3(),uv=new THREE.Vector2(),cv=document.createElement('canvas'),N=cv.width=cv.height=64,cx=cv.getContext('2d',{willReadFrequently:true});
  root.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const g=o.geometry,P=g.attributes.position,UV=g.attributes.uv,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,ix=g.index,n=P.count,pos=new Float32Array(n*3),reg=new Uint8Array(n);
    const br=o.skeleton.bones.map(b=>{const nm=b.name.toLowerCase(),e=MH_BONE.find(e=>nm.startsWith(e[0]));return e?e[1]:5;});
    let y0=1e9,y1=-1e9;
    for(let i=0;i<n;i++){let b=0,w=-1;for(let j=0;j<4;j++)if(SW.getComponent(i,j)>w){w=SW.getComponent(i,j);b=SI.getComponent(i,j);}
      reg[i]=br[b];o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);v.toArray(pos,i*3);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);}
    const map=o.material.map,col=o.material.color||{r:1,g:1,b:1};let px=null,blind=false;
    if(map&&UV)try{cx.clearRect(0,0,N,N);cx.drawImage(map.image,0,0,N,N);px=cx.getImageData(0,0,N,N).data;map.updateMatrix();}catch(e){blind=true;}
    const A=new Float64Array(9),T=new Float64Array(9),Hs=Array.from({length:9},()=>({}));let tot=0,clear=0,hem=1e9,reach=-1e9;
    for(let t=0,m=ix?ix.count:n;t<m;t+=3){
      const a=ix?ix.getX(t):t,b=ix?ix.getX(t+1):t+1,c=ix?ix.getX(t+2):t+2;
      e1.set(pos[b*3]-pos[a*3],pos[b*3+1]-pos[a*3+1],pos[b*3+2]-pos[a*3+2]);e2.set(pos[c*3]-pos[a*3],pos[c*3+1]-pos[a*3+1],pos[c*3+2]-pos[a*3+2]);
      const ar=e1.cross(e2).length()/2,y=(pos[a*3+1]+pos[b*3+1]+pos[c*3+1])/3,low=reg[a]>4,trunk=low?y>=navel:reg[a]===2,
        r=trunk?Math.abs(pos[a*3]+pos[b*3]+pos[c*3])/3<side?2:3:low?y>=hip?5:y>=knee?6:y>=ankle+.04?7:8:reg[a];tot+=ar;T[r]+=ar;
      let R=1,G=1,B=1;
      if(px){uv.set((UV.getX(a)+UV.getX(b)+UV.getX(c))/3,(UV.getY(a)+UV.getY(b)+UV.getY(c))/3).applyMatrix3(map.matrix);
        const k=((((uv.y%1)+1)%1*N|0)*N+(((uv.x%1)+1)%1*N|0))*4;
        if(px[k+3]<128){clear+=ar;continue;}
        if(raw){R=px[k]/255;G=px[k+1]/255;B=px[k+2]/255;}else{R=MH_LIN[px[k]];G=MH_LIN[px[k+1]];B=MH_LIN[px[k+2]];}}
      if(low)hem=Math.min(hem,y);else if(reg[a]>2)reach=Math.max(reach,v.set(Math.abs(pos[a*3]),pos[a*3+1],pos[a*3+2]).sub(S).dot(W)/W2);
      if(raw){R*=col.r;G*=col.g;B*=col.b;}else{R=Math.pow(R*col.r,.6)*1.5;G=Math.pow(G*col.g,.6)*1.5;B=Math.pow(B*col.b,.6)*1.5;}A[r]+=ar;
      // the top's colour is the front's: a bib, an open jacket or a print is what a passer-by sees
      if(r===2&&(pos[a*3+2]+pos[b*3+2]+pos[c*3+2])/3*fwd<chest)continue;
      const q=(Math.min(7,R/.1875|0)*8+Math.min(7,G/.1875|0))*8+Math.min(7,B/.1875|0),h=Hs[r][q]||(Hs[r][q]=[0,0,0,0]);h[0]+=ar;h[1]+=R*ar;h[2]+=G*ar;h[3]+=B*ar;}
    out.push({o,name:(o.name+' '+(o.material.name||'')).toLowerCase(),A,T,Hs,tot,clear,y0,y1,hem,reach,blind});});
  out.mid=[(hip+knee)/2,(knee+ankle)/2];out.knee=knee;return out;
}
// What the meshes are (hair and lash cards, eyes, hat, clothes) and what the body shows from afar. Palette colours are linear and
// as drawn, each with the tint group of the garment it comes from: t tops, dresses and skirts; l trousers and one-piece suits; h hair.
function mhForm(M,meta,root,pre){
  const hairN=(meta.hair||'\0').toLowerCase(),ALL=[0,1,2,3,4,5,6,7,8];
  // mean colour, or with dom the colour most of the cloth has: on the chest a white shirt under a blue bib is blue from afar, not
  // grey-blue (a patterned skirt is better as its mean). Colours are binned 8 levels a channel; the bin whose 3x3x3 neighbourhood
  // holds most area gives the mean of that neighbourhood
  const mean=(m,rs,dom)=>{const H={};for(const r of rs)for(const q in m.Hs[r]){const h=m.Hs[r][q],o=H[q]||(H[q]=[0,0,0,0]);for(let j=0;j<4;j++)o[j]+=h[j];}
    let best=null,ba=0;
    if(!dom){best=[0,0,0,0];for(const q in H)for(let t=0;t<4;t++)best[t]+=H[q][t];ba=best[0];}
    else for(const q in H){const x=q>>6,y=q>>3&7,z=q&7,s=[0,0,0,0];
      for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const n=H[(x+i)*64+(y+j)*8+z+k];if(n&&x+i>=0&&x+i<8&&y+j>=0&&y+j<8&&z+k>=0&&z+k<8)for(let t=0;t<4;t++)s[t]+=n[t];}
      if(s[0]>ba){ba=s[0];best=s;}}
    return best?[best[1]/ba,best[2]/ba,best[3]/ba]:null;};
  const named=m=>/hair|brow|lash/.test(m.name),body=M.filter(m=>!named(m)).reduce((a,b)=>b.T[1]>a.T[1]?b:a),skull=body.y1;
  for(const m of M){m.head=m.T[0]>.9*m.tot;
    // stock MakeHuman hair has no "hair" in its name. Otherwise a card is a mesh with holes in its texture that stays on the head,
    // or hangs from the crown without sleeves or legs (long hair is weighted to the back); glasses are not
    const crown=m.y1>skull-.03&&m.tot-m.T[0]-m.T[2]-m.T[3]<.1*m.tot,stock=m.name.includes(hairN)||/\b(bob|braid|short|long|ponytail|afro)\d/.test(m.name);
    m.card=named(m)||m!==body&&(m.head||crown)&&(stock||m.clear>.2*m.tot)&&!/glass|optic/.test(m.name);
    m.eye=m.head&&!m.card&&/eye|low-?poly/.test(m.name);
    m.shoe=m.T[7]+m.T[8]>.9*m.tot&&m.T[8]>.2*m.tot;}
  const plain=M.filter(m=>!m.card&&!m.eye),skirt=m=>!m.shoe&&/skirt|dress/.test(m.name);
  const hair=M.filter(m=>m.card&&!/brow|lash/.test(m.name)&&m.y1>skull-.03).sort((a,b)=>b.tot-a.tot)[0];
  const hat=plain.find(m=>m.head&&m.y1>skull+.01&&!/glass|optic/.test(m.name)),wear=plain.filter(m=>!m.head&&m!==body&&!/cape/.test(m.name));
  // a cape hangs behind the body: it is not what the far figure wears, and has no front to take a top colour from
  const listed=m=>!meta.tint||meta.tint.some(s=>m.name.includes(String(s).toLowerCase()));
  for(const m of wear){const legs=m.T[5]+m.T[6]+m.T[7]>.5*m.tot&&!skirt(m);
    m.k=!listed(m)||m.shoe&&!meta.tint?null:m.shoe||legs?'l':'t';}
  if(hat)hat.k=meta.tint&&listed(hat)?'t':null;
  for(const m of M)if(m.card&&!/lash/.test(m.name))m.k='h';
  const skin={c:mean(body,ALL)||[.8,.6,.5],k:null};
  // a region shows the garment that has most cloth there, or skin where no hem or sleeve gets halfway
  const soft=wear.filter(m=>!m.shoe),hem=Math.min(...soft.map(m=>m.hem)),reach=Math.max(...soft.map(m=>m.reach)),boot=wear.find(m=>m.shoe&&m.y1>M.mid[1]);
  const win=(rs,ok=true,pool=soft,dom)=>{let b=null,ba=0;if(ok)for(const m of pool){const a=rs.reduce((s,r)=>s+m.A[r],0);if(a>ba){ba=a;b=m;}}return b?{c:mean(b,rs,dom),k:b.k}:skin;};
  const arm=win([3,4],reach>=.15);
  let neck=skull-.25;root.traverse(n=>{if(n.isBone&&/^neck/i.test(n.name))neck=n.getWorldPosition(new THREE.Vector3()).y;});
  // the far figure draws a dress that ends above the knee as its skirt cone: the thighs below its hem show what is under it
  const leg=soft.filter(m=>!skirt(m)||m.hem<=M.knee);
  const pal={skin,top:win([2],true,soft,true),uarm:arm,fore:reach>=.7?arm:skin,hips:win([5]),thigh:win([6],Math.min(...leg.map(m=>m.hem))<=M.mid[0],leg),shin:boot?win([7],true,[boot]):win([7],hem<=M.mid[1]),shoe:win([8],true,wear.filter(m=>m.shoe)),
    hair:hair&&mean(hair,ALL)?{c:mean(hair,ALL),k:'h'}:skin,hat:hat?{c:mean(hat,ALL),k:hat.k}:{c:[.15,.15,.15],k:null}};
  const fl=(k,d)=>typeof meta[k]==='boolean'?meta[k]:d;
  if(meta.bare_legs===true)pal.shin=skin;else if(meta.bare_legs===false&&pal.shin===skin)pal.shin=pal.thigh;
  // the instanced skirt is a cone from the waist (.552 of the height) a quarter of the height long: sk stretches it to the real hem
  const sk=soft.filter(skirt).sort((a,b)=>a.hem-b.hem)[0];
  pal.skirt=sk?win([5,6,7],true,[sk]):pal.thigh!==skin?pal.thigh:pal.hips;
  // textures that cannot be read back (a compressed format) leave the palette from the JSON in charge
  return{h:meta.height||skull,hm:skull,sk:clamp((.552-(sk?sk.hem:hem)/skull)/.25,.35,1.75),skirt:fl('skirt',wear.some(skirt)),long:fl('long_hair',!!hair&&hair.y0<neck-.03),hat:fl('hat',!!hat),
    pal:pre.pal&&M.some(m=>m.blind)?pre.pal:pal};
}
// the same from the JSON alone, for the seconds before the models decode. pal hex is the value on screen, so it goes in unconverted
function mhPre(m){
  const hx=s=>s?[0,2,4].map(j=>parseInt(String(s).replace('#','').slice(j,j+2),16)/255):null,p=m.pal;let pal=null;
  if(p&&p.skin&&p.top&&p.legs){const skin={c:hx(p.skin),k:null},top={c:hx(p.top),k:'t'},legs={c:hx(p.legs),k:m.skirt?'t':'l'};
    pal={skin,top,uarm:top,fore:top,hips:legs,thigh:legs,skirt:legs,shin:m.bare_legs?skin:legs,shoe:{c:hx(p.shoe)||[.1,.1,.1],k:null},hair:p.hair?{c:hx(p.hair),k:'h'}:skin,hat:{c:[.15,.15,.15],k:null}};}
  return{h:m.height,hm:m.height,sk:1,skirt:!!m.skirt,long:!!m.long_hair,hat:!!m.hat,pal};
}
MH.pre=MH.meta.map(mhPre);
const mhF=look=>{const v=MH.vars[look.mh];return v&&v.F||MH.pre[look.mh];};
async function mhInit(){
  const gs=await Promise.all(MH.meta.map((m,k)=>ASSETS.load(m.id||'mh_'+String(k).padStart(2,'0'))));
  gs.forEach((g,k)=>{
    const m=MH.meta[k],v={k,meta:m,scene:g.scene,rest:{}},M=mhMeasure(g.scene,m.player),F=mhForm(M,m,g.scene,MH.pre[k]);
    // the sole: up to 64 of the vertices it stands on in the bind pose, spread over both feet ([mesh, vertex])
    {const lo=Math.min(...M.map(q=>q.y0))+.01,c=[];let n=0;
      g.scene.traverse(o=>{if(!o.isSkinnedMesh)return;const P=o.geometry.attributes.position,k=n++;
        for(let i=0;i<P.count;i++)if(_mv.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld).y<=lo)c.push([k,i]);});
      v.sole=c.filter((_,i)=>i%Math.ceil(c.length/64)===0);}
    for(const{o,card,eye,k:tint}of M){
      // the exporter marks every material blended, which shows the mouth through the face; only cards need alpha
      const src=o.material,base={map:src.map,color:src.color,vertexColors:!!o.geometry.attributes.color,alphaTest:card?.5:0,side:card?THREE.DoubleSide:THREE.FrontSide,name:src.name};
      // the player's skin and trainers keep their normal and roughness maps (flat cloth stays Lambert: the standard sheen browns black
      // cloth in sun). look2's lk2 decodes every colour from sRGB, so the player's maps are read raw (decoded once); the townsfolk's are
      // decoded twice, which MH_LIFT and their colours were tuned on
      const mat=m.player&&src.normalMap?new THREE.MeshStandardMaterial({...base,normalMap:src.normalMap,normalScale:src.normalScale,roughnessMap:src.roughnessMap,roughness:src.roughness,metalness:0}):new THREE.MeshLambertMaterial(base);
      if(mat.map)mat.map.colorSpace=m.player?THREE.NoColorSpace:THREE.SRGBColorSpace;
      // eyes keep their own colours: lifted, a brown iris turns red. The player's looks are not MakeHuman textures and are not lifted
      if(!eye&&!m.player){mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+MH_LIFT);};
        mat.customProgramCacheKey=()=>'mhlift'+(card?'a':'');}
      if(m.player&&/sweat_jacket|trouser/i.test(src.name))mat.userData.stripes=true;
      // the owner did not want the flat cap; the model still carries it, so it is only hidden
      if(m.player&&/newsboy|cap/i.test(o.name))o.visible=false;
      if(!m.player&&tint)o.userData.mhT=tint;
      o.material=mat;o.castShadow=true;o.frustumCulled=false;}
    MH.vars.push(v);
    v.F=F;if(m.player){mhStripes(g.scene,m.stripes);MH.pl.push(v);}});
  MH.player=MH.pl[save.body]||MH.pl[0];PLAYER_LOOK.male=MH.player.meta.sex!=='f';mhPlayerFar();
  MH.ready=true;
  peds.forEach((p,i)=>mhApply(p.look,i));
}
// The player's far figure in the colours of the body worn: the tracksuit keeps marozas' colours, the other looks take the palette
// measured from their body (untinted, raw texels as their maps are drawn), and long hair where the body has it
function mhPlayerFar(){
  const v=MH.player;
  if(v===MH.pl[0]){delete PLAYER_LOOK.long;dress(PLAYER_I,MZ.col);return;}
  PLAYER_LOOK.long=v.F.long;
  PARTS.forEach((p,k)=>{const c=v.F.pal[MH_PART[k]||(p.opt==='hat'?'hat':'')];if(c)pedMesh[k].setColorAt(PLAYER_I,_pc.setRGB(c.c[0],c.c[1],c.c[2]));});
  pedMesh.forEach(m=>{if(m.instanceColor)m.instanceColor.needsUpdate=true;});
}
// Three white stripes down the sleeves and trouser legs of the player's tracksuit. Each vertex gets its distance round the
// limb from the outer line (top of the arm in the A-pose, outside of the leg) and its limb weight; the shader draws the bands.
// A look's JSON can set their grey (white) and widen them (width: a factor on every band edge)
function mhStripes(root,S={}){
  root.updateMatrixWorld(true);
  const bp={};root.traverse(n=>{if(n.isBone)bp[n.name.toLowerCase()]=n.getWorldPosition(new THREE.Vector3());});
  const box=new THREE.Box3().setFromObject(root),U=(box.max.y-box.min.y)/1.8;
  const SEG={upperarm:['upperarm','lowerarm',0],lowerarm:['lowerarm','hand',0],thigh:['thigh','calf',1],calf:['calf','foot',1]};
  const v=new THREE.Vector3(),a=new THREE.Vector3(),ref=new THREE.Vector3(),side=new THREE.Vector3(),rad=new THREE.Vector3();
  root.traverse(o=>{
    if(!o.isSkinnedMesh||!o.material.userData.stripes)return;
    const g=o.geometry,P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,names=o.skeleton.bones.map(b=>b.name.toLowerCase()),out=new Float32Array(P.count*2);
    for(let i=0;i<P.count;i++){
      let W=0,best=null,bw=0;
      for(let j=0;j<4;j++){const w=SW.getComponent(i,j),n=names[SI.getComponent(i,j)]||'',k=n.slice(0,-2);if(SEG[k]&&/_[lr]$/.test(n)){W+=w;if(w>bw){bw=w;best=n;}}}
      out[i*2]=1;out[i*2+1]=W;if(!best)continue;
      const[s0,s1,leg]=SEG[best.slice(0,-2)],sfx=best.slice(-2),A=bp[s0+sfx],B=bp[s1+sfx];
      v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld).sub(A);a.copy(B).sub(A).normalize();
      ref.set(leg?Math.sign(A.x)||1:0,leg?0:1,0).addScaledVector(a,-ref.dot(a)).normalize();side.crossVectors(a,ref);
      rad.copy(v).addScaledVector(a,-v.dot(a));
      // where the angle wraps (+-pi, the inner side) a triangle interpolates through 0 and draws stripe dots along the inseam, the fly
      // and the inner sleeve: no stripe there
      const t=Math.atan2(rad.dot(side),rad.dot(ref));out[i*2]=t*rad.length()/U;if(Math.abs(t)>2.4)out[i*2+1]=0;}
    g.setAttribute('mhs',new THREE.BufferAttribute(out,2));
    const m=o.material,lift=m.onBeforeCompile,wh=(S.white??.92).toFixed(2),e=a=>(a*(S.width??1)).toFixed(4);
    m.onBeforeCompile=sh=>{lift(sh);
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 mhs;varying vec2 vMhs;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMhs=mhs;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vMhs;')
        .replace('#include <map_fragment>','#include <map_fragment>\n{float d=abs(vMhs.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3('+wh+'),step(.5,vMhs.y)*(1.-smoothstep('+e(.0085)+','+e(.0095)+',d)+smoothstep('+e(.0225)+','+e(.0235)+',d)*(1.-smoothstep('+e(.0405)+','+e(.0415)+',d))));}');};
    m.customProgramCacheKey=()=>'mhstripes'+wh+e(1);});
}
const _mq=new THREE.Quaternion(),_mq2=new THREE.Quaternion(),_mv=new THREE.Vector3(),_ms=new THREE.Vector3();
// rest pose of the UAL rig a person uses, relative to its root object. Inverse bind matrices only give bones relative to each
// other (their frame differs between the mannequins and the re-rigged outfits), so the skeleton's top bone, which no clip
// moves, anchors them in the root object's space.
function mhSrcRest(st){
  let sk=null;st.o.traverse(n=>{if(!sk&&n.isSkinnedMesh)sk=n;});
  st.o.updateMatrixWorld(true);
  const bs=sk.skeleton.bones,inv=sk.skeleton.boneInverses,top=bs.findIndex(b=>!(b.parent&&b.parent.isBone));
  const anchor=new THREE.Matrix4().copy(st.o.matrixWorld).invert().multiply(bs[top].matrixWorld).multiply(inv[top]),r={};
  bs.forEach((b,k)=>{const m=new THREE.Matrix4().multiplyMatrices(anchor,new THREE.Matrix4().copy(inv[k]).invert());
    const p=new THREE.Vector3(),q=new THREE.Quaternion();m.decompose(p,q,_ms);r[b.name.toLowerCase()]={p,q,m,name:b.name,parent:b.parent&&b.parent.isBone?b.parent.name.toLowerCase():null};});
  return r;
}
const MH_FEET=['foot_l','foot_r','ball_l','ball_r'];
// the MakeHuman rest swung onto the UAL rest directions, per variant and per UAL rig (one sex has several: the outfits are
// re-rigged, and their bone sets differ, so a rig is known by its bone names; rigs sharing them share the alignment)
const MH_AIM={pelvis:'spine_01',spine_03:'neck_01',hand_l:'middle_01_l',hand_r:'middle_01_r',foot_l:'ball_l',foot_r:'ball_r',root:'pelvis'};
function mhAligned(v,src){
  const key=src.key||(src.key=Object.keys(src).sort().join());
  if(v.rest[key])return v.rest[key];
  const o=ASSETS.clone(v.scene);o.updateMatrixWorld(true);
  const bones=[];o.traverse(n=>{if(n.isBone&&src[n.name.toLowerCase()])bones.push(n);});
  const has=new Set(bones),depth=b=>{let d=0;for(let p=b.parent;p;p=p.parent)d++;return d;};
  bones.sort((a,b)=>depth(a)-depth(b));
  for(const t of bones){
    // collarbones keep their own rest: the UAL ones start lower and point up, which hunches MakeHuman shoulders to the ears
    if(/^clavicle/i.test(t.name))continue;
    const kids=t.children.filter(c=>has.has(c)),want=MH_AIM[t.name.toLowerCase()];
    const c=kids.find(c=>c.name.toLowerCase()===want)||(kids.length===1?kids[0]:null);if(!c)continue;
    o.updateMatrixWorld(true);
    const dt=c.getWorldPosition(new THREE.Vector3()).sub(t.getWorldPosition(new THREE.Vector3())).normalize();
    const ds=src[c.name.toLowerCase()].p.clone().sub(src[t.name.toLowerCase()].p).normalize();
    const w=new THREE.Quaternion().setFromUnitVectors(dt,ds).multiply(t.getWorldQuaternion(new THREE.Quaternion()));
    t.quaternion.copy(t.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w));}
  o.updateMatrixWorld(true);
  const names=bones.map(b=>b.name),q={};for(const b of bones)q[b.name]=b.getWorldQuaternion(new THREE.Quaternion());
  const pel=bones.find(b=>b.name==='pelvis');
  const R={names,q,hip0:pel.position.clone(),k:pel.getWorldPosition(new THREE.Vector3()).y/src.pelvis.p.y};
  return v.rest[key]=R;
}
// Per-person variation: one affine colour change (hue turn, saturation, brightness, a dye, a lift) per tint group. The near
// shader applies it to the garment and the far palette gets the same matrix, so both stay one person. Skin is never in a group.
function mhAffine(hue,sat,gain,dye=[1,1,1],off=0){
  const c=Math.cos(hue),s=Math.sin(hue),L=[.213,.715,.072],
    H=[.213+c*.787-s*.213,.715-c*.715-s*.715,.072-c*.072+s*.928,.213-c*.213+s*.143,.715+c*.285+s*.14,.072-c*.072-s*.283,.213-c*.213-s*.787,.715-c*.715+s*.715,.072+c*.928+s*.072];
  return{M:new THREE.Matrix3().set(...H.map((h,k)=>gain*dye[k/3|0]*(L[k%3]*(1-sat)+h*sat))),O:new THREE.Vector3(off,off,off)};
}
function mhVary(look){
  if(look.mhX)return look.mhX;
  const u=k=>hash('mh'+look.mhN+':'+k),grey=look.age==='old'&&!(look.male===false&&u(10)<.25),fair=u(15)<.3;
  return look.mhX={
    t:mhAffine(u(1)<.4?(u(2)-.5)*.9:u(2)*TAU,.4+.45*u(3),.75+.4*u(4),u(5)<.5?undefined:MH_DYE[u(6)*MH_DYE.length|0]),
    l:mhAffine((u(7)-.5)*.5,.5+.4*u(8),.7+.45*u(9)),
    h:grey?mhAffine(0,.12,1.3+u(11),undefined,.1+.2*u(12)):mhAffine((u(13)-.5)*.3,.6+.5*u(14),fair?1.6+u(16):.6+.7*u(16),fair?[1,.92,.7]:undefined)};
}
function mhPal(look){
  if(look.mhP)return look.mhP;
  const F=mhF(look);if(!F.pal)return null;
  const X=mhVary(look),P={};
  for(const n in F.pal){const e=F.pal[n],x=e.k&&X[e.k];P[n]=x?_mv.fromArray(e.c).applyMatrix3(x.M).add(x.O).max(_ms.set(0,0,0)).toArray():e.c;}
  return look.mhP=P;
}
// Flags, height and colours of the instanced figure from the body. Runs when the look is made and again once the models decode.
function mhApply(look,i){
  if(look.mh==null)return;
  const F=mhF(look),kid=look.age==='kid';
  // the old instanced gear is gone: a far figure shows only what its near body has
  for(const g of['cap','pack','bag','coat','scarf','tail','stick'])look[g]=false;
  look.hat=F.hat;look.long=F.long;look.skirt=F.skirt;look.mhSk=F.sk;
  if(F.h)look.s=clamp(F.h,kid?1:1.5,kid?1.5:1.9)*(.97+.06*hash('mh'+look.mhN+':s'))/MH_FAR_H;
  look.mhP=null;const P=mhPal(look);if(!P)return;
  // straight into the instance colours, unclamped: the lift takes light cloth above 1 and it has to stay there in shade
  PARTS.forEach((p,k)=>{const c=P[MH_PART[k]||(p.opt==='hat'?'hat':'')];if(c)pedMesh[k].setColorAt(i,_pc.setRGB(c[0],c[1],c[2]));});
  pedMesh.forEach(m=>{if(m.instanceColor)m.instanceColor.needsUpdate=true;});
  const hx=c=>_pc.setRGB(Math.min(1,c[0]),Math.min(1,c[1]),Math.min(1,c[2])).getHex();
  charCols(i,{skin:hx(P.skin),shirt:hx(P.top),fore:hx(P.fore),legs:hx(P.hips),shin:hx(P.shin),shoe:hx(P.shoe),hair:hx(P.hair)});
}
// bodies are dealt round robin within sex and age, so every one is used and the street holds as few twins as it can
function mhId(look,i){
  if(look===PLAYER_LOOK||i===FARE_I||!MH.all.length)return look;
  if(look.mh==null){const key=(look.male===false?'f':'m')+(look.age==='kid'||look.age==='old'?look.age:'adult'),a=MH.by[key]||MH.by[key[0]+'adult']||MH.all;
    look.mh=a[(MH.cnt[key]=(MH.cnt[key]||0)+1)%a.length];look.mhN=MH.seq++;}
  mhApply(look,i);return look;
}
function mhPick(look,i){if(look.mh==null)mhId(look,i);return MH.vars[look.mh];}
function mhTinted(base,x){
  const m=base.clone();
  m.onBeforeCompile=sh=>{sh.uniforms.mhM={value:x.M};sh.uniforms.mhO={value:x.O};
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform mat3 mhM;uniform vec3 mhO;').replace('#include <map_fragment>','#include <map_fragment>\n'+MH_LIFT+'diffuseColor.rgb=max(mhM*diffuseColor.rgb+mhO,0.);');};
  m.customProgramCacheKey=()=>'mhtint';return m;
}
function mhAttach(st,i){
  const pl=i===PLAYER_I&&MH.player,v=pl||mhPick(st.look,i),o=ASSETS.clone(v.scene),bone={},mats=[];o.traverse(n=>{if(n.isBone)bone[n.name]=n;});
  const src=st.mhSrc||(st.mhSrc=mhSrcRest(st)),r=mhAligned(v,src);
  // rotations of the non-bone parents (the armature node) relative to the root, measured while the root is still at the origin
  o.updateMatrixWorld(true);const pq={};
  for(const n of r.names){const p=bone[n].parent;if(!r.q[p.name])pq[n]=p.getWorldQuaternion(new THREE.Quaternion());}
  if(!pl){const X=mhVary(st.look);o.traverse(n=>{const k=n.isMesh&&n.userData.mhT;if(k)mats.push(n.material=mhTinted(n.material,X[k]));});}
  const sk=[];o.traverse(n=>{if(n.isSkinnedMesh)sk.push(n);});
  pedMesh[1].add(o);
  // as tall as the instanced figure it replaces
  return{st,look:st.look,v,o,bone,src,r,pq,p0:mhPel(st),mats,sole:v.sole.map(([k,i])=>[sk[k],i]),k:pl?1:st.look.s*MH_FAR_H/v.F.hm};
}
function mhDrop(i){const e=MH.on[i];e.o.removeFromParent();for(const m of e.mats)m.dispose();MH.on[i]=null;}
const _mw={};
const MH_POSE=window.MH_POSE={on:1,pelvisTilt:18,lumbar:18,thorax:0,head:2,feet:.26,knee:4,toe:8,armIn:.2,thumb:1,clear:.035,elbow:.45,hipRoll:6,hipYaw:6,narrow:4,armSwing:.5,runElbow:25,hand:.8,pron:20,
  male:{on:1,pelvisTilt:12,lumbar:-6,thorax:-13,head:10}};
// the climb, jump, fight and kick layers pose in a mixer pass of their own and zero their weights after it, leaving st.clip as it was:
// the largest share any action other than charAnim's base clips had in a pass since mhPosture last read it
function mhLayer(st){
  const mx=st.mx,u=mx.update;mx.lay=0;
  mx.update=function(d){const b=new Set(Object.values(st.act));b.delete(st.act.kick);let t=0,o=0;
    for(let i=0;i<this._nActiveActions;i++){const a=this._actions[i],w=a.getEffectiveWeight();t+=w;if(!b.has(a))o+=w;}
    if(t>0)this.lay=Math.max(this.lay,o/t);return u.call(this,d);};
}
function mhPosture(e){
  const st=e.st,B=e.bone,P=MH_POSE,d2r=Math.PI/180;
  if(st.mx.lay===undefined)mhLayer(st);
  const on=P.on&&!st.one&&/^(idle|walk|jog)$/.test(st.clip)?1-Math.min(1,2*st.mx.lay):0;st.mx.lay=0;
  // the thumbs are not in the clips' rig, so nothing else resets them: they start every frame from their rest
  for(const[b,q]of e.th||(e.th=['l','r'].map(s=>B['thumb_01_'+s]).filter(b=>b).map(b=>[b,b.quaternion.clone()])))b.quaternion.copy(q);
  e.pw=(e.pw||0)+(on-(e.pw||0))*Math.min(1,pedDt*8);const w=e.pw;if(w<.01)return;
  const up=new THREE.Vector3(0,1,0),f=new THREE.Vector3(0,0,1).applyQuaternion(st.o.quaternion).setY(0).normalize(),side=new THREE.Vector3().crossVectors(up,f);
  const turn=(b,axis,deg)=>{if(b)mhTurn(b,new THREE.Quaternion().setFromAxisAngle(axis,deg*d2r*w),1);},pos=b=>b.getWorldPosition(new THREE.Vector3());
  // moving eases too: a climb, a swim or a car door drops the gait to 0 in one frame, and her standing feet would snap in
  const fem=e.v.meta.sex==='f',g=clamp(st.gait||0,0,1),run=smooth(.6,.85,g),mv=smooth(.02,.12,g),moving=e.mv=e.mv==null?mv:e.mv+(mv-e.mv)*Math.min(1,pedDt*8),sw=Math.sin(st.ph||0)*moving;
  // her hips sway; the spine and legs keep their line, so the feet stay where the clip plants them
  if(fem){if(moving>0){turn(B.pelvis,f,P.hipRoll*sw);turn(B.pelvis,up,P.hipYaw*sw);turn(B.spine_01,f,-P.hipRoll*sw);turn(B.spine_01,up,-P.hipYaw*sw);
      for(const n of['thigh_l','thigh_r']){turn(B[n],up,-P.hipYaw*sw);turn(B[n],f,-P.hipRoll*sw);}}
    // a narrower track walking
    for(const s of['l','r']){const t=B['thigh_'+s];if(t)turn(t,f,-Math.sign(pos(t).sub(pos(B.pelvis)).dot(side))*P.narrow*moving);}}
  // her back: the pelvis tips forward and the spine over it is laid out afresh from the side, a small hollow at the waist, the upper back
  // straight, the head up and looking where it did; standing her shoulders come over her hips, moving the clip's own lean (pelvis to neck) is kept.
  // His the same with his own angles (MH_POSE.male): the clips bend his upper back 17-19 degrees standing and walking, 44 running. His upper
  // arms keep the clip's direction in the world while the chest under them straightens (else they swing forward with it)
  const ch=[B.pelvis,B.spine_01,B.spine_02,B.spine_03,B.neck_01,B.Head],Q=fem?P:P.male&&P.male.on?P.male:null;
  if(Q&&ch.every(b=>b)){const ua0=fem?[]:['l','r'].map(s=>B['upperarm_'+s]).filter(b=>b).map(b=>[b,b.getWorldQuaternion(new THREE.Quaternion())]);const ang=(a,b)=>{const d=pos(b).sub(pos(a));return Math.atan2(d.dot(f),d.y);},len=i=>pos(ch[i+1]).distanceTo(pos(ch[i])),lean=ang(ch[0],ch[4])*moving,
      gaze=B.Head.getWorldQuaternion(new THREE.Quaternion());
    turn(B.pelvis,side,Q.pelvisTilt);for(const n of['thigh_l','thigh_r'])turn(B[n],side,-Q.pelvisTilt);
    const dl=[-Q.lumbar*d2r,0,Q.thorax*d2r],L=[len(1),len(2),len(3)],L0=len(0),
      c=((L0+L[0]+L[1]+L[2])*lean-L0*ang(ch[0],ch[1])-L[0]*dl[0]-L[1]*dl[1]-L[2]*dl[2])/(L[0]+L[1]+L[2]);
    const lay=(i,th)=>{const s=pos(ch[i+1]).sub(pos(ch[i])).normalize().dot(side),k=Math.sqrt(1-s*s);
      mhAim(ch[i],ch[i+1],up.clone().multiplyScalar(k*Math.cos(th)).addScaledVector(f,k*Math.sin(th)).addScaledVector(side,s),w);};
    for(let i=1;i<4;i++)lay(i,c+dl[i-1]);lay(4,Q.head*d2r+lean/2);
    mhTurn(B.Head,gaze.multiply(B.Head.getWorldQuaternion(new THREE.Quaternion()).invert()),w);
    for(const[b,q]of ua0)mhTurn(b,q.multiply(b.getWorldQuaternion(new THREE.Quaternion()).invert()),w);}
  // the idle clip stands her braced wide with one foot well ahead: standing, her feet go side by side under her hips, toes a little out,
  // the hips rise until the knees are near straight, and each leg is solved to its foot
  if(fem&&moving<1){const s0=w*(1-moving),legs=[];
    for(const s of['l','r']){const t=B['thigh_'+s],c=B['calf_'+s],a=B['foot_'+s],b=B['ball_'+s];
      if(t&&c&&a&&b)legs.push({t,c,a,k:Math.sign(pos(t).sub(pos(B.pelvis)).dot(side)),q:a.getWorldQuaternion(new THREE.Quaternion()),toe:pos(b).sub(pos(a)).setY(0).normalize(),p:pos(a)});}
    if(legs.length===2){const mid=legs[0].p.clone().add(legs[1].p).multiplyScalar(.5),pc=pos(B.pelvis);let rise=Infinity;
      for(const L of legs){L.T=L.p.clone().addScaledVector(f,mid.clone().sub(L.p).dot(f)).addScaledVector(side,pc.clone().addScaledVector(side,L.k*P.feet/2).sub(L.p).dot(side));
        const H=pos(L.t);L.la=pos(L.c).distanceTo(H);L.lb=pos(L.a).distanceTo(pos(L.c));
        const d=Math.sqrt(L.la**2+L.lb**2+2*L.la*L.lb*Math.cos(P.knee*d2r)),h=H.clone().sub(L.T).setY(0).length();
        rise=Math.min(rise,Math.sqrt(Math.max(0,d*d-h*h))-(H.y-L.T.y));}
      B.pelvis.position.copy(B.pelvis.parent.worldToLocal(pc.addScaledVector(up,rise*s0)));B.pelvis.updateMatrixWorld(true);
      for(const L of legs){const H=pos(L.t),D=L.T.clone().sub(H),d=Math.min(D.length(),L.la+L.lb-1e-4),u=D.normalize(),n=f.clone().addScaledVector(u,-u.dot(f)).normalize(),
          ca=clamp((L.la**2+d*d-L.lb**2)/(2*L.la*d),-1,1);
        mhAim(L.t,L.c,u.clone().multiplyScalar(ca).addScaledVector(n,Math.sqrt(1-ca*ca)),s0);
        mhAim(L.c,L.a,L.T.clone().sub(pos(L.c)).normalize(),s0);
        const yaw=new THREE.Quaternion().setFromUnitVectors(L.toe,f.clone().applyAxisAngle(up,L.k*P.toe*d2r));
        mhTurn(L.a,yaw.multiply(L.q).multiply(L.a.getWorldQuaternion(new THREE.Quaternion()).invert()),s0);}}}
  // arms in to the sides (the swing kept, smaller for her), elbows easy; her run tucks them, bent
  const inward=(d,k)=>d.addScaledVector(side,-d.dot(side)*k).normalize();
  // the body's outline seen from the front: its furthest reach to each side in 2 cm cells of height and depth
  const C=e.clr||(e.clr=mhClearSet(e.o)),pel=pos(B.pelvis),v=new THREE.Vector3(),ext=new Map();
  for(const[b,L]of C.body){v.copy(L).applyMatrix4(b.matrixWorld).sub(pel);const x=v.dot(side),id=(Math.round(v.y/.02)*1024+Math.round(v.dot(f)/.02))*2+(x>0);
    ext.set(id,Math.max(ext.get(id)??0,Math.abs(x)));}
  // the arms drop out the moment a one-shot or another clip starts, else the easing weight drags a punch's guard toward the hanging pose
  const wa=on*w;
  for(const s of['l','r']){const ua=B['upperarm_'+s],la=B['lowerarm_'+s],ha=B['hand_'+s];if(!ua||!la||!ha)continue;
    const k=Math.sign(pos(ua).sub(pel).dot(side));
    const d=inward(pos(la).sub(pos(ua)),P.armIn);if(fem)d.addScaledVector(f,-d.dot(f)*P.armSwing*moving).normalize();
    mhAim(ua,la,d,wa);
    const ud=pos(la).sub(pos(ua)).normalize(),fd=inward(pos(ha).sub(pos(la)),P.armIn);
    mhAim(la,ha,fem&&run>0?fd.applyAxisAngle(side,-P.runElbow*d2r*run):fd.lerp(ud,P.elbow).normalize(),wa);
    // the clips hold her hands cocked forward at the wrist and one palm turned to the front: they hang in line with the forearm, palms to the thighs
    const hm=B['middle_01_'+s],hi=B['index_01_'+s],hp=B['pinky_01_'+s];
    if(fem&&hm&&hi&&hp){const hw=wa*(1-run)*P.hand,p0=P.pron*d2r;
      mhAim(ha,hm,pos(ha).sub(pos(la)).normalize(),hw);
      const ax=pos(hm).sub(pos(ha)).normalize(),fl=v=>v.addScaledVector(ax,-v.dot(ax)).normalize();
      mhTurn(ha,new THREE.Quaternion().setFromUnitVectors(fl(pos(hi).sub(pos(hp))),fl(f.clone().multiplyScalar(Math.cos(p0)).addScaledVector(side,-k*Math.sin(p0)))),hw);}
    // the clips curl the thumb across the palm, which hangs against the thigh: the thumb lies along the front of the hand instead
    const t1=B['thumb_01_'+s],t3=B['thumb_03_'+s],m1=B['middle_01_'+s];
    if(t1&&t3&&m1){const ax=pos(m1).sub(pos(ha)).normalize(),flat=v=>v.addScaledVector(ax,-v.dot(ax)).normalize();
      mhTurn(t1,new THREE.Quaternion().setFromUnitVectors(flat(pos(t3).sub(pos(t1))),flat(f.clone())),wa*P.thumb);}
    // the bodies' hips are wider than the mannequin's the clips were made on, and hers sway into the hand's path: the arm swings out at the shoulder
    // just enough that no hand or forearm vertex is within clear m of the body's outline at its height and depth
    const sh=pos(ua);let ang=0;
    for(const[b,L]of C.arm[s]){v.copy(L).applyMatrix4(b.matrixWorld);const r=v.distanceTo(sh);v.sub(pel);const x=v.dot(side)*k;if(x<=0)continue;
      const yb=Math.round(v.y/.02),zb=Math.round(v.dot(f)/.02);let E=-1;
      for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)E=Math.max(E,ext.get(((yb+i)*1024+zb+j)*2+(k>0))??-1);
      if(E>0)ang=Math.max(ang,Math.atan2(E+P.clear-x,r));}
    if(ang>0)mhTurn(ua,new THREE.Quaternion().setFromAxisAngle(f,k*ang),wa);}
}
// a body's hip, thigh and torso vertices, and each side's forearm and hand vertices, each fixed to its main bone as at bind time
// (ponytail: rigid on one bone, up to a few cm off where weights blend; good enough to steer the arm, posture.mjs measures it skinned)
function mhClearSet(o){
  const C={body:[],arm:{l:[],r:[]}};
  o.traverse(m=>{if(!m.isSkinnedMesh||/hair|Eyes|shoes/i.test(m.material.name))return;
    const g=m.geometry,P=g.attributes.position,I=g.attributes.skinIndex,W=g.attributes.skinWeight;
    for(let i=0;i<P.count;i++){let j=0;for(let q=1;q<4;q++)if(W.getComponent(i,q)>W.getComponent(i,j))j=q;
      const bi=I.getComponent(i,j),b=m.skeleton.bones[bi],n=b.name,
        to=/^(pelvis|spine|thigh)/.test(n)?C.body:/^(lowerarm|hand|index|middle|ring|pinky|thumb).*_([lr])$/.test(n)?C.arm[n.slice(-1)]:null;
      if(to)to.push([b,new THREE.Vector3().fromBufferAttribute(P,i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[bi])]);}});
  return C;}
function mhPose(e){
  const st=e.st,so=st.o,o=e.o,r=e.r,src=e.src;
  o.position.copy(so.position);o.rotation.set(0,so.rotation.y,0);o.scale.setScalar(e.k);
  const qoInv=_mq2.copy(so.quaternion).invert();
  for(const n of r.names){
    const t=e.bone[n],sr=src[n.toLowerCase()],s=st.bone[sr.name];if(!s)continue;
    // world change of the UAL bone since its rest, both relative to their root objects, applied to the aligned rest
    const w=(_mw[n]||(_mw[n]=new THREE.Quaternion())).copy(qoInv).multiply(s.getWorldQuaternion(_mq)).multiply(_mq.copy(sr.q).invert()).multiply(r.q[n]);
    const pw=e.pq[n]||_mw[t.parent.name];
    t.quaternion.copy(_mq.copy(pw).invert().multiply(w));}
  // hips: the clip's pelvis travel (sitting, lying, bobbing), scaled to this body's hip height
  const sp=st.bone.pelvis;
  if(sp)e.bone.pelvis.position.copy(r.hip0).add(_mv.copy(sp.position).sub(e.p0).multiplyScalar(r.k));
  o.updateMatrixWorld(true);
  if(e.v===MH.player)mhPosture(e);
  // retargeted legs and feet do not end where the rig's do (the body hung 3-9 cm into the ground): move the body until its
  // lowest sole vertex is where the rig's lowest sole is (a rig bone's rest height over its root is its height over the sole)
  let lo=1e9,mh=1e9;
  for(const n of MH_FEET){const s=st.bone[n];if(s)lo=Math.min(lo,s.getWorldPosition(_mv).y-src[n].p.y*so.scale.y);}
  for(const[m,i]of e.sole)mh=Math.min(mh,m.getVertexPosition(i,_mv).applyMatrix4(m.matrixWorld).y);
  // and never below the ground at the person's spot: mid-stride and crouched the rig's own heel dips a few centimetres
  const g=GY(so.position.x,so.position.z)+world.surf(so.position.x,so.position.z);
  if(lo<1e9&&mh<1e9){o.position.y+=Math.max(lo,g)-mh;o.updateMatrixWorld(true);}
  const i=CHAR.list.indexOf(st),p=i>=0&&i<PED_N?peds[i]:null;
  if(p&&p.mode==='sit'&&p.seat&&p.seat.fit)mhSit(e,p.seat,g);
}
// Seated on a bench. The sit clip's hips are 20-30 cm over the benches' seats and 35 cm behind its feet: on the seat's front edge
// (p2SeatFit) the shins came down through the slats. The hips go down onto the seat (the lowest vertex under them that follows a thigh
// most, body or cloth, on its top; a trouser crotch follows the pelvis and hangs between the legs), forward until the knees are 8 cm
// past its front edge (further on a seat too shallow for the thighs, so the hips stay off the backrest), and each leg is solved to its
// foot, carried along with its sole on the ground (the clip's soles hang a few centimetres). Three times, as lowering the hips moves
// the knees and moving them on a sloping seat changes the top under them.
function mhSeatV(v){
  if(v.seatV)return v.seatV;
  const S=v.scene,b=n=>S.getObjectByName(n).getWorldPosition(new THREE.Vector3());S.updateMatrixWorld(true);
  const h=b('thigh_l').add(b('thigh_r')).multiplyScalar(.5),fw=Math.sign(b('ball_l').z-b('foot_l').z),c=[];let n=0;
  S.traverse(o=>{if(!o.isSkinnedMesh)return;const P=o.geometry.attributes.position,W=o.geometry.attributes.skinWeight,I=o.geometry.attributes.skinIndex,k=n++;if(o.material.alphaTest>0)return;
    for(let i=0;i<P.count;i++){_mv.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);if(!(_mv.y>h.y-.22&&_mv.y<h.y+.04&&Math.abs(_mv.x)<.2&&(_mv.z-h.z)*fw<-.02))continue;
      let j=0;for(let q=1;q<4;q++)if(W.getComponent(i,q)>W.getComponent(i,j))j=q;
      if(/^thigh_/.test(o.skeleton.bones[I.getComponent(i,j)].name))c.push([k,i]);}});
  return v.seatV=c;
}
function mhSit(e,s,g){
  const B=e.bone,F=s.fit,f=new THREE.Vector3(Math.sin(s.h),0,Math.cos(s.h)),up=new THREE.Vector3(0,1,0),pos=b=>b.getWorldPosition(new THREE.Vector3()),
    ahead=v=>(v.x-F.x)*f.x+(v.z-F.z)*f.z,legs=['l','r'].map(k=>({t:B['thigh_'+k],c:B['calf_'+k],a:B['foot_'+k]}));
  if(!B.pelvis||legs.some(L=>!L.t||!L.c||!L.a))return;
  const sk=[];e.o.traverse(o=>{if(o.isSkinnedMesh)sk.push(o);});const V=mhSeatV(e.v).map(([k,i])=>[sk[k],i]);
  for(let it=0;it<3;it++){
    let dy=1e9,sole=1e9,rear=0;const hu=(ahead(pos(legs[0].t))+ahead(pos(legs[1].t)))/2+.06,A=[];
    // only what is under or behind the hips rests on the seat: a skirt draped over its front edge does not lift them
    for(const[m,i]of V){m.getVertexPosition(i,_mv).applyMatrix4(m.matrixWorld);const a=ahead(_mv);rear=Math.min(rear,a);if(a<hu)A.push(a,_mv.y);}
    for(const[m,i]of e.sole)sole=Math.min(sole,m.getVertexPosition(i,_mv).applyMatrix4(m.matrixWorld).y);
    const dx=Math.max(.08-(ahead(pos(legs[0].c))+ahead(pos(legs[1].c)))/2,-F.d-rear);
    // the top under each vertex once the hips have moved forward: on a sloping seat the old place's top left them 2 cm in it
    for(let j=0;j<A.length;j+=2){const t=F.top(-A[j]-dx);if(t!=null)dy=Math.min(dy,A[j+1]-t);}
    if(dy===1e9)dy=0;
    for(const L of legs){L.q=L.a.getWorldQuaternion(new THREE.Quaternion());L.T=pos(L.a).addScaledVector(f,dx).addScaledVector(up,g-sole);}
    B.pelvis.position.copy(B.pelvis.parent.worldToLocal(pos(B.pelvis).addScaledVector(f,dx).addScaledVector(up,-dy)));B.pelvis.updateMatrixWorld(true);
    for(const L of legs){const H=pos(L.t),la=pos(L.c).distanceTo(H),lb=pos(L.a).distanceTo(pos(L.c)),D=L.T.clone().sub(H),d=Math.min(D.length(),la+lb-1e-4),u=D.normalize(),
        n=f.clone().addScaledVector(u,-u.dot(f)).normalize(),ca=clamp((la*la+d*d-lb*lb)/(2*la*d),-1,1);
      mhAim(L.t,L.c,u.clone().multiplyScalar(ca).addScaledVector(n,Math.sqrt(1-ca*ca)),1);
      mhAim(L.c,L.a,L.T.clone().sub(pos(L.c)).normalize(),1);
      mhTurn(L.a,L.q.multiply(L.a.getWorldQuaternion(new THREE.Quaternion()).invert()),1);}}
}
// Phones. The UAL rig held its phone to the ear in its own hand, which on a MakeHuman body is centimetres away, so the phone floated
// by the cheek while standing and by the thigh while walking (the walk clip has no phone). A MakeHuman person with a phone instead
// looks down at it: right upper arm down, forearm bent up across the front, palm to the eyes, head bowed; the far figure (pedAct)
// already stands like that. The phone sits in that hand. MH_PHONE_GEO is a real phone's size in metres, centred, screen towards +z.
// a dark body with a dimly lit screen on its +z face (the downloaded phone glowed cyan all over and read as a neon bar)
const MH_PHONE_GEO=new THREE.BoxGeometry(.07,.15,.009);
const MH_PHONE_BODY=new THREE.MeshLambertMaterial({color:0x1d1f23});
const MH_PHONE=new THREE.InstancedMesh(MH_PHONE_GEO,[MH_PHONE_BODY,MH_PHONE_BODY,MH_PHONE_BODY,MH_PHONE_BODY,
  new THREE.MeshLambertMaterial({color:0x2a3440,emissive:0x5f7890}),MH_PHONE_BODY],PED_ALL);
MH_PHONE.frustumCulled=false;for(let i=0;i<PED_ALL;i++)MH_PHONE.setMatrixAt(i,ZERO_M);scene.add(MH_PHONE);
const _pa=new THREE.Vector3(),_pb2=new THREE.Vector3(),_pf=new THREE.Vector3(),_pr2=new THREE.Vector3(),_pu=new THREE.Vector3(),_pt2=new THREE.Vector3(),_pn=new THREE.Vector3(),_hw=new THREE.Vector3(),_hx=new THREE.Vector3(),
  _hq=new THREE.Quaternion(),_hq2=new THREE.Quaternion(),_hid=new THREE.Quaternion(),_pm=new THREE.Matrix4(),
  _phx=new THREE.Vector3(),_phy=new THREE.Vector3(),_phc=new THREE.Vector3(),_phd=new THREE.Vector3();
// turn bone b by the world rotation q (blended in by w), keeping its children attached
function mhTurn(b,q,w){
  _hq2.copy(_hid).slerp(q,w).multiply(b.getWorldQuaternion(_mq));
  b.quaternion.copy(b.parent.getWorldQuaternion(_hq).invert().multiply(_hq2));b.updateMatrixWorld(true);}
// swing b so the line to its child c points along want
function mhAim(b,c,want,w){
  _pa.setFromMatrixPosition(c.matrixWorld).sub(_pb2.setFromMatrixPosition(b.matrixWorld)).normalize();
  mhTurn(b,_hq.setFromUnitVectors(_pa,want),w);}
// The UAL rig has no finger bones, so the retarget never puts a MakeHuman finger back: each frame's turn has to start from the bind
// pose (turned on top of the last frame's, the fingers spun round and round for as long as the phone was out, and stayed bent after)
const MH_FB=['index','middle','ring','pinky'].map(n=>[1,2,3].map(j=>n+'_0'+j+'_r')),MH_FING=['thumb_01_r','thumb_02_r','thumb_03_r',...MH_FB.flat()],MH_CURL=[0,1.25,.8];
// the palm side: the line across the knuckles, pinky to index, crossed with the hand's length a (the other order is the back of the hand)
function mhPalm(B,a){return _pn.setFromMatrixPosition(B.index_01_r.matrixWorld).sub(_hx.setFromMatrixPosition(B.pinky_01_r.matrixWorld)).cross(a).normalize();}
function mhPhone(e,i){
  const st=e.st,B=e.bone,F0=e.f0||(e.f0=MH_FING.filter(n=>B[n]).map(n=>[B[n],B[n].quaternion.clone()]));
  for(const[b,q]of F0)b.quaternion.copy(q);
  const w=e.phw=clamp((e.phw||0)+(st.phone&&i<PED_N?1:-1)*pedDt*4,0,1);
  if(!w||!B.hand_r||!B.head||!B.middle_01_r||!B.index_01_r||!B.pinky_01_r||!B.thumb_03_r){MH_PHONE.setMatrixAt(i,ZERO_M);return;}
  // the body's own frame: forward, up and its right-hand side
  const f=_pf.set(Math.sin(st.o.rotation.y),0,Math.cos(st.o.rotation.y)),u=_pu.set(0,1,0),r=_pr2.crossVectors(f,u);
  // elbow by the side, forearm forward and in, the hand across the body pointing left: the phone stands upright in it, read portrait
  mhAim(B.upperarm_r,B.lowerarm_r,_pt2.set(0,-1,0).addScaledVector(f,.12).addScaledVector(r,.04).normalize(),w);
  mhAim(B.lowerarm_r,B.hand_r,_pt2.copy(f).multiplyScalar(.9).addScaledVector(u,.25).addScaledVector(r,-.45).normalize(),w);
  mhAim(B.hand_r,B.middle_01_r,_pt2.copy(f).multiplyScalar(.55).addScaledVector(u,.1).addScaledVector(r,-.8).normalize(),w);
  // roll the hand about its length until the palm faces the eyes
  const h=_pb2.setFromMatrixPosition(B.hand_r.matrixWorld),a=_pa.setFromMatrixPosition(B.middle_01_r.matrixWorld).sub(h),len=a.length();a.divideScalar(len);
  _pt2.setFromMatrixPosition(B.head.matrixWorld).sub(h);_pt2.addScaledVector(a,-_pt2.dot(a)).normalize();mhPalm(B,a).addScaledVector(a,-_pn.dot(a)).normalize();
  mhTurn(B.hand_r,_hq.setFromUnitVectors(_pn,_pt2),w);
  // the fingers fold towards the palm, each about one hinge across it at the knuckle (a joint's own length crossed with the palm
  // flips once the finger is past square)
  const p=mhPalm(B,a);
  for(const J of MH_FB){if(!B[J[0]])continue;_hw.setFromMatrixColumn(B[J[0]].matrixWorld,1).cross(p).normalize();
    for(let j=0;j<3;j++)if(B[J[j]])mhTurn(B[J[j]],_hq.setFromAxisAngle(_hw,MH_CURL[j]),w);}
  // the phone: screen (z) along the palm normal, up the screen (y) to the index side, leaning along the hand with the line of the
  // middle joints; its back on the fingers' first bones and its far long edge just short of their middle joints, which fold round it
  const y=_phy.setFromMatrixPosition(B.index_01_r.matrixWorld).sub(_hx.setFromMatrixPosition(B.pinky_01_r.matrixWorld)).normalize().addScaledVector(a,.3);
  const x=_phx.crossVectors(y,p).normalize();y.crossVectors(p,x);
  let far=1e9,hb=0;
  for(const J of MH_FB)if(B[J[1]]){_phd.setFromMatrixPosition(B[J[1]].matrixWorld).sub(h);far=Math.min(far,-_phd.dot(x));hb=Math.max(hb,_phd.dot(p));}
  const rf=.07*len,c=_phc.copy(h).addScaledVector(x,.035+rf-far).addScaledVector(y,.2*len).addScaledVector(p,hb+rf+.0045);
  // the thumb: its first bone up beside the near long edge, the next over that edge onto the screen, the last along the screen
  const t1=_hx.setFromMatrixPosition(B.thumb_01_r.matrixWorld);
  mhAim(B.thumb_01_r,B.thumb_02_r,_phd.copy(c).addScaledVector(x,.035+.06*len).addScaledVector(p,.0045).addScaledVector(y,_pt2.copy(t1).sub(c).dot(y)).sub(t1).normalize(),w);
  const t2=_phd.setFromMatrixPosition(B.thumb_02_r.matrixWorld),l2=_hx.setFromMatrixPosition(B.thumb_03_r.matrixWorld).distanceTo(t2);
  mhAim(B.thumb_02_r,B.thumb_03_r,_pt2.copy(c).addScaledVector(x,.035-.7*l2).addScaledVector(y,_hx.copy(t2).sub(c).dot(y)+.5*l2).addScaledVector(p,.0135).sub(t2).normalize(),w);
  _phd.setFromMatrixColumn(B.thumb_03_r.matrixWorld,1).normalize();
  mhTurn(B.thumb_03_r,_hq.setFromUnitVectors(_phd,_pt2.copy(x).multiplyScalar(-.75).addScaledVector(y,.65).addScaledVector(p,-.1).normalize()),w);
  // head bowed to the screen
  for(const n of['neck_01','head'])if(B[n])mhTurn(B[n],_hq.setFromAxisAngle(r,-.28),w);
  if(w<1){MH_PHONE.setMatrixAt(i,ZERO_M);return;}
  MH_PHONE.setMatrixAt(i,_pm.makeBasis(x,y,p).setPosition(c));
}
// the UAL pelvis position at rest in its parent's space
function mhPel(st){
  const r=st.mhSrc,pel=r.pelvis,par=pel.parent&&r[pel.parent];
  return new THREE.Vector3().setFromMatrixPosition(par?new THREE.Matrix4().copy(par.m).invert().multiply(pel.m):pel.m);
}
const mhTick0=charTick;
charTick=function(){
  mhTick0();
  if(!CHAR.ready)return;
  if(!MH.ready){if(!MH.busy&&ASSETS.has('mh_00')){MH.busy=true;mhInit().catch(e=>console.warn('MakeHuman people off:',e.message));}return;}
  const t0=performance.now();MH.n=0;
  CHAR.list.forEach((st,i)=>{
    let e=MH.on[i];
    const use=st&&st.o.visible&&(i!==PLAYER_I||MH.player)&&(i!==FARE_I||st.look.who);
    if(e&&(!use||e.st!==st||e.look!==st.look||i===PLAYER_I&&e.v!==MH.player)){mhDrop(i);e=null;}
    if(!use)return;
    if(!e)e=MH.on[i]=mhAttach(st,i);
    // the UAL rig keeps animating unseen; its outfit, face and fitted hats are hidden, and its instanced gear is dropped
    st.o.traverse(n=>{if(n.isMesh)n.visible=false;});
    for(const k of CHAR.G)pedMesh[k].setMatrixAt(i,CHAR.park);
    mhPose(e);if(e.v!==MH.player)mhPhone(e,i);MH.n++;});
  MH.on.forEach((e,i)=>{if(e&&!CHAR.list[i])mhDrop(i);});
  // the instanced phone follows the UAL hand: only far figures keep it
  for(let i=0;i<PED_ALL;i++)if(!MH.on[i]||MH.on[i].v===MH.player)MH_PHONE.setMatrixAt(i,ZERO_M);else if(i<PED_N)pedPhone.setMatrixAt(i,ZERO_M);
  MH_PHONE.instanceMatrix.needsUpdate=pedPhone.instanceMatrix.needsUpdate=true;
  MH.ms=performance.now()-t0;
};
// the far skirt at its own length
const mhPoseAt0=poseAt,_mm=new THREE.Matrix4();
poseAt=function(i,look,x,z,h,fall,lift,ph,gait,wave,yaw,act){
  mhPoseAt0(i,look,x,z,h,fall,lift,ph,gait,wave,yaw,act);
  if(look.skirt&&look.mhSk&&!CHAR.use[i])pedMesh[18].setMatrixAt(i,_mm.copy(PM[18]).scale(_ms.set(1,look.mhSk,1)));
};
// a new mannequin is made visible, so charPose never snaps its clips in: for a fifth of a second the body it drives stood in the
// bind pose, arms out, right at the switch
const mhMake0=charMake;
charMake=function(b){const st=mhMake0(b);st.snap=true;return st;};
// a MakeHuman person with a phone stands in the idle clip (the UAL phone clip holds it to the ear) and mhPhone bends the arm
const mhAnim0=charAnim;
charAnim=function(st,dt){
  if(!st.phone||!MH.on.some(e=>e&&e.st===st&&e.v!==MH.player))return mhAnim0(st,dt);
  const m=st.mode;st.phone=false;if(m==='watch')st.mode='idle';mhAnim0(st,dt);st.phone=true;st.mode=m;};
const mhLook0=randomLook;
randomLook=function(i,age){return mhId(mhLook0(i,age),i);};
peds.forEach((p,i)=>mhId(p.look,i));
// L: the player's next body, kept in the save
{const f=press;press=function(code){if(code!=='KeyL'||!MH.player)return f(code);
  MH.player=MH.pl[save.body=(MH.pl.indexOf(MH.player)+1)%MH.pl.length];PLAYER_LOOK.male=MH.player.meta.sex!=='f';mhPlayerFar();store();};}
$('#hWorld').insertAdjacentHTML('beforeend','<kbd>L</kbd><span>Keisti veikėją</span>');
