// ---------- breakables: the player's car breaks fences and knocks over yard and street things (research/reports/breakables.md) ----------
// Fences are cut into pieces of about 1.2-2.5 m, each its own wall in the shared grid, so a hit takes out only the pieces it reaches.
// Their drawing: the town's merged picket and wire quads (cut to the same pieces), props2's fence panels and the street files' boxes
// (long boards and rails cut to the pieces). Hedges never break: the leaves give way to a moving car and slow it hard.
// Broken things come back after BK_LIFE seconds or once the camera is 150 m away, never while they are in view.
const BK={p:[],g:new Map(),hg:new Map(),it:[],ig:new Map(),broken:[],tips:[],d:[],t:0,f:0,dt:.016,heatT:-9,rt:0},BK_LIFE=240,BK_MIN=3.3;
const BK_F={picket:{k:.1,snd:'wood',deb:[['plank',3],['rail',1]]},mesh:{k:.07,snd:'pole',deb:[['wire',1],['post',1]]},
  slat:{k:.2,snd:'wood',deb:[['slat',3],['post',1]]},panel:{k:.32,snd:'wall',hurt:.03,deb:[['chunk',2],['post',1]]}};
const BK_I={bench:{min:4,k:.15,act:'tip',snd:'wood'},bin:{min:3,k:.05,act:'tip',roll:1,spill:1,snd:'pole'},planter:{min:3,k:.12,act:'shatter',snd:'pot'},
  logs:{min:4,k:.2,act:'scatter',snd:'wood'},gtable:{min:3,k:.1,act:'tip',snd:'wood'},rainbarrel:{min:3,k:.06,act:'tip',roll:1,snd:'pole'},swing:{min:2.5,act:'wobble'}};
// fitting lines from react's pools (they have voice clips): a neighbour who saw his fence go
const BK_SHOUT={kid:['Pasakysiu tėčiui, jis tau parodys!','Dėde, tu ką, aklas?'],man:['Tu ką, velnias, gaut nori? Eik čia!','Ar tau gyvent nusibodo?'],
  woman:['Žmonės, kvieskit policiją!','Ar tu girtas, ar ką?'],oldm:['Chuliganai! Kur ta policija, kai reikia?','Mano laikais už tokį dalyką per ausį gaudavai.'],
  oldf:['Policiją kviesiu, chuligane!','Jėzau Marija! Kur tu lendi?']};
const _bM=new THREE.Matrix4(),_bR=new THREE.Matrix4(),_bT=new THREE.Matrix4(),_bV=new THREE.Vector3(),_bQ=new THREE.Quaternion(),_bS=new THREE.Vector3(),_bA=new THREE.Vector3();
const bkCell=(x,z)=>Math.floor(x/8)+','+Math.floor(z/8);
function bkSeg(x,z,s){const dx=s[2]-s[0],dz=s[3]-s[1],t=clamp(((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1),0,1),qx=s[0]+dx*t,qz=s[1]+dz*t;return[Math.hypot(x-qx,z-qz),t,qx,qz];}
function bkCells(s,m,f){for(let i=Math.floor((Math.min(s[0],s[2])-m)/8);i<=Math.floor((Math.max(s[0],s[2])+m)/8);i++)for(let j=Math.floor((Math.min(s[1],s[3])-m)/8);j<=Math.floor((Math.max(s[1],s[3])+m)/8);j++)f(i+','+j);}
const bkPut=(G,k,o)=>(G.get(k)||G.set(k,[]).get(k)).push(o);
function bkWallOut(s){bkCells(s,0,k=>{const l=walls.get(k);if(l){const i=l.indexOf(s);if(i>=0)l.splice(i,1);}});}
function bkWallIn(s){bkCells(s,0,k=>{const l=walls.get(k)||walls.set(k,[]).get(k);if(!l.includes(s))l.push(s);});}
function bkPropOut(p){const l=props.get(bkCell(p.x,p.z));if(l){const i=l.indexOf(p);if(i>=0)l.splice(i,1);}}
function bkFind(x0,z0,x1,z1){for(const s of walls.get(bkCell(x0,z0))||[])if(Math.abs(s[0]-x0)+Math.abs(s[1]-z0)+Math.abs(s[2]-x1)+Math.abs(s[3]-z1)<1e-4)return s;return null;}
// the fence piece whose line x,z lies on (within tol), or null
function bkAt(x,z,tol){for(const P of BK.g.get(bkCell(x,z))||[]){const s=P.w,[d,t]=bkSeg(x,z,s),L=P.L;if(d<tol&&t*L>-.05&&t*L<L+.05)return P;}return null;}

// merged quads (6 vertices: a0 b0 b1 a0 b1 a1, as buildWorld's quad() lays them) longer than 1.6 m are cut into ~1.25 m ones that follow the ground
function bkChopGeo(g){
  if(g.userData.bkq)return g.userData.bkq;
  const A=g.attributes,P=A.position.array,n=A.position.count,keys=Object.keys(A),out={},Q=[];for(const k of keys)out[k]=[];
  const same=(i,j)=>P[i*3]===P[j*3]&&P[i*3+1]===P[j*3+1]&&P[i*3+2]===P[j*3+2];
  for(let o=0;o<n;){
    if(o+6>n||!same(o,o+3)||!same(o+2,o+4)){for(let v=o;v<o+3;v++)for(const k of keys){const a=A[k];for(let c=0;c<a.itemSize;c++)out[k].push(a.array[v*a.itemSize+c]);}o+=3;continue;}
    const ax=P[o*3],az=P[o*3+2],bx=P[o*3+3],bz=P[o*3+5],L=Math.hypot(bx-ax,bz-az),ns=L>1.6?Math.ceil(L/1.25):1,ga=GY(ax,az),y0=P[o*3+1]-ga,y1=P[(o+5)*3+1]-ga;
    for(let k=0;k<ns;k++){const t0=k/ns,t1=(k+1)/ns,base=out.position.length/3;
      for(const[lv,t]of[[0,t0],[0,t1],[1,t1],[0,t0],[1,t1],[1,t0]]){
        for(const key of keys){const a=A[key],s=a.itemSize,i0=(o+(lv?5:0))*s,i1=(o+(lv?2:1))*s;for(let c=0;c<s;c++)out[key].push(a.array[i0+c]+(a.array[i1+c]-a.array[i0+c])*t);}
        const p=out.position,m=p.length;p[m-2]=GY(p[m-3],p[m-1])+(lv?y1:y0);}
      Q.push({o:base,x:ax+(bx-ax)*(t0+t1)/2,z:az+(bz-az)*(t0+t1)/2,h:y1-y0});}
    o+=6;}
  for(const k of keys){const a=A[k];g.setAttribute(k,new THREE.BufferAttribute(new a.array.constructor(out[k]),a.itemSize,a.normalized));}
  g.computeBoundingSphere();return g.userData.bkq=Q;
}
// street-file boards, rails, plinths and wire panels run the whole length of a fence segment: cut into that segment's pieces
function bkChopInst(m,segOf){
  const out=[],E=[];let cut=false;
  for(let i=0;i<m.count;i++){m.getMatrixAt(i,_bM);_bM.decompose(_bV,_bQ,_bS);const sg=_bS.z>2.6&&segOf(_bV.x,_bV.z,_bS.z);
    if(!sg){out.push(_bM.clone());continue;}cut=true;const e=_bM.elements,ux=e[8]/_bS.z,uz=e[10]/_bS.z,dy=_bV.y-GY(_bV.x,_bV.z);
    for(let k=0;k<sg.n;k++){const t=((k+.5)/sg.n-.5)*_bS.z,x=_bV.x+ux*t,z=_bV.z+uz*t;out.push(new THREE.Matrix4().compose(new THREE.Vector3(x,GY(x,z)+dy,z),_bQ,new THREE.Vector3(_bS.x,_bS.y,_bS.z/sg.n)));}}
  if(!cut)return m;
  const n=new THREE.InstancedMesh(m.geometry,m.material,out.length);out.forEach((x,i)=>n.setMatrixAt(i,x));
  n.castShadow=m.castShadow;n.receiveShadow=m.receiveShadow;n.userData.bk=1;m.parent.add(n);m.parent.remove(m);return n;
}
function bkInit(){
  const W=world;bkReset();BK.p=[];BK.g=new Map();BK.hg=new Map();BK.it=[];BK.ig=new Map();
  const piece=(a,b,kind,n,par,col)=>{const jt=jumpTop(par);bkWallOut(par);
    for(let k=0;k<n;k++){const p0=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],p1=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],s=[...p0,...p1];s.jt=jt;bkWallIn(s);
      const P={w:s,L:Math.hypot(s[2]-s[0],s[3]-s[1]),kind,col,vq:[],vi:[],down:false};BK.p.push(P);bkCells(s,.5,c=>bkPut(BK.g,c,P));}};
  const hedge=s=>bkCells(s,0,c=>bkPut(BK.hg,c,s));
  for(const q of W.hedgeSegs||[]){if(q.length!==5)continue;const s=bkFind(q[0],q[1],q[2],q[3]);if(!s)continue;
    const kind=q[4]===1.25?'picket':q[4]===1.45?'mesh':q[4]===1.8?null:'hedge';if(kind==='hedge'){hedge(s);continue;}if(!kind)continue;
    const L=Math.hypot(q[2]-q[0],q[3]-q[1]);piece([q[0],q[1]],[q[2],q[3]],kind,L>1.6?Math.ceil(L/1.25):1,s,kind==='mesh'?[.5,.53,.53]:null);}
  const SS=[];
  for(const S of STREETS)for(const f of S.fences||[]){const P=f.ll.map(q=>LL(...q)),V=P2.kinds['fence_'+f.style],c=new THREE.Color(f.col||STREET_FENCE[f.style][2]);
    for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;const s=bkFind(a[0],a[1],b[0],b[1]);if(!s)continue;
      if(f.style==='hedge'){hedge(s);continue;}if(!BK_F[f.style])continue;
      const n=Math.max(1,Math.round(l/(V?V[0].s[0]:2.5)));piece(a,b,f.style,n,s,f.style==='picket'?[.5,.36,.24]:f.style==='panel'?[.66,.65,.62]:[c.r,c.g,c.b]);SS.push({a,b,l,n});}}
  // drawing: merged picket and wire quads of the town's garden boundaries
  for(const m of worldGroup.children){const t=m.material;if(!m.isMesh||m.isInstancedMesh||!t||!t.map||t.alphaTest!==.5||t.side!==THREE.DoubleSide||!t.vertexColors||m.geometry.index)continue;
    const col=m.geometry.attributes.color;
    for(const q of bkChopGeo(m.geometry)){const P=bkAt(q.x,q.z,.1);if(!P)continue;P.vq.push([m.geometry,q.o,q.h]);if(!P.col)P.col=[col.getX(q.o),col.getY(q.o),col.getZ(q.o)];if(P.kind==='mesh')BK.wire=t.map;}}
  // props2's fence panels and the street files' boxes
  const ins=m=>{for(let i=0;i<m.count;i++){m.getMatrixAt(i,_bM);const e=_bM.elements,P=bkAt(e[12],e[14],.35);if(P)P.vi.push([m,i,_bM.clone()]);}};
  const onSeg=(x,z)=>SS.find(g=>{const[d,t]=bkSeg(x,z,[...g.a,...g.b]);return d<.35&&t>-.02&&t<1.02;});
  for(const m of worldGroup.children.slice()){
    if(m.isInstancedMesh&&/^f(picket|panel)_/.test(m.userData.props2||''))ins(m);
    else if(m.isInstancedMesh&&!m.userData.props2&&!m.userData.street&&m.geometry.type==='BoxGeometry'&&m.count){
      m.getMatrixAt(0,_bM);if(!onSeg(_bM.elements[12],_bM.elements[14]))continue;
      ins(bkChopInst(m,(x,z,l)=>{const g=onSeg(x,z);return g&&Math.abs(g.l-l)<.05?g:null;}));}}
  for(const P of BK.p)if(!P.col)P.col=[.55,.42,.3];
  // items: props2 places (street-file kinds included) and the objects step's tables and barrels
  const cols=(x,z)=>{const r=[];for(const p of props.get(bkCell(x,z))||[])if(Math.abs(p.x-x)<1e-3&&Math.abs(p.z-z)<1e-3)r.push(p);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const s of walls.get((Math.floor(x/8)+i)+','+(Math.floor(z/8)+j))||[])
      if(!r.includes(s)&&Math.abs((s[0]+s[2])/2-x)<1e-3&&Math.abs((s[1]+s[3])/2-z)<1e-3&&Math.hypot(s[2]-s[0],s[3]-s[1])<3)r.push(s);return r;};
  // p2Solid keeps copies of the wall arrays it files: the grid's own arrays are the ones to take out
  const item=(kn,m0,set,c,o)=>{const K=BK_I[kn],e=m0.elements;if(!K||!c||!c.length||c.some(p=>p.snap))return;c=c.map(w=>Array.isArray(w)?bkFind(...w):w);if(c.includes(null))return;
    const it=Object.assign({kn,K,x:e[12],z:e[14],m0,set,cols:c,sx:Math.hypot(e[0],e[1],e[2]),sy:Math.hypot(e[4],e[5],e[6]),sz:Math.hypot(e[8],e[9],e[10]),down:false},o);
    BK.it.push(it);bkPut(BK.ig,bkCell(it.x,it.z),it);};
  const by=new Map();for(const m of worldGroup.children)if(m.isInstancedMesh&&m.userData.props2)bkPut(by,m.userData.props2,m);
  for(const row of P2.rows.values()){const{r,l}=row,kn=r.kind==='play'?(/^play_40[05]$/.test(r.key)?'swing':''):r.kind;if(!BK_I[kn]||!l.length)continue;
    const e=l[0].m4.elements,m=(by.get(r.key)||[]).find(m=>{if(m.count!==l.length)return false;m.getMatrixAt(0,_bM);return Math.abs(_bM.elements[12]-e[12])+Math.abs(_bM.elements[14]-e[14])<1e-3;});if(!m)continue;
    l.forEach((q,i)=>{const M=q.m4.clone();item(kn,M,X=>{m.setMatrixAt(i,X);m.instanceMatrix.needsUpdate=true;},q.col||cols(M.elements[12],M.elements[14]));});}
  for(const{r,list}of OBJ.meshes)for(const q of list)item(r.kind,new THREE.Matrix4().fromArray(q.m),X=>{X.toArray(q.m);OBJ.cx=1e9;},q.col);
  bkDebInit();
}

// debris: instanced boxes (planks, pickets, posts, chunks, shards, logs, leaves) and wire panels; they fly, spin, bounce, lie flat and stay
// until what they came from is put back (leaves and litter go after a while). The pool's oldest piece is reused when it runs out.
const BK_D={leaf:[.1,.015,.07],shard:[.18,.12,.03],soil:[.16,.08,.14],log:[.17,.17,.9],paper:[.12,.01,.09]};
function bkDebInit(){
  if(BK.dm)return;const n=PHONE?48:160,nw=PHONE?6:20;
  const mk=(n,mat)=>{const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,n);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);
    m.frustumCulled=false;m.castShadow=!PHONE;m.receiveShadow=true;m.name='bk_debris';for(let i=0;i<n;i++)m.setMatrixAt(i,_bM.makeScale(0,0,0));scene.add(m);m.userData.ri=0;return m;};
  BK.dm=mk(n,new THREE.MeshLambertMaterial());
  BK.wm=mk(nw,new THREE.MeshLambertMaterial({map:BK.wire||null,alphaTest:.5,side:THREE.DoubleSide,color:BK.wire?0xa8adab:0x6f7a72,transparent:!BK.wire,opacity:BK.wire?1:.5}));
  for(const m of[BK.dm,BK.wm])for(let i=0;i<m.count;i++)BK.d.push({m,i,st:0,p:new THREE.Vector3(),v:new THREE.Vector3(),q:new THREE.Quaternion(),w:new THREE.Vector3(),s:new THREE.Vector3(),fl:new THREE.Quaternion(),o:null,life:0,lo:0,drag:0,age:0});
}
function bkDeb(type,x,y,z,yaw,col,vx,vy,vz,spin,o,size,life){
  const m=type==='wire'?BK.wm:BK.dm,i=m.userData.ri=(m.userData.ri+1)%m.count,d=BK.d.find(q=>q.m===m&&q.i===i);
  d.st=1;d.o=o;d.life=life||1e9;d.age=0;d.drag=type==='leaf'||type==='paper'?1:0;d.p.set(x,y,z);d.v.set(vx,vy,vz);d.s.set(...(size||BK_D[type]));
  d.q.setFromAxisAngle(Y_AXIS,yaw);d.w.set((Math.random()-.5)*spin,(Math.random()-.5)*spin,(Math.random()-.5)*spin);
  const mn=Math.min(d.s.x,d.s.y,d.s.z);d.lo=mn/2;d.fl.setFromAxisAngle(Y_AXIS,Math.random()*TAU);
  if(d.s.x===mn)d.fl.multiply(_bQ.setFromAxisAngle(_bA.set(0,0,1),Math.PI/2));else if(d.s.z===mn)d.fl.multiply(_bQ.setFromAxisAngle(_bA.set(1,0,0),Math.PI/2));
  const k=.85+.3*Math.random();m.setColorAt(i,_bC.setRGB(col[0]*k,col[1]*k,col[2]*k));m.instanceColor.needsUpdate=true;return d;
}
const _bC=new THREE.Color();
function bkDebFree(o){for(const d of BK.d)if(d.st&&d.o===o){d.st=0;d.o=null;d.m.setMatrixAt(d.i,_bM.makeScale(0,0,0));d.m.instanceMatrix.needsUpdate=true;}}
function bkDebStep(dt){
  for(const d of BK.d){if(d.st!==1)continue;d.age+=dt;
    if(d.age>d.life){d.st=0;d.m.setMatrixAt(d.i,_bM.makeScale(0,0,0));d.m.instanceMatrix.needsUpdate=true;continue;}
    d.v.y-=9.8*dt*(d.drag?.3:1);if(d.drag)d.v.multiplyScalar(Math.max(0,1-dt*2.5));d.p.addScaledVector(d.v,dt);
    const g=GY(d.p.x,d.p.z)+world.surf(d.p.x,d.p.z)+d.lo;
    if(d.p.y<=g){d.p.y=g;
      if(d.v.y<-1.5&&!d.drag){d.v.y*=-.3;d.v.x*=.6;d.v.z*=.6;d.w.multiplyScalar(.5);}
      else{d.v.y=0;const k=Math.max(0,1-dt*5);d.v.x*=k;d.v.z*=k;d.q.slerp(d.fl,Math.min(1,dt*8));if(d.v.x*d.v.x+d.v.z*d.v.z<.02&&d.q.angleTo(d.fl)<.05){d.q.copy(d.fl);d.st=d.life<1e9?1:2;d.v.set(0,0,0);if(d.st===1)d.w.set(0,0,0);}}}
    else{const a=d.w.length();if(a>1e-3)d.q.premultiply(_bQ.setFromAxisAngle(_bA.copy(d.w).divideScalar(a),a*dt));}
    d.m.setMatrixAt(d.i,_bM.compose(d.p,d.q,d.s));d.m.instanceMatrix.needsUpdate=true;}
}

// a fence piece goes: wall out of the grid, quads down to jagged stubs, panels and boxes hidden, a few pieces thrown along the car's way
function bkDown(P,hx,hz,v,few){
  P.down=true;bkWallOut(P.w);P.save=[];
  for(const[g,o,h]of P.vq){const p=g.attributes.position,uv=g.attributes.uv,s0=.1+Math.random()*.25,s1=.1+Math.random()*.25;
    for(const[j,b,s]of[[2,1,s1],[4,1,s1],[5,0,s0]]){P.save.push([g,o+j,p.getY(o+j),uv?uv.getY(o+j):0]);p.setY(o+j,p.getY(o+b)+s);if(uv)uv.setY(o+j,s/h);}
    p.addUpdateRange(o*3,18);p.needsUpdate=true;if(uv){uv.addUpdateRange(o*2,12);uv.needsUpdate=true;}}
  for(const[m,i]of P.vi){m.setMatrixAt(i,_bM.makeScale(0,0,0));m.instanceMatrix.needsUpdate=true;}
  const s=P.w,L=P.L,yaw=Math.atan2(s[2]-s[0],s[3]-s[1]),h=P.kind==='panel'?1.5:P.kind==='slat'?1.6:P.kind==='mesh'?1.45:1.15,F=BK_F[P.kind],pc=P.kind==='slat'?P.col:[.45,.47,.46],pw=P.kind==='slat'?.1:.07,
    S={plank:[.08,h*.85,.022],rail:[.03,.07,L*.95],post:[pw,h,pw],slat:[.04,.11,L*.95],chunk:[.1,h*.45,L*.45],wire:[.02,h*.9,L*.95]};
  for(const[type,n0]of F.deb)for(let k=0,n=PHONE||few?Math.ceil(n0/2):n0;k<n;k++){const t=Math.random(),x=s[0]+(s[2]-s[0])*t,z=s[1]+(s[3]-s[1])*t,f=v*(.45+.5*Math.random());
    bkDeb(type,x,GY(x,z)+h*.5,z,yaw,type==='post'?pc:P.col,hx*f+(Math.random()-.5)*2.5,1.5+Math.random()*(1+v*.15),hz*f+(Math.random()-.5)*2.5,2+v*.6,P,S[type]);}
  // broken stubs at the posts the street fences had
  if(P.vi.length)for(const e of[0,1]){const x=s[e*2],z=s[e*2+1],d=bkDeb('post',x,GY(x,z)+.2,z,yaw,pc,0,0,0,0,P,[pw,.4,pw]);
    d.st=3;d.q.setFromEuler(new THREE.Euler((Math.random()-.5)*.5,yaw,(Math.random()-.5)*.5));d.m.setMatrixAt(d.i,_bM.compose(d.p,d.q,d.s));d.m.instanceMatrix.needsUpdate=true;}
  BK.broken.push({o:P,t:BK.t,x:(s[0]+s[2])/2,z:(s[1]+s[3])/2});
}
function bkFence(P,c,v,px,pz){
  // the piece hit, then its nearest neighbours until the gap is about w metres (1 m at a crawl, 3 m fast or heavy)
  const sg=Math.sign(c.speed)||1,hx=Math.sin(c.h)*sg,hz=Math.cos(c.h)*sg,m=cxMass(c)/1300,w=clamp(1+(v-BK_MIN)*.12*Math.sqrt(m),1,3),near=new Set();
  bkCells([px,pz,px,pz],w,k=>{for(const Q of BK.g.get(k)||[])if(!Q.down&&Q!==P&&bkSeg(px,pz,Q.w)[0]<w/2)near.add(Q);});
  let len=P.L;bkDown(P,hx,hz,v);
  for(const Q of[...near].sort((a,b)=>bkSeg(px,pz,a.w)[0]-bkSeg(px,pz,b.w)[0])){if(len>=w-.3)break;len+=Q.L;bkDown(Q,hx,hz,v);}
  // one slowdown per run into the fence (the pieces either side of the gap are reached a moment later)
  const F=BK_F[P.kind];if(BK.t-(c.bkT??-9)>.3){c.bkT=BK.t;c.speed*=1-F.k/Math.sqrt(m);if(F.hurt)hurtCar(c,F.hurt*v/10);shake=Math.max(shake,Math.min(.6,F.k*v/8));}
  if(typeof cxPlay==='function')cxPlay(F.snd,v,px,pz,cxMass(c),P);
  bkWitness(px,pz);
}
// a pedestrian who can see it within 30 m reports it (police2's addHeat) and the nearest may shout
function bkWitness(x,z){
  if(BK.t-BK.heatT<3)return;let w=null,wd=30;
  for(const p of peds){if(p.mode==='hide'||p.mode==='down'||p.mode==='flee')continue;const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    if(d<wd&&(d<8||(dx*Math.sin(p.h||0)+dz*Math.cos(p.h||0))/(d||1)>-.3)){w=p;wd=d;}}
  if(!w)return;BK.heatT=BK.t;addHeat(.25);
  if(wd<22&&typeof reactSay==='function'){const who=reactWho(w);REACT_LINES.bk=REACT_LINES.bk||{};REACT_LINES.bk[who]=BK_SHOUT[who];
    const m=player.mode;player.mode='foot';try{reactSay(w,'bk');}finally{player.mode=m;}}
}
function bkTouch(it,x,z,r){for(const o of it.cols)if(Array.isArray(o)?bkSeg(x,z,o)[0]<r:Math.hypot(x-o.x,z-o.z)<r+o.r)return true;return false;}
function bkItem(it,c,sp){
  const K=it.K,sg=Math.sign(c.speed)||1,hx=Math.sin(c.h)*sg,hz=Math.cos(c.h)*sg,y=GY(it.x,it.z);
  if(K.act==='wobble'){if(BK.t-(it.wt??-9)>.8){it.wt=BK.t;it.wa=Math.min(.2,sp*.015);it.wx=hz;it.wz=-hx;BK.tips.push({it,wob:1,t:0});}return;}
  it.down=true;for(const o of it.cols)Array.isArray(o)?bkWallOut(o):bkPropOut(o);
  const m=cxMass(c)/1300;c.speed*=1-K.k/Math.sqrt(m);
  if(typeof cxPlay==='function')cxPlay(K.snd,Math.max(sp,4),it.x,it.z,cxMass(c),it);
  const e=it.m0.elements,ext=(Math.abs(hx*e[0]+hz*e[2])+Math.abs(hx*e[8]+hz*e[10]))/2,col=K.act==='shatter'?[.62,.36,.24]:it.kn==='logs'?[.45,.32,.2]:[.55,.55,.53];
  if(K.act==='tip')BK.tips.push({it,th:0,w:.6+sp*.1,px:it.x+hx*ext,py:y,pz:it.z+hz*ext,ax:hz,az:-hx,ox:0,oz:0,vx:hx*sp*.3,vz:hz*sp*.3,rl:0,rr:Math.max(.2,Math.min(it.sx,it.sz)/2),h:it.sy});
  else{it.set(_bM.makeScale(0,0,0));const n=PHONE?3:6;
    for(let k=0;k<n;k++){const f=sp*(.3+.4*Math.random()),type=it.kn==='logs'?'log':k%3===2?'soil':'shard';
      bkDeb(type,it.x+(Math.random()-.5)*it.sx*.6,y+it.sy*(.3+.5*Math.random()),it.z+(Math.random()-.5)*it.sz*.6,Math.random()*TAU,type==='soil'?[.25,.18,.12]:col,hx*f+(Math.random()-.5)*2,1+Math.random()*2.5,hz*f+(Math.random()-.5)*2,4+sp*.5,it);}
    if(K.act==='shatter')for(let k=0;k<(PHONE?2:5);k++)bkDeb('leaf',it.x,y+it.sy,it.z,Math.random()*TAU,[.3,.5,.22],(Math.random()-.5)*3+hx*2,1.5+Math.random()*2,(Math.random()-.5)*3+hz*2,8,it,0,20);}
  if(K.spill)for(let k=0;k<(PHONE?2:4);k++)bkDeb('paper',it.x,y+.5,it.z,Math.random()*TAU,[.85,.85,.8],hx*sp*.3+(Math.random()-.5)*2,1+Math.random()*1.5,hz*sp*.3+(Math.random()-.5)*2,6,it,0,60);
  BK.broken.push({o:it,t:BK.t,x:it.x,z:it.z});bkWitness(it.x,it.z);
}
function bkHedge(c){
  if(c.bkHF===BK.f)return;c.bkHF=BK.f;const v=Math.abs(c.speed);
  // a cap that falls while in the leaves: the throttle cannot win it back until the car is out
  if(BK.t-(c.bkH??-9)>.25)c.bkHv=Math.max(3,v*.7);else c.bkHv=Math.max(3,c.bkHv-3*BK.dt);
  if(v>c.bkHv)c.speed=Math.sign(c.speed)*c.bkHv;
  if(BK.t-(c.bkL??-9)>.25){c.bkL=BK.t;const fx=Math.sin(c.h),fz=Math.cos(c.h),y=GY(c.x,c.z);puff(c.x+fx*2,y+1,c.z+fz*2,0x4d6b34,1.1);
    for(let k=0;k<(PHONE?2:5);k++)bkDeb('leaf',c.x+fx*2+(Math.random()-.5),y+.6+Math.random()*.8,c.z+fz*2+(Math.random()-.5),Math.random()*TAU,[.22+.1*Math.random(),.4+.12*Math.random(),.18],fx*v*.3+(Math.random()-.5)*3,1+Math.random()*2,fz*v*.3+(Math.random()-.5)*3,8,null,0,8);
    if(snd&&!muted)burst('bandpass',2400,.8,.12*Math.min(1,v/10),.3);}
  c.bkH=BK.t;
}
// the player's car: pieces and items it reaches at speed break before the old collision runs, so it never sees them; hedges near it are
// moved out of the way for that one call and put back
{const c0=collideCar0;collideCar0=function(x,z,r,c){
  if(!c||c!==player.car||!BK.p.length)return c0(x,z,r,c);
  const sp=Math.abs(c.speed),sg=Math.sign(c.speed)||1,hx=Math.sin(c.h)*sg,hz=Math.cos(c.h)*sg,ci=Math.floor(x/8),cj=Math.floor(z/8);let hid=null;
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const k=i+','+j;
    for(const P of BK.g.get(k)||[]){if(P.down)continue;const[d,,qx,qz]=bkSeg(x,z,P.w);if(d>=r)continue;const s=P.w,ux=(s[2]-s[0])/P.L,uz=(s[3]-s[1])/P.L,v=sp*Math.abs(hx*uz-hz*ux);
      if(v>BK_MIN)bkFence(P,c,v,qx,qz);}
    for(const it of BK.ig.get(k)||[])if(!it.down&&sp>it.K.min&&bkTouch(it,x,z,r))bkItem(it,c,sp);
    // ponytail: a hedge is hidden by moving its ends far away for this call; a hedge grid of its own in collideCar0 if this ever shows up in a profile
    for(const s of BK.hg.get(k)||[])if(s[0]!==1e9&&(sp>2.2||BK.t-(c.bkH??-9)<.25)&&bkSeg(x,z,s)[0]<r){(hid||(hid=[])).push([s,s[0],s[1],s[2],s[3]]);s[0]=s[1]=s[2]=s[3]=1e9;}}
  if(!hid)return c0(x,z,r,c);
  try{return c0(x,z,r,c);}finally{for(const[s,a,b,e,f]of hid){s[0]=a;s[1]=b;s[2]=e;s[3]=f;}bkHedge(c);}
};}
// a kick on foot breaks a picket within reach
function bkKick(){
  const fx=Math.sin(player.h),fz=Math.cos(player.h),x=player.x+fx*.7,z=player.z+fz*.7;let best=null,bd=.75;
  for(const P of BK.g.get(bkCell(x,z))||[]){if(P.down||P.kind!=='picket')continue;const d=bkSeg(x,z,P.w)[0];if(d<bd){bd=d;best=P;}}
  if(!best)return false;bkDown(best,fx,fz,5,true);if(typeof cxPlay==='function')cxPlay('wood',7,x,z,1300,best);bkWitness(x,z);return true;
}
{const lh=landHit;landHit=function(m){const r=lh(m);if(m.n==='kick'&&!m.hit&&!m.bk){m.bk=1;bkKick();}return r;};}

function bkRestore(e){
  const o=e.o;BK.broken.splice(BK.broken.indexOf(e),1);bkDebFree(o);o.down=false;
  if(o.w){bkWallIn(o.w);for(const[g,j,y,v]of o.save){g.attributes.position.setY(j,y);if(g.attributes.uv)g.attributes.uv.setY(j,v);}
    for(const[g]of o.save){g.attributes.position.needsUpdate=true;if(g.attributes.uv)g.attributes.uv.needsUpdate=true;}
    for(const[m,i,m0]of o.vi){m.setMatrixAt(i,m0);m.instanceMatrix.needsUpdate=true;}}
  else{for(const c of o.cols)Array.isArray(c)?bkWallIn(c):addProp(c);o.set(o.m0);BK.tips=BK.tips.filter(T=>T.it!==o);}
}
const _bF=new THREE.Frustum(),_bSp=new THREE.Sphere();
function bkUpdate(dt){
  BK.t+=dt;BK.f++;BK.dt=dt;if(!BK.dm)return;bkDebStep(dt);
  for(const T of BK.tips){const it=T.it;if(T.done)continue;
    if(T.wob){T.t+=dt;const a=it.wa*Math.exp(-T.t*1.6)*Math.sin(T.t*8),y=GY(it.x,it.z);if(T.t>3){T.done=true;it.set(it.m0);continue;}
      _bA.set(it.wx,0,it.wz);_bM.makeTranslation(it.x,y,it.z).multiply(_bR.makeRotationAxis(_bA,a)).multiply(_bT.makeTranslation(-it.x,-y,-it.z)).multiply(it.m0);it.set(_bM);continue;}
    T.w+=14.7/Math.max(1.2,T.h)*Math.sin(T.th+.05)*dt;T.th+=T.w*dt;
    if(T.th>=1.5){T.th=1.5;if(T.w>.6)T.w*=-.25;else{T.w=0;T.rest=1;}}
    const s=Math.hypot(T.vx,T.vz),k=Math.max(0,1-dt*(T.th>1?2.5:1));T.ox+=T.vx*dt;T.oz+=T.vz*dt;T.vx*=k;T.vz*=k;if(it.K.roll&&T.th>1)T.rl+=s*dt/T.rr;
    _bA.set(T.ax,0,T.az);_bM.makeTranslation(T.px+T.ox,T.py,T.pz+T.oz).multiply(_bR.makeRotationAxis(_bA,T.th)).multiply(_bT.makeTranslation(-T.px,-T.py,-T.pz));
    if(T.rl)_bM.multiply(_bT.makeTranslation(it.x,T.py,it.z)).multiply(_bR.makeRotationY(T.rl)).multiply(_bT.makeTranslation(-it.x,-T.py,-it.z));
    it.set(_bM.multiply(it.m0));if(T.rest&&s<.02)T.done=true;}
  if(BK.tips.length>40)BK.tips=BK.tips.filter(T=>!T.done);
  if((BK.rt-=dt)>0||!BK.broken.length)return;BK.rt=1;
  camera.updateMatrixWorld();_bF.setFromProjectionMatrix(_bM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));const C=camera.position;
  for(const e of BK.broken.slice()){const d=Math.hypot(e.x-C.x,e.z-C.z);if(Math.hypot(e.x-player.x,e.z-player.z)<8)continue;
    if(d>150||BK.t-e.t>BK_LIFE&&!_bF.intersectsSphere(_bSp.set(_bV.set(e.x,GY(e.x,e.z)+1,e.z),3)))bkRestore(e);}
}
function bkReset(){for(const e of BK.broken.slice())bkRestore(e);BK.tips=[];for(const d of BK.d)if(d.st){d.st=0;d.m.setMatrixAt(d.i,_bM.makeScale(0,0,0));d.m.instanceMatrix.needsUpdate=true;}}
{const be=buildExtra;buildExtra=function(){const r=be.apply(this,arguments);if(world)bkInit();return r;};}
{const uf=updateFalling;updateFalling=function(dt){uf(dt);bkUpdate(dt);};}
// wood and pot clips join crashsnd's player; kept non-enumerable so crashsnd's own clip count stays its own
{const ci=cxInit;cxInit=function(){const was=CX.ready;ci();const el=document.getElementById('rasBreak');if(was||!CX.ready||!el)return;
  CX_T.wood={vMin:2,mult:1/12,volMin:.35,volMax:1,rate:[.85,1.15],gap:.1,g:.9};CX_T.pot={vMin:1,mult:1/10,volMin:.45,volMax:1,rate:[.9,1.15],gap:.1,g:.7};
  for(const[k,v]of Object.entries(JSON.parse(el.textContent))){const s=atob(v),a=Uint8Array.from(s,ch=>ch.charCodeAt(0));
    AC.decodeAudioData(a.buffer).then(b=>{Object.defineProperty(CX.buf,k,{value:b,enumerable:false,configurable:true});const t=k.replace(/\d+$/,'');CX.n[t]=Math.max(CX.n[t]||0,+k.slice(t.length)+1);},()=>{});}};}
