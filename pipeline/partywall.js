// ---------- partywall: walls that touch a neighbour are blank up to its roof (add_partywall.py) ----------
// Before the building loop every footprint gets its roof height (spec heights, LiDAR fitted). After each top-level addBuilding the
// styled wall triangles it drew are clipped in atlas space: in each window bay (u) any of 3 points across the window .8 m outside the
// wall inside another footprint or another part of the same building (so gaps under .6 m count), the storeys whose window the roof
// there reaches take the blank tiles (facades2 mask, sty+16); storeys above keep their windows, so no window is half hidden.
// The same cut drops windows the ground reaches: a bay whose ground (15 cm out, highest of 3 points across the window) is less than
// .1 m under a row's sill loses that row and the ones below (sty + 32 x rows, decoded in facades2's shader line); the wall keeps its
// datum, so rows stay level. Pieces stay in the building's own vertex range, so tex, slim,
// kit and defaults see them as theirs.
// window.__PW=false turns it off; 'count' finds the neighbours but changes nothing.
const PTW={on:window.__PW!==false,clip:window.__PW!=='count',grid:new Map(),recs:[],walls:[],kit:[],cells:0,tris:0,ms:0,B:null};
const pwKey=(i,j)=>i*65536+j;
function pwPre(ways,P,inBox){
  PTW.grid.clear();PTW.recs=[];PTW.walls=[];PTW.kit=[];PTW.cells=0;PTW.tris=0;PTW.dropped=0;
  if(!PTW.on)return;const t0=performance.now();
  for(const w of ways){
    const t=w.tags;if(!t.building||t.building==='no'||!(w.refs.length>3&&w.refs[0]===w.refs[w.refs.length-1]))continue;
    let pts=w.pts.map(P).slice(0,-1);pts=pts.filter((q,i)=>i===0||Math.hypot(q[0]-pts[i-1][0],q[1]-pts[i-1][1])>.05);
    if(pts.length<3)continue;const area=Math.abs(polyArea(pts));if(area<4||!inBox(pts[0][0],pts[0][1],t.bld2?900:100))continue;
    let glo=Infinity,ghi=-Infinity;for(const q of pts){const g=GY(q[0],q[1]);glo=Math.min(glo,g);ghi=Math.max(ghi,g);}
    const specs=t.parts?t.parts.map(q=>{const pp=q[0].map(P);return[pp,buildingSpec({id:w.id,tags:Object.assign({},t,{roof:q.slice(1)})},pp,area)];}):[[pts,buildingSpec(w,pts,area)]];
    for(const [pp,s] of specs){
      if(s.roofOnly)continue;
      const y0=(glo+ghi)/2;s.yb=glo-.3;s.y0=y0;s.gw=gwOf(pts);f2Lift(s);const r={id:w.id,kind:s.kind,p:pp,h:y0+(s.tops?Math.min(...s.tops):s.h),rh:0};
      if(s.pitched&&pp.length===4&&!s.tops){
        if(s.front)s.front=P(s.front);
        const [a,b,c,d]=pitchOrder(polyArea(pp)>0?pp.slice().reverse():pp,s),half=Math.hypot(c[0]-b[0],c[1]-b[1])/2,run=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const k=s.hip?Math.min(half*2,run)/2/run:0,mA=[(d[0]+a[0])/2,(d[1]+a[1])/2],mB=[(b[0]+c[0])/2,(b[1]+c[1])/2];
        r.rh=s.rh!=null?Math.min(s.rh,half*1.4):Math.min(half*.84,s.kind==='church'?8:4);r.half=half;
        r.A=[mA[0]+(mB[0]-mA[0])*k,mA[1]+(mB[1]-mA[1])*k];r.B=[mB[0]-(mB[0]-mA[0])*k,mB[1]-(mB[1]-mA[1])*k];
      }
      let mnx=Infinity,mxx=-Infinity,mnz=Infinity,mxz=-Infinity;for(const q of pp){mnx=Math.min(mnx,q[0]);mxx=Math.max(mxx,q[0]);mnz=Math.min(mnz,q[1]);mxz=Math.max(mxz,q[1]);}
      Object.assign(r,{mnx,mxx,mnz,mxz});PTW.recs.push(r);
      for(let i=Math.floor(mnx/32);i<=Math.floor(mxx/32);i++)for(let j=Math.floor(mnz/32);j<=Math.floor(mxz/32);j++){const k=pwKey(i,j);let l=PTW.grid.get(k);if(!l)PTW.grid.set(k,l=[]);l.push(r);}
    }
  }
  PTW.ms=performance.now()-t0;
}
// roof height of the tallest other building over (x,z); -Infinity when there is none. With (ix,iz), a point just inside the wall, the
// building's own other parts count as well (a taller part's wall above a lower part)
function pwTop(x,z,id,ix,iz){
  let y=-Infinity;for(const r of PTW.grid.get(pwKey(Math.floor(x/32),Math.floor(z/32)))||[]){
    if(r.id===id&&(ix==null||pip(ix,iz,r.p))||x<r.mnx||x>r.mxx||z<r.mnz||z>r.mxz||!pip(x,z,r.p))continue;let v=r.h;
    if(r.rh){const dx=r.B[0]-r.A[0],dz=r.B[1]-r.A[1],t=clamp(((x-r.A[0])*dx+(z-r.A[1])*dz)/(dx*dx+dz*dz||1),0,1);
      v+=r.rh*Math.max(0,1-Math.hypot(x-r.A[0]-dx*t,z-r.A[1]-dz*t)/r.half);}
    y=Math.max(y,v);}
  return y;
}
// Sutherland-Hodgman: the part of polygon P (vertices {x,y,z,u,v}) where sg*(vertex[k]-c) <= 0
function pwCut(P,k,c,sg){
  const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=sg*(a[k]-c),db=sg*(b[k]-c);
    if(da<=0)o.push(a);
    if(da<0&&db>0||da>0&&db<0){const t=da/(da-db),m={};for(const q of ['x','y','z','u','v'])m[q]=a[q]+(b[q]-a[q])*t;o.push(m);}}
  return o.length>=3?o:null;
}
function pwClip(B,n0,id){
  const n1=B.pos.length/3,G=[],P=B.pos,U=B.uv;
  for(let v=n0;v<n1;v+=3){const st=B.sty[v];if(!(st>=0&&st%32<16)||Math.abs(B.nor[v*3+1])>.05)continue;
    const l=Math.hypot(B.nor[v*3],B.nor[v*3+2]),nx=B.nor[v*3]/l,nz=B.nor[v*3+2]/l,d=nx*P[v*3]+nz*P[v*3+2];
    // one group per wall: same plane and the same u along it (collinear walls each start their bays at their own corner)
    const s=[0,1,2].map(i=>P[(v+i)*3]*-nz+P[(v+i)*3+2]*nx),i=s.indexOf(Math.min(...s)),j=s.indexOf(Math.max(...s));if(s[j]-s[i]<.05)continue;
    const du=(U[(v+j)*2]-U[(v+i)*2])/(s[j]-s[i]),u0=U[(v+i)*2]-du*s[i];
    let g=G.find(g=>g.nx*nx+g.nz*nz>.999&&Math.abs(g.d-d)<.03&&Math.abs(g.du-du)<1e-3&&Math.abs(g.u0-u0)<.02);if(!g)G.push(g={nx,nz,d,du,u0,tris:[]});g.tris.push(v);}
  for(const g of G){
    const S=i=>P[i*3]*-g.nz+P[i*3+2]*g.nx;let yb=Infinity,yt=-Infinity,v1=0,v0=Infinity,lo=null,hi=null;
    for(const t of g.tris)for(let i=t;i<t+3;i++){const s=S(i);yb=Math.min(yb,P[i*3+1]);yt=Math.max(yt,P[i*3+1]);v1=Math.max(v1,U[i*2+1]);v0=Math.min(v0,U[i*2+1]);
      if(!lo||s<S(lo)-1e-3||Math.abs(s-S(lo))<1e-3&&P[i*3+1]>P[lo*3+1])lo=i;if(!hi||s>S(hi)+1e-3||Math.abs(s-S(hi))<1e-3&&P[i*3+1]>P[hi*3+1])hi=i;}
    const s0=S(lo),s1=S(hi);if(s1-s0<1||Math.abs(U[hi*2]-U[lo*2])<1e-3||v1<.5)continue;
    const ul=U[lo*2],du=(U[hi*2]-ul)/(s1-s0),uOf=s=>ul+(s-s0)*du,sOf=u=>s0+(u-ul)/du;
    const ua=Math.min(uOf(s0),uOf(s1)),ub=Math.max(uOf(s0),uOf(s1)),runs=[],dv=(v1-v0)/Math.max(yt-yb,.1),sf=F2_SILL[B.sty[g.tris[0]]%16];let Hm=-Infinity;
    for(let j=Math.floor(ua+1e-4);j<ub-1e-4;j++){
      const sa=clamp(Math.min(sOf(j),sOf(j+1)),s0,s1),sb=clamp(Math.max(sOf(j),sOf(j+1)),s0,s1);if(sb-sa<.4)continue;
      // gm: the highest ground across the window, 15 cm out; kg: rows whose sill is not .1 m clear of it (their windows are dropped)
      const H=[];let gm=-Infinity;for(const f of [.22,.5,.78]){const s=sa+(sb-sa)*f,x=-g.nz*s+g.nx*g.d,z=g.nx*s+g.nz*g.d,y=pwTop(x+g.nx*.8,z+g.nz*.8,id,x-g.nx*.3,z-g.nz*.3);if(y>yb+.5)H.push(y);
        gm=Math.max(gm,GY(x+g.nx*.15,z+g.nz*.15));}
      let kg=0;if(sf!=null)while(kg<Math.ceil(v1-1e-3)&&yb+(kg+sf-v0)/dv<gm+.1)kg++;
      const h=H.length?Math.max(...H):-Infinity,k=H.length?Math.max(0,Math.min(Math.ceil(v1-1e-3),Math.ceil(v0+(h-yb)*dv-.2-.1*dv))):0;
      if(k<=0&&kg<=0)continue;if(k>0)Hm=Math.max(Hm,h);const q=runs[runs.length-1];
      if(q&&q.u1===j&&q.k===k&&q.g===kg)q.u1=j+1;else runs.push({u0:j,u1:j+1,k,g:kg});}
    if(!runs.length)continue;
    const cuts=[...new Set(runs.flatMap(q=>[q.u0,q.u1]))].sort((a,b)=>a-b),kAt=u=>runs.find(q=>u>q.u0&&u<q.u1)||{k:0,g:0};
    for(const t of g.tris){
      let rest=[0,1,2].map(i=>({x:P[(t+i)*3],y:P[(t+i)*3+1],z:P[(t+i)*3+2],u:U[(t+i)*2],v:U[(t+i)*2+1]}));const out=[];let lastU=-Infinity;
      for(const c of [...cuts,Infinity]){if(!rest)break;
        const piece=c===Infinity?rest:pwCut(rest,'u',c,1);rest=c===Infinity?null:pwCut(rest,'u',c,-1);
        if(piece){const {k,g:kg}=kAt((Math.max(lastU,Math.min(...piece.map(q=>q.u)))+Math.min(c,Math.max(...piece.map(q=>q.u))))/2);
          if(k>0){const a=pwCut(piece,'v',k,1),b=pwCut(piece,'v',k,-1);if(a)out.push([a,16,kg]);if(b)out.push([b,0,kg]);}else out.push([piece,0,kg]);}
        lastU=c;}
      if(!out.some(q=>q[1]||q[2]))continue;
      const st=B.sty[t],col=B.col.slice(t*3,t*3+3),nor=B.nor.slice(t*3,t*3+3),tx=B.tx&&B.tx[t];let tn=null;
      for(let k=B.tr.length-5;k>=0&&B.tr[k]>=n0;k-=5)if(B.tr[k]===t){tn=B.tr.slice(k+1,k+5);break;}
      let first=true;
      for(const [poly,bl,kg] of out)for(let i=1;i<poly.length-1;i++){
        const T=[poly[0],poly[i],poly[i+1]],ux=T[1].x-T[0].x,uy=T[1].y-T[0].y,uz=T[1].z-T[0].z,wx=T[2].x-T[0].x,wy=T[2].y-T[0].y,wz=T[2].z-T[0].z;
        if(Math.hypot(uy*wz-uz*wy,uz*wx-ux*wz,ux*wy-uy*wx)<1e-5)continue;
        const at=first?t:B.pos.length/3;
        T.forEach((q,j)=>{const o=at+j;P[o*3]=q.x;P[o*3+1]=q.y;P[o*3+2]=q.z;U[o*2]=q.u;U[o*2+1]=q.v;B.sty[o]=st%32+32*Math.max(Math.floor(st/32),kg)+bl;
          if(!first){B.col.push(...col);B.nor.push(...nor);if(tx!=null)B.tx[o]=tx;}});
        if(!first){PTW.tris++;if(tn)B.tr.push(at,...tn);}
        first=false;}
    }
    PTW.dropped=(PTW.dropped||0)+runs.reduce((a,q)=>a+(q.u1-q.u0)*q.g,0);if(!runs.some(q=>q.k>0))continue;
    let cells=0;for(const q of runs)cells+=(q.u1-q.u0)*Math.min(q.k,Math.round(v1));PTW.cells+=cells;
    const sm=(s0+s1)/2,big=runs.filter(q=>q.k>0).reduce((a,b)=>b.u1-b.u0>a.u1-a.u0?b:a),sc=sOf((big.u0+big.u1)/2);
    PTW.walls.push({id,x:-g.nz*sm+g.nx*g.d,z:g.nx*sm+g.nz*g.d,at:[-g.nz*sc+g.nx*g.d,g.nx*sc+g.nz*g.d],nx:g.nx,nz:g.nz,L:+(s1-s0).toFixed(1),yb:+yb.toFixed(2),H:+Hm.toFixed(2),
      runs:runs.filter(q=>q.k>0).map(q=>[q.u0,q.u1,q.k]),cells,kit:!!(id&&typeof KIT!=='undefined'&&KIT[id])});
  }
}
// attic windows (defaults) and other single-cell window quads added once a house is whole: blank when the neighbour's roof reaches
// any corner (both triangles of a quad together, so a window is never half blank)
function pwQuads(B,n0,id){
  const hit=[],P=B.pos;
  for(let v=n0;v<P.length/3;v+=3){const st=B.sty[v];if(!(st>=0&&st%32<16)||Math.abs(B.nor[v*3+1])>.05)continue;
    const u=[0,1,2].map(i=>B.uv[(v+i)*2]),w=[0,1,2].map(i=>B.uv[(v+i)*2+1]);
    if(Math.max(...u)-Math.min(...u)>.999||Math.max(...w)-Math.min(...w)>.999)continue;
    const l=Math.hypot(B.nor[v*3],B.nor[v*3+2]),nx=B.nor[v*3]/l*.8,nz=B.nor[v*3+2]/l*.8;
    if([0,1,2].some(i=>pwTop(P[(v+i)*3]+nx,P[(v+i)*3+2]+nz,id)>=P[(v+i)*3+1]))hit.push(v);}
  const same=(a,b)=>P[a*3]===P[b*3]&&P[a*3+1]===P[b*3+1]&&P[a*3+2]===P[b*3+2],set=new Set(hit);
  for(const v of hit){if(B.sty[v+3]===B.sty[v]&&same(v,v+3))set.add(v+3);if(v-3>=n0&&B.sty[v-3]===B.sty[v]&&same(v,v-3))set.add(v-3);}
  for(const v of set){const st=B.sty[v];B.sty[v]=B.sty[v+1]=B.sty[v+2]=st+16;PTW.cells+=.5;}
}
{const ab=addBuilding;let depth=0;addBuilding=function(B,p,s){
  const n0=B.pos.length/3;depth++;const r=ab.apply(this,arguments);depth--;
  if(!depth&&PTW.clip&&PTW.recs.length&&B.sty&&B.uv&&B.tr){const t0=performance.now();PTW.B=B;pwClip(B,n0,s&&s.rid);PTW.ms+=performance.now()-t0;}
  return r;};}
{const fr=facadeRec;facadeRec=function(W,w,...a){const B=PTW.B,n0=B?B.pos.length/3:0;fr(W,w,...a);if(B&&PTW.clip&&PTW.recs.length&&B.pos.length/3>n0&&!(typeof KIT!=='undefined'&&KIT[w.id]))pwQuads(B,n0,w.id);};}
// photo-matched (kit) windows kept on a party wall: listed, not removed
{const bw=buildWorld;buildWorld=function(ways,meta){const W=bw(ways,meta);PTW.B=null;if(!PTW.recs.length||typeof KIT_S==='undefined')return W;
  const K=KIT_S,P=K.pos;
  for(let v=0;v<P.length/3;v+=3){const st=K.sty[v];if(!(st>=0&&st<16)||Math.abs(K.nor[v*3+1])>.05)continue;
    const u=[0,1,2].map(i=>K.uv[(v+i)*2]);if(Math.max(...u)-Math.min(...u)>.999)continue;
    const c=[0,1,2].map(k=>(P[v*3+k]+P[v*3+3+k]+P[v*3+6+k])/3),l=Math.hypot(K.nor[v*3],K.nor[v*3+2]),nx=K.nor[v*3]/l,nz=K.nor[v*3+2]/l;
    const r=PTW.recs.find(r=>pip(c[0]-nx*.5,c[2]-nz*.5,r.p)),y=pwTop(c[0]+nx*.8,c[2]+nz*.8,r?r.id:null);
    if(y>=c[1])PTW.kit.push({id:r?r.id:null,x:+c[0].toFixed(1),y:+c[1].toFixed(1),z:+c[2].toFixed(1),roof:+y.toFixed(1)});}
  return W;};}
