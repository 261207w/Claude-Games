import sys
src=open(__import__("os").path.join(__import__("os").path.dirname(__file__),"art.py")).read().split("spine().save")[0]
sys.argv=[sys.argv[0],sys.argv[1]]; exec(src)
OUT=sys.argv[1]
def logo(im,txt,size,x0,y0,anchor_right=False):
    w,h=im.size; f=ImageFont.truetype(FB,size); bb=f.getbbox(txt); tw,th=bb[2]-bb[0],bb[3]-bb[1]
    if anchor_right: x0=x0-tw
    mask=Image.new("L",(w,h),0); ImageDraw.Draw(mask).text((x0-bb[0],y0-bb[1]),txt,font=f,fill=255)
    gl=Image.new("RGBA",(w,h),(110,255,150,0)); gl.putalpha(mask.filter(ImageFilter.GaussianBlur(size*0.12)).point(lambda v:int(v*0.8))); im.alpha_composite(gl)
    grad=Image.new("RGBA",(w,h)); gd=ImageDraw.Draw(grad)
    for yy in range(max(0,y0),min(h,y0+th+1)):
        t=(yy-y0)/max(1,th); gd.line([0,yy,w,yy],fill=(int(255-90*t),255,int(255-60*t),255))
    im.paste(grad,(0,0),mask); return x0,tw,th
def cover():
    global ENEMIES
    w=h=900*S; ENEMIES=[(-30,1.7),(-12,2.05),(10,1.55),(205,1.6),(250,1.9),(60,2.2),(120,2.4),(300,2.5)]
    im=scene(w,h,w*0.5,h*0.42,h*0.13,True,True)
    ov=Image.new("RGBA",(w,h),(0,0,0,0)); od=ImageDraw.Draw(ov)
    for y in range(int(h*0.66),h): od.line([0,y,w,y],fill=(8,7,20,int(230*(y-h*0.66)/(h*0.34))))
    im.alpha_composite(ov)
    f=ImageFont.truetype(FB,int(150*S)); bb=f.getbbox("EXO CORE"); tw=bb[2]-bb[0]
    logo(im,"EXO CORE",int(150*S),(w-tw)//2,int(h*0.77))
    return im.resize((900,900),Image.LANCZOS).convert("RGB")
def banner():
    global ENEMIES
    w,h=1200*S,630*S; ENEMIES=[(5,2.1),(25,1.6),(-40,2.6),(200,1.7),(160,2.3),(95,2.0),(-70,2.2)]
    im=scene(w,h,w*0.27,h*0.55,h*0.15,True,True)
    x0,tw,th=logo(im,"EXO CORE",int(140*S),w-int(70*S),int(h*0.34),True)
    sf=ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf",int(36*S)); sub="HOLD. RELEASE. SURVIVE."; sb=sf.getbbox(sub)
    ImageDraw.Draw(im).text((x0+tw-(sb[2]-sb[0])-sb[0],int(h*0.34)+th+int(34*S)),sub,font=sf,fill=(180,190,235,255))
    return im.resize((1200,630),Image.LANCZOS).convert("RGB")
def back():
    w,h=1000*S,800*S; cx,cy=w*0.82,h*0.86
    im=bg(w,h,w*0.5,h*0.4).convert("RGBA"); ov=Image.new("RGBA",(w,h),(10,9,24,120)); im.alpha_composite(ov)
    lay=Image.new("RGBA",(w,h),(0,0,0,0)); d=ImageDraw.Draw(lay)
    for k in range(1,14):   # faint orbit rings from one corner
        r=k*h*0.13; d.ellipse([cx-r,cy-r,cx+r,cy+r],outline=(90,84,160,34 if k%3 else 52),width=2*S)
    for k in range(0,360,4):
        r=h*0.13*7.5; a=math.radians(k); x=cx+r*math.cos(a); y=cy+r*math.sin(a); d.ellipse([x-2*S,y-2*S,x+2*S,y+2*S],fill=(110,100,180,40))
    im.alpha_composite(lay)
    # thin frame
    ImageDraw.Draw(im).rounded_rectangle([18*S,18*S,w-18*S,h-18*S],radius=26*S,outline=(110,255,150,40),width=2*S)
    return im.resize((1000,800),Image.LANCZOS).convert("RGB")
cover().save(OUT+"/cover.jpg",quality=88); banner().save(OUT+"/banner.jpg",quality=88); back().save(OUT+"/back.jpg",quality=88); print("ok")
