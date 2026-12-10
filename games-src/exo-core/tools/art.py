import math, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
OUT=sys.argv[1]
FB="/usr/share/fonts/opentype/inter/Inter-Black.otf"
import os
if not os.path.exists(FB): FB="/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
S=2
def bg(w,h,cx,cy):
    im=Image.new("RGB",(w,h)); px=im.load()
    R=math.hypot(w,h)*0.7
    for y in range(h):
        for x in range(w):
            t=min(1,math.hypot(x-cx,y-cy)/R)
            px[x,y]=(int(26-16*t),int(22-14*t),int(52-32*t))
    return im
def glow(base,draw_fn,blur,strength=1):
    layer=Image.new("RGBA",base.size,(0,0,0,0)); draw_fn(ImageDraw.Draw(layer))
    g=layer.filter(ImageFilter.GaussianBlur(blur))
    for _ in range(strength): base.alpha_composite(g)
    base.alpha_composite(layer)
def arrow(d,x,y,ang,s):
    d.ellipse([x-s*1.15,y-s*1.15,x+s*1.15,y+s*1.15],fill=(28,14,30,255),outline=(150,50,60,255),width=max(2,int(s*0.12)))
    pts=[(1,0),(-0.75,-0.6),(-0.4,0),(-0.75,0.6)]
    P=[(x+s*0.85*(px*math.cos(ang)-py*math.sin(ang)),y+s*0.85*(px*math.sin(ang)+py*math.cos(ang))) for px,py in pts]
    d.polygon(P,fill=(255,120,110,255))
ENEMIES=[(-30,1.7),(-12,2.05),(10,1.55),(205,1.6),(250,1.9),(60,2.2)]
def scene(w,h,cx,cy,R,with_enemies=True,marc=True):
    im=bg(w,h,cx,cy).convert("RGBA")
    d=ImageDraw.Draw(im)
    for k,f in enumerate([0.55,0.95,1.4,1.95,2.6]):
        r=R*f; d.ellipse([cx-r,cy-r,cx+r,cy+r],outline=(48,44,90,255),width=max(2,int(R*0.018)))
    # dashed spawn ring
    r=R*2.25
    for a in range(0,360,6):
        a0=math.radians(a); a1=math.radians(a+3)
        d.arc([cx-r,cy-r,cx+r,cy+r],a,a+3,fill=(70,66,120,255),width=max(2,int(R*0.02)))
    # tether
    sa=math.radians(200); sr=R*1.05
    d.line([cx,cy,cx+sr*math.cos(sa),cy+sr*math.sin(sa)],fill=(70,120,120,255),width=max(2,int(R*0.025)))
    # core
    cr=R*0.42
    glow(im,lambda dd:dd.ellipse([cx-cr,cy-cr,cx+cr,cy+cr],fill=(255,210,77,255)),R*0.25,2)
    d=ImageDraw.Draw(im); hr=cr*0.3
    d.ellipse([cx-cr*0.45-hr,cy-cr*0.4-hr,cx-cr*0.45+hr,cy-cr*0.4+hr],fill=(255,236,170,255))
    # shield arc
    def sh(dd):
        dd.arc([cx-sr,cy-sr,cx+sr,cy+sr],140,262,fill=(110,255,150,255),width=int(R*0.11))
    glow(im,sh,R*0.12,3)
    d=ImageDraw.Draw(im)
    d.arc([cx-sr,cy-sr,cx+sr,cy+sr],140,262,fill=(225,255,230,255),width=int(R*0.035))
    if with_enemies:
        for ang,f in ENEMIES:
            a=math.radians(ang); rr=R*f
            x=cx+rr*math.cos(a); y=cy+rr*math.sin(a)
            if -R<x<w+R and -R<y<h+R: arrow(d,x,y,a+math.pi,R*0.17)
    if with_enemies and marc:
        mr=R*2.45
        glow(im,lambda dd:dd.arc([cx-mr,cy-mr,cx+mr,cy+mr],225,290,fill=(110,240,190,255),width=int(R*0.05)),R*0.06,1)
    return im
def spine():
    w,h=160*S,800*S
    im=bg(w,h,w*0.5,h*0.3).convert('RGBA')
    ov=Image.new("RGBA",(w,h),(10,9,26,150)); im.alpha_composite(ov)
    # small core art near top
    sq=scene(int(w*0.72),int(w*0.72),w*0.36,w*0.36,w*0.11,True)
    im.alpha_composite(sq,(int(w*0.14),int(90*S)))
    # vertical title
    txt="EXO CORE"; size=int(118*S)
    f=ImageFont.truetype(FB,size)
    while True:
        bb=f.getbbox(txt); tw=bb[2]-bb[0]
        if tw<=h-int(80*S)*2-int(w*0.72)-int(30*S): break
        size-=4; f=ImageFont.truetype(FB,size)
    bb=f.getbbox(txt); tw,th=bb[2]-bb[0],bb[3]-bb[1]
    tl=Image.new("RGBA",(tw+40,th+40),(0,0,0,0)); td=ImageDraw.Draw(tl)
    # gradient fill text
    mask=Image.new("L",tl.size,0); ImageDraw.Draw(mask).text((20-bb[0],20-bb[1]),txt,font=f,fill=255)
    grad=Image.new("RGBA",tl.size)
    gd=ImageDraw.Draw(grad)
    for x in range(tl.size[0]):
        t=x/tl.size[0]; gd.line([x,0,x,tl.size[1]],fill=(int(120+135*(1-t)),int(255-40*t),int(170+60*t),255))
    tl.paste(grad,(0,0),mask)
    gl=Image.new("RGBA",tl.size,(110,255,150,0)); gl.putalpha(mask.filter(ImageFilter.GaussianBlur(10*S)).point(lambda v:int(v*0.7)))
    comp=Image.new("RGBA",tl.size,(0,0,0,0)); comp.alpha_composite(gl); comp.alpha_composite(tl)
    rot=comp.rotate(90,expand=True)
    x=(w-rot.size[0])//2; y=h-int(80*S)-rot.size[1]+20
    im.alpha_composite(rot,(x,y))
    return im.resize((160,800),Image.LANCZOS).convert("RGB")
def label():
    w,h=1000*S,800*S
    global ENEMIES
    ENEMIES=[(-20,1.75),(5,2.1),(25,1.6),(-40,2.6),(-8,3.1),(15,3.6),(-28,3.9),(200,1.7),(160,2.3),(95,2.0)]
    im=scene(w,h,w*0.30,h*0.68,h*0.17,True,False)
    # logo
    txt="EXO CORE"; f=ImageFont.truetype(FB,int(150*S))
    bb=f.getbbox(txt); tw,th=bb[2]-bb[0],bb[3]-bb[1]
    x0=w-int(60*S)-int(30*S)-tw; y0=int(60*S)+int(40*S)
    mask=Image.new("L",(w,h),0); ImageDraw.Draw(mask).text((x0-bb[0],y0-bb[1]),txt,font=f,fill=255)
    gl=Image.new("RGBA",(w,h),(110,255,150,0)); gl.putalpha(mask.filter(ImageFilter.GaussianBlur(18*S)).point(lambda v:int(v*0.8)))
    im.alpha_composite(gl)
    grad=Image.new("RGBA",(w,h)); gd=ImageDraw.Draw(grad)
    for yy in range(y0,y0+th+1):
        t=(yy-y0)/max(1,th); gd.line([0,yy,w,yy],fill=(int(255-90*t),255,int(255-60*t),255))
    im.paste(grad,(0,0),mask)
    sf=ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf",int(38*S))
    sub="ONE-BUTTON ARCADE SURVIVAL"
    sb=sf.getbbox(sub)
    ImageDraw.Draw(im).text((x0+tw-(sb[2]-sb[0])-sb[0],y0+th+int(30*S)),sub,font=sf,fill=(180,190,235,255))
    return im.resize((1000,800),Image.LANCZOS).convert("RGB")
spine().save(OUT+"/spine.jpg",quality=90)
label().save(OUT+"/label.jpg",quality=90)
print("ok")
