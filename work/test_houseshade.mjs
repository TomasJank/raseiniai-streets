// contact shadow and weathering in the building shader: node test_houseshade.mjs page.html base.html
// (page = chain + add_houseshade.py, base = the same chain without it). Metal; exits 1 on a failed check.
import {createRequire} from 'module';import fs from 'fs';import cp from 'child_process';import crypto from 'crypto';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,baseFile]=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname,root='/Users/tomasjankauskas/Desktop/Projects/raseiniai-streets/';
let fails=0;const check=(name,ok,info)=>{console.log(ok?'PASS':'FAIL',name,JSON.stringify(info));if(!ok)fails++;};

const sha=b=>crypto.createHash('sha1').update(b).digest('hex').slice(0,10);
const built=tag=>{const t=dir+'_hs_'+tag+'.html';fs.copyFileSync(baseFile,t);cp.execFileSync('python3',[root+'pipeline/add_houseshade.py',t]);const b=fs.readFileSync(t);fs.unlinkSync(t);return sha(b);};
const h1=built('a'),h2=built('b'),hp=sha(fs.readFileSync(file));
check('two builds are byte-identical and match the page',h1===h2&&h1===hp,{a:h1,b:h2,page:hp});
const grow=fs.statSync(file).size-fs.statSync(baseFile).size;
check('page grows by code only (under 8 KB)',grow>0&&grow<8192,{bytes:grow});

const o='function drawMini(){';
const api=`window.__t={get world(){return world},
// one plain render (no AO pass), loop stopped, traffic and people hidden
setup(L){window.requestAnimationFrame=()=>0;perfLevel(L);tod=13;weather.kind='clear';weather.amt=weather.want=0;for(let i=0;i<40;i++)updateEnv(.05);
  for(const c of world.cars)c.g.visible=false;for(const m of pedMesh)m.visible=false;},
look(f,t){camera.position.set(...f);camera.lookAt(...t);camera.updateMatrixWorld();perfT=0;perfTick(.016);},
gy:(x,z)=>GY(x,z),
// centre pixel of one plain render from f towards t
shot(f,t){this.look(f,t);renderer.render(scene,camera);const gl=renderer.getContext(),p=new Uint8Array(4);gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);return [...p];},
progs(){const ms=[];worldGroup.traverse(o=>{if(o.isMesh&&o.geometry.attributes.sty&&o.geometry.attributes.tex)ms.push(o);});
  const gl=renderer.getContext();return ms.map(m=>{const pr=renderer.properties.get(m.material).currentProgram;if(!pr)return 'none';
    const s=gl.getAttachedShaders(pr.program).map(x=>gl.getShaderSource(x)).join('');return /hsLev\(\)/.test(s)&&/vHm/.test(s)?'ok':'missing';});},
// styled wall quads of the merged mesh near the start (two-level triangles), as [foot point, outward normal, wall height]
walls(n){const all=worldGroup.children.filter(o=>o.geometry&&o.geometry.attributes.tex);if(all.some(o=>o.isBatchedMesh))return [];const m=all[0],g=m.geometry,P=g.attributes.position.array,N=g.attributes.normal.array,S=g.attributes.sty.array,out=[];
  for(let v=0;v<P.length/3&&out.length<n;v+=3*97){const t=v-v%3;if(Math.abs(N[t*3+1])>.05||S[t]<0)continue;
    const y=[P[t*3+1],P[t*3+4],P[t*3+7]],lo=Math.min(...y),hi=Math.max(...y);if(hi-lo<2.6||new Set(y.map(q=>Math.round(q*100))).size!==2)continue;
    const cx=(P[t*3]+P[t*3+3]+P[t*3+6])/3,cz=(P[t*3+2]+P[t*3+5]+P[t*3+8])/3;out.push([cx,lo,cz,N[t*3],N[t*3+2],hi-lo]);}
  return out;},
// the building meshes: draw calls and triangles they add to one frame (all passes), their attributes and bytes, programs and textures
calls(){const keep=new Set();worldGroup.traverse(o=>{if(o.isMesh&&o.geometry.attributes.sty)keep.add(o);});
  const one=()=>{renderer.info.autoReset=false;renderer.info.reset();gfxRender();const r=[renderer.info.render.calls,renderer.info.render.triangles];renderer.info.autoReset=true;return r;};
  one();const w=one();for(const m of keep)m.visible=false;const wo=one();for(const m of keep)m.visible=true;const r={calls:w[0]-wo[0],tris:w[1]-wo[1]};
  const pr=new Set(),tx=new Set();let bytes=0;const at=[];for(const m of keep){pr.add(renderer.properties.get(m.material).currentProgram);for(const k in m.material)if(m.material[k]&&m.material[k].isTexture)tx.add(m.material[k]);
    for(const [k,a] of Object.entries(m.geometry.attributes)){at.push(k);bytes+=a.array.byteLength;}}
  return {...r,meshes:keep.size,programs:pr.size,textures:tx.size,attributes:at.sort().join(','),bytes};}};`;
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-gpu-rasterization','--allow-file-access-from-files']});
const errs=[];
async function load(f,name,patch,init={auto:false}){
  let h=fs.readFileSync(f,'utf8');if(h.split(o).length!==2)throw new Error('hook');h=h.replace(o,api+o);if(patch)h=patch(h);
  const tmp=dir+'_hs_'+name+'.html';fs.writeFileSync(tmp,h);
  const p=await b.newPage({viewport:{width:800,height:600},deviceScaleFactor:1});
  p.on('pageerror',e=>errs.push(name+': '+(e.stack||e.message).slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(name+': '+m.text().slice(0,300))});
  await p.addInitScript(i=>{window.__GFX={auto:false};if(i.slim===false)window.__SLIM=false;},init);
  await p.goto('file://'+tmp);await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&document.getElementById('loader').hidden&&(typeof TEX==='undefined'||TEX.loaded),null,{timeout:300000});
  await p.waitForTimeout(2000);fs.unlinkSync(tmp);return p;
}
const pa=await load(baseFile,'base'),pb=await load(file,'new');

// the shader is in, and costs no mesh, texture, program or draw call
const st=await pb.evaluate(()=>__t.progs());
check('every building mesh (merged and kit) draws with the houseshade shader',st.length>=1&&st.every(s=>s==='ok'),st);
const cnt=async p=>{await p.evaluate(()=>__t.setup(0));return p.evaluate(()=>{__t.look([-121.5,__t.gy(-121.5,-87.2)+1.7,-87.2],[-90,__t.gy(-90,-65)+3,-65]);return __t.calls();});};
const ca=await cnt(pa),cb=await cnt(pb);
check('buildings: same draw calls, triangles, meshes, programs, textures, attributes and bytes as the base',Object.keys(ca).every(k=>ca[k]===cb[k]),{base:ca,page:cb});

// the moment decode on the real GPU: a debug copy writes height above the foot, depth below the top and wall height as colour
const dbg=await load(file,'dbg',h=>h.replace("if(sh.vertexShader.includes('vHm'))return;","if(sh.vertexShader.includes('vHm'))return;sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\\ngl_FragColor=vec4(hsA/8.,hsB/8.,hsD/16.,1.);');"));
await dbg.evaluate(()=>__t.setup(5));
let W=await dbg.evaluate(()=>__t.walls(400));
// the slim step drops the CPU copies of the chunked mesh: take the sample walls from a copy that keeps the single mesh
if(!W.length){const s=await load(file,'walls',null,{slim:false});W=await s.evaluate(()=>__t.walls(400));await s.close();}
let n=0,bad=[],worst=0; // the debug colour saturates at 8 m, so longer distances are not compared
for(const [x,y,z,nx,nz,H] of W){for(const k of [.35,.6]){
  const r=await dbg.evaluate(([x,y,z,nx,nz,hh])=>__t.shot([x+nx*7,y+hh,z+nz*7],[x,y+hh,z]),[x,y,z,nx,nz,H*k]);
  const hA=r[0]/255*8,hB=r[1]/255*8,D=r[2]/255*16;if(Math.abs(D-H)>.15)continue; // something else in front
  n++;const e=Math.max(H*k<7.5?Math.abs(hA-H*k):0,H*(1-k)<7.5?Math.abs(hB-H*(1-k)):0);worst=Math.max(worst,e);if(e>.08)bad.push([+x.toFixed(1),+z.toFixed(1),+(H*k).toFixed(2),+hA.toFixed(2)]);}}
check('decoded height above the wall foot and below its top match the geometry within 8 cm',n>=20&&bad.length<=n*.05,{walls:n,worstM:+worst.toFixed(3),bad:bad.slice(0,5)});
await dbg.close();

// contact shadow on at every quality level: 8 cm above the ground at the wall foot is darker than in the base, more so without GTAO
const foot=async(p,L)=>{await p.evaluate(L=>__t.setup(L),L);const r=[];
  for(const [x,y,z,nx,nz,H] of W.slice(0,80)){r.push(await p.evaluate(([x,y,z,nx,nz])=>{const s=[],gx=x+nx*.05,gz=z+nz*.05,g=Math.max(y,__t.gy(gx,gz));
    for(const hh of [.08]){const c=__t.shot([x+nx*5,g+1.6,z+nz*5],[x,g+hh,z]);s.push(c[0]+c[1]+c[2]);}return s;},[x,y,z,nx,nz]));}
  return r;};
const fr={};
for(const L of [0,5]){
  const a=await foot(pa,L),c=await foot(pb,L);let f=0,k=0;
  for(let i=0;i<a.length;i++){if(a[i][0]<30)continue;f+=c[i][0]/a[i][0];k++;}
  fr[L]=f/k;check(`level ${L}: wall foot darker than in the base`,k>=20&&fr[L]<(L?.88:.93),{walls:k,footRatio:+fr[L].toFixed(3)});
}
check('contact shadow stronger at level 5 (no GTAO) than at level 0',fr[5]<fr[0],{level0:+fr[0].toFixed(3),level5:+fr[5].toFixed(3)});
check('no page or console errors',errs.length===0,errs.slice(0,5));
await b.close();
console.log(fails?`${fails} FAILED`:'ALL PASS');process.exit(fails?1:0);
