// look2 checks (tone mapping, windows by the hour, bloom, sky fog): node test_look2.mjs page.html
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get S(){return gfxState},get LKU(){return LKU},get LK(){return LK},get renderer(){return renderer},lkShare,perfLevel,GFX,
  view(t,wx){tod=t;weather.kind=wx||'clear';weather.amt=weather.want=wx?1:0;weather.force=1e9;if(typeof W2!=='undefined')W2.cover=wx==='snow'?1:0;for(const c of world.cars)c.g.visible=false;for(const m of pedMesh)m.visible=false;
    const L=world.labels.find(q=>/maxima/i.test(q.text)),x=L.x,z=L.z;for(let i=0;i<40;i++)updateEnv(.05);
    camera.position.set(x+70,GY(x+70,z+55)+3,z+55);camera.lookAt(x,GY(x,z)+6,z);camera.updateMatrixWorld();perfT=0;perfTick(.016);for(let i=0;i<4;i++)gfxRender();},
  draw(){gfxRender();},
  px(){const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,d=new Uint8Array(w*h*4);gfxRender();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d);
    let s=0,warm=0;for(let i=0;i<d.length;i+=4){s+=d[i]+d[i+1]+d[i+2];if(d[i]>200&&d[i+1]>140&&d[i]-d[i+2]>40)warm++;}return{mean:s/(d.length/4)/3,warm};},
  frag(){const gl=renderer.getContext(),out=[];for(const p of renderer.info.programs){const sh=gl.getAttachedShaders(p.program)||[];
    for(const s of sh)if(gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER)out.push(gl.getShaderSource(s));}return out;}};`;
fs.writeFileSync(dir+'_look2.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.addInitScript('window.__GFX={level:0}');
await p.goto('file://'+dir+'_look2.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.S.comp&&__t.S.sky,null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.waitForTimeout(300);
const fails=[];
const check=async(name,fn)=>{let r;try{r=await p.evaluate(fn);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};

await check('toneMapped',()=>{const r=__t.renderer;return{ok:r.toneMapping===7&&r.outputColorSpace==='srgb',tm:r.toneMapping,cs:r.outputColorSpace};});
await check('shareByHour',()=>{const s=[18,21,3,13].map(__t.lkShare);return{ok:Math.abs(s[0]-.35)<.01&&Math.abs(s[1]-.6)<.01&&Math.abs(s[2]-.1)<.01&&s[3]===0,s};});
await check('shadersPatched',()=>{__t.view(23);const F=__t.frag().join('\n');
  const k={win:F.includes('lkWin(hh)*uNight'),shop:F.includes('lkWin(lkH(vLkI'),glass:F.includes('mix(outgoingLight,lk2(sk),'),sky:F.includes('lkSky(lkD)'),fog:F.includes('lkSky(v)'),grade:F.includes('vec3(.2126,.7152,.0722))),c,lkQ.x)'),old:F.includes('step(.42,hh)')};
  return{ok:k.win&&k.glass&&k.sky&&k.fog&&k.grade&&!k.old,...k};});
await check('windowsOneByOne',()=>{__t.view(23);const U=__t.LKU.p,c=[];
  for(const v of [0,.3,.9]){U.x=v;__t.draw();c.push(__t.px().warm);}
  return{ok:c[0]<c[1]&&c[1]<c[2],warm:c};});
await check('bloomNight',()=>{__t.view(23);const bp=__t.S.comp.lkb,on=__t.px(),k=__t.LK.strength;__t.LK.strength=0;const off=__t.px();__t.LK.strength=k;
  return{ok:!!bp&&bp.enabled&&on.mean>4&&on.mean>off.mean+.2,enabled:bp&&bp.enabled,on:on.mean,off:off.mean};});
await check('bloomOffByDay',()=>{__t.view(13);const bp=__t.S.comp.lkb,q=__t.px();return{ok:!bp.enabled&&q.mean>60&&q.mean<220,mean:q.mean};});
await check('bloomOffLevel2',()=>{__t.perfLevel(2);__t.view(23);const e=__t.S.comp.lkb.enabled,q=__t.px();__t.perfLevel(0);return{ok:!e&&q.mean>4,enabled:e,mean:q.mean};});
await check('noAOPath',()=>{__t.GFX.ao=false;__t.view(13);const q=__t.px();__t.GFX.ao=true;return{ok:q.mean>60&&q.mean<220,mean:q.mean};});
await check('rainSnow',()=>{__t.view(13,'rain');const r=__t.px();__t.view(13,'snow');const s=__t.px();__t.view(13);return{ok:r.mean>40&&s.mean>r.mean,rain:r.mean,snow:s.mean};});
await check('renderMs',()=>{__t.view(13);const gl=__t.renderer.getContext(),px=new Uint8Array(4),ts=[];
  for(let i=0;i<100;i++){const a=performance.now();__t.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);ts.push(performance.now()-a);}
  ts.sort((a,b)=>a-b);return{ok:ts[50]<40,med:+ts[50].toFixed(2),p90:+ts[90].toFixed(2)};});

await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
