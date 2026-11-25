// run an expression in a built page: node q.mjs page.html 'js returning JSON-able'   (Metal GPU, headless)
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,expr]=process.argv.slice(2);
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';if(h.split(o).length!==2)throw new Error('hook');
h=h.replace(o,`window.__q=s=>eval(s);`+o);
const tmp=path.join(path.dirname(path.resolve(file)),'_q.html');fs.writeFileSync(tmp,h);
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:800,height:500}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+tmp);
await p.waitForFunction(()=>window.__q&&__q('world&&world.cars.length'),null,{timeout:180000,polling:500});await p.waitForTimeout(3000);
console.log(JSON.stringify(await p.evaluate(async e=>await __q(e),expr),null,1));
if(errs.length)console.log('ERRORS',errs);
await b.close();fs.rmSync(tmp);
