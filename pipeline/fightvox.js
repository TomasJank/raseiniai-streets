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
{const dm0=dmgPed,hp0=hurtPlayer0;
  dmgPed=function(V,d,...a){dm0(V,d,...a);fvCry(V,V.x,V.z,fvRate(V),d&&d.dmg>1?1:.75);};
  hurtPlayer0=function(){hp0();fvCry(player,player.x,player.z,.88,.9);};}
