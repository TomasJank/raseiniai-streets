// visual QA bot: node work/qa/run.mjs page.html [--tag v87] [--quick] [--cats stoop,house] [--gen] [--no-det] [--no-shots] [--vs tag] [--rot N|--no-rot]
//   node work/qa/run.mjs --promote <run-tag> <shot-id>   copy a rotating or detector spot of a finished run into spots.json
// detectors over the whole town, then day/night/snow shots of work/qa/spots.json plus the worst detector hits, contact sheets and
// a review checklist in work/qa/<tag>/. --vs <tag> diffs against an earlier run of the same spots (diff.mjs).
import fs from 'fs';import path from 'path';
import {openGame,QA} from './lib.mjs';
import {sheet,writeReview} from './sheets.mjs';
import {diff} from './diff.mjs';

const argv=process.argv.slice(2);
if(argv[0]==='--promote'){
  const [,tag,want]=argv,used=JSON.parse(fs.readFileSync(QA+tag+'/spots_used.json','utf8')),all=[...used.spots,...used.dspots],s=all.find(q=>want===q.id||want.startsWith(q.id+'_'));
  if(!s)throw new Error('no spot '+want+' in '+tag+' (rot-* and det-* ids from its spots_used.json)');
  const fixed=JSON.parse(fs.readFileSync(QA+'spots.json','utf8')),cat=s.src||'promoted',id=cat.replace(/ /g,'')+'-'+String(fixed.length).padStart(3,'0');
  const {fresh,src,hit,camOnly,...keep}=s;if(src)keep.label=keep.label.slice(src.length+2);fixed.push({...keep,cat,id,snow:fixed.length%4===0,from:tag+' '+s.id});
  fs.writeFileSync(QA+'spots.json',JSON.stringify(fixed,null,1));console.log('promoted',s.id,'->',id,'in spots.json (',fixed.length,'spots )');process.exit(0);
}
const flag=k=>argv.includes('--'+k),opt=(k,d)=>{const i=argv.indexOf('--'+k);return i>=0?argv[i+1]:d;};
const file=path.resolve(argv[0]||'index.html'),tag=opt('tag',path.basename(file,'.html')),quick=flag('quick');
const out=QA+tag+'/';fs.mkdirSync(out+'shots',{recursive:true});fs.mkdirSync(out+'sheets',{recursive:true});
const T0=Date.now(),log=(...a)=>console.log(((Date.now()-T0)/1000).toFixed(0).padStart(4)+'s',...a);

const g=await openGame(file);log('booted',g.boot,'ms');
const spotsFile=QA+'spots.json';
let spots;
if(flag('gen')||!fs.existsSync(spotsFile)){spots=await g.ev(()=>QA.genSpots());fs.writeFileSync(spotsFile,JSON.stringify(spots,null,1));log('spots generated',spots.length);}
else spots=JSON.parse(fs.readFileSync(spotsFile,'utf8'));
const cats=opt('cats');if(cats)spots=spots.filter(s=>cats.split(',').some(c=>s.cat===c||s.id.startsWith(c)));
if(quick){
  // one per category first (the one nearest the square), then round robin to 25
  const by=new Map();for(const s of spots)(by.get(s.cat)||by.set(s.cat,[]).get(s.cat)).push(s);const q=[];
  for(let r=0;q.length<25&&r<20;r++)for(const l of by.values())if(l[r]&&q.length<25)q.push(l[r]);spots=q;}

// rotating spots: seeded by the build's bytes, preferring 50 m cells no earlier run visited (coverage.json)
const covFile=QA+'coverage.json',cov=fs.existsSync(covFile)?JSON.parse(fs.readFileSync(covFile,'utf8')):{cell:50,cells:{},runs:[]},cellOf=(x,z)=>Math.floor(x/50)+','+Math.floor(z/50);
const seed=[...fs.readFileSync(file)].reduce((h,b)=>Math.imul(h^b,16777619)>>>0,2166136261);
const nrot=flag('no-rot')||cats?0:+opt('rot',quick?10:40);
// a cell counts as visited when a run of another build (seed) was there, so rerunning one build repeats its picks
const seen=Object.fromEntries(Object.entries(cov.cells).filter(([,l])=>l.some(x=>x!==seed)).map(([k])=>[k,1]));
if(nrot){const fixed=spots;const rot=await g.ev(([seed,seen,n,fixed])=>QA.rotSpots(seed,seen,n,fixed),[seed,seen,nrot,fixed]);spots=[...spots,...rot];
  log('rotating spots',rot.length,'seed',seed,'unvisited cells',rot.filter(s=>s.fresh).length);}

// ---------- detectors ----------
const DETS=(opt('dets')||'grass,water,roads,buildings,models,windows,banks,props,feet,cars,parked,camera,snowgrass,snowroof').split(',');
let det={};
if(!flag('no-det')){
  for(const d of DETS){const t=Date.now();try{det[d]=await g.ev(([d,q])=>QA.D[d](d==='camera'?(q?500:1200):undefined),[d,quick]);}catch(e){det[d]={error:e.message.split('\n')[0]};}
    det[d].ms=Date.now()-t;const r=det[d];log('det',d.padEnd(9),String(r.count??'-').padStart(7),'hits',r.error||'');
    if(r.worst)console.log('      worst:',r.worst.slice(0,20).map(h=>h.x!=null?`${h.x},${h.z}:${h.v}`:`${h.label}:${h.v}`).join('  '));}
  fs.writeFileSync(out+'det.json',JSON.stringify(det,null,1));
}else if(fs.existsSync(out+'det.json'))det=JSON.parse(fs.readFileSync(out+'det.json','utf8'));

// the worst hits of each detector become spots, 10 m apart
const per=+opt('det-spots',quick?2:6),dspots=[];
if(!flag('no-det'))for(const d of DETS){if(d==='cars'||!det[d]||!det[d].worst)continue;let n=0;
  for(const h of det[d].worst){if(n>=per)break;if(dspots.some(s=>s.cat==='det-'+d&&Math.hypot(s.tx-h.x,s.tz-h.z)<10))continue;
    const s=d==='camera'?{cat:'det-camera',label:'camera '+h.v+' leaf '+h.leaf+' wall '+h.wall,tx:h.x+Math.sin(h.h)*2,ty:0,tz:h.z+Math.cos(h.h)*2,px:h.x,pz:h.z,ph:h.h,camOnly:1}
      :await g.ev(([h,d])=>QA.hitSpot(h,d),[h,d]);
    s.id='det-'+d+'-'+String(n).padStart(2,'0');s.hit=h;dspots.push(s);n++;}}

// ---------- shots ----------
const index=[];
const save=(s,view,time,[png,jpg])=>{const name=`${s.id}_${view}_${time}`;fs.writeFileSync(`${out}shots/${name}.png`,Buffer.from(png.split(',')[1],'base64'));
  index.push({name,id:s.id,cat:s.cat,view,time,label:s.label,thumb:jpg});};
const near={},occ={};
async function pass(list,o,time,views){for(const s of list){const v=views(s);if(!v)continue;
  const r=await g.ev(([s,o])=>QA.shoot(s,o),[s,Object.assign({},o,v)]);for(const [k,im] of Object.entries(r.img))save(s,k,time,im);if(r.meta.near)near[s.id]=r.meta.near;for(const [v,c] of Object.entries(r.meta.occ||{}))occ[`${s.id}_${v}_${time}`]={s,...c};}}
if(!flag('no-shots')){
  const reg=s=>({chase:1,ped:1,near:1,low:s.cat==='parked car'?1:0});
  await pass(spots,{tod:13,wx:'clear'},'day',reg);log('day',spots.length,'spots');
  await pass(dspots,{tod:13,wx:'clear'},'day',s=>s.camOnly?{chase:1,near:1}:{ped:1});log('detector spots',dspots.length);
  if(!quick){await pass(spots,{tod:23,wx:'clear'},'night',()=>({chase:1,ped:1}));log('night');
    await pass(spots.filter(s=>s.snow),{tod:13,wx:'snow'},'snow',()=>({chase:1}));log('snow');}
  else await pass(spots.slice(0,6),{tod:23,wx:'clear'},'night',()=>({chase:1}));
  // something under the camera: every view's near-camera cover (geometry within 1 m of the lens), largest first
  {const L=Object.entries(occ).filter(([shot])=>!shot.endsWith('_night')).map(([shot,c])=>({x:c.s.px,z:c.s.pz,v:+c.all.toFixed(2),shot,eye:[c.s.px,c.s.pz],look:[c.s.tx,c.s.tz]})).filter(h=>h.v>.1).sort((a,b)=>b.v-a.v);
    det.occluder={what:'shots whose lens has geometry within 1 m over more than 10 % of the picture (depth-limited 160x90 render of every shot\'s camera)',shots:Object.keys(occ).filter(k=>!k.endsWith('_night')).length,count:L.length,over50:L.filter(h=>h.v>.5).length,worst:L.slice(0,20)};
    log('det occluder'.padEnd(13),String(L.length).padStart(7),'of',det.occluder.shots,'day/snow shots');
    fs.writeFileSync(out+'det.json',JSON.stringify(det,null,1));}
  for(const s of [...spots,...dspots]){for(const [x,z] of[[s.tx,s.tz],[s.px,s.pz]]){const k=cellOf(x,z),l=cov.cells[k]||(cov.cells[k]=[]);if(!l.includes(seed))l.push(seed);}}
  cov.runs.push({tag,seed,spots:spots.length,rot:spots.filter(s=>s.cat==='rot').length});fs.writeFileSync(covFile,JSON.stringify(cov));
  log('coverage',Object.keys(cov.cells).length,'cells of 50 m visited');
  fs.writeFileSync(out+'index.json',JSON.stringify(index.map(({thumb,...r})=>r),null,1));
  fs.writeFileSync(out+'spots_used.json',JSON.stringify({spots,dspots,near},null,1));

  // ---------- contact sheets ----------
  const sheets=[],th=new Map(index.map(r=>[r.name,r.thumb]));
  const cols=[['chase','day'],['ped','day'],['chase','night'],['ped','night']];
  for(const cat of [...new Set(spots.map(s=>s.cat))]){const L=spots.filter(s=>s.cat===cat);
    for(let p=0;p<L.length;p+=8){const part=L.slice(p,p+8),f=`sheets/${cat.replace(/ /g,'_')}${p?'_'+(p/8+1):''}.jpg`;
      const rows=part.map(s=>({label:`${s.id}  ${s.label}  stand ${s.px},${s.pz}  look ${s.tx},${s.tz}`+(near[s.id]&&near[s.id].all>.02?`  CAM-NEAR ${near[s.id].all.toFixed(2)}`:''),
        cells:[...cols.map(([v,t])=>th.get(`${s.id}_${v}_${t}`)),...(s.cat==='parked car'?[th.get(`${s.id}_low_day`)]:[])]}));
      await sheet(g.p,out+f,cat,['chase 13:00','eye 13:00','chase 23:00','eye 23:00','low 13:00'],rows);sheets.push({f,cat,spots:part});}}
  const snow=spots.filter(s=>th.has(`${s.id}_chase_snow`));
  for(let p=0;p<snow.length;p+=16){const f=`sheets/snow${p?'_'+(p/16+1):''}.jpg`,part=snow.slice(p,p+16),rows=[];
    for(let i=0;i<part.length;i+=4)rows.push({label:part.slice(i,i+4).map(s=>s.id).join('   |   '),cells:part.slice(i,i+4).map(s=>th.get(`${s.id}_chase_snow`))});
    await sheet(g.p,out+f,'snow, chase camera, 13:00',[],rows);sheets.push({f,cat:'snow',spots:part});}
  for(const d of DETS){const L=dspots.filter(s=>s.cat==='det-'+d);if(!L.length)continue;const f=`sheets/det_${d}.jpg`,rows=[];
    for(let i=0;i<L.length;i+=3)rows.push({label:L.slice(i,i+3).map(s=>`${s.id}: ${s.label} @${s.hit.x},${s.hit.z}`).join('  |  '),cells:L.slice(i,i+3).map(s=>th.get(`${s.id}_${s.camOnly?'chase':'ped'}_day`))});
    await sheet(g.p,out+f,'detector: '+d,[],rows);sheets.push({f,cat:'det-'+d,spots:L});}
  writeReview(out,{tag,file,quick,boot:g.boot,det,sheets,spots,dspots,near,index,secs:Math.round((Date.now()-T0)/1000)});
  log('sheets',sheets.length,'review',out+'review.md');
}
console.log('page errors',JSON.stringify(g.errs.slice(0,5)));
await g.close();
const vs=opt('vs');if(vs)await diff(QA+vs+'/',out,QA+'diff_'+vs+'_'+tag+'/');
log('done',out);
