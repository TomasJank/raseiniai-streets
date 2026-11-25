// gvhouse: Gvidas's house (c1853, Jurbarko g. 26) drawn from the Blender model; its code-built house, the street file's hedge on
// that line and the yard props and trees in the plot front gone; house, fence, street hedge, thujas and white fence solid; in from
// the road through the drive opening; through the open gate and the front door; GVHOUSE.door; solids off the roads; no grass blades
// on the plot. Žvyryno g. 2 across the road (c1826) is the code-built house again, with the club step's porch and hedge solids.
// node test_gvhouse.mjs page.html   (exits 1 on a failed check)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let fails=0;const check=(name,ok,info)=>{console.log(JSON.stringify({check:name,ok,info}));if(!ok)fails++;};
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
check('buildGvidas (the club step\'s porch and hedge at Žvyryno g. 2) is in the page',h.includes('function buildGvidas(')&&h.includes('club=null;buildGvidas();'),null);
const api=`window.__t={get world(){return world},get wg(){return worldGroup},get FX(){return FX},get GVH(){return typeof GVH==='undefined'?null:GVH},
  get GVHOUSE(){return typeof GVHOUSE==='undefined'?null:GVHOUSE},get P2(){return typeof P2==='undefined'?null:P2},get GY(){return GY},get collideCar(){return collideCar},pip,THREE};`;
fs.writeFileSync(dir+'_gvh.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1000,height:640}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_gvh.html',{timeout:0});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});
await p.waitForFunction(()=>__t.GVH&&__t.GVH.loaded,null,{timeout:120000}).catch(()=>{});
fs.unlinkSync(dir+'_gvh.html');
const r=await p.evaluate(()=>{const T=__t,W=T.world,B=T.GVH,V=new T.THREE.Vector3(),M=new T.THREE.Matrix4();if(!B)return{noStep:true};
  const F=B.F;if(!F||!B.loaded)return{noFrame:true};const{at,loc}=F;
  let tris=0,lambert=true,glow=0;B.group.traverse(q=>{if(q.isMesh){tris+=(q.geometry.index?q.geometry.index.count:q.geometry.attributes.position.count)/3;
    lambert=lambert&&q.material.type==='MeshLambertMaterial';if(q.material.onBeforeCompile&&String(q.material.onBeforeCompile).includes('uNight'))glow++;}});
  const pp=B.park.geometry.attributes.position;let drape=0;for(let i=0;i<pp.count;i++)drape=Math.max(drape,Math.abs(pp.getY(i)-T.GY(pp.getX(i),pp.getZ(i))-.035));
  // anything else drawn over the footprint (2.2 m up) or over the car park inside the hedge (1.3 m up); people and cars aside
  const rec=T.FX.recs.find(q=>q.id==='c1853'),old=T.FX.recs.find(q=>q.id==='c1826');
  let root=T.wg;while(root.parent)root=root.parent;const who=new Set();let n=0,c1826=0;const cars=new Set(W.cars.map(c=>c.g));
  const hit=(x,y,z,name)=>{const[u,v]=loc(x,z),g=T.GY(x,z),house=T.pip(x,z,rec.pts),front=u>-1.2&&u<30.4&&v>-12&&v<-1.7||u>20&&u<30.4&&v>-12&&v<2;
    if(house&&y>g+2.2&&y<F.y0+B.h+6||front&&y>g+1.3&&y<g+12){n++;if(who.size<12)who.add(name+'@'+[u,v].map(k=>k.toFixed(0))+','+(y-g).toFixed(0));}
    if(T.pip(x,z,old.pts)&&y>g+2.2)c1826++;};
  root.traverse(q=>{if(!q.isMesh||!q.geometry||!q.geometry.attributes.position||q===B.park||q===B.bare||q.isSkinnedMesh)return;
    let a=q.parent;while(a&&a!==B.group&&!cars.has(a))a=a.parent;if(a)return;
    if(q.isInstancedMesh){for(let i=0;i<q.count;i++){q.getMatrixAt(i,M);V.setFromMatrixPosition(M).applyMatrix4(q.matrixWorld);hit(V.x,V.y,V.z,q.name||'inst');}return;}
    const g=q.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere.clone().applyMatrix4(q.matrixWorld);
    if(Math.hypot(s.center.x-B.at[0],s.center.z-B.at[1])>s.radius+80)return;
    const pa=g.attributes.position;for(let i=0;i<pa.count;i++){V.fromBufferAttribute(pa,i).applyMatrix4(q.matrixWorld);hit(V.x,V.y,V.z,q.name||q.material.type);}});
  // Žvyryno g. 2: the porch and hedge rectangles in world.solids, within 20 m of its middle
  const oc=old.pts.reduce((a,q)=>[a[0]+q[0]/old.pts.length,a[1]+q[1]/old.pts.length],[0,0]);
  const oldSolids=W.solids.filter(s=>Array.isArray(s)&&Math.hypot((s[0]+s[2])/2-oc[0],(s[1]+s[3])/2-oc[1])<20).length;
  const props=T.P2?T.P2.sites.filter(s=>{const[u,v]=loc(s.x,s.z);return u>-1.2&&u<31&&v>-16&&v<-1.7;}).map(s=>s.r.kind):null;
  const trees=B.trees.filter(([u,v])=>(W.trees||[]).some(t=>{const[a,c]=loc(t[0],t[1]);return Math.hypot(a-u,c-v)<.5;})).length;
  const walk=(a,c)=>{let[x,z]=at(...a);const[tx,tz]=at(...c);for(let i=0;i<3000;i++){const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);if(d<.05)break;
    const q=T.collideCar(x+dx/d*.05,z+dz/d*.05,.35,null);x=q.x;z=q.z;}return loc(x,z).map(k=>+k.toFixed(2));};
  const onRoad=(x,z)=>{for(const s of W.roadSegs(x,z)){const dx=s[2]-s[0],dz=s[3]-s[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/l2));
    if(Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)<s[4].w/2)return true;}return false;};
  const road=B.walls.flatMap(w=>[[w[0],w[1]],[w[2],w[3]]]).filter(q=>onRoad(...q)).map(q=>loc(...q).map(v=>v.toFixed(1)));
  // the door: its node in the model, x/z just outside, out of the house, hingeOpen swinging the free edge inward, gate, car stop
  const D=T.GVHOUSE&&T.GVHOUSE.door,dr={};if(D&&D.node){const nd=D.node,e=new T.THREE.Vector3(1,0,0);
    const free=()=>{nd.updateWorldMatrix(true,false);return loc(...(v=>[v.x,v.z])(e.clone().applyMatrix4(nd.matrixWorld))).map(k=>+k.toFixed(2));};
    dr.shut=free();nd.rotation.y+=D.hingeOpen;dr.open=free();nd.rotation.y-=D.hingeOpen;dr.name=nd.name;
    dr.at=loc(D.x,D.z).map(k=>+k.toFixed(2));dr.gate=loc(D.gate.x,D.gate.z).map(k=>+k.toFixed(2));dr.stop=loc(D.stop.x,D.stop.z).map(k=>+k.toFixed(2));
    dr.out=[+(D.out[0]*F.N[0]+D.out[1]*F.N[1]).toFixed(3),+Math.hypot(...D.out).toFixed(3)];dr.stopOnRoad=onRoad(D.stop.x,D.stop.z);}
  return{dr,tris,lambert,glow,drape,other:n,who:[...who],c1826,oldSolids,props,trees,road,walls:B.walls.length,
    bare:!!B.bare&&B.bare.layers.isEnabled(7)&&!B.bare.layers.isEnabled(0),inHouse:!!W.inBuilding(...at(5,5)),inPark:!!W.inBuilding(...at(10,-7)),
    hedge:walk([14,-19],[14,-8]),drive:walk([27.4,-19],[27.4,-6]),fence:walk([16,-6],[16,1]),fenceW:walk([25,-.5],[25,6]),
    door:walk([11.9,-6],[11.45,4.6]),jamb:walk([11.45,4.6],[9,4.6]),thuja:walk([35,-5],[29,-5]),back:walk([10,42],[10,30]),left:walk([-6,6],[2,6])};});
if(r.noStep)check('step present',false,r);else if(r.noFrame)check('model placed and loaded',false,r);else{
  check('model loaded, Lambert, lit windows; car park draped',r.tris>8000&&r.lambert&&r.glow>=1&&r.drape<.01,{tris:r.tris,lambert:r.lambert,glow:r.glow,drape:r.drape});
  check('code-built c1853 and anything else over the footprint or the car park not drawn',r.other===0,{verts:r.other,who:r.who});
  check('Žvyryno g. 2 is the code-built house again with its porch and hedge solids',r.c1826>20&&r.oldSolids===8,{verts:r.c1826,solids:r.oldSolids});
  check('the street file\'s hedge and the yard props in the plot front gone',r.props&&r.props.length===0,r.props);
  check('tall trees planted left of the main block',r.trees===3,r.trees);
  check('grass kept off the plot by a mesh only the grass map sees',r.bare,r.bare);
  check('step solids clear of roads',r.road.length===0&&r.walls>=26,{onRoad:r.road,walls:r.walls});
  check('the footprint counts as built on, the car park does not',r.inHouse&&!r.inPark,{inHouse:r.inHouse,inPark:r.inPark});
  check('street hedge blocks from the road',r.hedge[1]<-14.4&&r.hedge[1]>-14.8,r.hedge);
  check('in through the drive opening to the car park',r.drive[1]>-6.1,r.drive);
  check('fence blocks the car park, in front of the main block and of the wing',r.fence[1]<-1.9&&r.fence[1]>-2.1&&r.fenceW[1]<1.9&&r.fenceW[1]>1.7,{fence:r.fence,wing:r.fenceW});
  check('through the open gate and the doorway into the vestibule; the jambs hold',r.door[1]>4.3&&Math.abs(r.door[0]-11.45)<.2&&r.jamb[0]>11.2,{door:r.door,jamb:r.jamb});
  check('GVHOUSE.door: node, outside point, out vector, opens inward, gate, car stop on the car-park loop',
    r.dr.name==='door'&&Math.abs(r.dr.shut[1]-3.67)<.1&&r.dr.shut[0]>11.9&&r.dr.open[1]>4.4&&Math.abs(r.dr.at[1]-2.7)<.01&&r.dr.out[0]===-1&&r.dr.out[1]===1
    &&Math.abs(r.dr.gate[1]+1.6)<.01&&r.dr.stop[1]<-3.5&&r.dr.stopOnRoad,r.dr);
  check('thujas, house back and white fence solid',r.thuja[0]>32&&r.back[1]>36.5&&r.left[0]<-1.5&&r.left[0]>-1.7,{thuja:r.thuja,back:r.back,left:r.left});}
check('no page errors',errs.length===0,errs.slice(0,5));
await b.close();
console.log(fails?`FAIL ${fails}`:'PASS');process.exit(fails?1:0);
