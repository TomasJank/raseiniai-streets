import sys
from PIL import Image
ph,name,out=sys.argv[1:4]
S='/tmp/scratch/agents/lmvil3/shots/'
ims=[Image.open(ph).convert('RGB'),Image.open(S+'before_'+name+'.jpg'),Image.open(S+'after_'+name+'.jpg')]
ims=[i.resize((1024,768)) for i in ims]
W=Image.new('RGB',(3072,768));[W.paste(i,(k*1024,0)) for k,i in enumerate(ims)];W.thumbnail((2400,700));W.save(out,quality=88)
