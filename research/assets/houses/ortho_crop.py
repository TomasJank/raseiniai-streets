"""Aerial crop round a building or a point, north up, footprint outlined.
usage: python3 ortho_crop.py <building id like c92 | lat,lon> <half-size m> out.jpg [zoom]"""
import json,math,os,sys
from PIL import Image,ImageDraw
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../geodata/')
RES=0.26458386250105836

def lks(lon,lat):
    a=6378137.0;f=1/298.257222101;k0=0.9998;e2=f*(2-f);ep2=e2/(1-e2);ph=math.radians(lat)
    N=a/math.sqrt(1-e2*math.sin(ph)**2);T=math.tan(ph)**2;C=ep2*math.cos(ph)**2;A=math.radians(lon-24)*math.cos(ph)
    M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*ph-(3*e2/8+3*e2**2/32+45*e2**3/1024)*math.sin(2*ph)
         +(15*e2**2/256+45*e2**3/1024)*math.sin(4*ph)-(35*e2**3/3072)*math.sin(6*ph))
    return (500000+k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep2)*A**5/120),
            k0*(M+N*math.tan(ph)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep2)*A**6/720)))

def main(what,m,out,zoom=2):
    fp=json.load(open(G+'footprints.json'))
    if ',' in what:
        la,lo=map(float,what.split(','));cx,cy=lks(lo,la)
    else:
        P=[lks(lo,la) for la,lo in next(o for o in fp if o['id']==what)['pts']]
        cx=sum(p[0] for p in P)/len(P);cy=sum(p[1] for p in P)/len(P)
    px=lambda x,y:((x+5122000)/RES,(10000100-y)/RES)
    x0,y0=px(cx-m,cy+m);x1,y1=px(cx+m,cy-m)
    im=Image.new('RGB',(int(x1-x0),int(y1-y0)))
    for r in range(int(y0//256),int(y1//256)+1):
        for c in range(int(x0//256),int(x1//256)+1):
            t=G+'ortho/tiles/%d_%d.jpg'%(r,c)
            if os.path.exists(t):im.paste(Image.open(t),(int(c*256-x0),int(r*256-y0)))
    im=im.resize((im.width*zoom,im.height*zoom),Image.LANCZOS);im.save(out.replace('.jpg','_raw.jpg'),quality=88)
    d=ImageDraw.Draw(im)
    for o in fp:
        q=[((u-x0)*zoom,(v-y0)*zoom) for u,v in (px(*lks(lo,la)) for la,lo in o['pts'])]
        if any(0<=u<im.width and 0<=v<im.height for u,v in q):
            d.line(q+[q[0]],fill=(255,0,0),width=1);d.text(q[0],o['id'],fill=(255,255,0))
            for i,(u,v) in enumerate(q):d.text((u+3,v+10),str(i),fill=(0,255,255))
    im.save(out,quality=88);print(im.size,'1 px = %.3f m'%(RES/zoom))

if __name__=='__main__':main(sys.argv[1],float(sys.argv[2]),sys.argv[3],int(sys.argv[4]) if len(sys.argv)>4 else 2)
