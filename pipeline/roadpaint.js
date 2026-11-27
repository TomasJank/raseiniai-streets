// ---------- roadpaint: marking lines as continuous strips, dashes box-filtered in the fragment shader ----------
// ribbon(MK) lands here: one strip per line with (metres along, period, duty); strips under 1.5 px are widened in the vertex shader and faded by 1/widen
const MKP={res:{value:new THREE.Vector2(1280,720)},pos:[],col:[],paint:[],side:[],cr:[],idx:[]};
function markStrip(A,pts,w,y,c,period=1,duty=1){
  const q=[pts[0]];for(const p of pts)if(Math.hypot(p[0]-q[q.length-1][0],p[1]-q[q.length-1][1])>=.01)q.push(p);
  if(q.length<2)return;
  const P=A.drape?densify(q,8):q,n=P.length,hw=w/2,closed=P[0][0]===P[n-1][0]&&P[0][1]===P[n-1][1],nr=[];
  for(let i=0;i<n-1;i++){const dx=P[i+1][0]-P[i][0],dz=P[i+1][1]-P[i][1],L=Math.hypot(dx,dz);nr.push([-dz/L,dx/L]);}
  const base=MKP.pos.length/3;let along=0;
  for(let i=0;i<n;i++){
    const a=nr[i>0?i-1:closed?n-2:0],b=nr[i<n-1?i:closed?0:n-2];
    let mx=a[0]+b[0],mz=a[1]+b[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;
    const k=hw/Math.max(.5,mx*b[0]+mz*b[1]),sx=mx*k,sz=mz*k,x=P[i][0],z=P[i][1],h=y+GY(x,z);
    if(i)along+=Math.hypot(x-P[i-1][0],z-P[i-1][1]);
    for(const s of[-1,1]){MKP.pos.push(x+sx*s,h,z+sz*s);MKP.col.push(c[0],c[1],c[2]);MKP.paint.push(along,period,duty);MKP.side.push(sx*s,sz*s);MKP.cr.push(s);}
    if(i<n-1){const v=base+i*2;MKP.idx.push(v,v+1,v+3,v,v+3,v+2);}
  }
}
function buildMarks(group){
  if(!MKP.pos.length)return;
  const g=new THREE.BufferGeometry(),f=(a,n)=>new THREE.Float32BufferAttribute(a,n);
  g.setAttribute('position',f(MKP.pos,3));g.setAttribute('color',f(MKP.col,3));g.setAttribute('paint',f(MKP.paint,3));g.setAttribute('side',f(MKP.side,2));g.setAttribute('cr',f(MKP.cr,1));
  const nor=new Float32Array(MKP.pos.length);for(let i=1;i<nor.length;i+=3)nor[i]=1;g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(MKP.idx),1));g.computeBoundingSphere();
  for(const k of['pos','col','paint','side','cr','idx'])MKP[k]=[];
  const m=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  m.customProgramCacheKey=()=>'roadpaint';
  m.onBeforeCompile=sh=>{
    grainShader(sh);sh.uniforms.uMkRes=MKP.res;
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 paint;attribute vec2 side;attribute float cr;uniform vec2 uMkRes;
varying float vMkT,vMkD,vMkC,vMkF;`).replace('#include <begin_vertex>',`#include <begin_vertex>
{vec3 sd=vec3(side.x,0.,side.y);mat4 vp=projectionMatrix*viewMatrix*modelMatrix;
vec4 ce=vp*vec4(transformed,1.),cc=vp*vec4(transformed-sd,1.);
float hp=length((ce.xy/ce.w-cc.xy/cc.w)*uMkRes*.5);
float wd=max(clamp(.75/max(hp,.001),1.,16.)*step(.05,min(ce.w,cc.w)),1.);
transformed+=sd*(wd-1.);vMkF=1./wd;vMkT=paint.x/paint.y;vMkD=paint.z;vMkC=cr;}`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying float vMkT,vMkD,vMkC,vMkF;
float mkOn(float x){return floor(x)*vMkD+clamp(fract(x),0.,vMkD);}`).replace('#include <color_fragment>',`#include <color_fragment>
{float ft=max(fwidth(vMkT),1e-4),cov=(mkOn(vMkT+ft*.5)-mkOn(vMkT-ft*.5))/ft;
float lat=clamp((1.-abs(vMkC))/max(fwidth(vMkC),1e-4)+.5,0.,1.);
diffuseColor.a*=clamp(cov,0.,1.)*lat*vMkF;}`);
  };
  const mesh=new THREE.Mesh(g,m);mesh.name='roadpaint';mesh.receiveShadow=true;mesh.renderOrder=-1;
  mesh.onBeforeRender=r=>r.getDrawingBufferSize(MKP.res.value);
  group.add(mesh);
}
