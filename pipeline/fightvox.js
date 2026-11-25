// ---------- fightvox: people cry out when they are hit (CC0 pain clips in rasHurt, add_fightvox.py) ----------
// one voice recorded; men are pitched down, women up, children further up, and everyone keeps voiceFor's own pitch
const FV={buf:null,last:new Map()};
function fvInit(){
  if(FV.buf||!AC)return;const el=document.getElementById('rasHurt');if(!el)return;FV.buf=[];
  for(const v of JSON.parse(el.textContent)){const s=atob(v),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
    AC.decodeAudioData(a.buffer).then(b=>FV.buf.push(b),()=>{});}}
function fvRate(p){const {male,rate}=voiceFor(p,[0,0,1]);return(male?.86:1.2)*rate;}
function fvCry(who,x,z,rate,vol){
  fvInit();if(!FV.buf||!FV.buf.length)return;
  const t=AC.currentTime;if(t-(FV.last.get(who)??-9)<.35)return;
  const out=soundAt(x,z,40,vol);if(!out)return;FV.last.set(who,t);
  const s=AC.createBufferSource();s.buffer=FV.buf[Math.floor(Math.random()*FV.buf.length)];
  s.playbackRate.value=rate*(1+(Math.random()-.5)*.08);s.connect(out);s.start(t);}
// every landed blow: a recorded punch impact under the synth thud (heavy for crosses, kicks and bouncers, medium for jabs) and
// a short additive star flash at the point of contact (Kenney Impact Sounds and Particle Pack, CC0, in rasHit)
const FH={snd:null,pool:[],i:0};
function fhInit(){
  if(FH.snd||!AC)return;const el=document.getElementById('rasHit');if(!el)return;const D=JSON.parse(el.textContent);FH.snd={heavy:[],medium:[]};
  for(const w of['heavy','medium'])for(const v of D[w]){const s=atob(v),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
    AC.decodeAudioData(a.buffer).then(b=>FH.snd[w].push(b),()=>{});}}
function fhSprites(){
  if(FH.pool.length)return;const el=document.getElementById('rasHit');if(!el)return;
  const img=new Image(),tex=new THREE.Texture(img);img.onload=()=>{tex.needsUpdate=true;};img.src='data:image/png;base64,'+JSON.parse(el.textContent).spark;
  for(let i=0;i<6;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xfff0c8,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
    s.visible=false;s.userData.t=1;scene.add(s);FH.pool.push(s);}}
function fhHit(x,z,y,heavy){
  fhInit();const B=FH.snd&&FH.snd[heavy?'heavy':'medium'];
  if(B&&B.length){const out=soundAt(x,z,40,heavy?1:.8);if(out){const s=AC.createBufferSource();s.buffer=B[Math.random()*B.length|0];s.playbackRate.value=.92+Math.random()*.16;s.connect(out);s.start();}}
  fhSprites();const sp=FH.pool[FH.i++%FH.pool.length];if(!sp)return;
  sp.position.set(x,GY(x,z)+y,z);sp.material.rotation=Math.random()*TAU;sp.userData.t=0;sp.userData.s=heavy?.9:.6;sp.visible=!REDUCED;}
function fhTick(dt){for(const s of FH.pool){if(!s.visible)continue;const t=s.userData.t+=dt,k=t/.14;if(k>=1){s.visible=false;continue;}
  s.scale.setScalar(s.userData.s*(.5+k));s.material.opacity=1-k*k;}}
{const dm0=dmgPed,hp0=hurtPlayer0,hb0=hitBouncer,uf0=updateFight;
  dmgPed=function(V,d,fx,fz,...a){dm0(V,d,fx,fz,...a);fvCry(V,V.x,V.z,fvRate(V),d&&d.dmg>1?1:.75);
    fhHit(V.x-(fx||0)*.3,V.z-(fz||0)*.3,1.45,!!d&&(d.dmg>1||d.kb>=.8));};
  hurtPlayer0=function(){hp0();fvCry(player,player.x,player.z,.88,.9);fhHit(player.x+Math.sin(player.h)*.25,player.z+Math.cos(player.h)*.25,1.45,false);};
  hitBouncer=function(F,...a){const r=hb0(F,...a);fhHit(F.x,F.z,1.6,true);return r;};
  // the sprites are made before the first blow: the spark image decodes asynchronously and the first flash would be blank
  updateFight=function(dt){uf0(dt);fhSprites();fhTick(dt);};}
