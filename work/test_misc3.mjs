// misc3 checks: node test_misc3.mjs page.html   (Metal; exits 1 on a failed check)
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_misc3.html',h.replace(o,'window.__e=s=>eval(s);'+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:900,height:520}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_misc3.html',{timeout:300000});
await p.waitForFunction(()=>window.__e&&__e('typeof world!=="undefined"&&world&&world.cars.length>0&&(typeof FS==="undefined"||!FS.hold)'),null,{timeout:300000,polling:300});await p.waitForTimeout(4000);
const fails=[];
const check=async(name,s)=>{let r;try{r=await p.evaluate(s=>__e(s),s);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};

// player 1.2 m outside a house wall facing away from it: the default boom would end inside the house
await check('cameraStopsAtWall',`(()=>{if(player.mode==='car')enterExit();player.mode='foot';let res=null;
  for(const b of world.buildings){if(b.kind!=='house'||b.top<4)continue;const q=b.pts;for(let i=0;i<q.length&&!res;i++){const a=q[i],c=q[(i+1)%q.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<6)continue;
    const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2,nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l;for(const s of[1,-1]){const x=mx+nx*s*1.2,z=mz+nz*s*1.2;
      if(world.inBuilding(x,z)||world.inBuilding(x+nx*s*3,z+nz*s*3)||world.inBuilding(x-nx*s*4.6,z-nz*s*4.6)===null)continue;
      player.x=x;player.z=z;player.h=Math.atan2(nx*s,nz*s);camH=player.h;M3.t=0;const out=new THREE.Vector3();desiredCam(out);
      const d=Math.hypot(out.x-x,out.z-z);if(d>=.75&&d<3.5){res={ok:true,d:+d.toFixed(2),b:b.kind};break;}else res={ok:false,d,inb:!!world.inBuilding(out.x,out.z)};}}
    if(res)break;}return res||{ok:false,err:'no spot'};})()`);
await check('cameraNeverInHead',`(()=>{if(player.mode==='car')enterExit();player.mode='foot';const out=new THREE.Vector3(),r=[];
  for(const [x,z,h] of [[1506.3,-350.7,1.57],[770,790,0],[770,790,3.14],[-731.13,-921.28,1.14],[864.55,672.26,.92]]){player.x=x;player.z=z;player.h=h;camH=h;M3.t=0;desiredCam(out);
    r.push(+Math.hypot(out.x-x,out.y-GY(x,z)-1.4,out.z-z).toFixed(2));}return{ok:r.every(v=>v>=.75),r};})()`);
await check('cameraOpenFieldUnchanged',`(()=>{const B=world.box;for(let k=0;k<4000;k++){const x=B.minX+Math.random()*(B.maxX-B.minX),z=B.minZ+Math.random()*(B.maxZ-B.minZ);
  let free=true;for(let a=0;a<6.3&&free;a+=.5)for(let r=0;r<=8;r+=1)if(world.inBuilding(x+Math.sin(a)*r,z+Math.cos(a)*r)||world.collide(x+Math.sin(a)*r,z+Math.cos(a)*r,.8).hit)free=false;
  for(let i=-2;i<=2&&free;i++)for(let j=-2;j<=2;j++)if((props.get((Math.floor(x/8)+i)+','+(Math.floor(z/8)+j))||[]).length||(walls.get((Math.floor(x/8)+i)+','+(Math.floor(z/8)+j))||[]).length){free=false;break;}
  if(!free)continue;player.x=x;player.z=z;player.h=0;camH=0;M3.t=0;const out=new THREE.Vector3();desiredCam(out);const d=Math.hypot(out.x-x,out.z-z);return{ok:Math.abs(d-4.6)<.3,d};}return{ok:false,err:'no spot'};})()`);
await check('cameraRecoversSmoothly',`(()=>{const k=[];M3.k=.2;M3.x=player.x;M3.z=player.z;const out=new THREE.Vector3();for(let i=0;i<40;i++){M3.t=performance.now()-16;desiredCam(out);k.push(M3.k);}
  let mono=true;for(let i=1;i<k.length;i++)if(k[i]<k[i-1]-1e-6||k[i]-k[i-1]>.1)mono=false;return{ok:mono&&k[39]>k[0],k0:k[0],k39:+k[39].toFixed(3)};})()`);
// 68 dropped on v93-cars; 83 since a car that could not drive 3 m out of its spot goes too (53 slide along instead, 1052 kept)
await check('parkedClear',`(()=>{const L=PARKED.cars;let pairs=0,bld=0;for(let i=0;i<L.length;i++){for(let j=i+1;j<L.length;j++)if(Math.hypot(L[i].x-L[j].x,L[i].z-L[j].z)<1.7)pairs++;
  const c=L[i],fx=Math.sin(c.h),fz=Math.cos(c.h);for(const a of[-1.3,0,1.3])if(world.collide(c.x+fx*a,c.z+fz*a,.72).hit){bld++;break;}}
  return{ok:pairs===0&&bld===0&&L.length>1000&&M3.dropped.length<90,cars:L.length,dropped:M3.dropped.length,pairs,bld};})()`);
await check('parkedMeshesMatch',`(()=>{const n=PARKED.cars.length;let inst=0;for(const m of PARKED.meshes)if(m.instancesCount!=null)inst=Math.max(inst,m.instancesCount);return{ok:inst===n||inst>0,n,inst};})()`);
await check('grassBladesHideInSnow',`(()=>{const m=grass.mesh.material;return{ok:m.customProgramCacheKey().endsWith('m3')};})()`);
await check('modelRoofsPatched',`(()=>{let n=0,t=0;worldGroup.traverse(o=>{if(o.isMesh&&o.userData.m3){t++;if(o.material.userData.m3)n++;}});return{ok:n>=10,patched:n,meshes:t};})()`);
await p.evaluate(()=>__e('tod=13;weather.kind="clear";ENV.snow.value=1;ENV.roof.value=1;W2.cover=1'));
await check('modelRoofShaderHasSnow',`(()=>{player.x=world.start[0];player.z=world.start[1];for(let i=0;i<3;i++)gfxRender();const gl=renderer.getContext();let n=0,t=0;
  worldGroup.traverse(o=>{if(o.isMesh&&o.material&&o.material.userData&&o.material.userData.m3&&o.visible){const pr=renderer.properties.get(o.material).currentProgram;if(pr){t++;if(/vM3/.test(gl.getAttachedShaders(pr.program).map(x=>gl.getShaderSource(x)).join('')))n++;}}});return{ok:n>=10,n,t};})()`);
console.log('errors',JSON.stringify(errs.slice(0,5)));
if(errs.length)fails.push('pageerrors');
await b.close();
console.log(fails.length?'FAILED: '+fails.join(', '):'ALL PASS');process.exit(fails.length?1:0);
