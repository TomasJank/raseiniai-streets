// ---------- housetypes: one local building type per footprint (research/housetypes, add_housetypes.py) replaces the 260-900 m2 coin flip ----------
// HTD "idx:code;..." codes: b block, B panel block, m midrise, r retail, p public, i industrial, o outbuilding, s/w/n house (soviet, wood, new).
// Only fixes the family (house, flats, shop, civic, hall, shed): the data cannot see wall material, so a building whose kind already
// matches keeps today's look. Photo-matched looks, kit houses, landmarks, tour-video facades, churches and bld2 classes are never touched.
const HT=new Map(HTD.split(';').map(e=>{const [i,c]=e.split(':');return['c'+i,c];}));
const HT_SIL=[[.84,.82,.76],[.80,.77,.70],[.86,.83,.72]],HT_RED=[[.62,.34,.24],[.58,.30,.22],[.66,.38,.27]],
  HT_PANEL=[[.78,.77,.74],[.89,.78,.65],[.74,.74,.72]],HT_SHOP=[[.90,.87,.80],[.86,.86,.84]],HT_WHITE=[[.93,.92,.89],[.90,.90,.88],[.92,.88,.80]];
// material family odds per type, fitted to the photo-matched looks (MIX in research/housetypes/classify.py)
const HT_MIX={b:{masonry:.45,panel:.3,plaster:.25},B:{panel:1},m:{plaster:.55,masonry:.2,shop:.15,wood:.1},
  s:{plaster:.43,masonry:.42,wood:.12,metal:.03},w:{plaster:.36,masonry:.3,wood:.26,metal:.08},n:{plaster:.6,masonry:.28,wood:.12},
  o:{metal:.42,wood:.26,masonry:.15,plaster:.1,shop:.07},r:{plaster:.5,shop:.25,masonry:.1,metal:.1,panel:.05},
  p:{plaster:.75,shop:.1,masonry:.15},i:{metal:.6,plaster:.3,wood:.05,panel:.05}};
const HT_KIND={b:'apartments',B:'apartments',m:'apartments',s:'house',w:'house',n:'house',o:'shed',r:'commercial',p:'civic',i:'industrial'};
const HT_H={b:15,B:15,m:7.5,s:4.6,w:3,n:4.4,o:2.6,r:4.5,p:9,i:5.5};
function htMat(c,fam,u){
  const yard=c==='o'||c==='i';
  if(fam==='masonry')return yard?[STY.brick,B2_BLOCK]:u<.6?[STY.silicate,HT_SIL]:[STY.brick,HT_RED];
  if(fam==='wood')return[STY.plank,yard?B2_BOARD:WOOD];
  if(fam==='metal')return[yard?STY.corrugated:STY.sheet,B2_METAL];
  if(fam==='shop')return[STY.shop,HT_SHOP];
  if(fam==='panel')return[STY.panel,HT_PANEL];
  return[STY.plaster,c==='p'?HT_WHITE:PASTEL];
}
function htLook(sp,w,pts,area){
  const c=HT.get(w.id),t=w.tags,id=w.id;
  if(!c||LOOK[id]||t.facade||sp.kind==='church'||typeof KIT!=='undefined'&&KIT[id]||typeof BLD2!=='undefined'&&BLD2.has(id)&&BLD2.get(id).c!=='r')return sp;
  const kind=HT_KIND[c];if(sp.kind===kind)return sp;
  let u=hash(id+'ht'),fam='plaster';for(const [f,p] of Object.entries(HT_MIX[c])){if(u<p){fam=f;break;}u-=p;}
  const [sty,pal]=htMat(c,fam,hash(id+'hm'));
  sp.kind=kind;sp.sty=sty;sp.wall=pal[Math.floor(hash(id+'hw')*pal.length)];
  const flats=kind==='apartments',house=kind==='house';
  sp.windows=!(c==='i'&&area>300);sp.balcony=c==='b'||c==='B';sp.chimney=house;sp.dormer=house&&sp.dormer;
  const measured=t.lidar||t.roof||t.parts||t.skel||t['gba:height']>0||t['building:levels']>0;
  if(!measured){
    sp.h=HT_H[c]+(flats||house?hash(id+'hh')*1.2:0);
    if(house)sp.pitched=pts.length===4&&area<900;
    else if(kind!=='shed'){sp.pitched=false;sp.hip=false;sp.rh=null;sp.ridge=null;}
  }
  return sp;
}
{const bs=buildingSpec;buildingSpec=(w,pts,area)=>htLook(bs(w,pts,area),w,pts,area);}
