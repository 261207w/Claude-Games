# Composes Warhead cartridge art from a game screenshot. Usage: python3 -I make_art.py <screenshot.png> <public/games/warhead/> <thumb.jpg>
import sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, OUT, THUMB = sys.argv[1], sys.argv[2], sys.argv[3]
big = Image.open(src).convert('RGB')
def font(sz):
    for f in ['/usr/share/fonts/opentype/inter/InterDisplay-Black.otf', '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf', '/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
        try: return ImageFont.truetype(f, sz)
        except Exception: pass
def fit(img, w, h, fx=0.5, fy=0.5):
    r = max(w / img.width, h / img.height); im = img.resize((int(img.width * r) + 1, int(img.height * r) + 1), Image.LANCZOS)
    l = int((im.width - w) * fx); t = int((im.height - h) * fy); return im.crop((l, t, l + w, t + h))
def logo(w, h, text='WARHEAD', size=None, rot=-4):
    size = size or int(h * 0.8); f = font(size)
    L = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    bb = d.textbbox((0, 0), text, font=f); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    x, y = (w - tw) / 2 - bb[0], (h - th) / 2 - bb[1]
    sh = Image.new('RGBA', (w, h), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh); sd.text((x, y + size * 0.08), text, font=f, fill=(60, 14, 2, 255), stroke_width=max(3, size // 14), stroke_fill=(60, 14, 2, 255))
    sh = sh.filter(ImageFilter.GaussianBlur(2))
    grad = Image.new('RGBA', (w, h)); gd = ImageDraw.Draw(grad)
    for yy in range(h):
        k = min(1, max(0, (yy - y) / max(1, th)))
        c = (255, int(242 - 140 * k), int(122 - 100 * k)) if k < 0.5 else (255, int(176 - 80 * (k - 0.5) * 2), int(46 - 10 * (k - .5)))
        gd.line([(0, yy), (w, yy)], fill=c + (255,))
    mask = Image.new('L', (w, h), 0); ImageDraw.Draw(mask).text((x, y), text, font=f, fill=255)
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0)); out.alpha_composite(sh)
    st = Image.new('RGBA', (w, h), (0, 0, 0, 0)); ImageDraw.Draw(st).text((x, y), text, font=f, fill=(107, 29, 6, 255), stroke_width=max(2, size // 22), stroke_fill=(107, 29, 6, 255)); out.alpha_composite(st)
    out.paste(grad, (0, 0), mask)
    return out.rotate(rot, resample=Image.BICUBIC, expand=False)
def paste(base, lg, x, y): base.paste(lg, (x, y), lg)
# banner 1200x630
ban = fit(big, 1200, 630, 0.5, 0.45); paste(ban, logo(1100, 190), 50, 20); ban.save(OUT + 'banner.jpg', quality=88)
# cover 900x900
cov = fit(big, 900, 900, 0.5, 0.6); paste(cov, logo(860, 200, size=150), 20, 30); cov.save(OUT + 'cover.jpg', quality=88)
# label 1000x800
lab = fit(big, 1000, 800, 0.5, 0.55); paste(lab, logo(880, 200, size=150), 60, 60)
d = ImageDraw.Draw(lab); f = font(34); t = 'Your face. An island. Toy bombs.'; bb = d.textbbox((0, 0), t, font=f)
d.rounded_rectangle((500 - (bb[2] - bb[0]) / 2 - 22, 672, 500 + (bb[2] - bb[0]) / 2 + 22, 728), 26, fill=(9, 32, 48))
d.text((500, 700), t, font=f, fill=(255, 248, 238), anchor='mm'); lab.save(OUT + 'label.jpg', quality=88)
# spine 160x800
sp = Image.new('RGB', (160, 800)); sd = ImageDraw.Draw(sp)
for yy in range(800): k = yy / 800; sd.line([(0, yy), (160, yy)], fill=(int(9 + 30 * k), int(42 + 60 * k), int(63 + 70 * k)))
strip = fit(big, 136, 136, 0.55, 0.45); sp.paste(strip, (12, 84))
txt = logo(520, 150, size=92, rot=0).rotate(90, expand=True); sp.paste(txt, (5, 240), txt); sp.save(OUT + 'spine.jpg', quality=90)
# back 1000x800: soft sea-blue with faint wave lines
bk = Image.new('RGB', (1000, 800), (226, 241, 246)); d = ImageDraw.Draw(bk)
for k in range(16):
    pts = [(x, 30 + k * 50 + 10 * math.sin(x / 60 + k)) for x in range(0, 1001, 8)]
    d.line(pts, fill=(205, 228, 236), width=3)
bk.save(OUT + 'back.jpg', quality=88)
th = fit(big, 1200, 630, 0.5, 0.45); paste(th, logo(1100, 190), 50, 20); th.convert('RGB').save(THUMB, quality=85)
print('art done')
