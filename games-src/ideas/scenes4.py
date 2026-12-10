"""Batch 4 key art: a poster with a patterned background, one big hero emoji and a few props.
fn(w, h, R, art, c1, c2) -> RGBA. Keep the hero in the top ~60% (the title band covers the bottom)."""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"

def hexc(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def mix(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def emoji(ch, size):
    f = ImageFont.truetype(EMOJI, 109)
    im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((80, 80), ch, font=f, embedded_color=True, anchor="mm")
    bb = im.getbbox() or (0, 0, 160, 160)
    im = im.crop(bb); s = size / max(im.size)
    return im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)

def background(w, h, R, style, c1, c2):
    im = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(im)
    top, bot = mix(c1, (255, 255, 255), .15), c2
    for y in range(h): d.line([(0, y), (w, y)], fill=mix(top, bot, y / h) + (255,))
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0)); o = ImageDraw.Draw(ov)
    lt = (255, 255, 255, 34); cx, cy = w * .5, h * .38
    if style == "sunburst":
        for i in range(24):
            a0, a1 = i * math.pi / 12, i * math.pi / 12 + math.pi / 24
            o.polygon([(cx, cy), (cx + math.cos(a0) * w * 2, cy + math.sin(a0) * w * 2), (cx + math.cos(a1) * w * 2, cy + math.sin(a1) * w * 2)], fill=lt)
    elif style == "grid":
        for x in range(0, w, w // 16): o.line([(x, 0), (x, h)], fill=lt, width=max(2, w // 500))
        for y in range(0, h, w // 16): o.line([(0, y), (w, y)], fill=lt, width=max(2, w // 500))
    elif style == "waves":
        for k in range(14):
            y0 = h * k / 12; pts = [(x, y0 + math.sin(x / w * 12 + k) * h * .02) for x in range(0, w + 20, 20)]
            o.line(pts, fill=lt, width=max(3, w // 300))
    elif style == "dots":
        st = w // 20
        for y in range(0, h, st):
            for x in range((y // st % 2) * st // 2, w, st): o.ellipse([x - st * .14, y - st * .14, x + st * .14, y + st * .14], fill=lt)
    elif style == "stripes":
        st = w // 14
        for x in range(-h, w, st * 2): o.polygon([(x, h), (x + st, h), (x + st + h, 0), (x + h, 0)], fill=(255, 255, 255, 22))
    elif style == "stars":
        for _ in range(220):
            x, y, r = R.uniform(0, w), R.uniform(0, h), R.uniform(1, 3.5) * w / 1000
            o.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, R.randint(60, 220)))
    elif style == "rings":
        for k in range(1, 14):
            r = k * w * .06; o.ellipse([cx - r, cy - r, cx + r, cy + r], outline=lt, width=max(3, w // 320))
    elif style == "hills":
        for k, (yy, a) in enumerate([(.55, 40), (.65, 60), (.75, 80)]):
            pts = [(x, h * yy + math.sin(x / w * 5 + k * 2) * h * .05) for x in range(0, w + 20, 20)] + [(w, h), (0, h)]
            o.polygon(pts, fill=(0, 0, 0, a))
    im.alpha_composite(ov)
    return im

def split_emoji(s):
    out = []
    for ch in s:
        if out and (ch in "\ufe0f\u200d" or out[-1].endswith("\u200d")): out[-1] += ch
        else: out.append(ch)
    return out

def poster(w, h, R, art, c1h, c2h):
    hero, props, style = art
    c1, c2 = hexc(c1h), hexc(c2h)
    im = background(w, h, R, style, c1, c2)
    cx, cy = w * .5, h * .36
    g = Image.new("RGBA", (w, h), (0, 0, 0, 0)); gd = ImageDraw.Draw(g); r = h * .28
    gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 70))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(h * .05)))
    hp = split_emoji(props)
    spots = [(.17, .3, .12, -12), (.83, .24, .12, 10), (.2, .55, .1, 8), (.8, .56, .1, -8)]
    for k, ch in enumerate(hp[:4]):
        x, y, s, rot = spots[k]
        e = emoji(ch, int(h * s)).rotate(rot, expand=True, resample=Image.BICUBIC)
        im.alpha_composite(e, (int(w * x - e.width / 2), int(h * y - e.height / 2)))
    e = emoji(hero, int(h * .42))
    sh = Image.new("RGBA", e.size, (0, 0, 0, 0)); sh.putalpha(e.getchannel("A").point(lambda v: v * 0.35))
    sh = Image.composite(Image.new("RGBA", e.size, (0, 0, 0, 255)), Image.new("RGBA", e.size, (0, 0, 0, 0)), sh.getchannel("A"))
    pad = Image.new("RGBA", (e.width + 80, e.height + 80), (0, 0, 0, 0)); pad.alpha_composite(sh, (40, 40))
    pad = pad.filter(ImageFilter.GaussianBlur(14))
    im.alpha_composite(pad, (int(cx - e.width / 2 - 40 + h * .015), int(cy - e.height / 2 - 40 + h * .025)))
    im.alpha_composite(e, (int(cx - e.width / 2), int(cy - e.height / 2)))
    return im
