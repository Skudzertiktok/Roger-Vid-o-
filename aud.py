"""Bruitages et musique synthétisés (aucune banque de sons externe)."""
import numpy as np
from scipy.signal import butter, lfilter

SR = 48000
rng = np.random.default_rng(21)

def lp(x, f, o=2): b, a = butter(o, min(f, SR / 2 - 100) / (SR / 2)); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, f / (SR / 2), 'high'); return lfilter(b, a, x)
def bp(x, f0, f1, o=2): b, a = butter(o, [f0 / (SR / 2), f1 / (SR / 2)], 'band'); return lfilter(b, a, x)
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a, r):
    e = np.ones(n); ka = max(1, int(a * SR)); kr = max(1, int(r * SR))
    e[:ka] = np.linspace(0, 1, ka); e[-kr:] *= np.linspace(1, 0, kr); return e
def noise(d): return rng.standard_normal(int(d * SR))

def whoosh(d=0.5):
    t = tt(d); n = noise(d); m = t / d
    return (lp(n, 900) * (1 - m) + hp(n, 2200) * m * 0.7) * np.sin(np.pi * m) ** 2 * 0.9
def pop(d=0.14):
    t = tt(d); return np.sin(2 * np.pi * (700 + 900 * np.exp(-t * 40)) * t) * np.exp(-t * 32) * 0.7
def ding(d=1.4):
    t = tt(d); return (np.sin(2 * np.pi * 1568 * t) + 0.5 * np.sin(2 * np.pi * 2093 * t) + 0.25 * np.sin(2 * np.pi * 3136 * t)) * np.exp(-t * 3.5) * 0.35
def thud(d=0.6, f=70):
    t = tt(d); s = np.sin(2 * np.pi * np.cumsum(f + 60 * np.exp(-t * 25)) / SR) * np.exp(-t * 9)
    return np.tanh((s + lp(noise(d), 900) * np.exp(-t * 30) * 0.6) * 1.6) * 0.8
def chop(d=0.7):
    t = tt(d); crack = hp(noise(d), 1500) * np.exp(-t * 35) * 0.9
    return thud(d, 90) * 0.9 + crack + bp(noise(d), 300, 1200) * np.exp(-t * 14) * 0.5
def clunk(d=0.35, f=None):
    f = rng.uniform(180, 320) if f is None else f; t = tt(d)
    return (np.sin(2 * np.pi * f * t) * 0.6 + np.sin(2 * np.pi * f * 2.7 * t) * 0.25) * np.exp(-t * 22) + bp(noise(d), 400, 2500) * np.exp(-t * 60) * 0.4
def clang(d=1.6):
    t = tt(d); fr = [310, 523, 811, 1190, 1667]
    return sum(np.sin(2 * np.pi * f * t + k) * np.exp(-t * (2.5 + k)) / (k + 1) for k, f in enumerate(fr)) * 0.5 + thud(d, 60) * 0.5
def cough(d=0.35):
    t = tt(d); n = bp(noise(d), 300, 2400); e = np.exp(-((t - 0.05) / 0.06) ** 2) + 0.4 * np.exp(-((t - 0.2) / 0.05) ** 2)
    return n * e * 0.9
def hiss(d):
    n = hp(noise(d), 3000) * 0.35; return n * env(len(n), 0.3, 0.5)
def crackle(d, dens=18, amp=0.5):
    n = int(d * SR); y = np.zeros(n); k = rng.integers(0, n, int(d * dens))
    for i in k:
        L = int(rng.uniform(0.002, 0.012) * SR)
        if i + L < n: y[i:i + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * rng.uniform(0.2, 1)
    y = hp(y, 900) + lp(noise(d), 300) * 0.08
    return y * amp
def rainnoise(d):
    n = bp(noise(d), 800, 7000) * 0.3 + crackle(d, 140, 0.25); return n * env(len(n), 0.6, 0.6)
def wind(d):
    t = tt(d); n = noise(d); m = 0.6 + 0.4 * np.sin(2 * np.pi * 0.35 * t)
    return bp(n, 250, 900) * m * env(len(n), 0.6, 0.8) * 0.9
def creak(d=0.9):
    t = tt(d); f = 140 + 60 * np.sin(2 * np.pi * 3 * t)
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.25
    return lp(s, 1600) * env(len(s), 0.1, 0.3) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t) ** 2)
def plink(d=0.25):
    t = tt(d); f = rng.uniform(1300, 1900); return np.sin(2 * np.pi * f * t * (1 + 0.3 * np.exp(-t * 40))) * np.exp(-t * 25) * 0.35
def tick(d=0.06):
    t = tt(d); return bp(noise(d), 2000, 6000) * np.exp(-t * 120) * 0.6
def riser(d):
    t = tt(d); m = t / d; n = noise(d)
    return (bp(n, 500, 4000) * m ** 2 * 0.6 + np.sin(2 * np.pi * np.cumsum(200 + 900 * m ** 2) / SR) * m ** 2 * 0.15) * env(len(t), 0.05, 0.1)
def beep(d=0.08, f=2200):
    t = tt(d); return np.sin(2 * np.pi * f * t) * env(len(t), 0.005, 0.02) * 0.25

def music(d, bpm=104):
    """Petit thème 'pluck + basse' joyeux en boucle."""
    beat = 60 / bpm; y = np.zeros(int(d * SR) + SR)
    mel = [67, 71, 74, 71, 72, 76, 74, 72, 67, 71, 74, 79, 78, 74, 72, 71]
    bass = [43, 43, 48, 50]
    chords = [(55, 59, 62), (55, 59, 62), (60, 64, 67), (62, 66, 69)]
    def pluck(m, L, g, dec=8):
        f = 440 * 2 ** ((m - 69) / 12); u = np.arange(int(L * SR)) / SR
        return (np.sin(2 * np.pi * f * u) + 0.35 * np.sin(4 * np.pi * f * u) + 0.12 * np.sin(6 * np.pi * f * u)) * np.exp(-u * dec) * g
    i = 0; t = 0.0
    while t < d:
        k = int(t * SR)
        p = pluck(mel[i % 16], 0.35, 0.16); y[k:k + len(p)] += p[:len(y) - k]
        if i % 4 == 0:
            q = pluck(bass[(i // 4) % 4], 0.8, 0.32, 4); y[k:k + len(q)] += q[:len(y) - k]
            for m in chords[(i // 4) % 4]:
                c = pluck(m, 0.6, 0.05, 5); y[k:k + len(c)] += c[:len(y) - k]
        if i % 2 == 1:
            h = hp(noise(0.05), 6000) * np.exp(-np.arange(int(0.05 * SR)) / SR * 80) * 0.08; y[k:k + len(h)] += h[:len(y) - k]
        i += 1; t += beat / 2
    return y[:int(d * SR)]

def place(track, clip, t, g=1.0):
    k = int(max(0, t) * SR); k2 = min(len(track), k + len(clip))
    if k < len(track) and k2 > k: track[k:k2] += clip[:k2 - k] * g
