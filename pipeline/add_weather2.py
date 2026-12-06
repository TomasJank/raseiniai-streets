"""weather2: lying snow that builds up and melts, tyre ruts and footprints in a world-wrapped texture, rain rings on ponds
and wet paving (weather2.js).
usage: add_weather2.py page.html   (edits in place; run after add_water4.py and add_groundtex.py)
"""
import os, sys
path = sys.argv[1]
h = open(path, encoding='utf-8').read()
js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'weather2.js'), encoding='utf-8').read()


def rep(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:80])
    h = h.replace(a, b)


rep("sh.uniforms.uNight=ENV.night;sh.uniforms.uSnow=ENV.snow;", "sh.uniforms.uNight=ENV.night;sh.uniforms.uSnow=ENV.roof;")
# grass: the 48-point trail loop per blade becomes one read of the rut texture
rep("uTrail:{value:Array.from({length:GR_TR},()=>new THREE.Vector3())}};", "uTrk:W2T.u,uTrC:W2T.c};")
rep("uniform vec3 uTrail[${GR_TR}];", "uniform sampler2D uTrk;uniform vec2 uTrC;")
rep("for(int i=0;i<${GR_TR};i++){vec3 t=uTrail[i];h*=1.-.8*t.z*(1.-smoothstep(.35,.8,distance(wp,t.xy)));}",
    "{vec2 tq=abs(wp-uTrC);if(max(tq.x,tq.y)<63.)h*=1.-.8*texture2D(uTrk,wp/128.).r;}")
rep("""  const c=player.mode==='car'?player.car:null;
  if(c&&c.gnd===0&&Math.abs(c.speed)>1.5){const fx=Math.sin(c.h),fz=Math.cos(c.h);
    [-.75,.75].forEach((o,i)=>{const x=c.x-fx*1.25+fz*o,z=c.z-fz*1.25-fx*o,l=trailLast[i];
      if(!l||Math.hypot(x-l[0],z-l[1])>.6){trailLast[i]=[x,z];G.U.uTrail.value[trailI=(trailI+1)%GR_TR].set(x,z,1);}});}
  for(const v of G.U.uTrail.value)v.z=Math.max(0,v.z-dt/40);
""", "")
rep(",GR_TR=48;", ";")
rep("let grass=null,grassOn=true,trailLast=[null,null],trailI=0;", "let grass=null,grassOn=true;")
# the clock and the weather at PACE (weather2.js)
rep("tod=(tod+dt/40)%24;", "tod=(tod+dt/todSec(tod))%24;")
rep("weather.amt=clamp(weather.amt+Math.sign(weather.want-weather.amt)*dt/20,0,1);", "weather.amt=clamp(weather.amt+Math.sign(weather.want-weather.amt)*dt/60/PACE.ramp,0,1);")
rep("if(weather.want===0&&weather.amt===0)weather.kind='clear';", "if(weather.want===0&&weather.amt===0&&weather.kind!=='clear'){weather.kind='clear';weather.force=Math.max(weather.force||0,PACE.dry*60);}")
rep("  wxT+=dt;\n", "  wxT+=dt*PACE.wx;\n")
rep("weather.kind=kind;weather.want=clamp(p*1.3,.25,1);", "if(weather.kind==='clear')weather.force=PACE.wet*60;weather.kind=kind;weather.want=clamp(p*1.3,.25,1);")
rep("// ---------- boot ----------", js + "// ---------- boot ----------")
open(path, 'w', encoding='utf-8').write(h)
print('weather2 ok')
