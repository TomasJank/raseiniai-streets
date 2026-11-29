// ---------- interiors: fake rooms behind the building windows and the shop fronts (add_interiors.py) ----------
// Interior mapping: the view ray enters a box room behind each window cell (one bay x one storey of the facade atlas) and
// takes the colour of the wall, floor or ceiling it hits; net curtains, drapes and blinds sit on a plane 6 cm behind the
// glass. The tangent frame comes from screen derivatives of the view position and the facade uv, as WIN_GLSL does.
// Close up the full room; from about 0.08 m per pixel it fades to the window's mean colour (no twinkle), past 100-120 m
// to the old glass. Night: the room is lit when look2's lkWin says so, with its tint. Off on phones and at perf level >= 3.
const IN_ON=!PHONE&&!!(typeof LK!=='undefined'&&LK.tone)&&window.__INT!==false;
const IN_U={inQ:{get value(){return typeof PERF!=='undefined'&&PERF.level>=3?0:1;}}};
const IN_GLSL=`
uniform float inQ;float inF=0.;
float inK(float h,float k){return fract(h*k+.37*k);}
vec3 inWall(float h){float k=inK(h,3.17);
  return k<.22?vec3(.72,.78,.62):k<.42?vec3(.84,.76,.62):k<.6?vec3(.87,.84,.74):k<.74?vec3(.68,.75,.82):k<.88?vec3(.86,.74,.68):vec3(.88,.82,.58);}
vec3 inDrape(float h){float k=inK(h,6.13);return k<.3?vec3(.55,.2,.16):k<.5?vec3(.35,.45,.3):k<.7?vec3(.62,.48,.3):k<.85?vec3(.3,.36,.55):vec3(.78,.7,.52);}
// curtain type: 0 none, 1 net (tiulis) alone, 2 net with side drapes, 3 drawn heavy curtain, 4 roller blind
float inCt(float h){float k=inK(h,5.31);return k<.12?0.:k<.42?1.:k<.8?2.:k<.9?3.:4.;}
vec4 inCurtMean(float h){float t=inCt(h);
  return t<.5?vec4(0.):t<1.5?vec4(.93,.93,.9,.4):t<2.5?vec4(mix(vec3(.93,.93,.9),inDrape(h),.4),.6):t<3.5?vec4(inDrape(h),1.):vec4(.86,.82,.72,.5);}
vec4 inCurt(vec2 q,vec2 s,float h,float fd){
  float t=inCt(h),x=abs(q.x/s.x-.5),y=q.y/s.y;
  if(t<.5)return vec4(0.);
  if(t>3.5)return vec4(vec3(.86,.82,.72)*(1.-.08*fd*step(.5,fract(q.y*14.))),step(.78-.45*inK(h,2.9),y));
  if(t>2.5)return vec4(inDrape(h)*(.82+.18*(.4+.6*fd)*sin(q.x*21.)),1.);
  if(t>1.5&&x>.12+.1*inK(h,4.4))return vec4(inDrape(h)*(.84+.16*sin(q.x*26.)),1.);
  return vec4(.93,.93,.9,.4+fd*(.14*sin(q.x*38.)+.05*sin(q.x*150.+3.*sin(q.y*40.))*sin(q.y*150.)));}
// o: ray start on the glass in metres (x along the wall, y up from the floor, z out of the wall), r: ray, s: room size
vec3 inRoom(vec3 o,vec3 r,vec3 s,float h,float fd,out float lw){
  vec3 ir=1./(abs(r)+1e-5);float tx=(r.x>0.?s.x-o.x:o.x)*ir.x,ty=(r.y>0.?s.y-o.y:o.y)*ir.y,tz=(s.z+o.z)*ir.z,t=min(min(tx,ty),tz);
  vec3 p=o+r*t,L=vec3(s.x*.5,s.y-.35,-s.z*.45),w=inWall(h),c;float dd=length(p-L);lw=.3+1.3/(1.+dd*dd*.3);
  if(t==ty){
    if(r.y<0.){float k=inK(h,13.7);
      c=k<.45?vec3(.5,.33,.2)*(1.-.2*fd*step(.9,fract(p.x/.13))):k<.8?vec3(.63,.52,.38)*(1.-.1*fd*step(.5,fract(p.x/.5+.5*step(.5,fract(p.z/.5))))):vec3(.55,.17,.14);}
    else{float l=smoothstep(.24,.17,length(p.xz-L.xz));c=mix(vec3(.93,.92,.89),vec3(1.,.95,.82),l);lw+=2.*l;}
  }else{
    bool sd=t==tx;vec2 q=sd?vec2(-p.z,p.y):p.xy;float a=sd?s.z:s.x,m=abs(q.x/a-.5),k=inK(h,7.43);
    c=w*(sd?.85:1.)*(1.-.05*fd*step(.5,fract(q.x*3.3)));
    if(!sd){
      if(k<.3&&m<.36&&q.y<2.05){c=vec3(.34,.21,.13)*(1.-.25*step(.48,fract(q.x*1.6)));if(q.y>1.15&&q.y<1.7)c=vec3(.55,.5,.42);}
      else if(k<.5&&m<.28&&q.y>.95&&q.y<2.25)c=(m>.25||q.y<1.02||q.y>2.18?vec3(.82,.7,.4):vec3(.56,.15,.12))*(1.-.15*fd*step(.5,fract(q.x*6.+step(.5,fract(q.y*6.))*.5)));
      else if(k<.75&&abs(q.x/a-.38)<.1&&abs(q.y-1.65)<.25)c=abs(q.x/a-.38)>.085||abs(q.y-1.65)>.21?vec3(.45,.32,.15):vec3(.36,.5,.42);}
    else if(k>.85&&p.x<.1&&abs(q.x-s.z*.5)<.9&&q.y>.9&&q.y<2.2)c=vec3(.5,.14,.12);
    if(q.y<.08)c=vec3(.38,.27,.18);}
  return c*mix(1.,.6,clamp(-p.z/s.z,0.,1.));}
// shop: shelving on the walls (0.55 m pitch, goods blocks), tiled floor, strip lights, a counter 1.1 m in on some bays
vec3 inShop(vec3 o,vec3 r,vec3 s,float h,float fd,out float lw){
  vec3 ir=1./(abs(r)+1e-5);float tx=(r.x>0.?s.x-o.x:o.x)*ir.x,ty=(r.y>0.?s.y-o.y:o.y)*ir.y,tz=(s.z+o.z)*ir.z,t=min(min(tx,ty),tz),tc=(1.1+o.z)*ir.z;
  vec3 pc=o+r*tc,c;lw=1.;
  if(tc<t&&pc.y<.95&&lkH(vec2(floor(pc.x/3.),h*7.))<.45)return(inK(h,3.7)<.5?vec3(.55,.36,.22):vec3(.82,.82,.8))*(pc.y>.88?1.15:.85);
  vec3 p=o+r*t;
  if(t==ty){
    if(r.y<0.)c=vec3(.72,.71,.68)*(1.-.12*fd*max(step(.94,fract(p.x/.5)),step(.94,fract(p.z/.5))));
    else{float l=smoothstep(.1,.05,abs(fract(p.z/1.3)-.5));c=mix(vec3(.9),vec3(1.),l);lw+=2.5*l;}
  }else{
    float u=t==tx?-p.z:p.x;c=vec3(.88,.88,.86);
    if(p.y>.12&&p.y<2.3){float k=floor((p.y-.12)/.55),yy=fract((p.y-.12)/.55),g=lkH(vec2(floor(u/.32+k*.37),k+h*13.));
      vec3 gc=g<.2?vec3(.78,.25,.2):g<.4?vec3(.88,.76,.3):g<.55?vec3(.3,.45,.72):g<.7?vec3(.32,.56,.35):g<.85?vec3(.9,.9,.86):vec3(.84,.52,.24);
      bool gap=fract(u/.32+k*.37)>.93;
      c=yy<.06?vec3(.75,.75,.73):!gap&&yy<.45+.35*fract(g*5.)&&g>.08?mix(vec3(.62,.56,.44),gc*(.75+.25*fract(g*7.)),.35+.65*fd):c*.62;}
    else if(p.y<=.12)c=vec3(.3);}
  return c*mix(1.,.75,clamp(-p.z/s.z,0.,1.));}
vec3 inSkyR(vec3 rd){return mix(lkSky(normalize(vec3(rd.x,.05,rd.z)))*.3,lkSky(rd),smoothstep(-.05,.12,rd.y));}
`;
if(IN_ON){
  const hs1=hsShader;
  hsShader=function(sh){
    if(sh.fragmentShader.includes('inRoom('))return;
    hs1(sh);Object.assign(sh.uniforms,IN_U);
    const rep=(a,b)=>{if(sh.fragmentShader.split(a).length!==2)throw new Error('interiors: shader anchor missing: '+a);sh.fragmentShader=sh.fragmentShader.replace(a,b);};
    rep('float gM=0.;','float gM=0.;'+IN_GLSL);
    rep('hsG=tx.a*smoothstep(.01,.08,tx.b-tx.r);vec2 hgx=dFdx(vMapUv)*sc,hgy=dFdy(vMapUv)*sc;',`$&
      vec3 inPx=dFdx(vViewPosition),inPy=dFdy(vViewPosition);vec2 inQx=dFdx(vMapUv),inQy=dFdy(vMapUv);
      float inDt=inQx.x*inQy.y-inQx.y*inQy.x,inD=length(vViewPosition),inM=max(length(inPx),length(inPy));`);
    // ws 6 (industrial strip windows) and 7 (curtain wall) keep their glass; ws 2 on the ground floor is a shop window
    rep('diffuseColor.rgb=mix(diffuseColor.rgb,tx.rgb*vec3(.58,.64,.72)*(1.-.5*rv),hsG);}',`diffuseColor.rgb=mix(diffuseColor.rgb,tx.rgb*vec3(.58,.64,.72)*(1.-.5*rv),hsG);
        if(inQ>.5&&inD<120.&&(ws<5.5||(ws>10.5&&ws<13.5))&&abs(inDt)>1e-14){
          vec3 Pu=(inPy*inQx.y-inPx*inQy.y)/inDt,Pv=(inPx*inQy.x-inPy*inQx.x)/inDt;float W=length(Pu),H=length(Pv);
          if(W<9.&&H<9.){
            vec2 ci=floor(vMapUv)+floor(vColor.rg*16.)*7.;float hw=fract(sin(dot(ci,vec2(12.9898,78.233)))*43758.5453),hr=lkH(ci*1.37+.71);
            bool shop=abs(ws-2.)<.5&&vMapUv.y<1.;
            vec3 N=normalize(cross(Pu,Pv));if(dot(N,vViewPosition)<0.)N=-N;
            vec3 d=normalize(-vViewPosition),r=vec3(dot(d,Pu)/W,dot(d,Pv)/H,min(dot(d,N),-.02));
            // small cells (kit window quads) sit in a room of normal size
            vec3 s=vec3(max(W,3.),max(H,2.7),0.);s.z=shop?2.2:min(1.5*s.y,5.);
            vec3 o=vec3(f.x*W+(s.x-W)*.5,f.y*H+(s.y-H)*.35,0.);
            float cf=1.-smoothstep(.08,.2,inM),fd=1.-smoothstep(.012,.035,inM);
            vec4 cm=shop?vec4(0.):inCurtMean(hr);vec3 wm=shop?vec3(.68,.62,.5):inWall(hr)*.8;
            vec3 alb=mix(wm*.5,cm.rgb*.6,cm.a),em=mix(wm*.95,cm.rgb*.75,cm.a);
            if(cf>0.){float lw;vec3 rc=shop?inShop(o,r,s,hr,fd,lw):inRoom(o,r,s,hr,fd,lw);vec4 cu=shop?vec4(0.):inCurt(o.xy+r.xy*(.06/-r.z),s.xy,hr,fd);
              alb=mix(alb,mix(rc*.5,cu.rgb*.6,cu.a),cf);em=mix(em,mix(rc*lw,cu.rgb*.75,cu.a),cf);}
            inF=(1.-smoothstep(100.,120.,inD))*hsG;
            diffuseColor.rgb=mix(diffuseColor.rgb,alb,inF);
            totalEmissiveRadiance=mix(totalEmissiveRadiance,lkWin(hw)*uNight*em*1.7+(shop?(1.-uNight)*.3*em:vec3(0.)),inF);}}}`);
    // glass: Fresnel against the sky of the hour instead of the fixed painted sky
    rep('outgoingLight=mix(outgoingLight,lk2(sk),gM*fr);',
      'outgoingLight=mix(outgoingLight,lk2(sk),gM*fr*(1.-inF));outgoingLight=mix(outgoingLight,inSkyR(rd),inF*(pow(1.-abs(dot(vd,nn)),2.)*.65+.1));');
  };
  const fd1=fdMat;
  fdMat=function(glow){const m=fd1(glow);if(!glow)return m;const o=m.onBeforeCompile;
    m.onBeforeCompile=sh=>{o(sh);Object.assign(sh.uniforms,IN_U);
      const rep=(k,a,b)=>{if(sh[k].split(a).length!==2)throw new Error('interiors: shader anchor missing: '+a);sh[k]=sh[k].replace(a,b);};
      rep('vertexShader','#include <common>','#include <common>\nvarying vec3 vInP,vInD;varying float vInL,vInN;');
      rep('vertexShader','#include <begin_vertex>',`#include <begin_vertex>
{mat3 R=mat3(modelMatrix)*mat3(instanceMatrix);vec3 ax=normalize(R[0]),ay=normalize(R[1]),az=normalize(R[2]),wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
  vInL=length(instanceMatrix[0].xyz);vInP=vec3((position.x+.5)*vInL,position.y,position.z);vInD=vec3(dot(wp,ax),dot(wp,ay),dot(wp,az));vInN=normal.z;}`);
      rep('fragmentShader','#include <common>','#include <common>\nvarying vec3 vInP,vInD;varying float vInL,vInN;'+IN_GLSL);
      rep('fragmentShader','totalEmissiveRadiance+=lkWin(lkH(vLkI.xy*.37+floor(vLkI.z/3.)))*uNight*.8*step(.15,vColor.b-vColor.r);',
        `{float gl=step(.15,vColor.b-vColor.r),inM=max(fwidth(vInP.x),fwidth(vInP.y)),inD=length(vViewPosition);vec3 we=lkWin(lkH(vLkI.xy*.37))*uNight;
  totalEmissiveRadiance+=we*.8*gl;
  if(inQ>.5&&gl>.5&&vInN>.5&&inD<120.){
    float hr=lkH(vLkI.xy*.53+.3),cf=1.-smoothstep(.08,.2,inM),fd=1.-smoothstep(.012,.035,inM);
    vec3 r=normalize(vInD);r.z=min(r.z,-.02);vec3 alb=vec3(.68,.62,.5)*.42,em=vec3(.68,.62,.5);
    if(cf>0.){float lw;vec3 rc=inShop(vec3(vInP.xy,0.),r,vec3(vInL,2.9,2.4),hr,fd,lw);alb=mix(alb,rc*.42,cf);em=mix(em,rc*lw,cf);}
    inF=1.-smoothstep(100.,120.,inD);
    diffuseColor.rgb=mix(diffuseColor.rgb,alb,inF);
    totalEmissiveRadiance=mix(totalEmissiveRadiance,we*1.4*em+(1.-uNight)*.3*em,inF);}}`);
      rep('fragmentShader','#include <opaque_fragment>',`if(inF>0.){vec3 vv=normalize(vViewPosition),rd=(vec4(reflect(-vv,normal),0.)*viewMatrix).xyz;
  outgoingLight=mix(outgoingLight,inSkyR(rd),inF*(pow(1.-abs(dot(vv,normal)),2.)*.65+.1));}
#include <opaque_fragment>`);};
    return m;};
}
