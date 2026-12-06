#!/usr/bin/env python3
"""Les Chantiers de Roger : voix off + sous-titres mot à mot.

Usage : python3 vo_mix.py <épisode> <dossier>      ex. python3 vo_mix.py 2 ep02
  entrée  vo/manifest.json (répliques, départs, mots horodatés), vo/raw/<id>.mp3, <dossier>/sons.wav
  sortie  <dossier>/mix.wav       bruitages baissés sous la voix + voix (float32, avant le master ffmpeg)
          <dossier>/capt/c_%05d.png  bande de sous-titres 1080 x BAND_H, à poser en y = BAND_Y
Niveaux : la voix est réglée à VOICE_OVER dB au-dessus de la sonie intégrée des bruitages ; pendant chaque
réplique, les bruitages sont baissés juste assez (DUCK_MIN..DUCK_MAX dB) pour que la voix passe CLEAR dB
au-dessus d'eux. Entre les répliques, les bruitages ASMR restent à plein niveau.
"""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, lfilter
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SR, FPS = 48000, 30
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
WHITE, YEL = (255, 255, 255), (255, 212, 92)
BAND_Y, BAND_H, CY = 1250, 360, 180          # centre des sous-titres à y = 1430
SIZE, MAXW = 96, 960
VOICE_OVER, CLEAR, DUCK_MIN, DUCK_MAX = 2.0, 9.0, 4.0, 12.0
ATT, REL = 0.12, 0.35
LEAD = 0.04                                  # le texte apparaît un poil avant le mot
POP = [0.80, 0.95, 1.05]                      # apparition d'un groupe (échelle par image)
BUMP = [1.10, 1.04]                           # petit rebond du mot qui devient actif
FUNC = set("un une le la les de des du au aux en ce cet cette sa son ses et ou que à dans par pour sur sans il ne on tu se va vont est sont".split())
MIX_LUFS = -20.0                              # sonie intégrée du mix avant le master (même niveau d'entrée pour chaque épisode)


def kweight(x):
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]; a1 = [1, -1.69065929318241, 0.73248077421585]
    b2 = [1.0, -2.0, 1.0]; a2 = [1, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)


def chan_power(x):
    y = kweight(x)
    return 2 * y * y if y.ndim == 1 else (y * y).sum(axis=1)


def blocks(p, B, H):
    cs = np.concatenate([[0.0], np.cumsum(p)])
    st = np.arange(0, max(1, len(p) - B), H)
    return (cs[np.minimum(st + B, len(p))] - cs[st]) / B


def lufs(z):
    return -0.691 + 10 * np.log10(np.maximum(z, 1e-12))


def integrated(p):
    z = blocks(p, int(.4 * SR), int(.1 * SR))
    z = z[lufs(z) > -70]
    if not len(z): return -70.0
    z = z[lufs(z) > lufs(z.mean()) - 10]
    return float(lufs(z.mean()))


def load_mp3(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def smooth(u):
    u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)


# ------------------------------------------------------------------ mots -> groupes de sous-titres
def tidy(txt):
    return txt.replace("'", "’").upper()


def bare(txt):
    return txt.lower().strip(".,…?!’' ")


def split_groups(ws):
    """ws : [(texte, t0, t1)] d'une réplique (temps absolus). Coupe après la ponctuation, puis découpe
    chaque morceau en groupes de 1 à 4 mots (≤ 15 signes), sans finir un groupe sur un petit mot outil."""
    chunks, cur = [], []
    for w in ws:
        cur.append(w)
        if w[0][-1] in ".,…?!": chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    out = []
    for ch in chunks:
        n = len(ch); best = [0.0] + [1e9] * n; prv = [0] * (n + 1)
        for j in range(1, n + 1):
            for i in range(j - 1, -1, -1):
                g = ch[i:j]; nc = sum(len(w[0]) for w in g)
                if (j - i > 4 or nc > 15) and j - i > 1: break
                c = best[i] + (nc - 9) ** 2 + 4 + (30 if j < n and bare(g[-1][0]) in FUNC else 0) + (15 if j - i == 1 and nc < 5 else 0)
                if c < best[j]: best[j], prv[j] = c, i
        cuts, j = [], n
        while j > 0: cuts.append((prv[j], j)); j = prv[j]
        out += [ch[i:j] for i, j in reversed(cuts)]
    return out


def caption_groups(lines):
    G = []
    for li, L in enumerate(lines):
        ws = []
        for txt, a, b in L["w"]:
            if txt.strip() in "?!" and ws: ws[-1] = (ws[-1][0] + " " + txt.strip(), ws[-1][1], L["start"] + b)
            else: ws.append((txt, L["start"] + a, L["start"] + b))
        gs = split_groups(ws)
        nxt_line = lines[li + 1]["start"] if li + 1 < len(lines) else 1e9
        for k, g in enumerate(gs):
            a = g[0][1] - LEAD
            b = gs[k + 1][0][1] - LEAD if k + 1 < len(gs) else min(g[-1][2] + .40, nxt_line - LEAD - .05)
            G.append({"a": a, "b": b, "words": [tidy(w[0]) for w in g], "ts": [w[1] - LEAD for w in g]})
    return G


_fonts = {}
def font(sz):
    sz = int(round(sz))
    if sz not in _fonts: _fonts[sz] = ImageFont.truetype(FONT, sz)
    return _fonts[sz]


def render_state(words, active, pop, bump):
    size = SIZE
    while True:
        f = font(size); sp = .28 * size + 2 * max(3, int(round(.10 * size)))
        wd = [f.getlength(w) for w in words]
        tot = sum(wd) + sp * (len(words) - 1)
        if tot <= MAXW or size <= 64: break
        size -= 4
    size *= pop; f = font(size); sp = .28 * size + 2 * max(3, int(round(.10 * size)))
    wd = [f.getlength(w) for w in words]; tot = sum(wd) + sp * (len(words) - 1)
    x, base = 540 - tot / 2, CY + .36 * size
    slots = []
    for w, d in zip(words, wd): slots.append(x + d / 2); x += d + sp
    sw = max(3, int(round(.10 * size)))
    img = Image.new("RGBA", (1080, BAND_H), (0, 0, 0, 0))
    sh = Image.new("RGBA", (1080, BAND_H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    dr = ImageDraw.Draw(img)
    for i, (w, cx) in enumerate(zip(words, slots)):
        fi = font(size * (bump if i == active else 1.0)); swi = max(3, int(round(.10 * size * (bump if i == active else 1.0))))
        ds.text((cx, base + 7), w, font=fi, fill=(0, 0, 0, 150), anchor="ms", stroke_width=swi, stroke_fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(7))
    for i, (w, cx) in enumerate(zip(words, slots)):
        fi = font(size * (bump if i == active else 1.0)); swi = max(3, int(round(.10 * size * (bump if i == active else 1.0))))
        dr.text((cx, base), w, font=fi, fill=YEL if i == active else WHITE, anchor="ms", stroke_width=swi, stroke_fill=(0, 0, 0))
    return Image.alpha_composite(sh, img)


def write_captions(G, D, dur):
    cd = os.path.join(D, "capt"); os.makedirs(cd, exist_ok=True)
    for f in os.listdir(cd): os.remove(os.path.join(cd, f))
    Image.new("RGBA", (1080, BAND_H), (0, 0, 0, 0)).save(os.path.join(cd, "blank.png"))
    cache = {}; nF = int(round(dur * FPS))
    for fi in range(nF):
        t = fi / FPS; tgt = "blank.png"
        for gi, g in enumerate(G):
            if g["a"] <= t < g["b"]:
                k = int((t - g["a"]) * FPS + 1e-6); pop = POP[k] if k < len(POP) else 1.0
                act = max(i for i, ts in enumerate(g["ts"]) if ts <= t + 1e-9) if t >= g["ts"][0] else 0
                kk = int((t - g["ts"][act]) * FPS + 1e-6)
                bump = BUMP[kk] if (act > 0 and 0 <= kk < len(BUMP)) else 1.0
                key = (gi, act, pop, bump)
                if key not in cache:
                    name = f"s_{len(cache):04d}.png"; render_state(g["words"], act, pop, bump).save(os.path.join(cd, name)); cache[key] = name
                tgt = cache[key]; break
        os.symlink(tgt, os.path.join(cd, f"c_{fi:05d}.png"))
    return len(cache), nF


def main():
    ep, D = int(sys.argv[1]), sys.argv[2]
    man = json.load(open(os.path.join(HERE, "vo", "manifest.json"), encoding="utf-8"))
    lines = sorted([L for L in man["lines"] if L["ep"] == ep], key=lambda L: L["start"])
    sr, s = wavfile.read(os.path.join(D, "sons.wav"))
    assert sr == SR
    sfx = s.astype(np.float64) / (32768.0 if s.dtype == np.int16 else 1.0)
    dur = len(sfx) / SR; N = len(sfx)
    p_sfx = chan_power(sfx); L_sfx = integrated(p_sfx)
    hp = butter(2, 80, "highpass", fs=SR, output="sos")
    voice = np.zeros(N); duck = np.ones(N); tt = np.arange(N) / SR
    print(f"bruitages : {L_sfx:.1f} LUFS intégrés ; voix visée {L_sfx + VOICE_OVER:.1f}")
    for li, L in enumerate(lines):
        v = sosfilt(hp, load_mp3(os.path.join(HERE, "vo", "raw", L["id"] + ".mp3")))
        nfi, nfo = int(.004 * SR), int(.025 * SR)
        v[:nfi] *= np.linspace(0, 1, nfi); v[-nfo:] *= np.linspace(1, 0, nfo)
        Lv = integrated(chan_power(v)); v *= 10 ** ((L_sfx + VOICE_OVER - Lv) / 20)
        i0 = int(round(L["start"] * SR)); n = min(len(v), N - i0); voice[i0:i0 + n] += v[:n]
        a = L["start"] - .03; b = L["start"] + L["w"][-1][2] + .10
        if li + 1 < len(lines): assert b < lines[li + 1]["start"], f"{L['id']} chevauche la réplique suivante"
        ia, ib = int(a * SR), int(b * SR)
        z = blocks(p_sfx[ia:ib], int(.2 * SR), int(.05 * SR))
        L_line = float(np.percentile(lufs(z), 75))
        d = float(np.clip(CLEAR - (L_sfx + VOICE_OVER - L_line), DUCK_MIN, DUCK_MAX))
        gmin = 10 ** (-d / 20)
        rel = L.get("rel", REL)
        cur = np.where(tt < a, 1 - (1 - gmin) * smooth((tt - (a - ATT)) / ATT),
                       np.where(tt <= b, gmin, 1 - (1 - gmin) * (1 - smooth((tt - b) / rel))))
        duck = np.minimum(duck, cur)
        print(f"  {L['id']}  {L['start']:6.2f}-{b:6.2f}  bruitages {L_line:6.1f}  -> baisse {d:4.1f} dB")
    mix = sfx * duck[:, None] + voice[:, None]
    mix *= 10 ** ((MIX_LUFS - integrated(chan_power(mix))) / 20)
    wavfile.write(os.path.join(D, "mix.wav"), SR, mix.astype(np.float32))
    wavfile.write(os.path.join(D, "voix.wav"), SR, voice.astype(np.float32))
    print(f"mix : crête {20 * np.log10(np.abs(mix).max()):.1f} dBFS, {integrated(chan_power(mix)):.1f} LUFS")
    G = caption_groups(lines)
    for g in G: print(f"  {g['a']:6.2f}-{g['b']:6.2f}  {' '.join(g['words'])}")
    ns, nF = write_captions(G, D, dur)
    print(f"sous-titres : {len(G)} groupes, {ns} images distinctes, {nF} images")


if __name__ == "__main__":
    main()
