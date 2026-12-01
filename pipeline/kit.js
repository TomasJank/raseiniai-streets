// ---------- kit: doors, windows per wall, porches, extensions, plinth, chimneys, dormers, balconies, cross gables, wings, half hips (add_kit.py) ----------
// KIT[id] comes from pipeline/kit/looks/*.json with sides resolved to OSM edge indices `e`, `f` = the front edge.
// Large parts (extensions, closed porches, porch roofs, balconies, dormers, cross gables) go into the merged building mesh and cast
// shadows; small ones (window and door panels, steps, plinth, chimneys, shutters) into one extra mesh without shadows.
// A window is a patch of the facade atlas: the wall it sits on loses its automatic windows (the facades2 face mask).
const KIT_N={};const KIT_S={pos:[],col:[],nor:[],uv:[],sty:[],tr:[],tx:[],cs:-1,tn:NOTONE},KIT_WARN=[],KIT_LOOKW=new Set(),KIT_DONE=new Set(),KIT_PI=new Map();let kitWarned=false,KIT_TREES=0;
const KIT_DOOR={single:[.95,2.1,[.36,.23,.15]],double:[1.5,2.1,[.36,.23,.15]],glass:[1.0,2.15,[.26,.32,.38]],garage:[2.6,2.15,[.8,.8,.78]]};
const KIT_SHAPE={normal:1,wide:1.7,narrow:.7},KIT_EXT_STY=['plaster','brick','silicate','plank','panel','corrugated','sheet','none'];
const kitN=(v,a,b)=>typeof v==='number'&&v>=a&&v<=b,kitC=v=>Array.isArray(v)&&v.length===3&&v.every(x=>kitN(x,0,1));
const kitRowOk=r=>Number.isInteger(r)&&r>=0&&r<=12||Array.isArray(r)&&r.length>0&&r.length<=12&&r.every(x=>kitN(x,0,1));
// window size: a name, or the width of the window's frame in metres (the atlas frame is 1.4 m on board styles, 1.45 on `old`, 1.55 on the rest)
const KIT_SIZE={small:.75,normal:1,large:1.3},kitSizeOk=v=>typeof v==='string'&&v in KIT_SIZE||kitN(v,.4,3);
// a house whose description sets a valid winSize keeps every window as drawn before the windows step (read by winFix, facades2.js)
const kitSized=id=>{const v=typeof KIT!=='undefined'&&KIT[id]&&KIT[id].winSize;return v!=null&&v!==false&&(kitSizeOk(v)||Array.isArray(v)&&v.length>0&&v.every(q=>Array.isArray(q)&&Number.isInteger(q[0])&&q[0]>=0&&kitSizeOk(q[1])));};
const kitZ=(v,st)=>typeof v==='string'?KIT_SIZE[v]:v/(st===STY.plank||st===STY.wood?1.4:st===STY.old?1.45:1.55);
// checks that need no outline (the addBuilding wrapper reads these keys before the outline is known)
const kitXgOk=q=>!!q&&Number.isInteger(q.e)&&q.e>=0&&(q.at==null||kitN(q.at,0,1))&&(q.w==null||kitN(q.w,1,16))&&(q.d==null||kitN(q.d,0,12))&&(q.rise==null||kitN(q.rise,.3,1.4))&&
  (q.wall==null||kitC(q.wall))&&(q.gable==null||kitC(q.gable))&&(q.roofCol==null||kitC(q.roofCol))&&(q.win==null||Array.isArray(q.win)&&q.win.length<=6&&q.win.every(kitRowOk))&&
  (q.up==null||kitN(q.up,.4,4))&&(q.size==null||kitSizeOk(q.size));
const kitWingOk=q=>!!q&&typeof q==='object'&&(q.rdir==null||Array.isArray(q.rdir)&&q.rdir.length===2&&q.rdir.every(x=>kitN(x,-1,1))&&Math.hypot(...q.rdir)>.5)&&
  (q.rh==null||kitN(q.rh,.5,8))&&(q.h==null||kitN(q.h,2.2,30))&&(q.roof==null||/^(gable|hip|flat)$/.test(q.roof))&&
  (q.d==null||kitN(q.d,1,40)&&Array.isArray(q.fn)&&q.fn.length===2&&q.fn.every(x=>kitN(x,-1,1)));
// a wing drawn only d metres deep from its wall nearest the street (outward normal fn); the rest behind is a flat-roofed part
function kitCut(p,q){if(!q||q.d==null||p.length!==4)return null;const cx=p.reduce((s,v)=>s+v[0],0)/4,cz=p.reduce((s,v)=>s+v[1],0)/4;
  let j=0,bd=-2;for(let i=0;i<4;i++){const a=p[i],b=p[(i+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;let nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L;
    if(((a[0]+b[0])/2-cx)*nx+((a[1]+b[1])/2-cz)*nz<0){nx=-nx;nz=-nz;}const dt=nx*q.fn[0]+nz*q.fn[1];if(dt>bd){bd=dt;j=i;}}
  const A=p[j],B=p[(j+1)%4],C=p[(j+2)%4],D=p[(j+3)%4],dep=Math.hypot(D[0]-A[0],D[1]-A[1]);if(q.d>dep-.3)return null;
  const f=q.d/dep,A2=[A[0]+(D[0]-A[0])*f,A[1]+(D[1]-A[1])*f],B2=[B[0]+(C[0]-B[0])*f,B[1]+(C[1]-B[1])*f];return[[A,B,B2,A2],[A2,B2,C,D]];}
const kitNtOk=v=>!!v&&(kitN(v.d,.5,60)||kitN(v.r,.5,30));
// what a `wings` entry changes on part k of the game's split outline
function kitWingOv(W,k){const q=Array.isArray(W)?W[k]:null;if(!kitWingOk(q))return{};const o={};
  if(q.rdir){o.rdir=q.rdir;o.ridge=null;}if(q.rh!=null)o.rh=q.rh;if(q.h!=null)o.h=q.h;
  if(q.roof){o.pitched=q.roof!=='flat';o.hip=q.roof==='hip';o.skel=null;o.tops=null;o.chim=null;}return o;}
function kitNorm(id,K,n){
  const w=k=>KIT_WARN.push(id+'.'+k),E=e=>Number.isInteger(e)&&e>=0&&e<n,num=kitN;
  const col=kitC,fr=v=>Array.isArray(v)&&v.length>0&&v.every(x=>num(x,0,1));
  const O={f:E(K.f)?K.f:0};
  const one=(k,ok)=>{if(K[k]==null)return;if(ok(K[k]))O[k]=K[k];else w(k);};
  one('frame',col);one('gable',col);one('plinth',col);one('plinthH',v=>num(v,.1,1.5));
  one('winShape',v=>typeof v==='string'&&v in KIT_SHAPE||Array.isArray(v)&&v.every(q=>Array.isArray(q)&&E(q[0])&&q[1] in KIT_SHAPE));
  one('winSize',v=>kitSizeOk(v)||Array.isArray(v)&&v.every(q=>Array.isArray(q)&&E(q[0])&&kitSizeOk(q[1])));one('halfHip',v=>v===true||num(v,.15,.6));
  one('gableSty',v=>typeof TEXI!=='undefined'&&v in TEXI);
  one('chim',v=>Number.isInteger(v)&&v>=1&&v<=4||fr(v)&&v.length<=4);
  one('shut',col);one('nt',kitNtOk);one('nf',v=>!!v&&kitN(v.d,.5,60));
  const row=kitRowOk;
  if(K.win!=null)O.win=(Array.isArray(K.win)?K.win:[]).filter(q=>{const ok=Array.isArray(q)&&E(q[0])&&Array.isArray(q[1])&&q[1].every(row);if(!ok)w('win');return ok;});
  if(K.walls!=null)O.walls=(Array.isArray(K.walls)?K.walls:[]).filter(q=>{const ok=Array.isArray(q)&&E(q[0])&&q[1]&&(q[1].col==null||col(q[1].col))&&(q[1].sty==null||typeof TEXI!=='undefined'&&q[1].sty in TEXI)&&(q[1].col||q[1].sty)&&(q[1].at==null||Array.isArray(q[1].at)&&q[1].at.length===2&&num(q[1].at[0],0,1)&&num(q[1].at[1],0,1)&&q[1].at[0]<q[1].at[1]);if(!ok)w('walls');return ok;});
  if(K.wings!=null){O.wings=Array.isArray(K.wings)?K.wings.map(q=>{if(q==null)return null;if(kitWingOk(q))return q;w('wings');return null;}):(w('wings'),null);}
  const list=(k,ok)=>{if(K[k]==null)return;O[k]=(Array.isArray(K[k])?K[k]:[K[k]]).filter(q=>{const g=q&&E(q.e)&&ok(q);if(!g)w(k);return g;});};
  const opt=(q,k,ok)=>q[k]==null||ok(q[k]);
  list('door',q=>(q.at==null||num(q.at,0,1)||fr(q.at))&&opt(q,'type',v=>v in KIT_DOOR)&&opt(q,'col',col)&&opt(q,'steps',v=>typeof v==='boolean')&&opt(q,'porch',v=>/^(none|canopy|closed|recess)$/.test(v)));
  list('ext',q=>opt(q,'at',v=>num(v,0,1))&&opt(q,'w',v=>num(v,.1,1))&&opt(q,'d',v=>num(v,.8,12))&&opt(q,'h',v=>num(v,2,8))&&opt(q,'roof',v=>/^(flat|lean|gable)$/.test(v))&&opt(q,'wall',col)&&opt(q,'roofCol',col)&&opt(q,'glazed',v=>typeof v==='boolean')&&opt(q,'sty',v=>KIT_EXT_STY.includes(v))&&
    opt(q,'win',row)&&opt(q,'door',v=>num(v,0,1))&&opt(q,'doorCol',col));
  list('balc',q=>opt(q,'at',v=>num(v,0,1))&&opt(q,'w',v=>num(v,.1,1))&&opt(q,'floor',v=>Number.isInteger(v)&&v>=1&&v<=20)&&opt(q,'col',col));
  list('dorm',q=>opt(q,'n',v=>Number.isInteger(v)&&v>=1&&v<=6)&&opt(q,'type',v=>/^(gable|shed)$/.test(v)));
  list('xg',kitXgOk);
  if(K.roof2!=null){O.roof2=(Array.isArray(K.roof2)?K.roof2:[K.roof2]).filter(q=>{const ok=q&&Array.isArray(q.at)&&q.at.length===2&&num(q.at[0],0,1)&&num(q.at[1],0,1)&&q.at[0]<q.at[1]&&
    opt(q,'side',v=>/^(front|back|both)$/.test(v))&&opt(q,'col',col)&&opt(q,'sty',v=>/^(tiles|sheet|flat|corrugated|asbestos)$/.test(v))&&(q.col||q.sty);if(!ok)w('roof2');return ok;});}
  return O;
}
// triangle into A (KIT_S or the building accumulator) with its `tex` material (-1 = plain colour)
function kitTri(A,a,b,c,col,want,tx,uv){
  const v=A.pos.length/3;addTri(A,a,b,c,col,uv?uv[0]:UV0,uv?uv[1]:UV0,uv?uv[2]:UV0,want);
  if(A===KIT_S)A.tx.push(tx,tx,tx);else if(A.tx&&tx>=0)A.tx[v]=A.tx[v+1]=A.tx[v+2]=tx;
}
function kitQuad(A,p,col,want,tx,uv){kitTri(A,p[0],p[1],p[2],col,want,tx,uv&&[uv[0],uv[1],uv[2]]);kitTri(A,p[0],p[2],p[3],col,want,tx,uv&&[uv[0],uv[2],uv[3]]);}
// a wall's frame: s metres from its left end (seen from outside), o metres out from it, at height y
function kitFrame(a,b){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[-u[1],u[0]];
  return{a,b,L,u,n,P:(s,o,y)=>[a[0]+u[0]*s+n[0]*o,y,a[1]+u[1]*s+n[1]*o],out:[n[0],0,n[1]],along:[u[0],0,u[1]]};}
// box in a wall frame; faces: front, left, right, top, bottom, back
function kitBox(A,F,s0,s1,o0,o1,y0,y1,col,tx,faces='flrt'){
  const P=F.P,q={f:[[P(s0,o1,y0),P(s1,o1,y0),P(s1,o1,y1),P(s0,o1,y1)],F.out],k:[[P(s1,o0,y0),P(s0,o0,y0),P(s0,o0,y1),P(s1,o0,y1)],F.out.map(v=>-v)],
    l:[[P(s0,o0,y0),P(s0,o1,y0),P(s0,o1,y1),P(s0,o0,y1)],F.along.map(v=>-v)],r:[[P(s1,o1,y0),P(s1,o0,y0),P(s1,o0,y1),P(s1,o1,y1)],F.along],
    t:[[P(s0,o1,y1),P(s1,o1,y1),P(s1,o0,y1),P(s0,o0,y1)],[0,1,0]],b:[[P(s0,o0,y0),P(s1,o0,y0),P(s1,o1,y0),P(s0,o1,y0)],[0,-1,0]]};
  for(const c of faces)kitQuad(A,q[c][0],col,q[c][1],tx);
}
// a window: the atlas tile of style sty, columns u0..u1 and rows v0..v1 of it, on a w x (y1-y0) panel centred s metres along the wall
function kitWin(F,s,w,y0,y1,u0,u1,v0,v1,sty,col,tx,j,o=.03){
  KIT_S.cs=sty;kitQuad(KIT_S,[F.P(s-w/2,o,y0),F.P(s+w/2,o,y0),F.P(s+w/2,o,y1),F.P(s-w/2,o,y1)],col,F.out,tx,[[j+u0,v0],[j+u1,v0],[j+u1,v1],[j+u0,v1]]);KIT_S.cs=-1;
}
// styled wall triangles of B[v0,v1) lying on segment a-b get the blank atlas tiles (facades2 mask, sty+16)
// overlap: (outlines split into rectangles) a rectangle's wall runs past the short OSM edge it stands on, so a triangle counts when
// it overlaps the edge by 0.3 m or more, not only when its centre lies on it
function kitMask(B,v0,v1,segs,overlap){
  for(let v=v0;v<v1;v+=3){const st=B.sty[v];if(!(st>=0&&st<16)||Math.abs(B.nor[v*3+1])>.05)continue;
    const cx=(B.pos[v*3]+B.pos[v*3+3]+B.pos[v*3+6])/3,cz=(B.pos[v*3+2]+B.pos[v*3+5]+B.pos[v*3+8])/3;
    for(const [a,b] of segs){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),t=((cx-a[0])*(b[0]-a[0])+(cz-a[1])*(b[1]-a[1]))/L;
      let on=t>-.05&&t<L+.05;
      if(overlap&&!on){const ts=[0,1,2].map(k=>((B.pos[(v+k)*3]-a[0])*(b[0]-a[0])+(B.pos[(v+k)*3+2]-a[1])*(b[1]-a[1]))/L);on=Math.min(L,Math.max(...ts))-Math.max(0,Math.min(...ts))>=.3;}
      if(on&&Math.abs(((cx-a[0])*(b[1]-a[1])-(cz-a[1])*(b[0]-a[0]))/L)<.05){B.sty[v]=B.sty[v+1]=B.sty[v+2]=st+16;break;}}}
}
// EG(i): the drawn wall of walked edge i ([a, b]); RE(i): the pitched roof part that wall belongs to (its gable or eaves)
function kitHouse(B,P,s,K,prev,rev,R,EG,RE,OF,XE,PT){
  const n=P.length,W=e=>rev?(n-2-e+n)%n:e,yb=s.yb||0,y0=s.y0||0,h=y0+s.h,v1=Math.max(1,Math.round((h-yb)/3)),fh=(h-yb)/v1;
  EG=EG||(i=>[P[i],P[(i+1)%n]]);RE=RE||(()=>R);
  const sty=s.sty>=0?s.sty:STY.plaster,wm=typeof texWall==='function'?texWall(s):-1,TI=typeof TEXI!=='undefined'?TEXI:{},concrete=TI.concrete??-1;
  const bandY=s.wall2?yb+.3+(s.band==null?3:s.band):1e9,wcol=y=>y>=bandY-.01?s.wall2:s.wall,gcol=s.gable||s.wall2||s.wall;
  const fw=i=>{const F=kitFrame(...EG(i)),o=OF&&OF(i);if(o)F.off=o;return F;},scale=KIT_SHAPE[typeof K.winShape==='string'?K.winShape:'normal'],rTx=typeof TEX_ROOF!=='undefined'?TEX_ROOF[roofSty(s)]??-1:-1;
  const scaleOf=i=>{const q=Array.isArray(K.winShape)&&K.winShape.find(q=>W(q[0])===i);return q?KIT_SHAPE[q[1]]:scale;};
  const topOf=Ri=>Ri&&Ri.top!=null?Ri.top:h;
  // window size per wall (null: as drawn before winSize existed)
  const sizeOf=i=>{const q=Array.isArray(K.winSize)&&K.winSize.find(q=>W(q[0])===i),v=q?q[1]:typeof K.winSize==='string'||typeof K.winSize==='number'?K.winSize:null;return v==null?null:kitZ(v,sty);};
  // `walls` with `at`: a stretch of one wall in another colour or material (drawn as a panel over the wall)
  const SPANS=(K.walls||[]).filter(([,Q])=>Q.at).map(([e,Q])=>[W(e),Q]);
  const spanAt=(i,x)=>{if(i==null)return null;for(const [j,Q] of SPANS)if(j===i){const L=fw(i).L;if(x>=Q.at[0]*L-.05&&x<=Q.at[1]*L+.05)return Q;}return null;};
  KIT_S.tn=K.frame?[...K.frame,2]:NOTONE;
  // one storey window centred sm metres along F on the storey from ya, fh high; o (kit 3): z = size, band = fill the storey, col/sty/tx/ii
  // one: the wall has one storey; on a house without winSize its windows take the one-storey size (winK, facades2.js), as the automatic ones do
  const stWin=(F,sm,j,k,ya,fh,ww,o,one)=>{const oo=F.off?F.off(sm):0,Q=spanAt(o.ii,sm),c=o.col||(Q&&Q.col)||wcol(ya),tx=o.tx??(Q&&Q.sty?TI[Q.sty]:wm),st=o.sty??sty;
    let y0=ya+fh*.2,y1=ya+fh*.8;const wk=one&&o.z==null&&!o.band&&(s.kind==='house'||s.kind==='shed')&&K.winSize==null?winK(st,ww/.6,fh):null;
    // a window whose sill the ground reaches (highest of 3 points across it, 15 cm out, within .1 m) is not drawn: on a slope the
    // described row would sit in the ground (KIT_N.at: building and wall point of each, read by test_kit)
    const sill=wk?ya+fh*(1-wk[2][3]/128):o.band?ya+.1:o.z!=null?ya+fh*(.55-.35*o.z):ya+fh*(F2_SILL[st]??.2);
    if([-.45,0,.45].some(d=>{const p=F.P(sm+d*ww,.15+oo,0);return GY(p[0],p[2])>sill-.1;})){KIT_N.sunk=(KIT_N.sunk||0)+1;(KIT_N.at=KIT_N.at||[]).push([s.rid,F.P(sm,0,0)]);return;}
    if(wk){const [kx,ky,q]=wk,a=q[0]/128,b=q[1]/128,yb0=1-q[3]/128,yt=1-q[2]/128,bw=ww/.6;y0=ya+fh*yb0;y1=y0+fh*(yt-yb0)/ky;ww/=kx;
      kitWin(F,sm+((a+b)/2-.5)*bw,(b-a)*bw/kx,y0,y1,a,b,k+yb0,k+yt,st,c,tx,j,F.off?.03+oo:undefined);}
    else if(o.z==null&&!o.band)kitWin(F,sm,ww,ya,ya+fh,.2,.8,k,k+.999,st,c,tx,j,F.off?.03+oo:undefined);
    else{const z=o.z||1;[y0,y1]=o.band?[ya+.1,ya+fh-.1]:[ya+fh*(.55-.35*z),ya+fh*(.55+.35*z)];kitWin(F,sm,ww,y0,y1,.2,.8,k+.2,k+.9,st,c,tx,j,F.off?.03+oo:undefined);
      if(!o.band){y0=ya+fh*(.55-.3*z);y1=ya+fh*(.55+.3*z);}}
    if(K.shut)for(const g of [-1,1])kitBox(KIT_S,F,sm+g*ww*.29-(g<0?ww*.17:0),sm+g*ww*.29+(g>0?ww*.17:0),.03+oo,.05+oo,y0,y1,K.shut,-1,'f');};
  // window rows on wall frame F whose eaves are at hE; gRh = roof rise over it when it is a gable end, else null
  // o.pt(s): on outlines split into rectangles, the eaves height of the rectangle wall at s (rows above this wall's storeys go there)
  const rowsOn=(F,rows,dr,hE,gRh,sc,lab,o={})=>{const yB=o.yb??yb,v1=Math.max(1,Math.round((hE-yB)/3)),fh=(hE-yB)/v1,h=hE;
    rows.forEach((r,k)=>{const ts=typeof r==='number'?Array.from({length:r},(_,j)=>(j+.5)/r):r;
      if(k<v1){const ww=1.92*sc*(o.z||1),ya=yB+k*fh;
        ts.forEach((t,j)=>{const sm=Math.min(Math.max(t*F.L,ww/2),F.L-ww/2);if(k===0&&dr.some(([x,w])=>Math.abs(x-sm)<w/2+.75))return;stWin(F,sm,j,k,ya,fh,ww,o,v1===1);});}
      else if(gRh==null&&o.pt){let miss=0;const ww=1.92*sc*(o.z||1);
        ts.forEach((t,j)=>{const sm=Math.min(Math.max(t*F.L,ww/2),F.L-ww/2),hT=o.pt(sm),v2=hT?Math.max(1,Math.round((hT-yB)/3)):0;
          if(k>=v2){miss++;return;}const f2=(hT-yB)/v2;stWin(F,sm,j,k,yB+k*f2,f2,ww,o,v2===1);});
        if(miss)KIT_WARN.push(s.rid+'.'+lab+': row '+k+' has no wall under '+miss+' of its windows');}
      else if(k<=v1+1&&gRh!=null){
        // gable rows: the attic storey from just above the eaves, then a small loft window above it
        const h0=Math.min(fh*.8,gRh*(rows.length>v1+1?.42:.62)),hd=k===v1?h0:h0*.55,yg=k===v1?h+.12:h+.32+h0,wd=1.66*hd/(fh*.8)*sc;
        ts.forEach((t,j)=>{const off=Math.abs(t*F.L-F.L/2),room=(1-(yg+hd-h)/gRh)*F.L/2-off,f=Math.min(1,room*2/wd);
          if(wd*f<.4){KIT_WARN.push(s.rid+'.'+lab+': gable window '+k+'/'+j+' does not fit under the roof');return;}
          kitWin(F,t*F.L,wd*f,yg,yg+hd*f,.24,.76,v1+.1,v1+.9,sty,gcol,wm,j,F.off?.03+F.off(t*F.L):undefined);});}
      else KIT_WARN.push(s.rid+'.'+lab+': row '+k+' has no wall (house has '+v1+' storeys'+(gRh!=null?'':', and this wall is no gable end')+')');});};
  const doorAt={};
  // one door t along wall frame F; returns [centre, width] for the window rows
  const door=(F,D,t)=>{const [dw,dh,dc]=KIT_DOOR[D.type||'single'],gar=D.type==='garage';
      const sm=Math.min(Math.max(t*F.L,dw/2+.1),F.L-dw/2-.1),g=GY(...[0,2].map(k=>F.P(sm,0,0)[k])),steps=D.steps&&!gar,yd=Math.max(yb+.05,g+(steps?.45:.04));
      let Fd=F,od=F.off?F.off(sm):0;
      if(D.porch==='closed'&&!gar){const pw=Math.max(2.2,dw+1.4),pd=1.8,ph=yd+2.5-y0;
        prev(B,[F.P(sm-pw/2,-.05,0),F.P(sm+pw/2,-.05,0),F.P(sm+pw/2,pd,0),F.P(sm-pw/2,pd,0)].map(q=>[q[0],q[2]]),
          {h:ph,y0,yb,wall:s.wall,roof:s.roof,roofSty:s.roofSty,sty:-1,pitched:true,rh:.9,rdir:F.n,kind:'house',rid:s.rid});od=pd;}
      // a recessed entrance: a dark opening with a brick pier on its right
      if(D.porch==='recess'){const ow=dw+.3,oh=dh+.1;kitBox(KIT_S,Fd,sm-ow/2,sm+ow/2,od,od+.03,yd,yd+oh,D.col||[.09,.08,.07],-1,'f');
        kitBox(KIT_S,Fd,sm+ow/2,sm+ow/2+.45,od,od+.3,g-.05,yd+oh+.1,[.52,.3,.24],TI.brick??-1,'flrt');}
      else{if(!gar)kitBox(KIT_S,Fd,sm-dw/2-.08,sm+dw/2+.08,od,od+.03,yd,yd+dh+.08,K.frame||[.9,.9,.88],-1,'f');
        kitBox(KIT_S,Fd,sm-dw/2,sm+dw/2,od,od+.045,yd,yd+dh,D.col||dc,-1,'f');}
      if(steps)kitBox(KIT_S,Fd,sm-dw/2-.3,sm+dw/2+.3,od,od+.9,g-.1,yd,[.6,.6,.58],concrete,'flrt');
      if(D.porch==='canopy')kitBox(B,Fd,sm-dw/2-.5,sm+dw/2+.5,od,od+1.1,yd+dh+.3,yd+dh+.42,s.roof,-1,'flrtb');
      return[sm,dw];};
  for(const D of K.door||[]){const i=W(D.e),F=fw(i);for(const t of D.at==null?[.5]:[].concat(D.at))(doorAt[i]||(doorAt[i]=[])).push(door(F,D,t));}
  for(const [e,rows] of K.win||[]){const i=W(e),Ri=RE(i),z=sizeOf(i);
    rowsOn(fw(i),rows,doorAt[i]||[],topOf(Ri),Ri&&Ri.gab.includes(i)?Ri.rh:null,scaleOf(i),'win: edge '+e,z!=null||SPANS.length||PT?{z,ii:i,pt:PT&&PT(i)}:undefined);}
  for(const [i,Q] of SPANS){const F=fw(i),hT=topOf(RE(i)),s0=Q.at[0]*F.L,s1=Q.at[1]*F.L,u1=Math.max(1,Math.round(F.L/3.2)),vw=Math.max(1,Math.round((hT-yb)/3)),o=.015+(F.off?F.off((s0+s1)/2):0);
    const tn=KIT_S.tn,uv=(x,y)=>[x/F.L*u1,(y-yb)/(hT-yb)*vw];KIT_S.tn=NOTONE;KIT_S.cs=sty>=0?sty+16:-1;
    kitQuad(KIT_S,[F.P(s0,o,yb),F.P(s1,o,yb),F.P(s1,o,hT),F.P(s0,o,hT)],Q.col||s.wall,F.out,Q.sty?TI[Q.sty]:wm,[uv(s0,yb),uv(s1,yb),uv(s1,hT),uv(s0,hT)]);KIT_S.cs=-1;KIT_S.tn=tn;}
  // the plinth follows the OSM outline (not the game's rectangles), as it always has
  if(K.plinth){const ph=K.plinthH||.5;for(let i=0;i<n;i++){const F=kitFrame(P[i],P[(i+1)%n]);if(F.L<.3)continue;const ga=GY(...F.a)+ph,gb=GY(...F.b)+ph;
    kitQuad(KIT_S,[F.P(0,.02,yb),F.P(F.L,.02,yb),F.P(F.L,.02,Math.max(gb,yb+.1)),F.P(0,.02,Math.max(ga,yb+.1))],K.plinth,F.out,concrete);}}
  for(const X of K.ext||[]){const F=fw(W(X.e)),ew=(X.w||.5)*F.L,sm=Math.min(Math.max((X.at??.5)*F.L,ew/2),F.L-ew/2),d=X.d||3,eh=X.h||2.6,roof=X.roof||'lean';
    const fp=[F.P(sm-ew/2,-.05,0),F.P(sm+ew/2,-.05,0),F.P(sm+ew/2,d,0),F.P(sm-ew/2,d,0)].map(q=>[q[0],q[2]]),lean=Math.min(1.2,d*.3);
    const eo={h:eh,y0,yb,wall:X.wall||(X.glazed?[.86,.88,.88]:s.wall),roof:X.roofCol||s.roof,roofSty:s.roofSty,sty:X.glazed?STY.glass:X.sty?(X.sty==='none'?-1:STY[X.sty]):sty,kind:'house',rid:s.rid,
      pitched:roof==='gable',rh:roof==='gable'?Math.min(2.2,ew*.35):null,rdir:F.n,tops:roof==='lean'?[eh+lean,eh+lean,eh,eh]:null},n0=B.pos.length/3;
    prev(B,fp,eo);
    // windows and a door on the extension's front
    if(X.win!=null||X.door!=null){const a=F.P(sm-ew/2,d,0),b=F.P(sm+ew/2,d,0),seg=[[a[0],a[2]],[b[0],b[2]]],Fx=kitFrame(...seg),dr=[];kitMask(B,n0,B.pos.length/3,[seg]);
      if(X.door!=null)dr.push(door(Fx,{col:X.doorCol},X.door));
      if(X.win!=null)rowsOn(Fx,[X.win],dr,y0+eh,null,1,'ext: edge '+X.e,{z:sizeOf(W(X.e)),col:eo.wall,sty:eo.sty>=0?eo.sty:sty,tx:typeof texWall==='function'?texWall(eo):-1});}}
  for(const Q of K.balc||[]){const i=W(Q.e),F=fw(i),bw=Math.max(1.5,(Q.w||.35)*F.L),sm=Math.min(Math.max((Q.at??.5)*F.L,bw/2),F.L-bw/2);
    const k=Math.min(Q.floor??(R&&R.gab.includes(i)?v1:1),v1),y=yb+k*fh,c=Q.col||[.9,.9,.88];
    kitBox(B,F,sm-bw/2,sm+bw/2,0,.9,y-.15,y,[.75,.75,.73],concrete,'flrtb');
    kitBox(B,F,sm-bw/2,sm+bw/2,.86,.9,y,y+1,c,-1,'fkt');kitBox(B,F,sm-bw/2,sm-bw/2+.04,0,.86,y,y+1,c,-1,'lr');kitBox(B,F,sm+bw/2-.04,sm+bw/2,0,.86,y,y+1,c,-1,'lr');}
  // ridge line of the main roof, from the end nearest the front wall's left corner (chim, roof2 positions)
  const ridge=()=>{const {a,b,c,d,run,shortL}=R,ux=(b[0]-a[0])/run,uz=(b[1]-a[1])/run,k=s.hip?Math.min(shortL,run)/2:0;
    let A=[(d[0]+a[0])/2+ux*k,(d[1]+a[1])/2+uz*k],Z=[(b[0]+c[0])/2-ux*k,(b[1]+c[1])/2-uz*k];
    const fl=fw(W(K.f)).a;if(Math.hypot(Z[0]-fl[0],Z[1]-fl[1])<Math.hypot(A[0]-fl[0],A[1]-fl[1]))[A,Z]=[Z,A];return[A,Z];};
  if(K.chim&&R){const RF=kitFrame(...ridge()),ry=h+R.rh;
    for(const t of typeof K.chim==='number'?Array.from({length:K.chim},(_,j)=>(j+.5)/K.chim):K.chim){const sm=Math.min(Math.max(t*RF.L,.4),RF.L-.4);
      kitBox(KIT_S,RF,sm-.26,sm+.26,-.26,.26,ry-.8,ry+.9,CHIMNEY,TI.brick??-1,'fklrt');}}
  for(const Q of K.dorm||[]){const i=W(Q.e),R=RE(i);
    if(!R||!R.eave.includes(i)){KIT_WARN.push(s.rid+'.dorm: edge '+Q.e+' has no roof slope over it');continue;}
    const h=topOf(R),scale=scaleOf(i),F=fw(i),hs=R.shortL/2,slope=x=>h+R.rh*Math.min(x,hs)/hs,X=y=>Math.min(hs,(y-h)/R.rh*hs),s0=.35,yt=h+Math.min(1.7,R.rh*.75),yf=slope(s0)-.05,dc=gcol;
    const shed=Q.type==='shed',cnt=Q.n||(shed?2:1),dw=shed?Math.min(F.L*.55,cnt*2.2):1.7,P2=(s,x,y)=>F.P(s,-x,y);
    const ctr=shed?[F.L/2]:Array.from({length:cnt},(_,j)=>(j+.5)/cnt*F.L);
    for(const c of ctr){const l=c-dw/2,r=c+dw/2,top=shed?yt+.05:yt,xb=X(top);
      kitQuad(B,[P2(l,s0,yf),P2(r,s0,yf),P2(r,s0,yt),P2(l,s0,yt)],dc,F.out,wm);
      for(const [sx,nv] of [[l,F.along.map(v=>-v)],[r,F.along]])kitTri(B,P2(sx,s0,yf),P2(sx,s0,top),P2(sx,xb,top),dc,nv,wm);
      if(shed){const yr=Math.min(yt+.35,h+R.rh),xr=X(yr);
        for(const [sx,nv] of [[l,F.along.map(v=>-v)],[r,F.along]])kitTri(B,P2(sx,s0,top),P2(sx,xr,yr),P2(sx,xb,top),dc,nv,wm);
        kitQuad(B,[P2(l-.1,s0-.15,top),P2(r+.1,s0-.15,top),P2(r+.1,xr,yr),P2(l-.1,xr,yr)],s.roof,[F.out[0],3,F.out[2]],rTx);}
      else{const yp=Math.min(yt+.55,h+R.rh),xr=X(yp),pk=P2(c,s0,yp);
        kitTri(B,P2(l,s0,yt),P2(r,s0,yt),pk,dc,F.out,wm);
        kitQuad(B,[P2(l-.1,s0-.15,yt-.05),P2(c,s0-.15,yp),P2(c,xr,yp),P2(l-.1,xb,yt-.05)],s.roof,[F.out[0]-F.u[0],2,F.out[2]-F.u[1]],rTx);
        kitQuad(B,[P2(c,s0-.15,yp),P2(r+.1,s0-.15,yt-.05),P2(r+.1,xb,yt-.05),P2(c,xr,yp)],s.roof,[F.out[0]+F.u[0],2,F.out[2]+F.u[1]],rTx);}
      const hd=(yt-yf)*.85,wd=1.66*hd/(fh*.8)*scale,wn=shed?cnt:1;
      for(let j=0;j<wn;j++)kitWin(F,l+(j+.5)*dw/wn,Math.min(wd,dw/wn-.2),yf+(yt-yf-hd)/2,yf+(yt-yf+hd)/2,.24,.76,v1+.1,v1+.9,sty,dc,wm,j,.03-s0);}}
  // cross gables: a gabled box whose ridge runs out of the main roof at right angles, buried in the main roof where its ridge meets
  // the slope; its walls stand d metres proud of the wall (at least 0.12 m, so the two never share a plane)
  // a cross gable sits on an eaves wall of whichever rectangle has one there (on any outline the game splits)
  for(const X of K.xg||[]){const i=W(X.e),Ri=XE&&XE(i)||RE(i);
    if(!Ri||!Ri.eave.includes(i)){KIT_WARN.push(s.rid+'.xg: edge '+X.e+(Ri&&Ri.gab.includes(i)?' is a gable end; a cross gable needs an eaves wall (one the roof slopes down to)':' has no roof slope over it'));continue;}
    const F=fw(i),top=topOf(Ri),hs=Ri.shortL/2,cw=Math.min(X.w||Math.min(4,F.L*.4),F.L),sm=Math.min(Math.max((X.at??.5)*F.L,cw/2),F.L-cw/2);
    // up (kit 3): a wall dormer, its walls standing `up` metres from the eaves, its peak at `rise` x the main rise (over 1: above the ridge)
    const up=X.up,rise=X.rise||1,xin=Math.min(hs,rise*hs+.05),dd=Math.max(X.d||0,.12),rx=Math.min(up?Math.max(.5,rise*Ri.rh-up):rise*Ri.rh,cw*.7),gc=X.gable||K.gable,n0=B.pos.length/3;
    const fp=[F.P(sm-cw/2,-xin,0),F.P(sm+cw/2,-xin,0),F.P(sm+cw/2,dd,0),F.P(sm-cw/2,dd,0)].map(q=>[q[0],q[2]]);
    const o={h:top-y0,y0,yb,wall:X.wall||s.wall,roof:X.roofCol||s.roof,roofSty:s.roofSty,sty,pitched:true,rh:rx,rdir:F.n,kind:'house',rid:s.rid,noEave:true};
    if(up){o.y0=o.yb=top;o.h=up;}
    if(!X.wall&&s.wall2){o.wall2=s.wall2;o.band=s.band;}if(gc)o.gable=gc;
    prev(B,fp,o);const n1=B.pos.length/3;
    if(K.gableSty&&B.tx)for(let v=n0;v<n1;v+=3)if(Math.abs(B.nor[v*3+1])<.05&&B.sty[v]<0&&Math.max(B.pos[v*3+1],B.pos[v*3+4],B.pos[v*3+7])>(up?top+up:top)+.01)B.tx[v]=B.tx[v+1]=B.tx[v+2]=TEXI[K.gableSty];
    // a wall dormer's walls are too low for the atlas storey: all of them take the blank tiles, its windows come from `win`
    if(up)for(let v=n0;v<n1;v++)if(B.sty[v]>=0&&B.sty[v]<16)B.sty[v]+=16;
    if(X.win){const a=F.P(sm-cw/2,dd,0),b=F.P(sm+cw/2,dd,0),seg=[[a[0],a[2]],[b[0],b[2]]];kitMask(B,n0,n1,[seg]);
      const z=X.size!=null?kitZ(X.size,sty):sizeOf(i);
      if(up)rowsOn(kitFrame(...seg),X.win,[],top+up,rx,scaleOf(i),'xg: edge '+X.e,{yb:top,band:true,z});
      else rowsOn(kitFrame(...seg),X.win,[],top,rx,scaleOf(i),'xg: edge '+X.e,z!=null?{z}:undefined);}}
  // a stretch of the main roof in another material or colour: a panel 4 cm above the slope
  for(const Q of K.roof2||[]){
    if(!R||s.hip){KIT_WARN.push(s.rid+'.roof2: needs a gable roof on a four-corner outline');continue;}
    const {a,b,c,d,run,shortL}=R,e=s.noEave||(K.xg||[]).length?0:s.kind==='shed'?.25:.5,ux=(b[0]-a[0])/run,uz=(b[1]-a[1])/run,[RA,RZ]=ridge(),fwd=(RZ[0]-RA[0])*ux+(RZ[1]-RA[1])*uz>0;
    const ff=fw(W(K.f)),fm=[(ff.a[0]+ff.b[0])/2,(ff.a[1]+ff.b[1])/2],md=(p,q)=>Math.hypot((p[0]+q[0])/2-fm[0],(p[1]+q[1])/2-fm[1]);
    const near=md(a,b)<md(c,d)?0:1,cx=(a[0]+b[0]+c[0]+d[0])/4,cz=(a[1]+b[1]+c[1]+d[1])/4,ye=h-e*R.rh/(shortL/2),kq=Math.sqrt(1+(shortL/2/Math.max(R.rh,.1))**2)/3;
    const st=Q.sty?STY[Q.sty]:roofSty(s),tx=typeof TEX_ROOF!=='undefined'?TEX_ROOF[st]??-1:-1;
    const M0=[(d[0]+a[0])/2,(d[1]+a[1])/2];
    for(const [k,p,q] of [[0,a,b],[1,d,c]]){if(Q.side!=='both'&&(Q.side==='back'?1-near:near)!==k)continue;
      const ox=(p[0]+q[0])/2-cx,oz=(p[1]+q[1])/2-cz,ol=Math.hypot(ox,oz),nx=ox/ol,nz=oz/ol;
      // s metres along the ridge from the a/d end: eaves point (overhang e out) and ridge point
      const at=t=>{const sl=(fwd?t:1-t)*(run+2*e)-e;return[p[0]+ux*sl+nx*e,p[1]+uz*sl+nz*e,M0[0]+ux*sl,M0[1]+uz*sl];};
      const A=at(Q.at[0]),Z=at(Q.at[1]);
      const V=[[A[0],ye,A[1]],[Z[0],ye,Z[1]],[Z[2],h+R.rh,Z[3]],[A[2],h+R.rh,A[3]]].map(v=>[v[0]+nx*.04,v[1]+.04,v[2]+nz*.04]);
      const uv=v=>[(v[0]*ux+v[2]*uz)/3.2,(v[1]-ye)*kq];B.cs=st;kitQuad(B,V,Q.col||s.roof,[nx,2,nz],tx,V.map(uv));B.cs=-1;}}
  KIT_S.tn=NOTONE;
}
// walked outline edge i lies on the line of segment u-v (a part's wall): parallel and within 0.3 m
function kitOn2(a,b,u,v){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),M=Math.hypot(v[0]-u[0],v[1]-u[1]);
  return Math.abs(((b[0]-a[0])*(v[1]-u[1])-(b[1]-a[1])*(v[0]-u[0]))/(L*M))<.1&&Math.abs(((u[0]-a[0])*(b[1]-a[1])-(u[1]-a[1])*(b[0]-a[0]))/L)<.3;}
function kitOn(P,i,u,v){return kitOn2(P[i],P[(i+1)%P.length],u,v);}
// pitched roof of one 4-corner part: corners [a,b,c,d] (ridge a->b), its gable-end and eaves edges among the walked edges `on` finds
function kitRoof(pp,sp,on){const wp=polyArea(pp)>0?pp.slice().reverse():pp,[a,b,c,d]=pitchOrder(wp,sp),shortL=Math.hypot(c[0]-b[0],c[1]-b[1]),run=Math.hypot(b[0]-a[0],b[1]-a[1]);
  return{a,b,c,d,shortL,run,rh:sp.rh!=null?Math.min(sp.rh,shortL*.7):Math.min(shortL*.42,4),gab:sp.hip?[]:[...on(b,c),...on(d,a)],eave:[...on(a,b),...on(c,d)],top:(sp.y0||0)+sp.h};}
// kit 3: a half-hipped gable roof. addBuilding drew a gable roof on four corners from vertex v0; the top f of each gable triangle goes,
// the ridge ends move in by f x half the span, and each end gets a small hip facet (with its slope fill and eaves underside)
function kitHalfHip(B,v0,p,s,f){
  const v1=B.pos.length/3,P=polyArea(p)>0?p.slice().reverse():p,[a,b,c,d]=pitchOrder(P,s),h=(s.y0||0)+s.h;
  const shortL=Math.hypot(c[0]-b[0],c[1]-b[1]),run=Math.hypot(b[0]-a[0],b[1]-a[1]),rh=s.rh!=null?Math.min(s.rh,shortL*.7):Math.min(shortL*.42,s.kind==='church'?8:4);
  const ux=(b[0]-a[0])/run,uz=(b[1]-a[1])/run,e=s.noEave?0:s.kind==='shed'?.25:.5,ye=h-e*rh/(shortL/2),cx=(a[0]+b[0]+c[0]+d[0])/4,cz=(a[1]+b[1]+c[1]+d[1])/4;
  const grow=q=>{const rx=q[0]-cx,rz=q[1]-cz,su=Math.sign(rx*ux+rz*uz),sv=Math.sign(rz*ux-rx*uz);return[q[0]+e*(su*ux-sv*uz),ye,q[1]+e*(su*uz+sv*ux)];};
  const yc=h+rh*(1-f),sb=f*shortL/2,kq=Math.sqrt(1+(shortL/2/Math.max(rh,.1))**2)/3,rs=roofSty(s),rtx=typeof TEX_ROOF!=='undefined'?TEX_ROOF[rs]??-1:-1;
  const at=(v,q)=>Math.abs(B.pos[v*3]-q[0])<1e-3&&Math.abs(B.pos[v*3+1]-q[1])<1e-3&&Math.abs(B.pos[v*3+2]-q[2])<1e-3,set=(v,q)=>{B.pos[v*3]=q[0];B.pos[v*3+1]=q[1];B.pos[v*3+2]=q[2];};
  const roofTri=(t,w,along)=>{const uv=q=>[(along?q[0]*ux+q[2]*uz:q[2]*ux-q[0]*uz)/3.2,(q[1]-ye)*kq];B.cs=rs;kitTri(B,t[0],t[1],t[2],s.roof,w,rtx,t.map(uv));B.cs=-1;kitTri(B,t[0],t[1],t[2],EAVES,w.map(x=>-x),-1);};
  for(const [m,q1,q2,sg] of [[[(d[0]+a[0])/2,(d[1]+a[1])/2],d,a,1],[[(b[0]+c[0])/2,(b[1]+c[1])/2],b,c,-1]]){
    const rX=[m[0]-sg*ux*e,h+rh,m[1]-sg*uz*e],g=[m[0],h+rh,m[1]],R2=[m[0]+sg*ux*sb,h+rh,m[1]+sg*uz*sb],pr=q=>[q[0]+(m[0]-q[0])*(1-f),yc,q[2]+(m[1]-q[2])*(1-f)];
    // the gable triangle (apex, x, y) becomes (x', x, y) + (y, y', x'): its top is cut off at yc
    for(let v=v0;v<v1;v+=3){if(Math.abs(B.nor[v*3+1])>.05)continue;const k=[0,1,2].find(j=>at(v+j,g));if(k==null)continue;
      const X=[0,1,2].map(j=>[B.pos[(v+j)*3],B.pos[(v+j)*3+1],B.pos[(v+j)*3+2]]),x=X[(k+1)%3],y=X[(k+2)%3];set(v+k,pr(x));
      const n=B.pos.length/3;B.pos.push(...y,...pr(y),...pr(x));for(const A of ['col','nor'])B[A].push(...B[A].slice(v*3,v*3+9));B.uv.push(...B.uv.slice(v*2,v*2+6));
      if(B.sty)B.sty.push(B.sty[v],B.sty[v],B.sty[v]);if(B.tx&&B.tx[v]!=null)B.tx[n]=B.tx[n+1]=B.tx[n+2]=B.tx[v];
      for(let r=0,L=B.tr.length;r<L;r+=5)if(B.tr[r]===v)B.tr.push(n,...B.tr.slice(r+1,r+5));break;}
    const t=(yc-ye)/(h+rh-ye),sq=[q1,q2].map(q=>{const Q=grow(q);return[Q,[Q[0]+(rX[0]-Q[0])*t,yc,Q[2]+(rX[2]-Q[2])*t]];});
    for(let v=v0;v<v1;v++)if(at(v,rX))set(v,R2);
    for(const [Q,S] of sq)roofTri([Q,S,R2],[Q[0]-cx,2,Q[2]-cz],1);
    roofTri([sq[0][1],sq[1][1],R2],[-sg*ux,2,-sg*uz],0);}
}
// While a described house's walls are drawn: gable colour, no automatic chimney/dormers, wing roofs, and where its triangles start.
// Its parts are added once the whole building is drawn (facadeRec), on the OSM outline, so outlines split into rectangles work too.
// ---------- kit defaults: rules for the houses nobody described (Phase 2 of reports/Better houses without memory cost.md) ----------
// Windows per wall n = round(L / 4.2) (fitted to the walls of the described houses; one per 3.2 m bay was 0.7 too many on average),
// sheds floor(L / 5), garages none. One-storey walls (winFix sizes their windows in metres) spread n windows by widening the atlas
// bay: no new triangles. Taller walls keep their bays and blank the spare ones at one end: one quad more. Then an attic window in
// each open gable of a house roof with room under it, a door and step on the long wall facing the street, garage doors, a shed door,
// and barge boards and fascia on every pitched roof. Attic windows are atlas quads in the merged mesh (glow at night); doors, steps
// and boards are quads of one instanced mesh without shadow. A house with a KIT entry keeps what it says and only gets the roof boards.
// window.__kitNoDef turns all of it off (tests that compare against builds without it).
const DEF={on:true,B:null,walls:new Map(),gab:new Map(),q:[],n:{}};
const DEF_DOOR=[[.36,.23,.15],[.47,.33,.22],[.24,.17,.12],[.86,.86,.83],[.30,.34,.30],[.52,.22,.16],[.62,.6,.55]];
const DEF_GAR=[[.34,.40,.31],[.40,.29,.2],[.5,.52,.51],[.47,.25,.18],[.32,.37,.43],[.74,.74,.71],[.26,.27,.26]];
const defPick=(id,k,a)=>a[Math.floor(hash(id+k)*a.length)],defN=k=>DEF.n[k]=(DEF.n[k]||0)+1;
// one instance: origin O, width vector X, height vector Y, outward unit normal Z, colour c (a quad is turned to face Z)
function defInst(A,O,X,Y,Z,c){const f=(X[1]*Y[2]-X[2]*Y[1])*Z[0]+(X[2]*Y[0]-X[0]*Y[2])*Z[1]+(X[0]*Y[1]-X[1]*Y[0])*Z[2]<0?1:0;
  A.push(O[0]+f*X[0],O[1]+f*X[1],O[2]+f*X[2],X[0]-2*f*X[0],X[1]-2*f*X[1],X[2]-2*f*X[2],Y[0],Y[1],Y[2],Z[0],Z[1],Z[2],c[0],c[1],c[2]);}
// the walls addBuilding just drew for spec s (2 triangles per edge from v0, as the core draws them): window count rule, and a record
// of each wall (ends, outward normal, top, window centres) for doors; null when the triangles are not where the core puts them
function defWalls(B,v0,p,s){
  const P=polyArea(p)>0?p.slice().reverse():p,n=P.length,yb=s.yb||0,h=(s.y0||0)+s.h,v1=Math.max(1,Math.round((h-yb)/3)),out=[];let t=v0;
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.05)continue;
    if(t*3+2>=B.pos.length||Math.abs(B.pos[t*3]-a[0])>1e-3||Math.abs(B.pos[t*3+1]-yb)>1e-3||Math.abs(B.pos[t*3+2]-a[1])>1e-3)return null;
    const ux=dx/L,uz=dz/L,T=t,st=B.sty?B.sty[T]:-1;let ta=yb,tb=yb;t+=6;
    for(let v=T;v<T+6;v++)if(B.pos[v*3+1]>yb+1e-4){if((B.pos[v*3]-a[0])*ux+(B.pos[v*3+2]-a[1])*uz<L/2)ta=B.pos[v*3+1];else tb=B.pos[v*3+1];}
    const w={a,b,L,u:[ux,uz],n:[-uz,ux],yb,ta,tb,wins:[],hw:0,masked:!(st>=0&&st%32<16)};out.push(w);
    if(w.masked)continue;
    const u1=Math.max(1,Math.round(L/3.2)),nn=s.gar?0:s.kind==='shed'?Math.floor(L/5):Math.max(1,Math.round(L/4.2)),one=B.uv[T*2]>=WIN_U/2;
    if(nn===0){for(let v=T;v<T+6;v++)B.sty[v]=st+16;w.masked=true;defN('blankWall');continue;}
    const bw=L/u1;w.hw=one?.65:.27*bw+.05;
    if(!WIN_FIX[st%32]||v1>3||s.balcony===true||nn>=u1){for(let j=0;j<u1;j++)w.wins.push((j+.5)*bw);continue;}
    if(one){for(let v=T;v<T+6;v++){const u=B.uv[v*2],o=u>=WIN_U/2?WIN_U:0;B.uv[v*2]=o+(u-o)*nn/u1;}
      for(let j=0;j<nn;j++)w.wins.push((j+.5)*L/nn);defN('widened');continue;}
    // taller walls: nn bays in the middle keep their windows, the spare wall at both ends takes the blank tiles (uv continues across)
    const c0=(L-nn*bw)/2,c1=L-c0,yt=q=>ta+(tb-ta)*q/L;let vt=-1e9,vb=1e9;
    for(let v=T;v<T+6;v++){vt=Math.max(vt,B.uv[v*2+1]);vb=Math.min(vb,B.uv[v*2+1]);const q=(B.pos[v*3]-a[0])*ux+(B.pos[v*3+2]-a[1])*uz,e=q<L/2?c0:c1;
      B.pos[v*3]=a[0]+ux*e;B.pos[v*3+2]=a[1]+uz*e;if(B.pos[v*3+1]>yb+1e-4)B.pos[v*3+1]=yt(e);B.uv[v*2]=(e-c0)/bw;}
    let tn=NOTONE;for(let k=B.tr.length-5;k>=0&&B.tr[k]>=v0;k-=5)if(B.tr[k]===T){tn=B.tr.slice(k+1,k+5);break;}
    const c=[B.col[T*3],B.col[T*3+1],B.col[T*3+2]],nr=[B.nor[T*3],B.nor[T*3+1],B.nor[T*3+2]],Q=(q,y)=>[a[0]+ux*q,y,a[1]+uz*q],n0=B.pos.length/3,U=q=>(q-c0)/bw;
    B.cs=st+16;B.tn=tn;
    for(const [sa,sb] of [[0,c0],[c1,L]]){addTri(B,Q(sa,yb),Q(sb,yb),Q(sb,yt(sb)),c,[U(sa),vb],[U(sb),vb],[U(sb),vt],nr);addTri(B,Q(sa,yb),Q(sb,yt(sb)),Q(sa,yt(sa)),c,[U(sa),vb],[U(sb),vt],[U(sa),vt],nr);}
    B.cs=-1;B.tn=NOTONE;if(B.tx&&B.tx[T]!=null)for(let v=n0;v<n0+12;v++)B.tx[v]=B.tx[T];
    for(let j=0;j<nn;j++)w.wins.push(c0+(j+.5)*bw);defN('blankBays');}
  return out;
}
// the pitched roof addBuilding just drew (recomputed as the core does, then found in B): barge boards on the gable rakes and fascia on
// the eaves, hanging .18-.22 m below the roof edge; and the open gables of an undescribed house, for attic windows once it is whole
function defRoof(B,v0,p,s,K){
  if(!s.pitched||p.length!==4||s.tops||s.front||K&&K.halfHip)return;
  const P=polyArea(p)>0?p.slice().reverse():p,[a,b,c,d]=pitchOrder(P,s),h=(s.y0||0)+s.h,shortL=Math.hypot(c[0]-b[0],c[1]-b[1]),run=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const rh=s.rh!=null?Math.min(s.rh,shortL*.7):Math.min(shortL*.42,s.kind==='church'?8:4),cx=(a[0]+b[0]+c[0]+d[0])/4,cz=(a[1]+b[1]+c[1]+d[1])/4,ux=(b[0]-a[0])/run,uz=(b[1]-a[1])/run;
  const e=s.noEave?0:s.kind==='shed'?.25:.5,ye=h-e*rh/(shortL/2),k=s.hip?Math.min(shortL,run)/2:-e;
  const grow=q=>{const rx=q[0]-cx,rz=q[1]-cz,su=Math.sign(rx*ux+rz*uz),sv=Math.sign(rz*ux-rx*uz);return[q[0]+e*(su*ux-sv*uz),ye,q[1]+e*(su*uz+sv*ux)];};
  const [A2,B2,C2,D2]=[a,b,c,d].map(grow),mA=[(d[0]+a[0])/2,(d[1]+a[1])/2],mB=[(b[0]+c[0])/2,(b[1]+c[1])/2],rA=[mA[0]+ux*k,h+rh,mA[1]+uz*k],rB=[mB[0]-ux*k,h+rh,mB[1]-uz*k];
  let ok=false;for(let v=v0,N=B.pos.length/3;v<N&&!ok;v++)ok=Math.abs(B.pos[v*3]-A2[0])<1e-3&&Math.abs(B.pos[v*3+1]-A2[1])<1e-3&&Math.abs(B.pos[v*3+2]-A2[2])<1e-3;
  if(!ok)return;
  const u=hash(s.rid+'bb'),col=u<.7?s.roof.map(x=>x*.62):u<.92?[.28,.2,.15]:[.78,.77,.73];
  for(const [Pq,Q] of s.hip?[[A2,B2],[B2,C2],[C2,D2],[D2,A2]]:[[A2,B2],[C2,D2],[B2,rB],[rB,C2],[D2,rA],[rA,A2]]){
    const dx=Q[0]-Pq[0],dz=Q[2]-Pq[2],l=Math.hypot(dx,dz);if(l<.05)continue;let nx=-dz/l,nz=dx/l;if(((Pq[0]+Q[0])/2-cx)*nx+((Pq[2]+Q[2])/2-cz)*nz<0){nx=-nx;nz=-nz;}
    const t=Math.abs(Q[1]-Pq[1])>.05?.22:.15;defInst(DEF.q,[Pq[0]+nx*.02,Pq[1]+.03,Pq[2]+nz*.02],[dx,Q[1]-Pq[1],dz],[0,-t-.03,0],[nx,0,nz],col);defN('boards');}
  if(K||s.hip||s.kind!=='house'||s.gar||rh<2.3||shortL<5.5||!(s.sty>=0))return;
  const gc=s.gable||(s.wall2&&(s.yb||0)+.3+(s.band==null?3:s.band)<=h+.01?s.wall2:s.wall),wm=typeof texWall==='function'?texWall(s):-1,G=DEF.gab.get(s.rid)||[];
  for(const [q1,q2,m,sg] of [[b,c,mB,1],[d,a,mA,-1]])G.push({q1,q2,m,o:[ux*sg,uz*sg],h,rh,W:shortL,sty:s.sty%16,gc,wm});
  DEF.gab.set(s.rid,G);
}
// attic windows in the gables of a finished house: not between its rectangles, not over a wall a look left blank, where they fit
function defAttic(id,pts){
  const G=DEF.gab.get(id),Wl=DEF.walls.get(id);DEF.gab.delete(id);if(!G||!Wl)return;const B=DEF.B,same=(p,q)=>Math.abs(p[0]-q[0])<1e-3&&Math.abs(p[1]-q[1])<1e-3;
  G.forEach((g,gi)=>{if(pip(g.m[0]+g.o[0]*.4,g.m[1]+g.o[1]*.4,pts))return;
    const w=Wl.find(w=>same(w.a,g.q1)&&same(w.b,g.q2)||same(w.a,g.q2)&&same(w.b,g.q1));if(!w||w.masked)return;
    const two=g.W>=8.5&&g.rh>=3.4&&hash(id+'a2'+gi)<.6,ww=two?.8:.9,room=y=>g.W/2*(1-(y-g.h)/g.rh)-.4;
    let y0=g.h+.35,hd=1.15;if(room(y0+hd)<(two?.75:0)+ww/2){y0=g.h+.2;hd=.95;}if(room(y0+hd)<(two?.75:0)+ww/2)return;
    const F=kitFrame(w.a,w.b),j=2+Math.floor(hash(id+'aj'+gi)*60);B.cs=g.sty;
    for(const sm of two?[F.L/2-.75,F.L/2+.75]:[F.L/2]){kitQuad(B,[F.P(sm-ww/2,.03,y0),F.P(sm+ww/2,.03,y0),F.P(sm+ww/2,.03,y0+hd),F.P(sm-ww/2,.03,y0+hd)],g.gc,F.out,g.wm,
      [[j+.22,1.2],[j+.78,1.2],[j+.78,1.86],[j+.22,1.86]]);defN('attic');}
    B.cs=-1;});
}
// a spot for a door dw wide on wall w: the middle of a stretch free of windows (inner stretches first), or null
// (windows of other rectangles' walls on the same line count too: a split outline can draw two walls there)
function defGap(w,dw,id,Wl){const ws=[];for(const o of Wl)if(o===w||!o.masked&&o.n[0]*w.n[0]+o.n[1]*w.n[1]>.99&&Math.abs((o.a[0]-w.a[0])*w.n[0]+(o.a[1]-w.a[1])*w.n[1])<.3)
    for(const c of o.wins){const s=(o.a[0]+o.u[0]*c-w.a[0])*w.u[0]+(o.a[1]+o.u[1]*c-w.a[1])*w.u[1];if(s>-o.hw&&s<w.L+o.hw)ws.push([s-o.hw,s+o.hw]);}
  ws.sort((p,q)=>p[0]-q[0]);const iv=[];let s0=.45;for(const [x,y] of ws){iv.push([s0,x]);s0=Math.max(s0,y);}iv.push([s0,w.L-.45]);
  const ok=iv.filter(q=>q[1]-q[0]>=dw+.46),inner=ok.filter(q=>q[0]>.45&&q[1]<w.L-.45),pk=inner.length?inner:ok;if(!pk.length)return null;
  const q=pk[Math.floor(hash(id+'dg')*pk.length)];return(q[0]+q[1])/2;}
// a door (frame and leaf quads, and a step when it stands above the ground) centred sm along wall w
function defDoor(W,w,sm,dw,dh,col,frame,step,lift){
  const x=w.a[0]+w.u[0]*sm,z=w.a[1]+w.u[1]*sm,g=GY(x,z),top=w.ta+(w.tb-w.ta)*sm/w.L,yd=Math.max(w.yb+.02,g+lift);
  if(yd+dh+.15>top||W.inBuilding(x+w.n[0]*1.2,z+w.n[1]*1.2))return false;
  const U=[w.u[0],0,w.u[1]],N=[w.n[0],0,w.n[1]],at=(s,o,y)=>[w.a[0]+w.u[0]*s+w.n[0]*o,y,w.a[1]+w.u[1]*s+w.n[1]*o],fw=dw+(step?.16:.12);
  if(frame)defInst(DEF.q,at(sm-fw/2,.03,yd-.02),U.map(v=>v*fw),[0,dh+.08,0],N,frame);
  defInst(DEF.q,at(sm-dw/2,.045,yd),U.map(v=>v*dw),[0,dh,0],N,col);
  // the step: front, top and both ends, four more quads
  if(step&&yd-g>.12){const sw=dw+.6,sh=yd-g+.12,c=[.62,.62,.6],up=[0,sh,0],X=U.map(v=>v*sw),D=N.map(v=>v*.85);
    defInst(DEF.q,at(sm-sw/2,.85,g-.12),X,up,N,c);defInst(DEF.q,at(sm-sw/2,.85,yd),X,D.map(v=>-v),[0,1,0],c);
    defInst(DEF.q,at(sm-sw/2,0,g-.12),D,up,U.map(v=>-v),c);defInst(DEF.q,at(sm+sw/2,0,g-.12),D,up,U,c);}
  return true;}
// once the town is built: house doors facing the street, garage doors, shed doors; then the instanced mesh
function defPost(W){
  for(const r of FX.W===W?FX.recs:[]){const Wl=DEF.walls.get(r.id);if(!Wl)continue;const sp=r.specs[0][1],id=r.id;
    const ext=Wl.filter(w=>w.L>=2&&!pip(w.a[0]+w.u[0]*w.L/2+w.n[0]*.3,w.a[1]+w.u[1]*w.L/2+w.n[1]*.3,r.pts));if(!ext.length)continue;
    let cx=0,cz=0;for(const q of r.pts){cx+=q[0]/r.pts.length;cz+=q[1]/r.pts.length;}
    // nearest road (service roads and tracks count 15 m further than streets)
    let rd=null;for(const q of W.roadSegs(cx,cz)){const R=q[4];if(!R||R.cls>3)continue;const dx=q[2]-q[0],dz=q[3]-q[1],l2=dx*dx+dz*dz||1,t=clamp(((cx-q[0])*dx+(cz-q[1])*dz)/l2,0,1),x=q[0]+dx*t,z=q[1]+dz*t,dd=Math.hypot(x-cx,z-cz);
      if(!rd||dd+(R.cls>1?15:0)<rd.k)rd={k:dd+(R.cls>1?15:0),d:dd,x:(x-cx)/(dd||1),z:(z-cz)/(dd||1)};}
    const face=w=>rd?w.n[0]*rd.x+w.n[1]*rd.z:hash(id+w.L.toFixed(2))-.5,mx=Math.max(...ext.map(w=>w.L)),mn=Math.min(...ext.map(w=>w.L));
    if(sp.kind==='house'&&!sp.gar){
      for(const w of ext.filter(w=>w.L>=Math.max(3,mx*.7)).sort((p,q)=>face(q)-face(p)).slice(0,2)){const sm=defGap(w,.95,id,Wl);
        if(sm!=null&&defDoor(W,w,sm,.95,2,defPick(id,'dc',DEF_DOOR),[.88,.88,.85],true,.3)){defN('door');break;}}
      continue;}
    if(sp.kind!=='shed'||sp.sty===STY.glass)continue;
    // garages: OSM garage(s) and cadastre garages, and sheds of a garage's size whose short wall faces a road within 25 m
    const four=r.pts.length===4,gl=!sp.gar&&four&&mn>=2.8&&mn<=4.6&&mx>=5&&mx<=8.5&&rd&&rd.d<25&&hash(id+'gl')<.7;
    if(sp.gar||gl){const row=mx>=9&&mx>=mn*2,cand=row?ext.filter(w=>w.L>=mx*.9):ext.filter(w=>w.L>=2.6&&(!gl||w.L<=mn+.1));
      const walls=row&&mn>=9?cand:cand.sort((p,q)=>face(q)-face(p)).slice(0,1);let k0=0;
      for(const w of walls){const nb=row?Math.max(1,Math.round(w.L/3.3)):1,bw=w.L/nb,dw=Math.min(2.5,bw-.5);if(dw<2)continue;
        for(let j=0;j<nb;j++){const top=w.ta+(w.tb-w.ta)*(j+.5)/nb,g=GY(w.a[0]+w.u[0]*(j+.5)*bw,w.a[1]+w.u[1]*(j+.5)*bw),dh=Math.min(2.1,top-Math.max(w.yb+.02,g+.02)-.3);
          if(dh>=1.7&&defDoor(W,w,(j+.5)*bw,dw,dh,defPick(id,'g'+(row?j:0)+k0,DEF_GAR),[.24,.24,.23],false,.02))defN('garage');}k0++;}
      continue;}
    // other sheds: a plank door on the longest wall, either end
    const w=ext.reduce((p,q)=>q.L>p.L?q:p),sm=defGap(w,.85,id,Wl);
    if(sm!=null&&defDoor(W,w,sm,.85,1.85,[.38,.27,.18],null,false,.05))defN('shedDoor');}
  const mk=(A,geo,name)=>{if(!A.length)return;const n=A.length/15,m=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial(),n),M=new THREE.Matrix4(),C=new THREE.Color();
    for(let i=0;i<n;i++){const o=i*15;M.set(A[o+3],A[o+6],A[o+9],A[o],A[o+4],A[o+7],A[o+10],A[o+1],A[o+5],A[o+8],A[o+11],A[o+2],0,0,0,1);m.setMatrixAt(i,M);m.setColorAt(i,C.setRGB(A[o+12],A[o+13],A[o+14]));}
    m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;m.name=name;m.castShadow=false;m.receiveShadow=true;m.frustumCulled=false;m.matrixAutoUpdate=false;m.updateMatrix();worldGroup.add(m);};
  const quad=new THREE.BufferGeometry();
  quad.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));quad.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));quad.setIndex([0,1,2,0,2,3]);
  mk(DEF.q,quad,'def_quads');
  DEF.last={n:DEF.n,quads:DEF.q.length/15};DEF.walls.clear();DEF.gab.clear();DEF.q=[];
}
// garages known from OSM (garage, garages) or the cadastre (bld2 class g)
{const bs=buildingSpec;buildingSpec=(w,pts,area)=>{const sp=bs(w,pts,area);if(/^garages?$/.test(w.tags.building)||typeof BLD2!=='undefined'&&(BLD2.get(w.id)||{}).c==='g')sp.gar=true;return sp;};}
{const prev=addBuilding;addBuilding=function(B,p,s){
  const v0=B.pos.length/3,r=prev(B,p,s);
  if(!DEF.on||!s||!s.rid||B.pos.length/3===v0)return r;
  const K=typeof KIT!=='undefined'&&KIT[s.rid];
  if(!K&&(s.kind==='house'||s.kind==='shed')){const W=defWalls(B,v0,p,s);if(W){DEF.B=B;DEF.walls.set(s.rid,(DEF.walls.get(s.rid)||[]).concat(W));}}
  defRoof(B,v0,p,s,K);
  return r;};
  const fr=facadeRec;facadeRec=function(W,w,t,pts,...a){fr(W,w,t,pts,...a);if(DEF.on)defAttic(w.id,pts);};}
const KIT_AT=new Map();let KIT_B=null;
{const prev=addBuilding;addBuilding=function(B,p,s){
  const K=s&&s.rid&&typeof KIT!=='undefined'&&KIT[s.rid];
  // a look that pitches a part the LiDAR fits with one slope (`tops`) or an outline of 5+ corners the game does not split: the walls
  // follow the LiDAR or the whole outline while the roof covers its own rectangle at h (floating, walls through it). Said, not changed.
  if(!K&&s&&s.rid&&s.pitched&&(s.tops||p.length!==4)&&typeof LOOK!=='undefined'&&LOOK[s.rid])KIT_LOOKW.add(s.rid);
  if(!K||KIT_DONE.has(s.rid)||!s.wall)return prev(B,p,s);
  if(!KIT_AT.has(s.rid)){KIT_AT.set(s.rid,B.pos.length/3);KIT_PI.set(s.rid,0);}KIT_B=B;
  const k=KIT_PI.get(s.rid);KIT_PI.set(s.rid,k+1);
  if(K.chim)s.chimney=false;if(K.dorm)s.dormer=false;
  // chimneys measured from LiDAR (s.chim) give way to the described ones
  const g=K.gable,o={};if(Array.isArray(g)&&g.length===3&&g.every(x=>typeof x==='number'&&x>=0&&x<=1))o.gable=g;if(K.chim)o.chim=null;
  // a cross gable sits flush on the roof: the main eaves overhang would cut through its gable, so it goes (as facades2 does for wings)
  if(Array.isArray(K.xg)&&K.xg.some(kitXgOk))o.noEave=true;
  Object.assign(o,kitWingOv(K.wings,k));
  // a part drawn pitched keeps no single-slope LiDAR walls (they would stand at 3-6 m under a roof at h: c2707), and an outline of 5+
  // corners drawn whole gets no pitched roof (addBuilding would roof its first four corners): warned; a wing's `roof` says it outright
  const pz=o.pitched??s.pitched;
  if(pz&&o.tops!==null&&s.tops){o.tops=null;KIT_WARN.push(s.rid+'.wings: rectangle '+k+' has a single-slope LiDAR roof; its walls now stop at the eaves under the '+((o.hip??s.hip)?'hip':'gable')+' (give the wing a `roof` and `h`)');}
  if(pz&&p.length!==4){o.pitched=false;o.hip=false;KIT_WARN.push(s.rid+': a pitched roof needs four corners ('+p.length+' here); drawn as the game measures it');}
  const s2=Object.keys(o).length?Object.assign({},s,o):s,cut=Array.isArray(K.wings)&&kitWingOk(K.wings[k])?kitCut(p,K.wings[k]):null;
  // kit 3: a wing cut short (`d`): its front part keeps the roof, the part behind gets a flat roof at the same eaves
  if(cut){const r=prev(B,cut[0],s2);prev(B,cut[1],Object.assign({},s2,{pitched:false,hip:false,rh:null,rdir:null,ridge:null,chim:null,tops:null,skel:null}));return r;}
  const v0=B.pos.length/3,r=prev(B,p,s2);
  if(K.halfHip&&(K.halfHip===true||kitN(K.halfHip,.15,.6))&&p.length===4&&s2.pitched&&!s2.hip&&!s2.tops&&!s2.skel&&!s2.front)kitHalfHip(B,v0,p,s2,K.halfHip===true?.35:K.halfHip);
  return r;};
  const fr=facadeRec;facadeRec=function(W,w,t,pts,specs,top){
    fr(W,w,t,pts,specs,top);const B=KIT_B;
    if(!KIT_AT.has(w.id)||KIT_DONE.has(w.id))return;KIT_DONE.add(w.id);
    const n=pts.length,K=kitNorm(w.id,KIT[w.id],n),rev=polyArea(pts)>0,P=rev?pts.slice().reverse():pts,Wk=e=>rev?(n-2-e+n)%n:e,v0=KIT_AT.get(w.id),v1=B.pos.length/3;
    // a wing cut short (kit 3 `d`) has its roof on the front part only
    const SP=specs.map(([pp,sp],k)=>{const c=Array.isArray(K.wings)&&kitWingOk(K.wings[k])?kitCut(pp,K.wings[k]):null;return[c?c[0]:pp,Object.assign({},sp,kitWingOv(K.wings,k))];});
    if(K.wings&&K.wings.length>specs.length)KIT_WARN.push(w.id+'.wings: the game splits this outline into '+specs.length+' part(s)');
    // heights and roof from the largest part
    let [pp,sp]=SP[0];for(const q of SP)if(Math.abs(polyArea(q[0]))>Math.abs(polyArea(pp)))[pp,sp]=q;
    // outlines of 8+ corners that the game draws as several rectangles: a wall's parts go on the rectangle wall drawn over it
    // (up to 0.6 m off the OSM line), and gable rows, dormers and cross gables use the roof of the rectangle the wall belongs to
    const big=n>=8&&specs.length>1;
    const OFa=[],SGa=[],PTa=[],EGa=P.map((a,i)=>{const b=P[(i+1)%n];if(!big)return[a,b];const L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L;let best=null;const all=[];
      for(const [k,[q]] of specs.entries())for(let j=0;j<q.length;j++){const u=q[j],v=q[(j+1)%q.length],M=Math.hypot(v[0]-u[0],v[1]-u[1]);
        if(Math.abs(((b[0]-a[0])*(v[1]-u[1])-(b[1]-a[1])*(v[0]-u[0]))/(L*M))>.1)continue;
        // offset of that wall's line out of the house, at both ends of the OSM edge
        const off=x=>((x[0]-u[0])*(v[1]-u[1])-(x[1]-u[1])*(v[0]-u[0]))/M,g=(nx*(v[1]-u[1])-nz*(v[0]-u[0]))/M,oa=-off(a)/g,ob=-off(b)/g;
        const t0=((u[0]-a[0])*(b[0]-a[0])+(u[1]-a[1])*(b[1]-a[1]))/L,t1=((v[0]-a[0])*(b[0]-a[0])+(v[1]-a[1])*(b[1]-a[1]))/L;
        if(Math.min(t0,t1)>L-.3||Math.max(t0,t1)<.3||Math.max(Math.abs(oa),Math.abs(ob))>.6)continue;
        all.push([oa,ob,Math.min(t0,t1),Math.max(t0,t1),k]);
        if(!best||Math.abs(oa)+Math.abs(ob)<Math.abs(best[0])+Math.abs(best[1]))best=[oa,ob];}
      // several rectangles can stand on one OSM edge, each a little in or out: OF[i](s) is the wall's offset from the frame line at s
      const g=best&&Math.max(Math.abs(best[0]),Math.abs(best[1]))>.03?best:[0,0],ln=(q,s)=>q[0]+(q[1]-q[0])*s/L;
      OFa[i]=all.length>1?(s=>{const q=all.find(q=>s>=q[2]-.05&&s<=q[3]+.05)||best;return ln(q,s)-ln(g,s);}):null;
      // PT[i](s): eaves height of the tallest rectangle wall standing at s on this edge
      PTa[i]=s=>{let m=0;for(const q of all)if(s>=q[2]-.05&&s<=q[3]+.05){const r=SP[q[4]][1];m=Math.max(m,(r.y0||0)+r.h);}return m||null;};
      SGa[i]=all.map(q=>[[a[0]+nx*q[0],a[1]+nz*q[0]],[b[0]+nx*q[1],b[1]+nz*q[1]]]);
      return g===best?[[a[0]+nx*best[0],a[1]+nz*best[0]],[b[0]+nx*best[1],b[1]+nz*best[1]]]:[a,b];});
    const EG=i=>EGa[i],on=(u,v)=>P.map((_,i)=>i).filter(i=>kitOn2(...EG(i),u,v));
    let R=null;
    if(sp.pitched&&pp.length===4)R=kitRoof(pp,sp,on);
    const RS=big?SP.filter(([q,s])=>s.pitched&&q.length===4).sort((x,y)=>Math.abs(polyArea(y[0]))-Math.abs(polyArea(x[0]))).map(([q,s])=>q===pp?R:kitRoof(q,s,on)):[];
    const RE=big?(i=>RS.find(r=>r.gab.includes(i)||r.eave.includes(i))||R):null;
    const RX=K.xg&&specs.length>1?(big?RS:SP.filter(([q,s])=>s.pitched&&q.length===4).map(([q,s])=>q===pp?R:kitRoof(q,s,on))):null,XE=RX&&(i=>RX.find(r=>r.eave.includes(i)));
    // kit 3: a wall with a window size but no `win` row keeps its automatic count (one window per 3.2 m bay on every storey)
    if(K.winSize!=null){const has=new Set((K.win||[]).map(([e])=>e)),add=[];
      for(let e=0;e<n;e++){if(has.has(e)||Array.isArray(K.winSize)&&!K.winSize.some(q=>q[0]===e))continue;const i=Wk(e),[a,b]=EG(i),L=Math.hypot(b[0]-a[0],b[1]-a[1]);
        let st=false;for(let v=v0;v<v1&&!st;v+=3){if(!(B.sty[v]>=0&&B.sty[v]<16)||Math.abs(B.nor[v*3+1])>.05)continue;const cx=(B.pos[v*3]+B.pos[v*3+3]+B.pos[v*3+6])/3,cz=(B.pos[v*3+2]+B.pos[v*3+5]+B.pos[v*3+8])/3,t=((cx-a[0])*(b[0]-a[0])+(cz-a[1])*(b[1]-a[1]))/L;
          st=t>-.05&&t<L+.05&&Math.abs(((cx-a[0])*(b[1]-a[1])-(cz-a[1])*(b[0]-a[0]))/L)<.3;}
        if(!st)continue;const Ri=big?RE(i):R,top=Ri?Ri.top:(sp.y0||0)+sp.h;add.push([e,Array(Math.max(1,Math.round((top-(sp.yb||0))/3))).fill(Math.max(1,Math.round(L/3.2)))]);}
      if(add.length)K.win=[...(K.win||[]),...add];}
    // walls with explicit windows lose the automatic ones: their styled wall triangles take the blank tiles (facades2 mask, sty+16)
    kitMask(B,v0,v1,(K.win||[]).flatMap(([e])=>big&&SGa[Wk(e)].length?SGa[Wk(e)]:[EG(Wk(e))]),big);
    if(K.gableSty&&B.tx){const hh=sp.y0+sp.h+.01,gc=K.gable||sp.wall2||sp.wall;
      for(let v=v0;v<v1;v+=3)if(Math.abs(B.nor[v*3+1])<.05&&B.sty[v]<0&&B.col[v*3]===gc[0]&&B.col[v*3+1]===gc[1]&&Math.max(B.pos[v*3+1],B.pos[v*3+4],B.pos[v*3+7])>hh)B.tx[v]=B.tx[v+1]=B.tx[v+2]=TEXI[K.gableSty];}
    // another wall material or colour on one wall (and the gable triangle over it)
    for(const [e,Q] of K.walls||[]){if(Q.at)continue;const [a,b]=EG(Wk(e)),L=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(let v=v0;v<v1;v+=3){if(Math.abs(B.nor[v*3+1])>.05)continue;const cx=(B.pos[v*3]+B.pos[v*3+3]+B.pos[v*3+6])/3,cz=(B.pos[v*3+2]+B.pos[v*3+5]+B.pos[v*3+8])/3,tt=((cx-a[0])*(b[0]-a[0])+(cz-a[1])*(b[1]-a[1]))/L;
        if(tt<-.05||tt>L+.05||Math.abs(((cx-a[0])*(b[1]-a[1])-(cz-a[1])*(b[0]-a[0]))/L)>.05)continue;
        for(let j=v;j<v+3;j++){if(Q.col)B.col.splice(j*3,3,...Q.col);if(Q.sty&&B.tx)B.tx[j]=TEXI[Q.sty];}}}
    kitHouse(B,P,Object.assign({},sp,{gable:K.gable||sp.gable}),K,prev,rev,R,big?EG:null,RE,big?(i=>OFa[i]):null,XE,big?(i=>PTa[i]):null);};}
{const bw=buildWorld;buildWorld=function(ways,meta){
  DEF.on=!window.__kitNoDef;DEF.n={};DEF.walls.clear();DEF.gab.clear();DEF.q=[];for(const k of ['pos','col','nor','uv','sty','tr','tx'])KIT_S[k]=[];KIT_DONE.clear();KIT_AT.clear();KIT_PI.clear();KIT_WARN.length=0;KIT_LOOKW.clear();KIT_TREES=0;
  const W=bw(ways,meta);
  if(DEF.on)defPost(W);
  if(KIT_WARN.length&&!kitWarned){kitWarned=true;console.warn('kit: ignored '+KIT_WARN.join('; '));}
  if(KIT_LOOKW.size)console.warn('kit: looks that pitch a roof their walls do not carry (LiDAR single slope or 5+ corners; delete pitched/h/rh or describe the parts): '+[...KIT_LOOKW].join(' '));
  const bm=(worldGroup.children.find(o=>o.geometry&&o.geometry.attributes.sty&&o.castShadow)||{}).material;
  if(KIT_S.pos.length&&bm){
    // the frame colour rides in its own attribute (not `tone`), so tests that look for the building mesh by `tone` still find only that one
    const g=mkGeo(KIT_S.pos,KIT_S.col,KIT_S.nor,KIT_S.uv,KIT_S.sty),F=new Float32Array(KIT_S.pos.length/3*4);for(let i=3;i<F.length;i+=4)F[i]=1;
    for(let k=0;k<KIT_S.tr.length;k+=5)for(let j=0;j<3;j++)F.set(KIT_S.tr.slice(k+1,k+5),(KIT_S.tr[k]+j)*4);
    g.setAttribute('kfr',new THREE.BufferAttribute(F,4));g.setAttribute('tex',new THREE.Float32BufferAttribute(KIT_S.tx,1));
    const m=bm.clone();m.onBeforeCompile=sh=>{bm.onBeforeCompile(sh);
      const a='vec4 tx=textureGrad(map,auv,dFdx(vMapUv)*sc,dFdy(vMapUv)*sc);';
      // window frames and sills (light, fixed atlas pixels) take the frame colour carried in kfr (w = 2)
      sh.vertexShader=sh.vertexShader.replace('attribute vec4 tone;','attribute vec4 tone;\nattribute vec4 kfr;').replace('vTone=tone;','vTone=kfr;');
      if(sh.fragmentShader.includes(a))sh.fragmentShader=sh.fragmentShader.replace(a,a+'if(vTone.w>1.5&&tx.a>.5&&tx.r>.6&&abs(tx.r-tx.b)<.1)tx.rgb*=vTone.rgb;');};
    m.customProgramCacheKey=()=>'kit';
    const mesh=new THREE.Mesh(g,m);mesh.name='kit';mesh.receiveShadow=true;mesh.castShadow=false;mesh.updateMatrix();mesh.matrixAutoUpdate=false;worldGroup.add(mesh);
  }
  return W;};}
// the plot in front of wall e of a recorded building: the wall 1 m longer at each end, d metres out (to the road's centre line)
function kitPlot(r,F){const p=r.pts,n=p.length,f=Number.isInteger(F.e)&&F.e>=0&&F.e<n?F.e:0,a=p[f],b=p[(f+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];
  const cx=p.reduce((s,q)=>s+q[0],0)/n,cz=p.reduce((s,q)=>s+q[1],0)/n;let nn=[-u[1],u[0]];if(((a[0]+b[0])/2-cx)*nn[0]+((a[1]+b[1])/2-cz)*nn[1]<0)nn=[-nn[0],-nn[1]];
  const d=F.d,q=[[a[0]-u[0],a[1]-u[1]],[b[0]+u[0],b[1]+u[1]],[b[0]+u[0]+nn[0]*d,b[1]+u[1]+nn[1]*d],[a[0]-u[0]+nn[0]*d,a[1]-u[1]+nn[1]*d]];
  return(x,z)=>pip(x,z,q);}
// `nt` (noTree): the generated trees (LiDAR list and trees2) in a house's plot front, or within r metres of it, are not planted,
// so neither their crowns nor their trunks' collision exist
{const t2=trees2Build;trees2Build=function(trees,W,...a){
  const Z=[];
  for(const r of FX.W===W?FX.recs:[]){const K=typeof KIT!=='undefined'&&KIT[r.id];if(!K||!kitNtOk(K.nt))continue;const p=r.pts,n=p.length;
    if(K.nt.d)Z.push(kitPlot(r,{e:K.nt.e??K.f,d:K.nt.d}));
    else{const rr=K.nt.r,ds=(x,z)=>{let m=1e9;for(let i=0;i<n;i++){const s=p[i],e=p[(i+1)%n],dx=e[0]-s[0],dz=e[1]-s[1],t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t));}return m;};
      Z.push((x,z)=>pip(x,z,p)||ds(x,z)<rr);}}
  if(!Z.length)return t2(trees,W,...a);
  const inZ=(x,z)=>Z.some(f=>f(x,z));
  for(let i=trees.length;i--;)if(inZ(trees[i][0],trees[i][1])){trees.splice(i,1);KIT_TREES++;}
  // trees2 adds its own trees after this; it skips spots inside buildings, so the zones count as one while it runs
  const ib=W.inBuilding;W.inBuilding=(x,z)=>ib(x,z)||(inZ(x,z)?true:null);
  try{return t2(trees,W,...a);}finally{W.inBuilding=ib;}};}
// Generated garden boundaries (the town's picket, mesh and hedge along residential plots) give way where a street file describes a
// fence on the same line (within 1.5 m, running the same way) and in front of a house with `nf` (noFence): out of the collision
// list (hedgeSegs, 5-value entries are the garden ones), out of props2's hedge rows (P2.yh) and out of the merged fence meshes.
const KIT_FENCE={cut:[],kept:0,tris:0};
function kitFences(W){
  if(W.kitFenced)return;W.kitFenced=true;KIT_FENCE.cut=[];KIT_FENCE.tris=0;const segs=(W.hedgeSegs||[]).filter(q=>q.length===5);if(!segs.length)return;
  const P=q=>[(q[1]-W.lon0)*W.kx,-(q[0]-W.lat0)*W.kz],D=[];
  for(const S of typeof STREETS!=='undefined'?STREETS:[])for(const f of S.fences||[]){const p=f.ll.map(P);for(let i=0;i<p.length-1;i++)D.push([p[i],p[i+1]]);}
  const Z=[];for(const r of FX.W===W?FX.recs:[]){const K=typeof KIT!=='undefined'&&KIT[r.id];if(K&&K.nf&&kitN(K.nf.d,.5,60))Z.push(kitPlot(r,{e:K.nf.e??K.f,d:K.nf.d}));}
  const near=(x,z,[a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1,t=((x-a[0])*dx+(z-a[1])*dz)/l2,l=Math.sqrt(l2);
    return t>-.5/l&&t<1+.5/l&&Math.abs((x-a[0])*dz-(z-a[1])*dx)/l<1.5;};
  const hit=q=>{const a=[q[0],q[1]],b=[q[2],q[3]],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
    if(Z.some(z=>z((a[0]+b[0])/2,(a[1]+b[1])/2)))return true;
    return D.some(d=>{const l=Math.hypot(d[1][0]-d[0][0],d[1][1]-d[0][1])||1;
      return Math.abs(((b[0]-a[0])*(d[1][0]-d[0][0])+(b[1]-a[1])*(d[1][1]-d[0][1]))/(L*l))>.9&&near(a[0],a[1],d)&&near(b[0],b[1],d);});};
  const cut=segs.filter(hit);if(!cut.length)return;const C=new Set(cut);KIT_FENCE.cut=cut;
  W.hedgeSegs=W.hedgeSegs.filter(q=>!C.has(q));KIT_FENCE.kept=W.hedgeSegs.filter(q=>q.length===5).length;
  const same=(a,b,q)=>Math.hypot(a[0]-q[0],a[1]-q[1])<1e-6&&Math.hypot(b[0]-q[2],b[1]-q[3])<1e-6;
  if(typeof P2!=='undefined'&&P2.yh)P2.yh=P2.yh.filter(([a,b])=>!cut.some(q=>same(a,b,q)));
  // drawn parts: vertical triangles (and hedge tops) lying on a cut segment, in the double-sided vertex-colour meshes the town code merges
  const G=new Map(),key=(i,j)=>i+','+j;for(const q of cut)for(const [x,z] of [[q[0],q[1]],[q[2],q[3]],[(q[0]+q[2])/2,(q[1]+q[3])/2]]){const k=key(Math.floor(x/4),Math.floor(z/4));G.has(k)?G.get(k).add(q):G.set(k,new Set([q]));}
  const on=(x,y,z)=>{const s=G.get(key(Math.floor(x/4),Math.floor(z/4)));if(!s)return false;
    for(const q of s){const dx=q[2]-q[0],dz=q[3]-q[1],L=Math.hypot(dx,dz)||1,t=((x-q[0])*dx+(z-q[1])*dz)/L;
      if(t>-.05&&t<L+.05&&Math.abs((x-q[0])*dz-(z-q[1])*dx)/L<.45){const g=y-GY(x,z);if(g>-.4&&g<q[4]+.3)return true;}}return false;};
  for(const m of worldGroup.children){if(!m.isMesh||m.isInstancedMesh||m.name==='kit'||!m.material||m.material.side!==THREE.DoubleSide||!m.material.vertexColors)continue;
    const A=m.geometry.attributes;if(m.geometry.index||!A.position||!A.normal)continue;const p=A.position.array,nr=A.normal.array,keep=[];let drop=0;
    for(let v=0;v<A.position.count;v+=3){const ny=Math.abs(nr[v*3+1]),cx=(p[v*3]+p[v*3+3]+p[v*3+6])/3,cy=(p[v*3+1]+p[v*3+4]+p[v*3+7])/3,cz=(p[v*3+2]+p[v*3+5]+p[v*3+8])/3;
      if((ny<.3||cy-GY(cx,cz)>.5)&&on(p[v*3],p[v*3+1],p[v*3+2])&&on(p[v*3+3],p[v*3+4],p[v*3+5])&&on(p[v*3+6],p[v*3+7],p[v*3+8]))drop++;else keep.push(v);}
    if(!drop)continue;KIT_FENCE.tris+=drop;
    for(const k of Object.keys(A)){const a=A[k],s=a.itemSize,o=new a.array.constructor(keep.length*3*s);keep.forEach((v,i)=>o.set(a.array.subarray(v*s,(v+3)*s),i*3*s));m.geometry.setAttribute(k,new THREE.BufferAttribute(o,s,a.normalized));}
    m.geometry.computeBoundingSphere();}
}
// buildExtra (run inside buildWorld once `world` is set) turns hedgeSegs into walls and P2.yh into hedge pieces: the cut goes first.
// A street file's hedge `col` tints props2's hedge models (they are bright green by themselves)
{const be=buildExtra;buildExtra=function(){if(world)kitFences(world);const r=be.apply(this,arguments);
  if(typeof P2==='undefined'||typeof STREETS==='undefined'||!world)return r;
  const want=new Map(),P=q=>[(q[1]-world.lon0)*world.kx,-(q[0]-world.lat0)*world.kz];
  for(const S of STREETS)for(const f of S.fences||[]){if(f.style!=='hedge'||!f.col)continue;const c=[1,3,5].map(i=>parseInt(f.col.slice(i,i+2),16)/255),p=f.ll.map(P);
    for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=0;t<=l;t+=.5)want.set(Math.round(a[0]+(b[0]-a[0])*t/l)+','+Math.round(a[1]+(b[1]-a[1])*t/l),c);}}
  if(!want.size)return r;const M=new THREE.Matrix4(),C=new THREE.Color();
  worldGroup.traverse(m=>{if(!m.isInstancedMesh||!m.instanceColor||!/^plant_/.test(m.userData.props2||''))return;
    const cl=m.geometry.attributes.color;let g=[0,0,0];if(cl){for(let i=0;i<cl.count;i++)for(let j=0;j<3;j++)g[j]+=cl.array[i*3+j]/cl.count;}else g=[1,1,1];
    for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const e=M.elements,c=want.get(Math.round(e[12])+','+Math.round(e[14]));if(!c)continue;
      m.setColorAt(i,C.setRGB(...c.map((v,j)=>Math.min(2,v/Math.max(.05,g[j])))));m.instanceColor.needsUpdate=true;}});
  return r;};}
