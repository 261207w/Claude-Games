# Renders Glasshouse cartridge art from the real game. Run: python3 -I games-src/glasshouse/make_art.py (from repo root)
# Needs: pip playwright pillow, Chrome at /usr/bin/google-chrome
import asyncio, os, math
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT=os.getcwd(); GAME=f'file://{ROOT}/public/games/glasshouse/index.html'; OUT=f'{ROOT}/public/games/glasshouse/'
TMP='/home/user/gh-art'; os.makedirs(TMP,exist_ok=True)
HIDE="document.querySelectorAll('#hubBtn,#menuBtn,#title,#hud,#toast').forEach(e=>e.style.display='none')"
def font(sz):
  for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
    if os.path.exists(f): return ImageFont.truetype(f,sz)
  return ImageFont.load_default()
async def shot(b,w,h,name,wipe):
  pg=await b.new_page(viewport={'width':w,'height':h})
  await pg.goto(GAME); await pg.wait_for_timeout(300)
  await pg.evaluate("window.__gh.startRoute(0);window.__gh.cam=window.__gh.SEGW*1.6;window.__gh.setPaused(true)"); await pg.evaluate(HIDE)
  await pg.wait_for_timeout(2500)
  await pg.evaluate(wipe); await pg.wait_for_timeout(700)
  await pg.screenshot(path=f'{TMP}/{name}.png'); await pg.close()
  return Image.open(f'{TMP}/{name}.png').convert('RGB')
def swoosh(w,h,y0,amp):
  pts=[];n=60
  for i in range(n+1):
    x=w*0.08+w*0.84*i/n; y=y0+math.sin(i/n*math.pi*2.2)*amp
    pts.append((x,y))
  body=''.join(f'g.wipeLine({pts[i][0]:.0f},{pts[i][1]:.0f},{pts[i+1][0]:.0f},{pts[i+1][1]:.0f},1);' for i in range(n))
  return '{const g=window.__gh;'+body+body+'}'
def title(img,text,cx,cy,size,sub=None):
  d=ImageDraw.Draw(img); f=font(size)
  bb=d.textbbox((0,0),text,font=f); tw=bb[2]-bb[0]
  sh=Image.new('RGBA',img.size,(0,0,0,0)); sd=ImageDraw.Draw(sh)
  sd.text((cx-tw/2+4,cy+5),text,font=f,fill=(0,0,0,170)); sh=sh.filter(ImageFilter.GaussianBlur(5))
  img.paste(sh,(0,0),sh); d=ImageDraw.Draw(img)
  d.text((cx-tw/2,cy),text,font=f,fill=(236,246,250))
  if sub:
    f2=font(int(size*0.3)); bb=d.textbbox((0,0),sub,font=f2)
    d.text((cx-(bb[2]-bb[0])/2,cy+size*1.12),sub,font=f2,fill=(127,179,200))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader'])
    lab=await shot(b,1000,800,'label',swoosh(1000,800,470,70))
    title(lab,'GLASSHOUSE',500,610,96,'NIGHT BUS BINGO'); lab.save(OUT+'label.jpg',quality=88)
    ban=await shot(b,1200,630,'banner',swoosh(1200,630,380,55))
    title(ban,'GLASSHOUSE',600,470,80); ban.save(OUT+'banner.jpg',quality=88)
    cov=await shot(b,900,900,'cover',swoosh(900,900,520,80))
    cov.save(OUT+'cover.jpg',quality=88)
    # spine: tall fogged strip with the name running bottom to top
    sp=await shot(b,160,800,'spine',"const g=window.__gh;for(let k=0;k<3;k++)g.wipeLine(80,120,80,250,1)")
    txt=Image.new('RGBA',(640,160),(0,0,0,0)); d=ImageDraw.Draw(txt); f=font(78)
    bb=d.textbbox((0,0),'GLASSHOUSE',font=f); d.text(((640-(bb[2]-bb[0]))/2,(160-(bb[3]-bb[1]))/2-bb[1]),'GLASSHOUSE',font=f,fill=(236,246,250,255))
    txt=txt.rotate(90,expand=True)
    shadow=txt.copy().filter(ImageFilter.GaussianBlur(4)); 
    sp.paste((0,0,0),(3,83+4),shadow.split()[3].point(lambda a:a*0.6))
    sp.paste(txt,(0,80+80),txt); sp.save(OUT+'spine.jpg',quality=90)
    # back: plain fogged glass with a few drips, no strong detail
    bk=await shot(b,1000,800,'back',"0")
    bk=bk.filter(ImageFilter.GaussianBlur(10))
    ov=Image.new('RGB',bk.size,(40,62,78)); bk=Image.blend(bk,ov,0.45); bk.save(OUT+'back.jpg',quality=86)
    await b.close()
asyncio.run(main())
