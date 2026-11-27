// ---------- groundtex: photo tiles on road, pavement, gravel and grass (add_groundtex.py) ----------
// GRTL (pipeline/groundtex/layers.json): one 512 px tile per layer of the embedded strip, mean 128, m = metres across. grainShader's meshes
// (roads, pavements, yards, green sheets, the ground plane) pick a layer from their vertex colour and multiply it in, so the colour is unchanged.
const GRT={u:{value:null},loaded:false};
function grtArray(data,w,d){
  const t=new THREE.DataArrayTexture(data,w,w,d);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t;
}
GRT.u.value=grtArray(new Uint8Array(GRTL.length*4).fill(128),1,GRTL.length);
{const im=new Image();im.src=ASSETS.src('groundtex_atlas','image/webp');
  im.decode().then(()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
    const old=GRT.u.value;GRT.u.value=grtArray(new Uint8Array(g.getImageData(0,0,c.width,c.height).data.buffer),c.width,c.height/c.width);old.dispose();c.width=0;GRT.loaded=true;});}
{const gs=grainShader;grainShader=function(sh){
  gs(sh);sh.uniforms.uGRT=GRT.u;
  const rep=(k,a,b)=>{if(!sh[k].includes(a))throw new Error('groundtex: shader anchor missing: '+a);sh[k]=sh[k].replace(a,b);};
  const M=n=>GRTL.find(l=>l.n===n).m.toFixed(2);
  // class from the colour: white markings none, green grass, warm gravel and soil, the two paving colours cobbles, light grey pavers, dark grey asphalt
  rep('fragmentShader','void main() {',`uniform mediump sampler2DArray uGRT;
const mat2 gR=mat2(.8,.6,-.6,.8);
vec3 gTex(vec2 p,vec3 c){
  float L=dot(c,vec3(.3,.59,.11)),mx=max(max(c.r,c.g),c.b),sp=mx-min(min(c.r,c.g),c.b);
  float k=(1.-smoothstep(.62,.78,L))*(1.-smoothstep(45.,130.,distance(p,cameraPosition.xz)));
  if(k<.01)return vec3(1.);
  float cob=step(distance(c,vec3(.48,.4,.37)),.025)+step(distance(c,vec3(.56,.52,.49)),.025);
  float s=step(-.006,c.g-max(c.r,c.b))*step(.05,sp)>.5?5.:cob>.5?3.:c.r-c.b>.07?4.:L<.49?0.:2.;
  float m=s<.5?${M('asphalt')}:s<2.5?${M('pavers')}:s<3.5?${M('cobbles')}:s<4.5?${M('gravel')}:${M('grass')};
  vec2 q=p/m,dq=dFdx(q),dr=dFdy(q);
  vec3 t=textureGrad(uGRT,vec3(q,s),dq,dr).rgb*1.9922;
  #ifndef GRT_ONE
  vec2 q2=gR*q/1.7+17.3;
  t=mix(t,textureGrad(uGRT,vec3(q2,s),gR*dq/1.7,gR*dr/1.7).rgb*1.9922,smoothstep(.35,.65,gn(p*.04)));
  if(s<.5){t=mix(vec3(1.),t,.5);
    t*=mix(vec3(1.),vec3(.85)*textureGrad(uGRT,vec3(gR*q*.8+5.1,1.),gR*dq*.8,gR*dr*.8).rgb*1.9922,smoothstep(.5,.72,gn(p*.021+9.)));
    t*=mix(vec3(1.),textureGrad(uGRT,vec3(gR*q*1.3+2.7,6.),gR*dq*1.3,gR*dr*1.3).rgb*1.9922,.6*smoothstep(.74,.86,gn(p*.017+3.)));}
  #endif
  return mix(vec3(1.),t,k*(1.-clamp(uWet*.3+uSnow,0.,1.)));
}
void main() {`);
  rep('fragmentShader','{float sat=max(max(diffuseColor.r','diffuseColor.rgb*=gTex(vWXZ,diffuseColor.rgb);\n{float sat=max(max(diffuseColor.r');
  if(PHONE)sh.fragmentShader='#define GRT_ONE\n'+sh.fragmentShader;
};}
