"""Key art for batch 3 ideas. Each fn(w, h, R) returns an RGBA image (canvas already supersampled).
Keep the important stuff in the top ~60%: the title band covers the bottom."""
import math
from PIL import Image, ImageDraw, ImageFilter

def vg(w, h, a, b):
    im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / max(1, h - 1); d.line([(0, y), (w, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,))
    return im

def C(d, x, y, r, c, **k): d.ellipse([x - r, y - r, x + r, y + r], fill=c, **k)

def glow(im, x, y, r, c, blur):
    g = Image.new("RGBA", im.size); C(ImageDraw.Draw(g), x, y, r, c); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(blur)))
    return ImageDraw.Draw(im)

def stars(d, w, h, R, n, ymax=1.0):
    for _ in range(n): C(d, R.uniform(0, w), R.uniform(0, h * ymax), R.uniform(1, 3), (255, 255, 255, R.randint(60, 220)))

def hot_air(w, h, R):
    im = vg(w, h, (90, 150, 220), (255, 190, 140)); d = ImageDraw.Draw(im)
    for k, (y, c) in enumerate([(.2, (255, 255, 255, 90)), (.38, (255, 240, 220, 90)), (.52, (255, 255, 255, 70))]):
        for x in range(-1, 6):
            xx = x * w * .22 + (k % 2) * w * .1; d.line([(xx, h * y), (xx + w * .12, h * y)], fill=c, width=6)
            d.polygon([(xx + w * .12, h * y - 12), (xx + w * .15, h * y), (xx + w * .12, h * y + 12)], fill=c) if k != 1 else d.polygon([(xx, h * y - 12), (xx - w * .03, h * y), (xx, h * y + 12)], fill=c)
    d.polygon([(0, h * .75), (w * .3, h * .6), (w * .55, h * .72), (w * .8, h * .58), (w, h * .7), (w, h), (0, h)], fill=(90, 130, 90, 255))
    cx, cy, r = w * .5, h * .3, h * .2
    cols = [(230, 70, 60), (255, 200, 70), (230, 70, 60), (255, 200, 70), (230, 70, 60)]
    for i in range(5):
        d.pieslice([cx - r, cy - r, cx + r, cy + r], 180 + i * 36, 180 + (i + 1) * 36, fill=cols[i] + (255,))
    d.ellipse([cx - r, cy - r * .2, cx + r, cy + r * .9], fill=(230, 70, 60, 255))
    for i in range(4): d.chord([cx - r + i * r / 2, cy - r * .2, cx - r + (i + 1) * r / 2, cy + r * .9], 0, 360, fill=(cols[i + 1] if i % 2 else (255, 200, 70)) + (255,))
    d.polygon([(cx - r * .95, cy + r * .4), (cx + r * .95, cy + r * .4), (cx + r * .3, cy + r * 1.2), (cx - r * .3, cy + r * 1.2)], fill=(230, 70, 60, 255))
    for s in (-1, 1): d.line([(cx + s * r * .3, cy + r * 1.2), (cx + s * r * .18, cy + r * 1.5)], fill=(60, 40, 30, 255), width=4)
    d.rectangle([cx - r * .2, cy + r * 1.5, cx + r * .2, cy + r * 1.75], fill=(140, 90, 50, 255))
    d = glow(im, cx, cy + r * 1.3, r * .12, (255, 200, 80, 220), 10)
    return im

def knock_it_off(w, h, R):
    im = vg(w, h, (240, 200, 160), (200, 150, 120)); d = ImageDraw.Draw(im)
    d.rectangle([0, h * .55, w, h], fill=(150, 100, 80, 255))
    d.rectangle([w * .15, h * .4, w * .85, h * .46], fill=(110, 70, 50, 255))
    for x in (.18, .8): d.rectangle([w * x, h * .46, w * x + 16, h * .8], fill=(90, 56, 40, 255))
    d.rectangle([w * .6, h * .26, w * .7, h * .4], fill=(240, 240, 250, 255)); d.arc([w * .68, h * .29, w * .74, h * .36], 270, 90, fill=(240, 240, 250, 255), width=8)
    gx, gy = w * .82, h * .5  # falling glass
    d.polygon([(gx - 20, gy - 40), (gx + 24, gy - 30), (gx + 12, gy + 30), (gx - 26, gy + 20)], fill=(160, 210, 240, 200))
    for k in range(3): d.arc([gx - 60 - k * 18, gy - 60 - k * 18, gx + 10 + k * 18, gy + 10 + k * 18], 200, 250, fill=(90, 56, 40, 160), width=4)
    cx, cy = w * .42, h * .33  # cat
    d.ellipse([cx - 80, cy - 40, cx + 80, cy + 50], fill=(40, 36, 40, 255))
    C(d, cx + 80, cy - 30, 44, (40, 36, 40, 255))
    for s in (-1, 1): d.polygon([(cx + 80 + s * 34, cy - 50), (cx + 80 + s * 40, cy - 100), (cx + 80 + s * 10, cy - 70)], fill=(40, 36, 40, 255))
    for s in (-1, 1): C(d, cx + 80 + s * 16, cy - 34, 7, (250, 220, 90, 255))
    d.line([(cx + 110, cy + 10), (gx - 30, gy - 30)], fill=(40, 36, 40, 255), width=22)
    d.line([(cx - 80, cy), (cx - 140, cy - 80), (cx - 120, cy - 120)], fill=(40, 36, 40, 255), width=18, joint="curve")
    return im

def photobomb(w, h, R):
    im = vg(w, h, (60, 70, 120), (150, 170, 210)); d = ImageDraw.Draw(im)
    d.rectangle([w * .1, h * .25, w * .9, h * .7], fill=(110, 110, 130, 255))
    for x in range(10): d.rectangle([w * .1 + x * w * .08, h * .2, w * .1 + x * w * .08 + w * .05, h * .25], fill=(110, 110, 130, 255))
    d.rectangle([w * .45, h * .45, w * .55, h * .7], fill=(40, 30, 40, 255))
    d.rounded_rectangle([w * .06, h * .1, w * .94, h * .78], radius=20, outline=(255, 255, 255, 230), width=8)
    for (x, y) in [(.1, .14), (.9, .14), (.1, .74), (.9, .74)]:
        d.line([(w * x - 20, h * y), (w * x + 20, h * y)], fill=(255, 255, 255, 255), width=6); d.line([(w * x, h * y - 20), (w * x, h * y + 20)], fill=(255, 255, 255, 255), width=6)
    for k, x in enumerate((.3, .7)):  # tourists
        C(d, w * x, h * .5, 22, (240, 200, 170, 255)); d.rounded_rectangle([w * x - 30, h * .5 + 22, w * x + 30, h * .72], radius=14, fill=[(220, 80, 80, 255), (80, 140, 220, 255)][k])
        d.line([(w * x + 20, h * .58), (w * x + 50, h * .52)], fill=(240, 200, 170, 255), width=10)
    gx, gy = w * .5, h * .4
    ghost = Image.new("RGBA", im.size); g = ImageDraw.Draw(ghost)
    g.ellipse([gx - 60, gy - 80, gx + 60, gy + 40], fill=(255, 255, 255, 200))
    g.polygon([(gx - 60, gy - 20), (gx + 60, gy - 20), (gx + 60, gy + 100), (gx + 30, gy + 80), (gx, gy + 100), (gx - 30, gy + 80), (gx - 60, gy + 100)], fill=(255, 255, 255, 200))
    g.line([(gx + 55, gy), (gx + 100, gy - 60)], fill=(255, 255, 255, 200), width=20)
    for s in (-1, 1): C(g, gx + s * 20, gy - 30, 9, (30, 30, 60, 255))
    g.ellipse([gx - 12, gy - 6, gx + 12, gy + 14], fill=(30, 30, 60, 255))
    im.alpha_composite(ghost)
    return im

def bonsai(w, h, R):
    im = vg(w, h, (235, 228, 210), (210, 200, 180)); d = ImageDraw.Draw(im)
    C(d, w * .74, h * .22, h * .1, (210, 80, 60, 255))
    d.polygon([(w * .3, h * .66), (w * .7, h * .66), (w * .64, h * .76), (w * .36, h * .76)], fill=(60, 80, 110, 255))
    d.rectangle([w * .28, h * .63, w * .72, h * .66], fill=(50, 66, 92, 255))
    def br(x, y, a, L, wd, dep):
        x2, y2 = x + math.cos(a) * L, y + math.sin(a) * L
        d.line([(x, y), (x2, y2)], fill=(90, 60, 40, 255), width=int(wd))
        if dep == 0:
            for _ in range(5): C(d, x2 + R.uniform(-30, 30), y2 + R.uniform(-20, 20), R.uniform(24, 40), (90, 150, 80, 255))
            return
        for da in (-.6, .5): br(x2, y2, a + da + R.uniform(-.2, .2), L * .7, wd * .65, dep - 1)
    br(w * .5, h * .64, -math.pi / 2 - .3, h * .16, 30, 3)
    sx, sy = w * .2, h * .3  # scissors
    for s in (-1, 1): d.line([(sx, sy), (sx + 80, sy + s * 20)], fill=(70, 70, 80, 255), width=8)
    for s in (-1, 1): C(d, sx - 20, sy + s * 22, 18, (0, 0, 0, 0), outline=(200, 60, 60, 255), width=8)
    return im

def paperhanger(w, h, R):
    im = Image.new("RGBA", (w, h), (232, 195, 160, 255)); d = ImageDraw.Draw(im)
    sw = w / 5
    for i in range(5):
        off = 0 if i != 3 else h * .06
        d.rectangle([i * sw, -10 + off, (i + 1) * sw - 3, h], fill=(240, 220, 190, 255))
        for y in range(-2, 9):
            yy = y * h * .14 + off
            for x in (0, .5):
                cx = i * sw + sw * (x + .25); cy = yy + (h * .07 if x else 0)
                C(d, cx, cy, 22, (122, 59, 59, 255)); C(d, cx, cy, 9, (240, 200, 120, 255))
                for a in range(4): C(d, cx + math.cos(a * 1.57) * 34, cy + math.sin(a * 1.57) * 34, 9, (90, 130, 90, 255))
        d.line([((i + 1) * sw - 2, 0), ((i + 1) * sw - 2, h)], fill=(180, 150, 120, 255), width=3)
    d.rectangle([3 * sw, h * .04, 4 * sw, h * .1], fill=(255, 255, 255, 60))
    bx, by = w * .1, h * .3  # brush
    d.rounded_rectangle([bx, by, bx + 120, by + 40], radius=8, fill=(160, 110, 60, 255)); d.rectangle([bx + 120, by + 12, bx + 220, by + 28], fill=(120, 80, 40, 255))
    return im

def cloud_shepherd(w, h, R):
    im = vg(w, h, (140, 200, 240), (210, 235, 250)); d = ImageDraw.Draw(im)
    d.polygon([(0, h * .7), (w * .25, h * .5), (w * .45, h * .66), (w, h * .6), (w, h), (0, h)], fill=(80, 150, 90, 255))
    for i in range(12): d.rectangle([w * (.5 + i * .04), h * .66, w * (.5 + i * .04) + w * .03, h * .9], fill=(200, 180, 80, 255) if i % 2 else (170, 160, 70, 255))
    def cloud(x, y, s, c):
        for dx, dy, r in [(-1, 0, .6), (0, -.4, .8), (1, 0, .6), (.4, .2, .6), (-.4, .2, .6)]: C(d, x + dx * s, y + dy * s, r * s, c)
    cloud(w * .64, h * .26, 70, (110, 120, 140, 255))
    for i in range(14): d.line([(w * .6 + i * 10, h * .36), (w * .6 + i * 10 - 10, h * .5)], fill=(90, 140, 220, 220), width=4)
    cloud(w * .28, h * .2, 50, (255, 255, 255, 255)); cloud(w * .86, h * .3, 36, (255, 255, 255, 255))
    for k in range(4): d.arc([w * .02 - k * 20, h * .14 - k * 20, w * .12 + k * 20, h * .26 + k * 20], 300, 60, fill=(255, 255, 255, 220), width=6)
    return im

def puppeteer(w, h, R):
    im = vg(w, h, (60, 20, 40), (30, 10, 20)); d = ImageDraw.Draw(im)
    for x in (0, w * .82): d.rectangle([x, 0, x + w * .18, h], fill=(170, 40, 50, 255))
    d = glow(im, w * .5, h * .5, h * .3, (255, 220, 160, 120), 40)
    d.rectangle([w * .3, h * .08, w * .7, h * .11], fill=(140, 100, 60, 255)); d.rectangle([w * .48, h * .02, w * .52, h * .16], fill=(140, 100, 60, 255))
    px, py = w * .5, h * .42
    pts = {"head": (px, py - 70), "lh": (px - 90, py - 20), "rh": (px + 80, py - 60), "lf": (px - 40, py + 120), "rf": (px + 50, py + 100)}
    for k, (x, y) in pts.items(): d.line([(w * .3 + (x - w * .3) * .2 + (w * .2 if k == "head" else 0), h * .1), (x, y)], fill=(230, 230, 230, 160), width=2)
    wood = (220, 170, 110, 255)
    d.line([(px, py - 40), (px, py + 40)], fill=wood, width=34)
    for a, b in [((px, py - 30), pts["lh"]), ((px, py - 30), pts["rh"]), ((px, py + 40), pts["lf"]), ((px, py + 40), pts["rf"])]: d.line([a, b], fill=wood, width=14)
    C(d, *pts["head"], 32, wood); C(d, px - 10, py - 76, 4, (40, 20, 20, 255)); C(d, px + 10, py - 76, 4, (40, 20, 20, 255))
    d.polygon([(px - 30, py - 96), (px + 30, py - 96), (px, py - 140)], fill=(60, 90, 200, 255))
    return im

def ferry_pilot(w, h, R):
    im = vg(w, h, (70, 150, 180), (30, 80, 110)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, h * .14], fill=(110, 170, 90, 255)); d.rectangle([0, h * .86, w, h], fill=(110, 170, 90, 255))
    for i in range(40):
        x, y = R.uniform(0, w), R.uniform(h * .16, h * .84); d.line([(x, y), (x + 60, y + 6)], fill=(200, 235, 245, 120), width=4)
    for x in (.2, .7): d.rectangle([w * x, h * .08, w * x + 40, h * .18], fill=(120, 80, 50, 255))
    d.line([(w * .2 + 20, h * .2), (w * .5, h * .48)], fill=(255, 255, 255, 120), width=3)
    bx, by = w * .5, h * .45
    poly = [(-80, -26), (70, -26), (100, 0), (70, 26), (-80, 26)]; a = -.5
    d.polygon([(bx + x * math.cos(a) - y * math.sin(a), by + x * math.sin(a) + y * math.cos(a)) for x, y in poly], fill=(240, 240, 240, 255))
    d.polygon([(bx + x * math.cos(a) - y * math.sin(a), by + x * math.sin(a) + y * math.cos(a)) for x, y in [(-40, -16), (30, -16), (30, 16), (-40, 16)]], fill=(220, 80, 60, 255))
    for k in range(3): d.line([(w * .12, h * (.3 + k * .12)), (w * .34, h * (.32 + k * .12))], fill=(255, 255, 255, 220), width=6); d.polygon([(w * .34, h * (.3 + k * .12)), (w * .37, h * (.325 + k * .12)), (w * .34, h * (.35 + k * .12))], fill=(255, 255, 255, 220))
    return im

def iceberg(w, h, R):
    im = vg(w, h, (190, 225, 245), (150, 200, 230)); d = ImageDraw.Draw(im)
    wl = h * .42
    sea = vg(w, int(h - wl), (40, 110, 160), (10, 40, 80)); im.paste(sea, (0, int(wl))); d = ImageDraw.Draw(im)
    cx = w * .45
    d.polygon([(cx - 120, wl), (cx - 60, wl - 120), (cx + 10, wl - 180), (cx + 60, wl - 90), (cx + 130, wl)], fill=(250, 254, 255, 255))
    d.polygon([(cx - 60, wl - 120), (cx + 10, wl - 180), (cx + 20, wl)], fill=(215, 235, 248, 255))
    d.polygon([(cx - 200, wl), (cx + 230, wl), (cx + 180, wl + 260), (cx - 40, wl + 330), (cx - 230, wl + 200)], fill=(170, 215, 240, 170))
    d.line([(0, wl), (w, wl)], fill=(255, 255, 255, 200), width=4)
    for x in range(3): d.ellipse([w * .78 + x * 26, wl - 30, w * .78 + x * 26 + 18, wl], fill=(20, 20, 30, 255))
    d.line([(cx + 40, wl - 140), (cx + 110, wl - 200)], fill=(80, 80, 90, 255), width=8)
    return im

def bridge_troll(w, h, R):
    im = vg(w, h, (160, 200, 220), (220, 220, 190)); d = ImageDraw.Draw(im)
    d.rectangle([0, h * .58, w, h], fill=(60, 110, 140, 255))
    d.chord([w * .2, h * .2, w * .8, h * .95], 180, 360, fill=(130, 120, 110, 255))
    d.chord([w * .3, h * .36, w * .7, h * .95], 180, 360, fill=(40, 50, 50, 255))
    d.rectangle([0, h * .26, w, h * .32], fill=(120, 110, 100, 255))
    for x in range(12): d.rectangle([x * w / 12, h * .26, x * w / 12 + 4, h * .32], fill=(90, 80, 70, 255))
    tx, ty = w * .5, h * .5
    C(d, tx, ty, 60, (110, 140, 80, 255)); d.ellipse([tx - 80, ty + 30, tx + 80, ty + 160], fill=(110, 140, 80, 255))
    for s in (-1, 1): C(d, tx + s * 22, ty - 10, 12, (255, 240, 180, 255)); C(d, tx + s * 22, ty - 8, 5, (20, 20, 20, 255))
    d.ellipse([tx - 16, ty + 6, tx + 16, ty + 30], fill=(90, 120, 60, 255))
    for s in (-1, 1): d.polygon([(tx + s * 10, ty + 40), (tx + s * 18, ty + 30), (tx + s * 26, ty + 40)], fill=(255, 255, 255, 255))
    C(d, w * .72, h * .2, 18, (230, 190, 150, 255)); d.rectangle([w * .72 - 14, h * .2 + 18, w * .72 + 14, h * .26], fill=(60, 80, 160, 255))
    return im

def paper_boat(w, h, R):
    im = vg(w, h, (90, 110, 130), (60, 70, 85)); d = ImageDraw.Draw(im)
    d.rectangle([0, h * .5, w, h], fill=(70, 70, 76, 255)); d.rectangle([0, h * .44, w, h * .5], fill=(150, 150, 150, 255))
    d.polygon([(0, h * .52), (w, h * .5), (w, h * .62), (0, h * .64)], fill=(80, 120, 160, 255))
    for i in range(60): x, y = R.uniform(0, w), R.uniform(0, h * .44); d.line([(x, y), (x - 8, y + 40)], fill=(200, 220, 240, 140), width=3)
    bx, by = w * .4, h * .53
    d.polygon([(bx - 90, by), (bx + 90, by), (bx + 60, by + 30), (bx - 60, by + 30)], fill=(245, 245, 235, 255))
    d.polygon([(bx - 50, by), (bx, by - 90), (bx + 50, by)], fill=(255, 255, 250, 255)); d.line([(bx, by - 90), (bx, by)], fill=(200, 200, 190, 255), width=3)
    C(d, w * .75, h * .56, 26, (200, 140, 60, 255)); d.ellipse([w * .62, h * .52, w * .68, h * .58], fill=(200, 60, 50, 255))
    d.rectangle([w * .88, h * .5, w * .98, h * .62], fill=(30, 30, 30, 255))
    for i in range(5): d.line([(w * .88, h * .52 + i * 12), (w * .98, h * .52 + i * 12)], fill=(90, 90, 90, 255), width=3)
    return im

def sundial(w, h, R):
    im = vg(w, h, (255, 210, 120), (240, 170, 100)); d = ImageDraw.Draw(im)
    d.arc([w * .1, h * .05, w * .9, h * .9], 190, 350, fill=(255, 240, 200, 160), width=4)
    C(d, w * .24, h * .2, 34, (255, 250, 220, 255))
    d.ellipse([w * .15, h * .42, w * .85, h * .72], fill=(200, 180, 150, 255), outline=(150, 120, 90, 255), width=6)
    cx, cy = w * .5, h * .57
    for i in range(12):
        a = math.pi + i * math.pi / 11; d.line([(cx + math.cos(a) * 200, cy + math.sin(a) * 90), (cx + math.cos(a) * 230, cy + math.sin(a) * 104)], fill=(120, 90, 60, 255), width=5)
    d.polygon([(cx, cy), (cx + 260, cy + 60), (cx + 250, cy + 76)], fill=(90, 60, 40, 120))
    d.polygon([(cx - 6, cy), (cx + 6, cy), (cx + 4, cy - 110), (cx - 4, cy - 100)], fill=(100, 80, 60, 255))
    C(d, w * .82, h * .66, 14, (230, 80, 60, 255))
    return im

def pack_it(w, h, R):
    im = vg(w, h, (79, 163, 165), (36, 56, 74)); d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = w * .2, h * .2, w * .8, h * .66
    d.rounded_rectangle([x0, y0, x1, y1], radius=30, fill=(120, 60, 40, 255), outline=(70, 36, 24, 255), width=10)
    d.rounded_rectangle([x0 + 20, y0 + 20, x1 - 20, y1 - 20], radius=16, fill=(230, 210, 180, 255))
    items = [((x0 + 30, y0 + 30, x0 + 220, y0 + 120), (220, 80, 80)), ((x0 + 230, y0 + 30, x0 + 380, y0 + 160), (80, 120, 210)),
             ((x0 + 390, y0 + 30, x1 - 30, y0 + 100), (240, 200, 70)), ((x0 + 30, y0 + 130, x0 + 220, y1 - 30), (90, 170, 100)),
             ((x0 + 390, y0 + 110, x1 - 30, y1 - 30), (160, 100, 200))]
    for (a, b, c, e), col in items: d.rounded_rectangle([a, b, c, e], radius=12, fill=col + (255,))
    for k in range(3): d.ellipse([x0 + 240 + k * 44, y0 + 180, x0 + 276 + k * 44, y0 + 226], fill=(255, 250, 235, 255), outline=(200, 180, 150, 255), width=3)
    d.rounded_rectangle([w * .44, h * .13, w * .56, h * .2], radius=14, outline=(70, 36, 24, 255), width=12)
    d.line([(w * .84, h * .2), (w * .9, h * .6)], fill=(40, 40, 50, 255), width=10); d.arc([w * .8, h * .14, w * .88, h * .24], 180, 360, fill=(40, 40, 50, 255), width=10)
    return im

def lost_and_found(w, h, R):
    im = vg(w, h, (70, 56, 48), (40, 32, 28)); d = ImageDraw.Draw(im)
    for k in range(3):
        y = h * (.24 + k * .2); d.rectangle([w * .05, y, w * .95, y + 14], fill=(150, 110, 70, 255))
        x = w * .07
        while x < w * .9:
            kind = R.randint(0, 3); col = R.choice([(220, 80, 80), (80, 140, 220), (240, 200, 80), (120, 190, 120), (200, 120, 200)]) + (255,)
            if kind == 0: d.line([(x + 20, y), (x + 20, y - 110)], fill=col, width=8); d.arc([x + 20, y - 120, x + 50, y - 90], 180, 360, fill=col, width=8); x += 70
            elif kind == 1: d.rounded_rectangle([x, y - 60, x + 70, y], radius=10, fill=col); x += 90
            elif kind == 2: C(d, x + 30, y - 30, 30, col); x += 80
            else: d.rectangle([x, y - 90, x + 50, y], fill=col); d.rectangle([x + 5, y - 85, x + 45, y - 70], fill=(255, 255, 255, 120)); x += 70
            d.rectangle([x - 26, y - 20, x - 10, y - 4], fill=(250, 240, 210, 255))
    d.rounded_rectangle([w * .66, h * .06, w * .94, h * .16], radius=8, fill=(240, 200, 60, 255))
    return im

def sandbar(w, h, R):
    im = vg(w, h, (150, 200, 230), (240, 220, 170)); d = ImageDraw.Draw(im)
    d.rectangle([0, h * .3, w, h], fill=(240, 212, 154, 255))
    d.polygon([(0, h * .3), (w, h * .3), (w, h * .42), (w * .6, h * .4), (w * .3, h * .45), (0, h * .4)], fill=(58, 124, 165, 255))
    for k in range(4): d.arc([w * .05 + k * w * .22, h * .37, w * .25 + k * w * .22, h * .47], 0, 180, fill=(255, 255, 255, 220), width=6)
    cx, cy = w * .5, h * .56
    for dx in (-90, 90): d.rectangle([cx + dx - 34, cy - 110, cx + dx + 34, cy + 40], fill=(220, 180, 110, 255))
    d.rectangle([cx - 70, cy - 70, cx + 70, cy + 40], fill=(225, 190, 120, 255)); d.polygon([(cx - 6, cy - 150), (cx + 30, cy - 135), (cx - 6, cy - 120)], fill=(220, 70, 60, 255)); d.line([(cx - 6, cy - 150), (cx - 6, cy - 70)], fill=(100, 70, 40, 255), width=4)
    d.arc([cx - 220, cy - 120, cx + 220, cy + 140], 190, 350, fill=(100, 150, 190, 255), width=18)
    return im

def dust_motes(w, h, R):
    im = vg(w, h, (60, 44, 34), (30, 22, 18)); d = ImageDraw.Draw(im)
    d.rectangle([w * .1, h * .08, w * .24, h * .26], fill=(255, 240, 200, 255))
    beam = Image.new("RGBA", im.size); b = ImageDraw.Draw(beam)
    b.polygon([(w * .1, h * .08), (w * .24, h * .08), (w * .9, h * .95), (w * .5, h * .95)], fill=(255, 220, 140, 70))
    im.alpha_composite(beam.filter(ImageFilter.GaussianBlur(16))); d = ImageDraw.Draw(im)
    for i in range(500):
        t = R.random(); x = w * (.17 + .53 * t) + R.gauss(0, 50); y = h * (.17 + .7 * t) + R.gauss(0, 30)
        C(d, x, y, R.uniform(1, 4), (255, 240, 200, R.randint(80, 230)))
    for i in range(120):  # swirl into a heart
        a = R.uniform(0, 2 * math.pi); x = 16 * math.sin(a) ** 3; y = -(13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))
        C(d, w * .52 + x * 9, h * .42 + y * 9, R.uniform(2, 5), (255, 250, 220, 240))
    return im

def dream_diner(w, h, R):
    im = vg(w, h, (43, 29, 74), (20, 14, 40)); d = ImageDraw.Draw(im); stars(d, w, h, R, 80, .5)
    d.rectangle([0, h * .5, w, h], fill=(60, 40, 80, 255))
    for x in range(10): d.rectangle([x * w / 10, h * .5, x * w / 10 + w / 20, h * .56], fill=(240, 240, 240, 255))
    d.rounded_rectangle([w * .2, h * .12, w * .8, h * .26], radius=20, outline=(255, 111, 163, 255), width=8)
    from PIL import ImageFont
    try: f = ImageFont.truetype("/usr/share/fonts/opentype/inter/InterDisplay-Black.otf", int(h * .08))
    except Exception: f = ImageFont.load_default()
    d.text((w * .5, h * .19), "OPEN 3AM", font=f, fill=(255, 150, 200, 255), anchor="mm")
    cx, cy = w * .5, h * .44
    d.ellipse([cx - 120, cy - 20, cx + 120, cy + 30], fill=(240, 240, 250, 255))
    for (x, y, r, c) in [(-40, -40, 36, (140, 200, 255)), (30, -60, 30, (255, 220, 120)), (0, -100, 24, (200, 150, 255))]: C(d, cx + x, cy + y, r, c + (230,))
    d.polygon([(cx + 40, cy - 140), (cx + 60, cy - 170), (cx + 80, cy - 140)], fill=(255, 255, 255, 220))
    return im

def dispatcher(w, h, R):
    im = vg(w, h, (140, 190, 140), (100, 150, 100)); d = ImageDraw.Draw(im)
    d.line([(0, h * .4), (w, h * .4)], fill=(80, 70, 60, 255), width=14)
    d.line([(w * .3, h * .4), (w * .4, h * .26), (w * .6, h * .26), (w * .7, h * .4)], fill=(80, 70, 60, 255), width=14, joint="curve")
    for x in range(0, w, 30): d.line([(x, h * .4 - 14), (x, h * .4 + 14)], fill=(110, 90, 70, 255), width=6)
    for (x, y, c) in [(.12, .4, (214, 73, 63)), (.5, .26, (60, 110, 200)), (.86, .4, (240, 190, 60))]:
        d.rounded_rectangle([w * x - 60, h * y - 26, w * x + 60, h * y + 10], radius=10, fill=c + (255,)); d.rectangle([w * x - 40, h * y - 18, w * x + 40, h * y - 4], fill=(220, 240, 255, 255))
    d.rectangle([w * .29, h * .2, w * .31, h * .36], fill=(40, 40, 40, 255)); C(d, w * .3, h * .2, 14, (90, 220, 90, 255))
    d.rectangle([w * .69, h * .2, w * .71, h * .36], fill=(40, 40, 40, 255)); C(d, w * .7, h * .2, 14, (230, 60, 50, 255))
    d.polygon([(0, h * .2), (w * .2, h * .08), (w * .4, h * .16), (w * .7, h * .04), (w, h * .14), (w, 0), (0, 0)], fill=(120, 150, 180, 255))
    return im

def mycelium(w, h, R):
    im = vg(w, h, (60, 46, 32), (20, 16, 12)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, h * .2], fill=(170, 200, 140, 255))
    trees = [w * .15, w * .5, w * .85]
    for x in trees:
        d.rectangle([x - 16, h * .02, x + 16, h * .22], fill=(90, 60, 40, 255)); C(d, x, h * .02, 60, (60, 120, 60, 255))
    for i in range(160):
        a, b = R.choice(trees), R.choice(trees)
        x, y = a + R.uniform(-40, 40), h * .22; pts = [(x, y)]
        for k in range(10): x += (b - a) / 10 + R.uniform(-20, 20); y += R.uniform(-10, 30); pts.append((x, min(y, h * .7)))
        d.line(pts, fill=(240, 230, 200, R.randint(40, 140)), width=2)
    for i in range(40): C(d, R.uniform(0, w), R.uniform(h * .25, h * .65), 4, (255, 220, 120, 220))
    for x in (.32, .7): d.chord([w * x - 30, h * .16, w * x + 30, h * .24], 180, 360, fill=(220, 90, 70, 255)); d.rectangle([w * x - 6, h * .2, w * x + 6, h * .22], fill=(240, 230, 210, 255))
    return im

def quiet_library(w, h, R):
    im = vg(w, h, (90, 64, 48), (50, 36, 28)); d = ImageDraw.Draw(im)
    for k in range(3):
        y = h * (.16 + k * .16); d.rectangle([0, y + 90, w, y + 102], fill=(130, 90, 60, 255))
        x = 0
        while x < w:
            bw = R.randint(18, 40); d.rectangle([x, y + R.randint(10, 30), x + bw - 3, y + 90], fill=R.choice([(168, 196, 138), (190, 80, 70), (80, 110, 160), (220, 190, 120), (120, 80, 120)]) + (255,)); x += bw
    cx, cy = w * .5, h * .4
    d.ellipse([cx - 110, cy - 110, cx + 110, cy + 110], fill=(255, 255, 255, 235))
    C(d, cx, cy + 30, 40, (240, 200, 170, 255)); d.rectangle([cx - 10, cy - 70, cx + 10, cy + 20], fill=(240, 200, 170, 255)); C(d, cx, cy - 70, 10, (240, 200, 170, 255))
    from PIL import ImageFont
    try: f = ImageFont.truetype("/usr/share/fonts/opentype/inter/InterDisplay-Black.otf", 60)
    except Exception: f = ImageFont.load_default()
    d.text((cx + 170, cy - 60), "SHH!", font=f, fill=(255, 255, 255, 255), anchor="mm")
    return im

def tea_ceremony(w, h, R):
    im = vg(w, h, (200, 220, 190), (150, 180, 140)); d = ImageDraw.Draw(im)
    d.rectangle([0, h * .55, w, h], fill=(110, 90, 70, 255))
    cx, cy = w * .58, h * .5
    d.chord([cx - 90, cy - 60, cx + 90, cy + 80], 0, 180, fill=(60, 80, 70, 255)); d.ellipse([cx - 90, cy - 20, cx + 90, cy + 20], fill=(140, 170, 80, 255))
    tx, ty = w * .34, h * .26
    d.ellipse([tx - 90, ty - 60, tx + 90, ty + 70], fill=(50, 50, 55, 255)); d.rectangle([tx - 20, ty - 80, tx + 20, ty - 56], fill=(50, 50, 55, 255))
    d.polygon([(tx + 70, ty - 10), (tx + 170, ty - 50), (tx + 176, ty - 36), (tx + 80, ty + 20)], fill=(50, 50, 55, 255))
    d.line([(tx + 176, ty - 40), (cx - 10, cy - 10)], fill=(170, 200, 110, 230), width=8, joint="curve")
    for k in range(3): d.arc([cx - 40 + k * 30, cy - 160, cx + k * 30, cy - 60], 200, 340, fill=(255, 255, 255, 140), width=4)
    return im

def kintsugi(w, h, R):
    im = vg(w, h, (30, 42, 58), (14, 20, 30)); d = ImageDraw.Draw(im)
    cx, cy = w * .5, h * .38
    d.chord([cx - 220, cy - 140, cx + 220, cy + 160], 0, 180, fill=(220, 225, 230, 255)); d.ellipse([cx - 220, cy - 40, cx + 220, cy + 30], fill=(190, 200, 210, 255))
    gold = (232, 195, 106, 255)
    for (pts) in [[(cx - 160, cy + 10), (cx - 100, cy + 60), (cx - 120, cy + 110)], [(cx + 40, cy + 10), (cx + 20, cy + 70), (cx + 70, cy + 120), (cx + 50, cy + 150)], [(cx + 180, cy + 20), (cx + 120, cy + 70)]]:
        d.line(pts, fill=gold, width=8, joint="curve")
    d = glow(im, cx, cy + 60, 160, (232, 195, 106, 60), 40)
    for (x, y) in [(.18, .66), (.8, .64)]: d.polygon([(w * x, h * y), (w * x + 60, h * y - 20), (w * x + 40, h * y + 30)], fill=(220, 225, 230, 255))
    return im

def thread(w, h, R):
    im = vg(w, h, (245, 236, 220), (230, 218, 198)); d = ImageDraw.Draw(im)
    cx, cy, r = w * .5, h * .38, h * .3
    d.ellipse([cx - r - 20, cy - r - 20, cx + r + 20, cy + r + 20], outline=(170, 120, 70, 255), width=20)
    pts = []
    for i in range(60):
        a = i / 60 * 2 * math.pi; rr = r * .6 * (1 - math.sin(a)) * .9 + 10
        x = 16 * math.sin(a) ** 3; y = -(13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))
        pts.append((cx + x * r / 18, cy + y * r / 18))
    for i in range(0, len(pts) - 1, 2): d.line([pts[i], pts[i + 1]], fill=(224, 108, 117, 255), width=8)
    d.line([pts[-1], (cx + r * .9, cy - r * .9), (w * .9, h * .1)], fill=(224, 108, 117, 255), width=4)
    d.line([(w * .86, h * .06), (w * .94, h * .16)], fill=(160, 160, 170, 255), width=6)
    return im

def avalanche_patrol(w, h, R):
    im = vg(w, h, (120, 160, 210), (200, 220, 240)); d = ImageDraw.Draw(im)
    d.polygon([(0, h * .8), (w * .45, h * .08), (w, h * .7), (w, h), (0, h)], fill=(240, 245, 255, 255))
    d.polygon([(w * .45, h * .08), (w * .6, h * .3), (w * .5, h * .5), (w * .4, h * .3)], fill=(210, 225, 245, 255))
    for k in range(5): d.line([(w * .2 + k * 30, h * (.5 + k * .04)), (w * .7 + k * 20, h * (.42 + k * .05))], fill=(180, 200, 230, 255), width=3)
    for i in range(60): C(d, w * .58 + R.gauss(0, 40), h * .38 + R.gauss(0, 30), R.uniform(8, 24), (255, 255, 255, 220))
    d.line([(w * .55, h * .3), (w * .6, h * .2)], fill=(220, 60, 50, 255), width=6); C(d, w * .6, h * .2, 10, (255, 200, 60, 255))
    d.polygon([(w * .18, h * .62), (w * .3, h * .62), (w * .24, h * .5)], fill=(230, 80, 60, 255))
    return im

def crowd_conductor(w, h, R):
    im = vg(w, h, (60, 20, 30), (20, 10, 20)); d = ImageDraw.Draw(im)
    d = glow(im, w * .5, h * .3, h * .3, (255, 220, 160, 90), 50)
    for row in range(3):
        for k in range(9):
            x = w * (.1 + k * .1); y = h * (.42 + row * .08)
            C(d, x, y - 26, 14, (40, 30, 40, 255)); d.rounded_rectangle([x - 18, y - 12, x + 18, y + 20], radius=8, fill=(40, 30, 40, 255))
    cx, cy = w * .5, h * .3
    C(d, cx, cy - 60, 24, (240, 200, 170, 255)); d.polygon([(cx - 40, cy - 30), (cx + 40, cy - 30), (cx + 30, cy + 70), (cx - 30, cy + 70)], fill=(20, 20, 24, 255))
    d.line([(cx + 30, cy - 20), (cx + 90, cy - 80)], fill=(20, 20, 24, 255), width=16); d.line([(cx + 90, cy - 80), (cx + 160, cy - 130)], fill=(255, 255, 255, 255), width=4)
    for k in range(3): d.arc([cx + 100 - k * 20, cy - 170 - k * 20, cx + 220 + k * 20, cy - 60 + k * 20], 220, 320, fill=(255, 230, 160, 160), width=4)
    return im

SCENES3 = {"hot-air": hot_air, "knock-it-off": knock_it_off, "photobomb": photobomb, "bonsai": bonsai, "paperhanger": paperhanger,
           "cloud-shepherd": cloud_shepherd, "puppeteer": puppeteer, "ferry-pilot": ferry_pilot, "iceberg": iceberg,
           "bridge-troll": bridge_troll, "paper-boat": paper_boat, "sundial": sundial, "pack-it": pack_it,
           "lost-and-found": lost_and_found, "sandbar": sandbar, "dust-motes": dust_motes, "dream-diner": dream_diner,
           "dispatcher": dispatcher, "mycelium": mycelium, "quiet-library": quiet_library, "tea-ceremony": tea_ceremony,
           "kintsugi": kintsugi, "thread": thread, "avalanche-patrol": avalanche_patrol, "crowd-conductor": crowd_conductor}
