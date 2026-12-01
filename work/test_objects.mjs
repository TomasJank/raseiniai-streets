// objects step: node test_objects.mjs page.html [page2.html]   (SwiftShader; exits 1 on a failed assertion; writes _objects.html beside itself)
// page2: a second build of the same chain, which must be byte-identical
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,file2]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let fails=0;const say=(ok,name,r)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(r));if(!ok)fails++;};
const h=fs.readFileSync(file,'utf8'),o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
if(file2)say(Buffer.compare(fs.readFileSync(file),fs.readFileSync(file2))===0,'two builds are byte-identical',{a:fs.statSync(file).size,b:fs.statSync(file2).size});
fs.writeFileSync(dir+'_objects.html',h.replace(o,`window.__e=s=>eval(s);`+o));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:640,height:400}});const errs=[];
p.on('pageerror',e=>errs.push(e.stack.split('\n').slice(0,4).join(' | ')));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300));});
await p.goto('file://'+dir+'_objects.html',{timeout:180000});
await p.waitForFunction(()=>window.__e&&__e('world')&&__e('world').cars.length,null,{timeout:240000}).catch(e=>{console.log('FAIL page did not start',errs.slice(0,5));process.exit(1);});
await p.waitForFunction(()=>__e('OBJ.meshes.length&&OBJ.meshes.every(e=>e.mesh.geometry.attributes.position)'),null,{timeout:60000}).catch(()=>{});
const r=await p.evaluate(()=>__e(`(()=>{const W=world,out={},T=THREE,M=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),S=new T.Vector3();
  const keys=Object.keys(OBJECTS),count={},byKind={};for(const q of OBJ.sites){count[q.r.key]=(count[q.r.key]||0)+1;byKind[q.r.kind]=(byKind[q.r.kind]||0)+1;}
  out.count=count;out.byKind=byKind;out.blocks=keys.filter(k=>!document.getElementById('asset_objects_'+k));out.unused=keys.filter(k=>!count[k]);
  out.meshes=OBJ.meshes.length;out.notLoaded=OBJ.meshes.filter(e=>!e.mesh.geometry.attributes.position||!e.mesh.visible).map(e=>e.r.key);
  let n=0;worldGroup.traverse(m=>{if(m.userData.objects)n++;});out.meshesInScene=n;
  // the drawn instances are exactly the places within reach of the camera
  const cs=[];for(const q of OBJ.sites.filter((q,i)=>i%400===7)){camera.position.set(q.x+3,q.y+2,q.z+3);objCull(true);const k=4/PERF.px;
    for(const e of OBJ.meshes){const want=e.list.filter(s=>Math.hypot(s.x-q.x-3,s.z-q.z-3)<e.r.far*k).length;if(want!==e.mesh.count)cs.push([e.r.key,want,e.mesh.count]);}}
  out.cullDiff=cs;
  // dishes: aim (model aim through the instance rotation) due south within 30 degrees, 20-35 degrees up
  const dish=[];for(const q of OBJ.sites.filter(q=>q.r.kind==='dish')){M.fromArray(q.m).decompose(V,Q,S);const a=new T.Vector3(...q.r.aim).normalize().applyQuaternion(Q);
    const head=Math.atan2(a.x,a.z)*180/Math.PI,el=Math.asin(a.y)*180/Math.PI;if(Math.abs(head)>30||el<20||el>35)dish.push([q.x|0,q.z|0,+head.toFixed(1),+el.toFixed(1)]);}
  out.dishBad=dish;
  // ground things: footprint clear of buildings, carriageways (and pavements) and parking lots, standing on the ground
  const bad=[];
  const pt=(q,u,y,w)=>new T.Vector3(u,y,w).applyMatrix4(M.fromArray(q.m));
  for(const q of OBJ.sites){const k=q.r.key;
    if(!q.wall){const P=q.post?[[0,0,q.r.post[1]]]:q.r.kind==='rainbarrel'?[...Array(8)].map((_,i)=>[.45*Math.sin(i*.785),0,.45*Math.cos(i*.785)]):[[-.45,0,-.45],[.45,0,-.45],[.45,0,.45],[-.45,0,.45],[0,0,0]];
      for(const[u,y,w]of P){const c=pt(q,u,y,w);if(W.inBuilding(c.x,c.z)||p2Road(c.x,c.z).d<0||objLot(c.x,c.z))bad.push([k,'ground',c.x|0,c.z|0]);}
      if(q.post){const gy=GY(...q.post);if(Math.abs(q.y-gy)>.03)bad.push([k,'height',+(q.y-gy).toFixed(2)]);}
      // seated as yardprops does it: drawn at or under the footprint's lowest corner, and at most 50 cm under its highest (46 cm is the worst on a slope)
      else{const g=ypCorners(q.x,q.z,q.h,q.r.s[0],q.r.s[2],Math.min(.05,q.r.s[0]/4,q.r.s[2]/4)).map(([a,c])=>GY(a,c)),lo=Math.min(...g),hi=Math.max(...g),y=q.m[13];
        if(y>lo||hi-y>.5)bad.push([k,'height',+(y-lo).toFixed(2),+(hi-y).toFixed(2)]);}
      if(q.post)for(const[u,w]of[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){const c=pt(q,u,.8,w);if(W.inBuilding(c.x,c.z))bad.push([k,'board in building',c.x|0,c.z|0]);}}
    else{// on a wall: the middle and the front clear of buildings, the back against one (within 15 cm)
      const c=pt(q,0,.5,0),f=pt(q,0,.5,.5),bk=pt(q,0,.5,-.5),nx=Math.sin(q.h),nz=Math.cos(q.h);
      if(W.inBuilding(c.x,c.z)||W.inBuilding(f.x,f.z))bad.push([k,'in wall',c.x|0,c.z|0]);
      if(q.r.kind==='ac'&&!W.inBuilding(bk.x-nx*.15,bk.z-nz*.15))bad.push([k,'floating',c.x|0,c.z|0]);
      if(q.r.kind==='dish'&&!q.balc){const s=pt(q,q.r.sup[0],q.r.sup[1],-.5);if(!W.inBuilding(s.x-nx*.15,s.z-nz*.15))bad.push([k,'arm off the wall',s.x|0,s.z|0]);}
      if(q.y<GY(q.x,q.z)-.05)bad.push([k,'below ground']);}}
  out.placeBad=bad.slice(0,20);out.placeBadN=bad.length;
  // no two ground things overlap
  const g=OBJ.sites.filter(q=>!q.wall),ov=[];for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){const a=g[i],c=g[j];if(Math.abs(a.x-c.x)>4||Math.abs(a.z-c.z)>4)continue;
    const ra=Math.min(a.r.s[0],a.r.s[2])/2,rc=Math.min(c.r.s[0],c.r.s[2])/2;if(Math.hypot(a.x-c.x,a.z-c.z)<ra+rc)ov.push([a.r.key,c.r.key,a.x|0,a.z|0]);}
  out.overlap=ov.slice(0,10);
  // solid: every ground thing has colliders in the grids, with the model's height as their jump top
  const sb=[];let solid=0;for(const q of OBJ.sites){if(!q.solid)continue;solid++;if(!q.col||!q.col.length){sb.push([q.r.key,'no collider']);continue;}
    for(const c of q.col){const t=jumpTop(c);if(Math.abs(t-q.r.s[1])>.01)sb.push([q.r.key,+t.toFixed(2),q.r.s[1]]);
      const k=Math.floor((Array.isArray(c)?c[0]:c.x)/8)+','+Math.floor((Array.isArray(c)?c[1]:c.z)/8);if(!(Array.isArray(c)?(walls.get(k)||[]).some(s=>s.every((v,i)=>v===c[i])):props.get(k)?.includes(c)))sb.push([q.r.key,'not in grid']);}}
  out.solid=solid;out.solidBad=sb.slice(0,10);out.solidBadN=sb.length;
  return out;})()`));
console.log('places',JSON.stringify(r.byKind),JSON.stringify(r.count));
say(!r.blocks.length&&!r.unused.length,'every model has its asset block and is placed',{blocks:r.blocks,unused:r.unused});
say(!r.notLoaded.length&&r.meshes===r.meshesInScene&&r.meshes<=9,'one loaded InstancedMesh per model, at most 9',{meshes:r.meshes,inScene:r.meshesInScene,notLoaded:r.notLoaded});
const want={dish:[300,1500],ac:[150,700],hoop:[40,300],gtable:[200,900],rainbarrel:[300,1200],gasbottle:[150,600]};
say(Object.entries(want).every(([k,[a,c]])=>r.byKind[k]>=a&&r.byKind[k]<=c),'counts per kind in range',{counts:r.byKind,want});
say(!r.cullDiff.length,'instances drawn = places within draw distance',r.cullDiff.slice(0,6));
say(!r.dishBad.length,'every dish faces south (within 30 degrees), 20-35 degrees up',{n:r.dishBad.length,bad:r.dishBad.slice(0,8)});
say(!r.placeBadN,'nothing in buildings, roads or lots; ground things on the ground; wall things on their wall',{n:r.placeBadN,bad:r.placeBad});
say(!r.overlap.length,'no two ground things overlap',r.overlap);
say(r.solid>0&&!r.solidBadN,'ground things are solid, jump top = model height',{solid:r.solid,n:r.solidBadN,bad:r.solidBad});
// walk a person at 40 solid places from 2.5 m out; nobody gets into the footprint
const w=await p.evaluate(()=>__e(`(()=>{const T=THREE,M=new T.Matrix4(),q=peds.find(z=>z.mode!=='hide'&&!z.lead)||peds[0],bad=[];let n=0;
  const S=OBJ.sites.filter(s=>s.solid);for(let i=0;i<S.length&&n<40;i+=Math.max(1,Math.floor(S.length/40))){const s=S[i];
    const cx=s.post?s.post[0]:s.x,cz=s.post?s.post[1]:s.z,a=hash(i)*TAU;let sx=cx+Math.sin(a)*2.5,sz=cz+Math.cos(a)*2.5;
    for(let k=0;k<8&&(world.inBuilding(sx,sz)||world.inBuilding(2*cx-sx,2*cz-sz));k++){const b=a+k*.785;sx=cx+Math.sin(b)*2.5;sz=cz+Math.cos(b)*2.5;}
    if(world.inBuilding(sx,sz)||world.inBuilding(2*cx-sx,2*cz-sz))continue;n++;
    player.x=cx+30;player.z=cz;Object.assign(q,{mode:'goto',then:'test',lead:null,grp:null,seat:null,x:sx,z:sz,tx:2*cx-sx,tz:2*cz-sz,sp:1.4,timer:99,nerv:0,react:0});
    M.fromArray(s.m).invert();const inside=()=>{if(s.post)return Math.hypot(q.x-cx,q.z-cz)<.09;const v=new T.Vector3(q.x,s.y+.1,q.z).applyMatrix4(M);return Math.abs(v.x)<.4&&Math.abs(v.z)<.4;};
    for(let f=0;f<90&&q.mode==='goto';f++){updatePeople(.033);if(inside()){bad.push([s.r.key,s.x|0,s.z|0,f]);break;}}}
  return{tried:n,bad};})()`));
say(w.tried>=20&&!w.bad.length,'a person walking at a solid object does not pass through it',w);
const mine=errs.filter(e=>/obj[A-Z]|OBJ|objects/.test(e)),other=[...new Set(errs.filter(e=>!mine.includes(e)))];
say(!mine.length,'no console errors from objects',mine.slice(0,5));
if(other.length)console.log('NOTE errors from other steps:',other.length,other.slice(0,3));
await b.close();
process.exit(fails?1:0);
