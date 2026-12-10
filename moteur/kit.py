"""Petits outils communs aux épisodes du 10 déc. 2026 (K, talk, cartes 2D)."""
import math
from PIL import Image, ImageDraw
import ov

def make_K(WORDS):
    def K(word, n=1):
        """Début du n-ième mot `word` (sans ponctuation, casse respectée)."""
        c = 0
        for w, s, e in WORDS:
            if w.strip(',.…:;?! ') == word:
                c += 1
                if c == n: return s
        raise KeyError(f'{word} #{n}')
    return K

def make_talk(WORDS):
    def talk(tv):
        for w, s, e in WORDS:
            if s <= tv < e: return 0.25 + 0.25 * abs(math.sin(tv * 22))
        return 0.08
    return talk

def face(p, c, extra=0.0): return math.atan2(c[0] - p[0], c[2] - p[2]) + extra

def card(img, rows, u, cx=540, cy=1350, w=900, title=None, hl=None, fs=50):
    """Carte blanche avec lignes (texte gauche, texte droite, couleur) ; `hl` = index surligné."""
    if u <= 0: return
    rh = 104; top = 110 if title else 34
    h = top + rh * len(rows) + 24
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], 40, fill=(255, 255, 255, 242), outline=(0, 0, 0, 255), width=6)
    if title: d.text((40, 30), title, font=ov.font(46), fill=(30, 30, 30))
    for k, (a, b, col) in enumerate(rows):
        y = top + k * rh
        vis = min(1.0, max(0.0, (u - 0.1 - 0.12 * k) / 0.15))
        if vis <= 0: continue
        if hl is not None and k == hl:
            d.rounded_rectangle([20, y - 6, w - 20, y + rh - 14], 26, fill=(255, 236, 150, 255))
        d.text((44, y + 10), a, font=ov.font(fs), fill=(30, 30, 30))
        f = ov.font(fs + 4); l, t, r, bb = d.textbbox((0, 0), b, font=f)
        d.text((w - 44 - (r - l) - l, y + 8), b, font=f, fill=col)
    ov.paste(img, im, cx, cy, scale=ov.pop(u, 0.18))
