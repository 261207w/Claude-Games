"""Cartridge art for a demo game from one clean screenshot.
python3 -I games-src/_demo-shell/make_art.py <id> <screenshot.png> <x0,y0,x1,y1 crop> ; run from the repo root.
Writes public/games/<id>/{label,cover,banner,spine,back}.jpg"""
import sys, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
gid, shot, box = sys.argv[1], sys.argv[2], [int(v) for v in sys.argv[3].split(",")]
meta = json.load(open(f"games-src/{gid}/meta.json"))
name, col = meta["name"], meta["color"]
src = Image.open(shot).convert("RGB").crop(box)
F = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
def font(sz): return ImageFont.truetype(F, sz)
def fit(w, h):
    s = max(w / src.width, h / src.height); im = src.resize((round(src.width * s), round(src.height * s)), Image.LANCZOS)
    l, t = (im.width - w) // 2, (im.height - h) // 2; return im.crop((l, t, l + w, t + h))
def hazard(d, x0, y0, x1, y1, st=18):
    d.rectangle([x0, y0, x1, y1], fill="#ffc93c")
    for k in range(x0 - (y1 - y0), x1, st * 2): d.polygon([(k, y1), (k + st, y1), (k + st + (y1 - y0), y0), (k + (y1 - y0), y0)], fill="#1b1c22")
def titled(w, h, sz, demo=False):
    im = fit(w, h); g = Image.new("L", (w, h), 0); gd = ImageDraw.Draw(g)
    for y in range(h): gd.line([(0, y), (w, y)], fill=int(200 * max(0, (y - h * .45) / (h * .55)) ** 1.3))
    im = Image.composite(Image.new("RGB", (w, h), "#06080c"), im, g); d = ImageDraw.Draw(im)
    f = font(sz); tw = d.textlength(name, font=f)
    while tw > w * .9: sz -= 4; f = font(sz); tw = d.textlength(name, font=f)
    d.text(((w - tw) / 2 + 3, h - sz * 1.45 + 3), name, font=f, fill="#000")
    d.text(((w - tw) / 2, h - sz * 1.45), name, font=f, fill=col)
    if demo:
        hazard(d, 0, 0, w, max(10, h // 40))
    return im
out = f"public/games/{gid}/"
titled(1000, 800, 120).save(out + "label.jpg", quality=86)
titled(900, 900, 120).save(out + "cover.jpg", quality=86)
titled(1200, 630, 110).save(out + "banner.jpg", quality=86)
# spine: art strip, vertical name
sp = fit(160, 800); sp = ImageEnhance.Brightness(sp).enhance(.55); d = ImageDraw.Draw(sp)
t = Image.new("RGBA", (760, 160), (0, 0, 0, 0)); td = ImageDraw.Draw(t); sz = 92; f = font(sz)
while td.textlength(name, font=f) > 700: sz -= 4; f = font(sz)
tw = td.textlength(name, font=f); td.text(((760 - tw) / 2 + 3, (160 - sz) / 2 - 6 + 3), name, font=f, fill="#000"); td.text(((760 - tw) / 2, (160 - sz) / 2 - 6), name, font=f, fill=col)
t = t.rotate(90, expand=True); sp.paste(t, (0, 20), t)
sp.save(out + "spine.jpg", quality=88)
# back: plain dark with a faint pattern from the game's own art
bk = fit(1000, 800).filter(ImageFilter.GaussianBlur(28)); bk = ImageEnhance.Brightness(bk).enhance(.32); bk = ImageEnhance.Color(bk).enhance(.6)
bk.save(out + "back.jpg", quality=84)
print("art", gid)
