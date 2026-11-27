// interiors checks (rooms behind windows, shop interiors, distance fade, cost): node test_interiors.mjs page.html [W H]
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/Users/tomasjankauskas/Desktop/Projects/career-ops/');
const {chromium}=require('playwright');
const [file,W='1280',H='720']=process.argv.slice(2);
const dir=new URL('.',import.meta.url).pathname;
let h=fs.readFileSync(file,'utf8');const o='function drawMini(){';
if(h.split(o).length!==2)throw new Error('hook');
const api=`window.__t={get world(){return world},get S(){return gfxState},get LKU(){return LKU},get renderer(){return renderer},perfLevel,
  on(v){Object.defineProperty(IN_U.inQ,'value',{configurable:true,get(){return v?(PERF.level>=3?0:1):0;}});},
  inQ(){return IN_U.inQ.value},draw(){gfxRender();},
  view(c,t,hr,dx=0){tod=hr;weather.kind='clear';weather.amt=weather.want=0;weather.force=1e9;
    for(const q of world.cars)q.g.visible=false;for(const m of pedMesh)m.visible=false;
    sun.target.position.set(t[0],GY(t[0],t[1])+t[2],t[1]);sun.target.updateMatrixWorld();for(let i=0;i<40;i++)updateEnv(.05);
    camera.position.set(c[0]+dx,GY(c[0],c[1])+c[2],c[1]);camera.lookAt(t[0]+dx,GY(t[0],t[1])+t[2],t[1]);camera.updateMatrixWorld();perfT=0;perfTick(.016);for(let i=0;i<3;i++)gfxRender();},
  shop(hr){const s=world.fxSample.shop,nx=Math.sin(s.yaw),nz=Math.cos(s.yaw),sx=Math.cos(s.yaw),sz=-Math.sin(s.yaw);
    this.view([s.x+nx*6+sx*3,s.z+nz*6+sz*3,1.6],[s.x-sx,s.z-sz,1.4],hr);},
  px(){const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,d=new Uint8Array(w*h*4);gfxRender();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d);return d;},
  frag(){const gl=renderer.getContext(),out=[];for(const p of renderer.info.programs){const sh=gl.getAttachedShaders(p.program)||[];
    for(const s of sh)if(gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER)out.push(gl.getShaderSource(s));}return out;}};`;
fs.writeFileSync(dir+'_interiors.html',h.replace(o,api+o));
const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:+W,height:+H}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.addInitScript('window.__GFX={level:0}');
await p.goto('file://'+dir+'_interiors.html',{timeout:300000});
await p.waitForFunction(()=>window.__t&&__t.world&&__t.world.cars.length&&__t.S.comp&&__t.S.sky,null,{timeout:300000});await p.waitForTimeout(3000);
await p.keyboard.press('KeyH');await p.waitForTimeout(300);
await p.evaluate(()=>{const fx=-454.8,fz=-387.1;
  window.V={close:[[fx+.898*5-.44*1.5,fz+.44*5+.898*1.5,1.6],[fx+.44,fz-.898,2.2]],flats:[[fx+.898*14-.44*5,fz+.44*14+.898*5,1.7],[fx,fz,4]],
    far:[[fx+.898*50-.44*20,fz+.44*50+.898*20,1.7],[fx,fz,6]]};
  window.diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)n++;return n;};});
const fails=[];
const check=async(name,fn,a)=>{let r;try{r=await p.evaluate(fn,a);}catch(e){r={ok:false,err:e.message.split('\n')[0]};}console.log(name,JSON.stringify(r));if(!r||!r.ok)fails.push(name);};

await check('shadersPatched',()=>{__t.view(...V.flats,13);__t.shop(13);const F=__t.frag();
  const bld=F.filter(s=>s.includes('hsLev')),shop=F.filter(s=>s.includes('vLkI'));
  const k={bld:bld.length,bldRoom:bld.every(s=>s.includes('inRoom(o,r,s,hr,fd,lw)')),shop:shop.length,shopRoom:shop.every(s=>s.includes('inShop(vec3(vInP.xy')),
    fresnel:bld.every(s=>s.includes('pow(1.-abs(dot(vd,nn)),2.)*.65+.1'))};
  return{ok:k.bld>0&&k.bldRoom&&k.shop>0&&k.shopRoom&&k.fresnel,...k};});
await check('roomsCloseUp',()=>{const r={};for(const hr of [13,21.5]){__t.on(1);__t.view(...V.close,hr);const a=__t.px();__t.on(0);r[hr]=diff(a,__t.px());}__t.on(1);
  return{ok:r[13]>3000&&r[21.5]>3000,changedPx:r};});
await check('shopInterior',()=>{__t.on(1);__t.shop(13);const a=__t.px();__t.on(0);const n=diff(a,__t.px());__t.on(1);return{ok:n>5000,changedPx:n};});
await check('litFollowsShare',()=>{__t.on(1);__t.view(...V.flats,21.5);const U=__t.LKU.p,c=[];
  for(const v of [0,.9]){U.x=v;const d=__t.px();let w=0;for(let i=0;i<d.length;i+=4)if(d[i]>180&&d[i]-d[i+2]>50)w++;c.push(w);}
  const n=__t.renderer.getContext().drawingBufferWidth*__t.renderer.getContext().drawingBufferHeight;return{ok:c[0]<n*3e-4&&c[1]>n*5e-3,warm:c};});
// at 50 m a 3 cm sideways step must not change the window pixels more than it does with the old flat glass
await check('noTwinkle50m',()=>{__t.on(1);__t.view(...V.far,13);const A=__t.px();__t.on(0);const B=__t.px();const m=[];
  for(let i=0;i<A.length;i+=4)if(Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2])>8)m.push(i);
  const r={win:m.length};for(const on of [0,1]){__t.on(on);let s=0;__t.view(...V.far,13);let a=__t.px();
    for(let k=1;k<=6;k++){__t.view(...V.far,13,k*.03);const b=__t.px();for(const i of m)s+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);a=b;}
    r[on?'on':'off']=+(s/6/m.length).toFixed(2);}
  __t.on(1);return{ok:m.length>500&&r.on<r.off*1.3+1,...r};});
await check('offAtLevel3',()=>{__t.on(1);__t.perfLevel(3);const a=__t.inQ();__t.perfLevel(0);const b=__t.inQ();return{ok:a===0&&b===1,level3:a,level0:b};});
// GPU time: 10 frames per sync, interleaved on/off in one page
for(const v of ['flats','close'])await check('renderMs_'+v,v=>{__t.on(1);__t.view(...V[v],13);const gl=__t.renderer.getContext(),px=new Uint8Array(4),T={on:[],off:[]};
  for(let k=0;k<30;k++)for(const on of [1,0]){__t.on(on);__t.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
    const a=performance.now();for(let i=0;i<10;i++)__t.draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);T[on?'on':'off'].push((performance.now()-a)/10);}
  __t.on(1);const med=x=>{x.sort((a,b)=>a-b);return +x[x.length>>1].toFixed(2);},on=med(T.on),off=med(T.off);
  return{ok:on<40&&on-off<1.5,on,off,added:+(on-off).toFixed(2)};},v);

await p.waitForTimeout(300);
if(errs.length){console.log('errors',JSON.stringify(errs.slice(0,5)));fails.push('pageErrors');}
console.log(fails.length?'FAIL '+fails.join(' '):'PASS');
await b.close();process.exit(fails.length?1:0);
