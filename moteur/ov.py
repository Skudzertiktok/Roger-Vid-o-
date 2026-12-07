"""Habillage 2D : sous-titres géants, accroche, étiquettes, jauges, pictos, météo."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

import os, glob
def _pick_font():
    for pat in ('ArchivoBlack-Regular.ttf', 'NotoSans-Black.ttf', 'NotoSans-ExtraBold.ttf', 'DejaVuSans-Bold.ttf', 'LiberationSans-Bold.ttf'):
        hits = glob.glob('/usr/share/fonts/**/' + pat, recursive=True)
        if hits: return hits[0]
    raise SystemExit('no font')
FONT = _pick_font()
YEL = (255, 210, 31); WHITE = (255, 255, 255); BLACK = (0, 0, 0); ORANGE = (255, 90, 31); GREEN = (46, 184, 114); RED = (232, 64, 52)
_F = {}
def font(sz):
    if sz not in _F: _F[sz] = ImageFont.truetype(FONT, sz)
    return _F[sz]

def clamp01(u): return max(0.0, min(1.0, u))
def back_out(u, k=1.9):
    u = clamp01(u); u -= 1; return 1 + u * u * ((k + 1) * u + k)
def pop(u, d=0.16): return back_out(u / d) if u < d else 1.0

_TI = {}
def text_img(txt, size, fill=WHITE, stroke=None, shadow=True):
    key = (txt, size, fill, stroke, shadow)
    if key in _TI: return _TI[key]
    f = font(size); stroke = max(6, size // 9) if stroke is None else stroke
    d = ImageDraw.Draw(Image.new('RGBA', (4, 4)))
    l, t, r, b = d.textbbox((0, 0), txt, font=f, stroke_width=stroke)
    while r - l > 1010 and size > 30:
        size -= 4; f = font(size); stroke = max(6, size // 9); l, t, r, b = d.textbbox((0, 0), txt, font=f, stroke_width=stroke)
    w, h = r - l + 24, b - t + 30
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    if shadow:
        sh = Image.new('RGBA', (w, h), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((12 - l, 20 - t), txt, font=f, fill=(0, 0, 0, 150), stroke_width=stroke, stroke_fill=(0, 0, 0, 150))
        im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(5)))
    ImageDraw.Draw(im).text((12 - l, 12 - t), txt, font=f, fill=fill, stroke_width=stroke, stroke_fill=BLACK)
    _TI[key] = im; return im

def pill(txt, size=50, bg=ORANGE, fg=WHITE, padx=34, pady=18, outline=BLACK):
    key = ('pill', txt, size, bg, fg)
    if key in _TI: return _TI[key]
    f = font(size); d = ImageDraw.Draw(Image.new('RGBA', (4, 4)))
    l, t, r, b = d.textbbox((0, 0), txt, font=f)
    while r - l + 2 * padx > 1000 and size > 24:
        size -= 2; f = font(size); l, t, r, b = d.textbbox((0, 0), txt, font=f)
    w, h = r - l + 2 * padx, b - t + 2 * pady
    im = Image.new('RGBA', (w + 16, h + 22), (0, 0, 0, 0)); dd = ImageDraw.Draw(im)
    dd.rounded_rectangle([8, 14, 8 + w, 14 + h], h // 2, fill=(0, 0, 0, 110))
    im = im.filter(ImageFilter.GaussianBlur(4)); dd = ImageDraw.Draw(im)
    dd.rounded_rectangle([8, 6, 8 + w, 6 + h], h // 2, fill=bg, outline=outline, width=5)
    dd.text((8 + padx - l, 6 + pady - t), txt, font=f, fill=fg)
    _TI[key] = im; return im

def comp(img, ov, x, y):
    """alpha_composite tolérant aux débordements."""
    x, y = int(x), int(y); W, H = img.size
    l, t = max(0, -x), max(0, -y); r, b = min(ov.width, W - x), min(ov.height, H - y)
    if r <= l or b <= t: return
    if (l, t, r, b) != (0, 0, ov.width, ov.height): ov = ov.crop((l, t, r, b))
    img.alpha_composite(ov, (x + l, y + t))

def paste(img, ov, cx, cy, scale=1.0, alpha=1.0, anchor='c'):
    if scale <= 0.01 or alpha <= 0.01: return
    if abs(scale - 1) > 1e-3:
        ov = ov.resize((max(1, int(ov.width * scale)), max(1, int(ov.height * scale))), Image.BICUBIC)
    if alpha < 0.999:
        a = ov.split()[3].point(lambda v: int(v * alpha)); ov = ov.copy(); ov.putalpha(a)
    x = int(cx - ov.width / 2); y = int(cy - ov.height / 2) if anchor == 'c' else int(cy)
    comp(img, ov, x, y)

def check_icon(r=70, col=GREEN):
    im = Image.new('RGBA', (2 * r + 20, 2 * r + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([10, 10, 10 + 2 * r, 10 + 2 * r], fill=col, outline=WHITE, width=8)
    c = 10 + r; d.line([(c - r * 0.45, c + r * 0.02), (c - r * 0.1, c + r * 0.36), (c + r * 0.5, c - r * 0.32)], fill=WHITE, width=int(r * 0.24), joint='curve')
    return im

def cross_icon(r=70, col=RED):
    im = Image.new('RGBA', (2 * r + 20, 2 * r + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([10, 10, 10 + 2 * r, 10 + 2 * r], fill=col, outline=WHITE, width=8)
    c = 10 + r; k = r * 0.42; w = int(r * 0.24)
    d.line([(c - k, c - k), (c + k, c + k)], fill=WHITE, width=w); d.line([(c - k, c + k), (c + k, c - k)], fill=WHITE, width=w)
    return im

def ring(img, cx, cy, rx, ry, u, col=RED, width=12):
    """Cercle dessiné progressivement (u 0..1)."""
    d = ImageDraw.Draw(img); u = clamp01(u)
    if u <= 0: return
    d.arc([cx - rx, cy - ry, cx + rx, cy + ry], -100, -100 + 360 * u, fill=col + (255,), width=width)

def gauge(img, x, y, w, h, level, label, val_txt, col=(70, 160, 240)):
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([x - 6, y - 6, x + w + 6, y + h + 6], w // 2 + 6, fill=(0, 0, 0, 200))
    d.rounded_rectangle([x, y, x + w, y + h], w // 2, fill=(245, 248, 252, 255))
    lv = int(h * clamp01(level))
    if lv > 4:
        d.rounded_rectangle([x, y + h - lv, x + w, y + h], w // 2, fill=col + (255,))
    paste(img, text_img(label, 44, WHITE), x + w / 2, y - 50)
    paste(img, text_img(val_txt, 74, YEL), x + w / 2, y + h + 70)

def bars_card(img, u, cx=540, cy=1240):
    """Comparatif chaleur : bois sec vs bois vert."""
    if u <= 0: return
    a = clamp01(u / 0.2)
    card = Image.new('RGBA', (900, 430), (0, 0, 0, 0)); d = ImageDraw.Draw(card)
    d.rounded_rectangle([0, 0, 899, 429], 40, fill=(255, 255, 255, 240), outline=(0, 0, 0, 255), width=6)
    d.text((40, 30), 'CHALEUR PAR KILO', font=font(46), fill=(30, 30, 30))
    gw = 560
    for k, (lab, val, frac, col) in enumerate((('BOIS SEC', '≈ 4 kWh', 1.0, (255, 140, 30)), ('BOIS VERT', '≈ 2 kWh', 0.5, (120, 170, 210)))):
        yy = 120 + k * 150
        d.text((40, yy), lab, font=font(40), fill=(30, 30, 30))
        fr = frac * clamp01((u - 0.15 - k * 0.12) / 0.45)
        d.rounded_rectangle([40, yy + 56, 40 + gw, yy + 116], 30, fill=(230, 230, 230))
        if fr > 0.02: d.rounded_rectangle([40, yy + 56, 40 + int(gw * fr), yy + 116], 30, fill=col)
        d.text((40 + gw + 30, yy + 58), val, font=font(44), fill=(30, 30, 30))
    paste(img, card, cx, cy, scale=pop(u, 0.18), alpha=a)

def tar_inset(img, u, cx=780, cy=760, r=190):
    if u <= 0: return
    a = clamp01(u / 0.15)
    im = Image.new('RGBA', (2 * r + 40, 2 * r + 120), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    c = r + 20
    d.ellipse([c - r, c - r, c + r, c + r], fill=(60, 62, 68, 255), outline=WHITE, width=10)
    inner = r - 24; d.ellipse([c - inner, c - inner, c + inner, c + inner], fill=(150, 150, 155, 255))
    tar = inner * clamp01(0.15 + 0.55 * clamp01((u - 0.1) / 0.8))
    d.ellipse([c - inner, c - inner, c + inner, c + inner], fill=(24, 18, 14, 255))
    hole = inner - tar; d.ellipse([c - hole, c - hole, c + hole, c + hole], fill=(200, 200, 205, 255))
    im2 = text_img('CONDUIT', 40, WHITE)
    im.alpha_composite(im2, (c - im2.width // 2, 2 * r + 46))
    paste(img, im, cx, cy, scale=pop(u, 0.2), alpha=a)

def readout(img, x, y, txt, col):
    card = Image.new('RGBA', (360, 170), (0, 0, 0, 0)); d = ImageDraw.Draw(card)
    d.rounded_rectangle([0, 0, 359, 169], 28, fill=(20, 32, 26, 245), outline=WHITE, width=6)
    f = font(96); l, t, r, b = d.textbbox((0, 0), txt, font=f)
    d.text((180 - (r - l) / 2 - l, 85 - (b - t) / 2 - t), txt, font=f, fill=col)
    comp(img, card, x - 180, y - 85)

def arrow(img, pts, u, col=(255, 255, 255), width=16, alpha=230):
    """Flèche le long d'une polyligne, tracée progressivement (u 0..1)."""
    if u <= 0 or len(pts) < 2: return
    pts = np.asarray(pts, float); seg = np.linalg.norm(np.diff(pts, axis=0), axis=1); L = seg.sum()
    if L < 1: return
    target = L * clamp01(u); out = [tuple(pts[0])]; acc = 0
    for i, s in enumerate(seg):
        if acc + s >= target:
            k = (target - acc) / max(s, 1e-6); out.append(tuple(pts[i] + (pts[i + 1] - pts[i]) * k)); break
        out.append(tuple(pts[i + 1])); acc += s
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.line(out, fill=col + (alpha,), width=width, joint='curve')
    if len(out) >= 2:
        p1, p0 = np.array(out[-1]), np.array(out[-2]); v = p1 - p0; n = np.linalg.norm(v)
        if n > 1e-3:
            v /= n; pv = np.array([-v[1], v[0]]); hs = width * 2.4
            d.polygon([tuple(p1 + v * hs * 0.6), tuple(p1 - v * hs + pv * hs * 0.7), tuple(p1 - v * hs - pv * hs * 0.7)], fill=col + (alpha,))
    img.alpha_composite(lay)

def rain(img, t, amt, seed=5, n=260):
    if amt <= 0: return
    rng = np.random.default_rng(seed); W, H = img.size
    x0 = rng.uniform(-200, W, n); y0 = rng.uniform(0, H, n); sp = rng.uniform(2200, 3000, n); ln = rng.uniform(40, 80, n)
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    k = int(n * clamp01(amt))
    for i in range(k):
        y = (y0[i] + sp[i] * t) % (H + 100) - 50; x = x0[i] + 0.18 * (y - y0[i] % H) * 0 + 0.12 * y
        d.line([(x, y), (x - ln[i] * 0.12, y - ln[i])], fill=(215, 230, 245, 170), width=4)
    img.alpha_composite(lay)

def snow(img, t, amt, seed=9, n=200):
    if amt <= 0: return
    rng = np.random.default_rng(seed); W, H = img.size
    x0 = rng.uniform(0, W, n); y0 = rng.uniform(0, H, n); sp = rng.uniform(120, 260, n); r = rng.uniform(4, 10, n); ph = rng.uniform(0, 6.3, n)
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for i in range(int(n * clamp01(amt))):
        y = (y0[i] + sp[i] * t) % H; x = x0[i] + 30 * math.sin(t * 1.5 + ph[i])
        d.ellipse([x - r[i], y - r[i], x + r[i], y + r[i]], fill=(255, 255, 255, 220))
    img.alpha_composite(lay)

def tint(img, col, alpha):
    if alpha <= 0: return
    img.alpha_composite(Image.new('RGBA', img.size, tuple(col) + (int(255 * clamp01(alpha)),)))

_VIG = {}
def vignette(img, k=0.35):
    W, H = img.size
    if (W, H, k) not in _VIG:
        y, x = np.mgrid[0:H, 0:W]; d = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
        a = (np.clip(d - 0.75, 0, 1) / 0.6) ** 1.5 * 255 * k
        v = np.zeros((H, W, 4), np.uint8); v[..., 3] = np.clip(a, 0, 255).astype(np.uint8)
        _VIG[(W, H, k)] = Image.fromarray(v, 'RGBA')
    img.alpha_composite(_VIG[(W, H, k)])

def glow(img, cx, cy, r, col, alpha):
    if alpha <= 0: return
    key = ('glow', r, col)
    if key not in _VIG:
        s = 2 * r; y, x = np.mgrid[0:s, 0:s]; d = np.sqrt((x - r) ** 2 + (y - r) ** 2) / r
        a = np.clip(1 - d, 0, 1) ** 2 * 255
        g = np.zeros((s, s, 4), np.uint8); g[..., 0], g[..., 1], g[..., 2] = col; g[..., 3] = a.astype(np.uint8)
        _VIG[key] = Image.fromarray(g, 'RGBA')
    gl = _VIG[key]
    if alpha < 1:
        gl = gl.copy(); gl.putalpha(gl.split()[3].point(lambda v: int(v * alpha)))
    comp(img, gl, cx - r, cy - r)
