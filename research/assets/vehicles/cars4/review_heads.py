# python3 heads.py convdir out.json key... : the sheet header per car from fleet.json and the files
import json,os,sys
from PIL import Image
d,out,keys=sys.argv[1],sys.argv[2],sys.argv[3:];f=json.load(open(os.path.join(d,'fleet.json')));H={}
for k in keys:
  e=f[k];sz=lambda n:'x'.join(map(str,Image.open(os.path.join(d,k+n)).size)) if os.path.exists(os.path.join(d,k+n)) else '-'
  H[k]='%s (#%d): close-up %d + 4 x %d tris, distant %d + 4 x %d; page +%d KB; textures far %s, mask %s, near %s, near mask %s; paint %s'%(k,e['src'],e['lod']['tris'],e['lod']['wheelTris'],e['tris'],e['wheelTris'],round(e['pageBytes']/1024),sz('.jpg'),sz('_mask.png'),sz('_t.webp'),sz('_tm.png'),'flat (paintMat)' if 'own' in e else ('own colour only' if not e.get('mask') else 'texture mask'+(' tone '+e['tone'] if e.get('tone') else '')))
json.dump(H,open(out,'w'),indent=1);print('\n'.join(H.values()))
