// fightvox checks (pain clips decode; hit people and the player cry out, pitched per person): node test_fightvox.mjs page.html
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get peds(){return peds},get FV(){return FV},get camera(){return camera},
  get dmgPed(){return dmgPed},get hurtPlayer0(){return hurtPlayer0},get fvInit(){return fvInit},get fvRate(){return fvRate},get AC(){return AC},get snd(){return snd},get MOVES(){return MOVES},get FH(){return FH},get fhInit(){return fhInit},get fhTick(){return fhTick}};`;
fs.writeFileSync(dir+'_fightvox.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:900,height:520}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_fightvox.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.keyboard.press('KeyW');await p.waitForTimeout(800);
const fails=[];
const check=async(name,fn)=>{let r;try{r=await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};

await check('clipsDecode',async()=>{__t.fvInit();for(let i=0;i<40&&!(__t.FV.buf&&__t.FV.buf.length===6);i++)await new Promise(r=>setTimeout(r,100));
  return{ok:!!__t.AC&&!!__t.snd&&__t.FV.buf&&__t.FV.buf.length===6,n:__t.FV.buf&&__t.FV.buf.length,dur:__t.FV.buf&&__t.FV.buf.map(b=>+b.duration.toFixed(2))};});
await check('pedCriesOnHit',()=>{const V=__t.peds.find(q=>q.mode!=='hide')||__t.peds[0],c=__t.camera.position;V.x=c.x+2;V.z=c.z+2;V.hp=5;__t.FV.last.delete(V);
  __t.dmgPed(V,__t.MOVES.cross,1,0,false);return{ok:__t.FV.last.has(V)};});
await check('cryDebounced',()=>{const V=__t.peds.find(q=>__t.FV.last.has(q)),t=__t.FV.last.get(V);__t.dmgPed(V,__t.MOVES.jab,1,0,false);return{ok:__t.FV.last.get(V)===t};});
await check('playerCries',()=>{const P=__t.player,c=__t.camera.position;P.x=c.x+1;P.z=c.z+1;P.hp=5;__t.FV.last.delete(P);__t.hurtPlayer0();return{ok:__t.FV.last.has(P)};});
await check('farPedSilent',()=>{const V=__t.peds.find(q=>!__t.FV.last.has(q)),c=__t.camera.position;V.x=c.x+200;V.z=c.z;__t.dmgPed(V,__t.MOVES.jab,1,0,false);return{ok:!__t.FV.last.has(V)};});
await check('menLowerWomenHigher',()=>{const r=__t.peds.filter(q=>q.look&&q.look.age!=='kid').map(q=>[!!q.look.male,__t.fvRate(q)]),m=r.filter(x=>x[0]).map(x=>x[1]),f=r.filter(x=>!x[0]).map(x=>x[1]);
  return{ok:m.length>0&&f.length>0&&Math.max(...m)<Math.min(...f),men:[Math.min(...m),Math.max(...m)].map(v=>+v.toFixed(2)),women:[Math.min(...f),Math.max(...f)].map(v=>+v.toFixed(2))};});

await check('impactsDecodeAndSparkFlashes',async()=>{__t.fhInit();for(let i=0;i<40&&!(__t.FH.snd&&__t.FH.snd.heavy.length===5&&__t.FH.snd.medium.length===5);i++)await new Promise(r=>setTimeout(r,100));
  const V=__t.peds.find(q=>q.mode!=='hide')||__t.peds[0],c=__t.camera.position;V.x=c.x+2;V.z=c.z+2;V.hp=5;__t.fhTick(1);__t.dmgPed(V,__t.MOVES.cross,1,0,false);
  const lit=__t.FH.pool.filter(s=>s.visible),sp=lit[0],near=sp&&Math.hypot(sp.position.x-(V.x-.3),sp.position.z-V.z)<.05;__t.fhTick(.2);
  return{ok:__t.FH.snd.heavy.length===5&&__t.FH.snd.medium.length===5&&lit.length===1&&near&&!sp.visible,impacts:[__t.FH.snd.heavy.length,__t.FH.snd.medium.length],sparks:lit.length,atContact:near,goneAfter200ms:sp&&!sp.visible};});

await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
