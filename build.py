import base64,io
from PIL import Image,ImageDraw
im=Image.new('RGB',(180,180),'#000');d=ImageDraw.Draw(im)
for b in [(30,60,50,120),(52,45,70,135),(70,82,110,98),(110,45,128,135),(130,60,150,120)]: d.rounded_rectangle(b,6,fill='#0a84ff')
o=io.BytesIO();im.save(o,'PNG')
html=open('head.html').read()+open('app.js').read()+'</script>\n</body>\n</html>\n'
open('index.html','w').write(html.replace('__ICON__',base64.b64encode(o.getvalue()).decode()))
