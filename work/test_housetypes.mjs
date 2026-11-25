// housetypes checks: node test_housetypes.mjs page_without.html page_with.html
// builds both pages, records every building spec at world build and compares: guarded buildings identical, changes only where a type says so
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [base,file]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
const boot='startWorld(builtInWays(),BUILTIN);autoHideHelp();';
const rec=`{window.__specs={};window.__ht={get nb(){return world?world.buildings.length:0},kinds:typeof HT_KIND!=='undefined'?HT_KIND:null};const bs0=buildingSpec;buildingSpec=(w,pts,area)=>{const s=bs0(w,pts,area),t=w.tags;
  const guard=!!(LOOK[w.id]||t.facade||s.kind==='church'||typeof KIT!=='undefined'&&KIT[w.id]||typeof BLD2!=='undefined'&&BLD2.has(w.id)&&BLD2.get(w.id).c!=='r');
  window.__specs[w.id]={guard,ht:typeof HT!=='undefined'?HT.get(w.id)||null:null,s:JSON.stringify(s,(k,v)=>typeof v==='number'?+v.toFixed(4):v),kind:s.kind,sty:s.sty,h:+(+s.h).toFixed(2)};return s;};}`;
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files']});
async function specs(f,tag){
  const h=fs.readFileSync(f,'utf8');if(h.split(boot).length!==2)throw new Error('boot hook');
  fs.writeFileSync(dir+'_housetypes_'+tag+'.html',h.replace(boot,rec+boot));
  const p=await b.newPage({viewport:{width:900,height:520}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+dir+'_housetypes_'+tag+'.html',{timeout:300000});
  await p.waitForFunction(()=>window.__specs&&Object.keys(window.__specs).length>5000,null,{timeout:300000});await p.waitForTimeout(2000);
  const r=await p.evaluate(()=>({S:window.__specs,kinds:window.__ht.kinds,nb:window.__ht.nb}));await p.close();return{...r,errs};
}
const A=await specs(base,'a'),B=await specs(file,'b');await b.close();
const fails=[],check=(name,ok,info)=>{console.log(name,JSON.stringify({ok,...info}));if(!ok)fails.push(name);};
const ids=Object.keys(B.S);
check('sameBuildings',ids.length===Object.keys(A.S).length&&A.nb===B.nb,{a:Object.keys(A.S).length,b:ids.length,nb:[A.nb,B.nb]});
const g=ids.filter(i=>B.S[i].guard),gDiff=g.filter(i=>A.S[i].s!==B.S[i].s);
check('guardedUntouched',g.length>1000&&gDiff.length===0,{guarded:g.length,diff:gDiff.slice(0,5)});
const ch=ids.filter(i=>A.S[i].s!==B.S[i].s),bad=ch.filter(i=>!B.S[i].ht||B.S[i].kind!==B.kinds[B.S[i].ht]);
check('changesFollowTypes',ch.length>200&&bad.length===0,{changed:ch.length,bad:bad.slice(0,5)});
const same=ids.filter(i=>B.S[i].ht&&!B.S[i].guard&&A.S[i].kind===B.kinds[B.S[i].ht]),sameDiff=same.filter(i=>A.S[i].s!==B.S[i].s);
check('matchingKindKeepsLook',sameDiff.length===0,{n:same.length,diff:sameDiff.slice(0,5)});
const fam=S=>ids.reduce((o,i)=>(o[S[i].kind]=(o[S[i].kind]||0)+1,o),{}),flips=ids.reduce((o,i)=>{if(A.S[i].kind!==B.S[i].kind){const k=A.S[i].kind+'>'+B.S[i].kind;o[k]=(o[k]||0)+1;}return o;},{});
check('kindCounts',true,{before:fam(A.S),after:fam(B.S),flips});
const errs=[...A.errs,...B.errs];check('noPageErrors',!errs.length,{errs:errs.slice(0,3)});
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');process.exit(fails.length?1:0);
