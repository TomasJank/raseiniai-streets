// aivhouse: Aivaras's house, Gintaro g. 18 (c708), drawn from the Blender model; the club step's thuja cones and fence (buildAivaras)
// and their solids, the code-built house, generated trees and yard props in the plot gone; fence, thujas, annex, shed and the rest
// solid and off the roads; in from Gintaro g. through the drive to the car stop and the door; the door node swings inward;
// Gintaro g. 13 (c4779) left to the code-built house and its trees.
// node test_aivhouse.mjs page.html   (exits 1 on a failed check)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let fails=0;const check=(name,ok,info)=>{console.log(JSON.stringify({check:name,ok,info}));if(!ok)fails++;};
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
check('buildAivaras gone from the page',!h.includes('buildAivaras'),h.split('buildAivaras').length-1);
const api=`window.__t={get world(){return world},get wg(){return worldGroup},get AIVH(){return typeof AIVH==='undefined'?null:AIVH},get P2(){return typeof P2==='undefined'?null:P2},
  get GY(){return GY},get collideCar(){return collideCar},get FX(){return FX},get bs(){return typeof bs==='undefined'?null:bs},THREE};`;
fs.writeFileSync(dir+'_aivh.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1000,height:640}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_aivh.html',{timeout:0});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});
await p.waitForFunction(()=>__t.AIVH&&__t.AIVH.loaded,null,{timeout:120000}).catch(()=>{});
fs.unlinkSync(dir+'_aivh.html');
const r=await p.evaluate(()=>{const T=__t,W=T.world,B=T.AIVH,V=new T.THREE.Vector3(),M=new T.THREE.Matrix4();if(!B)return{noStep:true};
  const F=B.F;if(!F||!B.loaded)return{noFrame:true};const{at,loc}=F;
  let tris=0,lambert=true,glow=0;B.group.traverse(q=>{if(q.isMesh){tris+=(q.geometry.index?q.geometry.index.count:q.geometry.attributes.position.count)/3;
    lambert=lambert&&q.material.type==='MeshLambertMaterial';if(q.material.onBeforeCompile&&String(q.material.onBeforeCompile).includes('uNight'))glow++;}});
  const dp=B.drive.geometry.attributes.position;let drape=0;for(let i=0;i<dp.count;i++)drape=Math.max(drape,Math.abs(dp.getY(i)-T.GY(dp.getX(i),dp.getZ(i))-.035));
  // anything else drawn over the house and annex (2.2 m up) or over the front yard behind the fence (1.3 m up); the leaf cards and far
  // impostors bushes and trees4 put on the model's own thujas (bs.hh for c708) stand where those thujas are and are left out
  let root=T.wg;while(root.parent)root=root.parent;const who=new Set();let n=0;
  const own=[],hh=T.bs&&T.bs.hh&&T.bs.hh.find(e=>e.id===B.id);if(hh)for(const I of hh.I)for(let i=0;i<I.count;i++){I.getMatrixAt(i,M);own.push(new T.THREE.Vector3().setFromMatrixPosition(M).applyMatrix4(I.matrixWorld));}
  const hit=(x,y,z,name)=>{const[u,v]=loc(x,z),g=T.GY(x,z),house=u>-2.8&&u<16.7&&v>-.7&&v<18.2,yard=u>-6.8&&u<23&&v>-3.5&&v<-.7||u>16.7&&u<23&&v>-.7&&v<7.5;
    if(house&&y>g+2.2&&y<F.y0+B.h+6||yard&&y>g+1.3&&y<g+12){n++;if(who.size<12)who.add(name+'@'+[u,v].map(k=>k.toFixed(0))+','+(y-g).toFixed(0));}};
  root.traverse(q=>{if(!q.isMesh||!q.geometry||!q.geometry.attributes.position||q===B.drive||q===B.bare||q.userData.street==='signs')return;let a=q.parent;while(a&&a!==B.group)a=a.parent;if(a===B.group)return;
    if(q.isInstancedMesh){for(let i=0;i<q.count;i++){q.getMatrixAt(i,M);V.setFromMatrixPosition(M).applyMatrix4(q.matrixWorld);if(!own.some(o=>o.distanceToSquared(V)<1e-4))hit(V.x,V.y,V.z,q.name||'inst');}return;}
    const g=q.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere.clone().applyMatrix4(q.matrixWorld);
    if(Math.hypot(s.center.x-B.at[0],s.center.z-B.at[1])>s.radius+60)return;
    const pa=g.attributes.position;for(let i=0;i<pa.count;i++){V.fromBufferAttribute(pa,i).applyMatrix4(q.matrixWorld);hit(V.x,V.y,V.z,q.name||q.material.type);}});
  const inPlot=(x,z)=>{const[u,v]=loc(x,z);return B.plot.some(([a,b,c,d])=>u>a&&u<b&&v>c&&v<d);};
  const sol=W.solids.filter(s=>{const q=Array.isArray(s)?[[s[0],s[1]],[s[2],s[3]]]:[[s.x,s.z]];return q.some(p=>{const[u,v]=loc(...p);return u>-10&&u<26&&v>-6&&v<20;});}).length;
  // Gintaro g. 13 is the code-built house again: something drawn 4 m up inside its footprint, generated trees in its plot front
  const r13=T.FX.recs.find(q=>q.id==='c4779'),P=r13.pts,o3=P[3],l3=Math.hypot(P[2][0]-o3[0],P[2][1]-o3[1]),R3=[(P[2][0]-o3[0])/l3,(P[2][1]-o3[1])/l3],
    loc3=(x,z)=>{const dx=x-o3[0],dz=z-o3[1];return[dx*R3[0]+dz*R3[1],dx*R3[1]-dz*R3[0]];};
  let h13=0;root.traverse(q=>{if(!q.isMesh||q.isInstancedMesh||!q.geometry||!q.geometry.attributes.position)return;const g=q.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
    const s=g.boundingSphere.clone().applyMatrix4(q.matrixWorld);if(Math.hypot(s.center.x-o3[0],s.center.z-o3[1])>s.radius+30)return;const pa=g.attributes.position;
    for(let i=0;i<pa.count;i++){V.fromBufferAttribute(pa,i).applyMatrix4(q.matrixWorld);const[u,v]=loc3(V.x,V.z);if(u>1&&u<11.6&&v>1&&v<11&&V.y>T.GY(V.x,V.z)+4)h13++;}});
  const t13=(W.trees||[]).filter(t=>{const[u,v]=loc3(t[0],t[1]);return u>-3.7&&u<23.8&&v>-33.5&&v<13;}).length;
  const genTrees=(W.trees||[]).filter(t=>inPlot(t[0],t[1])).length;
  const props=T.P2?T.P2.sites.filter(s=>inPlot(s.x,s.z)).map(s=>s.r.kind):null;
  const trees=B.trees.filter(([u,v])=>(W.trees||[]).some(t=>{const[a,c]=loc(t[0],t[1]);return Math.hypot(a-u,c-v)<.5;})).length;
  const walk=(a,c)=>{let[x,z]=at(...a);const[tx,tz]=at(...c);for(let i=0;i<3000;i++){const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);if(d<.05)break;
    const q=T.collideCar(x+dx/d*.05,z+dz/d*.05,.35,null);x=q.x;z=q.z;}return loc(x,z).map(k=>+k.toFixed(2));};
  const onRoad=(x,z)=>{for(const s of W.roadSegs(x,z)){const dx=s[2]-s[0],dz=s[3]-s[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/l2));
    if(Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)<s[4].w/2)return true;}return false;};
  const road=B.walls.flatMap(w=>[[w[0],w[1]],[w[2],w[3]]]).filter(q=>onRoad(...q)).map(q=>loc(...q).map(v=>v.toFixed(1)));
  // the door: shut it, then open it by hingeOpen; its free edge has to move into the house (against out)
  const D=B.door,nd=D&&D.node,[ux,uz]=loc(D.x,D.z);let swing=null,outside=null;
  if(nd){const free=()=>{nd.updateWorldMatrix(true,true);const bb=new T.THREE.Box3().setFromObject(nd),c=bb.getCenter(new T.THREE.Vector3());return c;};
    nd.rotation.y=0;const c0=free();nd.rotation.y=D.hingeOpen;const c1=free();nd.rotation.y=0;nd.updateWorldMatrix(true,true);
    swing=+((c1.x-c0.x)*D.out[0]+(c1.z-c0.z)*D.out[1]).toFixed(2);outside=!W.inBuilding(D.x,D.z)&&Math.hypot(D.out[0],D.out[1])>.99;}
  return{walkLen:+Math.hypot(...[0,1].map(i=>loc(D.stop.x,D.stop.z)[i]-[ux,uz][i])).toFixed(2),tris,lambert,glow,drape,other:n,who:[...who],genTrees,props,trees,road,walls:B.walls.length,swing,outside,doorAt:[+ux.toFixed(2),+uz.toFixed(2)],
    bare:!!B.bare&&B.bare.layers.isEnabled(7)&&!B.bare.layers.isEnabled(0),
    drive:walk([19.1,-9],[19.1,6]),fence:walk([2,-9],[2,2]),fenceR:walk([22.2,-9],[22.2,2]),thuja:walk([6,-1.2],[6,-6]),
    stop:walk([19.1,-9],loc(D.stop.x,D.stop.z)),door:walk(loc(D.stop.x,D.stop.z),[ux,uz]),inDoor:walk([ux,uz],[ux-1.2,uz]),annex:walk([-1.3,-1.5],[-1.3,8]),
    gable:walk([8,-1.5],[8,6]),shed:walk([19.4,20],[19.4,9]),solar:walk([25.9,25],[25.9,10]),sol,h13,t13};});
if(r.noStep)check('step present',false,r);else if(r.noFrame)check('model placed and loaded',false,r);else{
  check('model loaded, Lambert, lit windows; drive draped',r.tris>6000&&r.lambert&&r.glow>=1&&r.drape<.01,{tris:r.tris,lambert:r.lambert,glow:r.glow,drape:r.drape});
  check('code-built house, old thuja cones and fence, anything else over the house and yard not drawn',r.other===0,{verts:r.other,who:r.who});
  check('old thuja and fence solids gone',r.sol===0,r.sol);
  check('Gintaro g. 13 back to the code-built house and its trees',r.h13>8&&r.t13>5,{verts:r.h13,trees:r.t13});
  check('no generated trees or yard props in the plot; own trees planted',r.genTrees===0&&r.trees===2&&r.props&&r.props.length===0,{genTrees:r.genTrees,trees:r.trees,props:r.props});
  check('grass kept off by a mesh only the grass map sees',r.bare,r.bare);
  check('solids clear of roads',r.road.length===0&&r.walls>=25,{onRoad:r.road,walls:r.walls});
  check('fence blocks from the road, both sides',r.fence[1]<-3.9&&r.fence[1]>-4.4&&r.fenceR[1]<-3.7&&r.fenceR[1]>-4.1,{left:r.fence,right:r.fenceR});
  check('thujas block from the yard',r.thuja[1]>-2.0,r.thuja);
  check('in through the drive opening past the house',r.drive[1]>5.8,r.drive);
  check('annex, street wall, shed and solar array solid',r.annex[1]<.1&&r.gable[1]<-.2&&r.gable[1]>-.5&&r.shed[1]>14.8&&r.solar[1]>18.3,{annex:r.annex,gable:r.gable,shed:r.shed,solar:r.solar});
  check('from the road to the car stop, then 6-8 m on foot to the door, up to the wall it is in',Math.hypot(r.stop[0]-19.1,r.stop[1]+.5)<.1&&Math.hypot(r.door[0]-r.doorAt[0],r.door[1]-r.doorAt[1])<.1&&r.walkLen>6&&r.walkLen<8&&r.inDoor[0]>16.3&&r.inDoor[0]<16.45,{stop:r.stop,door:r.door,walk:r.walkLen,wall:r.inDoor});
  check('door node swings inward from a point outside',r.swing!=null&&r.swing<-.3&&r.outside,{swing:r.swing,outside:r.outside,at:r.doorAt});}
check('no page errors',errs.length===0,errs.slice(0,5));
await b.close();
console.log(fails?`FAIL ${fails}`:'PASS');process.exit(fails?1:0);
