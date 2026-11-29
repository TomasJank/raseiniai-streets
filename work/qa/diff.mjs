// diff two QA runs of the same spots: node work/qa/diff.mjs <tagA> <tagB>   (writes work/qa/diff_<A>_<B>/)
// changed = share of pixels (at 480x270) whose largest channel moved more than 40 of 255; detector counts side by side
import fs from 'fs';import path from 'path';
import {chromium,QA} from './lib.mjs';
import {sheet} from './sheets.mjs';

export async function diff(A,B,out){
  fs.mkdirSync(out,{recursive:true});
  const ia=JSON.parse(fs.readFileSync(A+'index.json','utf8')),ib=new Map(JSON.parse(fs.readFileSync(B+'index.json','utf8')).map(r=>[r.name,r]));
  const pairs=ia.filter(r=>ib.has(r.name)&&!/^(det|rot)-/.test(r.id));
  const b=await chromium.launch(),p=await b.newPage();
  const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64'),res=[];
  for(const r of pairs){
    const s=await p.evaluate(async([a,c])=>{const W=480,H=270,ld=async s=>{const im=new Image();im.src=s;await im.decode();const k=document.createElement('canvas');k.width=W;k.height=H;const g=k.getContext('2d');g.drawImage(im,0,0,W,H);return[k,g.getImageData(0,0,W,H).data];};
      const [ka,da]=await ld(a),[kb,db]=await ld(c),k=document.createElement('canvas');k.width=W*3+8;k.height=H;const g=k.getContext('2d');g.drawImage(ka,0,0);g.drawImage(kb,W+4,0);
      const m=g.createImageData(W,H);let n=0;for(let i=0;i<da.length;i+=4){const d=Math.max(Math.abs(da[i]-db[i]),Math.abs(da[i+1]-db[i+1]),Math.abs(da[i+2]-db[i+2]));const on=d>40;n+=on;
        const v=(da[i]+da[i+1]+da[i+2])/12;m.data[i]=on?255:v;m.data[i+1]=on?40:v;m.data[i+2]=on?40:v;m.data[i+3]=255;}
      g.putImageData(m,W*2+8,0);return{score:n/(W*H),tri:k.toDataURL('image/jpeg',.82)};},[u(A+'shots/'+r.name+'.png'),u(B+'shots/'+r.name+'.png')]);
    res.push({name:r.name,id:r.id,cat:r.cat,label:r.label,score:+s.score.toFixed(4),tri:s.tri});}
  res.sort((x,y)=>y.score-x.score);
  const top=res.filter(r=>r.score>.002).slice(0,40);
  for(let i=0;i<top.length;i+=10)await sheet(p,`${out}changed_${i/10+1}.jpg`,`${path.basename(A)} | ${path.basename(B)} | changed pixels (red)`,[],
    top.slice(i,i+10).map(r=>({label:`${r.name}  changed ${(r.score*100).toFixed(1)}%  ${r.label}`,cells:[r.tri]})),1448,270);
  await b.close();
  const da=fs.existsSync(A+'det.json')?JSON.parse(fs.readFileSync(A+'det.json','utf8')):{},db=fs.existsSync(B+'det.json')?JSON.parse(fs.readFileSync(B+'det.json','utf8')):{};
  const L=[`# QA diff: ${A} vs ${B}`,'',`${pairs.length} shot pairs, ${res.filter(r=>r.score>.01).length} changed by more than 1% of pixels. Sheets: ${Math.ceil(top.length/10)} x \`changed_N.jpg\` (A | B | changed pixels).`,'',
    '## Detector counts','','| detector | A | B |','|---|---|---|',...[...new Set([...Object.keys(da),...Object.keys(db)])].map(k=>`| ${k} | ${da[k]?.count??'-'} | ${db[k]?.count??'-'} |`),'',
    '## Changed share per shot (largest first)','','| shot | changed | spot |','|---|---|---|',...res.map(r=>`| ${r.name} | ${(r.score*100).toFixed(2)}% | ${r.label} |`)];
  fs.writeFileSync(out+'diff.md',L.join('\n'));
  fs.writeFileSync(out+'scores.json',JSON.stringify(res.map(({tri,...r})=>r),null,1));
  console.log('diff',out,'pairs',pairs.length,'over 1%',res.filter(r=>r.score>.01).length);
}
if(process.argv[1]&&path.resolve(process.argv[1])===new URL(import.meta.url).pathname){
  const [a,b2]=process.argv.slice(2);await diff(QA+a+'/',QA+b2+'/',QA+'diff_'+a+'_'+b2+'/');}
