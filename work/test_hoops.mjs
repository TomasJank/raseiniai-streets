// court hoops checks (the box hoops gone, the hoop2 model at each end of every basketball court, yards keep hoop): node test_hoops.mjs page.html [shots_dir]
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,shots]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
fs.writeFileSync(dir+'_hoops.html',h.replace(o,'window.__e=s=>eval(s);'+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_hoops.html',{timeout:300000});
await p.waitForFunction(()=>window.__e&&__e('world')&&__e('world.cars.length')&&__e('OBJ.meshes.every(e=>e.mesh.visible)'),null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.waitForTimeout(500);
await p.evaluate(()=>__e(`{const g=gfxRender;gfxRender=function(){const C=window.__cam;if(C){camera.position.set(...C[0]);camera.lookAt(...C[1]);camera.updateMatrixWorld();}return g.apply(this,arguments);};}`));
const fails=[];
const check=async(name,fn)=>{let r;try{r=await p.evaluate(c=>__e(c),fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};

// the base's box hoops were the only rim-orange (0xd2551e) instances
await check('boxHoopsGone',`(()=>{let n=0;worldGroup.traverse(m=>{if(m.isInstancedMesh&&m.material.color&&m.material.color.getHex()===0xd2551e)n+=m.count;});return{ok:n===0,n};})()`);
// one hoop2 per court end: post on the ground at the pitch's end edge, rim top 3.05 m up, over the court, board facing its middle
await check('modelHoopsAtCourts',`(async()=>{const G=await ASSETS.load('objects_hoop2'),P=G.scene.getObjectByProperty('isMesh',true).geometry.attributes.position,r=OBJECTS.hoop2;
  const rim=new THREE.Vector3(0,-1,0);let n=0;for(let i=0;i<P.count;i++)if(P.getZ(i)*r.s[2]>.95){rim.x+=P.getX(i);rim.z+=P.getZ(i);rim.y=Math.max(rim.y,P.getY(i));n++;}rim.x/=n;rim.z/=n;
  const C=world.facR.filter(f=>f.sp==='basketball'||f.sp==='multi'),S=OBJ.sites.filter(q=>q.court),bad=[],M=new THREE.Matrix4(),hs=[];
  for(const{R}of C)for(const e of[-1,1]){const[px,pz]=R.at(e*R.L/2,0),q=S.find(q=>Math.hypot(q.post[0]-px,q.post[1]-pz)<.01);if(!q){bad.push(['missing',px,pz]);continue;}
    const w=rim.clone().applyMatrix4(M.fromArray(q.m)),ht=w.y-GY(w.x,w.z),toMid=Math.hypot(w.x-R.cx,w.z-R.cz)<Math.hypot(px-R.cx,pz-R.cz)-1.5;hs.push(+ht.toFixed(2));
    if(Math.abs(ht-3.05)>.1||!toMid||Math.abs(q.m[13]-GY(px,pz))>.1)bad.push([px,pz,ht,toMid,q.m[13]-GY(px,pz)]);}
  const m=OBJ.meshes.find(e=>e.r===r);
  return{ok:C.length>5&&!bad.length&&S.length===2*C.length&&S.every(q=>q.r===r)&&!!m&&m.list.length>=S.length&&S.every(q=>m.list.includes(q)),courts:C.length,hoops:S.length,rimH:[Math.min(...hs),Math.max(...hs)],bad};})()`);
await check('yardsKeepHoop',`(()=>{const Y=OBJ.sites.filter(q=>q.r.kind==='hoop');return{ok:Y.length>0&&!Y.some(q=>q.court),yard:Y.length};})()`);
await check('creditsPaethon',`(()=>{const t=document.getElementById('credit').textContent;return{ok:/Basketball Hoop \\(sketchfab\\.com\\/3d-models\\/d3fc2490cbe54e37b6d5b159704c787f\\) by paethon/.test(t)};})()`);
await check('postsSolid',`(()=>{let n=0;for(const q of OBJ.sites.filter(q=>q.court))if((props.get(Math.floor(q.post[0]/8)+','+Math.floor(q.post[1]/8))||[]).some(o=>Math.hypot(o.x-q.post[0],o.z-q.post[1])<.01))n++;
  return{ok:n===OBJ.sites.filter(q=>q.court).length&&n>0,n};})()`);

// screenshots from the real render loop, along each of a few courts from behind one hoop
const C=await p.evaluate(()=>__e(`world.facR.filter(f=>f.sp==='basketball'||f.sp==='multi').map(({R})=>({cx:R.cx,cz:R.cz,ux:R.ux,uz:R.uz,vx:R.vx,vz:R.vz,L:R.L}))`));
if(shots)fs.mkdirSync(shots,{recursive:true});
for(const i of[0,9])for(const [v,s,t,y] of [['back',7,4,3.6],['front',-9,3,2]]){const c=C[i];if(!c)continue;
  await p.evaluate(([c,s,t,y0])=>{const G=__e('GY'),car=__e('player').car,ex=c.cx+c.ux*(c.L/2+s)+c.vx*t,ez=c.cz+c.uz*(c.L/2+s)+c.vz*t,y=G(c.cx,c.cz);
    if(car){car.x=c.cx+c.vx*20;car.z=c.cz+c.vz*20;__e('syncCar')(car);}window.__cam=[[ex,y+y0,ez],[c.cx+c.ux*(c.L/2-2.2),y+2.6,c.cz+c.uz*(c.L/2-2.2)]];},[c,s,t,y]);
  await p.waitForTimeout(2500);
  if(shots)await p.screenshot({path:`${shots}/court${i}_${v}.jpg`,type:'jpeg',quality:85});}
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();fs.unlinkSync(dir+'_hoops.html');process.exit(fails.length?1:0);
