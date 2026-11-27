// shared page launcher for the QA bot: the eval hook before drawMini, Metal, perf level 0, seeded Math.random, fixshader warm-up done
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
export const {chromium}=require('playwright');
export const QA=new URL('.',import.meta.url).pathname;

export async function openGame(file,{W=1280,H=720,browser}={}){
  const h=fs.readFileSync(file,'utf8'),o='function drawMini(){';
  if(h.split(o).length!==2)throw new Error('hook anchor not unique in '+file);
  const inj=fs.readFileSync(QA+'page.js','utf8');
  const tmp=QA+'_qa_'+process.pid+'_'+path.basename(file);
  fs.writeFileSync(tmp,h.replace(o,'window.__x={e:s=>eval(s)};'+o));
  process.on('exit',()=>{try{fs.unlinkSync(tmp);}catch(e){}});
  const b=browser||await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--allow-file-access-from-files']});
  const p=await b.newPage({viewport:{width:W,height:H}});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
  // ponytail: a seeded Math.random makes two loads of one build place grass, props and dressing the same way, so diff mode compares like with like
  await p.addInitScript(`window.__GFX={level:0,auto:false};{let s=12345;Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}`);
  const t0=Date.now();
  await p.goto('file://'+tmp,{timeout:300000,waitUntil:'commit'});
  await p.waitForFunction(()=>window.__x&&__x.e('typeof world!=="undefined"&&world&&world.cars.length>0&&(typeof FS==="undefined"||!FS.hold)&&gfxState.comp&&gfxState.sky'),null,{timeout:300000,polling:200});
  await p.waitForTimeout(4000);
  await p.evaluate(s=>__x.e(s),inj);
  const boot=Date.now()-t0;
  const close=async()=>{await p.close();if(!browser)await b.close();try{fs.unlinkSync(tmp);}catch(e){}};
  const ev=(fn,arg)=>p.evaluate(fn,arg);
  return {p,b,errs,boot,close,ev,x:s=>p.evaluate(s=>__x.e(s),s)};
}

export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
