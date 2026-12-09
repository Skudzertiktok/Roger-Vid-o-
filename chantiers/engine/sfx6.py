#!/usr/bin/env python3
"""Les Chantiers de Roger, épisode 6 « UN MOULIN ABANDONNÉ → MAISON D'HIVER » : moteur de bruitages.
(Copie de sfx5.py, même architecture, mêmes niveaux, même format de sortie ; recettes et ambiances de l'épisode 6
ajoutées : bois de l'aile cassée, bardeaux, lierre, haute pression, enduit à la chaux à la taloche, pierre de taille,
porte en chêne, volets, arbre et moyeu, ailes qui tournent, treillis, toiles, meule qui roule, ailes illuminées,
chouette.)

Usage : python3 sfx6.py <dossier>
  entrée  <dossier>/events.json  liste de {t, s, v?, d?, f?, n?}  (t en s, s = nom du son)
          <dossier>/meta.json    {dur, amb: {vent: [[t, g]..], corbeaux: [t..], oiseaux: [t..], chouette: [t..]}}
  sortie  <dossier>/sons.wav     48 kHz, stéréo, 16 bits
Champs : v = gain (1 par défaut), d = durée d'un son continu (s), f = hauteur d'un coup accordé (Hz), n = nombre.
Les noms 'x_on' … 'x_off' (style du storyboard) sont acceptés : ils deviennent un seul 'x' de durée d.
Un événement sans instant valide (t null ou NaN) est ignoré et signalé à la fin du rendu.
Un nom inconnu ne fait jamais planter le rendu : il est signalé (sortie d'erreur et bilan) ; s'il contient un mot
reconnaissable (vitre, pierre, bois, neige, allum…), il est joué 3 dB plus bas avec la recette la plus proche.
Tout est synthétisé avec numpy et scipy : aucune banque de sons, pas de musique, pas de voix.

Chaîne de mixage
  1. Chaque événement est rendu seul, avec une graine stable (nom + instant) : modifier un autre événement
     ne change pas ce son.
  2. Sa crête est bornée par un limiteur rapide propre au son (au plus 15 dB au-dessus de son niveau, moins pour
     les gros coups), puis il est mis à niveau : les coups par leur « punch » (puissance K pondérée BS.1770,
     maximum sur 100 ms), les sons continus par leur RMS K pondérée ; niveau de la table SONS (dB sous 'fracas'
     = 0), corrigé par événement (dbf) et multiplié par v, puis placé dans le champ stéréo.
  3. Hiérarchie des crêtes : 'fracas' (l'accroche, 0.95 s) garde la plus haute crête de l'épisode ; tout le reste
     reste au moins 2,5 dB dessous ; tenue son par son, puis dans le mix lui-même (hierarchie_mix : seule l'attaque
     de 'fracas' est libre ; marge de 1 dB pour le limiteur du master).
  4. Bus :
       coups     sons ponctuels ; ils pilotent le ducking (sauf les sons longs ou doux : allumages, rafale, poudre…) ;
       lits      sons continus (karcher, taloche, ailes_tournent, bourdon), baissés jusqu'à 6 dB sous les coups
                 (selon leur niveau, relâche 250 ms) ;
       ambiance  vent d'automne puis de neige, corbeaux, petits oiseaux, chouette la nuit, neige (feutrage),
                 baissée jusqu'à 2,5 dB sous les coups ;
       réverbération courte de plein air, avec un départ propre à chaque son.
  5. Master : passe-haut 20 Hz, fondus de 3 ms et 25 ms, limiteur doux à anticipation, normalisation crête
     à −1 dBFS, dither TPDF 16 bits.
Voix off : une voix sera mixée par-dessus (avec ducking). Les lits continus restent discrets dans le médium
(300 Hz – 3 kHz, creusé par voix_dip) : le vent et le souffle des ailes vivent dans le grave et l'aigu, le karcher et
la taloche dans le chuintement, le bourdon sous 400 Hz.
Héros : 'fracas' est le coup le plus fort (grosse pièce de bois qui s'écrase et se brise) ; 'ailes_tournent' est le
lit héros (32.2 → fin) : un souffle grave à chaque passage d'aile devant la tour, calé sur sailAngle(t) de
ep6/layout.js (4 passages par tour, 40°/s en croisière), et le grincement doux de l'arbre ; présent sans couvrir.
Sons accordés (vitre, barreau, dalle, piquet, tasse, fenetre_allume, ampoule) : f est respecté dans son sens (plus aigu
= plus haut) mais l'écart à une hauteur de référence est réduit (accord(), facteur 0,4 à 0,6) et légèrement désaccordé :
des objets qui tintent, jamais une mélodie. Les ambiances (oiseaux, chouette) n'ont pas de mélodie non plus.
Débogage (variables d'environnement SFX6_*, ou SFX5_*) : SFX6_SOLO=nom1,nom2 ne rend que ces sons (ajouter amb pour
l'ambiance) ; SFX6_STEMS=1 écrit aussi stem_coups.wav, stem_lits.wav et stem_amb.wav ; SFX6_TABLE=1 affiche le niveau
de chaque événement (punch et crête, en dB du mix avant normalisation).
"""
import json, math, os, sys, wave, zlib
from collections import Counter
from functools import lru_cache
import numpy as np
from scipy.signal import butter, sosfilt, lfilter, iirpeak, stft, istft, fftconvolve
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR = 48000
NY = SR / 2

# ================================================================= hasard reproductible
RNG = np.random.default_rng(1)
def reseed(*key):
    """Graine propre à un événement (nom, instant, rang) : le son ne dépend pas des autres événements."""
    global RNG
    RNG = np.random.default_rng(zlib.crc32(repr(key).encode()))
def U(a, b): return float(RNG.uniform(a, b))
def I(a, b): return int(RNG.integers(a, b + 1))           # entier de a à b inclus

# ================================================================= briques de base
def N(d): return max(1, int(round(d * SR)))
def tt(d): return np.arange(N(d)) / SR
def noise(d): return RNG.standard_normal(N(d))
def buf(d): return np.zeros(N(d))
def put(b, t, g, a=1.0):
    """ajoute g dans b à partir de l'instant t (s), avec le gain a"""
    i = int(round(t * SR))
    if i < 0: g = g[-i:]; i = 0
    n = min(len(g), len(b) - i)
    if n > 0: b[i:i + n] += a * g[:n]
    return b
def env(n, a, r):
    """enveloppe de n échantillons : montée linéaire a (s), descente linéaire r (s)"""
    e = np.ones(n); ka = min(n, max(1, int(a * SR))); kr = min(n, max(1, int(r * SR)))
    e[:ka] *= np.linspace(0, 1, ka); e[n - kr:] *= np.linspace(1, 0, kr); return e
def expd(d, k): return np.exp(-tt(d) * k)
def hump(t, d, p=1.0): return np.sin(np.pi * np.clip(t / d, 0, 1)) ** p
def sstep(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

@lru_cache(maxsize=4096)
def _sos(kind, a, b, o):
    if kind == "bp":
        lo = max(15.0, a); hi = min(b, NY - 300.0)
        hi = max(hi, lo * 1.05)
        return butter(o, [lo / NY, hi / NY], "band", output="sos")
    if kind == "lp": return butter(o, min(a, NY - 300.0) / NY, output="sos")
    return butter(o, max(15.0, a) / NY, "high", output="sos")
def bp(x, a, b, o=2): return sosfilt(_sos("bp", round(float(a), 1), round(float(b), 1), o), x)
def lp(x, f, o=2): return sosfilt(_sos("lp", round(float(f), 1), 0.0, o), x)
def hp(x, f, o=2): return sosfilt(_sos("hp", round(float(f), 1), 0.0, o), x)
@lru_cache(maxsize=2048)
def _peak(f, q): return iirpeak(min(f, NY - 500.0) / NY, q)
def reson(x, f, q):
    """résonance étroite (filtre en cloche de facteur de qualité q, gain 1 au sommet)"""
    b, a = _peak(round(float(f), 1), float(q)); return lfilter(b, a, x)

def tvf(x, gain):
    """filtre variable dans le temps par STFT : gain(instants, fréquences) -> tableau [fréquences, instants]"""
    n0 = len(x)
    if n0 < 1100: x = np.pad(x, (0, 1100 - n0))
    f, tm, Z = stft(x, SR, nperseg=1024, noverlap=768)
    _, y = istft(Z * gain(tm, f), SR, nperseg=1024, noverlap=768)
    return np.pad(y, (0, max(0, n0 - len(y))))[:n0]
def band_gain(fc, bw):
    """bande gaussienne (écart-type bw en octaves) centrée sur fc(t)"""
    def G(tm, f):
        c = np.maximum(np.asarray(fc(tm), float), 20.0)[None, :]
        return np.exp(-.5 * (np.log2(np.maximum(f, 1.0)[:, None] / c) / bw) ** 2)
    return G

def slow(d, rate):
    """bruit lent (≈ rate points par seconde) interpolé en cosinus, écart-type ≈ 0.8"""
    n = N(d); k = int(d * rate) + 3; pts = RNG.standard_normal(k)
    x = np.arange(n) / SR * rate; i = np.floor(x).astype(int); w = (1 - np.cos(np.pi * (x - i))) / 2
    return pts[i] * (1 - w) + pts[i + 1] * w
def grain(d, fc, k=6.0):
    """modulation granuleuse 0..1 (|bruit passe-bas fc|, normalisée)"""
    return np.clip(np.abs(lp(noise(d), fc)) * k, 0, 1)
def poisson(d, rate, rmax=None):
    """instants d'un processus de Poisson d'intensité rate(t) (constante ou fonction) sur [0, d)"""
    f = rate if callable(rate) else (lambda x, r=float(rate): r)
    if rmax is None: rmax = max(f(x) for x in np.linspace(0, d, 65)) * 1.05
    rmax = max(rmax, 1e-6); out = []; x = 0.0
    while True:
        x += RNG.exponential(1 / rmax)
        if x >= d: return out
        if RNG.uniform() * rmax < f(x): out.append(x)

def _blsaw(ph, dt):
    p = np.mod(ph, 1.0); y = 2 * p - 1                    # scie avec correction polyBLEP (peu de repliement)
    m = p < dt; x = p[m] / dt[m]; y[m] -= x + x - x * x - 1
    m = p > 1 - dt; x = (p[m] - 1) / dt[m]; y[m] -= x * x + x + x + 1
    return y
def saw(f):
    dt = np.clip(np.asarray(f, float) / SR, 1e-7, .45); return _blsaw(np.cumsum(dt), dt)
def pulse(f, duty=.12):
    """train d'impulsions à bande limitée, de moyenne nulle (deux scies décalées)"""
    dt = np.clip(np.asarray(f, float) / SR, 1e-7, .45); ph = np.cumsum(dt)
    return -.5 * (_blsaw(ph, dt) - _blsaw(ph - duty, dt))
def squeak(f, duty=.12, jit=.03, band=(900, 4000)):
    """stick-slip : train d'impulsions à la fréquence f (tableau), légèrement instable, filtré"""
    f = np.asarray(f, float)
    if jit: f = f * (1 + jit * slow(len(f) / SR, 180))
    return bp(pulse(f, duty), *band)

def modal(freqs, decays, amps, d, jit=0.0):
    """somme de modes amortis (départ en sinus : pas de discontinuité)"""
    t = tt(d); s = np.zeros(len(t))
    for f, k, a in zip(freqs, decays, amps):
        f = f * (1 + jit * RNG.standard_normal()) if jit else f
        if 20 < f < NY - 800: s += a * np.sin(2 * np.pi * f * t) * np.exp(-t * k)
    return s
def click(d=.004, a=2000, b=8000):
    """petit éclat de bruit filtré (attaque 0,2 ms, décroissance rapide)"""
    n = N(d); x = bp(noise(d), a, b) * np.exp(-np.linspace(0, 6, n))
    k = min(n, 10); x[:k] *= np.linspace(0, 1, k); return x

# ---------------------------------------------------------------- eau
def bubble(f0=400, d=.07, rise=1.8, k=45):
    """bulle de Minnaert : sinus dont la hauteur monte (f0 -> f0·rise sur 60 % de d), amorti"""
    t = tt(d); f = f0 * (1 + (rise - 1) * np.clip(t / (d * .6), 0, 1))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * k) * (1 - np.exp(-t * 3000))
def drip(f0=None, d=.04):
    """goutte : petit tic d'impact puis « plip » qui monte vite (×3.2 en 20 ms)"""
    f0 = f0 or U(900, 1700); t = tt(d)
    f = f0 * (1 + 2.2 * np.clip(t / .02, 0, 1))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 180) * (1 - np.exp(-t * 4000))
    return put(s, 0, click(.0012, 2500, 10000), .2)

# ---------------------------------------------------------------- bois, métal, verre (familles de l'épisode 1, revues)
def wood(f0=320, d=.35, bright=1.0, body=1.0, damp=1.0):
    f0 *= U(.96, 1.04)
    s = modal([f0, f0 * 2.31, f0 * 3.9, f0 * 5.7, f0 * 8.1], [28 * damp, 45 * damp, 70 * damp, 95 * damp, 130 * damp],
              [1, .6 * bright, .45 * bright, .3 * bright, .2 * bright], d)
    s += .5 * body * lp(noise(d), 300) * expd(d, 35)
    return put(s, 0, click(.008, 1500, 6000), 1.4 * bright) * .55
def clang_body(f0, d, damp=1.0):
    r = (1, 1.47, 2.09, 2.76, 3.61, 5.1)
    s = modal([f0 * x * U(.985, 1.015) for x in r], [k * damp for k in (6, 8, 10, 13, 17, 24)], [1, .8, .6, .5, .4, .3], d)
    return s + .35 * bp(noise(d), 1500, 7000) * expd(d, 45)
def metal_creak(d=.6, f0=140):
    t = tt(d); f = f0 * (1 + .5 * np.sin(2 * np.pi * 1.3 * t))
    return bp(pulse(f, .08), 900, 4500) * env(len(t), .05, .2) * .7
def pop_(f0=380, f1=980, d=.07):
    t = tt(d); f = f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 60) * (1 - np.exp(-t * 4000))
def twang(f0, d, wob=.12, rate=9.5):
    """planche qui vibre : fondamental grave riche en harmoniques (audible sur téléphone), qui ondule à `rate` Hz"""
    t = tt(d)
    f = f0 * (1 + wob * np.exp(-t * 3) * np.sin(2 * np.pi * rate * t)) * (1 - .05 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = .8 * np.tanh(2.2 * np.sin(ph)) + .45 * np.sin(2 * ph + .3) + .2 * np.sin(3 * ph + .9) + .1 * np.sin(5 * ph)
    am = .75 + .25 * np.cos(2 * np.pi * rate * t)
    return lp(s * am * np.exp(-t * 2.6), 2200)

# ---------------------------------------------------------------- stéréo
def pan_gains(p):
    th = (np.clip(p, -1, 1) + 1) * np.pi / 4; return np.cos(th), np.sin(th)
def place(out2, t, g, p=0.0, a=1.0):
    """pose un son mono g dans un tampon stéréo out2 (2, n), panoramique p"""
    gl, gr = pan_gains(p); put(out2[0], t, g, a * gl); put(out2[1], t, g, a * gr); return out2
def pan_sweep(x, p0, p1):
    gl, gr = pan_gains(np.linspace(p0, p1, len(x))); return np.stack([x * gl, x * gr])
def st(d): return np.zeros((2, N(d)))

# ================================================================= recettes
# Chaque recette reçoit un événement e (champs t, v, d, f, n et run_i / run_n / run_p = rang dans une série
# rapprochée du même son, gap = écart jusqu'au même son suivant) et renvoie un tableau mono ou stéréo (2, n),
# ou un couple (tableau, avance) si le son commence avant l'instant de synchronisation (élan de la hache).

# ---------------------------------------------------------------- m1 : l'avant (0 -> 11.6 s)
def r_casse(e):
    """planche du plongeoir qui casse : craquement sec, fibres qui lâchent en chaîne, corps composite, petit boing"""
    out = buf(.8)
    put(out, 0, click(.005, 1000, 9000), 2.2)
    put(out, .0007, click(.0025, 3000, 12000), 1.2)
    for k in range(9):
        put(out, U(.002, .045) * (k / 9) ** .7 + U(0, .004), click(U(.002, .007), U(900, 2500), U(5000, 10000)), U(.35, 1.1) * (1 - k / 14))
    put(out, .001, modal([U(200, 220), U(330, 350), U(545, 575), U(860, 900)], [30, 42, 60, 80], [.8, .5, .35, .2], .5), .9)
    put(out, 0, lp(noise(.12), 500) * expd(.12, 35), .7)
    put(out, .03, twang(120, .45), .3)
    return out

def r_bloup(e):
    """objet qui tombe dans l'eau : petite gerbe, gros « bloup » de la cavité, quelques bulles"""
    out = buf(.6)
    put(out, 0, bp(noise(.05), 400, 4000) * expd(.05, 70), .35)
    put(out, U(.008, .02), bubble(U(170, 320), .16, U(1.35, 1.6), 22))
    for k in range(I(2, 4)):
        put(out, U(.04, .3), bubble(U(350, 800), U(.04, .07), U(1.5, 1.9), U(45, 70)), U(.25, .55))
    return lp(out, 3500)

def r_plongeoir(e):
    """plongeoir : « bwoiinng » grave qui ondule, pied rouillé qui vibre, claquement de départ"""
    d = 1.4; out = twang(U(88, 96), d)
    out += modal([520, 1340, 2210], [9, 14, 20], [.12, .06, .03], d, jit=.02)
    put(out, 0, bp(noise(.12), 200, 1400) * expd(.12, 40), .6)
    put(out, 0, click(.003, 800, 4000), .4)
    return out

def r_grince_panneau(e):
    """panneau rouillé qui se balance : grincement aller (fort) puis retour (plus faible)"""
    out = buf(1.0)
    for x0, d, a in ((0, .38, 1), (.5, .3, .55)):
        t = tt(d); f = U(150, 190) * (1 + .45 * np.sin(np.pi * t / d) ** 2)
        s = pulse(f * (1 + .03 * slow(d, 40)), .08)
        s = bp(s, 700, 4200) + .8 * reson(s, U(1050, 1250), 9) + .5 * reson(s, U(2400, 2800), 12)
        put(out, x0, s * hump(t, d, .8), a)
    return out

def r_plic(e):
    """goutte ; avec n : n gouttes de plus en plus espacées"""
    n = int(e.n or 1)
    if n <= 1: return drip()
    out = buf(2.0); x = 0.0; gap = U(.05, .08)
    for k in range(n):
        put(out, x, drip(), U(.6, 1) * .87 ** k); x += gap; gap *= 1.3
    return out

def r_bache(e):
    """bâche : décollement qui grésille en accélérant, claquements de plus en plus lents, envol"""
    d = 1.45; out = buf(d)
    rip = buf(.5)
    for x in poisson(.46, lambda x: 150 + 2600 * x, 1400):
        put(rip, x, hp(noise(U(.0008, .0025)), 1300), U(.15, 1) * (.4 + 1.3 * x))
    tr = tt(.5); rip = bp(rip, 900, 7500) + .22 * bp(noise(.5), 1200, 5000) * np.clip(tr / .46, 0, 1) ** 2 * (tr < .47)
    put(out, 0, rip)
    x, per = .36, 1 / 15
    while x < 1.25:                                       # la bâche claque dans l'air
        g = lp(noise(.06), 1500) * expd(.06, 45); g[:N(.002)] *= np.linspace(0, 1, N(.002))
        put(out, x, g, .9 * (1 - (x - .36) / 1.0) ** 1.2); x += per; per *= 1.12
    t = tt(d); out += bp(noise(d), 180, 1400) * np.exp(-.5 * ((t - .55) / .22) ** 2) * .7
    put(out, .4, lp(noise(.28), 160) * expd(.28, 10))
    return pan_sweep(out, -.35, .1)

def r_sortie_eau(e):
    """objet sorti de l'eau : succion, ruissellement, gouttes qui s'espacent ; v > 1.15 = gros objet (plus long)"""
    big = e.v > 1.15; d = 1.9 if big else 1.4; out = buf(d)
    t = tt(.16)
    suc = tvf(noise(.16), band_gain(lambda tm: 320 + 900 * np.clip(tm / .14, 0, 1), .45)) * np.clip(t / .05, 0, 1) * np.exp(-t * 8)
    put(out, 0, suc, .8)
    for k in range(3): put(out, U(0, .1), bubble(U(280, 520), .07, 1.7, 40), U(.3, .6))
    rd = .75 if big else .45; t = tt(rd)
    ro = bp(noise(rd), 700, 6000) * (.55 + .45 * grain(rd, 30, 4)) * np.exp(-t / (rd * .45)) * np.clip(t / .03, 0, 1)
    for x in poisson(rd, lambda x: 140 * math.exp(-x / (rd * .5)), 150): put(ro, x, drip(U(1200, 3200)), U(.1, .35))
    put(out, .09, ro, .75)
    x, gap = .3 + U(0, .05), .045; n = I(16, 24) if big else I(12, 20)
    for k in range(n):
        if x > d - .05: break
        put(out, x, drip(), U(.3, .75) * (1 - .6 * k / n)); x += gap * U(.7, 1.3); gap *= 1.13
    return out

def r_caddie(e):
    """caddie : panier grillagé qui cliquette, cadre qui sonne, roulette qui couine"""
    d = .9; out = buf(d)
    for x in poisson(.48, lambda x: 45 * math.exp(-x * 2.5), 45):
        f = U(2300, 3600); put(out, x, modal([f, f * 1.47, f * 2.39], [U(70, 110), 130, 170], [1, .5, .3], .04), U(.15, .7))
    put(out, 0, clang_body(U(500, 540), .7), .45)
    put(out, 0, click(.003, 2500, 9000), .6)
    t = tt(.28); f = U(2200, 2600) * (1 + .03 * np.sin(2 * np.pi * 7 * t))
    sq = np.sin(2 * np.pi * np.cumsum(f) / SR) * (.6 + .4 * np.abs(slow(.28, 60)))
    put(out, .25, bp(sq, 1500, 4000) * hump(t, .28, .7), .18)
    return out

def r_chaine(e):
    """chaîne qui se tend : maillons de plus en plus serrés, « tchk » de tension, petit grincement"""
    n = int(e.n or 12); out = buf(.7); x, gap = 0.0, .042
    for k in range(n):
        f = U(1800, 3200); put(out, x, modal([f, 2.4 * f, 3.9 * f], [90, 140, 200], [1, .45, .2], .045, jit=.01), U(.4, 1))
        if RNG.uniform() < .4: put(out, x + U(.004, .009), modal([U(2000, 3400)], [150], [1], .03), U(.2, .5))
        x += gap; gap *= .9
    put(out, x + .01, click(.004, 1500, 6000), 1.3)
    put(out, x + .01, metal_creak(.2), .3)
    return out

def r_bonde(e):
    """bonde arrachée : THWOCK de ventouse (saturé doux pour passer sur téléphone), grosses bulles, remous"""
    out = buf(1.0); t = tt(.1); f = 70 * (1 + 3.5 * np.clip(t / .05, 0, 1))
    put(out, 0, np.tanh(2.0 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30)), 1.1)
    put(out, 0, lp(noise(.06), 900) * expd(.06, 60), .8)
    put(out, 0, click(.004, 600, 4000), .7)
    for k in range(10): put(out, U(.06, .55), bubble(U(170, 420), .13, U(1.4, 1.7), U(18, 26)), U(.3, .8))
    put(out, .05, lp(noise(.45), 700) * expd(.45, 7) * np.clip(tt(.45) / .05, 0, 1), .25)
    return out

def r_tourbillon(e):
    """lit : tourbillon de vidange (remous qui accélère, gorge creuse, glouglous, sifflement ténu), qui tourne en stéréo"""
    d = e.d or 2.6; t = tt(d); k = t / d
    swirl = lp(noise(d), 700) * (.6 + .4 * np.sin(2 * np.pi * np.cumsum(3 + 3 * k) / SR)) * .5
    throat = tvf(noise(d), band_gain(lambda tm: 300 + 60 * np.sin(2 * np.pi * .7 * tm) + 120 * tm / d, .3)) * .5
    gur = buf(d)
    for x in poisson(d, lambda x: 14 + 20 * x / d, 34): put(gur, x, bubble(U(160, 420) * (1 - .3 * x / d), .09, 1.7, 30), U(.2, .6))
    x = U(.2, .4)
    while x < d - .2:                                     # glouglous profonds, de plus en plus serrés
        put(gur, x, bubble(U(110, 170), .16, 1.4, 16), U(.5, .8)); x += U(.22, .42) * (1 - .35 * x / d)
    wh = np.sin(2 * np.pi * np.cumsum(480 + 60 * np.sin(2 * np.pi * .7 * t)) / SR) * .025 * np.clip(k * 2, 0, 1)
    p = .35 * np.sin(2 * np.pi * np.cumsum(.4 + .8 * k) / SR)     # le remous tourne de plus en plus vite
    gl, gr = pan_gains(p); m = swirl + throat
    out = np.stack([m * gl, m * gr]); place(out, 0, gur + wh, 0)
    return out * env(len(t), .3, .4)

def r_slurp(e):
    """dernières gorgées : alternance air / eau (bascule aléatoire), bulles qui montent, petit « plop » final"""
    d = .8; t = tt(d); n = len(t); g = np.zeros(n); state, i = 0, 0
    while i < n:
        seg = int(U(.02, .07) * SR); g[i:i + seg] = state; state ^= 1; i += seg
    g = lp(g, 120); fc = 400 + 900 * t / d; water = np.zeros(n)
    for j in np.where(np.diff((g > .5).astype(int)) == 1)[0]: put(water, j / SR, bubble(fc[j] * U(.8, 1.2), .05, 2.2, 60), .6)
    out = bp(noise(d), 1500, 6000) * .35 * (1 - g) + bp(noise(d), 300, 1500) * .4 * g + water
    put(out, d - .09, bubble(600, .08, 3.0, 40), .8)
    return out * env(n, .02, .08)

def r_raclette(e):
    """raclette : poussée humide de la vase, bulles qui gargouillent, couinement du caoutchouc en fin de course"""
    d = min(.72, max(.35, (e.gap or 9) + .05)); t = tt(d)
    sp = hump(t, d * .85, .8)
    push = bp(noise(d), 120, 900) * (.6 + .4 * grain(d, 20, 5) * 1.5) * sp
    sq = buf(d)
    for x in poisson(d * .85, 25, 26): put(sq, x, bubble(U(150, 380), .06, U(1.3, 1.7), 50), U(.15, .4))
    out = push * .9 + sq + bp(noise(d), 900, 3000) * sp * .12
    tq = tt(.12); fq = U(300, 330) + 50 * tq / .12
    put(out, d - .16, squeak(fq, .12, .03, (900, 3500)) * hump(tq, .12, .7), .45)
    return out * env(len(t), .05, .08)

def r_siphon(e):
    """siphon : bulles de plus en plus graves, remous, gros glouglou et aspiration finale"""
    d = 1.05; out = buf(d); x = 0.0; n = I(9, 13)
    for k in range(n):
        put(out, x, bubble(500 - 320 * k / n + U(-30, 30), U(.06, .1), U(1.3, 1.6), 30), U(.35, .8)); x += U(.04, .085)
    t = tt(d); out += lp(noise(d), 600) * (.5 + .5 * np.sin(2 * np.pi * 5 * t)) * .35 * np.exp(-t * 2)
    put(out, x + .02, bubble(150, .17, 1.5, 14))
    put(out, x + .08, hp(noise(.1), 1500) * hump(tt(.1), .1), .18)
    return out * env(len(out), .01, .1)

def r_deboulonnage(e):
    """n boulons (4) : couinement du filetage rouillé qui accélère, puis le boulon saute (ping)"""
    n = int(e.n or 4); out = buf(.35 + .065 * n)
    for k in range(n):
        x = k * .065; t = tt(.06); f = U(850, 1000) * (1 + .4 * t / .06)
        put(out, x, squeak(f, .1, .04, (1500, 5000)) * hump(t, .06, .6), .5)
        put(out, x + .055, modal([U(3600, 4000), U(5900, 6300)], [60, 90], [1, .5], .12), .8)
        put(out, x + .055, click(.002, 3000, 9000), .5)
    return out

def r_clang(e):
    """coup de métal accordé (f) ; sous 300 Hz, pièce lourde et rouillée : plus mate, avec un coup sourd"""
    f0 = e.f or 420; heavy = f0 < 300
    out = clang_body(f0, .8 if heavy else 1.2, 2.2 if heavy else 1.0)
    put(out, 0, click(.003, 2000, 8000), .8)
    if heavy: put(out, 0, lp(noise(.2), 300) * expd(.2, 25), .8)
    return out

def r_grillage(e):
    """grillage qui s'enroule : tintements serrés qui pulsent avec la rotation, frottement, poteaux"""
    d = 1.0; out = buf(d)
    for x in poisson(.75, lambda x: 60 * (1 + math.sin(2 * math.pi * 6 * x)) * (1 - x / .9), 130):
        f = U(2500, 7000); put(out, x, modal([f, f * 1.6], [U(60, 120), 160], [1, .4], .03), U(.1, .6))
    put(out, .6, clang_body(160, .7, 1.5), .22)
    put(out, 0, bp(noise(.7), 600, 2500) * hump(tt(.7), .7), .15)
    return pan_sweep(out, -.1, .45)

def r_tole(e):
    """tôle qui claque : choc, modes de tôle qui ondulent, petits rebonds qui claquettent"""
    d = 1.2; out = buf(d); f0 = U(230, 300); t = tt(d)
    sheet = modal([f0 * r for r in (1, 1.35, 1.83, 2.4, 3.1, 4.2, 5.6, 7.3)], [9, 11, 13, 16, 20, 26, 32, 40],
                  [1, .8, .7, .5, .4, .3, .25, .2], d, jit=.01)
    sheet *= 1 + .35 * np.sin(2 * np.pi * np.cumsum(11 - 4 * t) / SR) * np.exp(-t * 3)
    put(out, 0, sheet, .5); put(out, 0, click(.004, 1200, 7000)); put(out, 0, lp(noise(.25), 200) * expd(.25, 15), .5)
    for x, a in ((U(.08, .12), .4), (U(.17, .22), .2)):
        put(out, x, click(.003, 1500, 8000), a); put(out, x, modal([f0 * 2.4, f0 * 4.2], [40, 60], [1, .6], .15), a * .5)
    return out

# ---------------------------------------------------------------- m2 : le bassin (11.6 -> 26 s)
def r_grattoir(e):
    """grattoir : frottement granuleux, broutage de la lame (stick-slip 60–85 Hz), éclats de peinture"""
    d = min(.34, max(.18, (e.gap or 9) + .02)); t = tt(d)
    gr = .4 + .6 * grain(d, 70, 8)
    s = bp(noise(d), 1700, 7000) * gr * .8
    ch = pulse(U(60, 85) * (1 + .08 * slow(d, 30)), .15)
    s += bp(ch, 1000, 4500) * .5 + reson(ch, U(2600, 3300), 6) * .5
    s += bp(noise(d), 500, 1600) * gr * .25 + lp(noise(d), 300) * .15
    for k in range(10): put(s, U(0, d * .9), click(.002, 4000, 11000), U(.3, 1))
    return s * hump(t, d, .5) * env(len(t), .02, .06)

def r_pele(e):
    """bande de peinture qui s'arrache : crépitement dense + « zip » de l'adhérence, clac de la frisure libérée"""
    d = e.d or .5; t = tt(d); out = buf(d + .12); cr = buf(d)
    for x in poisson(d - .03, lambda x: 500 + 900 * min(1, x / (d * .6)), 1450): put(cr, x, noise(U(.0005, .0015)), U(.2, 1))
    cr = bp(cr, 1500, 6500) + .5 * bp(cr, 2500, 3500)
    zp = bp(pulse(U(260, 340) * (1 + .3 * t / d) * (1 + .08 * slow(d, 50)), .2), 1200, 5000) * .12
    put(out, 0, (cr + zp) * np.clip(t / .05, 0, 1))
    put(out, d - .02, click(.006, 800, 5000), 1.4)
    put(out, d - .01, bp(noise(.08), 600, 3000) * expd(.08, 40), .3)
    return out

def r_burin(e):
    """burin : acier sur acier (ping bref), le mur encaisse, la céramique se fend (65 % des coups)"""
    out = modal([U(3000, 3200), U(4550, 4750), U(7200, 7400), U(9700, 9900)], [70, 95, 130, 170], [.6, .4, .3, .15], .22)
    put(out, 0, click(.003, 3000, 11000), 1.5)
    put(out, 0, lp(noise(.06), 500) * expd(.06, 70), .3)
    if RNG.uniform() < .65:
        put(out, .002, bp(noise(.06), 1500, 8000) * expd(.06, 70), .6)
        for k in range(2): put(out, U(.005, .015), click(.003, 2000, 9000), U(.4, .8))
    return out

def r_tesson(e):
    """n tessons de carrelage qui tombent sur le béton : le gros morceau d'abord (tintement et rebond), puis les éclats,
    de plus en plus petits (plus aigus, plus faibles), qui atterrissent presque ensemble (en 0,05 à 0,36 s selon n)"""
    n = max(1, int(e.n or I(2, 4))); span = .05 + .022 * min(n, 14); out = buf(span + .45)
    for k in range(n):
        size = 1 / (1 + .35 * k)                              # les premiers morceaux sont les plus gros
        x = 0.0 if k == 0 else span * U(0, 1) ** .8
        f = U(2000, 3200) * (1 + .6 * (1 - size)); a = U(.6, 1) * size ** .6
        put(out, x, modal([f, 2.7 * f, 5.1 * f], [60, 90, 140], [1, .45, .2], .18), a)
        put(out, x, click(.002, 3000, 10000), .5 * a)
        if size > .3 or RNG.uniform() < .3:                   # petit rebond
            put(out, x + U(.03, .07), modal([f * U(1.02, 1.1), 2.7 * f], [80, 120], [1, .4], .1), a * U(.2, .4))
        put(out, x, bp(noise(.05), 2000, 7000) * expd(.05, 60), .15 * a)
    return out

def r_truelle(e):
    """truelle de rejointoiement : claque humide, raclement d'acier sur le mortier, petit ting"""
    out = buf(.5); t1 = tt(.08)
    slap = lp(noise(.08), 1400) * np.exp(-t1 * 50); slap[:N(.002)] *= np.linspace(0, 1, N(.002))
    put(out, 0, slap)
    for k in range(2): put(out, U(.01, .05), bubble(U(500, 900), .04, 1.6, 70), .3)
    ds = .32; t = tt(ds); gr = .5 + .5 * grain(ds, 50)
    put(out, .06, bp(noise(ds), 700, 4000) * gr * hump(t, ds, .8), .5)
    put(out, .06, bp(noise(ds), 200, 700) * hump(t, ds), .25)
    put(out, .38, modal([U(3300, 3500), U(5100, 5300)], [60, 90], [1, .4], .1), .18)
    return out

def r_enduit(e):
    """lisseuse : longue glisse soyeuse (sans grain), corps du mortier, petite succion quand elle se lève"""
    d = e.d or .62; t = tt(d); w = hump(t, d - .05, 1.2)
    s = tvf(noise(d), band_gain(lambda tm: 1100 + 500 * np.sin(np.pi * np.clip(tm / d, 0, 1)), 1.1)) * w
    s += bp(noise(d), 150, 600) * w * .3
    return put(s, d - .07, pop_(), .45)

def tile_click(f0):
    """clic de carreau de céramique : clic net, modes inharmoniques courts, petit corps mat sur la colle"""
    s = modal([f0, 2.32 * f0, 4.25 * f0], [90, 140, 220], [.5, .3, .15], .13, jit=.008)
    put(s, 0, click(.002, 3000, 10000), 1.3)
    s += modal([U(580, 660)], [60], [.3], .13)
    return s + lp(noise(.13), 900) * expd(.13, 120) * .25
def r_carreau(e):
    """accord de n clics de carrelage (12 ms), de plus en plus large en stéréo au fil de la vague"""
    n = max(1, int(e.n or 4)); out = st(.2); w = .15 + .4 * e.run_p
    for k in range(n): place(out, U(0, .012) if k else 0, tile_click(U(2600, 3600)), U(-w, w), U(.6, 1))
    return out
def r_clic(e):
    """un clic du domino mural (f), avec le 2e carreau de la colonne juste derrière"""
    f = e.f or U(2600, 3400); out = buf(.18)
    put(out, 0, tile_click(f * U(.985, 1.015)))
    return put(out, U(.012, .018), tile_click(f * U(1.03, 1.08)), .35)

def r_joint(e):
    """taloche à joints : écrasement humide, couinement du caoutchouc, petite succion"""
    d = min(.45, max(.22, (e.gap or 9) + .04)); t = tt(d)
    s = bp(noise(d), 180, 1400) * (.5 + 2 * grain(d, 25, 6)) * env(len(t), .03, .1) * .7
    dq = min(.2, d * .5); tq = tt(dq); fq = 700 + 400 * tq / dq
    sq = np.sin(2 * np.pi * np.cumsum(fq) / SR) * (1 + .5 * np.sign(np.sin(2 * np.pi * 30 * tq)))
    put(s, d * .35, bp(sq, 600, 3000) * hump(tq, dq, .8), .1)
    return put(s, d - .06, pop_(), .4)

def r_eponge(e):
    """éponge : glissé mouillé, mousse qui crépite (micro-bulles), deux gouttes"""
    d = min(.48, max(.25, (e.gap or 9) + .05)); t = tt(d); w = hump(t, d, 1.2)
    s = bp(noise(d), 500, 3500) * w * .7 + lp(noise(d), 700) * .3 * w
    for x in poisson(d, lambda x: 220 * math.sin(math.pi * x / d), 220): put(s, x, bubble(U(1800, 4500), .012, 1.4, 300), U(.05, .25))
    out = buf(d + .25); put(out, 0, s)
    put(out, d + U(.02, .06), drip(), .35); put(out, d + U(.1, .18), drip(), .25)
    return out

def r_essorage(e):
    """essorage : l'éponge crisse et mousse, puis le filet d'eau tombe dans le seau"""
    out = buf(1.2); t = tt(.22)
    sq = bp(noise(.22), 300, 1500) * (1 + np.sin(2 * np.pi * 12 * t)) * hump(t, .22, .6)
    for x in poisson(.22, 300, 300): put(sq, x, bubble(U(800, 2500), .015, 1.5, 200), U(.1, .4))
    put(out, 0, sq, .8)
    d = .85; t = tt(d)
    tr = bp(noise(d), 600, 4000) * np.exp(-t * 2.5) * np.clip(t / .05, 0, 1) * .35
    for x in poisson(d, lambda x: 25 * math.exp(-x * 2.5) + 3, 28): put(tr, x, drip(U(900, 2200)), U(.3, .7))
    tr += modal([620, 1230], [25, 35], [.1, .05], d)
    return put(out, .15, tr)

def r_couic(e):
    """propre qui couine : deux frottements stick-slip 650 -> 900 Hz"""
    out = buf(.5)
    for t0 in (0, .22):
        d = .17; t = tt(d); f = (650 + 250 * t / d) * (1 + .03 * RNG.standard_normal(len(t)))
        g = bp(pulse(f, .12), 1200, 5000) * hump(t, d, .7)
        put(out, t0, g, 1 if t0 == 0 else .85)
    return out

def r_ting(e):
    """étincelle de propreté : trois éclats brefs inharmoniques autour de f, halo aigu, souffle d'air"""
    f = e.f or 2637; d = .9; out = buf(d)
    for k, r in enumerate((1, 1.23, 1.61)):
        tq = tt(.25); g = np.sin(2 * np.pi * f * r * U(.99, 1.01) * tq) * np.exp(-tq * 18) * (1 + .3 * np.sin(2 * np.pi * 30 * tq))
        put(out, .035 * k, g, .5)
    out += modal([f * r for r in (1.59, 2.38, 3.17, 4.0)], [6, 8, 10, 14], [.4, .25, .15, .1], d) * .2
    t = tt(d); out += hp(noise(d), 6000) * np.exp(-t * 6) * np.clip(t / .03, 0, 1) * .05
    return out

# ---------------------------------------------------------------- m3 : les abords et l'eau (26 -> 34.6 s)
def r_feuilles(e):
    """râteau dans les feuilles sèches : dents qui grattent, craquements denses, froissement"""
    d = .55; t = tt(d); cr = buf(d)
    for x in poisson(d, lambda x: 250 + 300 * math.sin(math.pi * x / d), 560): put(cr, x, noise(U(.001, .004)), U(0, 1) ** 2)
    tines = bp(noise(d), 1500, 6000) * (.5 + .5 * np.abs(np.sin(2 * np.pi * U(40, 80) * t))) * .3
    out = tines + bp(cr, 2000, 9000) * 1.2 + lp(noise(d), 900) * .2
    return out * env(len(t), .03, .15) * hump(t, d, .3)

def r_souffle(e):
    """tas de feuilles qui s'envolent : fwoosh large qui s'assombrit, craquements qui s'éclaircissent"""
    d = .9; t = tt(d); out = st(d)
    sw = np.clip(t / .06, 0, 1) * np.exp(-np.maximum(t - .06, 0) / .2)
    for c in range(2):
        wh = tvf(noise(d), band_gain(lambda tm: 1500 - 900 * np.clip(tm / .5, 0, 1), .9)) * sw
        cr = buf(d)
        for x in poisson(.7, lambda x: 120 * math.exp(-x * 4), 120): put(cr, x, noise(U(.001, .003)), U(0, 1) ** 2)
        out[c] = wh * .8 + bp(cr, 2000, 8000)
    return out

def r_beton(e):
    """vieille dalle de béton qui casse : craquements serrés, corps de pierre, coup sourd, miettes"""
    out = buf(.6)
    for k in range(I(6, 10)): put(out, U(0, .06) if k else 0, click(U(.003, .01), 800, 6000), U(.4, 1.2))
    put(out, 0, modal([U(170, 190), U(280, 300), U(460, 480), U(700, 760)], [35, 50, 70, 90], [.8, .5, .3, .2], .4))
    put(out, 0, lp(noise(.15), 250) * expd(.15, 25), .7)
    gr = lp(noise(.45), 2500) * expd(.45, 9) * .4
    for x in poisson(.4, lambda x: 60 * math.exp(-x * 6), 60): put(gr, x, modal([U(1500, 4000)], [250], [1], .02), U(.1, .4))
    return put(out, .03, gr)

def r_dalle(e):
    """dalle de pierre qui se pose (f) : modes de pierre, contact granuleux, toc médium, petit calage"""
    f = (e.f or U(300, 500)) * U(.985, 1.015)
    s = modal([f, 1.58 * f, 2.21 * f, 3.4 * f, 4.9 * f], [30, 42, 60, 85, 120], [1, .5, .35, .2, .1], .5)
    s[:N(.08)] += bp(noise(.08), 1000, 4000) * expd(.08, 50) * .5
    s[:N(.03)] += bp(noise(.03), 600, 2500) * expd(.03, 120) * .4
    out = buf(.6); put(out, 0, s)
    return put(out, .045, s[:N(.2)], .3 if e.run_n < 5 else .1)

def r_echelle(e):
    """échelle chromée : tube qui tinte deux fois, puis le verrou s'enclenche"""
    out = buf(1.0)
    tube = lambda: modal([U(1220, 1260), U(3350, 3410), U(6570, 6650)], [15, 22, 35], [.6, .35, .2], .8)
    put(out, 0, tube()); put(out, 0, click(.003, 2000, 9000), .8); put(out, .06, tube(), .5)
    put(out, .3, click(.004, 1500, 6000)); put(out, .3, modal([2100, 3300], [120, 160], [.4, .2], .06))
    return out

def r_galets(e):
    """lit : versement de galets (grains de pierre, quelques gros clacs, souffle granuleux), large en stéréo"""
    d = e.d or 1.2; dt = d + .3; out = st(dt)
    for x in poisson(d, lambda x: 420 * max(0.0, math.sin(math.pi * x / d)) ** 1.5, 420):
        f = U(1500, 5500) * (1 - .25 * x / d); place(out, x, modal([f, 2.4 * f], [180, 260], [1, .5], .03), U(-.45, .45), U(.05, .3))
    for k in range(16):
        f = U(900, 1400); place(out, U(0, d), modal([f, 2.1 * f], [70, 110], [1, .4], .08), U(-.3, .3), .35)
    t = tt(dt); prof = np.clip(np.sin(np.pi * t / d), 0, 1) ** 1.5 * (t < d)
    for c in range(2): out[c] += (bp(noise(dt), 1500, 7000) * .12 + lp(noise(dt), 300) * .15) * prof
    return out

def r_robinet(e):
    """vanne : grincement qui monte, clac de la vanne, le cuivre résonne, l'air siffle"""
    out = buf(.9); t = tt(.35)
    put(out, 0, squeak(180 + 60 * t / .35, .12, .03, (600, 3000)) * hump(t, .35, .6), .35)
    put(out, .35, modal([240, 610, 1450], [40, 70, 110], [.6, .3, .15], .3)); put(out, .35, click(.004, 1000, 5000), .7)
    put(out, .36, modal([U(780, 820), U(2050, 2150)], [20, 30], [.2, .1], .5))
    return put(out, .38, hp(noise(.18), 2000) * hump(tt(.18), .18), .15)

def r_remplissage(e):
    """lit : remplissage. Éclaboussures sur le carrelage sec au début, puis jet qui plonge dans l'eau avec un nuage
    de bulles fines ; résonance stylisée et discrète qui monte avec le niveau (250 -> 1100 Hz, comme waterLevel)"""
    d = e.d or 3.6; t = tt(d); k = t / d
    fc = lambda tm: 250 * (1100 / 250) ** (sstep(np.asarray(tm) / d) ** .8)
    wet = np.clip(k / .25, 0, 1)
    stream = bp(noise(d), 300, 6000) * (.7 + .6 * grain(d, 40, 5))
    splat = buf(d)
    for x in poisson(d * .32, lambda x: 420 * max(0.0, 1 - x / (d * .3)), 430): put(splat, x, click(U(.001, .003), 1500, 9000), U(.1, .6))
    plunge = bp(noise(d), 150, 1200) * (.6 + .8 * grain(d, 15, 4))
    dry = stream * .5 * (1 - .4 * wet) + splat * .8 + plunge * .7 * wet
    res = tvf(dry, band_gain(fc, .2)) + .35 * tvf(dry, band_gain(lambda tm: 2 * fc(tm), .18))
    bub = buf(d)
    for x in poisson(d, 26, 27): put(bub, x, bubble(float(fc(x)) * U(.8, 1.3), .06, 1.6, 45), U(.05, .2) * min(1, x / (d * .25)))
    for x in poisson(d, lambda x: 150 * min(1.0, x / (d * .25)), 151):        # bulles fines du jet (1–5 mm : 0,5–2,5 kHz)
        put(bub, x, bubble(500 * 5 ** U(0, 1) * (1 + .25 * x / d), U(.025, .05), U(1.1, 1.3), U(60, 90)), U(.03, .14))
    mono = lp(dry, 7000) * .8 + res * 1.1 + bub
    put(mono, 0, lp(noise(.35), 2500) * expd(.35, 8), 1.3)              # premier jet
    mono *= env(len(t), .03, .45)
    side = (bp(noise(d), 400, 5000) * .25 * wet) * env(len(t), .03, .45)  # le clapot s'élargit quand le bassin se remplit
    gl, gr = pan_gains(-.2)
    return np.stack([mono * gl + side, mono * gr - side])

def r_clapotis(e):
    """clapotis : 3–4 vagues douces contre les parois, de plus en plus faibles, petites bulles"""
    out = buf(1.3); x = 0.0
    for k in range(I(3, 4)):
        sd = .45; t = tt(sd)
        sl = reson(bp(noise(sd), 200, 1500), U(450, 700), 2.5) * np.clip(t / .12, 0, 1) * np.exp(-np.maximum(t - .12, 0) / .12)
        put(out, x, sl, .8 * .7 ** k); put(out, x + .1, click(.003, 800, 3000), .2 * .7 ** k)
        for j in range(2): put(out, x + U(.08, .25), bubble(U(400, 900), .05, 1.5, 60), U(.1, .3) * .7 ** k)
        x += U(.3, .4)
    return out

# ---------------------------------------------------------------- m4 : sauna et poêle (34.6 -> 47.6 s)
def r_poutre(e):
    """berceau lourd qui tombe : thunk de bois grave, le sol encaisse, petit rebond"""
    out = buf(.8)
    put(out, 0, wood(U(118, 135), .55, .6, 1.8)); put(out, 0, lp(noise(.25), 160) * expd(.25, 14), .6)
    return put(out, U(.16, .19), wood(U(140, 160), .3, .5, .8), .25)

def r_douve(e):
    """douve qui s'emboîte (f) : claquement dans la rainure puis toc de bois franc amorti, légèrement désaccordé
    (des douves, pas une gamme) ; le fût résonne de plus en plus à mesure qu'il se ferme"""
    f = (e.f or 392) * U(.975, 1.025); d = .3; out = buf(d + .02)
    put(out, 0, click(.004, 1500, 6500), 1.1)
    kn = modal([f, 2.31 * f, 3.9 * f, 5.7 * f], [40, 62, 90, 125], [1, .45, .3, .15], d) + lp(noise(d), 380) * expd(d, 45) * .45
    put(out, .012, kn); put(out, .012, bp(noise(.02), 800, 3000) * expd(.02, 150), .3)
    return put(out, .012, modal([U(165, 185), U(390, 420)], [40, 55], [1, .4], d), .25 * e.run_p)

def r_cle(e):
    """COUP HÉROS : la douve-clé claque, tout le tonneau tonne (boum grave saturé doux + modes du fût),
    les douves se tassent en petits tocs"""
    d = 1.1; out = buf(d); f = e.f or 1046.5
    put(out, 0, click(.006, 1200, 9000), 2.4); put(out, .0008, click(.003, 2500, 12000), 1.4)
    put(out, .006, modal([f, 2.31 * f, 3.9 * f], [28, 45, 70], [1, .45, .25], .45, jit=.01), .8)
    boom = modal([95, 150, 232, 340, 470], [16, 26, 34, 45, 60], [.8, .45, .35, .25, .15], d)
    put(out, .004, np.tanh(1.6 * boom), 1.3)
    put(out, 0, lp(noise(.3), 260) * expd(.3, 16), .9)
    for k in range(5): put(out, U(.04, .16), wood(U(500, 900), .08, 1.0, .2), U(.12, .3))
    return out

def r_toc(e):
    """petit toc de bois (f facultatif)"""
    return wood(e.f or U(600, 800), .2, 1.2, .3)

def r_cliquet(e):
    """sangle à cliquet : n coups de levier (3 dents chacun), le cliquet retombe, la sangle se tend, verrou final"""
    n = int(e.n or 6); out = buf(.7 + .02 * n); x, gap = 0.0, .055
    for k in range(n):
        for dx, a in ((0, .5), (.011, .7), (.019, 1.0)):
            g = modal([3600 * U(.97, 1.03) * (1 + .03 * k), 5300], [250, 300], [.4, .2], .03)
            put(out, x + dx, put(g, 0, click(.002, 2500, 9000)), a)
        put(out, x + .027, click(.0015, 4000, 10000), .35); put(out, x, bp(noise(.03), 300, 1200) * expd(.03, 90), .2)
        x += gap; gap *= .93
    lock = modal([1900, 2850], [80, 100], [.5, .3], .12); put(lock, 0, click(.004, 1500, 7000), 1.6)
    return put(out, x + .03, lock)

def r_vitre(e):
    """vitre posée : tintement de verre, petit coup sourd"""
    out = modal([U(2100, 2300), U(3400, 3500), U(5100, 5300), U(7000, 7200)], [22, 30, 40, 55], [.6, .45, .35, .25], .6)
    put(out, 0, click(.002, 3000, 10000), .7)
    return out + lp(noise(.6), 250) * expd(.6, 30) * .35

def r_loquet(e):
    """loquet : la barre frappe la gâche, clic qui s'enclenche, la porte en bois"""
    out = buf(.5)
    put(out, 0, click(.004, 1500, 6000)); put(out, 0, modal([1450, 2900, 4700], [70, 110, 140], [.4, .2, .1], .1))
    put(out, .035, click(.003, 2000, 8000), .7); put(out, .035, modal([1900, 3100], [90, 120], [.3, .15], .08))
    return put(out, .03, wood(U(170, 200), .3, .5, 1.0), .35)

def r_scotch(e):
    """film de protection arraché : crépitement qui accélère, « zip » de l'adhésif, le film se libère et flotte"""
    d = e.d or .55; t = tt(d); out = buf(d + .3); sp = np.clip(t / (d * .8), 0, 1)
    cr = buf(d)
    for x in poisson(d * .92, lambda x: 300 + 1500 * min(1, x / (d * .8)), 1850): put(cr, x, noise(U(.0004, .0012)), U(.15, 1))
    cr = bp(cr, 1500, 9000) * (.5 + .6 * sp)
    zp = bp(pulse((380 + 380 * sp) * (1 + .12 * slow(d, 45)), .25), 1200, 6000) * .18 * (.3 + .7 * sp)
    put(out, 0, (cr + zp) * np.clip(t / .04, 0, 1))
    x = d - .02; put(out, x, bp(noise(.02), 1000, 7000) * expd(.02, 120), .9)
    for k in range(3): put(out, x + .03 + .04 * k, lp(noise(.03), 2500) * expd(.03, 90), .35 * .6 ** k)
    for xx in poisson(.18, 60, 61): put(out, x + .02 + xx, click(U(.001, .003), 2000, 8000), U(.1, .5))
    return out

def r_ponceuse(e):
    """lit : ponceuse orbitale. Moteur qui monte et redescend, bourdonnement de l'orbite, papier de verre
    modulé par le zigzag (1,6 Hz), grains de sciure"""
    d = e.d or 2.6; t = tt(d)
    up = 1 - np.exp(-t / .07); dn = np.clip((t - (d - .35)) / .35, 0, 1)
    contact = np.clip(t / .25, 0, 1) * (1 - dn)
    zig = np.abs(np.cos(2 * np.pi * 1.6 * (t - .05)))                 # appui qui suit le zigzag (1,6 Hz)
    f = (40 + 168 * up) * (1 - .72 * dn) * (1 + .01 * np.sin(2 * np.pi * 13 * t) - .025 * contact * zig + .01 * slow(d, 4))
    s = saw(f); mot = bp(s, 150, 3000) * .16 + reson(s, 1100, 3) * .07
    orb = bp(noise(d), 800, 5000) * (.6 + .4 * np.sin(2 * np.pi * np.cumsum(f * .95) / SR)) * .3
    sand = bp(noise(d), 1800, 7000) * (.45 + .55 * zig) * (.8 + .2 * grain(d, 40, 4)) * contact * .5
    pad = lp(noise(d), 250) * (.6 + .4 * zig) * contact * .12             # le patin sur les lames
    gr = buf(d)
    for x in poisson(d, 110, 111): put(gr, x, click(.0015, 3000, 10000), U(.05, .3))
    return (mot + orb + sand + pad + gr * contact) * env(len(t), .06, .25)

def r_huile(e):
    """chiffon huilé : glissé gras et doux, petit voile aigu"""
    d = min(.4, max(.2, (e.gap or 9) + .05)); t = tt(d); w = hump(t, d, 1.5)
    s = bp(noise(d), 300, 2500) * w * .6 + bp(noise(d), 3000, 7000) * w * .08
    return s + reson(bp(noise(d), 400, 1500), U(700, 900), 4) * w * .15

def r_fonte(e):
    """COUP HÉROS 2 : le poêle en fonte atterrit. Clonk massif (modes denses de fonte), le sol encaisse,
    la porte et le couvercle claquettent, petit rebond"""
    d = 1.4; out = buf(d)
    put(out, 0, click(.006, 1000, 8000), 2.0); put(out, .0005, click(.003, 2500, 11000))
    body = modal([U(205, 215), U(340, 350), U(515, 530), U(755, 770), U(1120, 1140), U(1570, 1600), U(2330, 2370)],
                 [8, 10, 13, 17, 22, 28, 36], [1, .8, .65, .5, .4, .3, .2], d)
    put(out, .001, body, .9); put(out, 0, wood(U(95, 110), .5, .4, 2.0), .9); put(out, 0, lp(noise(.35), 180) * expd(.35, 12))
    for k in range(7):
        x = U(.03, .09) if k < 5 else U(.15, .3)
        put(out, x, modal([U(1700, 1900), U(2600, 2800), U(4100, 4300)], [90, 120, 150], [1, .6, .3], .08), U(.25, .55))
        put(out, x, click(.002, 2000, 8000), .3)
    return put(out, U(.15, .18), body[:N(.4)], .25)

def r_tuyau_cuivre(e):
    """tuyau de cuivre qui s'emboîte : tintement clair, petit tic de calage"""
    out = modal([U(1820, 1880), U(4350, 4450), U(7700, 7900)], [25, 40, 60], [.5, .3, .15], .45)
    put(out, 0, click(.003, 2000, 8000)); put(out, .04, click(.002, 3000, 9000), .4)
    return put(out, .04, modal([U(2600, 2800)], [90], [.2], .06))

def stone_clack(f):
    s = modal([f, 2.1 * f, 3.6 * f, 5.3 * f], [60, 90, 120, 160], [1, .5, .3, .15], .14, jit=.01)
    return put(s, 0, click(.0025, 1500, 9000))
def r_pierre(e):
    """pierre de sauna dans le panier métal (f) : clac sec de pierre, parfois double, le panier sonne ; n pierres"""
    n = int(e.n or 1); out = buf(.3 + .09 * n); x = 0.0
    for k in range(n):
        f = e.f * U(.98, 1.02) if (e.f and n == 1) else U(700, 1500)
        put(out, x, stone_clack(f))
        if RNG.uniform() < .35: put(out, x + .015, stone_clack(f * U(1.05, 1.3)), .4)
        put(out, x, modal([U(1380, 1420), U(2330, 2370)], [40, 60], [.15, .08], .3)); x += U(.05, .09)
    return out

def r_hache(e):
    """bûche fendue : élan (fwip montant, 85 ms avant l'impact), le fer mord, corps de la bûche, fibres qui craquent"""
    pre = .085; out = buf(pre + .75); t = tt(pre)
    put(out, 0, tvf(noise(pre), band_gain(lambda tm: 600 + 2400 * np.clip(tm / pre, 0, 1), .8)) * (t / pre) ** 2, .35)
    put(out, pre, click(.004, 1200, 8000), 1.8)
    put(out, pre, modal([U(1750, 1850), U(2900, 3000), U(4250, 4350)], [35, 50, 70], [1, .7, .5], .3), .35)
    put(out, pre, wood(U(100, 110), .45, .7, 2.2), 1.2)
    for k in range(10): put(out, pre + .04 + U(0, .08), click(U(.002, .006), 800, 6000), U(.4, 1.0))
    put(out, pre + .05, bp(noise(.12), 700, 4000) * expd(.12, 30), .35)
    return out, pre

def r_buche(e):
    """bûche qui tombe dans le foyer : clonk de bois, la fonte résonne un peu"""
    out = buf(.45); put(out, 0, wood(U(330, 520), .3, 1.3, .7), 1.1)
    return put(out, .002, modal([U(380, 420), U(880, 940), U(1500, 1600)], [20, 28, 36], [.25, .15, .08], .35))

def r_porte_fonte(e):
    """porte du poêle : clank de fonte puis clic du loquet"""
    out = buf(.9); put(out, 0, clang_body(U(320, 340), .7, 1.6), .6); put(out, 0, click(.004, 1000, 6000), .9)
    put(out, .06, click(.003, 2000, 8000), .7); return put(out, .06, modal([U(1900, 2000), 3100], [90, 120], [.4, .2], .08))

def r_allumette(e):
    """allumette : frottement granuleux sur le frottoir, la flamme s'embrase (fwoomp), petits crépitements"""
    out = buf(.9); t = tt(.13)
    scr = bp(noise(.13), 2000, 9000) * (.4 + .6 * grain(.13, 90, 8)) * env(len(t), .01, .04)
    for x in poisson(.12, 220, 221): put(scr, x, click(.001, 3000, 10000), U(.2, .8))
    put(out, 0, scr, .9)
    t2 = tt(.65); fl = (bp(noise(.65), 500, 6000) * .5 + lp(noise(.65), 2500)) * np.minimum(t2 / .04, 1) * np.exp(-np.maximum(t2 - .04, 0) * 6)
    put(out, .1, fl, .7); put(out, .1, lp(noise(.4), 400) * expd(.4, 9), .6)
    for x in poisson(.4, 12, 13): put(out, .15 + x, click(.002, 1500, 6000), U(.1, .3))
    return out

def r_vapeur(e):
    """eau sur les pierres brûlantes : éclaboussure, petites explosions, grésillement qui s'éteint, souffle de vapeur"""
    d = 2.0; t = tt(d); s = buf(d)
    for x in poisson(d, lambda x: 3000 * math.exp(-x * 1.6) + 150, 3200): put(s, x, hp(noise(.0015), 3000), U(0, 1) ** 2)
    s = bp(s, 2500, 10000) * .35
    hiss = hp(noise(d), 2500) * np.exp(-t * 1.5) * (1 - np.exp(-t * 40)) * .3
    whoosh = bp(noise(d), 200, 1200) * np.sin(np.pi * np.clip(t / .9, 0, 1)) * .3
    out = s + lp(hiss, 10000) + whoosh
    put(out, 0, bp(noise(.2), 300, 3000) * expd(.2, 25), .8)
    for x in poisson(.3, 25, 26): put(out, x, click(U(.002, .005), 1200, 7000), U(.3, .8))
    return lp(out, 9000) * env(len(t), .005, .3)

def r_feu(e):
    """lit jusqu'à la fin : feu de bois dans le poêle. Embrasement (fwoomp), grondement qui respire,
    crépitements par bouffées, quelques éclats de sève ; étouffé par la fonte (passe-bas 7 kHz)"""
    d = e.d or 10.0; t = tt(d)
    grow = np.clip(t / 1.5, 0, 1) ** .7
    roar = lp(noise(d), 220) * (.75 + .25 * slow(d, 1.5)) * .3 + bp(noise(d), 300, 900) * (.6 + .4 * slow(d, .8)) * .1
    cr = buf(d); dens = np.exp(.9 * slow(d, .7))                  # densité des crépitements, par bouffées
    for x in poisson(d, lambda x: 10 * dens[min(len(dens) - 1, int(x * SR))], 60):
        put(cr, x, bp(noise(U(.001, .006)), 1500, 8000), U(0, 1) ** 2 * 1.6)
        if RNG.uniform() < .2: put(cr, x + U(.003, .008), click(.002, 2000, 7000), U(.2, .6))
    for x in poisson(d, .8, .81): put(cr, x, wood(U(600, 1200), .06, 1.5, .2), U(.3, .6))
    for x in poisson(d, .25, .26): put(cr, x, bp(noise(.15), 3000, 7000) * hump(tt(.15), .15), .05)
    out = (roar + lp(cr, 7000)) * grow
    put(out, 0, lp(noise(.6), 400) * hump(tt(.6), .6, .5) * np.exp(-tt(.6) * 3), 1.2)
    return out * env(len(t), .02, .05)

# ---------------------------------------------------------------- m5 : la nuit (47.6 -> 62.5 s)
def r_serviette(e):
    """serviette roulée qui tombe sur le banc : flump de tissu, petit froissement, le banc"""
    d = .26; t = tt(d); out = lp(noise(d), 700) * env(len(t), .01, .14)
    out += bp(noise(d), 1500, 5000) * env(len(t), .005, .1) * .1
    return put(out, .005, wood(U(220, 260), .2, .3, .6), .12)

def r_boule(e):
    """boule de Noël en verre (f) accrochée : les aiguilles frôlent la boule, petit « tink » de verre fin, bref et
    un peu faux (modes dédoublés qui battent, désaccord de ±2,5 %) : un objet qui tinte, pas une note de glockenspiel"""
    f = (e.f or U(1568, 3136)) * U(.975, 1.025); d = .35; out = buf(d + .03)
    put(out, 0, bp(noise(.05), 2500, 8000) * hump(tt(.05), .05), .1)                 # aiguilles
    g = modal([f, f * 1.006, 2.71 * f, 2.71 * f * .996, 5.1 * f], [34, 38, 52, 56, 75], [.55, .45, .25, .2, .12], d)
    put(g, 0, click(.0012, 4000, 12000), .35)
    return put(out, .03, g)

def r_etoile(e):
    """étoile qui s'allume : pluie de petits éclats qui montent, puis scintillement granuleux qui s'éteint (pas de
    nappe tenue : rien qui sonne comme un accord), souffle d'air"""
    d = 1.2; out = buf(d); t = tt(d)
    for k in range(25):                                   # éclats qui montent (0 -> 0,6 s)
        x = .6 * (k / 25) ** 1.2 + U(0, .02); f = U(5000, 7000) + 3500 * k / 25 * U(.8, 1.1); tp = tt(.12)
        put(out, x, np.sin(2 * np.pi * f * tp) * np.exp(-tp * 45), U(.15, .35))
    for x in poisson(d - .15, lambda x: 70 * math.exp(-max(0.0, x - .5) * 3), 71):   # scintillement qui s'éteint
        tp = tt(.06); put(out, x, np.sin(2 * np.pi * U(4500, 10000) * tp) * np.exp(-tp * 70), U(.04, .14))
    return out + hp(noise(d), 6000) * hump(t, d, 2) * .04

def r_lanterne(e):
    """lanterne posée : verre, anse qui cliquette, socle sur le bois"""
    out = buf(.5)
    put(out, 0, modal([U(2800, 3200), U(4500, 4800), U(6700, 7100)], [25, 33, 45], [.6, .4, .25], .4), .45)
    put(out, .003, modal([U(2150, 2250), U(3250, 3350)], [70, 90], [.25, .12], .15))
    put(out, 0, wood(U(600, 760), .2, 1.0, .4), .35)
    return put(out, 0, click(.002, 2500, 9000), .4)

def jingle(out, t0, a=1.0):
    """grelot secoué : la bille frappe la coque 3 à 5 fois en 50 ms"""
    for j in range(I(3, 5)):
        x = t0 + U(0, .05)
        put(out, x, modal([U(2850, 2950), U(4450, 4600), U(6900, 7000), U(8800, 9200)], [12, 18, 25, 32], [.3, .2, .1, .06], .5), a * U(.4, 1))
        put(out, x, click(.0015, 4000, 11000), a * .2)
def r_couronne(e):
    """couronne accrochée : aiguilles de sapin qui froissent, grelot secoué deux fois"""
    out = buf(.9); t = tt(.32); ru = bp(noise(.32), 2000, 8000) * hump(t, .32) * .15
    for x in poisson(.3, 130, 131): put(ru, x, click(.0015, 2500, 9000), U(.1, .5))
    put(out, 0, ru); jingle(out, .05, .8); jingle(out, .17, .55)
    return out

def r_clips(e):
    """n clips de plastique (8) qui s'enclenchent le long du fil, de gauche à droite"""
    n = int(e.n or 8); out = st(.06 * n + .1)
    for k in range(n):
        g = buf(.03); put(g, 0, click(.003, 2500, 9000), .6); put(g, .004, click(.002, 3000, 10000), .8)
        put(g, .004, modal([U(2000, 2600)], [180], [.4], .02))
        place(out, .05 * k, g, -.5 + 1.1 * k / max(1, n - 1), U(.7, 1))
    return out

def bulb_pop():
    d = .04; t = tt(d); f = U(600, 800) * (1 + 1.2 * t / d)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 80) * (1 - np.exp(-t * 3000))
    return put(s, 0, click(.0015, 2500, 8000), .3)
def r_pop(e):
    """ampoule qui s'accroche : petit « pok » ; avec n, n ampoules le long du fil en 0,4 s"""
    n = int(e.n or 1)
    if n <= 1: return bulb_pop()
    out = st(.6)
    for k in range(n): place(out, .4 * k / (n - 1) + U(0, .006), bulb_pop(), -.55 + 1.1 * k / (n - 1), U(.7, 1))
    return out

TUBES = (1046.5, 1174.7, 1396.9, 1568.0, 1760.0)          # carillon à vent : do6 ré6 fa6 sol6 la6
def chime(f, a):
    d = 3.2; t = tt(d); s = np.zeros(len(t))
    for r, k, amp in ((1, 1.8, 1), (2.76, 3, .4), (5.4, 5, .2), (8.93, 8, .08)):
        for det in (-.0015, .0015):                          # modes dédoublés : légers battements
            if f * r < NY - 800: s += amp * .5 * np.sin(2 * np.pi * f * r * (1 + det) * t) * np.exp(-t * k)
    return put(s, 0, click(.0015, 3000, 10000), .15) * a
def r_carillon(e):
    """carillon à vent : n coups au hasard (6 = cascade de pose en 0,9 s ; 1–2 = un souffle la nuit)"""
    n = int(e.n or 6); spread = .9 if n > 2 else .5 * (n - 1); out = buf(spread + 3.3)
    for k in range(n): put(out, U(0, spread) if k else 0, chime(TUBES[I(0, 4)], U(.4, 1) if k else 1))
    return out

def r_projecteur(e):
    """projecteurs de la piscine : clac du relais, ronronnement 100 Hz qui gonfle puis se pose, scintillement qui monte"""
    d = 1.5; out = buf(d); t = tt(d)
    put(out, 0, modal([140, 320, 650], [40, 60, 80], [.6, .3, .15], .3)); put(out, 0, click(.003, 1500, 5000), .9)
    he = np.clip(t / .5, 0, 1) * (1 - .5 * np.clip((t - .5) / .6, 0, 1)) * env(len(t), .01, .4)
    hum = sum(a * np.sin(2 * np.pi * 100 * h * t) for h, a in ((1, 1), (2, .5), (3, .3), (4, .2), (5, .12)))
    out += lp(hum, 700) * he * .035
    return out + tvf(noise(d), band_gain(lambda tm: 2500 + 3500 * np.clip(tm / .8, 0, 1), .6)) * hump(t, d * .9, 1.5) * .1

def r_meche(e):
    """mèche de bougie qui prend : petit fff, souffle, deux ou trois crépitements (très discret)"""
    out = buf(.5); t = tt(.3)
    put(out, 0, bp(noise(.3), 800, 6000) * env(len(t), .005, .15), .3); put(out, 0, lp(noise(.3), 400) * expd(.3, 8), .25)
    for k in range(I(2, 3)): put(out, U(.02, .25), click(.002, 1500, 6000), U(.2, .5))
    return out

def r_guirlande(e):
    """guirlande qui s'allume : n petits tintements de verre (13) en cascade de gauche à droite"""
    n = int(e.n or 13); out = st(.8)
    for k in range(n):
        f = U(3000, 3800); g = modal([f, 2.6 * f], [90, 130], [1, .3], .08); put(g, 0, click(.001, 4000, 10000), .2)
        place(out, .5 * k / max(1, n - 1), g, -.6 + 1.2 * k / max(1, n - 1), U(.7, 1))
    return out

def r_interrupteur(e):
    """interrupteur : clac en deux temps, petit boîtier plastique"""
    out = buf(.12); put(out, 0, click(.004, 1500, 7000), 1.2); put(out, .018, click(.003, 2000, 8000), .6)
    return put(out, 0, modal([2400, 1200], [150, 90], [.3, .2], .08))

def r_bulles(e):
    """lit jusqu'à la fin : bain bouillonnant. Démarrage de la pompe et ruée d'eau, puis grondement des jets,
    bulles denses partout, petites bulles qui éclatent en surface, mousse"""
    d = e.d or 8.0; t = tt(d); out = st(d)
    for c in range(2):
        out[c] = lp(noise(d), 300) * .25 * (.8 + .2 * np.sin(2 * np.pi * .5 * t + c)) + hp(noise(d), 3000) * .015 * (1 + .5 * slow(d, 3))
    for x in poisson(d, 40, 41): place(out, x, bubble(U(300, 1100), .05, 1.8, 60), U(-.5, .5), U(.05, .25))
    for x in poisson(d, 10, 11): place(out, x, drip(U(1500, 3000)), U(-.6, .6), .3)
    tp = tt(.8); pump = lp(saw(25 + 23 * np.clip(tp / .6, 0, 1)), 500) * hump(tp, .8, .7) * .3
    rush = lp(noise(1.2), 1200) * np.clip(tt(1.2) / .25, 0, 1) * np.exp(-np.maximum(tt(1.2) - .25, 0) * 2.5) * .5
    place(out, 0, pump, 0); place(out, 0, rush, 0)
    return out * env(len(t), .4, .05)

def r_neige_vague(e):
    """vague de neige : fwoomp doux et aéré (pas de grondement), chhh qui gonfle et retombe, pluie de petits
    scintillements qui s'élargit en stéréo"""
    d = 2.8; t = tt(d); out = st(d); fw = bp(noise(d), 150, 900) * env(len(t), .25, 1.4) * np.exp(-t * .8)
    for c in range(2): out[c] += fw * .7 + bp(noise(d), 2500, 9000) * hump(t, d, 2) * .14
    for k in range(70):
        x = d / np.pi * math.acos(1 - 2 * U(0, 1)); tp = tt(.2)
        place(out, x, np.sin(2 * np.pi * U(4000, 9000) * tp) * np.exp(-tp * 25), U(-1, 1) * (.2 + .7 * x / d), U(.2, 1) * .06)
    return out

def r_flump(e):
    """paquet de neige : thud mou (passe-bas 450–800 Hz), crissement, poudre ;
    avec d : la neige glisse pendant d secondes puis tombe (flump à t + d)"""
    sl = e.d if (e.d and e.d > .15) else 0.0; d = .5; out = buf(sl + d); t = tt(d)
    if sl:
        ts = tt(sl); g = bp(noise(sl), 500, 3000) * hump(ts, sl, 2) ** .5 * np.clip(ts / sl, 0, 1) * .2
        for x in poisson(sl, 120, 121): put(g, x, click(.001, 1000, 4000), U(0, 1) ** 2 * .3)
        put(out, 0, g)
    put(out, sl, lp(noise(d), U(450, 800)) * env(len(t), .015, .3) * np.exp(-t * 8))
    cr = buf(.18)
    for x in poisson(.15, 400, 401): put(cr, x, click(.001, 1000, 4000), U(0, 1) ** 2)
    put(out, sl, cr, .35)
    return put(out, sl + .01, hp(noise(.3), 3000) * expd(.3, 12), .05)

def disperse(f_hi, f_lo, T):
    """impulsion à travers un filtre dispersif : retard de groupe nul à f_hi, T à f_lo (∝ 1/√f, comme les ondes
    de flexion dans la glace) -> « pew » descendant ; même idée que la cascade de passe-tout du moulin"""
    n = N(T + .06); nfft = 1 << int(math.ceil(math.log2(n * 2)))
    f = np.fft.rfftfreq(nfft, 1 / SR); fs = np.maximum(f, f_lo * .5)
    K = T / (1 / math.sqrt(f_lo) - 1 / math.sqrt(f_hi))
    tau = np.clip(K * (1 / np.sqrt(fs) - 1 / math.sqrt(f_hi)), 0, None)
    phi = 2 * np.pi * np.cumsum(tau) * (f[1] - f[0])
    mag = np.exp(-.5 * (np.log2(np.maximum(f, 1) / math.sqrt(f_hi * f_lo)) / (math.log2(f_hi / f_lo) * .42)) ** 2)
    y = np.fft.irfft(mag * np.exp(-1j * phi), nfft)[:n]
    return y / (np.abs(y).max() + 1e-12)
def r_glace(e):
    """stalactite de glace qui se forme : « pew » dispersif descendant, écho plus faible, cristaux qui crépitent ; n stalactites"""
    n = int(e.n or 1); out = buf(.55 + .13 * n); x = 0.0
    for k in range(n):
        T = U(.12, .22); ch = disperse(U(6000, 8000), U(700, 1300), T); tc = np.arange(len(ch)) / SR
        put(out, x, ch * np.exp(-tc * 3)); put(out, x + T * .55, disperse(U(5000, 6500), U(600, 1000), T * 1.4), .25)
        for xx in poisson(.25, 80, 81): put(out, x + xx, click(.0008, 4000, 12000), U(.05, .3))
        x += U(.1, .16)
    return out

def r_plouf(e):
    """le canard plonge dans le bain : petite gerbe, bloup, gouttelettes qui retombent"""
    out = buf(.8)
    put(out, 0, bp(noise(.15), 300, 3000) * expd(.15, 20), .8); put(out, 0, click(.003, 500, 3000), .4)
    put(out, .015, bubble(U(320, 380), .11, 1.7, 25), .6)
    for k in range(6): put(out, U(.12, .5), drip(U(1100, 2200)), U(.25, .5))
    return out

def r_pouic(e):
    """canard en caoutchouc : on le presse (900 -> 1300 -> 1100 Hz) puis il se relâche (700 -> 900 Hz) ; court et doux"""
    out = buf(.5)
    for t0, d, fa, fb, a in ((0, .22, 900, 1300, 1), (.28, .12, 700, 900, .6)):
        t = tt(d); f = np.interp(t, [0, d * .4, d], [fa, fb, fb * .85]) * (1 + .01 * np.sin(2 * np.pi * 22 * t))
        s = saw(f); g = bp(s, 800, 4000) + .6 * bp(s, 1500, 2500) + .1 * bp(noise(d), 1000, 5000)
        put(out, t0, g * hump(t, d, .6), a)
    return out

# ---------------------------------------------------------------- ambiance (aussi utilisable en événements)
def crow_caw(f0):
    """croassement : source riche et rugueuse, formants, montée puis chute de hauteur"""
    d = U(.28, .36); t = tt(d)
    f = f0 * (1 + .12 * np.sin(np.pi * t / d)) * (1 - .12 * t / d) * (1 + .02 * slow(d, 60))
    src = saw(f) * (1 + .6 * np.sin(2 * np.pi * 35 * t)) + .35 * noise(d)
    s = bp(src, 900, 1400) + .5 * bp(src, 1900, 2600) + .2 * bp(src, 3000, 3800)
    return lp(s * hump(t, d, .6) * env(len(t), .02, .06), 4000)
def r_corbeau(e):
    """deux croassements lointains"""
    out = buf(1.0); f0 = U(480, 560); put(out, 0, crow_caw(f0)); put(out, U(.42, .5), crow_caw(f0 * U(.95, 1.02)), .8)
    return out

def r_rouge_gorge(e):
    """phrase de rouge-gorge : notes fines et glissées (3–8 kHz), quelques trilles, finale descendante liquide"""
    out = buf(2.4); x = 0.0; base = U(4500, 6200)
    for i in range(I(5, 9)):
        d = U(.04, .12); t = tt(d); f0 = base * U(.62, 1.3)
        kind = I(0, 3); u = t / d
        glide = (.25 * u, -.25 * u, .2 * np.sin(np.pi * u), .0)[kind]
        f = f0 * (1 + glide) * (1 + (.07 * np.sin(2 * np.pi * U(40, 70) * t) if kind == 3 else 0))
        ph = 2 * np.pi * np.cumsum(f) / SR; g = (np.sin(ph) + .08 * np.sin(2 * ph)) * hump(t, d, 2) * (1 + .3 * np.sin(2 * np.pi * 25 * t))
        put(out, x, g, U(.5, 1)); x += d + U(.02, .06)
    for k in range(6):                                    # trille finale : 6 notes de 6 à 4 kHz
        t = tt(.03); f = (6000 - 400 * k) * (1 - .1 * t / .03)
        put(out, x, np.sin(2 * np.pi * np.cumsum(f) / SR) * hump(t, .03, 2), .7); x += .034
    return lp(out, 8500)

def r_hibou(e):
    """chouette hulotte au loin : « hou… » puis « hou-ou-ouuu » tremblé ; voix douce, très filtrée"""
    out = buf(1.9)
    for t0, d, f, trem in ((0, .32, 430, 0), (.62, 1.0, 410, 1)):
        t = tt(d); u = t / d
        ft = f * (1 + .05 * np.sin(np.pi * u) - .06 * u) * (1 + trem * .012 * np.sin(2 * np.pi * 9 * t))
        am = np.sin(np.pi * u) ** 1.2 * (1 - trem * .45 * (.5 + .5 * np.cos(2 * np.pi * 7 * t)) * (u < .45))
        ph = 2 * np.pi * np.cumsum(ft) / SR
        put(out, t0, (np.sin(ph) + .15 * np.sin(2 * ph) + .04 * noise(d)) * am)
    return lp(out, 1600)

def amb_wind(d):
    """vent d'hiver : grave et souffle médium décorrélés en stéréo, rafales lentes, sifflement ténu dans les rafales"""
    n = N(d); t = np.arange(n) / SR; g = .5 + .5 * np.tanh(1.2 * slow(d, .18)); out = np.zeros((2, n))
    wf = 880 + 60 * slow(d, .11)
    for c in range(2):
        gc = np.clip(g + .12 * slow(d, .5), 0, 1.2)
        whis = tvf(noise(d), band_gain(lambda tm: np.interp(tm, t, wf), .035)) * gc ** 2.5 * .7
        out[c] = lp(noise(d), 380) * (.5 + .5 * gc) + bp(noise(d), 450, 1800) * (.15 + .55 * gc ** 1.6) * .8 + whis
    return out, g
def amb_leaves(d, gust):
    """feuilles mortes qui frémissent : crépitements épars, plus serrés dans les rafales, froissement doux"""
    out = np.zeros((2, N(d)))
    for c in range(2):
        cr = np.zeros(N(d))
        for x in poisson(d, lambda x: 20 + 80 * gust[min(len(gust) - 1, int(x * SR))], 105):
            put(cr, x, noise(U(.0008, .003)), U(0, 1) ** 2)
        out[c] = bp(cr, 1800, 8000) * .8 + (bp(noise(d), 2000, 7000) * .05 + lp(noise(d), 500) * .1) * gust
    return out
def amb_hush(d):
    """neige : souffle feutré et grave qui respire, un rien d'air"""
    t = tt(d); out = np.zeros((2, N(d)))
    for c in range(2): out[c] = lp(noise(d), 900) * (.8 + .2 * np.sin(2 * np.pi * .1 * t + 2 * c)) + hp(noise(d), 5000) * .07
    return out

# ================================================================= épisode 3 : le phare d'hiver
# Recettes propres à l'épisode 3. Les recettes de l'épisode 2 ci-dessus restent disponibles (toc, tole, loquet, pop,
# etoile, couronne, interrupteur, glace, feu, truelle, lanterne, poutre, vitre…) et sont réutilisées telles quelles
# ou comme briques.

CTX = []                # (instant, nom résolu) de tous les événements : pour les recettes qui écoutent leurs voisins
def ctx_times(name, a, b):
    return sorted(t for t, s in CTX if s == name and a <= t <= b)

def voix_dip(x, g_db=-5.0, a=350.0, b=2800.0):
    """creux large dans le médium (g_db au centre, environ 1 kHz ; 1 + (g − 1)·passe-bande d'ordre 2, sans déphasage au
    centre ni encoche) : les lits continus laissent la place à la voix off"""
    return x + (db(g_db) - 1) * bp(x, a, b, o=1)

def accord(f, ref, k=.5, jit=.012):
    """hauteur « de bruitage » : l'écart de f à ref (en octaves) est multiplié par k, puis un léger désaccord aléatoire.
    Une série accordée devient des objets qui tintent de plus en plus aigu, au lieu d'une gamme qu'on pourrait chanter."""
    return ref * (max(float(f), 20.0) / ref) ** k * (1 + U(-jit, jit))

def stone(f0, heavy=0.0, d=.2):
    """choc de pierre : modes de pierre courts (1, 1.71, 2.63, 3.92), clac granuleux, corps sourd (heavy 0..1)"""
    s = modal([f0, f0 * 1.71, f0 * 2.63, f0 * 3.92], [70, 95, 130, 170], [1, .55, .4, .25], d, jit=.01)
    put(s, 0, click(.004, 2500, 9000), 1.6)
    put(s, 0, bp(noise(.03), 900, 4000) * expd(.03, 120), .5)
    return (s + (.4 + heavy) * lp(noise(d), 220) * expd(d, 45)) * .5

def glass_tink(f, d=.5, damp=1.0):
    """tintement de verre : modes de plaque inharmoniques (1, 2.32, 4.25, 6.63), dédoublés (léger battement), clic de contact"""
    s = modal([f, f * 1.004, 2.32 * f, 4.25 * f, 6.63 * f], [k * damp for k in (12, 12, 18, 28, 40)],
              [.55, .4, .45, .25, .12], d, jit=.006)
    return put(s, 0, click(.002, 3000, 10000), .5)

# ---------------------------------------------------------------- m1 : la ruine (0 -> 9.6 s)
def r_pierre_chute(e):
    """ACCROCHE (t = début de la bascule) : la pierre de la couronne racle en basculant, mortier qui s'effrite, petit
    souffle de chute, GROS CHOC à +0,44 s (secousse caméra à 0.74), rebond à +0,65 s, roulement et gravillons dès +0,85 s"""
    T = .44; out = buf(2.0)
    d = .36; t = tt(d)                                    # bascule : pierre contre pierre, grain qui s'accélère
    gr = bp(noise(d), 500, 3000) * (.35 + .65 * grain(d, 45, 6)) * np.clip(t / d, 0, 1) ** 1.5 * env(len(t), .02, .06)
    gr += reson(bp(noise(d), 200, 1200), U(380, 450), 4) * (t / d) * .4
    put(out, 0, gr, 1.0)
    for x in poisson(d, lambda x: 20 + 120 * x / d, 145): put(out, x, click(U(.001, .003), 1500, 7000), U(.15, .7))
    df = .14; tf = tt(df); put(out, T - df, bp(noise(df), 300, 1800) * (tf / df) ** 2, .25)
    boom = modal([U(95, 105), U(160, 170), U(240, 250), U(330, 345)], [14, 20, 28, 36], [1, .6, .4, .25], .5)
    put(out, T, stone(U(370, 390), 1.0, .35), 2.0)        # gros choc : pierre lourde, sol qui encaisse (saturé doux)
    put(out, T, np.tanh(1.8 * boom / np.abs(boom).max()), .9)
    put(out, T, lp(noise(.3), 180) * expd(.3, 14), 1.2); put(out, T, click(.006, 800, 7000), 1.6)
    for k in range(8): put(out, T + U(.005, .07), click(U(.002, .006), 1500, 8000), U(.2, .7))
    put(out, T + .21, stone(U(510, 530), .3, .2), .8)     # rebond
    x = T + .41; gap = U(.07, .09)                         # roulement : clacs de plus en plus serrés et faibles
    for k in range(6):
        put(out, x, stone(U(700, 950), 0, .12), .45 * .82 ** k); x += gap; gap *= U(.75, .9)
    g = .55; tg = tt(g)
    put(out, T + .4, bp(noise(g), 1500, 6000) * np.exp(-tg * 6) * (.5 + .5 * grain(g, 60, 5)), .2)
    for xx in poisson(.5, 60, 61): put(out, T + .4 + xx, modal([U(2500, 5000)], [250], [1], .02), U(.05, .25))
    return out

def r_vague_choc(e):
    """vague qui gifle les rochers : coup sourd de la masse d'eau, claque, gerbe qui siffle, gouttes qui retombent,
    ressac qui chuinte entre les galets ; large en stéréo"""
    d = 1.7; out = st(d); t = tt(d)
    body = lp(noise(d), 700) * env(len(t), .03, 1.0) * np.exp(-t * 2.2)
    whump = lp(noise(.4), 150) * env(N(.4), .02, .3)
    slap = bp(noise(.12), 300, 2500) * expd(.12, 30); slap[:N(.002)] *= np.linspace(0, 1, N(.002))
    for c in range(2):
        spray = bp(noise(d), 1500, 8000) * np.exp(-t * 3.5) * np.clip(t / .05, 0, 1) * .45
        back = bp(noise(d), 2500, 9000) * np.clip((t - .5) / .3, 0, 1) * np.exp(-np.maximum(t - .8, 0) * 2.5) * (.5 + .5 * grain(d, 40, 5)) * .15
        out[c] += body * 1.1 + spray + back
        put(out[c], 0, whump, .9); put(out[c], .01, slap, .8)
    for k in range(30):
        tp = tt(.012); place(out, U(.15, .8), np.sin(2 * np.pi * U(2000, 5000) * tp) * np.exp(-tp * 300), U(-.7, .7), U(.05, .25))
    for xx in poisson(.8, 50, 51): place(out, .7 + xx, modal([U(2500, 6000)], [300], [1], .015), U(-.6, .6), U(.03, .12))
    return out

def r_pied_de_biche(e):
    """pied-de-biche : le clou rouillé crisse en montant (stick-slip 850 -> 1750 Hz), le bois craque, le clou saute (ping)"""
    d = .26; t = tt(d); out = buf(d + .45)
    f = (850 + 900 * (t / d) ** .7) * (1 + .05 * slow(d, 40))
    sq = squeak(f, .15, .04, (1200, 6000)) * env(len(t), .02, .03)
    put(out, 0, sq + reson(sq, U(2300, 2700), 8) * .5, .6)
    put(out, 0, bp(noise(d), 200, 900) * (t / d), .15)   # le levier force sur le bois
    for k in range(7): put(out, d + U(0, .05) * (k / 7), click(U(.002, .008), 900, 6000), U(.4, 1.1))
    put(out, d, wood(U(150, 180), .35, .8, 1.2), .8)
    return put(out, d + .01, modal([U(3800, 4200), U(6100, 6500)], [40, 60], [.4, .2], .25), .35)

def r_planche_chute(e):
    """planche qui tombe sur la pierre : clac de bois creux, deux rebonds, petit claquement"""
    out = buf(.7)
    put(out, 0, wood(U(260, 330), .4, 1.0, 1.0)); put(out, 0, click(.004, 1200, 7000), .8)
    put(out, U(.07, .1), wood(U(380, 460), .3, .8, .5), .45)
    put(out, U(.15, .19), wood(U(330, 400), .2, .7, .3), .3)
    return put(out, .01, bp(noise(.05), 2000, 6000) * expd(.05, 60), .3)

def r_craque(e):
    """bois qui casse : fibres qui lâchent en chaîne, corps de la planche"""
    out = buf(.6)
    for k in range(9): put(out, U(0, .12) * (k / 9) ** .7, click(U(.003, .012), 800, 6000), U(.5, 1.4) * (1 - k / 14))
    put(out, 0, wood(U(135, 150), .5, .7, 1.4), .8)
    return put(out, .005, bp(noise(.08), 1500, 5000) * expd(.08, 40), .3)

def r_barque_racle(e):
    """l'épave racle les rochers pendant d s (0,9 par défaut ; m1 : 0,4 jusqu'au bord, le plouf suit) : coque creuse
    qui frotte (grain), bois qui geint, cailloux délogés"""
    d = min(2.0, max(.2, e.d or .9)); t = tt(d); out = buf(d + .2)
    gr = .3 + .7 * grain(d, 25, 5)
    put(out, 0, bp(noise(d), 250, 1500) * gr * hump(t, d, .6) * .8)
    put(out, 0, reson(bp(noise(d), 100, 600), U(170, 200), 5) * gr * hump(t, d, .8), .5)   # la coque résonne
    f = 45 * (1 + .35 * np.sin(2 * np.pi * .9 * t) + .1 * slow(d, 8))
    put(out, min(.1, d * .15), squeak(f, .12, .05, (500, 2600)) * env(len(t), .05, .2), .25)   # bois qui geint
    for k in range(max(3, round(6 * d / .9))): put(out, U(.05, d * .9), stone(U(600, 1000), 0, .1), U(.15, .3))
    return out

def r_plouf3(e):
    """l'épave coule : la masse frappe l'eau, grosse gerbe, « bloup » profond de la cavité, gouttes qui retombent, remous"""
    out = buf(1.3); t8 = tt(.12)
    put(out, 0, lp(noise(.3), 200) * env(N(.3), .01, .25), .7)
    put(out, 0, bp(noise(.8), 400, 6500) * expd(.8, 6) * env(N(.8), .006, .1), .8)
    put(out, .03, np.sin(2 * np.pi * np.cumsum(np.linspace(420, 120, len(t8))) / SR) * np.exp(-t8 * 25), .8)
    put(out, .09, bubble(U(150, 200), .2, 1.4, 14), .6)
    for k in range(40):
        tp = tt(U(.008, .015)); put(out, U(.08, .7), np.sin(2 * np.pi * U(1500, 5000) * tp) * np.exp(-tp * 300), U(.05, .25))
    return put(out, .15, lp(noise(.9), 300) * expd(.9, 4), .3)

def r_bulles3(e):
    """bulles qui remontent de l'épave pendant d (0,5 s) : chapelets de petites bulles de plus en plus rares, « gloup » final"""
    d = e.d or .5; out = buf(d + .2)
    for x in poisson(d, lambda x: 26 * math.exp(-1.6 * x / d) + 4, 31):
        f0 = U(350, 900); dd = U(.02, .045); tb = tt(dd); f = f0 * (1 + 2.5 * tb / dd)
        put(out, x, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tb * 90) * (1 - np.exp(-tb * 3000)), U(.1, .3))
    return put(out, max(0.0, d - .05), bubble(220, .09, 1.5, 30), .5)

def r_envol(e):
    """une pierre décolle du sol : souffle doux qui monte"""
    d = .3; t = tt(d); w = np.sin(np.pi * t / d) ** 2
    s = tvf(noise(d), band_gain(lambda tm: 500 + 1500 * np.clip(tm / d, 0, 1), .8)) * w
    return s * .6 + bp(noise(d), 1200, 3500) * w * .15

def r_pierre3(e):
    """pierre qui se pose dans la couronne (f ≈ 1,1 kHz) : clac de pierre court, petit calage ; n > 1 : n pierres en rafale.
    Hauteur rapprochée de 1 kHz (accord 0,6) : la spirale monte, sans devenir une gamme"""
    n = int(e.n or 1); out = buf(.3 + .08 * n); x = 0.0
    for k in range(n):
        f = accord(e.f, 1000.0, .6) if e.f else U(900, 1300)
        put(out, x, stone(f, .3, .2))
        if RNG.uniform() < .4: put(out, x + U(.012, .02), stone(f * U(1.04, 1.12), 0, .1), .3)
        x += U(.05, .09)
    return out

def r_mortier(e):
    """bouffée de mortier : pff sourd et poudreux, grains qui crépitent"""
    d = .2; t = tt(d); out = lp(noise(d), 900) * env(len(t), .01, .14) * .6
    out += bp(noise(d), 2000, 7000) * env(len(t), .005, .08) * .1
    for k in range(6): put(out, U(0, .08), click(.002, 3000, 8000), U(.1, .3))
    return out

# ---------------------------------------------------------------- m2 : la façade (9.6 -> 22.4 s)
def r_brosse(e):
    """lit : perceuse à brosse métallique (d s). Le moteur démarre et ronronne (il peine à l'appui), les fils d'acier
    grattent la crasse (grain dense qui suit les passes à 1,1 Hz), les éclats sautent ; roue libre à l'arrêt"""
    d = e.d or 2.7; t = tt(d)
    up = 1 - np.exp(-t / .08); dn = np.clip((t - (d - .25)) / .25, 0, 1)
    contact = np.clip((t - .12) / .2, 0, 1) * (1 - dn)
    stroke = .5 + .5 * np.abs(np.sin(2 * np.pi * 1.1 * t))
    f = (35 + 130 * up) * (1 - .7 * dn) * (1 - .06 * contact * stroke + .01 * slow(d, 5))
    s = saw(f); mot = bp(s, 160, 2400) * .2 + reson(s, 900, 4) * .06
    wire = bp(noise(d), 3000, 11000) * stroke * (.6 + 1.6 * grain(d, 60, 4)) * contact * .35
    grit = buf(d)
    for x in poisson(d, 220, 221): put(grit, x, click(.002, 4000, 12000), U(0, 1) ** 2)
    for x in poisson(d, 30, 31): put(grit, x, modal([U(5000, 7000)], [300], [1], .006), .3)
    body = bp(noise(d), 300, 1200) * stroke * contact * .08
    return (mot + wire + grit * contact * .5 + body) * env(len(t), .03, .1)

def r_mousse(e):
    """motte de mousse qui saute : arrachement humide, petit « plop », la motte retombe mollement"""
    out = buf(.6); t = tt(.07)
    put(out, 0, lp(noise(.12), 1200) * expd(.12, 30), .5)
    put(out, .02, np.sin(2 * np.pi * np.cumsum(np.linspace(220, 420, len(t))) / SR) * np.exp(-t * 40), .45)
    return put(out, U(.3, .4), lp(noise(.1), 500) * env(N(.1), .005, .08), .25)

def r_gachette(e):
    """gâchette du pistolet : clic en deux temps, petit ressort"""
    out = buf(.1); put(out, 0, click(.003, 2000, 7000)); put(out, .012, click(.003, 2000, 7000), .6)
    return put(out, 0, modal([3100], [200], [1], .03), .2)

def r_pistolet(e):
    """lit : pistolet airless (d s). Sifflement fin et aigu de la buse, pompe qui pulse à 3,2 Hz (piston + clapet) ;
    le jet se coupe entre une gâchette relâchée et la suivante ('gachette' dans la fenêtre), la pompe continue"""
    d = e.d or 2.85; t = tt(d); gate = np.ones(len(t))
    tg = [x - e.t for x in ctx_times("gachette", e.t + .1, e.t + d - .1)]
    for a, b in zip(tg[0::2], tg[1::2] + [d] * (len(tg) % 2)): gate[N(a):N(b)] = 0
    gate = uniform_filter1d(gate, N(.02))
    fl = 1 + .25 * slow(d, 30)
    hiss = (bp(noise(d), 4500, 14000) * .45 + bp(noise(d), 1500, 4000) * .12) * fl
    pump = buf(d); per = 1 / 3.2; x = U(0, per)
    while x < d:
        put(pump, x, lp(noise(.06), 160) * expd(.06, 40), .5); put(pump, x + .01, click(.002, 1500, 5000), .15); x += per
    return (hiss * gate + pump * .8) * env(len(t), .03, .08)

def r_scotch_pose(e):
    """anneau de scotch posé au rouleau (d s, 0,28 par défaut) : le ruban se déroule (crépitement collant qui accélère),
    le rouleau roule, « thup » quand il est pressé"""
    d = min(.6, max(.15, e.d or .28)); t = tt(d); out = buf(d + .12)
    ph = np.cumsum(350 + 300 * t / d) / SR; cr = buf(d)
    for i in np.where(np.diff(np.floor(ph)) > 0)[0]: put(cr, i / SR, bp(noise(.002), 1500, 6500), U(.2, 1))
    put(out, 0, cr * .5 + bp(noise(d), 2000, 7000) * env(len(t), .02, .05) * .15)
    put(out, 0, reson(bp(noise(d), 300, 1500), U(500, 600), 3) * hump(t, d), .1)
    return put(out, d - .01, lp(noise(.03), 400) * expd(.03, 80), .4)

def r_bombe_secoue(e):
    """bombe de peinture secouée : la bille cliquette n fois (7) en d s (0,93) et rebondit, la boîte sonne ; gauche, droite…"""
    n = int(e.n or 7); span = min(2.0, max(.2, e.d or n / 7.5)); out = st(span + .2)
    for k in range(n):
        g = modal([U(2600, 3000), U(5100, 5300), U(7300, 7500)], [80, 110, 150], [1, .4, .2], .06) * .4
        put(g, 0, click(.003, 3000, 9000), .5); g += modal([U(880, 920)], [40], [1], .06) * .15
        g2 = buf(.08); put(g2, 0, g); put(g2, .012, g, .35)
        place(out, span * k / n + U(-.005, .005), g2, .15 if k % 2 else -.15, U(.7, 1))
    return out

def r_bombe(e):
    """jet d'aérosol (d s) : clic de valve, « pschhh » sifflant avec un petit pic de pression au départ, qui crachote
    un peu ; clic de fin. Plus aigu et plus sec que le pistolet"""
    d = e.d or .7; t = tt(d); out = buf(d + .08)
    w = lp(noise(d), 25); w /= w.std() + 1e-9
    sput = uniform_filter1d(1 - .3 * (w > 1.6), N(.004))
    s = (bp(noise(d), 3500, 11000) * .55 + bp(noise(d), 800, 2500) * .12) * sput
    s *= (1 + .5 * np.exp(-t / .06)) * env(len(t), .015, .04)
    put(out, .004, s)
    put(out, 0, click(.002, 3000, 8000), .4)
    return put(out, d, click(.002, 3000, 8000), .3)

def r_scotch_arrache(e):
    """COUP HÉROS 1 (ASMR) : un anneau de scotch arraché autour du phare. Décollement collant qui accélère (crépitement
    de plus en plus serré + « zip » du stick-slip qui monte), puis le ruban se libère et claque. Dans une série, les
    anneaux suivants sont un peu plus courts et plus brillants ; le panoramique suit le ruban qui fait le tour"""
    k = e.run_p if e.run_n > 1 else 0.0
    d = min(.6, max(.2, e.d)) if e.d else U(.3, .36) * (1 - .25 * k); br = 1 + .12 * k; t = tt(d); u = t / d
    out = buf(d + .3)
    ph = np.cumsum(180 + 1300 * u ** 1.4) / SR; cr = buf(d)
    for i in np.where(np.diff(np.floor(ph)) > 0)[0]: put(cr, i / SR, bp(noise(.0025), 900 * br, 8000 * br), U(.3, 1.1))
    zp = squeak((300 + 700 * u ** 1.2) * br, .2, .06, (1000 * br, 6000 * br)) * .25 * (.3 + .7 * u)
    bed = bp(noise(d), 2500 * br, 9000) * u * .25
    put(out, 0, (cr + zp + bed) * (.3 + .7 * u ** 1.3) * env(len(t), .01, .01))      # ça décolle de plus en plus fort
    put(out, d, click(.004, 1500, 9000), 3.2); put(out, d + .001, click(.002, 3000, 12000), 1.6)  # le bout claque
    put(out, d, lp(noise(.06), 700) * expd(.06, 55), 1.0)
    put(out, d + .005, modal([U(180, 220)], [40], [1], .12), .25)                                  # thwap du ruban
    for j in range(2): put(out, d + .05 + .05 * j, lp(noise(.03), 2500) * expd(.03, 90), .25 * .6 ** j)
    p0 = -.45 if e.k % 2 == 0 else .45
    return pan_sweep(out, p0, -.4 * p0)

def r_eclat(e):
    """petits éclats (crasse, peinture, pierre) qui tombent et rebondissent sur les rochers ; n éclats"""
    n = int(e.n or I(5, 8)); out = buf(.6)
    for k in range(n):
        x = U(0, .3) * (k / n) ** .6 + U(0, .02); f = U(2500, 6000); a = U(.3, 1) * (1 - .5 * k / n)
        put(out, x, modal([f, 2.3 * f], [150, 220], [1, .4], .04), a); put(out, x, click(.0015, 3000, 10000), .4 * a)
        if RNG.uniform() < .4: put(out, x + U(.03, .06), modal([f * 1.05], [200], [1], .03), a * U(.2, .4))
    return out

# ---------------------------------------------------------------- m3 : la lanterne (22.4 -> 36.2 s)
def r_console(e):
    """console en fonte posée sous la galerie : choc de fer sourd, la maçonnerie encaisse"""
    out = buf(.5)
    put(out, 0, modal([U(760, 800), U(1850, 1930), U(3180, 3300), U(4600, 4800)], [30, 45, 70, 100], [1, .5, .35, .2], .4), .5)
    put(out, 0, click(.004, 2000, 8000))
    return put(out, 0, lp(noise(.12), 300) * expd(.12, 35), .5)

def r_plancher_fer(e):
    """plancher de la galerie (gros disque de fer) qui se pose : clang grave saturé doux, le sol encaisse, le disque
    vibre et claquette deux fois"""
    d = 1.8; out = buf(d); body = clang_body(U(170, 180), d, 1.2)
    put(out, 0, np.tanh(1.5 * body / np.abs(body).max()), .8); put(out, 0, click(.006, 1000, 7000), 1.4)
    put(out, 0, lp(noise(.5), 140) * expd(.5, 10), .9)
    put(out, .07, clang_body(U(255, 265), .8, 1.5), .3); put(out, .07, click(.003, 1500, 7000), .4)
    put(out, .13, clang_body(U(255, 265), .6, 2.0), .13)
    return put(out, .13, click(.003, 1500, 7000), .2)

def r_barreau(e):
    """balustre de fer qui se pose (f) : tic d'acier, tintement bref de barre (modes 1, 2.76, 5.40 vite amortis, plus
    deux modes inharmoniques de fer), petit choc dans la platine. Accord 0,4 autour de 1,1 kHz : des fers qui tintent
    de plus en plus aigu, pas un xylophone"""
    f = accord(e.f, 1100.0, .4) if e.f else U(900, 1500)
    s = modal([f, 2.756 * f, 5.404 * f, 1.47 * f, 2.09 * f], [14, 24, 40, 30, 45], [1, .35, .12, .25, .18], .5, jit=.006)
    put(s, 0, click(.002, 4000, 10000), .8)
    return (s + lp(noise(.5), 600) * expd(.5, 60) * .25) * .5

def r_rampe(e):
    """main courante posée : anneau de fer qui sonne longtemps (modes de cloche inharmoniques lents, doublés pour un
    léger battement), choc de pose"""
    d = 2.6; f0 = U(500, 540)
    r = (1, 1.47, 2.09, 2.76, 3.61, 5.1); k = (3, 4, 5, 7, 9, 12); a = (1, .8, .6, .5, .4, .3)
    s = modal([f0 * x for x in r], k, a, d, jit=.004) + .6 * modal([f0 * x * 1.004 for x in r], k, a, d, jit=.004)
    put(s, 0, click(.004, 2000, 8000), 1.2)
    return put(s, 0, lp(noise(.15), 300) * expd(.15, 25), .4) * .3

def r_soudure(e):
    """soudure MIG (d s, 0,3 par défaut) : l'arc bourdonne et crépite, sifflement, puis grésillement du cordon et
    petites projections"""
    d = e.d or .3; t = tt(d); out = buf(d + .5)
    hum = (np.sin(2 * np.pi * 100 * t) + .5 * np.sin(2 * np.pi * 200 * t) + .3 * np.sin(2 * np.pi * 300 * t)) * .1
    buzz = bp(pulse(np.full(len(t), 100.0) * (1 + .01 * slow(d, 20)), .05), 800, 4000) * .3
    cr = buf(d)
    for x in poisson(d, 500, 501): put(cr, x, click(.0015, 2500, 10000), U(0, 1) ** 2 * 1.5)
    w = np.abs(lp(noise(d), 30)); w /= w.mean() + 1e-9
    hiss = bp(noise(d), 3000, 9000) * .3 * (.4 + .6 * w)
    put(out, 0, (hum + buzz + cr + hiss) * env(len(t), .005, .02))
    ts = tt(.45); put(out, d, bp(noise(.45), 4000, 10000) * np.exp(-ts * 8), .2)
    for k in range(5): put(out, d + U(0, .35), click(.002, 2000, 8000), U(.2, .5))
    return out

def r_montant(e):
    """montant de la lanterne qui s'emboîte : tic métallique clair, petit choc"""
    s = modal([U(1800, 1900), U(4000, 4200), U(6100, 6300)], [60, 90, 130], [1, .4, .2], .2) * .3
    put(s, 0, click(.002, 3000, 9000), .5)
    return put(s, .003, lp(noise(.05), 500) * expd(.05, 80), .15)

def r_lentille(e):
    """anneau de la lentille de Fresnel posé (f) : contact de verre épais, tintement de cristal dédoublé (battement),
    partiels inharmoniques vite éteints. Accord 0,5 autour de 1,5 kHz : du cristal qui tinte, pas un carillon"""
    f = accord(e.f, 1500.0, .5) if e.f else U(1300, 1700)
    s = modal([f, f * 1.0035, 2.32 * f, 2.32 * f * .997, 4.25 * f, 6.63 * f], [6, 6, 11, 11, 18, 28],
              [.5, .4, .3, .2, .15, .08], 1.3)
    put(s, 0, click(.002, 5000, 12000), .4)
    return put(s, 0, bp(noise(.03), 2000, 6000) * expd(.03, 150), .15) * .4

def r_clignote(e):
    """ampoule qui clignote : petit ping électrique, grésillement bref du filament"""
    out = buf(.15)
    put(out, 0, modal([U(5000, 5400), U(7600, 8000)], [400, 500], [1, .5], .02), .3)
    put(out, 0, click(.002, 4000, 10000), .3)
    t = tt(.06)
    return put(out, 0, bp(pulse(np.full(len(t), 100.0), .04), 1500, 5000) * hump(t, .06), .25)

def r_vitre_note(e):
    """vitre de la lanterne posée (f) : le verre touche le cadre (clic, petit choc), tinte brièvement (modes de plaque
    amortis par le mastic), cliquette une fois dans la feuillure. Accord 0,5 autour de 1 kHz"""
    f = accord(e.f, 1000.0, .5) if e.f else U(800, 1300); d = .6
    s = modal([f, 2.32 * f, 4.25 * f, 6.63 * f], [12, 18, 28, 40], [1, .45, .25, .12], d, jit=.008) * .5
    put(s, 0, click(.003, 3000, 9000), .6)
    s += lp(noise(d), 300) * expd(d, 30) * .2
    return put(s, U(.025, .035), modal([f * 2.32 * U(1.01, 1.04)], [80], [1], .05), .12)

def r_mastic(e):
    """mastic pressé au doigt : écrasement gras et mou, petite succion"""
    d = .2; t = tt(d); s = bp(noise(d), 200, 1500) * (.5 + 1.5 * grain(d, 25, 6)) * env(len(t), .02, .08) * .5
    return put(s, d - .06, pop_(300, 700, .05), .3)

def r_polisseuse(e):
    """lit : polisseuse orbitale sur le cuivre (d s). Moteur aigu qui ondule (9 Hz), feutre qui chuinte en va-et-vient
    (2,4 Hz), petits couinements du feutre sur le métal ; arrêt en roue libre"""
    d = e.d or 1.65; t = tt(d)
    up = 1 - np.exp(-t / .1); dn = np.clip((t - (d - .3)) / .3, 0, 1)
    contact = np.clip((t - .1) / .2, 0, 1) * (1 - dn)
    f = (60 + 170 * up) * (1 - .7 * dn) * (1 + .015 * np.sin(2 * np.pi * 9 * t) + .008 * slow(d, 4))
    s = saw(f); mot = bp(s, 200, 3000) * .14 * (1 + .15 * np.sin(2 * np.pi * 9 * t)) + reson(s, 1500, 5) * .04
    out = mot + bp(noise(d), 700, 4200) * (.5 + .5 * np.sin(2 * np.pi * 2.4 * t) ** 2) * contact * .3
    x = U(.2, .4)
    while x < d - .3:
        tq = tt(.06); fq = U(2100, 2300) + 400 * tq / .06
        put(out, x, np.sin(2 * np.pi * np.cumsum(fq) / SR) * hump(tq, .06, .7), .05); x += U(.4, .6)
    return out * env(len(t), .05, .15)

def r_brillance(e):
    """éclat de brillance sur le cuivre poli : « ting » très aigu et bref (partiels inharmoniques), scintillement, air"""
    d = .7; t = tt(d); f = U(4500, 5000)
    s = sum(a * np.sin(2 * np.pi * f * r * U(.995, 1.005) * t) for r, a in ((1, .6), (1.59, .35), (2.38, .2)))
    s = s * np.exp(-t * 6) * (1 + .5 * np.sin(2 * np.pi * 16 * t)) * np.clip(t / .005, 0, 1)
    for k in range(6):
        tp = tt(.006); put(s, U(0, .3), np.sin(2 * np.pi * U(7000, 11000) * tp) * hump(tp, .006), U(.2, .5))
    return s * .3 + hp(noise(d), 6000) * np.exp(-t * 8) * np.clip(t / .02, 0, 1) * .04

def r_potence(e):
    """potence (mât de levage) posée ou retirée : clonk de fer, le pied cogne la pierre"""
    out = buf(.8)
    put(out, 0, clang_body(U(300, 320), .6, 1.8), .5); put(out, 0, click(.004, 1500, 7000), .9)
    put(out, 0, wood(U(120, 150), .5, .6, 1.6), .5)
    return put(out, .005, stone(U(500, 600), .5, .15), .4)

def r_corde(e):
    """corde qui tombe et se tend : froissement qui file, « thwip » de la corde tendue, fibres qui grincent"""
    out = buf(.7); d = .3; t = tt(d)
    put(out, 0, bp(noise(d), 500, 2500) * np.sin(np.pi * t / d) ** 2, .25)
    tw = tt(.15); f = np.linspace(180, 90, len(tw))
    put(out, .27, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tw * 25) * (1 - np.exp(-tw * 2000)), .35)
    put(out, .27, click(.003, 800, 4000), .3)
    tc = tt(.3)
    return put(out, .32, squeak(70 * (1 + .3 * tc / .3), .1, .08, (900, 3500)) * hump(tc, .3, .8), .12)

def r_treuil(e):
    """treuil à cliquet (d s) : le cliquet saute dent après dent (n dents réparties sur d, sinon 10 par seconde) ;
    dents paires et impaires différentes (cliquet), le tambour gronde. Sans d mais avec n : la sangle de l'épisode 2"""
    if e.d is None and e.n: return r_cliquet(e)
    d = e.d or 2.0; out = buf(d + .2); t = tt(d); x = .02; k = 0
    step = d / e.n if e.n else .1
    while x < d - .03 or (e.n and k < e.n):
        f1 = (3300 if k % 2 == 0 else 3300 * .95) * U(.98, 1.02)
        g = put(modal([f1, f1 * 1.55], [220, 300], [1, .5], .03) * .3, 0, click(.003, 2500, 8000), .9)
        put(out, x, g, 1.0 if k % 2 == 0 else .6)
        put(out, x, lp(noise(.03), 400) * expd(.03, 80), .15)
        x += step * U(.95, 1.05); k += 1
        if e.n and k >= e.n: break
    return put(out, 0, lp(noise(d), 250) * env(len(t), .1, .1), .08)

def r_grince(e):
    """bras de la potence qui pivote : long grincement de fer (stick-slip lent qui ondule)"""
    d = .55; t = tt(d); f = U(120, 150) * (1 + .5 * np.sin(np.pi * t / d) ** 2) * (1 + .03 * slow(d, 30))
    s = pulse(f, .08); s = bp(s, 900, 4500) + .7 * reson(s, U(1300, 1500), 10) + .4 * reson(s, U(2600, 3000), 14)
    return s * hump(t, d, .7) * .5

def r_dome_bong(e):
    """COUP HÉROS 2, le plus fort de la vidéo : le dôme de cuivre se pose sur la lanterne. Clank de contact, grand BONG
    de cuivre (partiels de cloche : bourdon, fondamental dédoublé, tierce, quinte, nominal…, saturé doux pour rester
    audible au téléphone), le sol encaisse, les vitres de la lanterne frémissent"""
    d = 4.2; f = e.f or 146.8; out = buf(d)
    ratios = (.5, 1, 1.003, 1.19, 1.5, 2.0, 2.52, 2.66, 3.01, 4.13)
    decs = (.7, 1.1, 1.1, 1.4, 1.8, 2.2, 3.0, 3.4, 4.0, 6.0)
    amps = (.4, 1, .5, .6, .5, .6, .45, .35, .35, .25)                 # médium renforcé : le BONG passe au téléphone
    bell = modal([f * r * U(.997, 1.003) for r in ratios], decs, amps, d)
    bell += modal([f * r * U(.99, 1.01) for r in (5.2, 6.4, 7.9, 9.7, 12.1)], [8, 10, 13, 16, 20],
                  [.12, .1, .08, .06, .04], d)              # partiels hauts du cuivre : l'attaque s'entend au téléphone
    put(out, .002, np.tanh(1.4 * bell / np.abs(bell).max()))
    put(out, 0, click(.006, 1500, 7000), 1.5); put(out, .0007, click(.003, 3000, 11000), .8)
    put(out, 0, lp(noise(.45), 120) * expd(.45, 9))
    put(out, 0, bp(noise(.25), 1500, 7000) * expd(.25, 25), .3)
    for k in range(6): put(out, U(.02, .12), modal([U(2200, 3600)], [60], [1], .12), U(.04, .1))
    return out

def r_girouette(e):
    """girouette posée : tink de pose, elle tourne (tics du pivot qui ralentissent, souffle de l'air), petit grincement"""
    out = buf(1.3)
    put(out, 0, modal([U(2550, 2650), U(5200, 5400)], [50, 80], [1, .4], .25), .3); put(out, 0, click(.002, 3000, 10000), .4)
    x, r = .05, 14.0
    while r > 1.5 and x < .9:
        put(out, x, modal([U(4100, 4300)], [300], [1], .015), .25 * (r / 14) ** .5); x += 1 / r; r *= .86
    tw = tt(.8); put(out, .05, bp(noise(.8), 1500, 5000) * (1 - tw / .8), .12)
    return put(out, .9, metal_creak(.25), .3)

def r_girouette_grince(e):
    """la girouette tourne dans le vent : grincement doux, assourdi"""
    return lp(metal_creak(.5, U(130, 160)), 3000) * .5

# ---------------------------------------------------------------- m4 : les finitions (36.2 -> 46 s)
def r_fenetre(e):
    """cadre de fenêtre posé : toc de bois, la vitre tinte juste après"""
    out = buf(.7); put(out, 0, r_toc(e), .8)
    return put(out, .06, r_vitre(e), .4)

def r_charniere(e):
    """charnière neuve, huilée : grincement court et doux qui monte"""
    d = .32; t = tt(d); f = 640 + 260 * t / d
    s = squeak(f, .2, .02, (900, 4000)) * .35 + reson(pulse(f, .2), U(1700, 1900), 8) * .1
    return s * hump(t, d, .7)

def r_porte(e):
    """porte qui se ferme (t = impact) : souffle d'air poussé, gros thunk de bois sourd, le fût de pierre résonne,
    petit clic du pêne"""
    pre = .07; out = buf(pre + .8); t = tt(pre)
    put(out, 0, lp(noise(pre), 300) * (t / pre) ** 2, .35)
    put(out, pre, wood(U(120, 150), .5, .6, 1.6), 1.2)
    put(out, pre, lp(noise(.25), 150) * expd(.25, 15), .6)
    put(out, pre, modal([U(85, 95), U(190, 210)], [12, 20], [.5, .25], .6), .5)
    put(out, pre + .03, click(.003, 1500, 6000), .5)
    return out, pre

def r_poignee(e):
    """poignée en laiton : tink clair, petit jeu du mécanisme"""
    out = buf(.4)
    put(out, 0, modal([U(2550, 2650), U(5200, 5400), U(8000, 8400)], [50, 80, 120], [1, .4, .15], .3), .4)
    put(out, 0, click(.002, 3000, 10000), .5)
    return put(out, U(.05, .08), click(.002, 2000, 7000), .3)

def r_marche(e):
    """marche de pierre posée : gros toc de pierre, gravier qui crisse dessous"""
    out = buf(.5)
    put(out, 0, stone(U(320, 340), 1.0, .3), 1.2); put(out, 0, lp(noise(.15), 200) * expd(.15, 25), .5)
    cr = buf(.18)
    for x in poisson(.15, 300, 301): put(cr, x, click(.0012, 1500, 5000), U(0, 1) ** 2)
    return put(out, .01, cr, .4)

def r_poele(e):
    """tuyau de poêle emboîté : « tong » de tuyau de tôle, la tôle vibre ; le dernier d'une série de 3 (ou le 3e poêle)
    est le chapeau, plus aigu (son niveau vient de v)"""
    cap = (e.run_n >= 3 and e.run_i == e.run_n - 1) or e.k >= 2; s = 1.4 if cap else 1.0
    tube = modal([480 * s * U(.97, 1.03), 1320 * s, 2590 * s, 3900 * s], [12, 18, 26, 40], [1, .5, .3, .15], .8) * .3
    put(tube, 0, click(.003, 2000, 8000), .5)
    out = buf(1.2); put(out, 0, tube)
    return put(out, 0, r_tole(e), .15)

def clip_tic():
    g = buf(.04); put(g, 0, click(.004, 2500, 9000), .45)
    return put(g, .002, modal([U(3000, 3600)], [150], [1], .03), .06)
def r_guirlande_pose(e):
    """guirlande posée en spirale : n clips (36) répartis sur d s (1,05), panoramique qui tourne avec l'hélice (3 tours).
    Si le module émet un événement par clip (série sans n), chaque événement est un seul clip"""
    n = 1 if (e.n is None and e.run_n > 2) else int(e.n or 36)
    if n == 1: return clip_tic()
    sp = min(.1, max(.008, e.d / (n - 1))) if e.d else min(.03, 1.05 / n); out = st(sp * n + .1)
    for k in range(n): place(out, sp * k + U(0, .004), clip_tic(), .6 * math.sin(2 * math.pi * 3 * k / n), U(.7, 1))
    return out

def r_petit_plouf(e):
    """la barque tombe à l'eau : gerbe moyenne, bloup, l'eau clapote contre la coque, toc de la coque"""
    out = buf(1.6); t8 = tt(.08)
    put(out, 0, bp(noise(.5), 400, 6500) * expd(.5, 7) * env(N(.5), .006, .1), .45)
    put(out, 0, lp(noise(.2), 200) * env(N(.2), .01, .15), .35)
    put(out, .02, np.sin(2 * np.pi * np.cumsum(np.linspace(420, 160, len(t8))) / SR) * np.exp(-t8 * 35), .35)
    for k in range(20):
        tp = tt(U(.008, .015)); put(out, U(.08, .5), np.sin(2 * np.pi * U(1500, 5000) * tp) * np.exp(-tp * 300), U(.04, .15))
    tl = tt(1.2); put(out, .25, lp(noise(1.2), 350) * (.5 + .5 * np.sin(2 * np.pi * 1.6 * tl)) * expd(1.2, 2.5), .25)
    return put(out, .4, wood(U(300, 360), .25, .8, .8), .35)

def r_neige_pose(e):
    """petite tape de neige : flop mou, crissement de grains, poudre"""
    d = .22; t = tt(d); out = lp(noise(d), U(1000, 1500)) * env(len(t), .01, .15) * .3
    cr = buf(.12)
    for x in poisson(.1, 120, 121): put(cr, x, bp(noise(.004), 1500, 5000), U(0, 1) ** 2)
    put(out, .005, cr, .12)
    return put(out, .01, hp(noise(.2), 4000) * expd(.2, 15), .03)

# ---------------------------------------------------------------- m5 : la nuit (44 -> 62.5 s)
def r_poele_allume(e):
    """le poêle est allumé : porte en fonte (clonk et loquet), allumette frottée, la flamme prend (fwoomp)"""
    out = buf(1.6)
    put(out, 0, modal([U(280, 300), U(740, 780), U(1500, 1560)], [25, 40, 60], [1, .5, .3], .45), .5)
    put(out, 0, click(.004, 1000, 6000), .8); put(out, .06, click(.003, 2000, 8000), .5)
    return put(out, .45, r_allumette(e), .9)

def r_disjoncteur(e):
    """gros disjoncteur : CLAC en deux temps, ressort qui vibre, coup sourd dans le boîtier"""
    out = buf(.5)
    put(out, 0, click(.006, 1000, 7000), 1.8); put(out, .008, click(.006, 1000, 7000), .7)
    put(out, 0, modal([U(1220, 1280), U(2650, 2750), U(4200, 4400)], [90, 120, 160], [1, .5, .3], .12), .5)
    put(out, 0, lp(noise(.12), 120) * expd(.12, 40), .8)
    return put(out, .01, modal([U(380, 420)], [25], [1], .3), .12)

def r_bourdon(e):
    """lit jusqu'à la fin : ronronnement électrique de la lampe (100 Hz et harmoniques graves, sous 400 Hz pour laisser
    la place à la voix) ; il gonfle 1,2 s puis se pose bas"""
    d = e.d or 10.0; t = tt(d)
    g = np.clip(t / 1.2, 0, 1) ** 1.5 * (1 - .65 * sstep((t - 1.2) / 1.5))
    hum = .5 * np.sin(2 * np.pi * 100 * t) + .25 * np.sin(2 * np.pi * 200 * t + .5) + .12 * np.sin(2 * np.pi * 300 * t + 1.1)
    hum = (hum + .15 * bp(noise(d), 90, 400)) * (1 + .05 * slow(d, .5))
    return lp(hum, 400) * g * env(len(t), .01, .05)

def r_corne_brume(e):
    """corne de brume au loin (2,6 s) : diaphone grave qui tient (≈ 110 Hz), puis le « grunt » qui tombe (≈ 76 Hz) ;
    son riche, formant de pavillon, roulement à 19 Hz, longue queue dans la brume ; assourdi par la distance"""
    d = min(4.0, max(1.5, e.d or 2.6)); L = d + 2.0; t = tt(d); k = d / 2.6
    f = np.interp(t, [0, .12, .95 * k, .95 * k + .12, d], [100, 110, 110, 76, 74]) * (1 + .004 * slow(d, 3))
    s = saw(f)
    tone = (lp(s, 1100) * .4 + bp(s, 260, 680) * .6 + reson(s, 420, 3) * .3) * (1 + .06 * np.sin(2 * np.pi * 19 * t))
    dry = buf(L); put(dry, 0, tone * env(len(t), .15, .6))
    out = st(L)
    for c in range(2):
        ir = lp(noise(2.5), 2000) * np.exp(-tt(2.5) * 1.6); ir /= np.sqrt((ir ** 2).sum()) + 1e-12
        out[c] = lp(dry * .8 + fftconvolve(dry, ir)[:N(L)] * .35, 900)
    return out

def r_faisceau(e):
    """passage du faisceau vers la caméra (1,2 s, sommet à +0,5 s : m5 émet l'événement 0,5 s avant l'éclat) : « whoom »
    grave et feutré qui gonfle et retombe (souffle grave + ronflement qui descend), un voile d'air au sommet ; il
    traverse de gauche à droite"""
    d = 1.2; t = tt(d); w = np.where(t < .5, np.sin(np.pi / 2 * t / .5), np.cos(np.pi / 2 * np.clip((t - .5) / .7, 0, 1))) ** 2
    s = lp(noise(d), 240) * w * .5 + np.sin(2 * np.pi * np.cumsum(np.linspace(68, 52, len(t))) / SR) * w * .25
    s += tvf(noise(d), band_gain(lambda tm: 300 + 500 * np.interp(tm, t, w), .6)) * w ** 1.5 * .15
    return pan_sweep(s, -.5, .5)

def r_fenetre_allume(e):
    """une fenêtre s'allume (f) : clic du filament, petit tink de verre tiède (accord 0,4 autour de 1,1 kHz), bouffée chaude"""
    f = accord(e.f, 1100.0, .4) if e.f else U(950, 1300); out = buf(.7)
    put(out, 0, click(.002, 2000, 7000), .3)
    put(out, .005, modal([f, 2.32 * f, 4.25 * f], [16, 26, 40], [1, .35, .12], .5, jit=.006), .35)
    t = tt(.4)
    return put(out, 0, lp(noise(.4), 700) * hump(t, .4, 1.5), .12)

def r_guirlande_allume(e):
    """la guirlande s'allume en spirale descendante (d s, 1,1 par défaut) : n tics d'ampoule (16) qui descendent en
    hauteur sans gamme (glissement 4,5 kHz -> 0,9 kHz, désaccord ±6 %), panoramique qui tourne avec l'hélice"""
    d = e.d or 1.1; n = int(e.n or 16); out = st(d + .4)
    for k in range(n):
        u = k / max(1, n - 1); f = 4500 * (900 / 4500) ** u * U(.94, 1.06)
        g = modal([f, 2.76 * f], [40, 60], [1, .25], .25); put(g, 0, click(.001, 4000, 10000), .2)
        put(g, .002, hp(noise(.01), 5000) * expd(.01, 300), .1)
        place(out, d * u + U(0, .01), g, .6 * math.sin(2 * math.pi * 2.5 * u), U(.7, 1))
    return out

def r_feu3(e):
    """lit jusqu'à la fin : le feu de bois du poêle de l'épisode 2 (r_feu), creusé dans le médium pour la voix off"""
    return voix_dip(r_feu(e), -4.0)

def r_barque_lanterne(e):
    """lanterne de la barque : tout petit clic d'interrupteur, tink du verre"""
    out = buf(.3)
    put(out, 0, click(.003, 2000, 8000), .8); put(out, .015, click(.002, 2500, 9000), .4)
    return put(out, .03, modal([U(3800, 4200)], [60], [1], .15), .12)

# ---------------------------------------------------------------- ambiance de l'épisode 3
def gull_call(f0, d):
    """cri de goéland : source rauque (impulsions + sous-harmonique + souffle), formants nasaux, hauteur qui monte vite
    puis retombe (« kyow »)"""
    t = tt(d); u = t / d
    f = f0 * np.interp(u, [0, .15, .55, 1], [.8, 1.18, 1.05, .72]) * (1 + .02 * slow(d, 50))
    src = pulse(f, .22) * (1 + .35 * np.sin(np.pi * np.cumsum(f) / SR)) + .25 * noise(d) * (.3 + .7 * u)
    s = bp(src, 700, 5000) + .9 * reson(src, 1500, 3) + .6 * reson(src, 2900, 4) + .3 * reson(src, 4200, 5)
    return s * np.sin(np.pi * np.clip(u / .98, 0, 1)) ** .6 * env(len(t), .015, .05)
def r_goeland(e, far=False):
    """2 ou 3 cris de goéland, de plus en plus courts et graves ; au loin : filtré à 1,5 kHz (plus faible, plus réverbéré)"""
    out = buf(1.6); x = 0.0; f0 = U(850, 1050)
    for k in range(I(2, 3)):
        d = U(.26, .34) * (1 - .12 * k)
        put(out, x, gull_call(f0 * U(.96, 1.02) * (1 - .04 * k), d), U(.8, 1) * (1 - .15 * k)); x += d + U(.08, .14)
    return lp(out, 1500) if far else lp(out, 7000)

def amb_vent(d):
    """vent d'hiver qui hurle et siffle : grondement grave décorrélé en stéréo, souffle aigu, rafales lentes ; deux
    hurlements (bandes étroites qui glissent avec la force des rafales) et un sifflement ténu dans les fortes rafales.
    Le médium (300 Hz – 3 kHz) reste mesuré pour laisser la place à la voix off"""
    n = N(d); t = np.arange(n) / SR
    g = .5 + .5 * np.tanh(1.3 * slow(d, .22))                       # force des rafales, 0..1
    out = np.zeros((2, n))
    for c in range(2):
        gc = np.clip(g + .1 * slow(d, .6), 0, 1.2)
        out[c] = lp(noise(d), 300) * (.5 + .6 * gc) + hp(noise(d), 3500) * (.08 + .22 * gc ** 1.5) \
            + bp(noise(d), 300, 1500) * (.04 + .16 * gc ** 2)
        fh = (480 + 320 * g) * (1 + .07 * slow(d, .9))                   # la hauteur du hurlement suit les rafales
        howl = tvf(noise(d), band_gain(lambda tm: np.interp(tm, t, fh), .04)) \
            + .6 * tvf(noise(d), band_gain(lambda tm: np.interp(tm, t, fh * 1.48), .03))
        whis = tvf(noise(d), band_gain(lambda tm: np.interp(tm, t, (1900 + 700 * g) * (1 + .05 * slow(d, 1.3))), .02))
        ah = np.clip(g - .25 + .25 * slow(d, .45), 0, 1) ** 1.3           # il enfle et retombe (2 à 4 s)
        aw = np.clip(g - .5 + .35 * slow(d, .6), 0, 1) ** 1.6             # le sifflement va et vient
        out[c] += howl * ah * 3.5 + whis * aw * 5.0
    return out, g

def amb_vagues(d):
    """mer d'hiver : houle qui respire (fond grave), vagues toutes les 5 à 8 s (montée, gifle sur les rochers, ressac qui
    chuinte dans les galets), petites gifles entre deux ; chaque vague à sa place dans le champ stéréo"""
    n = N(d); out = np.zeros((2, n))
    for c in range(2): out[c] = lp(noise(d), 350) * (.55 + .25 * slow(d, .15)) * .5
    x = U(.3, 2.0)
    while x < d:
        dr = U(.8, 1.4); tr = tt(dr); ds = U(.5, .8); ts = tt(ds); dbk = U(1.6, 2.6); tb = tt(dbk)
        w = buf(dr + dbk + .5)
        put(w, 0, lp(noise(dr), 600) * (tr / dr) ** 2, .35)                                      # la vague monte
        put(w, dr, lp(noise(ds), U(900, 1500)) * np.clip(ts / .04, 0, 1) * np.exp(-ts * 5), .9)  # gifle
        put(w, dr, lp(noise(.25), 150) * env(N(.25), .02, .2), .5)
        back = bp(noise(dbk), 2500, 9000) * np.clip(tb / .2, 0, 1) * np.exp(-tb * 1.6) * (.6 + .4 * grain(dbk, 30, 5)) * .25
        for xx in poisson(dbk, lambda q: 40 * math.exp(-q * 1.5), 41): put(back, xx, modal([U(2500, 6000)], [300], [1], .015), U(.02, .15))
        put(w, dr + .15, back)                                                                    # ressac dans les galets
        place(out, x - dr, w, U(-.6, .6), U(.6, 1.0))
        nx = x + U(5.0, 8.0)
        for xx in poisson(max(.1, nx - x - 1.5), 1.0, 1.01):                                      # petites gifles
            dd = U(.15, .3); tq = tt(dd)
            place(out, x + 1.0 + xx, lp(noise(dd), U(600, 1200)) * np.clip(tq / .02, 0, 1) * np.exp(-tq * 14), U(-.7, .7), U(.15, .35))
        x = nx
    return out

# ================================================================= épisode 5 : le kiosque → la patinoire de Noël
# Recettes propres à l'épisode 5. Les recettes des épisodes 2 et 3 ci-dessus restent disponibles (toc, couronne, boule,
# etoile, interrupteur, guirlande_pose, bourdon, neige_pose, brillance, disperse…) et servent de briques.

T5 = dict(vane=.35, vaneHit=.95, roof0=1.4, roof1=3.4, mud0=3.5, mud1=6.0, junk0=6.0, junk1=7.5, wash0=7.6, wash1=10.4,
          skip=10.6, blast0=11.0, blast1=13.6, tiles0=13.6, tiles1=17.4, pour0=17.4, pour1=19.6, gold0=19.6, gold1=21.6,
          vane0=21.6, vane1=22.8, liner0=23.0, liner1=24.2, fill0=24.2, fill1=27.4, freeze0=27.4, freeze1=30.0,
          resurf0=30.0, resurf1=34.2, shine=34.6, deck0=35.0, tree0=36.6, lamps0=38.6, lights0=40.6, props0=43.0,
          snow0=45.0, lightsOn=50.4, skate0=52.0, spin=57.4, skate1=58.2)      # horaires T de ep5/layout.js

def impulses(d, rate, alpha=3.0, cap=6.0):
    """grêle de petits chocs : train d'impulsions de Poisson de densité rate (nombre, ou tableau par échantillon),
    amplitudes de Pareto signées (bornées à cap) ; vectorisé, pour des milliers de chocs par seconde (sable, copeaux)"""
    n = N(d); r = np.asarray(rate, float)
    r = np.broadcast_to(r, (n,)) if r.ndim else np.full(n, float(r))
    out = np.zeros(n); rmax = float(r.max()) if n else 0.0
    if rmax <= 0: return out
    k = RNG.poisson(rmax * d); idx = RNG.integers(0, n, k)
    idx = idx[RNG.uniform(0, 1, k) * rmax < r[idx]]
    a = np.minimum(RNG.pareto(alpha, len(idx)) + .3, cap) * np.where(RNG.uniform(0, 1, len(idx)) < .5, -1.0, 1.0)
    np.add.at(out, idx, a)
    return out

def slate(f0, d=.08, hard=1.0):
    """clac d'ardoise : plaque de pierre fine et sèche (modes de plaque courts 1, 1.62, 2.71, 3.9), clic net"""
    s = modal([f0, 1.62 * f0, 2.71 * f0, 3.9 * f0], [95 * hard, 125 * hard, 165 * hard, 215 * hard], [1, .6, .4, .2], d, jit=.01)
    return put(s, 0, click(.0018, 2500, 11000), 1.1 * hard)

def iron(f0, d, damp=1.0, n=9):
    """fer / fonte : modes inharmoniques denses (barre et plaque mêlées), amortis par damp"""
    r = (1, 1.47, 2.09, 2.76, 3.61, 4.4, 5.1, 6.3, 7.9)[:n]; k = (5, 6.5, 8, 10, 12, 15, 18, 23, 30)[:n]
    a = (1, .85, .75, .6, .5, .4, .35, .25, .2)[:n]
    return modal([f0 * x * U(.99, 1.01) for x in r], [x * damp for x in k], a, d)

def mud_suck(d, f0, f1, bw=.35):
    """succion de boue épaisse : bruit dans une bande qui glisse de f0 à f1, modulé « gras » (≈ 24 Hz)"""
    s = tvf(noise(d), band_gain(lambda tm: f0 * (f1 / f0) ** np.clip(np.asarray(tm) / d, 0, 1), bw))
    return s * (.55 + .45 * np.sin(2 * np.pi * np.cumsum(24 + 10 * slow(d, 20)) / SR))

def crackle(d, rate, a=2000, b=9000):
    """crépitement : micro-éclats de bruit (0,3–2 ms) de densité rate (fonction), filtrés a–b Hz"""
    cr = buf(d)
    f = rate if callable(rate) else (lambda x, r=float(rate): r)
    for x in poisson(d, f): put(cr, x, noise(U(.0003, .002)), U(0, 1) ** 2)
    return bp(cr, a, b)

# ---------------------------------------------------------------- m1 : la ruine (0 -> 11)
def r_girouette_tombe(e):
    """la vieille girouette bascule (0.35) : le pivot rouillé grince en pliant (stick-slip lent et rauque qui monte),
    la tige craque et se décroche (clac sec + ping de fer), petit cliquetis"""
    d = .17; t = tt(d); out = buf(.55)
    f = (95 + 95 * (t / d) ** 1.3) * (1 + .05 * slow(d, 35)); s = pulse(f, .07)
    cr = bp(s, 700, 4200) + .8 * reson(s, U(1150, 1300), 8) + .45 * reson(s, U(2500, 2800), 12)
    put(out, 0, cr * env(len(t), .015, .02) * (.5 + .5 * t / d), .55)
    x = d + .005
    put(out, x, click(.004, 1200, 9000), 1.4); put(out, x, lp(noise(.08), 600) * expd(.08, 45), .4)
    put(out, x, modal([U(1650, 1750), U(2750, 2900), U(4300, 4500)], [35, 50, 70], [1, .55, .3], .3), .45)
    for k in range(3): put(out, x + U(.02, .1), modal([U(2200, 3800)], [120], [1], .04), U(.15, .35))
    return out

def r_glisse_toit(e):
    """la girouette glisse sur les vieilles ardoises (d s, 0,35) : le fer racle la pierre (grain qui accélère, petit chant
    du fer), les ardoises claquettent au passage, puis elle saute de l'égout (petit « fwip » d'air)"""
    d = min(1.5, max(.15, e.d or .35)); t = tt(d); out = buf(d + .14)
    gr = .35 + .65 * grain(d, 60, 6)
    sc = bp(noise(d), 1200, 6500) * gr * (.6 + .4 * t / d) + reson(bp(noise(d), 600, 3000), U(1500, 1800), 5) * gr * .35
    put(out, 0, sc * env(len(t), .02, .04), .7)
    for x in poisson(d * .95, lambda x: 14 + 30 * x / d, 45): put(out, x, slate(U(1800, 3200), .06), U(.25, .7))
    tw = tt(.12)
    put(out, d, tvf(noise(.12), band_gain(lambda tm: 1800 - 1200 * np.clip(np.asarray(tm) / .12, 0, 1), .7)) * hump(tw, .12, 1.5), .25)
    return pan_sweep(out, .05, .25)

def r_clang5(e):
    """COUP HÉROS de l'accroche (0.95), la plus haute crête de l'épisode : la vieille girouette en fer forgé frappe le fond
    du bassin. Claquement d'attaque, gros CLANG de fer (la flèche lourde et le croisillon sonnent chacun : modes
    inharmoniques denses, saturés doux pour passer au téléphone, léger battement), le fond encaisse (boum), « splotch »
    de boue épaisse (claque mouillée, succion, bulles visqueuses, mottes et feuilles qui retombent), les bras
    claquettent en rebondissant"""
    d = 2.4; out = buf(d); t = tt(d)
    put(out, 0, click(.007, 800, 9000), 1.8); put(out, .0006, click(.003, 2500, 12000), 1.1)   # clic tenu : le plafond
    ring = iron(U(196, 212), d, .75) + .75 * modal([U(600, 640) * x for x in (1, 1.52, 2.23, 3.07, 4.1)],
                                                   [8, 11, 14, 18, 24], [.8, .6, .5, .35, .25], d, jit=.008)
    ring = np.tanh(1.7 * ring / np.abs(ring).max()) * (1 + .12 * np.sin(2 * np.pi * 5.5 * t) * np.exp(-t * 2))
    put(out, .0015, ring)
    put(out, 0, lp(noise(.4), 130) * expd(.4, 10), 1.3)                     # le fond du bassin encaisse
    boom = modal([U(56, 62), U(88, 96), U(132, 142)], [15, 21, 28], [1, .6, .35], .55)
    put(out, 0, np.tanh(1.5 * boom / np.abs(boom).max()), .75)
    sl = lp(noise(.1), 1300) * np.exp(-tt(.1) * 38); sl[:N(.002)] *= np.linspace(0, 1, N(.002))
    put(out, .004, sl, 1.1)                                                  # « splotch »
    put(out, .03, mud_suck(.16, 260, 900, .45) * hump(tt(.16), .16, .8), .55)
    for k in range(4): put(out, U(.03, .2), bubble(U(120, 240), U(.07, .12), U(1.2, 1.45), U(18, 28)), U(.25, .5))
    for k in range(6):
        x = U(.18, .7); put(out, x, lp(noise(.05), U(600, 1100)) * env(N(.05), .003, .045), U(.15, .4) * (1 - x))
    for x, a in ((U(.07, .09), .35), (U(.15, .18), .18)):                    # les bras rebondissent
        put(out, x, modal([U(1700, 1850), U(2700, 2900), U(4100, 4300)], [40, 55, 75], [1, .5, .3], .25), a)
        put(out, x, click(.002, 2000, 9000), a * .8)
    return out

def r_ardoises(e):
    """la vieille couverture part en cascade (d s, 2 par défaut), facette par facette : à chaque vague, les ardoises
    glissent les unes sur les autres (frottement de pierre granuleux, un peu chantant), cliquettent en rangs serrés
    (clacs secs de plaques fines), basculent de l'égout et tapent la pelouse (tocs sourds, parfois un éclat) ; la
    cascade fait le tour du toit (panoramique)"""
    d = min(4.0, max(.6, e.d or 2.0)); out = st(d + .9)
    nf = max(3, min(10, int(round(d / .25))))
    for k in range(nf):
        w = min(.55, d / nf * 1.5); tw = tt(w); g = buf(w + .5)
        rub = bp(noise(w), 900, 5500) * (.3 + .7 * grain(w, 45, 6)) * hump(tw, w, .7)
        rub += reson(bp(noise(w), 1500, 4000), U(2100, 2600), 6) * hump(tw, w, 1.2) * .2
        put(g, 0, rub, .35)
        for x in poisson(w, lambda x: 90 * math.sin(math.pi * x / w) + 10, 101): put(g, x, slate(U(1900, 3600), .05, U(.9, 1.4)), U(.12, .55))
        for j in range(I(2, 4)):
            x = w * U(.55, 1.0) + U(.08, .3); put(g, x, stone(U(380, 560), .5, .14), U(.35, .7))
            if RNG.uniform() < .45: put(g, x + .002, slate(U(2500, 4200), .07, .8), U(.3, .5))
        place(out, d * k / nf + U(0, .03), g, .55 * math.sin(2 * math.pi * k / nf * .8 - 1.0), U(.8, 1))
    return out

def r_ardoise_casse(e):
    """une ardoise éclate au sol : craquement sec de pierre fine, la plaque tinte, éclats qui sautent, petit corps sourd"""
    out = buf(.5)
    put(out, 0, click(.004, 1500, 11000), 1.8); put(out, .0008, click(.002, 3500, 12000), 1.0)
    put(out, 0, slate(U(1700, 2300), .18, .7), .9)
    for k in range(I(4, 7)): put(out, U(.003, .05) * (k / 6) ** .6, slate(U(2600, 5200), .06, 1.3), U(.2, .6) * (1 - k / 9))
    put(out, 0, lp(noise(.12), 400) * expd(.12, 35), .5)
    for k in range(2): put(out, U(.07, .16), slate(U(3000, 4800), .05, 1.5), U(.15, .3))
    return out

def r_pelle(e):
    """la pelle plonge dans la boue : l'acier racle le fond (crissement granuleux bref), « shhk » de la lame qui
    s'enfonce (souffle granuleux qui se resserre et s'assourdit), gravillons, la lame tinte à peine"""
    d = .26; t = tt(d); out = buf(d + .15)
    scr = tvf(noise(d), band_gain(lambda tm: 4200 - 2600 * np.clip(np.asarray(tm) / d, 0, 1), .9)) * (.4 + .6 * grain(d, 90, 6))
    put(out, 0, scr * sstep(t / .025) * np.exp(-np.maximum(t - .05, 0) / .09), .9)
    for x in poisson(.12, 140, 141): put(out, x, click(.0012, 2500, 9000), U(.1, .5))
    put(out, .02, lp(noise(.2), 500) * env(N(.2), .03, .15), .45)
    return put(out, 0, modal([U(2900, 3200), U(4700, 5000)], [70, 110], [1, .4], .15), .08)

def r_boue(e):
    """« splorch » : la pelletée s'arrache de la boue épaisse. Succion qui monte (bande 250 -> 1100 Hz, grasse),
    bulles visqueuses qui crèvent, « plop » de la ventouse qui lâche, mottes qui retombent"""
    d = .34; t = tt(d); out = buf(.8)
    put(out, 0, mud_suck(d, 250, 1100, .4) * sstep(t / .05) * (1 - sstep((t - d + .06) / .06)), 1.2)
    put(out, 0, lp(noise(d), 260) * hump(t, d, .8), .3)
    for x in poisson(d, 18, 19): put(out, x, bubble(U(170, 380), U(.06, .11), U(1.2, 1.5), U(18, 30)), U(.25, .6))
    put(out, d - .02, pop_(U(220, 300), U(650, 850), .09), .9); put(out, d - .02, lp(noise(.05), 1500) * expd(.05, 60), .5)
    for k in range(I(2, 3)): put(out, d + U(.08, .3), lp(noise(.06), 700) * env(N(.06), .004, .05), U(.2, .4))
    return out

def r_brouette(e):
    """la pelletée tombe dans la brouette : flop de boue lourd, la caisse d'acier sonne sourd (étouffée par la boue),
    feuilles mortes qui froissent"""
    out = buf(.7)
    put(out, 0, lp(noise(.18), 650) * env(N(.18), .006, .14), 1.0); put(out, 0, lp(noise(.08), 1800) * expd(.08, 50), .35)
    put(out, .003, modal([U(240, 260), U(395, 415), U(610, 640), U(905, 940)], [18, 24, 30, 40], [1, .6, .4, .25], .5), .35)
    put(out, .003, click(.003, 700, 4000), .4)
    put(out, .02, crackle(.3, lambda x: 120 * math.exp(-x * 8), 2000, 8000), .5)
    return out

def r_velo(e):
    """le vieux vélo rouillé atterrit dans la benne : le cadre en tubes sonne (clang creux), rayons et garde-boue qui
    cliquettent, la chaîne ferraille, et la sonnette fatiguée lâche un « drrin » mou"""
    out = buf(1.4)
    put(out, 0, click(.004, 1200, 8000), 1.2); put(out, 0, clang_body(U(390, 430), .9, 1.7), .4)
    put(out, .002, modal([U(1150, 1250), U(2050, 2200), U(3300, 3500)], [22, 32, 45], [.6, .4, .25], .6), .3)
    for x in poisson(.5, lambda x: 110 * math.exp(-x * 5), 111):
        f = U(2500, 6000); put(out, x, modal([f, f * 1.5], [150, 220], [1, .4], .03), U(.1, .4))
    x, gap = U(.02, .04), .03
    for k in range(10):
        f = U(1800, 3200); put(out, x, modal([f, 2.4 * f], [110, 160], [1, .4], .035), U(.2, .5) * (1 - k / 12)); x += gap * U(.7, 1.4)
    fb = U(2150, 2350); x = .16
    for k in range(5):
        put(out, x, click(.0012, 3000, 9000), .12 * .8 ** k)
        put(out, x, modal([fb, fb * 1.007, fb * 2.04, fb * 2.98], [16, 16, 26, 36], [.5, .4, .25, .12], .7), .14 * .78 ** k)
        x += U(.034, .042)
    return out

def r_pneu(e):
    """vieux pneu qui rebondit deux fois : « boumf » mou de caoutchouc (corps qui descend), air chassé, petit « boing »"""
    out = buf(.9)
    for x, a, dd in ((0, 1, .3), (U(.28, .33), .45, .2)):
        t = tt(dd); f = U(95, 115) * (1 + .35 * np.exp(-t * 25))
        s = np.tanh(1.8 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 14) * (1 - np.exp(-t * 900))
        put(out, x, s, a * .8); put(out, x, bp(noise(dd), 300, 1500) * expd(dd, 30), .6 * a); put(out, x, click(.003, 500, 3000), .4 * a)
        tq = tt(.08); put(out, x + .005, np.sin(2 * np.pi * np.cumsum(U(520, 600) - 1500 * tq) / SR) * np.exp(-tq * 40), .4 * a)
    return out

def can_tink(f):
    s = modal([f, 1.41 * f, 2.27 * f, 3.12 * f], [45, 55, 75, 95], [1, .7, .5, .3], .2, jit=.01)
    put(s, 0, click(.0015, 3000, 11000), .8)
    return s + modal([U(520, 640)], [35], [.35], .2)
def r_canettes(e):
    """canettes jetées : tintements d'aluminium creux, rebonds en cascade, une qui roule"""
    n = int(e.n or I(3, 5)); out = st(1.0)
    for k in range(n):
        x = U(0, .1) + .05 * k; f = U(1800, 3200); p = U(-.4, .4)
        place(out, x, can_tink(f), p, U(.6, 1))
        for j in range(I(1, 3)):
            x += U(.05, .12) * (1 - .2 * j); place(out, x, can_tink(f * U(.98, 1.03)), p, U(.2, .45) * .6 ** j)
    tr = tt(.45); roll = bp(noise(.45), 1500, 4000) * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(9 - 8 * tr / .45) / SR)) * np.exp(-tr * 5)
    place(out, .3, roll, U(-.3, .3), .12)
    return out

def r_bois(e):
    """vieux banc cassé, cageot : bois sec qui claque (deux planches), rebonds, éclats, la benne encaisse"""
    out = buf(.8)
    put(out, 0, wood(U(230, 290), .45, 1.1, 1.0)); put(out, 0, click(.004, 1200, 7000), .9)
    put(out, U(.015, .03), wood(U(360, 450), .3, 1.0, .5), .6)
    put(out, U(.11, .15), wood(U(300, 380), .25, .8, .4), .4); put(out, U(.2, .26), wood(U(420, 520), .15, .7, .2), .2)
    for k in range(5): put(out, U(0, .05), click(U(.002, .006), 900, 6000), U(.2, .6))
    return put(out, 0, lp(noise(.25), 180) * expd(.25, 18), .4)

def r_benne(e):
    """la benne d'acier encaisse : « bom » creux de grande caisse de tôle (modes graves qui ondulent), clank des
    ridelles, petit grondement"""
    d = 1.3; out = buf(d); t = tt(d); f0 = U(88, 96)
    box = modal([f0 * r for r in (1, 1.38, 1.83, 2.27, 2.96, 3.71, 4.6, 5.9)], [7, 9, 11, 13, 16, 20, 25, 32],
                [1, .8, .7, .55, .45, .35, .3, .2], d, jit=.01) * (1 + .2 * np.sin(2 * np.pi * 6 * t) * np.exp(-t * 4))
    put(out, 0, np.tanh(1.4 * box / np.abs(box).max()), .8); put(out, 0, click(.005, 900, 6000), 1.0)
    put(out, .004, clang_body(U(520, 560), .5, 2.0), .45)
    return put(out, 0, lp(noise(.3), 150) * expd(.3, 14), .5)

def r_karcher(e):
    """lit : nettoyeur haute pression (d s, 2,8). La pompe démarre et cogne (piston, moteur qui ronronne), sifflement
    fin et dur de la buse, impact du jet sur la pierre (crépitement d'eau dense et granuleux qui « mange » la crasse),
    modulé par les passes en bandes (va-et-vient), crasse qui saute, brume ; à l'arrêt la pompe ralentit et ça goutte.
    Médium creusé pour la voix off"""
    d = e.d or 2.8; L = d + .7; t = tt(L); n = len(t)
    on = sstep(t / .06) * (1 - sstep((t - d) / .08)); run = sstep(t / .25) * (1 - sstep((t - d) / .5))
    fm = 48 * (.35 + .65 * run) * (1 + .01 * slow(L, 3)); ph = 2 * np.pi * np.cumsum(fm) / SR
    pump = (np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(3 * ph)) * (.6 + .4 * np.sin(ph / 2) ** 2)
    pump = lp(pump + .25 * bp(saw(fm * 2), 200, 900), 900) * run * .12
    hiss = (bp(noise(L), 3500, 12000) * .42 + bp(noise(L), 2000, 3500) * .14) * (1 + .1 * slow(L, 20)) * on
    spat = bp(impulses(L, 3000 * on, 5.0, 2.0), 2600, 7500)                 # l'eau qui gicle : grain serré, mouillé
    spat = spat / (np.std(spat) + 1e-9) * float(np.std(hiss)) * .45
    sweep = .55 + .45 * np.abs(np.sin(2 * np.pi * .55 * t + U(0, 3)))
    fc = 2200 * (1 + .3 * slow(L, 1.2)) * (.8 + .4 * sweep)
    imp = tvf(noise(L), band_gain(lambda tm: np.interp(tm, t, fc), 1.1)) * (.45 + .55 * grain(L, 90, 5)) * on * sweep * .55
    dirt = bp(impulses(L, 70 * on), 1500, 8000) * .08
    drips = buf(L)
    for x in poisson(.65, lambda x: 25 * math.exp(-x * 3), 26): put(drips, d + .05 + x, drip(U(1000, 2200)), U(.15, .4))
    mono = voix_dip(pump + hiss * .55 + spat * (.7 + .3 * sweep) + imp + dirt + drips, -4.5)
    side = bp(noise(L), 3000, 10000) * on * .06; mist = hp(noise(L), 6000) * (.6 + .4 * slow(L, 2)) * on * .05
    gl, gr = pan_gains(-.05)
    return np.stack([mono * gl + side + mist, mono * gr - side + .9 * mist]) * env(n, .01, .05)

def r_goutte(e):
    """goutte : d'eau (plip clair sur la pierre mouillée) ; pendant la peinture coulée (17.4 → 19.6), goutte de peinture
    épaisse (« plop » gras, grave et mat) ; n : n gouttes qui s'espacent"""
    paint = T5["pour0"] - .2 <= e.t <= T5["pour1"] + .6
    def one():
        if not paint: return drip(U(1100, 1900), .05)
        t = tt(.09); f = U(260, 380) * (1 + .9 * np.clip(t / .05, 0, 1))
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 55) * (1 - np.exp(-t * 2500))
        return put(lp(s, 2500), 0, lp(noise(.03), 900) * expd(.03, 90), .3)
    n = int(e.n or 1)
    if n <= 1: return one()
    out = buf(2.0); x = 0.0; gap = U(.06, .1)
    for k in range(n): put(out, x, one(), U(.6, 1) * .87 ** k); x += gap; gap *= 1.25
    return out

def r_benne_part(e):
    """la benne et la brouette glissent jusqu'au bord de l'île et tombent dans le vide : raclement sourd de l'acier sur
    la terre (grain grave, la caisse résonne), la roue de la brouette couine, le contenu cliquette, bascule (clonk),
    puis la chute : souffle qui descend et s'éloigne, avalé par le vide"""
    ds = .8; ts = tt(ds); L = ds + 1.3; g = buf(L)
    gr = .4 + .6 * grain(ds, 18, 5)
    put(g, 0, (bp(noise(ds), 120, 900) * gr + reson(bp(noise(ds), 150, 700), U(210, 240), 4) * .4 * gr) * hump(ts, ds, .5), .8)
    x = .05
    while x < ds - .1:
        tq = tt(.07); put(g, x, squeak(U(700, 800) * (1 + .3 * tq / .07), .15, .04, (900, 3500)) * hump(tq, .07, .7), .12); x += U(.2, .26)
    for x in poisson(ds, 12, 13): put(g, x, modal([U(1500, 3500)], [120], [1], .04), U(.1, .3))
    put(g, ds, clang_body(U(150, 170), .6, 2.0), .5); put(g, ds, click(.004, 800, 5000), .6)
    df = 1.2; tf = tt(df)
    fall = tvf(noise(df), band_gain(lambda tm: 900 * (250 / 900) ** np.clip(np.asarray(tm) / df, 0, 1), .8))
    put(g, ds + .05, fall * np.clip(tf / .1, 0, 1) * np.exp(-tf * 2.6), .45)
    return pan_sweep(g, -.45, -.75)

# ---------------------------------------------------------------- m2 : le kiosque (11 -> 23)
def r_sablage(e):
    """lit : sableuse (d s, 2,6). Souffle d'air comprimé puissant et rauque (grave + chuintement), grêle de sable sur la
    fonte (milliers de petits impacts métalliques très serrés, 3–11 kHz), la colonne frémit (modes de fonte à peine
    excités) ; la buse passe d'une colonne à l'autre (0, 7, 1, puis le garde-corps) : la grêle s'ouvre et se ferme,
    le souffle reste, le panoramique suit. Médium creusé pour la voix off"""
    d = e.d or 2.6; L = d + .3; t = tt(L); n = len(t); u = t / d
    run = sstep(t / .1) * (1 - sstep((t - d) / .2))
    hit = np.zeros(n); pn = np.zeros(n)
    for a, b, p0, p1 in ((0, .25, .25, .2), (.29, .52, -.2, -.25), (.56, .78, .45, .4), (.82, 1.0, -.4, .4)):
        w = sstep((u - a) / .025) * (1 - sstep((u - b) / .025)); hit += w; pn += w * (p0 + (p1 - p0) * np.clip((u - a) / (b - a), 0, 1))
    hit = np.clip(hit, 0, 1); pn = uniform_filter1d(pn / np.maximum(hit, .05) * (hit > .02), N(.06))
    air = lp(noise(L), 450) * (.8 + .2 * slow(L, 6)) * .5 + bp(noise(L), 2500, 9000) * .22 + bp(noise(L), 800, 2500) * .08
    gs = impulses(L, 2800 * hit * run)
    hail = bp(gs, 3200, 11000) + .5 * reson(gs, U(4300, 4700), 6) + .35 * reson(gs, U(6800, 7400), 9)
    ring = reson(gs, U(1150, 1300), 40) * .25 + reson(gs, U(2600, 2900), 40) * .12
    x = voix_dip(air * run + (hail * .35 + ring) * hit, -4.5)
    gl, gr = pan_gains(pn * .8); side = bp(noise(L), 3000, 9000) * run * .05
    return np.stack([x * gl + side, x * gr - side]) * env(n, .02, .06)

def r_poussiere(e):
    """nuage de poussière : « pff » sourd et poudreux qui gonfle, grains de sable qui retombent en grésillant"""
    d = .9; t = tt(d)
    out = lp(noise(d), 1100) * env(len(t), .05, .7) * np.exp(-t * 2.5) * .7 + bp(noise(d), 2500, 8000) * env(len(t), .03, .5) * np.exp(-t * 4) * .12
    for x in poisson(.8, lambda x: 120 * math.exp(-x * 3.5), 121): put(out, .05 + x, click(.0008, 4000, 12000), U(.05, .25))
    return out

def r_clac(e):
    """travée de garde-corps neuve qui s'enclenche : « cla-CLAC » de fonte (approche puis verrouillage), la travée vibre"""
    out = buf(.6)
    put(out, 0, click(.003, 1500, 8000), .6); put(out, 0, modal([U(1500, 1650), U(2600, 2800)], [80, 110], [.4, .2], .06), .5)
    x = U(.045, .06)
    put(out, x, click(.005, 1000, 9000), 1.6); put(out, x + .0006, click(.002, 3000, 12000), .8)
    put(out, x, modal([U(780, 840), U(1900, 2000), U(3150, 3300), U(4700, 4900)], [28, 40, 60, 85], [1, .6, .4, .2], .45), .55)
    return put(out, x, lp(noise(.08), 400) * expd(.08, 40), .45)

def r_ardoise_pose(e):
    """un rang d'écailles d'ardoise neuves se pose : rafale de n clacs secs (12 par défaut, 28 audibles au plus) qui court
    autour du toit, chacun = petite plaque de pierre qui claque sur la volige (clic net, tintement de pierre bref, toc de
    bois mat) ; les rangs montent vers le sommet : un peu plus aigus et plus serrés"""
    n = max(1, int(e.n or 12)); nm = min(n, 28)
    span = .32 if e.gap is None else min(.5, max(.12, .75 * e.gap))
    span *= min(1.0, .35 + nm / 18)
    up = float(np.clip((e.t - T5["tiles0"]) / (T5["tiles1"] - T5["tiles0"]), 0, 1))
    out = st(span + .25)
    for k in range(nm):
        x = max(0.0, span * k / max(1, nm - 1) + U(-.008, .008)) if nm > 1 else 0.0
        g = put(slate(U(2300, 3300) * (1 + .25 * up), .07, 1.2), 0, wood(U(420, 560), .06, .6, .2), .3)
        place(out, x, g, (-.6 + 1.2 * k / max(1, nm - 1)) * (1 - .4 * up) + U(-.08, .08), U(.6, 1))
    return out

def r_zinc(e):
    """bande de zinc posée sur un arêtier : la feuille fine ondule (« bwoïng » léger de tôle mince), glisse, deux petits
    coups de maillet ; dans une série rapide (8 arêtiers), un seul coup"""
    short = e.run_n > 3; out = buf(.8); t = tt(.6); f0 = U(330, 400)
    sheet = modal([f0 * r for r in (1, 1.33, 1.79, 2.4, 3.2, 4.1)], [9, 11, 14, 18, 24, 30], [1, .8, .6, .45, .3, .2], .6, jit=.01)
    sheet *= 1 + .5 * np.sin(2 * np.pi * np.cumsum(14 - 6 * t / .6) / SR) * np.exp(-t * 4)
    put(out, 0, sheet, .3 if not short else .18); put(out, 0, bp(noise(.15), 1500, 6000) * hump(tt(.15), .15), .2)
    for x in ((U(.2, .25), U(.33, .38)) if not short else (U(.05, .08),)):
        put(out, x, click(.003, 1500, 8000), .7); put(out, x, modal([U(1400, 1600), U(2900, 3100)], [60, 90], [.5, .25], .1), .4)
    return out

def r_coulee(e):
    """lit court : peinture épaisse versée sur un chapiteau (d s, 0,55). Le pot penché fait « glouglou » (grosses bulles
    d'air graves et régulières qui rentrent dans le pot), le filet gras tombe sur la fonte (claquement mou et visqueux,
    sans aigu), la peinture nappe la colonne (glissement lent et collant), petits « plops » ; gras, rond, sans éclat"""
    d = min(3.0, max(.25, e.d or .55)); L = d + .35; t = tt(L); out = buf(L)
    on = sstep(t / .04) * (1 - sstep((t - d) / .12))
    x = U(0, .05); per = 1 / U(6, 8)
    while x < d:
        put(out, x, bubble(U(230, 380), U(.08, .12), U(1.25, 1.45), U(24, 32)), U(.5, .9)); x += per * U(.85, 1.15)
    out += lp(noise(L), 1200) * (.6 + .4 * grain(L, 12, 4)) * on * .3
    out += tvf(noise(L), band_gain(lambda tm: 520 + 150 * np.sin(2 * np.pi * 1.3 * np.asarray(tm)), .5)) * on * .25
    for xx in poisson(d, 5, 6): put(out, xx, pop_(U(200, 280), U(450, 600), .07), U(.15, .35))
    return voix_dip(lp(out, 3000), -3.0) * env(len(t), .02, .1)

def r_dorure(e):
    """feuille d'or tamponnée : le pinceau souple tapote (« pf » doux), la feuille, plus fine qu'un papier, froisse à
    peine (crépitement très fin et aérien, 4–12 kHz), quelques scintillements ténus ; délicat"""
    d = .55; out = buf(d)
    put(out, 0, lp(noise(.06), 1500) * env(N(.06), .005, .05), .4)
    put(out, 0, crackle(d * .8, lambda x: 260 * math.exp(-x * 5), 4000, 12000), .8)
    put(out, 0, bp(noise(.3), 5000, 12000) * hump(tt(.3), .3, 1.5), .05)
    for k in range(I(3, 5)):
        tp = tt(.05); put(out, U(.05, .35), np.sin(2 * np.pi * U(6500, 10500) * tp) * np.exp(-tp * 60), U(.08, .18))
    return out

def r_brillance5(e):
    """éclat de brillance : sur l'or (m2), le « ting » très aigu et bref du métal poli (recette de l'épisode 3) ; sur la
    glace (m3, 34.6), un éclat qui traverse toute la glace de gauche à droite : chapelet de scintillements cristallins
    qui filent, voile d'air, un « tiiing » de glace fine au passage du centre"""
    if e.t < T5["freeze0"]: return r_brillance(e)
    d = 1.2; out = st(d)
    for k in range(42):
        x = .75 * k / 42 + U(0, .02); tp = tt(.09)
        place(out, x, np.sin(2 * np.pi * U(6000, 11000) * tp) * np.exp(-tp * 50), -.85 + 1.7 * x / .77, U(.1, .3) * hump(np.array([x]), .8, .5)[0] + .05)
    f = U(4200, 4700); tg = tt(.9)
    ting = sum(a * np.sin(2 * np.pi * f * r * U(.995, 1.005) * tg) for r, a in ((1, .5), (1.59, .3), (2.38, .15))) * np.exp(-tg * 5) * np.clip(tg / .006, 0, 1)
    place(out, .32, ting * .35, 0)
    t = tt(d); air = hp(noise(d), 6000) * hump(t, d * .8, 2) * .05
    return out + np.stack([air * pan_gains(np.linspace(-.8, .8, len(t)))[0], air * pan_gains(np.linspace(-.8, .8, len(t)))[1]])

def r_epi(e):
    """épi doré posé au sommet : « tinng » clair de laiton (modes dédoublés qui battent), il se visse (petit cri du
    filetage), calage"""
    out = buf(1.0); f = U(1850, 2000)
    put(out, 0, modal([f, f * 1.004, f * 2.71, f * 2.71 * 1.003, f * 5.1], [6, 6, 10, 10, 18], [.5, .35, .3, .2, .1], 1.0), .35)
    put(out, 0, click(.002, 3000, 10000), .6); put(out, 0, lp(noise(.08), 500) * expd(.08, 50), .3)
    t = tt(.16); put(out, .25, squeak(1400 + 400 * t / .16, .15, .03, (1500, 5000)) * hump(t, .16, .7), .12)
    return put(out, .42, click(.002, 2000, 7000), .3)

def r_girouette5(e):
    """girouette neuve (la patineuse dorée) posée sur l'épi : « tink » de pose, elle fait un tour et demi : le pivot neuf
    chuinte et grince doucement (stick-slip léger qui ralentit avec la rotation), souffle de l'air sur la flèche, petit
    « tic » d'arrêt face à la caméra"""
    d = 1.15; out = buf(d + .3); t = tt(d); w = 1 - t / d
    put(out, 0, modal([U(2550, 2650), U(5250, 5400), U(8000, 8300)], [30, 50, 80], [1, .4, .15], .5), .35)
    put(out, 0, click(.002, 3000, 10000), .45)
    sq = lp(squeak((380 + 260 * w) * (1 + .02 * slow(d, 20)), .18, .03, (1200, 4500)), 3500) * (.25 + .75 * w) * env(len(t), .06, .15)
    put(out, .05, sq * (.6 + .4 * np.sin(2 * np.pi * np.cumsum(1.4 * w + .2) / SR) ** 2), .12)
    put(out, .05, bp(noise(d), 1200, 5000) * w ** 1.5 * .06)
    put(out, d, click(.002, 2500, 8000), .3)
    return put(out, d, modal([U(3300, 3500)], [90], [1], .08), .12)

# ---------------------------------------------------------------- m3 : la glace (23 -> 35)
def r_bache5(e):
    """la bâche blanche se déroule dans le bassin : claquement du rouleau qui tombe, le plastique épais froisse et crépite
    en se déroulant (le rouleau tape à chaque tour, de plus en plus vite), l'air chassé dessous (souffle doux), puis elle
    épouse le fond (flump) et frotte contre la margelle. Si une autre 'bache' suit dans les 1,5 s (m3 : fin du
    déroulé), le premier événement déroule jusqu'à elle et le second n'est que la pose (flump + frottement)"""
    later = [x for x in ctx_times("bache", e.t + .25, e.t + 1.5)]
    prev = [x for x in ctx_times("bache", e.t - 1.5, e.t - .25)]
    out = st(1.0 if prev else 1.7)
    def settle(x0, a=1.0):
        place(out, x0, lp(noise(.3), 400) * env(N(.3), .01, .25), 0, .7 * a)
        tr = tt(.35); place(out, x0 + .07, bp(noise(.35), 600, 3000) * (.4 + .6 * grain(.35, 30, 5)) * hump(tr, .35), .3, .25 * a)
        place(out, x0, crackle(.2, 300, 1500, 7000) * hump(tt(.2), .2), -.2, .3 * a)
    if prev:                                              # la bâche se pose
        settle(0.0, 1.3); return out
    d = min(1.4, max(.5, later[0] - e.t)) if later else 1.25; t = tt(d)
    clap = lp(noise(.08), 2500) * expd(.08, 45); clap[:N(.002)] *= np.linspace(0, 1, N(.002))
    place(out, 0, clap, 0, 1.0); place(out, 0, lp(noise(.15), 250) * expd(.15, 25), 0, .6)
    rate = lambda x: 250 + 650 * math.sin(math.pi * min(1.0, x / (d * .85)))
    common = crackle(d, rate, 1200, 9000)                                    # en partie commun : tient en mono
    for c in range(2):
        cr = .75 * common + .6 * crackle(d, rate, 1200, 9000)
        out[c, :len(t)] += cr * env(len(t), .05, .25) * .9
    x, per = .08, .16
    while x < d - .1:
        place(out, x, lp(noise(.05), 350) * env(N(.05), .004, .04), U(-.1, .1), .35); x += per; per = max(.06, per * .88)
    place(out, 0, bp(noise(d), 200, 1500) * hump(t, d, 1.5), 0, .3)
    if not later: settle(d - .12)
    return out

def r_tuyau(e):
    """tuyau d'arrosage posé sur la margelle (tape molle et caoutchouteuse du tuyau, le raccord en laiton tinte sur la
    pierre), puis le robinet s'ouvre : grincement court de la vanne, l'eau arrive en sifflant, « bloup » d'air qui sort,
    premier crachotement"""
    out = buf(1.35)
    put(out, 0, lp(noise(.12), 700) * env(N(.12), .004, .1), .7)
    put(out, .03, modal([U(2300, 2500), U(5600, 5900)], [60, 90], [1, .4], .15), .25); put(out, .03, click(.002, 2500, 9000), .4)
    tq = tt(.22); put(out, .35, squeak(300 + 200 * tq / .22, .12, .04, (700, 3500)) * hump(tq, .22, .6), .3)
    put(out, .57, click(.003, 1500, 6000), .5)
    tw = tt(.4); put(out, .6, tvf(noise(.4), band_gain(lambda tm: 1500 + 2500 * np.clip(np.asarray(tm) / .4, 0, 1), .7)) * (tw / .4) ** 1.5, .25)
    put(out, 1.0, bubble(U(180, 240), .12, 1.6, 22), .6)
    for k in range(5): put(out, 1.0 + U(0, .25), lp(noise(.03), 2500) * expd(.03, 80), U(.15, .4))
    return out

def r_remplissage5(e):
    """lit : le bassin se remplit au tuyau (d s, 3,2). Le jet tombe d'abord sur la bâche sèche (crépitement plastique),
    puis plonge dans l'eau : colonne qui gargouille, bulles fines denses, « gargouillis » dont la résonance MONTE à
    mesure que l'eau monte (≈ 260 -> 1400 Hz), clapot qui s'élargit en stéréo ; le jet se coupe, dernières gouttes.
    Médium creusé pour la voix off"""
    d = e.d or 3.2; L = d + .7; t = tt(L); n = len(t); u = np.clip(t / d, 0, 1)
    on = sstep(t / .05) * (1 - sstep((t - d) / .1))
    fca = 260 * (1400 / 260) ** (u ** .9); fc = lambda tm: np.interp(tm, t, fca)
    wet = sstep(t / (.22 * d))
    stream = bp(noise(L), 400, 6000) * (.7 + .6 * grain(L, 40, 5)) * on
    splat = buf(L)
    for x in poisson(.25 * d, lambda x: 380 * max(0.0, 1 - x / (.25 * d)), 390): put(splat, x, click(U(.001, .003), 1200, 9000), U(.1, .6))
    plunge = bp(noise(L), 150, 1200) * (.6 + .8 * grain(L, 15, 4)) * on
    dry = stream * .45 * (1 - .4 * wet) + splat * .7 + plunge * .7 * wet
    res = tvf(dry, band_gain(fc, .18)) + .3 * tvf(dry, band_gain(lambda tm: 2 * fc(tm), .16))
    bub = buf(L)
    for x in poisson(d, lambda x: 9 + 12 * x / d, 22):
        put(bub, x, bubble(float(fc(x)) * U(.85, 1.2), U(.05, .08), 1.6, 40), U(.1, .28) * min(1, x / (.2 * d)))
    for x in poisson(d, lambda x: 160 * min(1.0, x / (.25 * d)), 161):
        put(bub, x, bubble(500 * 5 ** U(0, 1) * (1 + .4 * x / d), U(.025, .05), U(1.1, 1.3), U(60, 90)), U(.03, .12))
    for x in poisson(.6, lambda x: 20 * math.exp(-x * 3), 21): put(bub, d + .05 + x, drip(U(900, 1800)), U(.1, .3))
    mono = lp(dry, 7000) * .8 + res * .7 + bub + bp(noise(L), 3000, 9000) * .12 * on
    put(mono, 0, lp(noise(.3), 2500) * expd(.3, 9), 1.0)
    mono = voix_dip(mono, -6.0) * env(n, .03, .1)
    sl = bp(noise(L), 400, 5000) * .15 * wet * on; sr = bp(noise(L), 400, 5000) * .15 * wet * on   # largeur décorrélée :
    gl, gr = pan_gains(-.15)                                                    # rien ne s'annule en mono (téléphone)
    return np.stack([mono * gl + sl, mono * gr + sr])

def ice_bank(x):
    """grêle d'impulsions -> craquements de cristal : aigu sec (3,5–12 kHz) + deux résonances de glace"""
    return bp(x, 3500, 12000) + .4 * reson(x, U(5200, 5800), 14) + .3 * reson(x, U(7600, 8400), 18)
def r_gel(e):
    """le gel gagne (d s, 2,6) : craquements cristallins très fins (aiguilles de glace qui poussent : crépitement aigu et
    sec, de plus en plus dense), petits « piou » de glace qui se tend (impulsions dispersives : l'aigu part avant le
    grave), cristal qui tinte ; le front avance des bords vers le centre (du large vers le milieu en stéréo)"""
    d = e.d or 2.6; L = d + .5; t = tt(L); u = np.clip(t / d, 0, 1); on = 1 - sstep((t - d) / .3)
    side_rate = (40 + 260 * np.sin(np.pi * np.clip(u * 1.2, 0, 1)) ** .7) * on; mid_rate = (10 + 320 * u ** 1.5) * on
    out = st(L); cm = ice_bank(impulses(L, mid_rate))
    for c in range(2): out[c] = (ice_bank(impulses(L, side_rate)) * .9 + cm * .65) * .25
    for x in poisson(d, lambda x: 2.5 + 2.5 * x / d, 5.1):
        T = U(.04, .12); ch = disperse(U(5500, 8500), U(900, 2200), T); tc = np.arange(len(ch)) / SR
        place(out, x, ch * np.exp(-tc * 6), U(-.6, .6) * (1 - .6 * x / d), U(.25, .5))
    for x in poisson(d, 2.5, 2.6):
        f = U(3200, 5500); place(out, x, modal([f, 2.32 * f, 4.25 * f], [40, 60, 90], [1, .4, .2], .2) * .3, U(-.5, .5), U(.3, .7))
    lo = lp(noise(L), 220) * hump(t, L, 1.5) * .04; out += lo
    return out * env(len(t), .05, .2)

def r_craque_glace(e):
    """gros craquement de la glace qui se tend : CRAC sec (la fissure court : salve de clics serrés), long « piiou »
    dispersif qui descend (l'onde de flexion file sous la glace), coup sourd de la plaque, crépitement qui s'éteint"""
    g = buf(1.5)
    for k in range(I(6, 10)): put(g, U(0, .018) * (k / 8) ** .6, click(U(.0015, .004), 1500, 12000), U(.4, 1.2))
    put(g, 0, click(.005, 800, 6000), 1.2)
    T = U(.32, .46); ch = disperse(U(8000, 10000), U(220, 320), T); put(g, .004, ch * np.exp(-np.arange(len(ch)) / SR * 2.5), 1.1)
    T2 = U(.2, .3); ch2 = disperse(U(6000, 7500), U(400, 600), T2); put(g, U(.09, .14), ch2 * np.exp(-np.arange(len(ch2)) / SR * 4), .45)
    put(g, 0, lp(noise(.35), 170) * expd(.35, 14), .4); put(g, 0, modal([U(68, 76), U(112, 122)], [12, 18], [1, .5], .5), .2)
    tail = buf(.8)
    for x in poisson(.7, lambda x: 90 * math.exp(-x * 4), 91): put(tail, x, click(.0008, 4000, 12000), U(.05, .3))
    put(g, .05, tail)
    p = U(-.4, .4)
    return pan_sweep(g, p, -.5 * p)

def r_surfaceuse(e):
    """lit, HÉROS de la satisfaction (d s, 4,2 : deux tours de piste, puis elle sort du bassin et s'éloigne). Lame qui
    rabote la glace (« chhhh » lisse et serré en bosses de 3,2 et 5,8 kHz, grain fin qui vit, appui plus fort dans les
    virages), copeaux de glace (crépitement fin), chuintement de l'eau répandue derrière (souffle mouillé, petit
    ruissellement), moteur électrique feutré dessous (ronron grave et rond, 47 Hz et ses harmoniques, chant
    d'engrenage très doux) ; la machine tourne autour du bassin (panoramique, plus présente quand elle passe devant).
    Équilibre fixé en sonie K : lame 0 dB, eau −6, moteur −8, copeaux −12, engrenage −24. Médium creusé pour la voix
    off ; rien d'agressif (pas d'aigu au-dessus de 9 kHz, pas de crête)"""
    d = e.d or 4.2; tail = 1.0; L = d + tail; t = tt(L); n = len(t); u = np.clip(t / d, 0, 1)
    gone = sstep((t - d) / tail); ang = 2 * np.pi * 2.0 * u + U(0, 2 * np.pi)
    pan = .42 * np.cos(ang) * (1 - gone) + .42 * math.cos(float(ang[-1])) * gone
    dist = db(-3.0 * (.5 - .5 * np.sin(ang))) * (1 - .85 * gone)
    contact = sstep((t - .25) / .35) * (1 - sstep((t - (d - .1)) / .3))
    lvl = lambda x, g: x / max(krms(x * (contact > .5) + 1e-9 * (contact <= .5)), 1e-9) * db(g)
    run = 1 - np.exp(-t / .35); f0 = 47 * (.55 + .45 * run) * (1 + .004 * slow(L, 1.5)); ph = 2 * np.pi * np.cumsum(f0) / SR
    mot = .6 * np.sin(ph) + .45 * np.sin(2 * ph + .4) + .25 * np.sin(3 * ph + 1.1) + .15 * np.sin(4 * ph + 2) + .08 * np.sin(6 * ph)
    mot = lvl(lp(mot * (1 + .04 * np.sin(2 * np.pi * 7.3 * t)), 700), -8) * (1 - .3 * gone)
    gear = lvl(np.sin(2 * np.pi * np.cumsum(f0 * 13.6) / SR) * (1 + .3 * slow(L, 3)), -24)
    nz = noise(L); turn = .82 + .18 * np.cos(2 * ang)
    shh = (hp(lp(nz, 8500), 1800) * .35 + reson(nz, U(3100, 3400), 3) * .22 + reson(nz, U(5600, 6200), 4) * .14)
    shh *= (.6 + .4 * grain(L, 60, 3)) * (1 + .12 * np.sin(2 * np.pi * 38 * t)) * turn
    shh += reson(noise(L), U(2400, 2600), 25) * .008 + bp(noise(L), 500, 1500) * .05 * turn     # l'acier chante à peine
    blade = lvl(shh * contact, 0)
    gs = impulses(L, 450 * contact, alpha=4.0, cap=2.5)
    chips = lvl((bp(gs, 2500, 9000) + .5 * reson(gs, U(4600, 5000), 8)) * contact, -12)
    water = lp(hp(noise(L), 2000), 7000) * .18 + tvf(noise(L), band_gain(lambda tm: 900 + 250 * np.sin(2 * np.pi * .8 * np.asarray(tm)), .5)) * .14
    for x in poisson(d, 18, 19): put(water, x, bubble(U(1200, 2600), U(.02, .035), 1.3, 120), U(.3, .9))
    water = lvl(water * contact, -6)
    mono = (mot + gear + blade + chips + water) * dist
    mono = voix_dip(mono, -5.0); mono = mono * (1 - gone) + lp(mono, 1500) * gone
    gl, gr = pan_gains(pan); side = hp(lp(noise(L), 9000), 3000) * contact * float(np.std(blade)) * .25
    return np.stack([mono * gl + side, mono * gr - side]) * env(n, .05, .3)

# ---------------------------------------------------------------- m4 : Noël (35 -> 45)
def r_planche(e):
    """lame de plancher posée (f) : claquement de bois franc sur les lambourdes (clic, toc creux accordé de façon
    approximative : accord 0,5 autour de 420 Hz), petit rebond de la lame"""
    f = accord(e.f, 420.0, .5) if e.f else U(330, 520); out = buf(.45)
    put(out, 0, wood(f, .3, 1.15, .8)); put(out, 0, click(.003, 1500, 8000), .7)
    return put(out, U(.03, .045), wood(f * U(1.1, 1.3), .12, .8, .2), .2)

def r_sapin(e):
    """branches de sapin qui se déploient (un étage du grand sapin, ou une guirlande de branches) : « shff » d'aiguilles,
    froissement dense et souple qui gonfle et retombe (0,5 s), petits crépitements secs, souffle doux"""
    w = .5; tw = tt(w); up = U(0, 1)
    g = bp(noise(w), 1500 + 600 * up, 7500) * hump(tw, w, 1.3) * .35 + lp(noise(w), 700) * hump(tw, w, 2) * .12
    g += crackle(w, lambda q: 300 * math.sin(math.pi * q / w), 2500, 9000) * .6
    return g * env(len(tw), .02, .08)

def r_boule5(e):
    """boule de Noël en verre accrochée (f) : recette de l'épisode 2, hauteur rapprochée de 2,3 kHz (accord 0,5)"""
    if e.f: e.f = accord(e.f, 2300.0, .5)
    return r_boule(e)

def r_etoile5(e):
    """étoile : posée au sommet du sapin (m4, avant 45 s) : « tink » doré et petit scintillement ; allumée (m5) : pluie
    d'éclats qui montent puis scintillement (recette de l'épisode 2)"""
    if e.t >= T5["snow0"]: return r_etoile(e)
    out = buf(.9); f = U(2700, 2900)
    put(out, 0, modal([f, f * 1.005, 2.71 * f, 5.2 * f], [12, 12, 20, 32], [.5, .4, .25, .1], .8), .35); put(out, 0, click(.002, 3000, 10000), .4)
    for k in range(8):
        tp = tt(.08); put(out, .03 + .05 * k + U(0, .02), np.sin(2 * np.pi * U(5500, 9000) * tp) * np.exp(-tp * 50), U(.06, .15))
    return out

def r_reverbere(e):
    """réverbère en fonte qui sort de terre et se plante (t = l'arrivée) : la terre craque et gronde 0,2 s avant (grain
    grave, mottes), « TONK » sourd et métallique du fût creux en fonte (modes graves amortis, sol qui encaisse), la
    lanterne vitrée cliquette en haut"""
    pre = .2; out = buf(pre + .9); tp = tt(pre)
    put(out, 0, bp(noise(pre), 80, 700) * (.4 + .6 * grain(pre, 25, 5)) * (tp / pre) ** 1.5, .45)
    for x in poisson(pre, 40, 41): put(out, x, click(.0015, 800, 4000), U(.1, .4))
    put(out, pre, click(.005, 800, 6000), 1.3)
    put(out, pre, iron(U(240, 270), .8, 2.6, 7), .55)
    put(out, pre, modal([U(110, 125), U(300, 330)], [18, 26], [1, .5], .5), .4)
    put(out, pre, lp(noise(.25), 160) * expd(.25, 16), .9)
    for k in range(3): put(out, pre + U(.02, .1), glass_tink(U(2800, 3600), .15, 2.5), U(.12, .25))
    return out, pre

def r_banc(e):
    """banc en bois posé : gros toc de bois franc (lattes + pieds), les pieds tapent l'un après l'autre, petit craquement"""
    out = buf(.7)
    put(out, 0, wood(U(175, 210), .5, 1.0, 1.2)); put(out, 0, click(.004, 1200, 7000), .8)
    put(out, U(.03, .05), wood(U(240, 290), .35, .9, .8), .6); put(out, 0, lp(noise(.2), 200) * expd(.2, 20), .35)
    return put(out, U(.1, .14), click(.003, 1500, 6000), .2)

def r_plaid(e):
    """plaid de laine qui se pose : souffle d'étoffe (« fff » doux qui retombe), froissement feutré, petit flump"""
    d = .6; t = tt(d)
    s = tvf(noise(d), band_gain(lambda tm: 1800 - 1100 * np.clip(np.asarray(tm) / d, 0, 1), 1.0)) * hump(t, d, 1.2) * .5
    s += lp(noise(d), 500) * env(len(t), .25, .3) * .3
    return put(s, .38, lp(noise(.15), 350) * env(N(.15), .01, .12), .5)

def r_patins(e):
    """paire de patins posée sur le banc : le cuir tape le bois (toc mou), les deux lames d'acier se touchent (« tching »
    clair et bref de lame fine, battement), petit rebond"""
    out = buf(.75); f = U(3100, 3500)
    put(out, 0, wood(U(380, 450), .2, .5, .6), .5); put(out, 0, lp(noise(.08), 600) * expd(.08, 40), .4)
    put(out, .03, modal([f, f * 1.004, f * 2.21, f * 3.73], [22, 22, 35, 55], [.6, .4, .35, .2], .6), .3); put(out, .03, click(.0015, 4000, 12000), .4)
    return put(out, .09, modal([f * U(1.05, 1.12), f * 2.3], [40, 60], [.4, .2], .3), .15)

def r_tasse(e):
    """tasse émaillée posée (f) : petit « tonk » de céramique (accord 0,45 autour de 1,6 kHz), contact sur le bois"""
    f = accord(e.f, 1600.0, .45) if e.f else U(1300, 2000)
    s = modal([f, 1.78 * f, 2.96 * f, 4.3 * f], [40, 55, 75, 100], [1, .5, .3, .15], .35, jit=.006) * .5
    put(s, 0, click(.0018, 2500, 10000), .6)
    return s + lp(noise(.35), 500) * expd(.35, 60) * .25

def r_panneau(e):
    """panneau « PATINOIRE » planté : le piquet s'enfonce dans la terre (coup sourd et mat, petit crissement), la
    planche-flèche vibre un instant (toc creux qui ondule)"""
    out = buf(.8)
    put(out, 0, lp(noise(.2), 220) * expd(.2, 18), .9); put(out, 0, wood(U(170, 210), .4, .7, 1.4), .8)
    put(out, .01, twang(U(150, 170), .4, .08, 11), .12)
    return put(out, .005, crackle(.12, 250, 1200, 5000), .3)

# ---------------------------------------------------------------- m5 : la nuit (45 -> 62.5)
def r_interrupteur5(e):
    """grand interrupteur à levier (l'allumage, 50.4) : « CLAC » franc en deux temps, ressort qui vibre, boîtier qui sonne
    sourd, puis le courant passe (petit « tzzt » électrique)"""
    out = buf(.6)
    put(out, 0, click(.005, 1000, 7000), 1.6); put(out, .009, click(.005, 1000, 7000), .8)
    put(out, 0, modal([U(1220, 1280), U(2650, 2750), U(4200, 4400)], [90, 120, 160], [1, .5, .3], .12), .5)
    put(out, 0, lp(noise(.12), 140) * expd(.12, 40), .7); put(out, .01, modal([U(380, 420)], [25], [1], .3), .12)
    t = tt(.12); put(out, .04, bp(pulse(np.full(len(t), 100.0), .05), 1500, 6000) * hump(t, .12, 2), .12)
    return out

def r_reverbere_allume(e):
    """un réverbère s'allume (f) : le relais claque, le bec grésille au rythme du scintillement de m5 (allumé 45 ms,
    éteint 45 ms, rallumé 40 ms, faible 40 ms), puis il prend à 0,17 s : « vvoum » doux et chaud (100 Hz et harmoniques
    graves) et petit tintement bref du verre de la lanterne (f deux octaves plus haut, accord 0,4 autour de 1,8 kHz :
    une vitre fine, pas une cloche, et au-dessus du médium de la voix off)"""
    f = accord(e.f * 4, 1800.0, .4) if e.f else U(1600, 2000); out = buf(.9)
    put(out, 0, click(.003, 1500, 7000), .5)
    for x, dd, a in ((0.0, .045, 1.0), (.09, .04, .7), (.13, .04, .3)):          # grésillement
        z = crackle(dd, 900, 2000, 8000) * .5 + bp(noise(dd), 2500, 7000) * .2
        put(out, x, z * env(N(dd), .002, .008), .3 * a)
    put(out, .17, modal([f, 2.32 * f, 4.25 * f], [28, 40, 60], [1, .35, .12], .4, jit=.006), .22)
    t = tt(.45); hum = sum(a * np.sin(2 * np.pi * 100 * h * t) for h, a in ((1, 1), (2, .5), (3, .25)))
    return put(out, .15, lp(hum, 500) * hump(t, .45, 1.5) * .12 + lp(noise(.45), 600) * hump(t, .45, 1.5) * .08)

def r_guirlande_allume5(e):
    """les guirlandes s'allument en chenillard du kiosque vers les réverbères (d s, 1,4) : n tics d'ampoule (28) qui
    partent du centre et s'écartent vers la gauche et la droite en alternance, hauteur qui monte un peu au hasard (sans
    gamme), souffle électrique ténu qui suit le chenillard"""
    d = e.d or 1.4; n = int(e.n or 28); out = st(d + .4)
    for k in range(n):
        u = k / max(1, n - 1); f = 2600 * (1 + .6 * u) * U(.92, 1.08)
        g = modal([f, 2.76 * f], [45, 70], [1, .25], .2); put(g, 0, click(.001, 4000, 10000), .25)
        place(out, d * u + U(0, .01), g, (1 if k % 2 == 0 else -1) * (.1 + .6 * u), U(.6, 1))
    t = tt(d); w = hp(noise(d), 5000) * hump(t, d, 1.2) * .03
    out[0, :len(w)] += w; out[1, :len(w)] += w
    return out

def r_ampoule(e):
    """une ampoule qui s'allume (f) : tic du filament, tout petit tink de verre (accord 0,4 autour de 2,6 kHz)"""
    f = accord(e.f, 2600.0, .4) if e.f else U(2200, 3200)
    s = modal([f, 2.71 * f], [55, 80], [1, .3], .2, jit=.008) * .4
    put(s, 0, click(.0012, 3000, 10000), .35)
    return put(s, 0, bp(noise(.01), 3000, 8000) * expd(.01, 300), .1)

def skate_stroke(dd, br=1.0):
    """une poussée de patin, « shhk » : la lame mord la glace (attaque granuleuse), racle en glissant (bande qui descend),
    relâche ; copeaux de glace très fins"""
    t = tt(dd); a = sstep(t / .025) * np.exp(-np.maximum(t - .025, 0) / (dd * .3))
    s = tvf(noise(dd), band_gain(lambda tm: (4300 - 2200 * np.clip(np.asarray(tm) / dd, 0, 1)) * br, .8)) * (.65 + .35 * grain(dd, 180, 4)) * a
    s += bp(impulses(dd, 1800 * a), 3500, 11000) * .03 + bp(noise(dd), 900, 2500) * a ** 2 * .2
    return put(s, 0, click(.0015, 2500, 9000), .25)
def r_patin(e):
    """la paire de patins glisse seule (d s) : « shhk… shhk… » : une poussée toutes les 0,45 s environ, patin gauche,
    patin droit en alternance (léger écart stéréo), chacune = la lame qui mord + raclement granuleux qui retombe ; entre
    deux, la glisse (chuintement fin et lisse, à peine chantant) ; dans les virages les poussées se resserrent ; la
    paire fait le tour de la patinoire (panoramique lent, continu d'un événement à l'autre : m5 émet un 'patin' par
    poussée, d = 0,46 s). d ≤ 0,35 s : l'atterrissage du saut (m5 : d = 0,3) = « tchk-tchk » des deux lames qui se
    posent à 0,06 s d'écart (clic d'acier, petit tintement de lame, poids sourd des bottes), puis la glisse repart.
    Si d > 1 s : petit « tchk » d'atterrissage au départ, puis une poussée toutes les 0,45 s"""
    d = e.d or 5.4; ang0 = 2 * np.pi * e.t / 4.4
    if d <= .35:
        L = .9; t = tt(L); out = st(L); pth = .35 * np.cos(ang0 + 2 * np.pi * t / 4.4)
        for dt, side, g0 in ((0.0, -.12, 1.0), (.06, .12, .8)):
            g = buf(.4)
            put(g, 0, click(.0015, 2500, 10000), 1.0)
            put(g, .002, modal([U(2900, 3300), U(5200, 5800)], [120, 160], [1, .4], .05), .3)
            put(g, 0, lp(noise(.07), 300) * expd(.07, 45), .5)
            put(g, .012, skate_stroke(.22, 1.05), .6)
            place(out, dt, g, float(pth[N(dt)]) + side, g0)
        glide = (hp(noise(L), 4500) * .05 + bp(noise(L), 2500, 6000) * .035) * sstep((t - .1) / .15) * (1 - sstep((t - .5) / .35))
        gl, gr = pan_gains(pth); out[0] += glide * gl; out[1] += glide * gr
        return out * env(len(t), .002, .2)
    d = max(.4, d); L = d + .5; t = tt(L); n = len(t); out = st(L)
    on = sstep(t / .15) * (1 - sstep((t - d) / .3)); ang = ang0 + 2 * np.pi * t / 4.4; pth = .4 * np.cos(ang)
    glide = (hp(noise(L), 4500) * .05 + reson(noise(L), U(1900, 2200), 40) * .015 + bp(noise(L), 2500, 6000) * .035) * on
    gl, gr = pan_gains(pth); out[0] += glide * gl; out[1] += glide * gr
    x, k = .05, 0
    if d > 1.0:
        g = buf(.2); put(g, 0, click(.002, 2000, 10000), .8); put(g, .018, click(.002, 2000, 10000), .6); put(g, .02, skate_stroke(.12), .5)
        place(out, 0, g, float(pth[0]), .8); x = .3
    while x < d - .12:
        i = min(n - 1, N(x)); side = .13 if (k + e.k) % 2 else -.13
        place(out, x, skate_stroke(U(.2, .3), U(.9, 1.1)), float(pth[i]) + side, U(.75, 1.0))
        x += U(.44, .54) * (1 - .25 * (.5 + .5 * math.cos(2 * float(ang[i])))); k += 1
    return out * env(n, .01, .2)

def r_toupie(e):
    """pirouette sur place (3 tours en d s, 0,55 dans m5) : la lame tourne en rabotant la glace (« shhrrrr » circulaire : la
    bande ondule à la vitesse de rotation, qui accélère puis ralentit), sifflement qui monte, copeaux qui crépitent ; le
    son tourne en stéréo"""
    d = min(1.2, max(.45, e.d or .95)); t = tt(d); u = t / d
    rate = np.sin(np.pi * u) ** .6 + .25; rate *= 3.0 / (rate.sum() / SR); ph = 2 * np.pi * np.cumsum(rate) / SR
    fc = 3200 + 1300 * np.sin(ph) + 1400 * u
    s = tvf(noise(d), band_gain(lambda tm: np.interp(tm, t, fc), .6)) * (.7 + .3 * grain(d, 150, 4))
    s += bp(impulses(d, 1500 * np.sin(np.pi * u)), 4000, 11000) * .04
    s += np.sin(2 * np.pi * np.cumsum(1800 + 900 * u) / SR) * .02 * np.sin(np.pi * u) ** 2
    s *= env(len(t), .06, .2) * (.6 + .4 * np.sin(np.pi * u))
    gl, gr = pan_gains(.45 * np.sin(ph))
    return np.stack([s * gl, s * gr])

def r_gerbe(e):
    """gerbe de glace pilée : « pschh » cristallin qui jaillit (aigu qui gonfle vite et retombe), les grains retombent et
    tintent sur la glace en pluie fine, large en stéréo"""
    d = 1.0; t = tt(d); out = st(d)
    burst = bp(noise(d), 2500, 11000) * sstep(t / .03) * np.exp(-np.maximum(t - .03, 0) / .12) * .5
    for c in range(2):
        out[c] += burst * (1 if c == 0 else .9) + ice_bank(impulses(d, 500 * np.exp(-t / .35) * (t > .12))) * .12
    for k in range(18):
        f = U(4000, 8000); place(out, U(.15, .7), modal([f, 2.3 * f], [150, 220], [1, .3], .03), U(-.7, .7), U(.08, .25))
    return out

def r_arret(e):
    """glissade d'arrêt (hockey stop) : le « SKKSHHHH » franc des lames en travers qui raclent la glace (bruit granuleux
    qui monte en 0,08 s et s'épuise en 0,5 s, bande qui descend), grains qui crépitent, la gerbe retombe en pluie fine"""
    d = .75; t = tt(d); a = sstep(t / .08) * np.exp(-np.maximum(t - .08, 0) / .2)
    s = tvf(noise(d), band_gain(lambda tm: 4300 - 2300 * np.clip(np.asarray(tm) / .5, 0, 1), .9)) * (.6 + .4 * grain(d, 140, 5)) * a
    s += bp(noise(d), 700, 2000) * a ** 2 * .22
    out = st(d + .5)
    for c in range(2):
        out[c, :len(t)] += s * (1 if c == 0 else .92) + ice_bank(impulses(d, 1200 * a)) * .05
    for k in range(14):
        f = U(4000, 8000); place(out, U(.25, .9), modal([f, 2.3 * f], [150, 220], [1, .3], .03), U(-.6, .6), U(.05, .18))
    return out

# ---------------------------------------------------------------- ambiance de l'épisode 5
def r_rafale5(e):
    """'vent' émis comme événement (le brief le donne en courbe META.amb, mais un module peut vouloir une rafale) : coup
    de vent froid de d s (2 par défaut) qui gonfle et retombe, souffle grave décorrélé, voile d'air aigu ; médium creusé
    pour la voix off"""
    d = min(8.0, max(.5, e.d or 2.0)) if e is not None else 2.0; t = tt(d); n = len(t)
    g = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5; out = np.zeros((2, n))
    for c in range(2):
        x = lp(noise(d), 420) * .8 + bp(noise(d), 500, 1600) * .18 * g + hp(noise(d), 3500) * .12 * g ** 1.5
        out[c] = voix_dip(x, -4.0) * g * (1 + .15 * slow(d, 1.5))
    return out

def amb_vent5(d):
    """vent froid et doux (parc d'automne, puis nuit de neige) : souffle grave décorrélé en stéréo qui respire (rafales
    lentes), voile d'air aigu, sifflement très ténu dans les rafales ; médium mesuré pour la voix off"""
    n = N(d); t = np.arange(n) / SR; g = .5 + .5 * np.tanh(1.1 * slow(d, .16)); out = np.zeros((2, n))
    for c in range(2):
        gc = np.clip(g + .1 * slow(d, .5), 0, 1.2)
        out[c] = lp(noise(d), 320) * (.55 + .5 * gc) + hp(noise(d), 3000) * (.05 + .14 * gc ** 1.5) + bp(noise(d), 350, 1400) * (.03 + .1 * gc ** 2)
        wf = (1500 + 400 * g) * (1 + .04 * slow(d, .9))
        out[c] += tvf(noise(d), band_gain(lambda tm: np.interp(tm, t, wf), .07)) * np.clip(g - .68 + .25 * slow(d, .5), 0, 1) ** 1.6 * .9
    return out, g

def r_corbeaux5(e):
    """corbeaux au loin (le début gris) : 1 à 3 croassements rauques, filtrés par la distance"""
    out = buf(1.7); x = 0.0; f0 = U(470, 560)
    for k in range(I(1, 3)): put(out, x, crow_caw(f0 * U(.95, 1.03)), U(.7, 1) * (1 - .12 * k)); x += U(.38, .5)
    return lp(out, 2600)

def chirp(f0, d, kind):
    t = tt(d); u = t / d
    f = (f0 * (1 + .35 * u), f0 * (1.3 - .4 * u), f0 * (1 + .3 * np.sin(np.pi * u)), f0 * (1 + .06 * np.sin(2 * np.pi * 55 * t)))[kind]
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + .06 * np.sin(2 * ph)) * hump(t, d, 1.5)
def r_oiseaux(e):
    """petit chant bref (mésange, moineau) : 2 à 5 notes sifflées très courtes, chacune glissée (montée, descente, crochet
    ou trille), hauteurs tirées au hasard (pas d'intervalles chantables) ; ou une mésange charbonnière (« ti-tu ti-tu » :
    deux notes alternées 6–7 et 4,3–5 kHz, 2 ou 3 fois, d'après sfx4.py) ; jamais une mélodie"""
    out = buf(1.4); x = 0.0; base = U(3800, 6500); sp = I(0, 2)
    if sp == 2:
        a, b = U(6200, 7200), U(4300, 5000)
        for r in range(I(2, 3)):
            for f0, dd in ((a, U(.05, .07)), (b, U(.07, .09))):
                t = tt(dd); f = f0 * (1 - .06 * t / dd)                 # note sifflée, à peine descendante
                put(out, x, np.sin(2 * np.pi * np.cumsum(f) / SR) * hump(t, dd, 1.5) * .8, U(.85, 1)); x += dd + .02
            x += .04
        return lp(out, 9000)
    for i in range(I(2, 5)):
        d = U(.035, .09) if sp == 0 else U(.05, .08); kind = I(0, 3) if sp == 0 else 1
        g = chirp(base * U(.78, 1.25), d, kind)
        if sp == 1: g = np.tanh(2.5 * g) * .6                     # moineau : « tchip » plus rêche
        put(out, x, g, U(.5, 1)); x += d + U(.04, .14)
        if x > 1.1: break
    return lp(out, 9000)

def bell(f, d=5.0):
    """cloche d'église : partiels de cloche (hum 0,5, fondamental, tierce 1,19, quinte 1,5, nominal 2…), dédoublés
    (battements lents), longues décroissances"""
    r = (.5, 1, 1.19, 1.5, 2.0, 2.51, 2.66, 3.01, 4.07); k = (.35, .6, .8, 1.0, 1.3, 1.8, 2.0, 2.5, 3.5)
    a = (.5, .8, .55, .3, .6, .3, .25, .2, .12)
    s = modal([f * x * (1 + U(-.002, .002)) for x in r], k, a, d) + .5 * modal([f * x * 1.0025 for x in r], k, a, d)
    return put(s, 0, click(.003, 800, 4000), .3)
def r_cloches(e):
    """carillon lointain de la nuit : une seule cloche d'église, 3 ou 4 coups lents et réguliers (≈ 1,6 s), un peu
    inégaux ; très filtrée par la distance (passe-bas 1,8 kHz), longue queue dans l'air froid ; pas une mélodie"""
    f = U(290, 330); nc = I(3, 4); per = U(1.45, 1.7); L = per * (nc - 1) + 6.0; dry = buf(L)
    for k in range(nc): put(dry, max(0.0, k * per + (U(-.04, .04) if k else 0)), bell(f * U(.998, 1.002)), U(.8, 1) * (1 - .1 * k))
    ir = lp(noise(3.0), 1800) * np.exp(-tt(3.0) * 1.3); ir /= np.sqrt((ir ** 2).sum()) + 1e-12
    out = lp(dry * .7 + fftconvolve(dry, ir)[:N(L)] * .5, 1800)
    return out * env(len(out), .005, 1.0)

# ================================================================= épisode 6 : le moulin → la maison d'hiver
# Recettes propres à l'épisode 6. Les recettes des épisodes 2, 3 et 5 ci-dessus restent disponibles (karcher, benne, bois,
# toc, banc, tasse, couronne, guirlande_pose, interrupteur, fenetre_allume, guirlande_allume, ampoule, bourdon,
# neige_pose, epi…) et servent telles quelles ou comme briques.

T6 = dict(crack=.35, crash=.95, cap0=1.4, cap1=3.4, ivy0=3.5, ivy1=6.0, junk0=6.0, junk1=7.5, wash0=7.6, wash1=10.4,
          skip=10.6, render0=11.0, render1=13.6, shingle0=13.6, shingle1=17.2, finial=17.25, door0=17.4, door1=18.8,
          win0=18.8, win1=19.7, shut0=19.7, shut1=21.4, shaft0=21.6, shaft1=23.0, bars0=26.3, bars1=29.0, cloth0=29.0,
          cloth1=31.6, brake=32.2, spin1=34.2, path0=35.0, path1=36.4, fence0=36.4, fence1=37.8, stone0=37.9,
          stoneFlat=39.3, table1=40.5, bulbs0=40.6, bulbs1=43.0, wreath=43.5, lantern=44.7, mugs=46.2, snow0=45.0,
          lightsOn=50.6, sailsOn=53.2, gust=57.4)      # horaires T de ep6/layout.js
OMEGA6 = math.radians(40.0)                           # régime de croisière des ailes : 40°/s (un tour en 9 s)
REST6 = math.radians(315.0)                           # repos en croix de Saint-André avant le frein

def sail_angle(ta):
    """angle (rad) de SH.sailRoot aux instants absolus ta, au-delà du frein (sailAngle de ep6/layout.js)"""
    ta = np.asarray(ta, float); d = T6["spin1"] - T6["brake"]; u = np.clip((ta - T6["brake"]) / d, 0, 1)
    a = REST6 + OMEGA6 * d * (u ** 3 - u ** 4 / 2)
    return np.where(ta < T6["spin1"], a, REST6 + OMEGA6 * d / 2 + OMEGA6 * (ta - T6["spin1"]))
def sail_speed(ta):
    """vitesse angulaire des ailes (rad/s) aux instants absolus ta (sailSpeed de ep6/layout.js)"""
    ta = np.asarray(ta, float); u = np.clip((ta - T6["brake"]) / (T6["spin1"] - T6["brake"]), 0, 1)
    return OMEGA6 * u * u * (3 - 2 * u)

def shingle(f0, d=.06, hard=1.0):
    """clac de bardeau de bois (planchette fine et sèche) : modes de bois courts, clic net"""
    s = modal([f0, 2.31 * f0, 3.9 * f0], [70 * hard, 110 * hard, 160 * hard], [1, .5, .25], d, jit=.01)
    return put(s, 0, click(.002, 1500, 8000), .9 * hard)

def creak_wood(d, f0, f1, res=(520, 1150), q=(5, 7)):
    """bois qui geint : stick-slip grave et rauque (f0 -> f1 Hz), coloré par deux résonances de poutre"""
    t = tt(d); f = (f0 + (f1 - f0) * (t / d) ** 1.2) * (1 + .06 * slow(d, 30)); s = pulse(f, .1)
    return lp(bp(s, 250, 2500) + .9 * reson(s, U(.9, 1.1) * res[0], q[0]) + .5 * reson(s, U(.9, 1.1) * res[1], q[1]), 3500)

# ---------------------------------------------------------------- m1 : la ruine (0 -> 11)
def r_aile_craque(e):
    """l'aile cassée craque (0.35) : le bois geint sous le poids (stick-slip grave et rauque qui monte, la vergue
    résonne), deux salves de fibres qui lâchent, la ferrure rouillée claque ; elle bascule : souffle de l'aile qui tombe,
    qui gonfle jusqu'au 'fracas' suivant (cherché dans les événements, 0,6 s après sinon)"""
    dg = .3; tg = tt(dg); out = buf(1.6)
    put(out, 0, creak_wood(dg, 70, 135) * env(len(tg), .03, .02) * (.4 + .6 * tg / dg), .6)
    for x0, a in ((.12, .5), (dg, 1.0)):                                     # la fibre lâche
        for k in range(7): put(out, x0 + U(0, .035) * (k / 7), click(U(.002, .008), 700, 6000), U(.4, 1.1) * a)
        put(out, x0, wood(U(130, 160), .3, .7, 1.0), .5 * a)
    put(out, dg + .03, modal([U(1300, 1450), U(2350, 2500), U(3700, 3900)], [40, 60, 80], [1, .5, .3], .25), .25)
    put(out, dg + .03, click(.003, 1500, 8000), .5)
    nxt = ctx_times("fracas", e.t + .25, e.t + 1.5)
    tf = (nxt[0] - e.t) if nxt else .6
    df = max(.12, min(1.2, tf - dg - .05)); tw = tt(df)                      # l'aile tombe : souffle qui gonfle
    wh = tvf(noise(df), band_gain(lambda tm: 280 + 650 * np.clip(np.asarray(tm) / df, 0, 1), .9)) * (tw / df) ** 2
    return put(out, dg + .05, wh * env(len(tw), .02, .012), .4)

def r_fracas(e):
    """COUP HÉROS de l'accroche (0.95), la plus haute crête de l'épisode : la vieille aile (vergue de chêne et treillis)
    s'écrase au sol et se brise. Claquement d'attaque, gros « CRAC-BOUM » : le sol encaisse (boum grave saturé doux),
    la vergue sonne (modes de grosse poutre), la fibre éclate en chaîne (craquements serrés sur 120 ms, déchirure), le
    treillis se disloque (barreaux qui claquettent), trois morceaux rebondissent, échardes qui retombent, poussière"""
    d = 2.0; out = buf(d)
    put(out, 0, click(.007, 700, 8000), 2.0); put(out, .0005, click(.003, 2000, 12000), 1.2)
    boom = modal([U(52, 58), U(84, 92), U(128, 138), U(190, 205)], [12, 17, 24, 32], [1, .7, .45, .3], .8)
    put(out, 0, np.tanh(1.6 * boom / np.abs(boom).max()), 1.0)
    put(out, 0, lp(noise(.45), 140) * expd(.45, 9), 1.2)                     # le sol encaisse
    beam = put(wood(U(105, 120), .9, .9, 2.0, .55), 0, wood(U(150, 170), .7, 1.0, 1.0, .7), .8)
    put(out, .002, np.tanh(1.5 * beam / np.abs(beam).max()), .9)             # la vergue sonne
    for k in range(26):                                                      # la fibre éclate en chaîne
        put(out, .12 * (k / 26) ** 1.4 + U(0, .01), click(U(.002, .01), 700, 7000), U(.6, 1.6) * (1 - k / 34))
    put(out, .004, bp(noise(.18), 1200, 6000) * expd(.18, 22), .7)           # déchirure
    put(out, .003, wood(U(380, 450), .4, 1.2, .5), .8)                       # « CRAC » de la vergue (médium : téléphone)
    put(out, .03, wood(U(560, 680), .25, 1.1, .3), .45)
    for k in range(9): put(out, U(.03, .3), wood(U(520, 950), .12, 1.1, .2), U(.2, .5))   # barreaux du treillis
    for x, a, f in ((U(.2, .26), .55, U(190, 230)), (U(.38, .46), .35, U(240, 290)), (U(.55, .62), .18, U(300, 360))):
        put(out, x, wood(f, .35, .9, 1.0), a); put(out, x, click(.004, 900, 6000), a * .8)   # les morceaux rebondissent
    for xx in poisson(.9, lambda q: 40 * math.exp(-q * 3), 41):              # échardes
        put(out, .1 + xx, wood(U(900, 2200), .05, 1.2, .1), U(.05, .2))
    t = tt(1.4); put(out, .05, lp(noise(1.4), 700) * env(len(t), .08, 1.0) * np.exp(-t * 1.8), .22)   # poussière
    pk = np.abs(out).max()
    return np.tanh(2.2 * out / pk) / 2.2 * pk                               # crête tenue (≈ 6,5 dB au-dessus du punch)

def r_bardeaux(e):
    """la vieille couverture du chapeau part en cascade (d s, 2 par défaut), rangée par rangée : les bardeaux pourris
    glissent les uns sur les autres (frottement de bois sec et granuleux), claquettent en rangs serrés, basculent de
    l'égout et tapent le sol (tocs mats et sourds, parfois un bardeau qui se fend) ; la cascade fait le tour du chapeau"""
    d = min(4.0, max(.6, e.d or 2.0)); out = st(d + .9)
    nf = max(3, min(10, int(round(d / .25))))
    for k in range(nf):
        w = min(.55, d / nf * 1.5); tw = tt(w); g = buf(w + .5)
        put(g, 0, bp(noise(w), 500, 3500) * (.3 + .7 * grain(w, 35, 6)) * hump(tw, w, .7), .3)
        for x in poisson(w, lambda x: 70 * math.sin(math.pi * x / w) + 8, 80): put(g, x, shingle(U(700, 1500), .05), U(.12, .5))
        for j in range(I(2, 4)):
            x = w * U(.55, 1.0) + U(.08, .3); put(g, x, wood(U(260, 420), .18, .8, .8), U(.35, .7))
            if RNG.uniform() < .3:
                for q in range(4): put(g, x + U(0, .02), click(U(.002, .005), 900, 6000), U(.2, .5))
        place(out, d * k / nf + U(0, .03), g, .55 * math.sin(2 * math.pi * k / nf * .8 - 1.0), U(.8, 1))
    return out

def r_bardeau_tombe(e):
    """bardeaux qui tombent au sol (n, 1 à 3) : tocs de bois mats sur la terre, petit rebond plus clair"""
    n = int(e.n or I(1, 3)); out = buf(.5 + .14 * n); x = 0.0
    for k in range(n):
        put(out, x, wood(U(280, 460), .2, .9, .9), U(.7, 1)); put(out, x, lp(noise(.06), 400) * expd(.06, 50), .3)
        put(out, x + U(.05, .08), shingle(U(800, 1300), .05), U(.2, .35)); x += U(.08, .16)
    return out

def r_moyeu_tombe(e):
    """le vieux moyeu et le moignon d'arbre tombent (t = l'impact) : souffle de chute bref, gros « tonk » de bois lourd et
    de fer rouillé dans la terre (le sol encaisse), la ferrure tinte, petit rebond"""
    pre = .12; out = buf(pre + 1.0); tp = tt(pre)
    put(out, 0, bp(noise(pre), 300, 1500) * (tp / pre) ** 2, .25)
    put(out, pre, click(.005, 800, 6000), 1.4); put(out, pre, wood(U(95, 115), .6, .7, 2.0), 1.1)
    put(out, pre, iron(U(260, 300), .7, 2.2, 7), .35); put(out, pre, lp(noise(.3), 150) * expd(.3, 14), .9)
    x = pre + U(.17, .22); put(out, x, wood(U(140, 170), .3, .6, .8), .3); put(out, x, iron(U(300, 340), .3, 3.0, 5), .1)
    return out, pre

def r_lierre(e):
    """une lanière de lierre arrachée (d facultatif, 0,5 s) : les crampons se décollent en chaîne le long de la tige
    (« krrritch » : salve de petits claquements secs qui accélère), la tige se déchire (fibres), elle casse deux fois,
    puis la lanière part en arc : froissement dense des feuilles et souffle feuillu"""
    d = min(1.2, max(.3, e.d or .5)); t = tt(d); out = buf(d + .5); cr = buf(d)
    for x in poisson(d * .9, lambda x: 120 + 600 * (x / d), 730): put(cr, x, noise(U(.0004, .0025)), U(.2, 1) ** 1.5)
    put(out, 0, bp(cr, 1200, 7000) * (.5 + .5 * t / d), 1.0)
    put(out, 0, bp(noise(d), 700, 3000) * (.4 + .6 * grain(d, 60, 6)) * (t / d) ** .7 * env(len(t), .02, .05), .18)
    for x in (U(.3, .5) * d, d * U(.85, .95)):
        for k in range(4): put(out, x + U(0, .02), click(U(.002, .006), 800, 5000), U(.4, .9))
    tl = tt(.45); lv = buf(.45)
    for x in poisson(.4, lambda q: 400 * math.exp(-q * 6), 401): put(lv, x, noise(U(.0008, .003)), U(0, 1) ** 2)
    wh = tvf(noise(.45), band_gain(lambda tm: 1400 - 700 * np.clip(np.asarray(tm) / .45, 0, 1), .8)) * hump(tl, .45, 1.2)
    return put(out, d - .05, bp(lv, 2000, 9000) * .8 + wh * .35)

def r_planches(e):
    """les planches clouées sautent : le clou rouillé grince en sortant (recette du pied-de-biche de l'épisode 3 : stick-slip
    qui monte, bois qui craque, le clou saute), puis la planche claque en tombant (clac de bois creux, rebond)"""
    out = buf(1.1); put(out, 0, r_pied_de_biche(e))
    x = U(.4, .5); put(out, x, wood(U(260, 330), .35, 1.0, .9), .8); put(out, x, click(.004, 1200, 7000), .6)
    return put(out, x + U(.07, .1), wood(U(380, 460), .2, .8, .4), .35)

def r_vitre_casse(e):
    """vieux carreau qui éclate : craquement sec du verre (clic tranchant, éclat de bruit aigu), le carreau sonne, les
    éclats tintent en pluie (verre fin, modes inharmoniques), le vieux cadre toque"""
    out = buf(1.1)
    put(out, 0, click(.003, 2500, 12000), 1.6); put(out, 0, bp(noise(.06), 3000, 11000) * expd(.06, 45), .8)
    put(out, 0, glass_tink(U(2400, 2900), .3, 1.5), .6)
    for k in range(I(10, 16)):
        x = U(.005, .5) ** 1.3 * 1.2; put(out, x, glass_tink(U(3000, 7500), .12, 2.5), U(.12, .45) * (1 - x))
    return put(out, 0, wood(U(380, 480), .15, .8, .3), .3)

def r_sac(e):
    """vieux sac de farine qui atterrit : « floump » mou et lourd (jute pleine, sans résonance), la toile froisse, bouffée
    de farine (souffle poudreux, grains qui grésillent)"""
    out = buf(1.0); t = tt(.25)
    put(out, 0, lp(noise(.25), 450) * env(len(t), .006, .22) * np.exp(-t * 10), 1.0)
    put(out, 0, lp(noise(.06), 160) * expd(.06, 30), .8)
    put(out, .005, bp(noise(.18), 1500, 5000) * expd(.18, 25) * (.5 + .5 * grain(.18, 80, 5)), .2)
    return put(out, .03, r_poussiere(e), .5)

def r_ferraille(e):
    """ferraille jetée dans la benne (vieux seau, cercle de roue) : le seau de tôle sonne creux, l'anse cliquette, le
    cercle de fer rebondit en tintant"""
    out = buf(1.3)
    put(out, 0, click(.004, 1200, 8000), 1.0); put(out, 0, can_tink(U(700, 900)), .5)
    put(out, 0, clang_body(U(330, 380), .9, 1.6), .45)
    for k in range(3): put(out, U(.04, .15), modal([U(2600, 3400)], [90], [1], .06), U(.15, .3))
    for x, a in ((U(.12, .16), .5), (U(.26, .3), .3), (U(.36, .4), .15)):
        put(out, x, iron(U(520, 600), .5, 2.0, 6), a); put(out, x, click(.003, 1500, 8000), a)
    return out

def r_karcher6(e):
    """lit : haute pression sur la pierre (recette de l'épisode 5), qui suit la lance : façade gauche d'abord (plan
    S3A), puis côté droit (S3B) à partir de 9,2 s"""
    x = r_karcher(e); ta = e.t + np.arange(x.shape[1]) / SR
    gl, gr = pan_gains(-.22 + .44 * sstep((ta - 9.05) / .3))                # plan S3A jusqu'à 9.2, puis S3B
    return x * np.stack([gl, gr]) * math.sqrt(2)

def r_benne6(e):
    """la benne d'acier encaisse (recette de l'épisode 5 : « bom » creux de grande caisse de tôle, clank des ridelles,
    petit grondement) ; m1 en émet un à chaque arrivée de débris : au fil des arrivées la benne se
    remplit, les coups deviennent plus courts et plus mats (le contenu étouffe la tôle) et les débris cliquettent ;
    le remplissage se règle sur le nombre de 'benne' de l'épisode (pleine au dernier, au plus tôt au 6e)"""
    nb = sum(1 for _, s in CTX if s == "benne")
    fill = min(1.0, e.k / max(5.0, nb - 1.0)); d = 1.3 - .7 * fill; out = buf(d); t = tt(d); f0 = U(88, 96) * (1 + .15 * fill)
    dm = 1 + 2.5 * fill
    box = modal([f0 * r for r in (1, 1.38, 1.83, 2.27, 2.96, 3.71, 4.6, 5.9)], [k * dm for k in (7, 9, 11, 13, 16, 20, 25, 32)],
                [1, .8, .7, .55, .45, .35, .3, .2], d, jit=.01) * (1 + .2 * np.sin(2 * np.pi * 6 * t) * np.exp(-t * 4))
    put(out, 0, np.tanh(1.4 * box / np.abs(box).max()), .8 * (1 - .35 * fill)); put(out, 0, click(.005, 900, 6000), 1.0)
    put(out, .004, clang_body(U(520, 560), .5, 2.0 + 2 * fill), .45 * (1 - .5 * fill))
    put(out, 0, lp(noise(.3), 150 + 150 * fill) * expd(.3, 14 + 10 * fill), .5 + .4 * fill)
    return put(out, .01, crackle(.25, lambda q: 160 * math.exp(-q * 12), 1200, 6000), .35 * fill)

def r_banc6(e):
    """banc en bois posé pièce par pièce (m4 émet un 'banc' par pièce, v < 0,95 pour les pièces légères) : pièce légère =
    toc de bois franc plus clair et plus court ; pièce principale (ou banc entier) = gros toc de bois franc, pieds qui
    tapent, petit craquement (recette de l'épisode 5)"""
    if e.v >= .95 or e.run_n <= 1: return r_banc(e)
    out = buf(.5); put(out, 0, wood(U(260, 330), .3, 1.0, .7)); put(out, 0, click(.003, 1200, 7000), .6)
    return put(out, U(.04, .06), wood(U(380, 460), .15, .8, .3), .3)

def r_goutte6(e):
    """goutte d'eau (plip clair sur la pierre mouillée) ; n : n gouttes qui s'espacent"""
    n = int(e.n or 1)
    if n <= 1: return drip(U(1100, 1900), .05)
    out = buf(2.0); x = 0.0; gap = U(.06, .1)
    for k in range(n): put(out, x, drip(U(1100, 1900), .05), U(.6, 1) * .87 ** k); x += gap; gap *= 1.25
    return out

def r_benne_part6(e):
    """la benne glisse jusqu'au bord de l'île et tombe dans le vide : raclement sourd de l'acier sur la terre (grain grave,
    la caisse résonne), le contenu cliquette, bascule (clonk), puis la chute : souffle qui descend et s'éloigne"""
    ds = .8; ts = tt(ds); L = ds + 1.3; g = buf(L)
    gr = .4 + .6 * grain(ds, 18, 5)
    put(g, 0, (bp(noise(ds), 120, 900) * gr + reson(bp(noise(ds), 150, 700), U(210, 240), 4) * .4 * gr) * hump(ts, ds, .5), .8)
    for x in poisson(ds, 14, 15): put(g, x, modal([U(1200, 3200)], [110], [1], .05), U(.1, .3))
    put(g, ds, clang_body(U(150, 170), .6, 2.0), .5); put(g, ds, click(.004, 800, 5000), .6)
    df = 1.2; tf = tt(df)
    fall = tvf(noise(df), band_gain(lambda tm: 900 * (250 / 900) ** np.clip(np.asarray(tm) / df, 0, 1), .8))
    put(g, ds + .05, fall * np.clip(tf / .1, 0, 1) * np.exp(-tf * 2.6), .45)
    return pan_sweep(g, -.45, -.75)

# ---------------------------------------------------------------- m2 : la tour (11 -> 21.6)
def r_taloche(e):
    """lit : la taloche lisse l'enduit à la chaux (d s, 2,6), en passes régulières d'environ 0,6 s : la planche se pose
    (« tchk » humide), glisse en lissant (« shhhh » doux, humide et soyeux qui s'éclaircit en fin de passe, grain fin du
    sable de chaux, petites bulles du mortier gras), puis décolle (« lk » de succion) ; passes alternées gauche / droite.
    Médium creusé pour la voix off"""
    d = e.d or 2.6; L = d + .3; out = st(L)
    npass = max(1, int(round(d / .62))); per = d / npass
    for k in range(npass):
        w = per * U(.86, .94); tw = tt(w); u = tw / w; g = buf(w + .15)
        a = sstep(u / .08) * (1 - sstep((u - .82) / .18))
        sh = tvf(noise(w), band_gain(lambda tm: 900 + 1300 * np.clip(np.asarray(tm) / w, 0, 1) ** 1.3, .9)) * a
        sh += hp(noise(w), 4500) * a * .1 * (.6 + .4 * grain(w, 40, 4)) + lp(noise(w), 350) * a * .25
        wet = buf(w)
        for x in poisson(w * .9, 55, 56): put(wet, x, bubble(U(900, 1800), .02, 1.4, 160), U(.05, .2))
        put(g, 0, voix_dip(sh, -3.5) * .9 + wet * .45)
        put(g, 0, lp(noise(.03), 1200) * expd(.03, 80), .4)
        put(g, w - .04, pop_(U(300, 420), U(700, 950), .06), .35); put(g, w - .04, lp(noise(.04), 1500) * expd(.04, 70), .25)
        place(out, k * per, g, .25 if (k + e.k) % 2 else -.25, U(.85, 1))
    return out

def r_enduit6(e):
    """« plof » de mortier jeté sur la pierre : claque grasse et humide (bruit sourd à attaque franche), petite succion,
    bulles, grains qui retombent"""
    out = buf(.45); t1 = tt(.1)
    sl = lp(noise(.1), 1100) * np.exp(-t1 * 40); sl[:N(.002)] *= np.linspace(0, 1, N(.002))
    put(out, 0, sl, 1.0); put(out, 0, lp(noise(.05), 220) * expd(.05, 45), .6)
    for k in range(I(1, 3)): put(out, U(.01, .06), bubble(U(380, 700), .05, 1.5, 60), U(.15, .3))
    for x in poisson(.2, 50, 51): put(out, .04 + x, click(.0015, 1500, 6000), U(.05, .2))
    return out

def r_bardeau_pose(e):
    """un rang de bardeaux neufs se pose : cascade de « toc » de bois qui court autour du chapeau (n bardeaux, 12 par
    défaut : un toc audible pour 3 bardeaux, de 3 à 14 par rang, ~55/s au plus, pour rester une cascade de tocs
    distincts et pas un bourdonnement) ; chacun = planchette de bois neuf qui claque sur les liteaux (clic net, toc sec
    et clair, petit corps creux de la charpente) ; premier toc du rang appuyé, petit silence entre deux rangs ; les rangs
    montent vers la pointe : plus aigus, plus courts. Si le module émet un événement par bardeau (série serrée sans n),
    chaque événement est un seul toc"""
    n = 1 if (e.n is None and e.run_n > 4 and (e.gap or 1.0) < .15) else max(1, int(e.n or 12))
    nm = n if n <= 3 else int(np.clip(round(n / 3), 3, 14))
    up = float(np.clip((e.t - T6["shingle0"]) / (T6["shingle1"] - T6["shingle0"]), 0, 1))
    one = lambda: put(put(buf(.12), 0, shingle(U(950, 1350) * (1 + .3 * up), .07, 1.0)), 0, wood(U(330, 420) * (1 + .2 * up), .1, .6, .35), .5)
    if nm == 1: return one()
    span = .3 if e.gap is None else min(.5, max(.12, .8 * e.gap))
    span *= .45 + .55 * min(1.0, nm / 14); out = st(span + .3)
    for k in range(nm):
        x = max(0.0, span * k / (nm - 1) + U(-.006, .006))
        place(out, x, one(), (-.6 + 1.2 * k / (nm - 1)) * (1 - .4 * up) + U(-.08, .08), 1.0 if k == 0 else U(.55, .9))
    return out

def r_pierre_pose(e):
    """pierre de taille posée (claveaux de l'encadrement) : clac de pierre lourde et mate sur le mortier frais (modes de
    pierre courts, corps sourd), mortier qui s'écrase, petit glissement de calage ; n : n pierres en rafale"""
    n = int(e.n or 1); out = buf(.45 + .1 * n); x = 0.0
    for k in range(n):
        f = accord(e.f, 600.0, .5) if e.f else U(480, 720)
        put(out, x, stone(f, .7, .25)); put(out, x + .004, lp(noise(.06), 900) * expd(.06, 60), .35)
        put(out, x + U(.05, .08), bp(noise(.06), 800, 3500) * hump(tt(.06), .06), .12); x += U(.08, .12)
    return out

def r_porte6(e):
    """la porte en chêne se rabat et se ferme dans l'arc (m2 émet 'porte' quand elle commence à se rabattre ; elle claque
    0,26 s plus tard) : les gonds neufs grincent doucement en accélérant, souffle d'air poussé, gros « TOUM » de bois
    massif (chêne épais, le mur de pierre résonne, toc médium du bois), le loquet tombe, l'anneau de fer tinte"""
    x = .26; out = buf(x + 1.1); d = x - .02; t = tt(d)
    f = (420 + 380 * (t / d) ** 1.5) * (1 + .03 * slow(d, 25))
    sq = squeak(f, .2, .03, (800, 4000)) * .3 + reson(pulse(f, .2), U(1500, 1700), 8) * .08
    put(out, 0, sq * env(len(t), .04, .03) * (.5 + .5 * t / d), .45)                # les gonds grincent
    put(out, x - .08, lp(noise(.08), 300) * (tt(.08) / .08) ** 2, .35)               # air poussé
    put(out, x, wood(U(105, 125), .6, .7, 1.8), 1.2); put(out, x, lp(noise(.25), 150) * expd(.25, 15), .6)
    put(out, x, modal([U(85, 95), U(190, 210)], [12, 20], [.5, .25], .6), .4); put(out, x, click(.004, 1200, 6000), .6)
    put(out, x + .002, wood(U(260, 320), .3, 1.0, .4), .55)                          # toc du chêne (médium : téléphone)
    put(out, x + .04, r_loquet(e), .55)
    return put(out, x + .08, modal([U(2400, 2600), U(5200, 5500)], [30, 50], [1, .4], .4), .08)

def r_cadre(e):
    """cadre de fenêtre en bois clair qui s'emboîte : petit frottement, toc de bois creux en deux temps (il entre, il se
    cale)"""
    out = buf(.5); put(out, 0, bp(noise(.05), 800, 3500) * hump(tt(.05), .05), .15)
    put(out, .04, wood(U(380, 480), .3, 1.0, .6), 1.0); put(out, .04, click(.003, 1500, 8000), .5)
    return put(out, .04 + U(.05, .07), wood(U(500, 620), .18, .8, .3), .45)

WIN_PAN = (.28, -.3, 0.0, .42)                           # fenêtres de WINDOWS (40°, -36°, 0°, 64°), dans l'ordre
def pan_fenetre(e): return WIN_PAN[e.k % 4]
def pan_volet(e): return WIN_PAN[(e.k // 2) % 4] + (.08 if e.k % 2 else -.08)
def r_vitre6(e):
    """vitre qui s'enclenche dans son cadre (f) : petit clic du parclose, tintement de verre clair (accord 0,45 autour de
    2,4 kHz : des vitres qui tintent, pas une gamme), corps mat du cadre"""
    f = accord(e.f, 2400.0, .45) if e.f else U(2000, 2900); out = buf(.9)
    put(out, 0, click(.002, 2500, 9000), .5); put(out, .004, glass_tink(f, .7, 1.0), .5)
    return put(out, 0, wood(U(600, 750), .12, .6, .2), .25)

def r_volet(e):
    """volet qui s'ouvre et se rabat contre le mur (t = le claquement) : petit grincement de penture, souffle, CLAC de
    planches contre la pierre (claquement sec, l'écharpe vibre), petit rebond"""
    x = .25; out = buf(x + .65); d = .22; t = tt(d)
    put(out, 0, squeak((650 + 300 * t / d) * (1 + .02 * slow(d, 20)), .2, .03, (900, 4000)) * hump(t, d, .8), .12)
    put(out, .05, bp(noise(.2), 300, 1500) * (tt(.2) / .2) ** 2, .15)
    put(out, x, click(.004, 1200, 8000), 1.2); put(out, x, wood(U(300, 380), .3, 1.1, .7), 1.0)
    put(out, x + .002, wood(U(520, 640), .2, 1.0, .3), .4)
    put(out, x + U(.06, .08), wood(U(330, 400), .15, .8, .2), .3)
    return out, x

def r_clac6(e):
    """clac de bois sec (loquet, cale, crémone) : deux tocs secs très rapprochés, petit fer"""
    out = buf(.4)
    put(out, 0, click(.003, 1500, 8000), .9); put(out, 0, wood(U(600, 800), .2, 1.2, .3), .8)
    put(out, U(.02, .03), wood(U(700, 950), .12, 1.0, .2), .5)
    return put(out, .02, modal([U(2600, 2900)], [80], [1], .08), .12)

# ---------------------------------------------------------------- m3 : les ailes (21.6 -> 35)
def r_arbre(e):
    """l'arbre moteur sort du chapeau et avance (d s, 1,2) : glissement lourd de bois sur bois (frottement grave et
    granuleux, la charpente résonne), les cercles de fer raclent (chant métallique ténu), le bois geint ; arrêt sourd"""
    d = min(3.0, max(.3, e.d or 1.2)); t = tt(d); out = buf(d + .6)
    a = sstep(t / .15) * (1 - sstep((t - d + .1) / .1)); gr = .35 + .65 * grain(d, 20, 5)
    put(out, 0, (bp(noise(d), 90, 700) + reson(bp(noise(d), 100, 600), U(160, 190), 4) * .5) * gr * a, .8)
    put(out, 0, (reson(bp(noise(d), 600, 3000), U(900, 1000), 25) * .25 + reson(bp(noise(d), 1200, 4000), U(1650, 1800), 30) * .15) * gr * a)
    put(out, d * .25, creak_wood(d * .6, 50, 75, (420, 980)) * hump(tt(d * .6), d * .6, 1), .12)
    put(out, d, wood(U(110, 130), .5, .6, 1.6), .7); put(out, d, lp(noise(.2), 180) * expd(.2, 18), .5)
    return out

def r_moyeu(e):
    """le moyeu en fonte glisse sur le bout de l'arbre et se bloque (t = le choc) : petit raclement, gros « CLONK » de
    fonte (modes de fonte denses et amortis, saturé doux), l'arbre de bois encaisse, la clavette tinte"""
    pre = .1; out = buf(pre + 1.1); tp = tt(pre)
    put(out, 0, bp(noise(pre), 900, 4000) * (.4 + .6 * grain(pre, 60, 5)) * (tp / pre), .25)
    put(out, pre, click(.006, 800, 7000), 1.6)
    body = iron(U(170, 190), 1.0, 1.4, 9); put(out, pre + .001, np.tanh(1.6 * body / np.abs(body).max()), .8)
    put(out, pre, wood(U(100, 120), .4, .5, 1.5), .7); put(out, pre, lp(noise(.25), 160) * expd(.25, 15), .7)
    put(out, pre + U(.1, .14), modal([U(2900, 3100), U(4500, 4700)], [50, 70], [1, .4], .2), .12)
    return out, pre

def r_aile_pose(e):
    """une aile s'emboîte dans le moyeu et se bloque (t = le choc) : la vergue entre dans la mortaise (frottement court),
    « TOK-clonk » : gros toc de bois franc + fer de la mortaise, la longue aile vibre (bourdonnement de bois grave qui
    ondule), le coin se cale"""
    pre = .08; out = buf(pre + 1.0); tp = tt(pre)
    put(out, 0, bp(noise(pre), 400, 2000) * (tp / pre) ** 1.5, .25)
    put(out, pre, click(.005, 900, 7000), 1.3); put(out, pre, wood(U(140, 165), .5, .9, 1.4), 1.1)
    put(out, pre + .002, iron(U(380, 430), .5, 2.2, 7), .3); put(out, pre, twang(U(70, 80), .6, .1, 7), .1)
    x = pre + U(.12, .16); put(out, x, wood(U(420, 520), .15, 1.0, .3), .35); put(out, x, click(.003, 1500, 8000), .3)
    return out, pre

def r_cliquet6(e):
    """rochet de bois quand la croix tourne (d s, 0,3) : « clac-clac-clac » : le cliquet de bois saute de dent en dent,
    dents plus serrées au milieu du mouvement (qui accélère puis freine), chaque dent = toc de bois sec + petite
    retombée ; le grand rouet gronde à peine"""
    d = min(3.0, max(.12, e.d or .3)); out = buf(d + .3)
    nt = max(3, int(round(d * 18))); u = (np.arange(nt) + .5) / nt
    for k, x in enumerate(d * np.arccos(1 - 2 * u) / np.pi):
        f = U(1100, 1350) * (.95 if k % 2 else 1.0)
        put(out, x, wood(f, .07, 1.3, .15), U(.75, 1)); put(out, x, click(.0025, 1800, 8000), .5)
        put(out, x + .012, wood(f * 1.6, .04, 1.0, .05), .25)
    return put(out, 0, lp(noise(d), 200) * hump(tt(d), d, 1), .15)

def r_barreau6(e):
    """barreau du treillis qui s'enclenche (f) : petit « toc » de bois accordé (accord 0,45 autour de 900 Hz : des bois qui
    sonnent un peu plus aigu vers le bout, jamais un xylophone), clic net de l'encoche ; n : n barreaux en rafale"""
    f = accord(e.f, 900.0, .45) if e.f else U(750, 1100)
    def one(ff): s = wood(ff, .18, 1.1, .25, 1.2); return put(s, 0, click(.002, 2500, 9000), .4)
    n = int(e.n or 1)
    if n <= 1: return one(f)
    sp = min(.12, max(.02, e.d / n)) if e.d else min(.04, .16 / n); out = st(sp * n + .3)
    for k in range(n): place(out, k * sp + U(0, .006), one(f * U(.96, 1.04)), (.4, -.4, -.25, .25)[k % 4], U(.7, 1))
    return out

def r_toile(e):
    """toile qui se déroule le long du treillis (d s, 0,6) : le rouleau tourne (frottement de tissu doux et sec, modulé
    par la rotation du rouleau), le bord ondule (petits « flap » feutrés), la toile frôle les barreaux (tics de bois
    légers) ; le son s'éclaircit en avançant"""
    d = min(4.0, max(.25, e.d or .6)); L = d + .2; t = tt(L); u = np.clip(t / d, 0, 1)
    a = sstep(t / .06) * (1 - sstep((t - d) / .12))
    rot = .6 + .4 * np.sin(2 * np.pi * np.cumsum(9 + 5 * u) / SR) ** 2
    s = tvf(noise(L), band_gain(lambda tm: 1500 + 1500 * np.interp(tm, t, u), 1.0)) * a * rot * .6
    s += bp(noise(L), 300, 1200) * a * (.5 + .5 * grain(L, 8, 4)) * .2
    for x in poisson(d, 7, 8): put(s, x, lp(noise(.05), 900) * hump(tt(.05), .05, 1.5), U(.1, .25))
    for x in poisson(d, 10, 11): put(s, x, wood(U(700, 1000), .04, 1.0, .05), U(.04, .1))
    return voix_dip(s, -3.0)

def r_toile_claque(e):
    """la toile se tend d'un coup : « FLAP ! » sec du tissu tendu (claque large et brève, air chassé), le cadre encaisse
    (toc grave), la toile frémit (battement qui s'éteint)"""
    out = buf(.6); t = tt(.06)
    sn = bp(noise(.06), 500, 6000) * np.exp(-t * 70); sn[:N(.001)] *= np.linspace(0, 1, N(.001))
    put(out, 0, sn, 1.2); put(out, 0, lp(noise(.08), 300) * expd(.08, 40), .6)
    put(out, .002, wood(U(170, 210), .25, .5, .8), .4)
    tf = tt(.3)
    return put(out, .03, bp(noise(.3), 400, 2000) * np.exp(-tf * 12) * (.5 + .5 * np.sin(2 * np.pi * 22 * tf)), .2)

def r_frein(e):
    """le frein se desserre (t = le déclic) : le levier force (grincement de bois grave et rauque qui monte), le cliquet
    saute (« CLAC » de bois et de fer), la mâchoire lâche la roue (frottement qui se libère)"""
    d = .45; t = tt(d); out = buf(d + 1.0)
    put(out, 0, creak_wood(d, 60, 130, (480, 1080)) * env(len(t), .05, .02), .55)
    put(out, d, click(.005, 900, 8000), 1.4); put(out, d, wood(U(200, 240), .4, 1.0, 1.0), .9)
    put(out, d + .003, iron(U(600, 680), .5, 2.0, 6), .3); put(out, d + U(.04, .06), wood(U(600, 750), .12, 1.0, .2), .35)
    dr = .7; tr = tt(dr)
    put(out, d + .05, bp(noise(dr), 150, 1200) * (.4 + .6 * grain(dr, 20, 5)) * np.exp(-tr * 4) * env(N(dr), .02, .2), .35)
    return out, d

def r_ailes_tournent(e):
    """lit HÉROS, du frein (32.2) jusqu'à la fin : les ailes tournent (sailAngle de ep6/layout.js, recalculé ici : montée
    en régime de 32.2 à 34.2, puis 40°/s). À chaque passage d'une aile devant la tour (4 par tour, toutes les 2,25 s en
    croisière), un souffle grave « whoummm » qui gonfle à l'approche et retombe vite après (bande grave 60–350 Hz, voile
    d'air plus clair au sommet), qui passe de gauche à droite (sens de rotation) ; un fond d'air très léger entre deux.
    L'arbre de bois grince doucement (stick-slip grave coloré par la charpente) une ou deux fois par tour, et plus
    longuement au démarrage. Tout monte avec sailSpeed ; plus discret et feutré la nuit (après 46 s, −4 dB). Médium creusé pour
    la voix off : présent sans couvrir les autres sons"""
    d = e.d or 30.3; L = d + .5; t = tt(L); n = len(t); ta = e.t + t
    w = sail_speed(ta) / OMEGA6; ang = sail_angle(ta)
    ph = np.mod(ang + math.pi / 4, math.pi / 2) - math.pi / 4                 # 0 = une aile passe devant la tour
    p = np.where(ph < 0, np.exp(-.5 * (ph / .27) ** 2), np.exp(-.5 * (ph / .15) ** 2))
    amp = w ** 1.4 * (.22 + p) * (1 - .4 * sstep((ta - 46) / 3)) * env(n, .05, .4)      # fond d'air entre deux passages
    amp *= 1 + .26 * (1 - sstep((ta - 35.5) / 2.5))                         # +2 dB pendant le démarrage (héros)
    out = st(L); pn = .38 * np.clip(ph / .45, -1, 1)
    for c in range(2):
        body = lp(noise(L), 260) + .5 * bp(noise(L), 70, 180)
        air = tvf(noise(L), band_gain(lambda tm: np.interp(tm, t, 420 + 700 * p), .75)) * (p ** 1.5) * .45
        swish = bp(noise(L), 2200, 6500) * p ** 2.5 * .05                    # « shhh » de la toile au passage
        x = voix_dip(body * .9 + air + swish, -4.0) * amp
        gl, gr = pan_gains(pn); out[c] = x * (gl if c == 0 else gr) * math.sqrt(2)
    cr = buf(L)                                                              # l'arbre grince
    put(cr, 0, creak_wood(min(1.6, L), 45, 95, (420, 900)) * hump(tt(min(1.6, L)), min(1.6, L), .8), .8)
    rev = (ang - REST6) / (2 * math.pi)
    for off, pr, a0 in ((.15, 1.0, .5), (.62, .55, .3)):
        idx = np.nonzero(np.diff(np.floor(rev - off)) > 0)[0]
        for i in idx:
            if RNG.uniform() > pr: continue
            dc = U(.45, .8); f0 = U(55, 80)
            g = creak_wood(dc, f0, f0 * U(1.15, 1.35), (U(380, 460), U(850, 1000))) * hump(tt(dc), dc, .9)
            put(cr, i / SR, g, a0 * U(.6, 1) * float(w[i]))
    cr = lp(cr, 2800) * (1 - .3 * sstep((ta - 46) / 3))
    gl, gr = pan_gains(.08)
    return out + np.stack([cr * gl, cr * gr]) * .5

def r_rafale6(e):
    """coup de vent (d s, 1,6) qui traverse l'image de gauche à droite : souffle qui gonfle et retombe (grave décorrélé,
    voile d'air, sifflement doux) ; le jour (m3, 32.2), feuilles mortes et poussière qui froissent et crépitent ; la
    nuit (m5, 57.4), voile de neige fine (chuintement aigu et soyeux). Médium creusé pour la voix off"""
    d = min(5.0, max(.6, e.d or 1.6)) if e is not None else 1.6; L = d + .4; t = tt(L); n = len(t)
    g = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.4; night = e is not None and e.t >= T6["snow0"]
    gl, gr = pan_gains(np.linspace(-.75, .75, n)); out = np.zeros((2, n))
    for c in range(2):
        x = lp(noise(L), 380) + bp(noise(L), 450, 1500) * .35 * g + hp(noise(L), 3000) * .07 * g ** 1.5
        x += tvf(noise(L), band_gain(lambda tm: np.interp(tm, t, 1400 + 500 * g), .08)) * g ** 2 * .3
        out[c] = voix_dip(x, -3.0) * g
    if night: lv = hp(noise(L), 5000) * g ** 1.5 * .25
    else:
        cr = buf(L)
        for xx in poisson(d, lambda q: 30 + 260 * math.sin(math.pi * min(1.0, q / d)) ** 2, 300):
            z = noise(U(.0008, .003)); gq = math.sin(math.pi * min(1.0, xx / d)) ** 1.4      # suit la rafale : pas de
            put(cr, xx, z * np.hanning(len(z)), U(0, 1) ** 2 * (.15 + .85 * gq))         # clic isolé à la fin
        lv = bp(cr, 1800, 8000) * .45
    out[0] = (out[0] + lv) * gl * math.sqrt(2); out[1] = (out[1] + lv) * gr * math.sqrt(2)
    return out

# ---------------------------------------------------------------- m4 : le jardin (35 -> 46.6)
def r_dalle6(e):
    """dalle de pierre de l'allée qui se pose (f) : « TOC » sourd et lourd de pierre sur la terre (accord 0,5 autour de
    340 Hz, la terre encaisse), petit rebond plus clair, gravillons qui crissent"""
    f = accord(e.f, 340.0, .5) if e.f else U(280, 420); out = buf(.7)
    put(out, 0, stone(f, 1.0, .3), 1.3); put(out, 0, lp(noise(.2), 160) * expd(.2, 20), .8)
    put(out, 0, click(.004, 900, 6000), .6); put(out, U(.09, .12), stone(f * U(1.15, 1.3), .2, .15), .4)
    cr = buf(.15)
    for xx in poisson(.12, 200, 201): put(cr, xx, click(.0012, 1500, 5000), U(0, 1) ** 2)
    return put(out, .01, cr, .25)

def pan_cloture(e):
    """piquets : du portail vers les deux bouts, en alternant gauche / droite"""
    return (1 if e.run_i % 2 else -1) * min(.6, .1 + .5 * e.run_p) if e.run_n > 1 else 0.0
def r_piquet(e):
    """piquet de clôture qui sort du sol et s'enfonce (f) : « tok » de bois sourd et mat (accord 0,45 autour de 230 Hz),
    la terre s'écrase (coup grave, mottes qui crissent)"""
    f = accord(e.f, 230.0, .45) if e.f else U(190, 280); out = buf(.6)
    put(out, 0, wood(f, .35, .8, 1.6), 1.1); put(out, 0, lp(noise(.18), 180) * expd(.18, 22), .7)
    put(out, 0, click(.004, 900, 5000), .5)
    return put(out, .005, crackle(.14, 220, 1000, 5000), .25)

def r_lisse(e):
    """lisse de clôture posée sur les piquets : deux tocs de bois (un bout puis l'autre), la planche vibre un instant,
    clou planté (tic)"""
    out = buf(.8)
    put(out, 0, wood(U(250, 300), .35, 1.0, .8), 1.0); put(out, 0, click(.004, 1200, 7000), .6)
    x = U(.07, .11); put(out, x, wood(U(270, 330), .3, 1.0, .6), .8); put(out, x, twang(U(130, 150), .35, .08, 10), .1)
    return put(out, x + U(.12, .16), click(.003, 2000, 8000), .35)

def r_meule(e):
    """la meule roule sur sa tranche (d s, 1,4) de la tour jusqu'à la table : grondement de pierre lourde sur la terre
    (grave granuleux, cogné à chaque tour par les sillons et le trou carré), gravillons écrasés, la pierre chante à
    peine ; elle ralentit à la fin ; elle traverse l'image de gauche à droite"""
    d = min(4.0, max(.5, e.d or 1.4)); L = d + .3; t = tt(L); n = len(t); u = np.clip(t / d, 0, 1)
    a = sstep(t / .1) * (1 - sstep((t - d + .15) / .3))
    v = np.where(u < .65, 1.0, 1 - .7 * ((u - .65) / .35)); rev = np.cumsum(v) / SR * 1.15 / max(.5, d * .9)
    bumps = .55 + .45 * np.abs(np.sin(2 * np.pi * rev * 3)) ** 3
    rum = lp(noise(L), 200) * (.5 + .5 * grain(L, 18, 5)) * bumps + reson(bp(noise(L), 120, 600), U(230, 260), 5) * .35
    gr = buf(L)
    for x in poisson(d, lambda q: 140 * (1.0 if q < .65 * d else .4), 141): put(gr, x, click(U(.001, .003), 1200, 6000), U(0, 1) ** 2)
    hum = sum(b * np.sin(2 * np.pi * np.cumsum(fr * (.8 + .2 * v)) / SR) for fr, b in ((U(380, 420), .05), (U(610, 650), .03)))
    grind = bp(noise(L), 350, 1600) * (.3 + .7 * grain(L, 30, 5)) * bumps * .55         # la pierre mord la terre
    s = (np.tanh(1.5 * rum / (np.abs(rum).max() + 1e-9)) * .9 + gr * 1.2 + grind * 1.4 + hum) * a * (.7 + .3 * v)
    return pan_sweep(s, -.3, .35)

def r_meule_pose(e):
    """la meule se couche à plat sur sa souche (39.3) : gros « TOUM » sourd (pierre lourde sur le bois, sol qui encaisse,
    saturé doux, clac de pierre dans le médium), la souche sonne creux, puis la meule vibre comme une pièce qui se
    couche (d s, 0,6) : « rrrrr » de pierre sur le bois, contacts de plus en plus rapides et faibles, jusqu'au silence"""
    d = min(2.0, max(.2, e.d or .6)); out = buf(d + 1.0)
    put(out, 0, click(.006, 700, 6000), 1.4)
    boom = modal([U(62, 70), U(98, 108), U(150, 165)], [14, 20, 28], [1, .6, .35], .7)
    put(out, 0, np.tanh(1.5 * boom / np.abs(boom).max()), .9); put(out, 0, stone(U(260, 300), 1.0, .4), 1.0)
    put(out, 0, wood(U(120, 140), .45, .6, 1.2), .6); put(out, 0, lp(noise(.3), 150) * expd(.3, 14), .9)
    put(out, .002, stone(U(620, 760), .3, .18), 1.0)                       # médium : le clac de pierre (téléphones)
    put(out, .004, stone(U(1150, 1350), 0.0, .12), .45); put(out, .001, wood(U(460, 540), .2, .8, .5), .5)
    x = .09; r = 7.0
    while x < d:
        a = .32 * (1 - x / d) ** 1.3; f = U(380, 460)
        g = modal([f, 1.71 * f, 2.63 * f], [80, 110, 150], [1, .5, .3], .06, jit=.01) * .5
        put(out, x, g, a); put(out, x, lp(noise(.03), 300) * expd(.03, 80), a * .7); put(out, x, wood(U(150, 190), .06, .4, .5), a * .5)
        x += 1 / r; r = min(45.0, r * 1.16)
    return out

def r_buches(e):
    """tas de bûches qui se monte : n bûches (7) qui tombent et s'empilent sur d s (1,4) : « clonk » creux de bûche sèche
    (bois dur, hauteurs variées), petit rebond, écorce qui crisse ; un événement par bûche (série sans n) = une bûche"""
    n = 1 if (e.n is None and e.run_n > 2) else int(e.n or 7)
    def log(a):
        g = buf(.5); put(g, 0, wood(U(280, 520), .3, 1.3, .7), a); put(g, 0, click(.003, 1200, 7000), .5 * a)
        put(g, U(.05, .09), wood(U(350, 600), .15, 1.0, .3), .3 * a)
        return put(g, .004, crackle(.08, 300, 2000, 7000), .2 * a)
    if n == 1: return log(1.0)
    d = e.d or 1.4; out = buf(d + .6)
    for k in range(n): put(out, (d * k / (n - 1) + U(-.03, .03)) if k else 0.0, log(U(.7, 1)))
    return out

def r_lanterne6(e):
    """lanterne en fer noir posée sur son poteau : « tonk » de fer creux, les vitres cliquettent dans leur cadre, l'anse
    tinte, le poteau de bois encaisse"""
    out = buf(.8)
    put(out, 0, click(.004, 1200, 8000), .9); put(out, 0, iron(U(700, 800), .5, 2.5, 7), .45)
    for k in range(3): put(out, U(.005, .05), glass_tink(U(3000, 4200), .15, 2.5), U(.15, .3))
    put(out, U(.06, .1), modal([U(2300, 2500), U(4100, 4300)], [40, 60], [1, .4], .3), .15)
    return put(out, 0, wood(U(200, 240), .3, .6, 1.0), .5)

def r_tasse6(e):
    """tasse émaillée posée sur la meule (f) : petit « tonk » de céramique (accord 0,45 autour de 1,6 kHz) et contact
    mat sur la pierre"""
    return put(r_tasse(e), 0, stone(U(1400, 1800), 0, .05), .15)

# ---------------------------------------------------------------- m5 : la nuit (45 -> 62.5)
def r_lanterne_allume(e):
    """la lanterne s'allume : petit clic, la flamme prend (« fff-woump » doux et chaud qui gonfle dans le verre), deux
    crépitements, le verre tiède tinte à peine"""
    out = buf(1.0); t = tt(.5)
    put(out, 0, click(.002, 2000, 8000), .4)
    fl = tvf(noise(.5), band_gain(lambda tm: 400 + 900 * np.clip(np.asarray(tm) / .15, 0, 1), .9)) * env(N(.5), .05, .35) * np.exp(-t * 3)
    put(out, .03, fl, .7); put(out, .03, lp(noise(.5), 200) * hump(t, .5, 1.5), .35)
    for k in range(2): put(out, U(.15, .5), click(.002, 1500, 6000), U(.2, .4))
    return put(out, .1, glass_tink(U(2800, 3300), .4, 2.0), .08)

def r_ailes_allume(e):
    """les ailes s'illuminent (53.2) : chenillard du moyeu vers le bout sur les 4 ailes à la fois (d s, 1,1 ; n rangs
    d'ampoules, 8) : à chaque rang, 4 petits tics d'ampoule (un par aile, placés en stéréo d'après la position réelle des
    ailes qui tournent) dont la hauteur monte au hasard (sans gamme) ; montée scintillante (voile aigu qui monte de 2 à
    9 kHz) ; bouffée chaude et grave qui gonfle ; puis quelques scintillements qui s'espacent"""
    dd = min(3.0, max(.4, e.d or 1.29))
    n = max(2, int(e.n)) if e.n else max(2, int(round(max(.3, dd - .45) / .12)) + 1)   # m5 : d = 0,12 (n − 1) + 0,45
    d = .12 * (n - 1) if not e.n else dd; L = d + 1.5; out = st(L)
    for k in range(n):
        u = k / (n - 1); x = d * u; a0 = float(sail_angle(e.t + x))
        for j in range(4):
            f = 1800 * 2.2 ** u * U(.9, 1.1)
            g = modal([f, 2.71 * f], [40, 65], [1, .25], .25, jit=.006); put(g, 0, click(.001, 3000, 10000), .25)
            place(out, x + U(0, .012), g, .55 * math.cos(a0 + math.radians(90 - 90 * j)) * (.3 + .7 * u), U(.55, .9))
    t = tt(L)
    sw = tvf(noise(L), band_gain(lambda tm: 2000 * 4.5 ** np.clip(np.asarray(tm) / d, 0, 1), .5)) * hump(t, d + .3, 1.2) * .12
    hum = (lp(noise(L), 300) * .5 + sum(b * np.sin(2 * np.pi * 100 * h * t) for h, b in ((1, .3), (2, .15), (3, .07)))) * hump(t, d + .8, 1.5) * .15
    for c in range(2): out[c] += sw * (1 if c else .9) + hum
    for x in poisson(L - d, lambda q: 14 * math.exp(-q * 2.2), 15):
        f = U(3500, 8000); tp = tt(.08)
        place(out, d + x, np.sin(2 * np.pi * f * tp) * np.exp(-tp * 45), U(-.6, .6), U(.08, .2))
    return out

def r_poudre(e):
    """la neige des ailes s'envole en poudre scintillante (57.4) : « pfffshhh » d'air et de poudre qui jaillit puis s'étire
    (aigu soyeux qui gonfle vite et retombe lentement), une centaine de micro-scintillements cristallins qui tournent avec
    les ailes (panoramique circulaire) et s'éparpillent en stéréo"""
    d = min(4.0, max(.6, e.d or 1.3)) + .9; t = tt(d); out = st(d)
    a = sstep(t / .08) * np.exp(-np.maximum(t - .08, 0) / (.35 * (d - .9)))
    for c in range(2): out[c] += (bp(noise(d), 3000, 12000) * .4 + bp(noise(d), 1200, 3000) * .08) * a
    for k in range(90):
        x = d * U(0, 1) ** 1.8; f = U(4500, 11000); tp = tt(.06)
        place(out, x, np.sin(2 * np.pi * f * tp) * np.exp(-tp * 70), .7 * math.cos(2 * math.pi * x / 1.2 + U(0, 6.3)),
              U(.05, .2) * (1 - x / d) ** .5)
    return out

# ---------------------------------------------------------------- ambiance de l'épisode 6
def owl_hoot(f, d, trem=0.0):
    """un « hou » de chouette : voix ronde (fondamental, un peu de 2e harmonique, souffle), légère courbe de hauteur ;
    trem > 0 : la fin tremble (chevrotement à 8 Hz)"""
    t = tt(d); u = t / d
    ft = f * (1 + .04 * np.sin(np.pi * u) - .07 * u ** 2) * (1 + trem * .015 * np.sin(2 * np.pi * 8 * t))
    am = np.sin(np.pi * np.clip(u, 0, 1)) ** 1.5 * (1 - trem * .35 * (.5 + .5 * np.cos(2 * np.pi * 8 * t)) * (u > .35))
    ph = 2 * np.pi * np.cumsum(ft) / SR
    return (np.sin(ph) + .12 * np.sin(2 * ph) + .03 * np.sin(3 * ph) + .05 * lp(noise(d), 1500)) * am
def r_chouette(e):
    """chouette hulotte au loin (la nuit) : deux notes douces, « hou… » puis « houuu » un peu plus grave et qui tremble ;
    voix ronde (≈ 400 Hz, hauteur tirée au hasard, pas de mélodie), filtrée par la distance, longue réverbération de
    nuit froide (queue de 2,5 s, décorrélée en stéréo)"""
    f = U(380, 430); L = 4.6; dry = buf(L)
    put(dry, 0, owl_hoot(f, U(.32, .4)), 1.0)
    put(dry, U(.75, .95), owl_hoot(f * U(.9, .95), U(.7, .9), 1.0), .85)
    dry = lp(dry, 1300); out = st(L)
    for c in range(2):
        ir = lp(noise(3.0), 1400) * np.exp(-tt(3.0) * 2.0); ir[:N(.03)] = 0; ir /= np.sqrt((ir ** 2).sum()) + 1e-12
        out[c] = lp(dry * .55 + fftconvolve(dry, ir)[:N(L)] * .7, 1300)
    return out * env(N(L), .005, .8)

# ================================================================= registre des sons
def pan_perimetre(e):
    """série qui fait le tour du bassin (mur du fond de gauche à droite, bout droit, avant, bout gauche)"""
    return .4 * math.sin(2 * math.pi * (e.run_p - .155))
def pan_douve(e): return .28 * (1 - e.run_p) * (1 if e.run_i % 2 else -1)   # de bas en haut, en alternant
LANTERNES = (.42, -.42, -.08, -.5)                       # terrasse droite, terrasse gauche, fond, allée du sauna
def pan_lanterne(e): return LANTERNES[e.run_i % 4]
def pan_spirale(e): return .2 + .22 * math.sin(e.run_i * 2.2)    # boules en spirale autour du petit sapin (à droite)
def pan_balayage(e): return -.45 + .9 * e.run_p if e.run_n > 1 else 0.0   # série qui balaie la galerie de gauche à droite
def pan_alterne(e): return .3 if e.k % 2 == 0 else -.3                   # w1 / w2, lanterne droite / gauche…
def pan_helice(e): return .6 * math.sin(2 * math.pi * 3 * e.run_p) if e.run_n > 1 else 0.0

def S(fn, bus="coup", db=-12.0, pan=0.0, spread=.12, rev=.05, side=True, dbf=None):
    """entrée du registre : recette, bus (coup / lit / amb), niveau en dB sous le héros, panoramique (nombre ou fonction
    de l'événement), dispersion aléatoire du panoramique, départ réverbération, side = pilote le ducking des lits,
    dbf = correction de niveau (dB) propre à l'événement (fonction de e)"""
    return {"fn": fn, "bus": bus, "db": db, "pan": pan, "spread": spread, "rev": rev, "side": side, "dbf": dbf}

# ---------------------------------------------------------------- recettes de l'épisode 2 (gardées en secours)
# Un module qui émettrait un nom de l'épisode 2 est joué avec la recette d'origine (au plus à −6 dB) et signalé.
SONS_EP2 = {
    "casse": S(r_casse, db=-4.5, pan=.1, rev=.08), "bloup": S(r_bloup, db=-9.5, spread=.2, rev=.04),
    "plongeoir": S(r_plongeoir, db=-7.5, pan=.25, rev=.06), "grince_panneau": S(r_grince_panneau, db=-11.5, pan=.3, rev=.08),
    "plic": S(r_plic, db=-15, spread=.35, rev=.06), "bache": S(r_bache, db=-6, rev=.05),
    "sortie_eau": S(r_sortie_eau, db=-10, spread=.3, rev=.04), "caddie": S(r_caddie, db=-9, pan=.2, rev=.08),
    "chaine": S(r_chaine, db=-9.5, rev=.05), "bonde": S(r_bonde, db=-4, rev=.06),
    "tourbillon": S(r_tourbillon, "lit", db=-15, rev=.03), "slurp": S(r_slurp, db=-9, rev=.03),
    "raclette": S(r_raclette, db=-8.5, spread=.25, rev=.03), "siphon": S(r_siphon, db=-8.5, rev=.04),
    "deboulonnage": S(r_deboulonnage, db=-9.5, pan=.25, rev=.06), "clang": S(r_clang, db=-7, pan=.2, rev=.12),
    "grillage": S(r_grillage, db=-8.5, rev=.08),
    "grattoir": S(r_grattoir, db=-9, spread=.08, rev=.03), "pele": S(r_pele, db=-8.5, spread=.15, rev=.03),
    "burin": S(r_burin, db=-8, spread=.15, rev=.05), "tesson": S(r_tesson, db=-10.5, spread=.25, rev=.05),
    "enduit": S(r_enduit, db=-10, spread=.1, rev=.03),
    "carreau": S(r_carreau, db=-8.5, spread=0, rev=.05), "clic": S(r_clic, db=-11, pan=pan_perimetre, spread=.03, rev=.05),
    "joint": S(r_joint, db=-10, spread=.2, rev=.03), "eponge": S(r_eponge, db=-10, spread=.2, rev=.03),
    "essorage": S(r_essorage, db=-9.5, pan=.3, rev=.04), "couic": S(r_couic, db=-11.5, pan=-.25, rev=.04),
    "ting": S(r_ting, db=-13, spread=.2, rev=.1),
    "feuilles": S(r_feuilles, db=-9.5, pan=-.3, rev=.03), "souffle": S(r_souffle, db=-8.5, spread=0, rev=.04),
    "beton": S(r_beton, db=-6.5, spread=.35, rev=.06), "dalle": S(r_dalle, db=-9.5, pan=pan_perimetre, spread=.04, rev=.06),
    "echelle": S(r_echelle, db=-8, pan=.2, rev=.1), "galets": S(r_galets, "lit", db=-14, pan=.15, spread=0, rev=.03),
    "robinet": S(r_robinet, db=-8.5, pan=-.2, rev=.08), "remplissage": S(r_remplissage, "lit", db=-13, spread=0, rev=.04),
    "clapotis": S(r_clapotis, db=-12, spread=.3, rev=.05),
    "douve": S(r_douve, db=-9, pan=pan_douve, spread=0, rev=.06), "cle": S(r_cle, db=-6, spread=0, rev=.12),
    "vitre": S(r_vitre, db=-9.5, rev=.08), "scotch": S(r_scotch, db=-8.5, rev=.03),
    "ponceuse": S(r_ponceuse, "lit", db=-14, rev=.02), "huile": S(r_huile, db=-12.5, spread=.2, rev=.02),
    "fonte": S(r_fonte, db=-6, spread=0, rev=.12), "tuyau_cuivre": S(r_tuyau_cuivre, db=-9.5, spread=.15, rev=.08),
    "hache": S(r_hache, db=-6, rev=.08), "buche": S(r_buche, db=-8, spread=.1, rev=.06),
    "porte_fonte": S(r_porte_fonte, db=-7.5, rev=.1), "allumette": S(r_allumette, db=-10, rev=.04),
    "vapeur": S(r_vapeur, db=-7, rev=.06),
    "serviette": S(r_serviette, db=-13.5, pan=-.2, rev=.03), "boule": S(r_boule, db=-13.5, pan=pan_spirale, spread=0, rev=.1),
    "clips": S(r_clips, db=-12.5, spread=0, rev=.05),
    "carillon": S(r_carillon, db=-12, pan=.3, spread=.05, rev=.3, side=False),
    "projecteur": S(r_projecteur, db=-8.5, rev=.08, side=False), "meche": S(r_meche, db=-17, pan=pan_lanterne, spread=.05, rev=.04),
    "guirlande": S(r_guirlande, db=-12.5, spread=0, rev=.08),
    "bulles_on": S(r_bulles, "lit", db=-21, spread=0, rev=.03), "neige_vague": S(r_neige_vague, db=-10, spread=0, rev=.15, side=False),
    "flump": S(r_flump, db=-12.5, spread=.45, rev=.06), "pouic": S(r_pouic, db=-12.5, pan=.15, rev=.04),
    "corbeau": S(r_corbeau, "amb", db=-18, pan=.4, spread=.1, rev=.4), "rouge_gorge": S(r_rouge_gorge, "amb", db=-24, spread=.7, rev=.3),
    "hibou": S(r_hibou, "amb", db=-22, pan=-.5, spread=.1, rev=.5),
}
for _s in SONS_EP2.values(): _s["db"] = min(_s["db"], -6.0)

# ---------------------------------------------------------------- épisode 3 : noms du brief (ep3/BRIEF.md)
def dbf_serie(e):
    """une série monte jusqu'au dernier coup (seulement si le module ne règle pas v lui-même)"""
    return -1.5 * (1 - e.run_p) if (e.run_n > 1 and e.v == 1.0) else 0.0
def dbf_clip(e): return -4.0 if (e.n is None and e.run_n > 2) else 0.0
SONS_EP3 = {
    # m1 : la ruine
    "pierre_chute": S(r_pierre_chute, db=-3.5, pan=-.1, spread=0, rev=.08),
    "vague_choc": S(r_vague_choc, db=-6, spread=0, rev=.06),
    "pied_de_biche": S(r_pied_de_biche, db=-10, spread=.2, rev=.06),
    "planche_chute": S(r_planche_chute, db=-10, spread=.3, rev=.06),
    "craque": S(r_craque, db=-9.5, spread=.2, rev=.06),
    "barque_racle": S(r_barque_racle, db=-10, pan=.35, rev=.05),
    "plouf": S(r_plouf3, db=-8, pan=.3, rev=.06),
    "bulles": S(r_bulles3, db=-12.5, pan=.3, spread=.1, rev=.05),
    "envol": S(r_envol, db=-16, spread=.4, rev=.05, side=False),
    "pierre": S(r_pierre3, db=-11.5, spread=.35, rev=.06),
    "mortier": S(r_mortier, db=-16.5, spread=.35, rev=.03),
    "truelle": S(r_truelle, db=-11, spread=.2, rev=.04),
    "toc": S(r_toc, db=-10, spread=.2, rev=.05),
    # m2 : la façade
    "brosse": S(r_brosse, "lit", db=-14, rev=.02),
    "mousse": S(r_mousse, db=-11.5, spread=.3, rev=.03),
    "gachette": S(r_gachette, db=-13, spread=.1, rev=.03),
    "pistolet": S(r_pistolet, "lit", db=-15.5, rev=.03),
    "scotch_pose": S(r_scotch_pose, db=-11, spread=.25, rev=.03),
    "bombe_secoue": S(r_bombe_secoue, db=-9.5, spread=0, rev=.04),
    "bombe": S(r_bombe, "lit", db=-15, spread=.15, rev=.03),
    "scotch_arrache": S(r_scotch_arrache, db=-1.5, spread=0, rev=.04, dbf=dbf_serie),
    "eclat": S(r_eclat, db=-14, spread=.4, rev=.04),
    # m3 : la lanterne
    "console": S(r_console, db=-9.5, spread=.35, rev=.08),
    "plancher_fer": S(r_plancher_fer, db=-5.5, spread=0, rev=.1),
    "barreau": S(r_barreau, db=-12.5, pan=pan_balayage, spread=.03, rev=.1),
    "rampe": S(r_rampe, db=-9, spread=0, rev=.15, side=False),
    "soudure": S(r_soudure, db=-10, spread=.2, rev=.05),
    "tole": S(r_tole, db=-8.5, spread=.2, rev=.1),
    "montant": S(r_montant, db=-12.5, pan=pan_balayage, spread=.05, rev=.08),
    "lentille": S(r_lentille, db=-12.5, pan=pan_balayage, spread=.05, rev=.15, side=False),
    "clignote": S(r_clignote, db=-15, spread=.3, rev=.08),
    "vitre_note": S(r_vitre_note, db=-11.5, pan=pan_balayage, spread=.05, rev=.1),
    "mastic": S(r_mastic, db=-17, pan=pan_balayage, spread=.05, rev=.03),
    "polisseuse": S(r_polisseuse, "lit", db=-15, pan=-.15, rev=.03),
    "brillance": S(r_brillance, db=-14.5, spread=.4, rev=.15, side=False),
    "potence": S(r_potence, db=-8, pan=-.25, rev=.1),
    "corde": S(r_corde, db=-11, pan=-.2, rev=.05),
    "cliquet": S(r_treuil, db=-10, pan=-.25, rev=.05),
    "grince": S(r_grince, db=-12, pan=-.2, rev=.08),
    "dome_bong": S(r_dome_bong, db=0.0, spread=0, rev=.15),
    "girouette": S(r_girouette, db=-12, pan=.1, rev=.1),
    "girouette_grince": S(r_girouette_grince, db=-16, pan=.1, rev=.15),
    # m4 : les finitions
    "fenetre": S(r_fenetre, db=-10, pan=pan_alterne, spread=.1, rev=.06),
    "charniere": S(r_charniere, db=-13, rev=.05),
    "porte": S(r_porte, db=-6.5, spread=0, rev=.08),
    "loquet": S(r_loquet, db=-10, rev=.06),
    "poignee": S(r_poignee, db=-13.5, rev=.05),
    "marche": S(r_marche, db=-8.5, spread=.15, rev=.06),
    "lanterne": S(r_lanterne, db=-11, pan=pan_alterne, spread=.05, rev=.06),
    "poele": S(r_poele, db=-9.5, pan=-.4, rev=.1),
    "poutre": S(r_poutre, db=-6.5, pan=.3, rev=.08),
    "guirlande_pose": S(r_guirlande_pose, db=-11.5, pan=pan_helice, spread=0, rev=.05, dbf=dbf_clip),
    "couronne": S(r_couronne, db=-12, rev=.08),
    "petit_plouf": S(r_petit_plouf, db=-8.5, pan=.45, rev=.05),
    "pop": S(r_pop, db=-14.5, pan=pan_spirale, spread=0, rev=.05),
    "etoile": S(r_etoile, db=-12.5, pan=.25, rev=.12, side=False),
    "neige_pose": S(r_neige_pose, db=-14, spread=.45, rev=.05),
    # m5 : la nuit
    "poele_allume": S(r_poele_allume, db=-9, pan=-.35, rev=.06),
    "feu_on": S(r_feu3, "lit", db=-25, pan=-.3, spread=0, rev=.04),
    "glace": S(r_glace, db=-13.5, spread=.4, rev=.15),
    "disjoncteur": S(r_disjoncteur, db=-6, spread=0, rev=.08),
    "bourdon": S(r_bourdon, "lit", db=-31, spread=0, rev=0.0),
    "corne_brume": S(r_corne_brume, db=-6, spread=0, rev=.1),
    "faisceau": S(r_faisceau, db=-12, spread=0, rev=.1, side=False),
    "fenetre_allume": S(r_fenetre_allume, db=-13.5, pan=pan_alterne, spread=.05, rev=.1, side=False),
    "interrupteur": S(r_interrupteur, db=-11, pan=-.2, rev=.06),
    "guirlande_allume": S(r_guirlande_allume, db=-12, spread=0, rev=.1, side=False),
    "barque_lanterne": S(r_barque_lanterne, db=-15, pan=.45, rev=.06),
    # ambiance, aussi disponible en événement
    "goeland": S(r_goeland, "amb", db=-19, pan=.4, spread=.3, rev=.3),
}
for _s in SONS_EP3.values(): _s["db"] = min(_s["db"], -6.0)   # en secours seulement : jamais au niveau du héros

# ---------------------------------------------------------------- épisode 5 : noms du brief (ep5/BRIEF.md)
def pan_lampe(e): return (.35, .5, -.35, -.5)[e.k % 4]   # m4 plante LAMPS dans l'ordre 1, 3, 0, 2 (droite puis gauche)
def pan_lampe_on(e): return (.35, .5, -.5, -.6)[e.k % 4]  # allumage (m5, dans l'ordre des instants) : LAMPS 3, 1, 0, 2
                                                         # = avant droite, arrière droite, arrière gauche, avant gauche (hors champ)
def pan_colonne(e): return (.2, -.2, .45, -.45)[e.k % 4]   # colonnes de l'avant : 0 (avant droite), 7 (avant gauche), 1…
SONS_EP5 = {
    # m1 : la ruine (0 -> 11)
    "girouette_tombe": S(r_girouette_tombe, db=-11, pan=.05, spread=0, rev=.1),
    "glisse_toit": S(r_glisse_toit, db=-12, spread=0, rev=.08),
    "clang": S(r_clang5, db=0.0, pan=.12, spread=0, rev=.12),
    "ardoises": S(r_ardoises, db=-8.5, spread=0, rev=.08),
    "ardoise_casse": S(r_ardoise_casse, db=-10.5, spread=.4, rev=.07),
    "pelle": S(r_pelle, db=-10, pan=-.1, spread=.25, rev=.04),
    "boue": S(r_boue, db=-9, pan=-.1, spread=.25, rev=.04),
    "brouette": S(r_brouette, db=-10, pan=-.35, spread=.1, rev=.05),
    "velo": S(r_velo, db=-8.5, pan=-.45, spread=.1, rev=.08),
    "pneu": S(r_pneu, db=-9.5, pan=-.45, spread=.1, rev=.06),
    "canettes": S(r_canettes, db=-11, pan=-.4, spread=0, rev=.06),
    "bois": S(r_bois, db=-9.5, pan=-.45, spread=.1, rev=.06),
    "benne": S(r_benne, db=-9, pan=-.5, spread=.05, rev=.1),
    "karcher": S(r_karcher, "lit", db=-15, spread=0, rev=.03),
    "goutte": S(r_goutte, db=-15.5, spread=.35, rev=.06),
    "benne_part": S(r_benne_part, db=-9.5, spread=0, rev=.08),
    "toc": S(r_toc, db=-11, spread=.2, rev=.05),
    # m2 : le kiosque (11 -> 23)
    "sablage": S(r_sablage, "lit", db=-15.5, spread=0, rev=.03),
    "poussiere": S(r_poussiere, db=-16, spread=.4, rev=.05, side=False),
    "clac": S(r_clac, db=-9, spread=.3, rev=.08),
    "ardoise_pose": S(r_ardoise_pose, db=-10, spread=0, rev=.06, dbf=dbf_serie),
    "zinc": S(r_zinc, db=-11, spread=.4, rev=.08),
    "coulee": S(r_coulee, "lit", db=-14, pan=pan_colonne, spread=.05, rev=.04),
    "dorure": S(r_dorure, db=-14.5, spread=.3, rev=.06, side=False),
    "brillance": S(r_brillance5, db=-14, spread=.3, rev=.15, side=False),
    "epi": S(r_epi, db=-11.5, spread=0, rev=.12),
    "girouette": S(r_girouette5, db=-12, spread=0, rev=.12),
    # m3 : la glace (23 -> 35)
    "bache": S(r_bache5, db=-8.5, spread=0, rev=.05),
    "tuyau": S(r_tuyau, db=-10.5, pan=-.25, spread=.1, rev=.06),
    "remplissage": S(r_remplissage5, "lit", db=-13.5, spread=0, rev=.04),
    "gel": S(r_gel, db=-12, spread=0, rev=.1, side=False),
    "craque_glace": S(r_craque_glace, db=-7.5, spread=0, rev=.12),
    "surfaceuse": S(r_surfaceuse, "lit", db=-9.5, spread=0, rev=.03),
    # m4 : Noël (35 -> 45)
    "planche": S(r_planche, db=-10.5, pan=pan_balayage, spread=.05, rev=.06),
    "sapin": S(r_sapin, db=-11.5, spread=0, rev=.06),
    "boule": S(r_boule5, db=-13.5, pan=.35, spread=.15, rev=.1),
    "etoile": S(r_etoile5, db=-12.5, pan=.35, spread=0, rev=.12, side=False),
    "reverbere": S(r_reverbere, db=-8, pan=pan_lampe, spread=.05, rev=.1),
    "guirlande_pose": S(r_guirlande_pose, db=-12, pan=pan_helice, spread=0, rev=.05, dbf=dbf_clip),
    "banc": S(r_banc, db=-9.5, pan=-.45, spread=0, rev=.06),
    "plaid": S(r_plaid, db=-15, pan=-.45, spread=0, rev=.03),
    "patins": S(r_patins, db=-11.5, pan=-.45, spread=0, rev=.08),
    "tasse": S(r_tasse, db=-12.5, pan=-.45, spread=.1, rev=.06),
    "couronne": S(r_couronne, db=-12, spread=0, rev=.08),
    "panneau": S(r_panneau, db=-10, pan=.4, spread=0, rev=.06),
    # m5 : la nuit (45 -> 62.5)
    "interrupteur": S(r_interrupteur5, db=-8, spread=0, rev=.08),
    "reverbere_allume": S(r_reverbere_allume, db=-13.5, pan=pan_lampe_on, spread=.05, rev=.1, side=False),
    "guirlande_allume": S(r_guirlande_allume5, db=-13, spread=0, rev=.1, side=False),
    "ampoule": S(r_ampoule, db=-15.5, spread=.5, rev=.08, side=False),
    "bourdon": S(r_bourdon, "lit", db=-31, spread=0, rev=0.0),
    "patin": S(r_patin, db=-8.5, spread=0, rev=.06),
    "toupie": S(r_toupie, db=-8, spread=0, rev=.08),
    "gerbe": S(r_gerbe, db=-10, spread=0, rev=.08),
    "arret": S(r_arret, db=-6.5, spread=0, rev=.08),
    "neige_pose": S(r_neige_pose, db=-14, spread=.45, rev=.05),
    # ambiance (META.amb), aussi disponible en événement
    "corbeaux": S(r_corbeaux5, "amb", db=-19, pan=-.4, spread=.3, rev=.45),
    "oiseaux": S(r_oiseaux, "amb", db=-23, pan=.3, spread=.5, rev=.3),
    "cloches": S(r_cloches, "amb", db=-17, pan=-.25, spread=0, rev=.25),
}
# ---------------------------------------------------------------- épisode 6 : noms du brief (ep6/BRIEF.md)
SONS_EP6 = {
    # m1 : la ruine (0 -> 11)
    "aile_craque": S(r_aile_craque, db=-10.5, pan=.2, spread=0, rev=.08),
    "fracas": S(r_fracas, db=0.0, pan=.25, spread=0, rev=.12),
    "bardeaux": S(r_bardeaux, db=-8.5, spread=0, rev=.08),
    "bardeau_tombe": S(r_bardeau_tombe, db=-11.5, spread=.4, rev=.06),
    "moyeu_tombe": S(r_moyeu_tombe, db=-8, pan=.05, spread=.1, rev=.1),
    "lierre": S(r_lierre, db=-9.5, pan=-.2, spread=.15, rev=.05),
    "planches": S(r_planches, db=-10, spread=.25, rev=.06),
    "vitre_casse": S(r_vitre_casse, db=-10.5, spread=.3, rev=.08),
    "bois": S(r_bois, db=-9.5, pan=-.45, spread=.1, rev=.06),
    "sac": S(r_sac, db=-11, pan=-.4, spread=.1, rev=.05),
    "ferraille": S(r_ferraille, db=-10.5, pan=-.45, spread=.1, rev=.08),
    "benne": S(r_benne6, db=-9.5, pan=-.5, spread=.05, rev=.1),
    "karcher": S(r_karcher6, "lit", db=-15, spread=0, rev=.03),
    "goutte": S(r_goutte6, db=-15.5, spread=.35, rev=.06),
    "benne_part": S(r_benne_part6, db=-9.5, spread=0, rev=.08),
    "toc": S(r_toc, db=-11, spread=.2, rev=.05),
    # m2 : la tour (11 -> 21.6)
    "taloche": S(r_taloche, "lit", db=-14, spread=0, rev=.03),
    "enduit": S(r_enduit6, db=-13, spread=.3, rev=.04),
    "bardeau_pose": S(r_bardeau_pose, db=-10, spread=0, rev=.06, dbf=dbf_serie),
    "epi": S(r_epi, db=-11.5, spread=0, rev=.12),
    "pierre_pose": S(r_pierre_pose, db=-10, spread=.15, rev=.06),
    "porte": S(r_porte6, db=-7.5, spread=0, rev=.08),
    "cadre": S(r_cadre, db=-11, pan=pan_fenetre, spread=.05, rev=.06),
    "vitre": S(r_vitre6, db=-12.5, pan=pan_fenetre, spread=.05, rev=.1),
    "volet": S(r_volet, db=-10, pan=pan_volet, spread=.03, rev=.08),
    "clac": S(r_clac6, db=-10.5, spread=.3, rev=.06),
    # m3 : les ailes (21.6 -> 35)
    "arbre": S(r_arbre, db=-10, spread=0, rev=.08),
    "moyeu": S(r_moyeu, db=-7, spread=0, rev=.12),
    "aile_pose": S(r_aile_pose, db=-8.5, spread=.1, rev=.1),
    "cliquet": S(r_cliquet6, db=-11, spread=0, rev=.06),
    "barreau": S(r_barreau6, db=-13, spread=.45, rev=.06),
    "toile": S(r_toile, db=-14.5, spread=.4, rev=.04),
    "toile_claque": S(r_toile_claque, db=-10, spread=.4, rev=.06),
    "frein": S(r_frein, db=-8, spread=0, rev=.1),
    "ailes_tournent": S(r_ailes_tournent, "lit", db=-16.8, spread=0, rev=.04),
    "rafale": S(r_rafale6, db=-12, spread=0, rev=.06, side=False),
    # m4 : le jardin (35 -> 46.6)
    "dalle": S(r_dalle6, db=-9.5, spread=.05, rev=.06),
    "piquet": S(r_piquet, db=-10.5, pan=pan_cloture, spread=.03, rev=.06),
    "lisse": S(r_lisse, db=-11, spread=.35, rev=.06),
    "meule": S(r_meule, db=-9, spread=0, rev=.06),
    "meule_pose": S(r_meule_pose, db=-5.5, pan=.35, spread=0, rev=.1),
    "banc": S(r_banc6, db=-9.5, pan=.35, spread=0, rev=.06),
    "guirlande_pose": S(r_guirlande_pose, db=-12, pan=pan_helice, spread=0, rev=.05, dbf=dbf_clip),
    "buches": S(r_buches, db=-9.5, pan=-.45, spread=.05, rev=.06),
    "couronne": S(r_couronne, db=-12, spread=0, rev=.08),
    "lanterne": S(r_lanterne6, db=-11, pan=.2, spread=0, rev=.08),
    "tasse": S(r_tasse6, db=-12.5, pan=.35, spread=.08, rev=.06),
    # m5 : la nuit (45 -> 62.5)
    "neige_pose": S(r_neige_pose, db=-14, spread=.45, rev=.05),
    "interrupteur": S(r_interrupteur5, db=-8, spread=0, rev=.08),
    "fenetre_allume": S(r_fenetre_allume, db=-13.5, pan=pan_fenetre, spread=.03, rev=.1, side=False),
    "lanterne_allume": S(r_lanterne_allume, db=-13, pan=.2, spread=0, rev=.08, side=False),
    "guirlande_allume": S(r_guirlande_allume5, db=-13, spread=0, rev=.1, side=False),
    "ailes_allume": S(r_ailes_allume, db=-9.5, spread=0, rev=.12, side=False),
    "ampoule": S(r_ampoule, db=-15.5, spread=.5, rev=.08, side=False),
    "bourdon": S(r_bourdon, "lit", db=-31, spread=0, rev=0.0),
    "poudre": S(r_poudre, db=-11, spread=0, rev=.12, side=False),
    # ambiance (META.amb), aussi disponible en événement
    "corbeaux": S(r_corbeaux5, "amb", db=-19, pan=-.4, spread=.3, rev=.45),
    "oiseaux": S(r_oiseaux, "amb", db=-23, pan=.3, spread=.5, rev=.3),
    "chouette": S(r_chouette, "amb", db=-19, pan=-.3, spread=0, rev=.3),
}
SONS = {**SONS_EP2, **SONS_EP3, **SONS_EP5, **SONS_EP6}
SONS["vent"] = S(r_rafale5, "amb", db=-16, spread=0, rev=.1)   # 'vent' est une courbe d'ambiance ; en événement : une rafale
AMB = {"corbeaux", "oiseaux", "cloches", "chouette", "vent"}
BRIEF = set(SONS_EP6) - AMB | {"neige"}                  # les noms autorisés du brief (m1 à m5)
ALIAS = {"pierres": "pierre", "feu": "feu_on", "glacons": "glace", "stalactite": "glace", "stalactites": "glace",
         "clochette": "couronne", "grelot": "couronne", "crunch": "flump", "goelands": "goeland", "mouette": "goeland",
         "gull": "goeland", "gulls": "goeland", "bong": "dome_bong", "metal_creak": "grince", "guirlande": "guirlande_allume",
         "boules": "boule", "treuil": "cliquet", "hum": "bourdon", "flocons": "neige", "snow": "neige",
         "corbeau": "corbeaux", "crows": "corbeaux", "oiseau": "oiseaux", "birds": "oiseaux", "cloche": "cloches",
         "bells": "cloches",
         # épisode 5 : variantes plausibles des noms du brief
         "girouette_chute": "girouette_tombe", "girouette_vieille": "girouette_tombe", "chute_girouette": "girouette_tombe",
         "glisse": "glisse_toit", "ardoise": "ardoise_pose", "ardoise_chute": "ardoise_casse", "ardoises_casse": "ardoise_casse",
         "couverture": "ardoises", "pelletee": "pelle", "splorch": "boue", "brouette_vide": "brouette", "bicyclette": "velo",
         "pneus": "pneu", "canette": "canettes", "cageot": "bois", "banc_casse": "bois", "haute_pression": "karcher",
         "jet": "karcher", "nettoyeur": "karcher", "gouttes": "goutte", "plic": "goutte", "depart": "benne_part",
         "sableuse": "sablage", "sable": "sablage", "garde_corps": "clac", "travee": "clac", "ecaille": "ardoise_pose",
         "ecailles": "ardoise_pose", "peinture": "coulee", "or": "dorure", "feuille_or": "dorure",
         "eau": "remplissage", "givre": "gel", "craquement": "craque_glace", "glace_craque": "craque_glace",
         "plancher": "planche", "boule_noel": "boule", "lampadaire": "reverbere", "reverberes": "reverbere",
         "guirlandes": "guirlande_pose", "lampe": "reverbere_allume", "allumage": "interrupteur", "bulbe": "ampoule",
         "patinage": "patin", "glisse_patin": "patin", "pirouette": "toupie", "spin": "toupie", "glace_pilee": "gerbe",
         "stop": "arret", "freinage": "arret", "neige_tombe": "neige", "wind": "vent",
         # épisode 6 : variantes plausibles des noms du brief
         "bourrasque": "rafale", "coup_de_vent": "rafale", "aile_casse": "aile_craque", "aile_cassee": "aile_craque",
         "craquement_aile": "aile_craque", "crash": "fracas", "aile_tombe": "fracas", "chute_aile": "fracas",
         "aile_chute": "fracas", "couverture": "bardeaux", "vieux_bardeaux": "bardeaux", "bardeau": "bardeau_pose",
         "bardeaux_pose": "bardeau_pose", "bardeaux_tombe": "bardeau_tombe", "moyeu_chute": "moyeu_tombe",
         "vieux_moyeu": "moyeu_tombe", "lierre_arrache": "lierre", "ivy": "lierre", "planche_porte": "planches",
         "clous": "planches", "verre_casse": "vitre_casse", "vitres_casse": "vitre_casse", "farine": "sac",
         "sacs": "sac", "seau": "ferraille", "roue": "ferraille", "chaux": "taloche", "lissage": "taloche",
         "plof": "enduit", "epi_pose": "epi", "claveau": "pierre_pose", "claveaux": "pierre_pose",
         "encadrement": "pierre_pose", "gond": "porte", "porte_chene": "porte", "cadres": "cadre", "vitres": "vitre",
         "volets": "volet", "arbre_moteur": "arbre", "rochet": "cliquet", "croix": "cliquet", "treillis": "barreau",
         "barreaux": "barreau", "voile": "toile", "toiles": "toile", "toile_tend": "toile_claque",
         "ailes": "ailes_tournent", "rotation": "ailes_tournent", "moulin": "ailes_tournent", "dalles": "dalle",
         "piquets": "piquet", "cloture": "piquet", "lisses": "lisse", "meule_roule": "meule", "table": "meule_pose",
         "buche": "buches", "bûches": "buches", "tasses": "tasse", "lanterne_on": "lanterne_allume",
         "fenetres_allume": "fenetre_allume", "ailes_on": "ailes_allume", "ailes_illumine": "ailes_allume",
         "illumination": "ailes_allume", "chenillard": "guirlande_allume", "poudre_neige": "poudre",
         "scintillement": "poudre", "hululement": "chouette", "hibou": "chouette", "owl": "chouette"}
SILENCE = {"coupe"}                                       # changement de plan : rien à jouer
TO_END = {"feu_on", "bulles_on", "bourdon", "ailes_tournent"}   # lits qui durent jusqu'à la fin
SPECIAL = {"neige"}                                       # traité avec l'ambiance
# nom inconnu : s'il contient un de ces mots, il est joué 3 dB plus bas avec la recette indiquée (sinon : signalé, muet)
FALLBACK = (("fracas", "fracas"), ("craqu", "aile_craque"), ("bardeau", "bardeau_pose"), ("ampoule", "ampoule"),
            ("allum", "ampoule"), ("lumi", "ampoule"), ("guirland", "guirlande_pose"), ("vitre", "vitre"), ("verre", "vitre"),
            ("dalle", "dalle"), ("pierre", "pierre_pose"), ("meule", "meule_pose"), ("buche", "buches"),
            ("planche", "toc"), ("bois", "toc"), ("ferr", "ferraille"), ("metal", "ferraille"), ("neige", "neige_pose"),
            ("vent", "rafale"), ("souffle", "rafale"), ("eau", "goutte"), ("toile", "toile_claque"), ("aile", "aile_pose"),
            ("porte", "porte"), ("volet", "volet"), ("tombe", "bardeau_tombe"), ("chute", "bardeau_tombe"),
            ("clou", "toc"), ("pose", "toc"))
def fallback(s):
    s = s.lower()
    for k, v in FALLBACK:
        if k in s and v in SONS: return v
    return None

# ================================================================= mesure de niveau (BS.1770)
KB1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]; KA1 = [1.0, -1.69065929318241, 0.73248077421585]
KB2 = [1.0, -2.0, 1.0]; KA2 = [1.0, -1.99004745483398, 0.99007225036621]
def kpow(x):
    """puissance K pondérée par échantillon (somme des canaux en stéréo)"""
    y = lfilter(KB2, KA2, lfilter(KB1, KA1, x, axis=-1), axis=-1) ** 2
    return y if y.ndim == 1 else y.sum(axis=0)
def punch(x, win=.1):
    """niveau d'un coup : racine du maximum de la puissance K moyennée sur 100 ms"""
    p = kpow(x); w = N(win)
    if len(p) < w: p = np.pad(p, (0, w - len(p)))
    return math.sqrt(uniform_filter1d(p, w, mode="constant").max() + 1e-24)
def krms(x, a=.1, b=.9):
    """niveau d'un son continu : RMS K pondérée sur sa partie centrale"""
    p = kpow(x); i0 = int(len(p) * a); i1 = max(i0 + 1, int(len(p) * b))
    return math.sqrt(p[i0:i1].mean() + 1e-24)
def db(x): return 10 ** (x / 20)

# ================================================================= événements
class Ev:
    __slots__ = ("t", "s", "v", "d", "f", "n", "run_i", "run_n", "run_p", "gap", "k")
def num(x, lo, hi, default=None):
    try:
        x = float(x)
        return min(hi, max(lo, x)) if math.isfinite(x) else default
    except (TypeError, ValueError):
        return default
ONOFF = Counter()                                         # paires 'x_on' / 'x_off' reconnues
SANS_T = Counter()                                        # événements sans instant valide (t absent, null, NaN) : ignorés
FALLEN = Counter()                                        # noms inconnus joués avec une recette de repli
def pair_on_off(evs):
    """style du storyboard : 'x_on' … 'x_off' -> un seul 'x' de durée d (si d manque) ; un 'x_off' isolé est ignoré"""
    out, opened = [], {}
    for e in evs:
        s = e.s
        if s in SONS or s in ALIAS or not (s.endswith("_on") or s.endswith("_off")): out.append(e); continue
        base = s[:-3] if s.endswith("_on") else s[:-4]; base = ALIAS.get(base, base)
        if base not in SONS: out.append(e); continue                   # inconnu : sera signalé tel quel
        if s.endswith("_on"):
            ONOFF[f"{s}->{base}"] += 1; e.s = base; out.append(e); opened.setdefault(base, []).append(e)
        else:
            ONOFF[f"{s} (fin)"] += 1; lst = opened.get(base)
            if lst:
                o = lst.pop(0)
                if o.d is None: o.d = max(.05, e.t - o.t)
    return out
def prepare(raw, dur):
    """champs nettoyés (jamais d'exception), tri, séries rapprochées (run_*) et écart au même son suivant (gap)"""
    evs = []
    for r in raw if isinstance(raw, list) else []:
        if not isinstance(r, dict): continue
        t = num(r.get("t"), -1e9, 1e9)
        if t is None: SANS_T[str(r.get("s", "?")).strip()] += 1; continue
        if t >= dur or t < -1: continue
        e = Ev(); e.t = max(0.0, t); e.s = str(r.get("s", "?")).strip()
        e.v = num(r.get("v"), 0, 4, 1.0); e.d = num(r.get("d"), .05, 600); e.f = num(r.get("f"), 20, 18000)
        n = num(r.get("n"), 1, 64); e.n = int(round(n)) if n else None
        evs.append(e)
    evs.sort(key=lambda e: e.t)
    evs = pair_on_off(evs)
    if not evs: return evs
    by = {}
    for e in evs: by.setdefault(e.s, []).append(e)
    for lst in by.values():
        runs, cur = [], [lst[0]]
        for a, b in zip(lst, lst[1:]):
            a.gap = b.t - a.t
            if b.t - a.t <= .45: cur.append(b)
            else: runs.append(cur); cur = [b]
        lst[-1].gap = None; runs.append(cur)
        for run in runs:
            for i, e in enumerate(run): e.run_i, e.run_n, e.run_p = i, len(run), i / (len(run) - 1) if len(run) > 1 else 0.0
        for k, e in enumerate(lst): e.k = k
    return evs

def curve(keys, t):
    try:
        k = np.array(keys, float)
        return np.interp(t, k[:, 0], k[:, 1]) if k.ndim == 2 and len(k) else np.zeros_like(t)
    except (TypeError, ValueError):
        return np.zeros_like(t)

def make_ir(rt=.45, d=.7):
    """réverbération courte de cour extérieure : quelques réflexions précoces, queue de bruit qui s'assombrit"""
    reseed("ir"); t = tt(d); ir = np.zeros((2, len(t)))
    for c in range(2):
        ir[c] = lp(noise(d), 1500) * np.exp(-t * 6.9 / rt) + .6 * hp(noise(d), 1500) * np.exp(-t * 6.9 / (rt * .55))
        ir[c, :N(.008)] = 0
        for k in range(6): ir[c, N(U(.006, .04))] += U(.2, .5) * (1 if RNG.uniform() < .5 else -1)
    return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True))

def follower(p, att, rel, blk):
    """suiveur de niveau en dB (attaque / relâche) sur des blocs de blk échantillons"""
    nb = len(p) // blk + 1; p = np.pad(p, (0, nb * blk - len(p)))
    lev = 10 * np.log10(p.reshape(nb, blk).mean(axis=1) + 1e-12)
    aa, ar = math.exp(-blk / SR / att), math.exp(-blk / SR / rel); out = np.empty(nb); e = -120.0
    for i, x in enumerate(lev):
        c = aa if x > e else ar; e = c * e + (1 - c) * x; out[i] = e
    return out
def duck_gain(side, n, depth, lo=-30.0, hi=-12.0, att=.005, rel=.25):
    """gain de ducking (−depth dB au plus) d'après le niveau K pondéré du bus des coups (blocs de 10 ms) :
    rien sous lo dB, −depth au-dessus de hi dB (dB sous le punch du héros)"""
    blk = N(.01); lev = follower(kpow(side), att, rel, blk)
    g = db(-depth * sstep((lev - lo) / (hi - lo)))
    return np.interp(np.arange(n), np.arange(len(g)) * blk + blk / 2, g)

def soft_limit(x, knee=.85, look=.0025, rel=.08):
    """limiteur doux à anticipation (crête stéréo liée) : rien sous knee, sortie bornée à 1"""
    a = np.abs(x).max(axis=0); tgt = np.ones_like(a); m = a > knee
    tgt[m] = (knee + (1 - knee) * np.tanh((a[m] - knee) / (1 - knee))) / a[m]
    if not m.any(): return x
    w = N(look); g = minimum_filter1d(tgt, 2 * w + 1, mode="nearest"); g = uniform_filter1d(g, 2 * w + 1, mode="nearest")
    blk = 48; nb = len(g) // blk + 1; gp = np.pad(g, (0, nb * blk - len(g)), constant_values=1).reshape(nb, blk).min(axis=1)
    k = math.exp(-blk / SR / rel); h = np.empty(nb); v = 1.0
    for i, x_ in enumerate(gp): v = x_ if x_ < v else x_ + (v - x_) * k; h[i] = v
    g = np.minimum(g, np.interp(np.arange(len(g)), np.arange(nb) * blk + blk / 2, h))
    return x * g

# ================================================================= crêtes
CREST_MAX = 15.0        # crête d'un son au plus 15 dB au-dessus de son niveau (punch, ou RMS pour un lit)
HERO = "fracas"         # l'accroche (0.95), le coup le plus fort de la vidéo : sa crête sert de plafond à tout le reste
CREST_HERO = 6.0        # crête de 'clang' au plus 6 dB au-dessus de son punch
UNDER_HERO = {}         # épisode 6 : pas de second héros de crête ('ailes_tournent' est un lit)
UNDER_DEFAULT = 2.5     # tout autre son : au moins 2,5 dB sous la crête de 'clang'
MASTER_MARGIN = 1.0     # le limiteur doux du master rabote la crête de 'clang' (≈ 0,7 dB) et pas les autres :
                        # dans le mix, le plafond des autres est donc tenu 2,5 + 1 dB sous 'clang'

def crest_max(name, level_db):
    """crête permise (dB au-dessus du niveau) : 15 dB, moins pour les gros coups, pour que leur crête reste sous
    celle de 'clang' sans avoir à les raboter après coup (ce qui leur ferait perdre du punch)"""
    if name == HERO: return CREST_HERO
    return max(3.0, min(CREST_MAX, CREST_HERO - UNDER_HERO.get(name, UNDER_DEFAULT) - level_db))

def cap_peak(x, ceil, look=.001, rel=.015):
    """limiteur rapide propre à un son : rabote les quelques échantillons qui dépassent ceil, sans toucher au corps"""
    if np.abs(x).max() <= .85 * ceil: return x
    return soft_limit(x / ceil, look=look, rel=rel) * ceil

def hierarchie_mix(mix, items, n):
    """la hiérarchie des crêtes tenue dans le mix lui-même : les sons se superposent (rafales d'ardoises, patins sur
    gerbe, réverbération, ambiance) et leur somme peut dépasser 'clang'. Plafond variable dans le temps, relatif à la
    crête du mix pendant 'clang' : fenêtres de 'clang' libres, celles des sons de UNDER_HERO (aucun dans l'épisode 5)
    à leur marge, tout le reste 2,5 dB dessous (limiteur doux : seuls les échantillons au-dessus de 85 % du plafond
    bougent ; sortie = mix × gain lissé, donc pas de clic aux bords des fenêtres)"""
    ix = lambda t: min(n, max(0, int(round(t * SR))))
    win = lambda x, t0: (ix(t0), ix(t0 + x.shape[1] / SR))
    hw = []                                              # fenêtre libre = l'attaque de 'clang' seulement (de son début
    for nm, _, x, t0, _ in items:                        # à sa crête + 60 ms, 0,3 s au moins) : sa traîne est longue
        if nm == HERO:                                   # (rebonds, mottes) et les ardoises tombent dedans
            a0 = ix(t0); ip = int(np.argmax(np.abs(x).max(axis=0)))
            hw.append((a0, min(n, a0 + max(ip + N(.06), N(.3)))))
    ph = max((np.abs(mix[:, a:b]).max() for a, b in hw if b > a), default=0.0)
    pi = max((np.abs(x).max() for nm, _, x, _, _ in items if nm == HERO), default=0.0)
    if ph <= 0 or pi <= 0: return mix                    # pas de 'clang' (solo, autre scénario) : rien à tenir
    ce = np.full(n, db(-UNDER_DEFAULT - MASTER_MARGIN))
    for nm, _, x, t0, _ in items:                        # la fenêtre ne s'ouvre que de ce dont le son a besoin :
        u = UNDER_HERO.get(nm)                           # la corne (crête basse) n'offre pas sa marge aux coups voisins
        if u is not None:
            r = min(db(-u - MASTER_MARGIN), max(db(-UNDER_DEFAULT - MASTER_MARGIN), np.abs(x).max() / pi * db(.5)))
            a, b = win(x, t0); ce[a:b] = np.maximum(ce[a:b], r)
    for a, b in hw: ce[max(0, a - N(.005)):b] = 1e3
    c = ph * ce
    if (np.abs(mix).max(axis=0) <= .85 * c).all(): return mix
    return soft_limit(mix / c, look=.001, rel=.015) * c

# ================================================================= rendu
def render_event(e, name, spec, dur):
    """rend un événement : (stéréo (2, n) à son niveau final, instant de départ) ou None"""
    if e.v < 1e-3: return None                           # v = 0 : son coupé
    if name in TO_END: e.d = max(.5, dur - e.t)
    reseed(name, round(e.t, 3), e.k)
    try:
        res = spec["fn"](e); pre = 0.0
        if isinstance(res, tuple): res, pre = res
        x = np.nan_to_num(np.asarray(res, float))
    except Exception as ex:                              # un son raté ne doit jamais faire tomber le rendu
        print(f"[sfx6] erreur dans '{name}' à {e.t:.2f} s : {ex!r}", file=sys.stderr); return None
    if x.size < 8 or not np.any(x): return None
    p = spec["pan"](e) if callable(spec["pan"]) else spec["pan"]
    if x.ndim == 1:
        k = min(len(x), N(.005)); x[-k:] *= np.linspace(1, 0, k)      # fondu de sortie de 5 ms (pas de clic)
        p += spec["spread"] * (U(-1, 1) if spec["spread"] else 0)
        gl, gr = pan_gains(p); x = np.stack([x * gl, x * gr])
    else:
        k = min(x.shape[1], N(.005)); x[:, -k:] *= np.linspace(1, 0, k)
        if p: x = x * np.array(pan_gains(p))[:, None] * math.sqrt(2)
    level = krms if spec["bus"] == "lit" else punch
    target = spec["db"] + (spec["dbf"](e) if spec.get("dbf") else 0.0) + 20 * math.log10(e.v)   # dB sous le héros
    for _ in range(2): x = cap_peak(x, level(x) * db(crest_max(name, target)))   # crête bornée…
    x *= db(target) / max(level(x), 1e-9)                    # … puis mise à niveau
    return x, e.t - pre

def envv(k): return os.environ.get("SFX6_" + k) or os.environ.get("SFX5_" + k) or ""
VENT_DEF = [[0, .7], [10.6, .6], [11.6, .3], [31.0, .3], [32.2, .6], [35.0, .5], [36.5, .32], [45, .35], [50, .2],
            [63, .18]]                                                                # META.amb de scene6.js
CORBEAUX_DEF = [0.15, 2.6, 5.4, 9.1]
OISEAUX_DEF = [12.4, 15.0, 18.9, 25.6, 29.1, 36.2, 40.3]
CHOUETTE_DEF = [55.4, 60.2]
CLOCHES_DEF = []                                                                      # pas de cloches dans l'épisode 6

def render(raw, meta, out_path):
    dur = num(meta.get("dur"), 1, 3600, 62.5); n = N(dur)
    amb = meta.get("amb") or {}
    solo = {s for s in envv("SOLO").split(",") if s}
    table = bool(envv("TABLE"))
    bus = {k: np.zeros((2, n)) for k in ("coup", "doux", "lit", "amb", "rev")}   # doux : coups hors ducking
    unknown, used, aliased = Counter(), Counter(), Counter()
    neige = None                                         # (instant, durée du fondu, gain) du premier 'neige'
    items = []                                           # (nom, spec, stéréo, départ, instant)
    evs = prepare(raw, dur)
    CTX[:] = [(e.t, ALIAS.get(e.s, e.s)) for e in evs]
    for k, v in ONOFF.items(): aliased[k] += v
    ONOFF.clear()
    for e in evs:
        name = ALIAS.get(e.s, e.s)
        if name != e.s: aliased[f"{e.s}->{name}"] += 1
        if solo and name not in solo: continue
        if name in SILENCE: continue
        if name in SPECIAL:
            if neige is None: neige = (e.t, min(e.d or 2.5, 6.0), e.v)        # d = durée de la neige : fondu ≤ 6 s
            used[name] += 1; continue
        spec = SONS.get(name); fb = None
        if spec is None:
            unknown[e.s] += 1; fb = fallback(e.s)
            if unknown[e.s] == 1:
                print(f"[sfx6] attention : son inconnu '{e.s}' à {e.t:.2f} s"
                      + (f", joué comme '{fb}' (−3 dB)" if fb else " : ignoré"), file=sys.stderr)
            if fb is None: continue
            name, spec = fb, dict(SONS[fb]); spec["db"] -= 3.0; FALLEN[f"{e.s}->{fb}"] += 1
        r = render_event(e, name, spec, dur)
        if r is None: continue
        items.append((name, spec, r[0], r[1], e.t))
        if fb is None: used[name] += 1

    # ---------------------------------------------------------------- hiérarchie des crêtes
    # 'clang' garde la plus haute crête de l'épisode : le reste est raboté au moins 2,5 dB dessous.
    p_hero = max((np.abs(x).max() for nm, _, x, _, _ in items if nm == HERO), default=db(CREST_HERO))
    for i, (nm, spec, x, t0, t) in enumerate(items):
        if nm != HERO:
            items[i] = (nm, spec, cap_peak(x, p_hero * db(-UNDER_HERO.get(nm, UNDER_DEFAULT))), t0, t)
    for nm, spec, x, t0, t in items:
        b = "doux" if spec["bus"] == "coup" and not spec["side"] else spec["bus"]
        for c in range(2):
            put(bus[b][c], t0, x[c]); put(bus["rev"][c], t0, x[c], spec["rev"])
        if table:
            print(f"  {t:6.2f}  {nm:14s} punch {20 * math.log10(punch(x) + 1e-12):6.1f} dB  "
                  f"crête {20 * math.log10(np.abs(x).max() + 1e-12):6.1f} dB")

    # ---------------------------------------------------------------- ambiance
    tn = np.arange(n) / SR
    if not solo or "amb" in solo:                     # SFX6_SOLO=amb : ambiance seule
        def key(*names, default=None):
            for k in names:
                if amb.get(k) is not None: return amb[k]
            return default
        reseed("vent"); wind, gust = amb_vent5(dur); wind = voix_dip(wind, -4.0)
        wind = wind / krms(wind) * db(-17) * curve(key("vent", "wind", default=VENT_DEF), tn)   # seul lit d'ambiance
        if neige is not None:                            # neige : le monde devient feutré (fondu de d s)
            t_n, d_n, v_n = neige; m = sstep((tn - t_n) / d_n)
            wind = wind * (1 - m) + lp(wind, 1200) * db(2.0) * m          # feutré, mais pas un trou (téléphone)
            reseed("neige"); h = amb_hush(dur - t_n)
            h = h / krms(h) * db(-28) * v_n * sstep(np.arange(h.shape[1]) / SR / d_n)
            for c in range(2): put(bus["amb"][c], t_n, h[c])
        bus["amb"] += wind
        bus["rev"] += wind * .02

        def amb_call(name, t0, gain=1.0, p=None, rev=None, **kw):
            """un son d'ambiance (corbeaux, oiseaux, cloches), au niveau de la table SONS"""
            sp = SONS[name]; reseed(name, round(t0, 3)); x = np.asarray(sp["fn"](None, **kw), float)
            x = x / punch(x) * db(sp["db"]) * gain; gl, gr = pan_gains(sp["pan"] if p is None else p)
            r = sp["rev"] if rev is None else rev
            if x.ndim == 2: x = x * np.array([gl, gr])[:, None] * math.sqrt(2)      # son stéréo (chouette réverbérée)
            for c, g in enumerate((gl, gr)):
                y = x[c] if x.ndim == 2 else x * g
                put(bus["amb"][c], t0, y); put(bus["rev"][c], t0, y, r)
        def times(*keys, default=None):
            v = key(*keys, default=default)
            v = v if isinstance(v, (list, tuple)) else [v]
            return [t for t in (num(x, 0, dur) for x in v) if t is not None and t < dur]
        for i, t0 in enumerate(times("corbeaux", "crows", default=CORBEAUX_DEF)):     # au loin, d'un côté puis de l'autre
            reseed("corbeaux_pan", round(t0, 3)); amb_call("corbeaux", t0, U(.75, 1.0), U(-.65, -.25) if i % 2 == 0 else U(.25, .55))
        for t0 in times("oiseaux", "birds", default=OISEAUX_DEF):                      # petits chants brefs, ici ou là
            reseed("oiseaux_pan", round(t0, 3)); amb_call("oiseaux", t0, U(.7, 1.0), U(-.7, .7))
        for t0 in times("cloches", "bells", default=CLOCHES_DEF): amb_call("cloches", t0)   # un carillon lointain
        for i, t0 in enumerate(times("chouette", "hibou", "owl", default=CHOUETTE_DEF)):    # chouette au loin, la nuit
            reseed("chouette_pan", round(t0, 3)); amb_call("chouette", t0, U(.85, 1.0), U(-.55, -.3) if i % 2 == 0 else U(.3, .5))

    # ---------------------------------------------------------------- mixage
    side = bus["coup"]
    lit = bus["lit"] * duck_gain(side, n, 6.0)
    am = bus["amb"] * duck_gain(side, n, 2.5, rel=.5)
    rev = np.stack([fftconvolve(bus["rev"][c], IR[c])[:n] for c in range(2)]) * db(-12)
    side = side + bus["doux"]
    mix = side + lit + am + rev
    mix = hp(mix, 20)
    mix = hierarchie_mix(mix, items, n)                     # 'clang' garde la plus haute crête du mix final
    mix[:, :N(.003)] *= np.linspace(0, 1, N(.003)); mix[:, -N(.025):] *= np.linspace(1, 0, N(.025))
    g1 = 1.08 / max(np.abs(mix).max(), 1e-9)              # la crête passe à +0.7 dB : le limiteur doux la rabote
    mix = soft_limit(mix * g1)
    g2 = db(-1) / max(np.abs(mix).max(), 1e-9); mix *= g2  # normalisation crête −1 dBFS
    write_wav(out_path, mix)
    if envv("STEMS"):
        for k, x in (("coups", side), ("lits", lit), ("amb", am + rev)):
            write_wav(os.path.join(os.path.dirname(out_path), f"stem_{k}.wav"), x * g1 * g2)
    return dur, used, unknown, aliased, mix

def lufs(x):
    """sonie intégrée BS.1770-4 (blocs de 400 ms, recouvrement 75 %, portes absolue −70 et relative −10)"""
    p = kpow(x); w = N(.4); h = N(.1)
    if len(p) < w: return -70.0
    c = np.concatenate([[0], np.cumsum(p)]); z = (c[w::h][:(len(p) - w) // h + 1] - c[:len(p) - w + 1:h]) / w
    lk = -.691 + 10 * np.log10(z + 1e-20); g = z[lk > -70]
    if not len(g): return -70.0
    r = -.691 + 10 * np.log10(g.mean()) - 10; g = z[(lk > -70) & (lk > r)]
    return -.691 + 10 * np.log10(g.mean() + 1e-20)

def write_wav(path, x):
    rng = np.random.default_rng(7)
    y = np.clip(x, -1, 1) * 32767 + rng.uniform(-.5, .5, x.shape) + rng.uniform(-.5, .5, x.shape)   # dither TPDF
    pcm = np.clip(np.round(y), -32768, 32767).astype(np.int16).T.copy()
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

IR = make_ir()

def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    D = sys.argv[1]
    if not os.path.isdir(D):
        print(f"[sfx6] dossier introuvable : {D}", file=sys.stderr); sys.exit(2)
    try: raw = json.load(open(os.path.join(D, "events.json"), encoding="utf-8"))
    except (OSError, ValueError) as ex: print(f"[sfx6] events.json illisible ({ex}) : ambiance seule", file=sys.stderr); raw = []
    try: meta = json.load(open(os.path.join(D, "meta.json"), encoding="utf-8"))
    except (OSError, ValueError) as ex: print(f"[sfx6] meta.json illisible ({ex}) : 62,5 s par défaut", file=sys.stderr); meta = {}
    if not isinstance(meta, dict): meta = {}
    out = os.path.join(D, "sons.wav")
    dur, used, unknown, aliased, mix = render(raw, meta, out)
    print(f"ok {out}  {dur:.1f} s  {sum(used.values())} sons joués ({len(used)} noms)")
    if aliased: print("alias :", ", ".join(f"{k} ×{v}" for k, v in sorted(aliased.items())))
    if SANS_T: print("instants invalides (t null ou NaN, ignorés) :", ", ".join(f"{k} ×{v}" for k, v in sorted(SANS_T.items())))
    print("sons inconnus :", ", ".join(f"{k if k.strip() else repr(k)} ×{v}" for k, v in sorted(unknown.items())) if unknown else "aucun")
    hors = sorted(k for k in used if k not in BRIEF and k not in AMB)
    if hors: print("hors brief (recettes de secours des épisodes 2, 3 et 5) :", ", ".join(f"{k} ×{used[k]}" for k in hors))
    if FALLEN: print("inconnus joués avec une recette de repli (−3 dB) :", ", ".join(f"{k} ×{v}" for k, v in sorted(FALLEN.items())))
    manque = sorted(BRIEF - set(used))
    print("noms du brief absents des événements :", ", ".join(manque) if manque else "aucun")
    print(f"sonie intégrée {lufs(mix):.1f} LUFS, crête {20 * math.log10(np.abs(mix).max() + 1e-12):.2f} dBFS")

if __name__ == "__main__":
    main()
