// contact sheets (drawn in the browser page, no image library) and the review checklist
import fs from 'fs';

// rows: [{label, cells:[dataURL|undefined]}]; cells are 400x225 thumbnails
export async function sheet(p,file,title,heads,rows,W=400,H=225){
  const url=await p.evaluate(async([title,heads,rows,W,H])=>{
    const L=22,n=Math.max(...rows.map(r=>r.cells.length),1),c=document.createElement('canvas');
    c.width=n*W+(n-1)*4;c.height=30+(heads.length?20:0)+rows.length*(H+L+6);const g=c.getContext('2d');
    g.fillStyle='#111';g.fillRect(0,0,c.width,c.height);g.fillStyle='#fff';g.font='bold 18px sans-serif';g.fillText(title,6,21);
    let y=30;g.font='13px sans-serif';if(heads.length){heads.slice(0,n).forEach((h,i)=>{g.fillStyle='#9cf';g.fillText(h,i*(W+4)+4,y+14);});y+=20;}
    for(const r of rows){g.fillStyle='#ff6';g.font='13px monospace';g.fillText(r.label.slice(0,Math.floor(c.width/7.9)),4,y+15);y+=L;
      for(let i=0;i<r.cells.length;i++){const u=r.cells[i];if(!u){g.fillStyle='#333';g.fillRect(i*(W+4),y,W,H);continue;}
        const im=new Image();im.src=u;await im.decode();g.drawImage(im,i*(W+4),y,W,H);}
      y+=H+6;}
    return c.toDataURL('image/jpeg',.86);},[title,heads,rows,W,H]);
  fs.writeFileSync(file,Buffer.from(url.split(',')[1],'base64'));
}

const j=o=>JSON.stringify(o);
export function writeReview(out,{tag,file,quick,boot,det,sheets,dspots,near,index,secs}){
  const L=[`# QA review checklist: ${tag}`,'',`Page \`${file}\`, ${quick?'quick':'full'} run, boot ${(boot/1000).toFixed(1)} s, run ${secs} s, ${index.length} shots in \`shots/\`.`,'',
    'For every sheet: open it, look at every cell, tick it, and write each problem as: what is wrong, where (spot id or x,z), how bad (1 cosmetic .. 3 breaks the look from normal play), which step likely owns it.',
    '','## Detectors (numbers are in det.json; worst locations are on the det_* sheets)',''];
  for(const [d,r] of Object.entries(det)){if(!r)continue;const {worst,what,all,...rest}=r;
    L.push(`### ${d}: ${r.count??'-'} hits`,'',what?`${what}.`:'','',`\`${j(rest)}\``,'');
    if(worst&&worst.length){L.push('| # | x | z | value | detail |','|---|---|---|---|---|');
      worst.slice(0,20).forEach((h,i)=>{const {x,z,v,...o}=h;L.push(`| ${i} | ${x??''} | ${z??''} | ${v} | ${j(o).replace(/\|/g,'/').slice(0,160)} |`);});L.push('');}}
  L.push('## Sheets','');
  for(const s of sheets){L.push(`- [ ] \`${s.f}\` (${s.cat}, ${s.spots.length} spots)`);
    for(const p of s.spots)L.push(`  - ${p.id}: ${p.label}${p.hit?' hit '+j(p.hit).slice(0,140):''}${near[p.id]&&near[p.id].all>.02?` camera-near ${j(near[p.id])}`:''} → \`shots/${p.id}_*.png\``);}
  L.push('','## Findings','','| rank | what | where | how bad | likely owner |','|---|---|---|---|---|','');
  fs.writeFileSync(out+'review.md',L.join('\n'));
}
