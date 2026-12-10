# Renders Flood your town cartridge art from the real game (demo town). Run from repo root: python3 -I games-src/flood-your-town/make_art.py
import os, time, math
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.getcwd(); GAME = f'file://{ROOT}/games-src/flood-your-town/dist/index.html'; OUT = f'{ROOT}/public/games/flood-your-town/'
TMP = '/home/user/fyt-art'; os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)
def font(sz, f='/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'):
    return ImageFont.truetype(f, sz) if os.path.exists(f) else ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', sz)
def shot(b, w, h, name, cam, liq='clear'):
    pg = b.new_page(viewport={'width': w, 'height': h})
    pg.goto(GAME); time.sleep(1)
    pg.evaluate(f"window.__fyt.S.liq='{liq}'; window.__fyt.S.speed=40; window.__fyt.S.stats=false; window.__fyt.S.glass=true")
    for _ in range(30):
        if pg.evaluate("!!(window.__fyt.world && window.__fyt.sim)"): break
        time.sleep(1)
    pg.evaluate("window.__fyt.playDemo()")
    for _ in range(40):
        time.sleep(1)
        if pg.evaluate("document.getElementById('game').style.display") == 'block': break
    pg.evaluate("window.__fyt.setTap(true)"); time.sleep(28)
    pg.evaluate("document.querySelectorAll('#tl,#tr,#dock,#stats,#hint,#place,#cgk-b,#cgk,#cgk-t').forEach(e=>e.style.display='none')")
    pg.evaluate(cam); time.sleep(1.5)
    pg.screenshot(path=f'{TMP}/{name}.png'); pg.close()
    return Image.open(f'{TMP}/{name}.png').convert('RGB')
def title(img, text, cx, cy, size, sub=None):
    d = ImageDraw.Draw(img); f = font(size)
    bb = d.textbbox((0, 0), text, font=f); tw = bb[2] - bb[0]
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
    sd.text((cx - tw / 2 + 3, cy + 5), text, font=f, fill=(0, 0, 0, 190)); sh = sh.filter(ImageFilter.GaussianBlur(6))
    img.paste(sh, (0, 0), sh); d = ImageDraw.Draw(img)
    d.text((cx - tw / 2, cy), text, font=f, fill=(236, 248, 255))
    if sub:
        f2 = font(int(size * 0.32)); bb = d.textbbox((0, 0), sub, font=f2)
        d.text((cx - (bb[2] - bb[0]) / 2, cy + size * 1.15), sub, font=f2, fill=(127, 220, 255))
CAM = "(()=>{const f=window.__fyt,w=f.world;const c=f.renderer.domElement; const cam=%s; })()"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    # closer camera via exposed controls is not exposed; zoom with keyboard Q instead
    big = shot(b, 1600, 1100, 'big', "(()=>{for(let i=0;i<1;i++){} })()")
    b.close()
# crop centre region (tank) and build assets
W, H = big.size
tank = big.crop((int(W*0.12), int(H*0.18), int(W*0.88), int(H*0.95)))
def fit(img, w, h):
    r = max(w / img.width, h / img.height); im = img.resize((int(img.width * r) + 1, int(img.height * r) + 1), Image.LANCZOS)
    l = (im.width - w) // 2; t = (im.height - h) // 2; return im.crop((l, t, l + w, t + h))
def bg(w, h):
    im = Image.new('RGB', (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):
        k = y / h; d.line([(0, y), (w, y)], fill=(int(11 + 18 * k), int(18 + 40 * k), int(32 + 60 * k)))
    return im
# banner 1200x630
ban = bg(1200, 630); t = fit(tank, 1200, 520); ban.paste(t, (0, 110)); title(ban, 'Flood your town', 600, 22, 74); ban.save(OUT + 'banner.jpg', quality=88)
# cover 900x900
cov = bg(900, 900); t = fit(tank, 900, 700); cov.paste(t, (0, 200)); title(cov, 'Flood', 450, 30, 120); title(cov, 'your town', 450, 128, 54); cov.save(OUT + 'cover.jpg', quality=88)
# label 1000x800
lab = bg(1000, 800); t = fit(tank, 1000, 620); lab.paste(t, (0, 180)); title(lab, 'Flood your town', 500, 40, 86, None)
d = ImageDraw.Draw(lab); d.rounded_rectangle((830, 720, 975, 775), 14, fill=(224, 176, 74)); d.text((902, 747), 'PC', font=font(34), fill=(20, 24, 36), anchor='mm')
lab.save(OUT + 'label.jpg', quality=88)
# spine 160x800
sp = bg(160, 800); strip = fit(tank, 160, 230); sp.paste(strip, (0, 570))
txt = Image.new('RGBA', (560, 160), (0, 0, 0, 0)); td = ImageDraw.Draw(txt); f = font(64)
bb = td.textbbox((0, 0), 'FLOOD', font=f); td.text((10, 4), 'FLOOD', font=f, fill=(236, 248, 255)); td.text((10, 80), 'your town', font=font(46), fill=(127, 220, 255))
txt = txt.rotate(90, expand=True); sp.paste(txt, (0, 10), txt); sp.save(OUT + 'spine.jpg', quality=90)
# back 1000x800: pale paper with faint contour lines
bk = Image.new('RGB', (1000, 800), (238, 244, 250)); d = ImageDraw.Draw(bk)
for k in range(14):
    pts = [(x, 60 + k * 55 + 18 * math.sin(x / 90 + k * 0.7) + 10 * math.sin(x / 37 + k)) for x in range(0, 1001, 8)]
    d.line(pts, fill=(212, 226, 240), width=3)
bk.save(OUT + 'back.jpg', quality=88)
# artifact thumbnail
th = fit(big, 1200, 630); title(th, 'Flood your town', 600, 24, 70); th.save(f'{ROOT}/games-src/flood-your-town/dist/thumb.jpg', quality=85)
print('art done')
