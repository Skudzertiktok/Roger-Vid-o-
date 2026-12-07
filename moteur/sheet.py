import sys, subprocess
from PIL import Image
ts=[float(x) for x in sys.argv[1].split(',')]; out=sys.argv[2]
subprocess.run(['python3','ep_bois.py','stills',sys.argv[1]],check=True)
n=len(ts); cols=min(n,6); rows=(n+cols-1)//cols
sheet=Image.new('RGB',(cols*300,rows*533))
for k,t in enumerate(ts):
    im=Image.open(f'still_{t:05.2f}.png').resize((300,533)); sheet.paste(im,((k%cols)*300,(k//cols)*533))
sheet.save(out)
