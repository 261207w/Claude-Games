#!/usr/bin/env python3
"""Build the idea shelf: public/ideas.json, public/ideas/<id>/{spine,label}.jpg, games-src/ideas/batches/batch-N.md.
Run from the repo root:  python3 -I games-src/ideas/build.py"""
import json, math, os, random, sys, datetime
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, HERE)
from pool import BATCH, POOL, SHELF  # noqa: E402
from scenes3 import SCENES3  # noqa: E402
from scenes4 import poster  # noqa: E402
from pool import PLATFORMS, ART4, ROUND2  # noqa: E402

FD = "/usr/share/fonts"
def font(names, size):
    for n in names:
        for dp, _, fs in os.walk(FD):
            if n in fs:
                return ImageFont.truetype(os.path.join(dp, n), size)
    return ImageFont.load_default()
TITLE = ["InterDisplay-Black.otf", "DejaVuSans-Bold.ttf"]
SERIF = ["Caladea-Bold.ttf", "DejaVuSerif-Bold.ttf"]
MONO = ["DejaVuSansMono-Bold.ttf"]
SMALL = ["Inter-Bold.otf", "DejaVuSans-Bold.ttf"]

S = 2  # supersample

def hexc(h, a=255):
    h = h.lstrip("#"); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)
def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))
def vgrad(w, h, c1, c2):
    im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=mix(c1, c2, y / max(1, h - 1)))
    return im
def layer(w, h):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)

# ---------- scenes: each draws key art on a w x h canvas (already supersampled) ----------
def sc_glasshouse(w, h, R):
    im = vgrad(w, h, (12, 20, 34, 255), (30, 40, 52, 255))
    st, d = layer(w, h)
    for i in range(40):  # street lights / windows bokeh
        x, y, r = R.uniform(0, w), R.uniform(h * .35, h), R.uniform(10, 46) * S / 2
        c = R.choice([(255, 190, 90), (255, 120, 80), (120, 200, 255), (255, 240, 200)])
        d.ellipse([x - r, y - r, x + r, y + r], fill=c + (230,))
    for i in range(6):  # buildings
        x = i * w / 6; bh = R.uniform(.25, .55) * h
        d.rectangle([x, h - bh, x + w / 6 - 8 * S, h], fill=(18, 24, 36, 230))
        for k in range(18):
            wx, wy = x + R.uniform(10, w / 6 - 30) , h - bh + R.uniform(10, bh - 20)
            d.rectangle([wx, wy, wx + 14 * S, wy + 18 * S], fill=(255, 200, 110, R.choice([0, 200, 230])))
    st = st.filter(ImageFilter.GaussianBlur(3 * S))
    im.alpha_composite(st)
    fog = im.filter(ImageFilter.GaussianBlur(28 * S))
    fog.alpha_composite(Image.new("RGBA", (w, h), (205, 218, 228, 185)))
    mask = Image.new("L", (w, h), 0); md = ImageDraw.Draw(mask)
    pts = [(w * (.18 + .62 * t), h * (.48 + .12 * math.sin(t * 7))) for t in [i / 30 for i in range(31)]]
    md.line(pts, fill=255, width=int(h * .2), joint="curve")
    for p in (pts[0], pts[-1]):
        r = h * .1; md.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(10 * S))
    out = Image.composite(im, fog, mask)
    dd = ImageDraw.Draw(out)
    for i in range(26):  # drips
        x = R.uniform(0, w); y = R.uniform(0, h * .7); L = R.uniform(40, 200) * S / 2
        dd.line([(x, y), (x + R.uniform(-4, 4), y + L)], fill=(230, 240, 250, 120), width=3 * S)
        dd.ellipse([x - 5 * S, y + L - 5 * S, x + 5 * S, y + L + 5 * S], fill=(240, 248, 255, 170))
    return out

def sc_counterweight(w, h, R):
    im = vgrad(w, h, (244, 234, 212, 255), (226, 208, 178, 255)); d = ImageDraw.Draw(im)
    cols = [(192, 64, 42), (30, 30, 30), (232, 176, 40), (40, 84, 160), (192, 64, 42)]
    def arm(x, y, span, depth, tilt):
        if depth == 0: return
        x1, y1 = x - span / 2, y + math.sin(tilt) * span / 2 * -1
        x2, y2 = x + span / 2, y + math.sin(tilt) * span / 2
        d.line([(x, y - h * .09), (x, y)], fill=(40, 40, 40), width=2 * S)
        d.line([(x1, y1), (x2, y2)], fill=(30, 30, 30), width=4 * S)
        for i, (ex, ey) in enumerate([(x1, y1), (x2, y2)]):
            if depth == 1 or R.random() < .35:
                r = R.uniform(.035, .07) * h; c = R.choice(cols)
                d.line([(ex, ey), (ex, ey + h * .06)], fill=(40, 40, 40), width=2 * S)
                cy = ey + h * .06 + r
                if R.random() < .5: d.ellipse([ex - r, cy - r, ex + r, cy + r], fill=c)
                else: d.polygon([(ex, cy - r * 1.2), (ex + r, cy + r * .8), (ex - r, cy + r * .8)], fill=c)
            else:
                arm(ex, ey + h * .14, span * .55, depth - 1, R.uniform(-.25, .25))
    arm(w * .5, h * .2, w * .5, 3, .08)
    d.line([(w * .5, 0), (w * .5, h * .11)], fill=(40, 40, 40), width=2 * S)
    return im

def sc_murmuration(w, h, R):
    im = vgrad(w, h, (58, 42, 92, 255), (240, 150, 80, 255)); d = ImageDraw.Draw(im)
    sun = (w * .7, h * .78); r = h * .16
    d.ellipse([sun[0] - r, sun[1] - r, sun[0] + r, sun[1] + r], fill=(255, 210, 120, 255))
    d.rectangle([0, h * .86, w, h], fill=(40, 26, 44, 255))
    for i in range(2600):
        t = R.uniform(0, 2 * math.pi); k = R.gauss(0, 1)
        x = w * (.42 + .28 * math.cos(t) * (1 + .15 * math.sin(3 * t))) + R.gauss(0, w * .012) * (1 + abs(k) * .3)
        y = h * (.42 + .2 * math.sin(2 * t) * .9) + R.gauss(0, h * .016)
        s = R.uniform(1.2, 2.6) * S
        d.line([(x - s * 1.6, y - s * .6), (x, y), (x + s * 1.6, y - s * .6)], fill=(26, 18, 30, 235), width=max(1, int(s * .8)))
    hx, hy = w * .86, h * .18  # hawk
    d.polygon([(hx - 40 * S, hy - 8 * S), (hx, hy + 6 * S), (hx + 40 * S, hy - 8 * S), (hx, hy + 18 * S)], fill=(20, 12, 20, 255))
    return im

def sc_rootbound(w, h, R):
    im = vgrad(w, h, (110, 76, 48, 255), (30, 20, 12, 255)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, h * .14], fill=(150, 200, 230, 255))
    d.rectangle([0, h * .12, w, h * .16], fill=(70, 130, 60, 255))
    for i in range(500):
        x, y = R.uniform(0, w), R.uniform(h * .16, h); r = R.uniform(1, 4) * S
        d.ellipse([x - r, y - r, x + r, y + r], fill=(0, 0, 0, 60) if R.random() < .5 else (180, 140, 100, 70))
    for i in range(9):
        x, y = R.uniform(0, w), R.uniform(h * .3, h); rx, ry = R.uniform(30, 80) * S, R.uniform(20, 50) * S
        d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=(120, 116, 110, 255), outline=(80, 76, 70, 255), width=3 * S)
    wx, wy = w * .74, h * .56
    d.ellipse([wx - 120 * S, wy - 34 * S, wx + 120 * S, wy + 34 * S], fill=(60, 140, 200, 255))
    d.ellipse([wx - 90 * S, wy - 18 * S, wx + 40 * S, wy], fill=(130, 200, 240, 255))
    def root(x, y, ang, L, wd, depth):
        pts = [(x, y)]
        for k in range(int(L)):
            ang += R.uniform(-.18, .18) + (math.pi / 2 - ang) * .04
            x += math.cos(ang) * 6 * S; y += math.sin(ang) * 6 * S; pts.append((x, y))
            if depth < 3 and R.random() < .04:
                root(x, y, ang + R.choice([-.9, .9]), L * .5, max(2, wd * .55), depth + 1)
        d.line(pts, fill=(236, 220, 190, 255), width=int(wd), joint="curve")
    root(w * .42, h * .15, math.pi / 2, 90, 9 * S, 0)
    d.ellipse([w * .42 - 14 * S, h * .1, w * .42 + 14 * S, h * .1 + 26 * S], fill=(120, 70, 30, 255))
    d.line([(w * .42, h * .11), (w * .42 - 20 * S, h * .02)], fill=(90, 170, 70, 255), width=5 * S)
    return im

def sc_night_dial(w, h, R):
    im = vgrad(w, h, (26, 20, 16, 255), (10, 8, 6, 255)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([w * .12, h * .2, w * .88, h * .86], radius=40 * S, fill=(120, 70, 36, 255), outline=(60, 34, 18, 255), width=6 * S)
    d.rounded_rectangle([w * .17, h * .27, w * .83, h * .52], radius=16 * S, fill=(255, 196, 110, 255))
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
    gd.rounded_rectangle([w * .14, h * .22, w * .86, h * .58], radius=30 * S, fill=(255, 160, 60, 110))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(30 * S)))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([w * .17, h * .27, w * .83, h * .52], radius=16 * S, fill=(255, 210, 140, 255))
    f = font(MONO, 22 * S)
    for i, n in enumerate(["88", "92", "96", "100", "104", "108"]):
        x = w * (.21 + i * .11)
        d.line([(x, h * .42), (x, h * .48)], fill=(70, 40, 20, 255), width=3 * S)
        d.text((x, h * .38), n, font=f, fill=(70, 40, 20, 255), anchor="mm")
        for k in range(1, 5):
            xx = x + k * w * .022
            if xx < w * .8: d.line([(xx, h * .45), (xx, h * .48)], fill=(70, 40, 20, 255), width=2 * S)
    d.line([(w * .58, h * .29), (w * .58, h * .5)], fill=(200, 30, 20, 255), width=5 * S)
    for x in (.32, .68):
        cx, cy, r = w * x, h * .7, h * .1
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(40, 26, 16, 255), outline=(200, 160, 100, 255), width=4 * S)
        d.line([(cx, cy), (cx + r * .7, cy - r * .7)], fill=(220, 190, 140, 255), width=5 * S)
    for i in range(70):  # static waves
        x = R.uniform(w * .05, w * .95); y = R.uniform(h * .03, h * .17); L = R.uniform(10, 40) * S
        d.line([(x, y), (x + L, y)], fill=(255, 196, 110, R.randint(40, 160)), width=2 * S)
    return im

def sc_porchlight(w, h, R):
    im = vgrad(w, h, (10, 16, 36, 255), (26, 34, 54, 255)); d = ImageDraw.Draw(im)
    cx, cy = w * .5, h * .4
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
    for r, a in [(h * .5, 40), (h * .32, 70), (h * .18, 140)]:
        gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 210, 110, a))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(26 * S))); d = ImageDraw.Draw(im)
    d.rectangle([cx - 46 * S, cy - 90 * S, cx + 46 * S, cy - 70 * S], fill=(30, 30, 30, 255))
    d.ellipse([cx - 40 * S, cy - 74 * S, cx + 40 * S, cy + 30 * S], fill=(255, 238, 180, 255))
    d.rectangle([0, h * .85, w, h], fill=(14, 22, 20, 255))
    for i in range(14):
        x = R.uniform(0, w); hh = R.uniform(30, 90) * S
        d.polygon([(x - 30 * S, h * .86), (x, h * .86 - hh), (x + 30 * S, h * .86)], fill=(18, 30, 26, 255))
    for i in range(16):
        a = R.uniform(0, 2 * math.pi); dist = R.uniform(.12, .38) * h
        x, y = cx + math.cos(a) * dist * 1.4, cy + math.sin(a) * dist
        s = R.uniform(8, 16) * S; c = R.choice([(230, 220, 200), (200, 170, 130), (170, 210, 160), (240, 200, 220)])
        d.ellipse([x - s, y - s * .6, x, y + s * .6], fill=c + (255,)); d.ellipse([x, y - s * .6, x + s, y + s * .6], fill=c + (255,))
        d.line([(x, y - s * .7), (x, y + s * .7)], fill=(60, 50, 40, 255), width=2 * S)
    bx, by = w * .13, h * .2
    d.polygon([(bx - 50 * S, by), (bx - 20 * S, by - 10 * S), (bx, by + 4 * S), (bx + 20 * S, by - 10 * S), (bx + 50 * S, by), (bx, by + 22 * S)], fill=(4, 6, 12, 255))
    return im

def sc_gravity_choir(w, h, R):
    im = vgrad(w, h, (14, 10, 40, 255), (4, 4, 14, 255)); d = ImageDraw.Draw(im)
    for i in range(300):
        x, y, r = R.uniform(0, w), R.uniform(0, h), R.uniform(.5, 2) * S
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, R.randint(60, 220)))
    cx, cy = w * .5, h * .5
    cols = [(255, 120, 160), (120, 220, 255), (255, 210, 90), (170, 255, 140), (200, 150, 255)]
    for i, (rx, ry) in enumerate([(.12, .1), (.2, .16), (.29, .23), (.37, .3), (.45, .37)]):
        a, b = w * rx, h * ry * 1.1
        d.ellipse([cx - a, cy - b, cx + a, cy + b], outline=cols[i] + (110,), width=2 * S)
        t = R.uniform(0, 2 * math.pi); px, py = cx + a * math.cos(t), cy + b * math.sin(t); pr = (10 + i * 3) * S
        d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=cols[i] + (255,))
        nf = font(["DejaVuSans.ttf"], 34 * S)
        d.text((px + pr + 6 * S, py - pr - 18 * S), R.choice(["♪", "♫"]), font=nf, fill=cols[i] + (230,))
    glow = Image.new("RGBA", (w, h)); gd = ImageDraw.Draw(glow); r = h * .14
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 220, 150, 200))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(20 * S))); d = ImageDraw.Draw(im); r = h * .06
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 245, 220, 255))
    return im

def sc_the_last_lift(w, h, R):
    im = vgrad(w, h, (58, 29, 29, 255), (24, 12, 12, 255)); d = ImageDraw.Draw(im)
    gold = (201, 162, 74, 255)
    d.rectangle([w * .25, h * .18, w * .75, h * .95], fill=(30, 16, 14, 255), outline=gold, width=8 * S)
    d.rectangle([w * .28, h * .22, w * .72, h * .95], fill=(255, 220, 160, 255))
    for k in range(3):  # silhouettes in the car
        x = w * (.38 + k * .12); y = h * .62
        d.ellipse([x - 22 * S, y - 90 * S, x + 22 * S, y - 46 * S], fill=(50, 26, 20, 255))
        d.rounded_rectangle([x - 34 * S, y - 46 * S, x + 34 * S, h * .95], radius=20 * S, fill=(50, 26, 20, 255))
    d.ellipse([w * .41 - 34 * S, h * .62 - 108 * S, w * .41 + 34 * S, h * .62 - 82 * S], fill=(50, 26, 20, 255))  # hat
    for i in range(9):  # gate
        x = w * (.28 + i * .055)
        d.line([(x, h * .22), (x, h * .95)], fill=gold, width=4 * S)
    for j in range(5):
        y = h * (.24 + j * .18)
        d.line([(w * .28, y), (w * .72, y)], fill=gold, width=3 * S)
    # floor dial
    cx, cy, r = w * .5, h * .1, h * .12
    d.pieslice([cx - r, cy - r * .2, cx + r, cy + r * 1.8], 180, 360, fill=(30, 16, 14, 255), outline=gold, width=5 * S)
    f = font(SERIF, 18 * S)
    for i, n in enumerate(["20s", "40s", "60s", "80s", "00s"]):
        a = math.pi + (i + .5) * math.pi / 5
        d.text((cx + math.cos(a) * r * .72, cy + r * .8 + math.sin(a) * r * .72), n, font=f, fill=gold, anchor="mm")
    d.line([(cx, cy + r * .8), (cx + math.cos(4.2) * r * .55, cy + r * .8 + math.sin(4.2) * r * .55)], fill=(220, 60, 40, 255), width=4 * S)
    return im

def sc_continental(w, h, R):
    im = Image.new("RGBA", (w, h), (8, 12, 26, 255)); d = ImageDraw.Draw(im)
    for i in range(200):
        x, y, r = R.uniform(0, w), R.uniform(0, h), R.uniform(.5, 1.6) * S
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, R.randint(50, 180)))
    cx, cy, r = w * .5, h * .54, h * .4
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(29, 79, 122, 255))
    land = Image.new("L", (w, h), 0); ld = ImageDraw.Draw(land)
    for k in range(7):
        a = R.uniform(0, 2 * math.pi); dd = R.uniform(0, .6) * r
        px, py = cx + math.cos(a) * dd, cy + math.sin(a) * dd
        pts = [(px + math.cos(t) * r * R.uniform(.2, .38), py + math.sin(t) * r * R.uniform(.15, .32)) for t in [j * math.pi / 6 for j in range(12)]]
        ld.polygon(pts, fill=255)
    land = land.filter(ImageFilter.GaussianBlur(8 * S)).point(lambda v: 255 if v > 120 else 0)
    disc = Image.new("L", (w, h), 0); ImageDraw.Draw(disc).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    from PIL import ImageChops
    land = ImageChops.multiply(land, disc)
    green = Image.new("RGBA", (w, h), (88, 166, 92, 255))
    im.paste(green, (0, 0), land); d = ImageDraw.Draw(im)
    for i in range(30):  # mountains
        x, y = R.uniform(cx - r, cx + r), R.uniform(cy - r, cy + r)
        if land.getpixel((int(x), int(y))) > 0:
            s = R.uniform(10, 20) * S
            d.polygon([(x - s, y + s * .6), (x, y - s), (x + s, y + s * .6)], fill=(120, 100, 80, 255))
            d.polygon([(x - s * .3, y - s * .4), (x, y - s), (x + s * .3, y - s * .4)], fill=(240, 240, 240, 255))
    shade = Image.new("RGBA", (w, h), (0, 0, 0, 0)); sd = ImageDraw.Draw(shade)
    sd.ellipse([cx - r * .6, cy - r * 1.4, cx + r * 1.8, cy + r * 1.1], fill=(0, 0, 0, 0))
    m = Image.new("L", (w, h), 0); md = ImageDraw.Draw(m)
    md.ellipse([cx - r, cy - r, cx + r, cy + r], fill=110); md.ellipse([cx - r * 1.25, cy - r * 1.2, cx + r * .7, cy + r * .75], fill=0)
    im.paste(Image.new("RGBA", (w, h), (0, 0, 20, 255)), (0, 0), m.filter(ImageFilter.GaussianBlur(30 * S)))
    d = ImageDraw.Draw(im)
    for a0 in (.3, 2.4, 4.4):  # push arrows
        x, y = cx + math.cos(a0) * r * 1.15, cy + math.sin(a0) * r * 1.15
        dx, dy = -math.cos(a0) * 50 * S, -math.sin(a0) * 50 * S
        d.line([(x, y), (x + dx, y + dy)], fill=(255, 220, 120, 255), width=8 * S)
        d.ellipse([x + dx - 9 * S, y + dy - 9 * S, x + dx + 9 * S, y + dy + 9 * S], fill=(255, 220, 120, 255))
    return im

def sc_snowglobe(w, h, R):
    im = vgrad(w, h, (74, 111, 165, 255), (30, 50, 90, 255)); d = ImageDraw.Draw(im)
    cx, cy, r = w * .5, h * .46, h * .36
    d.rounded_rectangle([cx - r * .9, cy + r * .72, cx + r * .9, cy + r * 1.18], radius=20 * S, fill=(110, 60, 36, 255))
    d.rectangle([cx - r * .95, cy + r * .72, cx + r * .95, cy + r * .82], fill=(80, 40, 24, 255))
    inside = Image.new("RGBA", (w, h), (0, 0, 0, 0)); idd = ImageDraw.Draw(inside)
    idd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(190, 220, 245, 255))
    idd.ellipse([cx - r * 1.1, cy + r * .35, cx + r * 1.1, cy + r * 1.2], fill=(250, 252, 255, 255))
    for i, (hx, hw_, hh, c) in enumerate([(-.45, .22, .3, (200, 70, 60)), (-.15, .26, .42, (240, 200, 120)), (.2, .22, .34, (90, 140, 200)), (.48, .14, .5, (230, 230, 230))]):
        x0 = cx + hx * r; y0 = cy + r * .5
        idd.rectangle([x0 - hw_ * r / 2, y0 - hh * r, x0 + hw_ * r / 2, y0], fill=c + (255,))
        idd.polygon([(x0 - hw_ * r / 2 - 6 * S, y0 - hh * r), (x0, y0 - hh * r - .14 * r), (x0 + hw_ * r / 2 + 6 * S, y0 - hh * r)], fill=(255, 255, 255, 255))
        idd.rectangle([x0 - 8 * S, y0 - hh * r * .5, x0 + 8 * S, y0 - hh * r * .5 + 16 * S], fill=(255, 220, 120, 255))
    sx, sy = cx - r * .55, cy + r * .62  # snowman
    idd.ellipse([sx - 22 * S, sy - 22 * S, sx + 22 * S, sy + 22 * S], fill=(255, 255, 255, 255), outline=(180, 200, 220, 255), width=2 * S)
    idd.ellipse([sx - 14 * S, sy - 50 * S, sx + 14 * S, sy - 22 * S], fill=(255, 255, 255, 255), outline=(180, 200, 220, 255), width=2 * S)
    for i in range(260):
        a = R.uniform(0, 2 * math.pi); dd = math.sqrt(R.random()) * r * .95
        x, y, s = cx + math.cos(a) * dd, cy + math.sin(a) * dd, R.uniform(1.5, 4.5) * S
        idd.ellipse([x - s, y - s, x + s, y + s], fill=(255, 255, 255, 230))
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    im.paste(inside, (0, 0), Image.composite(inside.getchannel("A"), Image.new("L", (w, h), 0), m))
    d = ImageDraw.Draw(im)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(255, 255, 255, 180), width=5 * S)
    d.arc([cx - r * .8, cy - r * .85, cx + r * .2, cy + r * .1], 190, 250, fill=(255, 255, 255, 200), width=12 * S)
    return im

def sc_magnet_fishing(w, h, R):
    im = vgrad(w, h, (150, 180, 170, 255), (110, 140, 120, 255)); d = ImageDraw.Draw(im)
    d.rectangle([0, h * .42, w, h], fill=(40, 60, 46, 255))
    water = vgrad(w, int(h * .58), (54, 80, 62, 255), (12, 20, 16, 255)); im.paste(water, (0, int(h * .42)))
    d = ImageDraw.Draw(im)
    d.rectangle([0, h * .08, w, h * .2], fill=(96, 70, 52, 255))  # bridge
    for x in range(0, w, int(70 * S)): d.rectangle([x, h * .2, x + 20 * S, h * .42], fill=(80, 58, 44, 255))
    d.rectangle([0, h * .06, w, h * .09], fill=(60, 44, 34, 255))
    for i in range(20):
        x, y = R.uniform(0, w), R.uniform(h * .44, h * .5); L = R.uniform(30, 90) * S
        d.line([(x, y), (x + L, y)], fill=(160, 200, 180, 70), width=2 * S)
    mx, my = w * .46, h * .56
    d.line([(w * .5, h * .14), (mx, my - 40 * S)], fill=(230, 220, 190, 255), width=3 * S)
    d.rounded_rectangle([mx - 50 * S, my - 40 * S, mx + 50 * S, my + 20 * S], radius=14 * S, fill=(150, 150, 160, 255), outline=(60, 60, 70, 255), width=4 * S)
    d.rectangle([mx - 50 * S, my - 4 * S, mx + 50 * S, my + 20 * S], fill=(200, 50, 40, 255))
    for (jx, jy, kind) in [(.18, .62, "key"), (.74, .6, "bike"), (.9, .7, "coin"), (.3, .7, "coin")]:
        x, y = w * jx, h * jy
        if kind == "coin": d.ellipse([x - 16 * S, y - 16 * S, x + 16 * S, y + 16 * S], fill=(200, 170, 80, 255), outline=(120, 100, 40, 255), width=3 * S)
        elif kind == "key":
            d.ellipse([x - 22 * S, y - 22 * S, x + 6 * S, y + 6 * S], outline=(190, 170, 110, 255), width=6 * S)
            d.line([(x, y), (x + 60 * S, y + 30 * S)], fill=(190, 170, 110, 255), width=7 * S)
        else:
            for dx in (-60, 60): d.ellipse([x + dx * S - 46 * S, y - 46 * S, x + dx * S + 46 * S, y + 46 * S], outline=(90, 110, 100, 255), width=6 * S)
            d.line([(x - 60 * S, y), (x, y - 50 * S), (x + 60 * S, y)], fill=(90, 110, 100, 255), width=7 * S)
    for i in range(8):
        x, y = mx + R.uniform(-80, 80) * S, my + R.uniform(-70, 40) * S
        d.line([(x, y), (x + R.uniform(-14, 14) * S, y + R.uniform(-14, 14) * S)], fill=(255, 240, 160, 220), width=3 * S)
    return im

def sc_tumbler(w, h, R):
    im = vgrad(w, h, (36, 36, 44, 255), (14, 14, 20, 255)); d = ImageDraw.Draw(im)
    brass, dark = (200, 163, 90, 255), (110, 84, 40, 255)
    x0, x1, y0, y1 = w * .12, w * .88, h * .22, h * .62
    d.rounded_rectangle([x0, y0, x1, y1], radius=30 * S, fill=brass, outline=dark, width=6 * S)
    d.rectangle([x0 + 20 * S, h * .45, x1 - 20 * S, y1 - 30 * S], fill=(170, 136, 70, 255))  # plug
    d.line([(x0 + 20 * S, h * .45), (x1 - 20 * S, h * .45)], fill=(255, 230, 150, 255), width=4 * S)  # shear line
    for k in range(5):
        cx = x0 + (k + 1) * (x1 - x0) / 6; set_ = k < 3
        top = h * (.28 if set_ else .33)
        d.rectangle([cx - 14 * S, y0 + 10 * S, cx + 14 * S, h * .45 if set_ else h * .5], fill=(60, 50, 40, 255))
        d.rectangle([cx - 12 * S, top - 10 * S, cx + 12 * S, h * .45 - 4 * S if set_ else h * .44], fill=(140, 140, 150, 255))
        bh = R.uniform(.05, .09) * h
        ky = h * .45 if set_ else h * .44
        d.rectangle([cx - 12 * S, ky + 4 * S, cx + 12 * S, ky + bh], fill=(220, 190, 110, 255))
        if set_: d.text((cx, y0 - 30 * S), "✓", font=font(["DejaVuSans-Bold.ttf"], 34 * S), fill=(130, 230, 140, 255), anchor="mm")
    # pick and tension wrench
    d.polygon([(w * .02, h * .57), (w * .62, h * .53), (w * .64, h * .5), (w * .66, h * .53), (w * .02, h * .6)], fill=(210, 210, 220, 255))
    d.line([(w * .05, h * .7), (w * .2, h * .7), (w * .2, h * .58)], fill=(160, 160, 170, 255), width=10 * S)
    return im

def sc_shepherd(w, h, R):
    im = vgrad(w, h, (170, 205, 225, 255), (205, 225, 220, 255)); d = ImageDraw.Draw(im)
    d.polygon([(0, h * .4), (w * .3, h * .3), (w * .6, h * .36), (w, h * .28), (w, h), (0, h)], fill=(130, 180, 100, 255))
    d.polygon([(0, h * .55), (w * .5, h * .48), (w, h * .56), (w, h), (0, h)], fill=(110, 165, 85, 255))
    for i in range(10): d.line([(w * .7 + i * 26 * S, h * .5), (w * .7 + i * 26 * S, h * .62)], fill=(120, 90, 60, 255), width=5 * S)
    d.line([(w * .7, h * .53), (w, h * .53)], fill=(120, 90, 60, 255), width=4 * S); d.line([(w * .7, h * .58), (w, h * .58)], fill=(120, 90, 60, 255), width=4 * S)
    for i in range(14):
        x, y = w * R.uniform(.15, .6), h * R.uniform(.55, .78)
        d.ellipse([x - 26 * S, y - 18 * S, x + 26 * S, y + 18 * S], fill=(250, 248, 240, 255))
        for dx in (-14, 0, 14): d.ellipse([x + dx * S - 12 * S, y - 26 * S, x + dx * S + 12 * S, y - 6 * S], fill=(250, 248, 240, 255))
        hx = x + 26 * S * (1 if R.random() < .5 else -1)
        d.ellipse([hx - 10 * S, y - 12 * S, hx + 10 * S, y + 6 * S], fill=(40, 36, 34, 255))
    dx, dy = w * .1, h * .6  # dog
    d.ellipse([dx - 40 * S, dy - 16 * S, dx + 40 * S, dy + 14 * S], fill=(30, 26, 24, 255))
    d.ellipse([dx + 26 * S, dy - 34 * S, dx + 56 * S, dy - 6 * S], fill=(30, 26, 24, 255))
    d.ellipse([dx + 32 * S, dy - 24 * S, dx + 52 * S, dy - 8 * S], fill=(245, 245, 240, 255))
    d.line([(dx - 40 * S, dy - 6 * S), (dx - 70 * S, dy - 24 * S)], fill=(30, 26, 24, 255), width=8 * S)
    f = font(["DejaVuSans-Bold.ttf"], 46 * S)
    for k, (tx, ty) in enumerate([(.14, .2), (.26, .14), (.38, .1)]):
        d.text((w * tx, h * ty), "♪", font=f, fill=(255, 255, 255, 230), anchor="mm")
    for k in range(3): d.arc([w * .02 - k * 30 * S, h * .2 - k * 30 * S, w * .14 + k * 30 * S, h * .32 + k * 30 * S], 290, 350, fill=(255, 255, 255, 200), width=5 * S)
    return im

def sc_sleepwalker(w, h, R):
    im = vgrad(w, h, (30, 36, 70, 255), (14, 16, 34, 255)); d = ImageDraw.Draw(im)
    wall, floor = (40, 46, 86, 255), (58, 50, 70, 255)
    d.rectangle([0, h * .62, w, h], fill=floor)
    d.rectangle([w * .06, h * .12, w * .26, h * .44], fill=(20, 24, 50, 255), outline=(120, 130, 190, 255), width=5 * S)  # window
    d.ellipse([w * .16, h * .16, w * .22, h * .24], fill=(240, 236, 200, 255))
    beam = Image.new("RGBA", (w, h)); bd = ImageDraw.Draw(beam)
    bd.polygon([(w * .06, h * .44), (w * .26, h * .44), (w * .6, h * .95), (w * .2, h * .95)], fill=(200, 210, 255, 50))
    im.alpha_composite(beam); d = ImageDraw.Draw(im)
    d.rounded_rectangle([w * .7, h * .5, w * .96, h * .66], radius=10 * S, fill=(90, 100, 170, 255))  # bed
    d.rounded_rectangle([w * .72, h * .46, w * .8, h * .54], radius=10 * S, fill=(230, 230, 250, 255))
    d.rectangle([w * .7, h * .66, w * .72, h * .72], fill=(70, 60, 80, 255)); d.rectangle([w * .94, h * .66, w * .96, h * .72], fill=(70, 60, 80, 255))
    d.ellipse([w * .28, h * .74, w * .52, h * .84], fill=(170, 70, 80, 255))  # rug
    pts = [(w * .2, h * .9), (w * .32, h * .8), (w * .46, h * .86), (w * .58, h * .74), (w * .7, h * .7)]
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        for t in range(0, 10, 2):
            x0_, y0_ = a[0] + (b[0] - a[0]) * t / 10, a[1] + (b[1] - a[1]) * t / 10
            x1_, y1_ = a[0] + (b[0] - a[0]) * (t + 1) / 10, a[1] + (b[1] - a[1]) * (t + 1) / 10
            d.line([(x0_, y0_), (x1_, y1_)], fill=(255, 220, 120, 230), width=4 * S)
    sx, sy = w * .4, h * .56  # sleepwalker, arms out
    d.ellipse([sx - 20 * S, sy - 120 * S, sx + 20 * S, sy - 80 * S], fill=(230, 220, 240, 255))
    d.rounded_rectangle([sx - 28 * S, sy - 80 * S, sx + 28 * S, sy + 10 * S], radius=16 * S, fill=(200, 200, 240, 255))
    d.line([(sx + 20 * S, sy - 66 * S), (sx + 80 * S, sy - 70 * S)], fill=(200, 200, 240, 255), width=14 * S)
    d.line([(sx, sy + 10 * S), (sx - 16 * S, sy + 60 * S)], fill=(200, 200, 240, 255), width=14 * S)
    d.line([(sx, sy + 10 * S), (sx + 18 * S, sy + 56 * S)], fill=(200, 200, 240, 255), width=14 * S)
    f = font(SMALL, 34 * S)
    for k, (zx, zy) in enumerate([(.47, .42), (.52, .36), (.58, .29)]):
        d.text((w * zx, h * zy), "z" if k < 2 else "Z", font=font(SMALL, (28 + k * 10) * S), fill=(220, 220, 255, 220), anchor="mm")
    cx, cy = w * .55, h * .9  # cat
    d.ellipse([cx - 30 * S, cy - 16 * S, cx + 30 * S, cy + 14 * S], fill=(20, 20, 26, 255))
    d.polygon([(cx + 18 * S, cy - 14 * S), (cx + 24 * S, cy - 30 * S), (cx + 30 * S, cy - 12 * S)], fill=(20, 20, 26, 255))
    return im

SCENES = {"glasshouse": sc_glasshouse, "counterweight": sc_counterweight, "murmuration": sc_murmuration,
          "rootbound": sc_rootbound, "night-dial": sc_night_dial, "porchlight": sc_porchlight,
          "gravity-choir": sc_gravity_choir, "the-last-lift": sc_the_last_lift, "continental": sc_continental,
          "snowglobe-society": sc_snowglobe, "magnet-fishing": sc_magnet_fishing,
          "tumbler": sc_tumbler, "shepherds-whistle": sc_shepherd, "sleepwalker": sc_sleepwalker}
for _k, _f in SCENES3.items():
    SCENES[_k] = (lambda f: lambda w, h, R: f(w // S, h // S, R).resize((w, h), Image.LANCZOS))(_f)
for _k, _a in ART4.items():
    SCENES[_k] = (lambda k, a: lambda w, h, R: poster(w, h, R, a, SHELF[k]['color'], SHELF[k]['color2']))(_k, _a)
def sc_spy_text(w, h, R):
    im = Image.new("RGBA", (w, h), (255, 255, 255, 255))
    mask = Image.new("L", (w, h), 0); md = ImageDraw.Draw(mask)
    md.text((w / 2, h * .36), "SPY", font=font(TITLE, int(h * .42)), fill=255, anchor="mm")
    d = ImageDraw.Draw(im)
    for _ in range(int(w * h / 2600)):
        x, y = R.uniform(0, w), R.uniform(0, h * .66)
        inside = mask.getpixel((int(x), int(y))) > 128
        L = (30 if inside else -18) * S
        col = (0, 150, 136) if inside else (120, 120, 120)
        d.line([(x, y), (x + L, y)], fill=col + (90,), width=2 * S)
        d.ellipse([x + L - 3 * S, y - 3 * S, x + L + 3 * S, y + 3 * S], fill=col + (255,))
    for k, (x, sgn) in enumerate([(.08, -1), (.92, 1)]):
        pass
    return im
SCENES["spy-text"] = sc_spy_text
DARK_TEXT = {"spy-text", "bonsai", "paperhanger", "sundial", "thread", "avalanche-patrol", "tea-ceremony", "sandbar", "counterweight", "snowglobe-society"}

def fit_font(names, text, maxw, start):
    s = start
    while s > 10:
        f = font(names, s)
        if f.getbbox(text)[2] - f.getbbox(text)[0] <= maxw: return f
        s -= 2
    return font(names, s)

def concept_stamp(img, x, y, size, rot):
    f = font(SMALL, size); t = "CONCEPT"
    bb = f.getbbox(t); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    st = Image.new("RGBA", (tw + size, th + size), (0, 0, 0, 0)); sd = ImageDraw.Draw(st)
    sd.rounded_rectangle([2, 2, st.width - 3, st.height - 3], radius=size // 4, outline=(255, 107, 91, 255), width=max(2, size // 7), fill=(20, 10, 10, 120))
    sd.text((st.width / 2, st.height / 2), t, font=f, fill=(255, 107, 91, 255), anchor="mm")
    st = st.rotate(rot, expand=True, resample=Image.BICUBIC)
    img.alpha_composite(st, (int(x - st.width / 2), int(y - st.height / 2)))

def make_label(i, info, R):
    W, H = 1000 * S, 800 * S
    im = SCENES[i](W, H, R)
    # title band near the bottom, inside the 60px safe margin
    band = Image.new("RGBA", (W, H), (0, 0, 0, 0)); bd = ImageDraw.Draw(band)
    dark = i in DARK_TEXT
    for y in range(int(H * .62), H):
        a = int(200 * (y - H * .62) / (H * .38))
        bd.line([(0, y), (W, y)], fill=((255, 250, 240, a) if dark else (0, 0, 0, a)))
    im.alpha_composite(band); d = ImageDraw.Draw(im)
    name = info["name"].upper()
    f = fit_font(TITLE, name, W - 2 * 90 * S, 120 * S)
    tc = (30, 24, 20, 255) if dark else (255, 255, 255, 255)
    sc = (255, 255, 255, 160) if dark else (0, 0, 0, 200)
    d.text((W / 2 + 3 * S, H - 150 * S + 4 * S), name, font=f, fill=sc, anchor="ms")
    d.text((W / 2, H - 150 * S), name, font=f, fill=tc, anchor="ms")
    tf = font(SMALL, 30 * S)
    d.text((W / 2, H - 92 * S), info["tag"].upper(), font=tf, fill=hexc(info["color"]) if not dark else hexc(info["color2"]), anchor="ms")
    concept_stamp(im, W - 170 * S, 120 * S, 30 * S, -8)
    prim, plats = PLATFORMS.get(i, ("both", ["mobile", "pc"]))
    txt = "MADE FOR PHONE" if prim == "mobile" else "MADE FOR PC" if prim == "pc" else "PHONE + PC"
    if prim != "both" and len(plats) > 1: txt += " · WORKS ON BOTH"
    pf = font(SMALL, 22 * S); bb = pf.getbbox(txt)
    x0, y0 = 70 * S, 92 * S
    d.rounded_rectangle([x0, y0, x0 + bb[2] - bb[0] + 36 * S, y0 + 44 * S], radius=22 * S, fill=(15, 15, 22, 210), outline=(255, 255, 255, 160), width=2 * S)
    d.text((x0 + 18 * S, y0 + 22 * S), txt, font=pf, fill=(255, 255, 255, 255), anchor="lm")
    return im.resize((1000, 800), Image.LANCZOS).convert("RGB")

def make_spine(i, info, label_hi, R):
    W, H = 160 * S, 800 * S
    c1, c2 = hexc(info["color"]), hexc(info["color2"])
    im = vgrad(W, H, mix(c1, c2, .35), c2); d = ImageDraw.Draw(im)
    # cover square near the top (inside safe box: 12px sides, 80px top/bottom)
    sq = 136 * S
    lw, lh = label_hi.size
    crop = label_hi.crop(((lw - lh * .62) / 2, lh * .06, (lw + lh * .62) / 2, lh * .68)).resize((sq, sq), Image.LANCZOS)
    m = Image.new("L", (sq, sq), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, sq - 1, sq - 1], radius=12 * S, fill=255)
    im.paste(crop, ((W - sq) // 2, 88 * S), m)
    d.rounded_rectangle([(W - sq) // 2, 88 * S, (W + sq) // 2, 88 * S + sq], radius=12 * S, outline=(255, 255, 255, 200), width=3 * S)
    # name, bottom to top
    name = info["name"].upper()
    avail = H - (88 * S + sq + 24 * S) - 146 * S
    f = fit_font(TITLE, name, avail, 104 * S)
    bb = f.getbbox(name); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    while th > 120 * S:
        f = font(TITLE, f.size - 4); bb = f.getbbox(name); tw, th = bb[2] - bb[0], bb[3] - bb[1]
    t = Image.new("RGBA", (tw + 20 * S, th + 30 * S), (0, 0, 0, 0)); td = ImageDraw.Draw(t)
    td.text((10 * S + 3 * S, 10 * S - bb[1] + 3 * S), name, font=f, fill=(0, 0, 0, 150))
    td.text((10 * S, 10 * S - bb[1]), name, font=f, fill=(255, 255, 255, 255))
    t = t.rotate(90, expand=True, resample=Image.BICUBIC)
    top = 88 * S + sq + 24 * S
    y = top + (avail - t.height) // 2
    im.alpha_composite(t, ((W - t.width) // 2, max(top, y)))
    # concept tab at the bottom of the safe box
    cf = font(SMALL, 20 * S)
    d.rounded_rectangle([20 * S, H - 128 * S, W - 20 * S, H - 90 * S], radius=8 * S, fill=(20, 10, 10, 200), outline=(255, 107, 91, 255), width=3 * S)
    d.text((W / 2, H - 109 * S), "CONCEPT", font=cf, fill=(255, 107, 91, 255), anchor="mm")
    if i in ROUND2:
        cx, cy, r1 = W - 30 * S, 64 * S, 22 * S
        pts = [(cx + math.cos(-math.pi / 2 + k * math.pi / 5) * (r1 if k % 2 == 0 else r1 * .45),
                cy + math.sin(-math.pi / 2 + k * math.pi / 5) * (r1 if k % 2 == 0 else r1 * .45)) for k in range(10)]
        d.polygon([(x + 2 * S, y + 3 * S) for x, y in pts], fill=(0, 0, 0, 120))
        d.polygon(pts, fill=(255, 200, 40, 255), outline=(150, 100, 0, 255))
    return im.resize((160, 800), Image.LANCZOS).convert("RGB")

def main():
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    out = os.path.join(ROOT, "public", "ideas")
    kept = [p[:5] for p in POOL if not p[4]]
    kept.sort(key=lambda p: -sum(p[3]))
    prev = {}
    pj = os.path.join(ROOT, "public", "ideas.json")
    if os.path.exists(pj):
        for it in json.load(open(pj)).get("ideas", []): prev[it["id"]] = it
    ideas = []
    for (i, name, seed, sc, _) in kept:
        info = dict(SHELF[i], name=name)
        R = random.Random(i)
        os.makedirs(os.path.join(out, i), exist_ok=True)
        lab = make_label(i, info, R)
        lab.save(os.path.join(out, i, "label.jpg"), quality=86, optimize=True)
        spine = make_spine(i, info, lab.resize((1000 * S, 800 * S)), random.Random(i + "s"))
        spine.save(os.path.join(out, i, "spine.jpg"), quality=88, optimize=True)
        ideas.append({"id": i, "name": name, "status": "idea", "tag": info["tag"], "seed": seed, "score": sum(sc),
                      "description": info["description"], "loop": info["loop"], "color": info["color"], "color2": info["color2"],
                      "primary": PLATFORMS.get(i, ("both",))[0], "platforms": PLATFORMS.get(i, ("both", ["mobile", "pc"]))[1],
                      "round": 2 if i in ROUND2 else 1,
                      "spine": f"ideas/{i}/spine.jpg", "label": f"ideas/{i}/label.jpg",
                      "created": prev.get(i, {}).get("created", now)})
    json.dump({"batch": BATCH, "updated": now, "method": "games-src/ideas/IDEATION.md",
               "note": "Concepts only. These are not real games yet.", "ideas": ideas},
              open(pj, "w"), indent=2, ensure_ascii=False)
    # batch report
    os.makedirs(os.path.join(HERE, "batches"), exist_ok=True)
    rows = sorted([p for p in POOL if (p[5] if len(p) > 5 else 1) == BATCH], key=lambda p: -sum(p[3]))
    retired = [p for p in POOL if "retired in batch %d" % BATCH in p[4]]
    L = [f"# Batch {BATCH} ({now[:10]})", "", f"{len(rows)} seeds drawn, scored " + ("Novelty / Toy / Fit / Buildable / Pitch" if BATCH < 6 else "Novelty / Toy / Fit / Buildable / Reel / Real (round 2 rules)") + " (see ../IDEATION.md).", "",
         "| Idea | Seed | N | T | F | B | P | Total | Verdict |" if BATCH < 6 else "| Idea | Seed | Novelty | Toy | Fit | Build | Reel | Real | Total /30 | Verdict |",
         "|---|---|---|---|---|---|---|---|---|" if BATCH < 6 else "|---|---|---|---|---|---|---|---|---|---|"]
    for (i, name, seed, sc, note, *_) in rows:
        L.append(f"| {name} | {seed} | " + " | ".join(map(str, sc)) + f" | {sum(sc)} | {'**Shelf**' if not note else 'Out: ' + note} |")
    if retired:
        L += ["", "## Retired from the shelf this batch", ""] + [f"- {p[1]}: {p[4]}" for p in retired]
    if BATCH >= 4:
        mine = {r[0] for r in rows if not r[4]}
        L += ["", "Made mainly for phones: " + ", ".join(it["name"] for it in ideas if it["primary"] == "mobile" and it["id"] in mine),
              "", "Made mainly for PC: " + ", ".join(it["name"] for it in ideas if it["primary"] == "pc" and it["id"] in mine)]
    L += ["", "## On the shelf now", ""] + [f"- {it['name']} ({it['score']}): {it['seed']}" for it in ideas]
    open(os.path.join(HERE, "batches", f"batch-{BATCH}.md"), "w").write("\n".join(L) + "\n")
    print("ideas:", len(ideas))

if __name__ == "__main__":
    main()
