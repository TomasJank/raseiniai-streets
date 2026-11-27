// ---------- jobs: hidden spots, local odd jobs, crowd hotspots (research/reports/jobs.md) ----------
save.hid=save.hid||[];
const HID=new Set(save.hid);
const JHILL=[1311,1082],J_NQ=130,J_PAY=40;
let hidSpots=[],hidRoot=null,J=null,jobLast=null,jobHouses=[],jobNodes=[],jDow=-1,jHotOff=false,jHot=[],jWalk=null,jSayQ=[],jSayT=0;
const dowNow=()=>jDow>=0?jDow:new Date().getDay();
const jMats={},UB=new THREE.BoxGeometry(1,1,1),UC=new THREE.CylinderGeometry(1,1,1,10);UB.userData.keep=UC.userData.keep=true;
const jm=c=>jMats[c]||(jMats[c]=Object.assign(new THREE.MeshLambertMaterial({color:c}),{userData:{keep:true}}));
function jb(g,w,h,d,c,x,y,z,rx=0,ry=0,rz=0){const o=new THREE.Mesh(UB,jm(c));o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;g.add(o);return o;}
function jc(g,r,h,c,x,y,z){const o=new THREE.Mesh(UC,jm(c));o.scale.set(r,h,r);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;}
const jdist=(a,b,c,d)=>Math.hypot(a-c,b-d);

// ---------- hidden spots ----------
const SPOT={
  cat:{t:'Garažų sargas',s:'Katinas ant stogo net nemirktelėjo. Už garažo kažkas paliko dešimtinę.',
    build(g,r){const c=[0xc7742f,0x8b8882,0x2a2726][Math.floor(r()*3)];jb(g,.17,.17,.34,c,0,.09,0);jb(g,.15,.14,.14,c,0,.24,.15);jb(g,.04,.06,.03,c,-.05,.34,.16);jb(g,.04,.06,.03,c,.05,.34,.16);jb(g,.05,.05,.3,c,0,.06,-.3,.5);}},
  moskvich:{t:'Moskvičius po brezentu',s:'Dėdė Vytas jį „remontuoja“ jau trisdešimt metų. Po sėdyne – užkištas vokas.',
    build(g){jb(g,1.7,.9,3.9,0x5d7083,0,.85,0);jb(g,1.45,.55,1.9,0x5d7083,0,1.55,-.2);jb(g,.3,.6,.6,0x1b1b1b,-.9,.3,1.2);jb(g,.3,.6,.6,0x1b1b1b,.9,.3,1.2);jb(g,.3,.6,.6,0x1b1b1b,-.9,.3,-1.2);jb(g,.3,.6,.6,0x1b1b1b,.9,.3,-1.2);jb(g,1.5,.16,.12,0x4aa59b,0,.42,2.0);jb(g,.14,.14,4.1,0x8a7f6a,.86,1.3,0,0,0,0);}},
  stork:{t:'Gandralizdis',s:'Gandrai čia gyvena kelias kartas. Po stulpu rado prarastą piniginę.',
    build(g){jc(g,.12,7,0x6b5a45,0,3.5,0);jb(g,1.5,.1,1.5,0x6b5a45,0,7,0);jc(g,.95,.35,0x6a5336,0,7.25,0);jb(g,1.9,.12,.2,0x4e3b27,0,7.5,0,0,.5,0);jb(g,1.7,.12,.2,0x4e3b27,0,7.5,0,0,-.7,0);
      jb(g,.3,.35,.7,0xf1efe8,0,7.8,0);jb(g,.1,.4,.1,0xf1efe8,0,8.1,.28);jb(g,.1,.1,.2,0xf1efe8,0,8.35,.38);jb(g,.05,.05,.34,0xd8321f,0,8.33,.65);jb(g,.28,.1,.4,0x25252a,0,7.8,-.45);jb(g,.04,.4,.04,0xd8321f,-.08,7.45,.1);jb(g,.04,.4,.04,0xd8321f,.08,7.45,.1);}},
  crate:{t:'Dėžė už kolūkio garažų',s:'Kažkas čia slėpė butelius nuo žmonos. Dalis atiteko tau.',
    build(g){for(const [x,z,ry] of[[0,0,.1],[.7,.05,-.15],[.3,.05,.3]])jb(g,.6,.45,.6,0xa77c45,x,.23,z,0,ry);jb(g,.6,.45,.6,0x8e6a38,.3,.68,.05,0,.5);jc(g,.04,.3,0x2d7a3d,.3,1.05,.05);jb(g,1.6,.04,1.2,0x7d8a5c,-.2,.03,.6);}},
  figure:{t:'Rūpintojėlis prie kryžkelės',s:'Medinis Rūpintojėlis žvelgia į kelią. Prie kojų – kažkieno auka.',
    build(g){jb(g,.28,2.4,.28,0x5b3c20,0,1.2,0);jb(g,.55,.6,.42,0x3f2814,0,2.6,0);jb(g,.44,.06,.62,0x3b2616,-.19,3.0,0,0,0,.6);jb(g,.44,.06,.62,0x3b2616,.19,3.0,0,0,0,-.6);
      jb(g,.18,.22,.14,0xc9a36a,0,2.5,.04);jb(g,.12,.12,.12,0xd9b27c,0,2.7,.05);jb(g,.05,.12,.05,0xd9b27c,.06,2.62,.1);jb(g,.04,.45,.02,0xe6e2d6,.17,2.0,.16);jb(g,.4,.04,.4,0x6b6b66,0,.04,.1);}},
  bench:{t:'Suolelis su vaizdu',s:'Iš čia matosi visas slėnis. Pasėdėjai minutę ir po suolu rado pinigų.',
    build(g){jb(g,1.6,.06,.45,0x7a5a37,0,.48,0);jb(g,1.6,.4,.06,0x7a5a37,0,.8,-.2,-.2);jb(g,.08,.48,.4,0x333333,-.7,.24,0);jb(g,.08,.48,.4,0x333333,.7,.24,0);}},
  well:{t:'Senas šulinys',s:'Kaušas dar kabo ant grandinės. Dugne sublizgo moneta, o šalia – tavo dalis.',
    build(g){jc(g,.75,.8,0x8b8b84,0,.4,0);jc(g,.55,.02,0x15161a,0,.81,0);jb(g,.1,1.7,.1,0x5b3c20,-.75,.85,0);jb(g,.1,1.7,.1,0x5b3c20,.75,.85,0);jb(g,1.7,.08,.1,0x5b3c20,0,1.7,0);jb(g,1.9,.06,1.1,0x3b2616,0,1.95,0,.35);jb(g,1.9,.06,1.1,0x3b2616,0,1.95,0,-.35);}}
};
const smallShed=b=>{const a=(b.mxx-b.mnx)*(b.mxz-b.mnz);return b.kind==='shed'&&a>10&&a<60&&b.top<6;};
function buildSpots(){
  if(hidRoot){worldGroup.remove(hidRoot);}
  hidRoot=new THREE.Group();worldGroup.add(hidRoot);hidSpots=[];
  const W=world,att=[];
  for(const q of[...garages,...landmarks,...races,...storyMarks])att.push([q.x,q.z]);
  for(const l of W.labels||[])if(l.kind!=='park')att.push([l.x,l.z]);
  if(club)att.push([club.x,club.z]);
  if(bus)for(const a of bus.at)if(a.st&&a.st.x!=null)att.push([a.st.x,a.st.z]);
  const sheds=W.buildings.filter(smallShed).map(b=>[(b.mnx+b.mxx)/2,(b.mnz+b.mxz)/2,b]),cell=new Map();
  for(const s of sheds){const k=Math.floor(s[0]/40)+':'+Math.floor(s[1]/40);(cell.get(k)||cell.set(k,[]).get(k)).push(s);}
  const near=(x,z)=>{const o=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=cell.get((Math.floor(x/40)+i)+':'+(Math.floor(z/40)+j));if(l)for(const s of l)if(jdist(s[0],s[1],x,z)<40)o.push(s);}return o;};
  const wl=[];for(const w of W.waterLines||[])for(const p of w.pts)wl.push(p);
  const cands=[],rnd=mulberry(31);
  for(const e of W.edges){
    const A=W.graph.get(e.a),B=W.graph.get(e.b);if(!A||!B||e.cls>5)continue;
    const L=jdist(A.x,A.z,B.x,B.z);if(L<14)continue;
    const t=.3+rnd()*.4,x=A.x+(B.x-A.x)*t,z=A.z+(B.z-A.z)*t;
    if(jdist(x,z,CENTRE[0],CENTRE[1])>2300)continue;
    let dm=1e9;for(const a of att){const d=jdist(a[0],a[1],x,z);if(d<dm)dm=d;}
    if(dm<J_NQ-40)continue;
    let wd=1e9;for(const p of wl){const d=jdist(p[0],p[1],x,z);if(d<wd)wd=d;}
    const sh=near(x,z),hd=jdist(x,z,JHILL[0],JHILL[1]),ed=jdist(x,z,CENTRE[0],CENTRE[1]);
    cands.push({x,z,e,A,B,dm,sh,wt:wd<50,hl:hd<300,ed:ed>1300,
      score:Math.min(dm,320)/320+(sh.length>=3?1.6:0)+(wd<50?.8:0)+(hd<300?1.2:0)+(ed>1300?.5:0)+rnd()*.6});
  }
  cands.sort((a,b)=>b.score-a.score);
  const used={},pickT=(c,r)=>{
    const L=c.hl?['bench','stork']:c.wt?['bench','well','figure']:c.sh.length>=3?['cat','crate','moskvich']:c.ed?['stork','figure','moskvich','well']:['figure','well','bench'];
    for(let i=0;i<L.length;i++){const k=L[(Math.floor(r()*L.length)+i)%L.length];if((used[k]||0)<4)return k;}return L[0];};
  for(const [gap,NQ] of[[240,J_NQ],[170,J_NQ-40]])for(const c of cands){
    if(hidSpots.length>=16)break;
    if(c.dm<NQ||hidSpots.some(s=>jdist(s.x,s.z,c.x,c.z)<gap))continue;
    const r=mulberry(Math.round(c.x*7+c.z*13)),kind=pickT(c,r),dx=c.B.x-c.A.x,dz=c.B.z-c.A.z,L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L;
    let px=null,pz=null,roof=0,ry=Math.atan2(-nx,-nz);
    const shed=['cat','crate','moskvich'].includes(kind)?c.sh.slice().sort((p,q)=>jdist(p[0],p[1],c.x,c.z)-jdist(q[0],q[1],c.x,c.z))[0]:null,free=(x,z)=>!W.inBuilding(x,z)&&!W.collide(x,z,.9).hit;
    if(shed&&kind==='cat'){px=shed[0];pz=shed[1];roof=Math.min(shed[2].top,3.6);ry=r()*TAU;}
    else if(shed){const vx=shed[0]-c.x,vz=shed[1]-c.z,v=Math.hypot(vx,vz)||1,k=Math.max(shed[2].mxx-shed[2].mnx,shed[2].mxz-shed[2].mnz)/2+1.6;
      if(free(shed[0]+vx/v*k,shed[1]+vz/v*k)){px=shed[0]+vx/v*k;pz=shed[1]+vz/v*k;ry=Math.atan2(vx,vz)+Math.PI;}}
    if(px==null)for(const off of[7,9,12,6,15]){for(const sg of[1,-1]){const x=c.x+nx*off*sg,z=c.z+nz*off*sg;
      if(free(x,z)&&!W.inBuilding(x+nx*sg*1.2,z+nz*sg*1.2)){px=x;pz=z;ry=Math.atan2(-nx*sg,-nz*sg);break;}}if(px!=null)break;}
    if(px==null)continue;
    const g=new THREE.Group();SPOT[kind].build(g,r);if(kind==='cat')g.scale.setScalar(1.5);
    g.position.set(px,GY(px,pz)+roof,pz);g.rotation.y=kind==='bench'?valleyYaw(px,pz,ry):ry;
    const mk=new THREE.Mesh(tokenGeo,tokenM);mk.scale.setScalar(.6);mk.position.set(px,GY(px,pz)+roof+1.5,pz);mk.visible=false;
    g.visible=false;hidRoot.add(g,mk);used[kind]=(used[kind]||0)+1;
    hidSpots.push({id:Math.round(px)+'_'+Math.round(pz),kind,x:px,z:pz,g,mk,found:false});
  }
  for(const s of hidSpots)s.found=HID.has(s.id);
}
function valleyYaw(x,z,fallback){let best=-1e9,yaw=fallback;for(let a=0;a<6.28;a+=.785){const d=GY(x,z)-GY(x+Math.sin(a)*40,z+Math.cos(a)*40);if(d>best){best=d;yaw=a;}}return yaw;}
function spotsTick(dt){
  for(const s of hidSpots){
    const d=jdist(s.x,s.z,player.x,player.z);s.g.visible=d<240;
    s.mk.visible=!s.found&&d<16;if(!s.mk.visible)continue;
    s.mk.rotation.y+=dt*2;
    if(d<3.5){
      s.found=true;s.mk.visible=false;HID.add(s.id);save.hid=[...HID];const n=HID.size,all=n===hidSpots.length;
      cash+=all?500:J_PAY;money();store();
      toast(all?'Visos paslaptys rastos':'Radinys '+n+' / '+hidSpots.length+': '+SPOT[s.kind].t,SPOT[s.kind].s+(all?' · +€500':' · +€'+J_PAY));
      notes([[659,.08],[880,.08],[1319,.2]],'sine',.15);
      if(all&&typeof confetti==='function')confetti();
    }
  }
}

// ---------- odd jobs ----------
const jobAt=(x,z)=>({x,z,name:world.street(x,z)||'Raseiniai'});
function nearHouse(x,z){let bd=32,b=null;for(const h of jobHouses){const d=jdist(h[0],h[1],x,z);if(d<bd){bd=d;b=h;}}return b;}
function jSpot(f){
  const N=jobNodes.length,s=Math.floor(Math.random()*N);
  for(let i=0;i<N;i++){const n=jobNodes[(s+i)%N];if(!f(n))continue;const h=nearHouse(n.x,n.z);if(!h)continue;
    const dx=h[0]-n.x,dz=h[1]-n.z,d=Math.hypot(dx,dz)||1,k=Math.min(4,d);
    return{...jobAt(n.x,n.z),px:n.x+dx/d*k,pz:n.z+dz/d*k,h:Math.atan2(-dx,-dz)};}
  return null;
}
const centreD=n=>jdist(n.x,n.z,CENTRE[0],CENTRE[1]);
const jBeam=(x,z)=>{const gy=GY(x,z);beam.position.set(x,gy+23,z);ring.position.set(x,gy+.15,z);};
function busLeft(){
  if(!bus)return null;const n=bus.at.length;let best=null;
  bus.at.forEach((a,i)=>{
    if(!/autobusų stotis|^Raseiniai AS$/.test(a.name)||!a.st||a.st.x==null)return;
    const here=(bus.next-1+n)%n===i&&bus.wait>0,t=here?bus.wait:(((a.s-bus.s)%bus.L+bus.L)%bus.L)/6.5+((i-bus.next+n)%n)*8+8;
    if(!best||t<best.t)best={i,t,here,st:a.st};
  });
  return best;
}
function dogPlace(a){const D=J&&J.dog;if(!D)return false;Object.assign(a,{x:D.x,z:D.z,y:0,h:Math.random()*TAU,mode:'sit',dm:D.dm||'lost',wt:0});return true;}
function dogBehave(a,dt){
  const j=J;if(!j||!j.dog){a.mode='hide';return;}
  const D=j.dog,y=j.b;a.dm=D.dm;
  if(D.dm==='lost'){
    if((a.wt-=dt)<=0){a.wt=3+Math.random()*4;const t=Math.random()*TAU;a.tx=D.hx+Math.cos(t)*25;a.tz=D.hz+Math.sin(t)*25;if(world.inBuilding(a.tx,a.tz)){a.tx=D.hx;a.tz=D.hz;}}
    dog_lead_move(a,a.tx??a.x,a.tz??a.z,2.2,dt);a.mode=a.sp>.3?'walk':'sit';
    if(a.d<10)D.dm='follow';
  }else if(D.dm==='follow'){
    const dx=player.x-a.x,dz=player.z-a.z,d=Math.hypot(dx,dz)||1,k=d>2.5?2:0;
    dog_lead_move(a,player.x-dx/d*k,player.z-dz/d*k,clamp(d*2.5,2.5,9),dt);a.mode=a.sp>3.8?'run':a.sp>.3?'walk':'sit';
    if(a.d>40)D.dm='stay';
  }else if(D.dm==='stay'){a.mode='sit';a.sp=0;if(a.d<14)D.dm='follow';}
  else{dog_lead_move(a,y.x+Math.cos(a.phase)*3,y.z+Math.sin(a.phase)*3,1.5,dt);a.mode=a.sp>.3?'walk':'sit';}
  D.x=a.x;D.z=a.z;
}
SPECIES.dog_stray={rig:'quad',scale:.7,legs:.5,ears:.9,tail:.9,speed:6,n:0,tod:[0,24],colours:[[0xa86f3c,0x7a4f2a]],
  hit:{cash:20,heat:1,dent:0},msg:'Partrenkei šunį',place:dogPlace,behave:dogBehave,sound:{kind:'bark',every:[6,16]}};
if(typeof AG!=='undefined'&&AG)AG.MAP.dog_stray={m:'shiba',h:.55};

const JT={
  malkos:{title:'Malkos',mul:2.2,lbl:['Pasikrauk malkų prieš sutemas','Parvežk malkas'],car:true,
    ok:()=>tod>=8&&tod<16.5,
    plan(){const a=jSpot(n=>{const d=centreD(n);return d>1000&&d<1700;});if(!a)return null;
      const b=jSpot(n=>centreD(n)<1000&&jdist(n.x,n.z,a.x,a.z)>350&&jdist(n.x,n.z,a.x,a.z)<1100);return b&&{a,b};},
    call:['Skambutis: malkos','— Alio, čia Antanas nuo Pušyno. Malkos sukapotos, kas jas parveš pensininkei Onutei iki sutemų?'],
    sayA:['Malkos pakrautos','— Krauk, krauk. Tik nelėk, nes išbyrės. Mašina bus sunki.'],
    sayB:['Malkos iškrautos','— Ačiū, sūnau! Dar spėsiu iškūrenti, kol nesutemo. Še, pyrago pasiimk.'],
    fail:['Sutemo','Malkų niekas nebelaukė.'],
    onA(j){const c=player.car;j.car=c;const g=new THREE.Group();jb(g,1.5,.4,.9,0x8a5c32,0,0,0);jb(g,1.4,.36,.8,0x9c6c3c,.02,.38,0,0,.1);jb(g,1.2,.3,.7,0x7a4f2a,0,.7,0,0,-.1);g.position.set(0,1.5,-.9);c.g.add(g);j.load=g;if(j.pile)j.pile.visible=false;},
    tick(j,dt,c){if(j.load&&c===j.car){c.speed*=1-.12*dt;if(Math.abs(c.speed)>15)c.speed=Math.sign(c.speed)*15;}
      if(ENV.night.value>.55)jobEnd('fail');}},
  soz:{title:'Parvežk kaimyną',mul:2.4,lbl:['Paimk kaimyną prie klubo','Nuvežk kaimyną namo'],car:true,pax:true,
    ok:()=>(tod>=21||tod<3.5)&&!!club&&!!jClub(),
    plan(){const a=jClub();if(!a)return null;const b=jSpot(n=>jdist(n.x,n.z,a.x,a.z)>350&&jdist(n.x,n.z,a.x,a.z)<1000);return b&&{a,b};},
    call:['Skambutis: kaimynė','— Sveikas, čia Janina iš gretimo namo. Mano Vytas prie klubo „užsisėdėjo“. Parvežk, gerai? Tik ramiai.'],
    sayA:['Vytas sėda į mašiną','— Ooo, jaunime! Vežk į namus… tik be fokusų, nes man negera.'],
    sayB:['Kaimynas namie','— Ačiū, kaimyne. Rytoj atiduosiu už kurą, tik žmonai nieko nesakyk.'],
    fail:['Per vėlu','Kaimynas užmigo ant suolo prie klubo.'],
    onA(j){j.v0=0;j.cd=0;j.hits=0;},
    tick(j,dt,c){
      if(j.stage!=='b'||!c)return;j.cd-=dt;
      if(j.v0>7&&(j.v0-c.speed)/dt>11&&j.cd<=0){j.cd=4;hurtCargo(.08);jSay(pick(['— Ei, ei! Lėčiau, čia ne sunkvežimis!','— Ne taip staigiai, vaikeli, viskas verčiasi!','— Uuf… sakiau, kad ramiai.']));}
      j.v0=c.speed;},
    crash(j){
      if(j.cd>0)return;j.cd=1.5;j.hits++;
      if(j.hits===1)jSay('— Ką?! Kas čia buvo? Važiuok atsargiau.');
      else{const c=player.car;jSay('— Viskas, aš pėsčias eisiu. Dar gyvas noriu pareiti.');
        jWalk={t:7,ph:0,x:c.x+Math.cos(c.h)*2.4,z:c.z-Math.sin(c.h)*2.4,h:c.h+1.6,look:j.look};fare=jWalk;jobEnd('fail','Kaimynas išlipo','Pasakė, kad geriau eis pėsčias.');}}},
  sunis:{title:'Grąžink šunį',mul:2.5,lbl:['Surask pabėgusį šunį','Parvesk šunį namo'],car:false,
    ok:()=>tod>=7&&tod<20,
    plan(){const b=jSpot(n=>{const d=jdist(n.x,n.z,player.x,player.z);return d>150&&d<900;});if(!b)return null;
      const s0=Math.floor(Math.random()*jobNodes.length);
      for(let i=0;i<jobNodes.length;i++){const n=jobNodes[(s0+i)%jobNodes.length],d=jdist(n.x,n.z,b.x,b.z);
        if(d<200||d>420||jdist(n.x,n.z,player.x,player.z)<60||world.inBuilding(n.x+3,n.z)||nearHouse(n.x,n.z))continue;
        return{b,a:{...jobAt(n.x,n.z),hx:n.x,hz:n.z},dog:{x:n.x+3,z:n.z,hx:n.x+3,hz:n.z,dm:'lost'}};}return null;},
    call:['Skambutis: Birutė','— Mūsų Reksas ištrūko pro vartus ir dingo! Gal pamatysi – mažas rudas, uodega kaip vėliava.'],
    sayB:['Šuo namie','— Reksai, tu avantiūristas! Ačiū, kad parvedei. Palauk, atnešiu dešros.'],
    fail:['Šuo dingo','Reksas liko laukuose.'],
    tick(j,dt,c){
      const D=j.dog,a=ANIMALS.quad.find(q=>q.name==='dog_stray'&&q.mode!=='hide');
      if(!a){if(jdist(D.x,D.z,player.x,player.z)<150)animSpawn(ANIMALS.quad,'dog_stray',SPECIES.dog_stray);}
      else if(a.mode==='down'){jobEnd('fail','Šuo nukentėjo','Birutė nebekalbės su tavimi.');return;}
      if(j.stage==='a'){j.a.x=j.m.x=D.x;j.a.z=j.m.z=D.z;jBeam(D.x,D.z);if(D.dm==='follow'){jGo('b');jSay('— Au! Au! Šuo atpažino ir seka paskui tave.');}}
      else{const stay=D.dm==='stay';if(stay&&!j.said){j.said=1;jSay('Šuo nebesek. Palauk jo arba grįžk atgal.');}if(!stay)j.said=0;
        const tg=stay?D:j.b;if(j.m.x!==tg.x){j.m.x=tg.x;j.m.z=tg.z;jBeam(tg.x,tg.z);}
        if(jdist(D.x,D.z,j.b.x,j.b.z)<12&&jdist(player.x,player.z,j.b.x,j.b.z)<12){D.dm='home';jobDone();}}}},
  senele:{title:'Močiutė į autobusą',mul:3,lbl:['Paimk močiutę','Nuvežk į autobusų stotį'],car:true,pax:true,
    ok:()=>{const B=busLeft();return !!B&&!B.here&&B.t>=90&&B.t<=480;},
    plan(){const B=busLeft();if(!B||B.here||B.t<90||B.t>480)return null;const s=B.st;
      const a=jSpot(n=>{const t=(jdist(n.x,n.z,player.x,player.z)+jdist(n.x,n.z,s.x,s.z))*1.4/7+14;return t>B.t*.3&&t<B.t*.8;});
      return a&&{a,b:{x:s.x,z:s.z,name:'Autobusų stotis'},bus:B.i};},
    call:['Skambutis: močiutė','— Vaikeli, autobusas į Kauną netrukus, o aš dar su krepšiu! Atvažiuok greit, gerai?'],
    sayA:['Močiutė sėda','— Ačiū, kad atvažiavai. Bilietas kišenėje, tik nestok prie kiekvieno šviesoforo.'],
    sayB:['Spėjote!','— Ačiū, auksinis! Še, šokoladinis saldainis iš kišenės.'],
    fail:['Autobusas išvažiavo','— Oi, nuvažiavo… Teks laukti kito. Tik tu nepyk.'],
    tick(j,dt){
      const n=bus.at.length,here=(bus.next-1+n)%n===j.bus&&bus.wait>0;
      if(here)j.seen=true;else if(j.seen){jobEnd('fail');return;}
      j.m.time=here?bus.wait:Math.max(1,(((bus.at[j.bus].s-bus.s)%bus.L+bus.L)%bus.L)/6.5+((j.bus-bus.next+n)%n)*8+8);
      if(j.stage==='b'&&j.m.time<45&&!j.hurry){j.hurry=1;jSay('— Ar spėsim? Dukra Kaune jau laukia.');}}}
};
function jClub(){const n=onRoad(club.x,club.z,3,120);return n&&{...jobAt(n.x,n.z),px:club.x,pz:club.z,h:Math.atan2(n.x-club.x,n.z-club.z)};}
const jSay=(a,b)=>jSayQ.push(b===undefined?[J?J.t.title:'',a]:[a,b]);
let jVsrc=null;
function jVoice(text){
  if(!snd||muted||typeof voiceInfo!=='function')return;voiceInfo('');
  const id=voiceData&&voiceData.jobs&&voiceData.jobs[text];if(!id)return;
  voiceBuffer(id).then(b=>{if(!b||muted)return;if(jVsrc)try{jVsrc.stop();}catch(e){}
    const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;g.gain.value=1.2;s.connect(g);g.connect(snd.master);s.start();jVsrc=s;});}
function jPump(dt){if(jSayQ.length&&(jSayT-=dt)<=0){jSayT=2.2;const q=jSayQ.shift();toast(q[0],q[1]);jVoice(q[1]);}}
function jGo(st){
  const j=J,p=j[st];j.stage=st;const m=j.m;m.x=p.x;m.z=p.z;m.name=p.name;
  $('#mLbl').textContent=j.t.title+' · '+(st==='a'?j.t.lbl[0]:j.t.lbl[1]);$('#mTarget').textContent=p.name;
  beam.visible=ring.visible=true;jBeam(p.x,p.z);
  fare=p.px!=null&&!(j.t.pax&&st==='b')?{x:p.px,z:p.pz,h:p.h,ph:0,look:j.look}:null;
  showBonus();
}
function startJob(id){
  const t=JT[id],pl=t.plan();if(!pl)return false;
  if(J)jobEnd('cancel');
  const j={id,t,a:pl.a,b:pl.b,dog:pl.dog,bus:pl.bus,look:randomLook(FARE_I)};
  const dAB=jdist(j.a.x,j.a.z,j.b.x,j.b.z),dPA=jdist(j.a.x,j.a.z,player.x,player.z),B=id==='senele'&&busLeft();
  const time=id==='senele'?B.t:id==='sunis'?150+(dPA+dAB)*1.4/4:(dPA+dAB)*1.4/7+60;
  j.m={kind:'job',pax:!!t.pax,d:dAB*1.3,time,x:j.a.x,z:j.a.z,name:j.a.name};
  if(id==='malkos'){const g=new THREE.Group();jb(g,1.6,.3,.9,0x8a5c32,0,.15,0);jb(g,1.5,.3,.8,0x9c6c3c,0,.45,0,0,.1);jb(g,1.3,.3,.7,0x7a4f2a,0,.75,0,0,-.1);
    g.position.set(j.a.px,GY(j.a.px,j.a.pz),j.a.pz);worldGroup.add(g);j.pile=g;}
  J=j;jobLast=id;mission=j.m;cargo=1;missionCool=0;j.stage='a';
  jGo('a');jSay(...t.call);notes([[587,.08],[784,.12]],'triangle',.12);
  return true;
}
function jobPick(){
  if(!world||race||J||!jobNodes.length)return false;
  const ids=Object.keys(JT).filter(k=>k!==jobLast&&JT[k].ok());
  while(ids.length){const k=ids.splice(Math.floor(Math.random()*ids.length),1)[0];if(startJob(k))return true;}
  return false;
}
function jobClean(){
  const j=J;if(!j)return;J=null;
  if(j.load&&j.car)j.car.g.remove(j.load);if(j.pile)worldGroup.remove(j.pile);
  if(j.dog){const a=ANIMALS.quad.find(q=>q.name==='dog_stray'&&q.mode!=='hide');if(a)animHide(a);}
  if(fare&&fare!==jWalk)fare=null;
}
function jobEnd(how,big,small){
  const j=J;if(!j)return;
  const own=mission===j.m;jobClean();
  if(how==='cancel')return;
  if(own){mission=null;beam.visible=ring.visible=false;missionCool=2.5;}
  toast(big||j.t.fail[0],small||j.t.fail[1]);jVoice(small||j.t.fail[1]);streak=0;cargo=1;showBonus();notes([[330,.15],[262,.3]],'sawtooth',.1);
}
function jobDone(){
  const j=J,m=j.m,pay=Math.max(15,Math.round(jobPay(m)*j.t.mul));
  jobClean();cash+=pay;streak++;cargo=1;store();showBonus();money();
  mission=null;beam.visible=ring.visible=false;missionCool=2.5;
  if(typeof aAdd==='function')aAdd('jobs',1);
  toast(j.t.sayB[0]+' +€'+pay,j.t.sayB[1]);jVoice(j.t.sayB[1]);notes([[523,.09],[659,.09],[784,.2]],'triangle',.14);
}
function jobTick(dt){
  jPump(dt);
  if(jWalk){if((jWalk.t-=dt)<=0){if(fare===jWalk)fare=null;jWalk=null;}else{jWalk.x+=Math.sin(jWalk.h)*1.3*dt;jWalk.z+=Math.cos(jWalk.h)*1.3*dt;}}
  if(!J)return;
  const j=J,m=j.m;
  if(!race&&mission!==m){jobClean();return;}
  if(race)return;
  const c=player.mode==='car'?player.car:null,p=j[j.stage],d=jdist(p.x,p.z,player.x,player.z);
  if(j.id!=='senele'&&(m.time-=dt)<=0){jobEnd('fail');return;}
  $('#mDist').textContent=Math.round(d)+' m';const mt=$('#mTime');mt.textContent=fmtTime(m.time);mt.classList.toggle('low',m.time<10);
  beam.material.opacity=.22+.12*Math.sin(performance.now()/300);
  if(j.t.tick){j.t.tick(j,dt,c);if(J!==j)return;}
  if(j.id==='sunis')return;
  if(d<8&&(!j.t.car||c&&(j.stage==='b'||Math.abs(c.speed)<2.5))){
    if(j.stage==='a'){j.t.onA&&j.t.onA(j);fare=null;jGo('b');jSay(...j.t.sayA);notes([[587,.08],[784,.12]],'triangle',.12);}
    else jobDone();
  }else if(d<8&&j.stage==='a'&&!c&&!j.told){j.told=true;toast('Reikia mašinos','Privažiuok prie jo.');}
}

// ---------- crowd hotspots ----------
function buildHot(){
  jHot=[];const L=world.labels||[],add=(x,z,r,k,on)=>jHot.push({x,z,r,k,on});
  const sun=()=>dowNow()===0&&tod>=9&&tod<11.5,wk=()=>{const d=dowNow();return d>=1&&d<=5;};
  add(CENTRE[0],CENTRE[1],45,.6,()=>tod>=7.5&&tod<21);
  for(const l of L){
    if(/maxima/i.test(l.text))add(l.x,l.z,32,.55,()=>tod>=8&&tod<21.5);
    else if(l.kind==='church'&&!/kapin/i.test(l.text))add(l.x,l.z,35,.8,sun);
    else if(/mokykl|gimnaz|darželi/i.test(l.text))add(l.x,l.z,30,.8,()=>wk()&&(tod>=7.6&&tod<8.4||tod>=12.9&&tod<14.1));
  }
  if(bus)for(const a of bus.at)if(a.st&&a.st.x!=null&&/autobusų stotis/.test(a.name))add(a.st.x,a.st.z,30,.55,()=>tod>=6&&tod<20);
}
const hotNow=()=>{if(jHotOff)return null;let b=null,bd=1e9;for(const h of jHot){const d=jdist(h.x,h.z,player.x,player.z);if(d<150+h.r&&d<bd&&h.on()){bd=d;b=h;}}return b;};
function hotPlace(p,H){
  const list=edgesNear(H.x,H.z),G=world.graph;if(!list.length)return false;
  for(let i=0;i<10;i++){
    const e=pick(list),A=G.get(e.a),B=G.get(e.b),t=Math.random(),mx=A.x+(B.x-A.x)*t,mz=A.z+(B.z-A.z)*t;
    if(jdist(mx,mz,H.x,H.z)>H.r||!animFar(mx,mz))continue;
    resetPed(p);p.e=e;p.t=t;p.dir=Math.random()<.5?1:-1;p.side=Math.random()<.5?1:-1;p.mode='walk';
    const q=pedTarget(p);p.x=q[0];p.z=q[1];
    if(Math.random()<.6){p.mode='idle';p.timer=25+Math.random()*45;p.h=Math.random()*TAU;}
    return true;
  }
  return false;
}
// ---------- wiring ----------
const jPlace0=pedPlace;
pedPlace=function(p){const H=hotNow();if(H&&Math.random()<H.k&&hotPlace(p,H))return true;return jPlace0(p);};
let jReady=false;
const jBuild0=buildMore;
buildMore=function(){jobClean();jReady=false;if(mission&&mission.kind==='job')mission=null;jBuild0();};
function jobsInit(){
  jReady=true;
  if(typeof ACH!=='undefined'&&!ACH.some(a=>a[0]==='hidden')){
    ACH.push(['hidden','Slapti kampeliai','Surask 10 slaptų vietų Raseiniuose',10,true],['hidden','Visos paslaptys','Surask visas slaptas vietas',()=>hidSpots.length,true]);
    GN.hidden='Ženklai';LIVE.hidden=()=>HID.size;
  }
  jobHouses=world.buildings.filter(b=>b.kind==='house').map(b=>[(b.mnx+b.mxx)/2,(b.mnz+b.mxz)/2]);
  jobNodes=[...world.graph.values()].filter(n=>n.cls<=3&&n.out.length&&roadAdj.has(n.id));
  buildSpots();buildHot();
}
const jMore0=updateMore;
updateMore=function(dt){jMore0(dt);if(!(dt>0)||!world)return;if(!jReady)jobsInit();spotsTick(dt);jobTick(dt);};
const jMission0=updateMission;
// a job skips only the base delivery update: wrappers below (gvpoker's scenes and texts) still run, with no mission in sight
updateMission=function(dt){if(!(mission&&mission.kind==='job'))return jMission0(dt);
  const m=mission,c=missionCool;mission=null;missionCool=0;try{jMission0(dt);}finally{if(mission===null)mission=m;if(missionCool===0)missionCool=c;}};
const jNew0=newMission;
newMission=function(){if(Math.random()<.35&&jobPick())return;jNew0();};
const jPress0=press;
press=function(code){
  if(code==='KeyN'&&world&&!race&&!(mission&&mission.kind==='story')&&Math.random()<.35){
    if(streak){streak=0;showBonus();}cargo=1;fare=null;if(J)jobEnd('cancel');mission=null;
    if(jobPick())return;
  }
  jPress0(code);
};
const jHurt0=hurtCargo;
hurtCargo=function(v){jHurt0(v);if(J&&J.t.crash&&J.stage==='b'&&v>=.05)J.t.crash(J);};
const jEndRace0=endRace;
endRace=function(done){jEndRace0(done);if(J&&mission===J.m)jGo(J.stage);};
