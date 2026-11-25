import sys
from PIL import Image
ph,name,out=sys.argv[1:4]
S='/private/tmp/claude-501/-Users-tomasjankauskas-Desktop-Projects-career-ops/769a9647-8e41-40c2-82dd-3e07e6d36892/scratchpad/agents/lmvil3/shots/'
ims=[Image.open(ph).convert('RGB'),Image.open(S+'before_'+name+'.jpg'),Image.open(S+'after_'+name+'.jpg')]
ims=[i.resize((1024,768)) for i in ims]
W=Image.new('RGB',(3072,768));[W.paste(i,(k*1024,0)) for k,i in enumerate(ims)];W.thumbnail((2400,700));W.save(out,quality=88)
