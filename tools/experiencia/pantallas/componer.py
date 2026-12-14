from PIL import Image, ImageDraw, ImageFont
import sys
def font(s):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
        try: return ImageFont.truetype(p,s)
        except: pass
    return ImageFont.load_default()
def comp(out, items, H=1400):
    ims=[]
    for f,label in items:
        im=Image.open(f).convert('RGB')
        im=im.resize((int(im.width*H/im.height),H))
        ims.append((im,label))
    pad=40; top=90
    W=sum(i.width for i,_ in ims)+pad*(len(ims)+1)
    o=Image.new('RGB',(W,H+top+pad),(236,232,224))
    d=ImageDraw.Draw(o); x=pad
    for im,label in ims:
        d.text((x,28),label,fill=(30,34,50),font=font(34))
        o.paste(im,(x,top)); x+=im.width+pad
    if o.width>3000: o=o.resize((3000,int(o.height*3000/o.width)))
    o.save(out,optimize=False)
comp('A_inicio_gratis.png',[('m1.png','Móvil · día 1, tras 3 ejercicios'),('m1d.png','Escritorio · mismo momento')])
comp('B_resumen_limite_invitado.png',[('m3.png','Resumen: subida de nivel'),('m2.png','Inicio con el límite gratis cumplido'),('m8.png','Invitado al terminar sus 3 ejercicios')])
comp('C_miembro_inicio.png',[('m10.png','Miembro que regresa (móvil)'),('m6.png','Nuevo miembro (escritorio)')])
comp('D_academia.png',[('m7.png','Academia · Mi ruta (móvil)'),('m7d.png','Academia (escritorio)')])
comp('E_perfil.png',[('m4.png','Perfil (móvil)'),('m4d.png','Perfil (escritorio)')])
comp('F_progreso.png',[('m5.png','Progreso (móvil)'),('m5d.png','Progreso (escritorio)')])
