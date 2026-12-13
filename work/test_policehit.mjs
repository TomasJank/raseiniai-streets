// policehit checks (cop knocks the player on foot over, police-wrecked car is towed): node test_policehit.mjs page.html
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get player(){return player},get cops(){return cops},get fight(){return fight},get PH(){return PH},
  get cash(){return cash},set cash(v){cash=v},get heat(){return heat},set heat(v){heat=v},get worldGroup(){return worldGroup},
  get phFoot(){return phFoot},get hurtCar(){return hurtCar},get updatePolice(){return updatePolice},makeCop,newCar,carLamps,removeCop,
  get scene(){return scene},get CHAR(){return CHAR},get pedMesh(){return pedMesh},PLAYER_I,get TQ(){return typeof TQ==='undefined'?null:TQ},get fadeEl(){return fadeEl},
  foot(){if(player.mode==='car')enterExit();player.mode='foot';player.car=null;player.x=world.start[0];player.z=world.start[1];player.h=0;fight.pDown=0;fight.pStag=0;player.hp=5;this.PH.cd=0;},
  cop(sp){while(cops.length)removeCop(cops[0]);const c=makeCop(player.x,player.z-1.5,0);cops.push(c);c.speed=sp;return c;}};`;
fs.writeFileSync(dir+'_policehit.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:900,height:520}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.goto('file://'+dir+'_policehit.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length,null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.waitForTimeout(500);
const fails=[];
const check=async(name,fn)=>{let r;try{r=await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};

await check('slowCopNoHit',()=>{__t.foot();__t.cop(1);__t.phFoot(.016);return{ok:__t.player.hp===5,hp:__t.player.hp};});
await check('copHitTakes3',()=>{__t.foot();__t.cop(10);__t.phFoot(.016);const f=__t.fight;return{ok:__t.player.hp===2&&!(f.pDown>0)&&f.pStag>0,hp:__t.player.hp,down:f.pDown};});
await check('fastCopHitTakes4',()=>{__t.foot();__t.cop(16);__t.phFoot(.016);return{ok:__t.player.hp===1,hp:__t.player.hp};});
await check('cooldownOneHit',()=>{__t.foot();__t.cop(10);__t.phFoot(.016);__t.phFoot(.016);return{ok:__t.player.hp===2,hp:__t.player.hp};});
await check('hitWhenLowKnocksOut',()=>{__t.foot();__t.player.hp=2;__t.cop(10);__t.phFoot(.016);const f=__t.fight;return{ok:__t.player.hp<=0&&f.pDown>0,hp:__t.player.hp,down:f.pDown};});
await check('copBesideNoHit',()=>{__t.foot();const c=__t.cop(10);c.x+=3;__t.phFoot(.016);return{ok:__t.player.hp===5};});

await check('noChaseNoTow',()=>{__t.foot();while(__t.cops.length)__t.removeCop(__t.cops[0]);__t.heat=0;
  const P=__t.player,c=__t.newCar(P.x,P.z,0,0x74767a);P.mode='car';P.car=c;__t.hurtCar(c,2);__t.updatePolice(.016);
  const ok=P.mode==='car'&&__t.world.cars.includes(c);P.car=null;P.mode='foot';__t.world.cars.splice(__t.world.cars.indexOf(c),1);__t.worldGroup.remove(c.g);return{ok};});
await check('chaseWreckTows',()=>{__t.foot();__t.heat=4;__t.cash=500;const P=__t.player,c=__t.newCar(P.x,P.z,0,0x74767a);P.mode='car';P.car=c;
  const L=__t.carLamps(c);const nLights=()=>{let n=0;__t.worldGroup.parent.traverse(o=>{if(o.isSpotLight)n++;});return n;},n0=nLights();
  __t.hurtCar(c,2);const mid=P.mode;__t.updatePolice(.016);
  return{ok:mid==='car'&&P.mode==='foot'&&!P.car&&!__t.world.cars.includes(c)&&!c.g.parent&&__t.cash===350&&__t.heat===0&&__t.cops.length===0&&P.hp===2&&nLights()===n0,
    mode:P.mode,cash:__t.cash,heat:__t.heat,hp:P.hp,lights:[n0,nLights()],spots:L.sl.length};});
await check('towWithNoCash',()=>{__t.foot();__t.heat=2;__t.cash=40;const P=__t.player,c=__t.newCar(P.x,P.z,0,0x74767a);P.mode='car';P.car=c;
  __t.hurtCar(c,2);__t.updatePolice(.016);return{ok:P.mode==='foot'&&__t.cash===0,cash:__t.cash};});

// fixdead: a tow in real frames keeps the fleet's headlamp pair in the scene (walk() re-parented it into the towed body: every lit
// material relinked, a long freeze on the tow frame), shows 'Mašina nutempta' only, swaps behind black, and draws the mannequin at once
await check('towInRealFrames',()=>new Promise(res=>{__t.foot();while(__t.cops.length)__t.removeCop(__t.cops[0]);
  const P=__t.player,c=__t.newCar(P.x,P.z,0,0x74767a),spots=()=>{let n=0;__t.scene.traverseVisible(o=>{if(o.isSpotLight)n++;});return n;};
  P.mode='car';P.car=c;let n=0,n0,fig,fade,at;
  const f=()=>{n++;
    if(n===5){n0=spots();if(__t.TQ){__t.TQ.q.length=0;at=__t.TQ.at;}__t.heat=2;__t.hurtCar(c,2);}
    if(n>5&&fig===undefined&&P.mode==='foot'){const e=__t.pedMesh[1].instanceMatrix.array,o=__t.PLAYER_I*16;fig=__t.CHAR.use[__t.PLAYER_I]===1&&(Math.abs(e[o])+Math.abs(e[o+5])<1e-3||e[o+13]<-100);fade=+(__t.fadeEl&&__t.fadeEl.style.opacity);}
    if(n<16)return requestAnimationFrame(f);
    const T=__t.TQ,said=[...(T?T.q.map(a=>a[0]):[]),...(!T||T.at!==at?[document.querySelector('#toast').firstChild.textContent]:[])];
    res({ok:P.mode==='foot'&&spots()===n0&&n0>0&&fig&&fade>.9&&said.includes('Mašina nutempta')&&!said.includes('Variklis neveikia'),spots:[n0,spots()],fig,fade,said});};
  requestAnimationFrame(f);}));

await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
