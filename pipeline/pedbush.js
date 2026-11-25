// ---------- pedbush: people go round bushes, hedges and thujas (add_pedbush.py) ----------
// The shared grids hold a hedge as its centre line and a bush or thuja at its collision or trunk radius, so a body pressed
// against one stood half in the leaves, and a pavement spot could lie inside a hedge. PB.g is for people only (the car keeps
// the old grids): each props2 hedge piece a segment with its half thickness, each bush and thuja a circle of its drawn radius,
// each closed box among the house models' walls (their hedges, thuja rows, boulder) a segment down its long middle, filed in
// every 8 m cell that it reaches plus a body, so a lookup reads one cell.
const PB={g:new Map(),R:.25};
function pbBuild(){
  const g=PB.g=new Map(),m=PB.R,add=(x0,z0,x1,z1,r,o)=>{const f={x0,z0,x1,z1,r,o};
    for(let i=Math.floor((Math.min(x0,x1)-r-m)/8);i<=Math.floor((Math.max(x0,x1)+r+m)/8);i++)for(let j=Math.floor((Math.min(z0,z1)-r-m)/8);j<=Math.floor((Math.max(z0,z1)+r+m)/8);j++){
      const k=i+','+j;(g.get(k)||g.set(k,[]).get(k)).push(f);}};
  for(const{r,l}of P2.rows.values()){if(r.kind!=='fence_hedge'&&r.kind!=='bush')continue;
    for(const q of l){const e=q.m4.elements,sx=Math.hypot(e[0],e[2]),sz=Math.hypot(e[8],e[10]),x=e[12],z=e[14];
      if(r.kind==='bush')add(x,z,x,z,(sx+sz)/4);else add(x-e[0]/2,z-e[2]/2,x+e[0]/2,z+e[2]/2,sz/2);}}
  // a thuja's crown comes down to about a fifth of its height; one knocked over stops counting
  for(const l of props.values())for(const o of l)if(o.tree&&o.tree.k===7)add(o.x,o.z,o.x,o.z,t2Shape(7,o.tree[2],o.tree[3])[0],o);
  const eq=(a,b,c,d)=>Math.abs(a-c)+Math.abs(b-d)<1e-6;
  for(const w of[GVH.walls||[],AIVH.walls||[]])for(let k=0;k+3<w.length;k++){const[a,b,c,d]=w.slice(k,k+4);
    if(!eq(a[2],a[3],b[0],b[1])||!eq(b[2],b[3],c[0],c[1])||!eq(c[2],c[3],d[0],d[1])||!eq(d[2],d[3],a[0],a[1]))continue;
    const[s,t]=Math.hypot(a[2]-a[0],a[3]-a[1])>=Math.hypot(b[2]-b[0],b[3]-b[1])?[d,b]:[a,c];
    add((s[0]+s[2])/2,(s[1]+s[3])/2,(t[0]+t[2])/2,(t[1]+t[3])/2,Math.hypot(s[2]-s[0],s[3]-s[1])/2);k+=3;}
}
// the nearest point of the footprint at x,z that a body of radius m overlaps, or null
function pbHit(x,z,m){
  for(const f of PB.g.get(Math.floor(x/8)+','+Math.floor(z/8))||[]){if(f.o&&f.o.down)continue;
    const dx=f.x1-f.x0,dz=f.z1-f.z0,t=clamp(((x-f.x0)*dx+(z-f.z0)*dz)/(dx*dx+dz*dz||1),0,1),cx=f.x0+dx*t,cz=f.z0+dz*t;
    if((x-cx)**2+(z-cz)**2<(f.r+m)**2)return[cx,cz,f.r+m];}
  return null;}
{const be=buildExtra;buildExtra=function(){const r=be.apply(this,arguments);pbBuild();return r;};}
// the pavement spot stays on the road side of the leaves: scanning out from the road's centre line, it stops before the first
// footprint after the first clear spot (a hedge that bends across the pavement, or that the map puts in the carriageway, would
// otherwise put the spot on its far side, in a garden, and the walker against it).
{const pt=pedTarget;pedTarget=p=>{
  const q=pt(p);if(!PB.g.has(Math.floor(q[0]/8)+','+Math.floor(q[1]/8)))return q;
  const G=world.graph,A=G.get(p.e.a),B=G.get(p.e.b),dx=B.x-A.x,dz=B.z-A.z,L=q[2],nx=-dz/L*p.side,nz=dx/L*p.side,
    bx=A.x+dx*p.t,bz=A.z+dz*p.t,o0=(q[0]-bx)*nx+(q[1]-bz)*nz;
  let ok=-1;for(let o=0;;o=Math.min(o+.3,o0)){if(pbHit(bx+nx*o,bz+nz*o,PB.R)){if(ok>=0)break;}else{ok=o;if(o>=o0)return q;}if(o>=o0)break;}
  return ok<0?q:[bx+nx*ok,bz+nz*ok,L];};}
// bodies out of the leaves before the walls, cars and building guard have the last word. The step lost going in is taken
// along the leaves, the way he faces, so someone walking straight at a bush slides round it. Pressed against leaves for 2 s on
// end (pushes less than .5 s apart) is wedged: a walker turns round, someone heading for a spot gives it up and walks on; wedged
// again within 6 s out of the player's sight (a garden walked into through a gap), he goes home.
// A car's push comes after and can shove someone back in, so the leaves get one more say unless that ends in a building.
{const pp=pedPush,out=p=>{let hit=false;for(let n=0;n<4;n++){const c=pbHit(p.x,p.z,PB.R);if(!c)break;const dx=p.x-c[0],dz=p.z-c[1],d=Math.hypot(dx,dz);if(d<1e-5)break;
    const ux=dx/d,uz=dz/d,k=c[2]-d,sg=ux*Math.cos(p.h||0)-uz*Math.sin(p.h||0)<0?-1:1;
    p.x=c[0]+ux*c[2]-uz*k*sg;p.z=c[1]+uz*c[2]+ux*k*sg;hit=true;}return hit;};
  pedPush=p=>{
  if(p.mode==='hide'||p.mode==='sit'||p.mode==='goto'&&p.then==='hide')return pp(p);
  if(out(p)){if(!(pedClock-p.pbL<.5))p.pbS=pedClock;p.pbL=pedClock;
    if(pedClock-p.pbS>2){p.pbS=pedClock;
      if(p.mode==='walk'&&!p.lead){if(pedClock-p.pbW<6&&Math.hypot(p.x-player.x,p.z-player.z)>30)p.mode='hide';else p.dir=-p.dir;p.pbW=pedClock;}
      else if(p.mode==='goto'){if(p.seat){p.seat.who=null;p.seat=null;}pedRejoin(p);}}}
  pp(p);const x=p.x,z=p.z;if(out(p)&&world.inBuilding(p.x,p.z)){p.x=x;p.z=z;}};}
