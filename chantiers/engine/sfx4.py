#!/usr/bin/env python3
"""Les Chantiers de Roger, épisode 4 « UNE SERRE ABANDONNÉE → JARDIN D'HIVER » : moteur de bruitages.
(Copie de sfx3.py, même architecture ; recettes et ambiances de l'épisode 4 ajoutées, celles des épisodes 2 et 3
gardées comme briques et en secours.)

Usage : python3 sfx4.py <dossier>
  entrée  <dossier>/events.json  liste de {t, s, v?, d?, f?, n?}  (t en s, s = nom du son)
          <dossier>/meta.json    {dur, amb: {pluie: [[t, g]..], vent: [[t, g]..], oiseaux: [t..]}}
  sortie  <dossier>/sons.wav     48 kHz, stéréo, 16 bits
Champs : v = gain (1 par défaut), d = durée d'un son continu (s), f = hauteur d'un coup accordé (Hz), n = nombre.
Les noms 'x_on' … 'x_off' (style du storyboard) sont acceptés : ils deviennent un seul 'x' de durée d.
Tout est synthétisé avec numpy et scipy : aucune banque de sons, pas de musique, pas de voix.

Chaîne de mixage
  1. Chaque événement est rendu seul, avec une graine stable (nom + instant) : modifier un autre événement
     ne change pas ce son.
  2. Sa crête est bornée par un limiteur rapide propre au son (au plus 15 dB au-dessus de son niveau, moins pour
     les gros coups), puis il est mis à niveau : les coups par leur « punch » (puissance K pondérée BS.1770,
     maximum sur 100 ms), les sons continus par leur RMS K pondérée ; niveau de la table SONS (dB sous 'verre_casse'
     = 0), corrigé par événement (dbf) et multiplié par v, puis placé dans le champ stéréo.
  3. Hiérarchie des crêtes : 'verre_casse' (l'accroche, 0.80) garde la plus haute crête de l'épisode,
     'arrache_racine' (héros 1) reste au moins 1 dB dessous, tout le reste au moins 2,5 dB dessous, la 'raclette'
     (héros 2, le héros de la satisfaction) comprise : elle est forte par son niveau (punch), pas par ses crêtes ;
     tenue son par son, puis dans le mix lui-même, avant et après le limiteur du master (hierarchie_mix : les sons
     superposés ne la font pas sauter ; la fenêtre d'un héros va de son départ à 150 ms après sa crête).
  4. Bus :
       coups     sons ponctuels ; ils pilotent le ducking (sauf les sons doux : brillance, épi, ampoules…) ;
       lits      sons continus (souffleur, ponceuse, brosse, pinceau, mastic, mousse, terreau, arrosoir, feu,
                 bourdon, vapeur), baissés jusqu'à 6 dB sous les coups (selon leur niveau, relâche 250 ms) ;
       ambiance  bruine d'automne (0 → 11 s), vent, oiseaux (mésange, rouge-gorge), neige (feutrage),
                 baissée jusqu'à 2,5 dB sous les coups ;
       réverbération courte de plein air, avec un départ propre à chaque son.
  5. Master : passe-haut 20 Hz, fondus de 3 ms et 25 ms, limiteur doux à anticipation, normalisation crête
     à −1 dBFS, dither TPDF 16 bits.
Voix off : une voix sera mixée par-dessus (avec ducking). Les lits continus (pluie, vent, feu, bourdon, ponceuse,
souffleur, brosse, terreau) restent bas et leur médium (300 Hz – 3 kHz) est creusé (voix_dip) : la bruine vit dans
l'aigu (tics de verre) et le grave, le vent dans le grave et l'air aigu, le bourdon sous 400 Hz.
Sons accordés (vitre, pot_terre, pop, tuyau, tasse, pas_pierre, ampoule, epi) : f est respecté dans son sens (plus aigu =
plus haut) mais l'écart à une hauteur de référence est réduit (accord(), facteur 0,5 à 0,6) et légèrement désaccordé :
des objets qui tintent (verre, terre cuite, porcelaine, tôle, pierre), jamais une mélodie.
Débogage (variables d'environnement SFX4_*) : SFX4_SOLO=nom1,nom2 ne rend que ces sons (ajouter amb pour l'ambiance) ;
SFX4_STEMS=1 écrit aussi stem_coups.wav, stem_lits.wav et stem_amb.wav ; SFX4_TABLE=1 affiche le niveau de chaque
événement (punch et crête, en dB avant normalisation ; la ligne « héros » donne les valeurs finales en dBFS).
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

# ================================================================= épisode 4 : la serre → jardin d'hiver
# Recettes propres à l'épisode 4. Les recettes des épisodes 2 et 3 ci-dessus restent disponibles et servent de briques
# (glass_tink, stone, wood, clang_body, drip, bubble, squeak, accord, voix_dip…) ; plusieurs sont reprises telles quelles
# (charnière, loquet, bûche, couronne, interrupteur, poêle allumé, feu, bourdon, tape de neige, brillance, toc).

def shards(out, x0, n, span, fmin=2600, fmax=9000, a=1.0, spread=1.6):
    """n éclats de verre qui tintent et retombent entre x0 et x0 + span (dense au début si spread > 1 ; les premiers
    plus gros, plus graves et plus forts), un sur deux rebondit"""
    for k in range(n):
        size = 1 / (1 + .22 * k)
        x = x0 + span * U(0, 1) ** spread
        f = U(fmin, fmax) * (1 + .35 * (1 - size))
        g = modal([f, 2.32 * f * U(.99, 1.01), 4.25 * f], [U(40, 75), 95, 140], [1, .4, .15], .16, jit=.01)
        put(g, 0, click(.0012, 3500, 12000), .45)
        aa = a * U(.4, 1) * size ** .5
        put(out, x, g, aa)
        if RNG.uniform() < .5: put(out, x + U(.03, .1), g[:N(.07)], aa * U(.15, .35))
    return out

def clod(sz=1.0):
    """petite motte de terre qui tombe : toc mat et granuleux (passe-bas 500 Hz – 1,2 kHz selon la taille)"""
    d = .06; s = lp(noise(d), U(500, 1200) / sz) * expd(d, 70)
    s[:N(.002)] *= np.linspace(0, 1, N(.002)); return s

# ---------------------------------------------------------------- m1 : la ruine (0 -> 11 s)
def r_verre_glisse(e):
    """la vitre fêlée racle sur l'armature en glissant le long du pan de toit (d s, 0,4) : grain du verre sur le fer
    rouillé qui accélère, crissement aigu (stick-slip 1,6 -> 2,6 kHz), la plaque vibre ; « tic » au bord de la gouttière"""
    d = min(max(e.d or .4, .15), 1.5); t = tt(d); u = t / d; out = buf(d + .3)
    gr = bp(noise(d), 1200, 7000) * (.4 + .6 * grain(d, 160, 6)) * (.3 + .7 * u)
    f = (1600 + 1000 * u ** 1.3) * (1 + .04 * slow(d, 30))
    sq = squeak(f, .18, .04, (1500, 7000)) * (.15 + .25 * u)
    body = reson(bp(noise(d), 500, 2500), U(1150, 1300), 10) * .25 * u
    put(out, 0, (gr * .6 + sq + body) * env(len(t), .03, .03))
    put(out, d, click(.003, 2000, 9000), .9); put(out, d, glass_tink(U(2400, 2800), .25, 1.5), .35)
    return pan_sweep(out, .1, .35)

def r_verre_casse(e):
    """COUP HÉROS (l'accroche, 0.80) : la vieille vitre éclate au sol. Impact sec (clic large bande, très aigu), coup sourd
    du verre épais sur la terre, la plaque se fend en étoile (craquements en cascade en 20 ms), corps de la plaque (modes
    graves dédoublés), fracas de verre rugueux très aigu, nuée d'éclats qui tintent (2,5 à 12 kHz), queue scintillante"""
    d = 1.6; out = buf(d)
    put(out, 0, click(.005, 900, 12000), 2.4); put(out, .0004, click(.0025, 4000, 16000), 1.6)
    put(out, 0, lp(noise(.12), 260) * expd(.12, 30), 1.1)                          # le sol encaisse
    put(out, 0, modal([U(95, 110), U(170, 185)], [25, 35], [1, .5], .3), .5)
    for k in range(14):                                                           # la plaque se fend en étoile
        put(out, U(0, .012) + .02 * (k / 14) ** 2, click(U(.001, .004), 2000, 14000), U(.5, 1.3) * (1 - k / 20))
    f0 = U(780, 860)
    plate = modal([f0, f0 * 1.006, 2.32 * f0, 4.25 * f0, 6.63 * f0, 9.4 * f0], [20, 20, 28, 40, 55, 70],
                  [.7, .5, .6, .45, .3, .2], .8)
    put(out, .001, plate, .55)
    t = tt(.35); put(out, .002, hp(noise(.35), 2500) * np.exp(-t * 14) * (.5 + .5 * grain(.35, 300, 4)), .55)
    shards(out, .004, 34, .55, 2500, 9500, .55, 1.6)                              # nuée d'éclats
    t = tt(1.0); put(out, .05, hp(noise(1.0), 6000) * np.exp(-t * 5), .04)          # scintillement
    return out

def r_eclats(e):
    """pluie d'éclats qui tintent et se posent (n, 30) : denses puis épars, rebonds, petit crissement de verre sur le sol,
    les derniers se posent un à un"""
    n = int(e.n or 30); d = 1.4; out = buf(d)
    shards(out, 0, max(1, n // 5), .5, 1500, 2600, .7, 1.4)        # quelques gros morceaux : du corps (1,5 à 2,6 kHz)
    shards(out, 0, n, .9, 3000, 10000, .8, 1.8)
    t = tt(.5); put(out, .02, bp(noise(.5), 3000, 9000) * np.exp(-t * 7) * (.4 + .6 * grain(.5, 200, 5)), .06)
    for x in (U(.9, 1.0), U(1.05, 1.2)): put(out, x, glass_tink(U(5000, 7000), .2, 2.0), .25)
    return out

def r_secateur(e):
    """sécateur : les lames se croisent (crissement d'acier bref), la tige épineuse cède (craquement fibreux), clac du
    butoir et acier qui sonne ; le ressort rouvre les lames (clic léger, +90 ms)"""
    out = buf(.3)
    t = tt(.025); put(out, 0, bp(noise(.025), 3000, 11000) * np.linspace(.3, 1, len(t)), .45)
    put(out, .022, click(.004, 1200, 8000), 1.6)
    for k in range(4): put(out, .022 + U(0, .012), click(U(.001, .003), 1500, 9000), U(.3, .8))
    put(out, .024, modal([U(3300, 3600), U(5200, 5600), U(7600, 8200)], [70, 100, 140], [1, .5, .3], .12), .45)
    put(out, .024, lp(noise(.05), 900) * expd(.05, 70), .3)
    put(out, .11, click(.002, 2500, 9000), .45); put(out, .11, modal([U(2800, 3100)], [120], [1], .05), .2)
    return out

def r_ronce(e):
    """branche épineuse qui se froisse en tombant : rameaux qui craquent, feuilles sèches, épines qui accrochent"""
    d = .45; t = tt(d); out = buf(d); cr = buf(d)
    for x in poisson(d, lambda x: 300 * math.exp(-x * 5) + 40, 345): put(cr, x, noise(U(.0006, .003)), U(0, 1) ** 2)
    out += bp(cr, 1500, 8000) * .9
    out += bp(noise(d), 800, 5000) * np.exp(-t * 8) * np.clip(t / .02, 0, 1) * .25
    for k in range(3):
        dq = U(.025, .05); tq = tt(dq)
        put(out, U(.02, .2), squeak(U(2200, 3200) * (1 + .3 * tq / dq), .2, .05, (1800, 7000)) * hump(tq, dq), U(.08, .15))
    return put(out, 0, wood(U(700, 900), .1, 1.0, .2), .3)

def r_arrache_racine(e):
    """COUP HÉROS 1 (5.05) : la souche est arrachée. Élan (0,3 s avant l'instant) : les racines se tendent (craquement
    de bois qui force, stick-slip grave) et craquent de plus en plus vite, la terre se fend ; à l'instant, « POP » sourd
    de la motte (succion 90 -> 260 Hz saturée : ses harmoniques passent au téléphone), la terre encaisse, déchirure des
    radicelles (crépitement fibreux dense, 0,12 s), le bois de la souche, mottes qui s'effritent"""
    pre = .3; d = 1.3; out = buf(pre + d); t = tt(pre); u = t / pre
    put(out, 0, bp(noise(pre), 200, 2500) * (.2 + .8 * u ** 2) * (.5 + .5 * grain(pre, 40, 5)), .45)
    fc = (190 + 120 * u) * (1 + .05 * slow(pre, 30))
    cr = squeak(fc, .12, .06, (300, 2500)); put(out, 0, (cr + .6 * reson(cr, U(700, 800), 5)) * u ** 1.5 * env(len(t), .02, .01), .5)
    for x in poisson(pre, lambda x: 15 + 160 * (x / pre) ** 2, 180):
        put(out, x, click(U(.002, .007), 600, 6000), U(.3, 1) * (.3 + .7 * x / pre))
    tp = tt(.16); f = 90 + 170 * np.clip(tp / .06, 0, 1)
    put(out, pre, np.tanh(3.0 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tp * 20)), 1.1)
    put(out, pre, lp(noise(.25), 300) * expd(.25, 16), .55)
    put(out, pre, click(.006, 600, 7000), 2.0)
    for k in range(18): put(out, pre + U(0, .1) * (k / 18) ** .7, click(U(.002, .01), 700, 7000), U(.5, 1.3) * (1 - k / 26))
    tr = tt(.14); put(out, pre + .005, bp(noise(.14), 800, 6000) * np.exp(-tr * 18) * (.3 + .7 * grain(.14, 200, 6)), 1.4)
    put(out, pre + .005, wood(U(180, 220), .4, 1.2, 1.0), .8)
    for x in poisson(.7, lambda x: 40 * math.exp(-x * 4), 41): put(out, pre + .1 + x, clod(U(.6, 1.1)), U(.2, .6))
    return out, pre

def r_terre_pluie(e):
    """la terre retombe en grêle : mottes qui tapent le sol (denses puis éparses), petits cailloux qui claquent, poussière
    de terre qui chuinte"""
    d = 1.0; out = buf(d)
    for x in poisson(.8, lambda x: 90 * math.exp(-x * 4.5) + 4, 95): put(out, x, clod(U(.6, 1.5)), U(.3, 1))
    for x in poisson(.6, lambda x: 25 * math.exp(-x * 5), 26): put(out, x, stone(U(1500, 2600), 0, .05), U(.1, .3))
    t = tt(.7)
    put(out, 0, bp(noise(.7), 1500, 6000) * np.exp(-t * 6) * np.clip(t / .03, 0, 1) * (.4 + .6 * grain(.7, 80, 5)), .12)
    return out

def r_benne(e):
    """choc dans la benne métallique : tôle épaisse du caisson qui résonne (modes graves serrés, saturés doucement), coup
    sourd, le contenu claquette ; la hauteur varie un peu d'un coup à l'autre"""
    f0 = U(150, 190) * (1 + .05 * (e.k % 3)); d = 1.0; out = buf(d)
    box = modal([f0 * r for r in (1, 1.37, 1.72, 2.2, 2.9, 3.6, 4.7, 6.1)], [9, 11, 13, 16, 20, 25, 32, 40],
                [1, .8, .7, .5, .4, .3, .25, .15], d, jit=.01)
    put(out, 0, np.tanh(1.5 * box / (np.abs(box).max() + 1e-9)), .55)
    put(out, 0, click(.005, 900, 7000), 1.3); put(out, 0, lp(noise(.25), 200) * expd(.25, 18), .9)
    for k in range(4): put(out, U(.01, .12), click(U(.002, .005), 1200, 6000), U(.15, .45))
    return out

def r_pot_terre(e):
    """terre cuite qui claque (f, 900 Hz par défaut ; plus grave = plus gros pot) : toc sec et creux de céramique poreuse
    (modes courts, accord 0,6), le creux du pot ; un pot sur trois se fêle (éclats de terre cuite)"""
    f = accord(e.f, 900.0, .6) if e.f else U(750, 1100); d = .4; out = buf(d)
    s = modal([f, 1.62 * f, 2.43 * f, 3.6 * f, 5.1 * f], [45, 60, 85, 110, 150], [1, .7, .45, .3, .15], d, jit=.012)
    put(out, 0, s, .55); put(out, 0, click(.003, 1500, 9000), .9)
    put(out, 0, lp(noise(.08), 500) * expd(.08, 50), .4)
    put(out, .001, reson(noise(.06), f * .5, 6) * expd(.06, 60), .25)
    if e.k % 3 == 1:
        for k in range(I(3, 6)): put(out, U(.005, .06), modal([U(1800, 3500)], [120], [1], .05), U(.15, .35))
    if e.t < 11: put(out, .002, skip_thud(), .3)               # acte 1 : le pot tombe dans la benne en tôle
    return out

def skip_thud():
    """petit coup sourd du caisson de la benne (tôle épaisse, modes graves amortis) sous un objet qui y tombe"""
    f0 = U(150, 190)
    return modal([f0, f0 * 1.37, f0 * 2.2, f0 * 3.6], [22, 26, 32, 40], [1, .7, .4, .25], .3) * .6 + lp(noise(.3), 250) * expd(.3, 30) * .4

def r_bois(e):
    """bois qui claque (planche d'étagère, chaise cassée) : clac creux, petit rebond"""
    out = buf(.5); put(out, 0, wood(U(240, 380), .35, 1.2, .9)); put(out, 0, click(.003, 1500, 7000), .6)
    if e.t < 11: put(out, .002, skip_thud(), .3)               # acte 1 : dans la benne en tôle
    return put(out, U(.06, .1), wood(U(350, 480), .2, .8, .4), .35)

def r_souffleur(e):
    """lit : souffleur de feuilles (d s, 1) : moteur deux-temps (scie 60 -> 110 Hz qui monte en régime, pulsée), turbine
    (souffle large), sifflement de la buse ; il passe de gauche à droite en tournant autour de la serre"""
    d = e.d or 1.0; t = tt(d)
    up = 1 - np.exp(-t / .12); dn = np.clip((t - (d - .2)) / .2, 0, 1)
    f = (60 + 50 * up) * (1 - .3 * dn) * (1 + .02 * slow(d, 6))
    s = saw(f); mot = bp(s, 120, 2500) * .3 * (1 + .35 * np.sin(2 * np.pi * np.cumsum(f * .5) / SR))
    air = bp(noise(d), 300, 5000) * .45 * up * (1 - .5 * dn) * (1 + .15 * slow(d, 3))
    wh = reson(noise(d), 2300, 6) * .2 * up
    m = (voix_dip(mot + air, -4.0) + wh) * env(len(t), .05, .15)
    return pan_sweep(m, -.4, .5)

def r_feuilles4(e):
    """tourbillon de feuilles sèches (d s, 0,9) : craquements serrés qui tournent (densité en spirale, décalée entre les
    deux canaux), souffle aérien qui monte, les feuilles s'envolent (ça s'éclaircit)"""
    d = e.d or .9; t = tt(d); out = st(d)
    for c in range(2):
        cr = buf(d)
        for x in poisson(d, lambda x: 500 * (1 + .6 * math.sin(2 * math.pi * 3 * x + c * 1.5)) * (1 - .6 * x / d), 900):
            put(cr, x, noise(U(.0006, .003)), U(0, 1) ** 2)
        out[c] = bp(cr, 1800, 9000) * .9 + tvf(noise(d), band_gain(lambda tm: 900 + 1600 * tm / d, .8)) * .25
    return out * env(len(t), .05, .2)

def r_vitre_retire(e):
    """la vieille vitre saute de son cadre : « tic » du clip qui lâche, la plaque glisse hors de la feuillure (crissement
    court), petit tintement"""
    out = buf(.35)
    put(out, 0, click(.003, 2500, 10000), 1.0); put(out, .0015, modal([U(3800, 4400)], [160], [1], .04), .3)
    d = .1; t = tt(d); put(out, .02, bp(noise(d), 2000, 8000) * hump(t, d) * (.5 + .5 * grain(d, 120, 6)), .3)
    return put(out, .02, glass_tink(U(1800, 2600), .3, 1.6), .25)

def glass_crash(out, x0, a=1.0, big=1.0):
    """fracas court d'une vitre jetée dans le bac : impact, fracas aigu, éclats en 0,25 s, le bac en plastique encaisse"""
    put(out, x0, click(.004, 1200, 12000), 1.4 * a)
    t = tt(.25); put(out, x0, hp(noise(.25), 2500) * np.exp(-t * 18) * (.5 + .5 * grain(.25, 250, 4)), .45 * a)
    shards(out, x0 + .002, max(3, int(10 * big)), .25 * big, U(2000, 3200), U(8000, 10000), .5 * a, 1.5)
    return put(out, x0, lp(noise(.15), 220) * expd(.15, 25), .6 * a)

def r_verre_benne(e):
    """vitre jetée dans le bac à verre : fracas court (taille et timbre un peu différents à chaque vitre)"""
    out = buf(.7); return glass_crash(out, 0, 1.0, U(.65, 1.0))

def r_verre_lot(e):
    """rafale de n vitres jetées (4) : fracas qui se chevauchent"""
    n = max(1, int(e.n or 4)); sp = min(.6, .07 * n); out = buf(sp + .7)
    for k in range(n): glass_crash(out, U(0, sp) if k else 0, U(.5, 1), .7)
    return out

def r_porte_tombe(e):
    """la vieille porte tombe à plat (t = impact) : la charnière lâche (grincement, clic, 0,25 s avant), chute (souffle),
    grand CLAC plat du bois (l'air chassé claque), le sol encaisse, rebond, la ferrure tinte"""
    pre = .25; out = buf(pre + .9)
    put(out, 0, metal_creak(.12, 180), .35); put(out, .11, click(.003, 1500, 7000), .5)
    tf = tt(pre - .12); put(out, .12, lp(noise(pre - .12), 900) * (tf / (pre - .12)) ** 2, .3)
    put(out, pre, wood(U(110, 140), .6, 1.1, 1.8), 1.3)
    put(out, pre, bp(noise(.06), 300, 4000) * expd(.06, 60), 1.0)
    put(out, pre, lp(noise(.3), 160) * expd(.3, 14), .8)
    put(out, pre + U(.09, .12), wood(U(160, 200), .25, .8, .6), .35)
    put(out, pre + .02, modal([U(1900, 2100), U(3100, 3300)], [60, 90], [1, .5], .2), .15)
    return out, pre

def r_benne_part(e):
    """la benne et le bac raclent jusqu'au bord (acier sur la terre et les cailloux, 0,4 s), basculent (clang), puis
    tombent dans le vide : souffle qui descend et s'éloigne"""
    out = buf(2.0); d = .4; t = tt(d)
    scr = bp(noise(d), 300, 3000) * (.5 + .5 * grain(d, 30, 5)) + reson(bp(noise(d), 200, 2000), U(380, 420), 6) * .5
    put(out, 0, scr * env(len(t), .04, .05), .7)
    for x in poisson(d, 30, 31): put(out, x, stone(U(900, 1800), 0, .06), U(.1, .35))
    put(out, d, clang_body(U(160, 190), .6, 1.8), .25); put(out, d, click(.004, 1000, 6000), .6)
    df = 1.2; tf = tt(df)
    fall = tvf(noise(df), band_gain(lambda tm: 1400 * (1 - .75 * np.clip(tm / df, 0, 1)), .7)) \
        * np.clip(tf / .15, 0, 1) * np.exp(-tf * 2.2)
    return put(out, d + .05, fall, .35)

# ---------------------------------------------------------------- m2 : le cadre (11 -> 22 s)
def r_ponceuse4(e):
    """lit : ponceuse orbitale sur l'armature en fer (d s) : la ponceuse de l'épisode 2 (moteur, orbite, abrasif modulé)
    avec le métal qui chante sous le patin (résonances de barre) ; médium creusé pour la voix off"""
    x = r_ponceuse(e); d = len(x) / SR
    ring = reson(bp(noise(d), 1500, 6000), U(2300, 2600), 25) * .12 + reson(bp(noise(d), 1000, 5000), U(3500, 3900), 30) * .08
    return voix_dip(x + ring * env(len(x), .25, .3), -4.0)

def r_poussiere(e):
    """bouffée de poussière : pff doux et sec, grains fins qui crépitent"""
    d = .25; t = tt(d); out = lp(noise(d), 1500) * env(len(t), .01, .18) * .5
    out += hp(noise(d), 4000) * env(len(t), .005, .1) * .08
    for k in range(8): put(out, U(0, .15), click(.0012, 4000, 11000), U(.1, .3))
    return out

def r_brosse_eau(e):
    """lit : brosse à récurer et mousse de savon sur la brique (d s, 1,2) : allers-retours (3,4 Hz) des poils raides,
    grain de la brique, mousse qui chuinte et crépite"""
    d = e.d or 1.2; t = tt(d)
    sk = np.abs(np.sin(np.pi * 3.4 * t)) ** .7
    bri = bp(noise(d), 2500, 10000) * sk * (.5 + .9 * grain(d, 80, 5)) * .45
    wet = lp(noise(d), 900) * (.4 + .6 * sk) * .3 + bp(noise(d), 600, 2000) * sk * .1
    fz = buf(d)
    for x in poisson(d, 260, 261): put(fz, x, bubble(U(2000, 5000), .01, 1.5, 350), U(.05, .3))
    return voix_dip((bri + wet + fz) * env(len(t), .04, .1), -3.0)

def r_goutte(e):
    """goutte d'eau (sur la brique ou le verre) ; avec n : n gouttes de plus en plus espacées"""
    return r_plic(e)

def r_pot_ouvre(e):
    """le couvercle du pot de peinture saute : le levier force (petit grincement), POP de succion, le couvercle en tôle
    sonne puis retombe à côté"""
    out = buf(.7); t = tt(.08)
    put(out, 0, squeak(900 + 600 * t / .08, .15, .03, (1200, 5000)) * hump(t, .08), .15)
    put(out, .08, pop_(250, 700, .06), .9); put(out, .08, click(.003, 1500, 8000), .8)
    lid = modal([U(1150, 1250), U(2550, 2700), U(4300, 4500), U(6200, 6500)], [18, 25, 35, 45], [1, .7, .4, .25], .5)
    put(out, .085, lid, .3)
    x = U(.25, .3); put(out, x, click(.002, 2000, 8000), .4); put(out, x, lid[:N(.3)], .15)
    return out

def r_trempe(e):
    """le pinceau plonge dans la peinture : « glop » épais (bulle lente 260 -> 420 Hz, ventre gras), poils qui
    s'imbibent (petit crépitement), succion à la sortie, égouttage"""
    out = buf(.6)
    put(out, 0, bubble(U(260, 330), .12, 1.6, 24), .9)
    put(out, 0, lp(noise(.08), 1500) * expd(.08, 45), .35); put(out, 0, click(.003, 800, 4000), .3)
    for x in poisson(.12, 120, 121): put(out, .02 + x, bubble(U(1500, 3000), .008, 1.4, 400), U(.05, .2))
    put(out, U(.18, .22), pop_(300, 650, .06), .4)
    put(out, .3, bubble(U(600, 800), .05, 1.6, 60), .2); put(out, .42, bubble(U(700, 900), .04, 1.6, 70), .12)
    return out

def r_pinceau(e):
    """lit : coup de pinceau (d s, 0,6) : poils qui glissent sur le métal, doux et fins (grain de poils très aigu et léger,
    micro-tics), peinture qui colle un peu (glissé gras), départ et fin feutrés"""
    d = min(max(e.d or .6, .15), 3.0); t = tt(d)
    w = hump(t, d, .6) * (1 + .15 * slow(d, 6))
    bristle = bp(noise(d), 3000, 11000) * (.5 + .8 * grain(d, 140, 5)) * .35
    paint = bp(noise(d), 400, 2000) * .25 + lp(noise(d), 400) * .1
    tick = buf(d)
    for x in poisson(d, 90, 91): put(tick, x, click(.0008, 5000, 12000), U(0, 1) ** 2 * .3)
    return (bristle + paint + tick) * w * env(len(t), .02, .05)

def lid_tap():
    """petit coup du manche de pinceau sur le couvercle : toc de bois, la tôle sonne, le couvercle se cale"""
    s = buf(.4); put(s, 0, wood(U(800, 950), .12, 1.0, .2), .6)
    put(s, .001, modal([U(1150, 1250), U(2550, 2700), U(4300, 4500)], [40, 55, 70], [1, .6, .3], .3), .25)
    return put(s, 0, lp(noise(.05), 400) * expd(.05, 70), .25)

def r_pot_ferme(e):
    """le couvercle se referme : n petits coups du manche (3), espacés de 0,15 s, le dernier le plus appuyé (un seul par
    événement si le module en émet un par coup, sans n)"""
    if e.run_n >= 2 and not e.n: return lid_tap()
    n = max(1, min(8, int(e.n or 3))); out = buf(.15 * n + .5)
    for k in range(n): put(out, .15 * k + U(0, .01), lid_tap(), .8 + .2 * k / max(1, n - 1))
    return out

# ---------------------------------------------------------------- m3 : les vitres (22 -> 35 s)
def r_vitre4(e):
    """vitre neuve qui se pose (f) : contact du verre sur le joint (tic feutré), tintement de plaque (modes inharmoniques
    dédoublés ; accord 0,6 autour de 1,6 kHz : des vitres qui tintent, pas une mélodie), petite vibration dans le cadre"""
    f = accord(e.f, 1600.0, .6) if e.f else U(1300, 2100); d = .8; out = buf(d)
    put(out, 0, click(.0025, 2500, 10000), .5); put(out, 0, lp(noise(.03), 1200) * expd(.03, 120), .3)
    put(out, .001, glass_tink(f, d, 1.0), .7)
    return put(out, U(.03, .045), modal([f * 2.32 * U(1.01, 1.03)], [70], [1], .06), .1)

def r_clip4(e):
    """clip qui s'enclenche : clic net en deux temps (plastique, ressort d'acier), minuscule tintement"""
    out = buf(.08); put(out, 0, click(.003, 2500, 10000), .9); put(out, .006, click(.002, 3500, 12000), .7)
    return put(out, .006, modal([U(4200, 4800)], [140], [1], .04), .15)

def r_vitre_lot(e):
    """rafale de n vitres posées (6) : tintements à des hauteurs au hasard, clics, dispersés en stéréo"""
    n = max(1, int(e.n or 6)); sp = min(.1, .6 / n); out = st(sp * n + .7)
    for k in range(n):
        g = buf(.5); put(g, 0, click(.002, 2500, 10000), .5); put(g, .001, glass_tink(U(1300, 2400), .5, 1.3), .6)
        place(out, sp * k + U(0, .02), g, U(-.6, .6), U(.5, 1))
    return out

def r_mastic4(e):
    """lit : pistolet à mastic (d s, 1,1) : clic-clac de la détente qui pousse la tige (crémaillère, toutes les 0,35 s),
    le cordon sort sous pression (écrasement gras et humide qui pousse), petites bulles d'air qui claquent"""
    d = min(max(e.d or 1.1, .2), 4.0); t = tt(d); out = buf(d + .1); x = 0.0
    while x < d - .1:
        put(out, x, click(.003, 1500, 7000), .8)
        put(out, x + .01, modal([U(1800, 2200), U(3900, 4300)], [90, 130], [1, .4], .06), .3)
        put(out, x + .05, click(.002, 2000, 8000), .4); x += U(.32, .38)
    ooz = bp(noise(d), 150, 1400) * (.5 + 1.2 * grain(d, 22, 6)) * .45 + lp(noise(d), 250) * .15
    put(out, 0, ooz * np.clip((t - .04) / .1, 0, 1) * env(len(t), .02, .1))
    for x in poisson(d, 5, 6): put(out, x, pop_(U(300, 500), U(700, 1100), .04), U(.15, .35))
    return out

def r_spray(e):
    """pulvérisateur : clic de la gâchette, « pschit » de brume fine (s'ouvre en 10 ms, s'éteint en 0,2 s), la buse
    crachote une gouttelette"""
    d = .26; t = tt(d); out = buf(d + .05)
    put(out, 0, click(.003, 2000, 8000), .5)
    s = (bp(noise(d), 3500, 12000) * .6 + bp(noise(d), 1200, 3500) * .15) * np.clip((t - .008) / .01, 0, 1) \
        * np.exp(-np.maximum(t - .05, 0) * 14)
    put(out, .008, s)
    return put(out, U(.18, .22), drip(U(2500, 3500)), .08)

def r_mousse4(e):
    """lit : mousse de savon qui pétille (d s, 1) : nuée de micro-bulles qui éclatent (2 à 7 kHz), plus dense au départ,
    souffle humide très doux"""
    d = min(max(e.d or 1.0, .2), 4.0); t = tt(d); out = buf(d)
    for x in poisson(d, lambda x: 900 * math.exp(-x / (d * .6)) + 150, 1060):
        put(out, x, bubble(U(2000, 7000), U(.004, .012), U(1.2, 1.8), U(250, 500)), U(0, 1) ** 1.5)
    out += bp(noise(d), 1500, 6000) * np.exp(-t * 2) * .05
    return out * env(len(t), .03, .15)

def r_raclette4(e):
    """COUP HÉROS 2 (ASMR) : une passe de raclette sur la vitre mouillée (d s, 0,4 ; bornée par la passe suivante ; un seul
    événement de plus de 1,2 s devient plusieurs passes enchaînées de ≈ 0,36 s). La lame touche le verre (tic mouillé)
    puis glisse en couinant : stick-slip chantant dont la hauteur suit la vitesse (≈ 0,85 -> 1,15 kHz, petit vibrato
    instable), harmoniques 2 et 3 renforcées et deux résonances de la plaque de verre, adoucies au-dessus de 7 kHz (net,
    jamais agressif) ; chuintement de l'eau poussée devant la lame et mousse qui crépite ; au bout, la lame quitte le
    verre (petit claquement mouillé) et deux gouttes tombent. Le panoramique suit le sens de la passe"""
    d = e.d or .4
    if e.gap: d = min(d, max(.2, e.gap - .03))
    if d > 1.2:
        n = max(2, int(round(d / .36))); sp = d / n; out = st(d + .5)
        for k in range(n):
            x_ = raclette_passe(sp - .04, e.k * 7 + k); a = N(sp * k); m = min(x_.shape[1], out.shape[1] - a)
            out[:, a:a + m] += x_[:, :m]
        return out
    return raclette_passe(d, e.k)

def raclette_passe(d, k):
    d = min(max(d, .18), 1.5); t = tt(d); u = t / d
    vel = np.clip(u / .12, 0, 1) ** .7 * (1 - .55 * sstep((u - .78) / .22))       # lancée, palier, freinage
    f0 = U(880, 1150) * (1 + .03 * ((k * 7) % 5 - 2))
    bend = U(-.12, .18)                                            # chaque passe a son contour (monte ou descend un peu)
    hop = np.zeros(len(t))                                         # saut de mode du stick-slip (×1,3 pendant 60–110 ms)
    if RNG.uniform() < .6:
        a0 = U(.25, .6) * d; hop[N(a0):N(a0 + U(.06, .11))] = 1; hop = uniform_filter1d(hop, N(.008))
    f = f0 * (.82 + .3 * vel + bend * u) * (1 + .3 * hop) * (1 + .012 * np.sin(2 * np.pi * U(5, 7) * t)) * (1 + .015 * slow(d, 40))
    s = pulse(f, .3)
    sq = bp(s, 800, 6500) * .7 + reson(s, f0 * 2, 12) * .45 + reson(s, f0 * 3, 14) * .2 + reson(s, U(2900, 3200), 9) * .2
    chat = 1 - .35 * np.clip(slow(d, 35), 0, 1) ** 2                 # broutage de la lame : le couinement accroche et lâche
    sq = lp(sq, 7000) * vel * chat * env(len(t), .012, .025)
    sq += bp(noise(d), 900, 4000) * vel * chat * .04                  # grain du caoutchouc
    swish = (bp(noise(d), 1200, 6000) * (.6 + .4 * grain(d, 40, 4)) * .12 + lp(noise(d), 600) * .05) * vel
    fz = buf(d)
    for x in poisson(d, 120, 121): put(fz, x, bubble(U(2500, 6000), .008, 1.4, 400), U(0, 1) ** 2 * .3)
    out = buf(d + .4)
    put(out, 0, click(.002, 1500, 6000), .25)
    put(out, 0, sq + swish + fz * vel)
    put(out, d, bp(noise(.03), 1500, 7000) * expd(.03, 120), .3)
    put(out, d + U(.06, .1), drip(U(1400, 2000)), .12); put(out, d + U(.15, .25), drip(U(1600, 2400)), .08)
    p0 = -.18 if k % 2 == 0 else .18
    return pan_sweep(out, p0, -p0)

def r_faitage(e):
    """segment de crête en fonte ajourée qui se pose sur le faîtage : clac métallique dense (fonte : modes serrés,
    amortis), petit rebond qui claquette, le faîtage vibre ; la hauteur monte un peu d'un segment au suivant"""
    f0 = U(520, 600) * (1 + .03 * (e.run_i if e.run_n > 1 else 0)); d = .7; out = buf(d)
    body = modal([f0 * r for r in (1, 1.52, 2.21, 2.95, 3.8, 5.1, 6.6)], [22, 26, 32, 40, 50, 62, 75],
                 [1, .8, .6, .5, .4, .3, .2], d, jit=.01)
    put(out, 0, body, .5); put(out, 0, click(.004, 1500, 9000), 1.2)
    put(out, 0, lp(noise(.1), 400) * expd(.1, 40), .5)
    x = U(.05, .07); put(out, x, click(.002, 2500, 9000), .45); put(out, x, body[:N(.15)], .2)
    return put(out, .005, modal([U(2600, 2800)], [30], [1], .4), .06)

def r_epi(e):
    """l'épi à boule se pose (f) : petit clac, puis tintement de la boule creuse (cloche fine, accord 0,6 autour de 2,1 kHz,
    1 s)"""
    f = accord(e.f, 2100.0, .6) if e.f else U(1900, 2200) * (1.06 if e.k % 2 else 1.0); d = 1.0; out = buf(d)
    put(out, 0, click(.003, 2000, 9000), .7)
    bell = modal([f, f * 1.003, f * 2.76, f * 5.4, f * 8.9], [5, 5, 8, 12, 18], [1, .6, .5, .25, .12], d)
    return put(out, .001, bell, .4)

# ---------------------------------------------------------------- m4 : le jardin (35 -> 45.4 s)
def r_porte4(e):
    """la porte vitrée se ferme (t = impact) : souffle d'air poussé (70 ms avant), thunk du cadre en bois (plus léger que
    la porte du phare), les 4 carreaux tintent et vibrent dans leurs feuillures, clic du pêne"""
    pre = .07; out = buf(pre + .8); t = tt(pre)
    put(out, 0, lp(noise(pre), 400) * (t / pre) ** 2, .3)
    put(out, pre, wood(U(165, 200), .45, .8, 1.3), 1.2)
    put(out, pre, lp(noise(.2), 200) * expd(.2, 20), .45)
    for k in range(4): put(out, pre + U(.002, .02), glass_tink(U(1800, 3200), .35, 1.8), U(.1, .18))
    put(out, pre + .006, bp(noise(.08), 2500, 8000) * expd(.08, 50), .12)
    put(out, pre + .03, click(.003, 1500, 6000), .5); put(out, pre + .03, modal([U(2550, 2650), U(5200, 5400)], [60, 90], [1, .4], .15), .12)
    return out, pre

def r_bac_bois(e):
    """bac de culture en bois qui tombe : caisse creuse (bois grave, planches qui résonnent), rebond plus léger"""
    out = buf(.9); f = U(140, 175)
    put(out, 0, wood(f, .6, .9, 1.6), 1.2); put(out, 0, lp(noise(.2), 180) * expd(.2, 20), .7)
    put(out, 0, modal([f * 2.1, f * 3.3], [18, 26], [.4, .2], .5), .3)
    x = U(.13, .17); put(out, x, wood(f * 1.2, .4, .8, 1.0), .5)
    return put(out, x + U(.08, .1), wood(f * 1.3, .3, .6, .6), .2)

def r_terre(e):
    """lit : le terreau coule du sac renversé (d s, 1,4), très ASMR : le sac crisse en basculant, flot de grains (des
    milliers de petits tics mats et secs, 1 à 7 kHz) qui gonfle puis se tarit, mottes qui tombent (tocs sourds), la
    surface qui monte assourdit peu à peu le flot"""
    d = min(max(e.d or 1.4, .3), 5.0); t = tt(d)
    flow = np.clip(t / .15, 0, 1) * (1 - .9 * sstep((t - (d - .3)) / .3))
    out = buf(d + .3); bag = buf(.3)
    for x in poisson(.25, 300, 301): put(bag, x, hp(noise(U(.001, .003)), 2000), U(0, 1) ** 2)
    put(out, 0, bp(bag, 2000, 9000), .25)
    gr = buf(d)
    for x in poisson(d, lambda x: 2600 * flow[min(len(flow) - 1, int(x * SR))] + 50, 2700):
        put(gr, x, click(U(.0006, .002), 1000, 7000), U(0, 1) ** 2)
    stream = lp(noise(d), 1200) * .25 + bp(noise(d), 1500, 5000) * (.6 + .4 * grain(d, 50, 5)) * .12
    clods = buf(d)
    for x in poisson(d, 9, 10): put(clods, x, clod(U(.8, 1.4)), U(.4, .9))
    body = (gr * .7 + stream + clods * .8) * flow
    body = tvf(body, lambda tm, f: 1 - .5 * np.clip(tm / d, 0, 1)[None, :] * (f[:, None] > 3000))
    put(out, .05, body)
    return voix_dip(out, -2.0)

def r_pop4(e):
    """une plante sort de terre (f) : « pok » rond et doux (bulle qui monte, accord 0,5 autour de 700 Hz), froissement
    des feuilles qui se déplient ; f ≥ 1 kHz (citron) : plus bref et plus brillant, sans feuilles"""
    lemon = bool(e.f and e.f >= 1000)
    f = accord(e.f, 700.0, .5) if e.f else U(550, 900); out = buf(.4)
    put(out, 0, pop_(f * .7, f * 1.5, .05 if lemon else .07), .8)
    put(out, 0, click(.0015, 2000, 7000), .25 if lemon else .15)
    if not lemon:
        d = .2; t = tt(d); put(out, .02, bp(noise(d), 2500, 8000) * hump(t, d, 1.5) * (.4 + .6 * grain(d, 100, 5)), .08)
    return out

def r_pousse(e):
    """feuillage qui pousse et se déplie : froissement doux qui enfle (0,5 s), petites tiges qui craquent"""
    d = .5; t = tt(d); w = np.clip(t / d, 0, 1) ** 1.5 * np.exp(-np.maximum(t - .4, 0) * 20)
    s = bp(noise(d), 2000, 8000) * (.4 + .6 * grain(d, 60, 5)) * .25 * w
    cr = buf(d)
    for x in poisson(d, lambda x: 40 + 200 * x / d, 241): put(cr, x, noise(U(.0005, .002)), U(0, 1) ** 2)
    return s + bp(cr, 2500, 9000) * .5 * w

def r_arrosoir(e):
    """lit : arrosoir en zinc (d s, 0,8) : l'eau clapote dans le zinc au départ, la pomme crache une pluie fine (des
    centaines de gouttelettes sur les feuilles et la terre), puis quelques gouttes"""
    d = min(max(e.d or .8, .2), 4.0); t = tt(d); out = buf(d + .4)
    put(out, 0, bubble(U(300, 400), .1, 1.4, 25), .4)
    put(out, .04, modal([U(900, 1000), U(2200, 2400)], [30, 45], [.3, .15], .3), .3)
    rain = np.clip((t - .1) / .1, 0, 1) * (1 - sstep((t - (d - .1)) / .1))
    dr = buf(d)
    for x in poisson(d, lambda x: 500 * rain[min(len(rain) - 1, int(x * SR))] + 1, 501):
        if RNG.uniform() < .5: put(dr, x, drip(U(1800, 4000), .02), U(0, 1) ** 2 * .5)
        else: put(dr, x, lp(click(.002, 600, 4000), 3000), U(0, 1) ** 2)
    put(out, 0, dr * .6 + bp(noise(d), 2000, 9000) * rain * .06)
    for x in poisson(.35, 25, 26): put(out, d + x, drip(), U(.1, .3))
    return out

def r_poele4(e):
    """le poêle en fonte est posé : clonk sourd et massif (modes de fonte graves, amortis), le sol encaisse, la petite
    porte claquette"""
    d = .9; out = buf(d)
    body = modal([U(205, 215), U(340, 350), U(515, 530), U(755, 770), U(1120, 1140)], [14, 17, 21, 27, 34],
                 [1, .7, .5, .35, .2], d)
    put(out, 0, body, .7); put(out, 0, wood(U(95, 110), .5, .3, 2.0), .8); put(out, 0, lp(noise(.3), 160) * expd(.3, 15), 1.0)
    put(out, 0, click(.005, 900, 6000), 1.0)
    for x in (U(.03, .05), U(.1, .13)): put(out, x, modal([U(1700, 1900), U(2700, 2900)], [90, 120], [1, .5], .08), .3)
    return out

def r_tuyau(e):
    """tronçon de tuyau de poêle emboîté (f) : frottement de l'emboîtement, « tong » de tôle (accord 0,5 autour de
    520 Hz ; sans f, de plus en plus aigu dans la série), la tôle vibre"""
    f = accord(e.f, 520.0, .5) if e.f else U(450, 600) * (1.15 ** (e.k % 3))
    tube = modal([f, 2.75 * f, 5.4 * f, 8.1 * f], [12, 18, 26, 40], [1, .5, .3, .15], .8) * .35
    out = buf(.95); d = .06; tq = tt(d)
    put(out, 0, bp(noise(d), 1000, 5000) * hump(tq, d), .25)
    put(out, d, click(.003, 2000, 8000), .5); put(out, d, tube)
    return put(out, d, r_tole(e)[:N(.8)], .08)

def r_tapis(e):
    """le tapis se déroule et claque : le rouleau tape le sol en accélérant (tocs feutrés de plus en plus rapprochés),
    froissement de laine, puis le bout claque à plat"""
    out = buf(1.0); x, gap = 0.0, .11
    for k in range(7): put(out, x, lp(noise(.05), 500) * expd(.05, 60), .4 + .06 * k); x += gap; gap *= .82
    t = tt(x); put(out, 0, bp(noise(x), 800, 4000) * (.3 + .7 * t / x) * .08)
    put(out, x, bp(noise(.05), 300, 3500) * expd(.05, 70), 1.0)
    return put(out, x, lp(noise(.12), 200) * expd(.12, 30), .6)

def r_table(e):
    """table bistro posée : plateau de bois (toc creux), pied en fonte qui sonne un peu, petit calage"""
    out = buf(.6)
    put(out, 0, wood(U(230, 280), .4, 1.0, 1.0)); put(out, 0, click(.003, 1500, 7000), .6)
    put(out, .002, modal([U(620, 680), U(1500, 1600), U(2700, 2900)], [25, 35, 50], [1, .5, .3], .4), .15)
    return put(out, U(.06, .08), wood(U(300, 360), .15, .6, .3), .25)

def r_chaise(e):
    """chaise posée : deux paires de pieds qui touchent (tok-tok), petit craquement de l'assise"""
    out = buf(.5); f = U(380, 480)
    put(out, 0, wood(f, .25, 1.1, .5), .9); put(out, U(.035, .05), wood(f * 1.1, .25, 1.0, .4), .7)
    d = .1; t = tt(d)
    return put(out, .08, squeak(300 + 200 * t / d, .1, .05, (800, 3000)) * hump(t, d), .05)

def r_tasse(e):
    """tasse en porcelaine posée (f) : clink clair (modes de porcelaine, accord 0,5 autour de 2,4 kHz), petit second
    contact"""
    f = accord(e.f, 2400.0, .5) if e.f else U(2100, 2800); out = buf(.6)
    s = modal([f, 2.42 * f, 4.1 * f, 5.9 * f], [22, 30, 45, 60], [1, .5, .3, .15], .6, jit=.006)
    put(out, 0, s, .4); put(out, 0, click(.0015, 3000, 12000), .5)
    return put(out, U(.025, .04), s[:N(.15)], .2)

def r_theiere(e):
    """théière posée : céramique plus lourde (clonk), le couvercle cliquette deux fois"""
    out = buf(.6); f = U(900, 1100)
    put(out, 0, modal([f, 2.3 * f, 3.9 * f], [35, 50, 70], [1, .5, .25], .4), .45); put(out, 0, click(.003, 1500, 8000), .5)
    put(out, 0, lp(noise(.08), 500) * expd(.08, 50), .35)
    for x in (U(.04, .06), U(.1, .13)): put(out, x, modal([U(2600, 3000), U(5200, 5800)], [80, 110], [1, .4], .06), .25)
    return out

def r_pas_pierre(e):
    """pas japonais posé dans la pelouse (f) : toc de pierre mat (accord 0,5 autour de 420 Hz), l'herbe amortit (coup
    sourd, froissement)"""
    f = accord(e.f, 420.0, .5) if e.f else U(360, 480); out = buf(.5)
    put(out, 0, stone(f, .8, .25), 1.0); put(out, 0, lp(noise(.15), 220) * expd(.15, 25), .4)
    d = .12; t = tt(d)
    return put(out, .005, bp(noise(d), 2500, 8000) * hump(t, d), .1)

def r_lanterne4(e):
    """lanterne sur piquet plantée dans la pelouse : le piquet s'enfonce (coup de terre), la lanterne cliquette (verre,
    anse)"""
    out = buf(.6); put(out, 0, lp(noise(.12), 300) * expd(.12, 30), .7); put(out, 0, click(.003, 800, 4000), .4)
    put(out, .015, modal([U(2800, 3200), U(4500, 4800), U(6700, 7100)], [25, 33, 45], [.6, .4, .25], .4), .35)
    return put(out, .03, modal([U(2150, 2250), U(3250, 3350)], [70, 90], [.25, .12], .15))

def r_guirlande_pose4(e):
    """guirlande posée en chenille rapide : n clips (24) sur d s (0,8), le panoramique file de l'avant (droite) vers le
    fond (gauche). Si le module émet un événement par clip (série sans n), chaque événement est un seul clip"""
    n = 1 if (e.n is None and e.run_n > 2) else int(e.n or 24)
    if n == 1: return clip_tic()
    sp = min(.1, max(.008, e.d / (n - 1))) if e.d else min(.035, .8 / n); out = st(sp * n + .1)
    for k in range(n): place(out, sp * k + U(0, .004), clip_tic(), .45 - .9 * k / max(1, n - 1), U(.7, 1))
    return out

# ---------------------------------------------------------------- m5 : la nuit (45 -> 62.5 s)
def r_guirlande_allume4(e):
    """les guirlandes s'allument en chenillard de la porte vers le fond (d s, 1,2) : n petits tics de filament (20),
    chacun avec un minuscule tintement de verre à une hauteur au hasard (2,5 à 5 kHz, sans gamme), une bouffée de chaleur
    électrique (100 Hz) qui monte puis se pose ; le panoramique va de l'avant (droite) vers le fond (gauche)"""
    d = min(max(e.d or 1.2, .2), 6.0); n = int(e.n or 20); out = st(d + .5)
    for k in range(n):
        u = k / max(1, n - 1); f = U(2500, 5000)
        g = modal([f, 2.76 * f], [50, 70], [1, .25], .2); put(g, 0, click(.001, 3000, 10000), .3)
        place(out, d * u + U(0, .015), g, .45 - .8 * u, U(.6, 1))
    t = tt(d + .5)
    hum = (np.sin(2 * np.pi * 100 * t) * .3 + bp(noise(d + .5), 80, 300) * .2) * np.clip(t / d, 0, 1) \
        * np.exp(-np.maximum(t - d, 0) * 4)
    return out + np.stack([hum, hum])[:, :out.shape[1]] * .25

def r_ampoule(e):
    """une ampoule s'allume (f) : clic du filament, tink de verre tiède (accord 0,5 autour de 2,4 kHz)"""
    f = accord(e.f, 2400.0, .5) if e.f else U(2000, 3000); out = buf(.5)
    put(out, 0, click(.0015, 2500, 9000), .35)
    return put(out, .002, modal([f, 2.32 * f, 4.25 * f], [20, 30, 45], [1, .35, .12], .45, jit=.006), .35)

def r_lanterne_allume(e):
    """la lanterne du piquet s'allume : clic, petit « vwoum » chaud, le verre tinte doucement"""
    out = buf(.8); put(out, 0, click(.002, 2000, 8000), .4)
    t = tt(.5); put(out, .01, lp(noise(.5), 600) * hump(t, .5, 1.2), .3)
    return put(out, .01, glass_tink(U(2800, 3300), .6, 1.2), .2)

def r_theiere_vapeur(e):
    """lit : la théière frémit (d s ; sans d, jusqu'à la fin) : souffle de vapeur doux et aigu qui respire, petits
    glouglous graves de l'eau qui frémit ; jamais de sifflet"""
    d = e.d or 4.0; t = tt(d)
    hiss = bp(noise(d), 3000, 9000) * (.6 + .4 * slow(d, 1.2)) * .25
    bub = buf(d)
    for x in poisson(d, 7, 8): put(bub, x, bubble(U(180, 380), .06, 1.5, 35), U(.3, .8))
    return (hiss + bub * .5) * env(len(t), .8, .6)

# ---------------------------------------------------------------- ambiance de l'épisode 4
def amb_pluie(d):
    """bruine douce d'automne : fines gouttes sur le verre (tics de verre minuscules, 3 à 9 kHz), sur les feuilles et la
    pelouse (pats doux, 0,7 à 3,5 kHz), quelques grosses gouttes de la gouttière, souffle de bruine très léger ;
    décorrélée en stéréo"""
    n = N(d); out = np.zeros((2, n))
    for c in range(2):
        g = np.zeros(n)
        for x in poisson(d, 70, 71):
            f = U(3000, 9000); put(g, x, modal([f, 2.32 * f], [U(250, 400), 500], [1, .3], .012), U(0, 1) ** 2 * .5)
        lv = np.zeros(n)
        for x in poisson(d, 160, 161): put(lv, x, bp(noise(U(.002, .006)), 700, 3500), U(0, 1) ** 2)
        gt = np.zeros(n)                                  # gouttes plus grosses qui tombent de la gouttière (« plic »)
        for x in poisson(d, .9, .91): put(gt, x, drip(U(900, 1600), .05), U(.3, .6))
        out[c] = g + lv * .4 + gt * .5 + hp(noise(d), 4000) * .03 + lp(noise(d), 500) * .02
    return out

def amb_brise(d):
    """vent doux d'automne puis d'hiver : souffle grave décorrélé en stéréo, rafales lentes, air aigu léger ; médium
    mesuré pour la voix off (ni hurlement ni sifflement : ce n'est pas la tempête du phare)"""
    n = N(d); g = .5 + .5 * np.tanh(1.2 * slow(d, .2)); out = np.zeros((2, n))
    for c in range(2):
        gc = np.clip(g + .12 * slow(d, .5), 0, 1.2)
        out[c] = lp(noise(d), 350) * (.5 + .5 * gc) + bp(noise(d), 350, 1500) * (.05 + .18 * gc ** 1.6) \
            + hp(noise(d), 3000) * (.04 + .1 * gc ** 1.5)
    return out, g

def bird_note(f0, dd, glide=-.06, a=1.0):
    t = tt(dd); f = f0 * (1 + glide * t / dd)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * hump(t, dd, 1.5) * a

def r_mesange(kind):
    """mésange, brève : charbonnière (« ti-tu ti-tu », deux notes alternées 6–7 et 4,5 kHz, 2 à 3 fois) ou bleue
    (« tsi-tsi » aigu puis une petite trille) ; jamais une mélodie"""
    out = buf(1.0); x = 0.0
    if kind == 0:
        a, b = U(6200, 7200), U(4300, 5000)
        for r in range(I(2, 3)):
            for f0, dd in ((a, U(.05, .07)), (b, U(.07, .09))):
                put(out, x, bird_note(f0, dd), .8); x += dd + .02
            x += .04
    else:
        for k in range(2):
            dd = U(.04, .06); put(out, x, bird_note(U(7000, 8000), dd, -.05), .7); x += dd + U(.06, .09)
        for k in range(I(7, 10)):
            put(out, x, bird_note(U(5200, 5600), .022, -.1), .6); x += .028
    return lp(out, 9000)

def r_rouge_gorge_bref(e):
    """rouge-gorge, bref : 3 à 5 notes fines et glissées (3–8 kHz), une petite trille liquide"""
    out = buf(1.2); x = 0.0; base = U(4500, 6200)
    for i in range(I(3, 5)):
        d = U(.04, .1); t = tt(d); f0 = base * U(.62, 1.3); kind = I(0, 3); u = t / d
        glide = (.25 * u, -.25 * u, .2 * np.sin(np.pi * u), .0)[kind]
        f = f0 * (1 + glide) * (1 + (.07 * np.sin(2 * np.pi * U(40, 70) * t) if kind == 3 else 0))
        ph = 2 * np.pi * np.cumsum(f) / SR
        put(out, x, (np.sin(ph) + .08 * np.sin(2 * ph)) * hump(t, d, 2) * (1 + .3 * np.sin(2 * np.pi * 25 * t)), U(.5, 1))
        x += d + U(.02, .06)
    for k in range(4):
        t = tt(.03); f = (6000 - 400 * k) * (1 - .1 * t / .03)
        put(out, x, np.sin(2 * np.pi * np.cumsum(f) / SR) * hump(t, .03, 2), .7); x += .034
    return lp(out, 8500)

def r_oiseau(e, kind=None):
    """un petit chant bref : mésange charbonnière, mésange bleue ou rouge-gorge (tiré au sort, ou kind 0, 1, 2)"""
    if kind is None: kind = I(0, 2)
    return r_rouge_gorge_bref(e) if kind == 2 else r_mesange(kind)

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
for _s in SONS_EP3.values(): _s["db"] = min(_s["db"], -6.0)     # épisode 3 : gardé en secours, comme l'épisode 2

# ---------------------------------------------------------------- épisode 4 : noms du brief (ep4/BRIEF.md)
def pan_passe(e): return .25 - .5 * e.run_p if e.run_n > 1 else .1     # série qui file de l'avant (droite) vers le fond
SONS_EP4 = {
    # m1 : la ruine (vitre de l'accroche sur le pan droit, impact à droite devant ; benne et bac à droite)
    "verre_glisse": S(r_verre_glisse, db=-11, spread=0, rev=.06),
    "verre_casse": S(r_verre_casse, db=0.0, pan=.25, spread=0, rev=.1),
    "eclats": S(r_eclats, db=-8.5, pan=.25, spread=.15, rev=.08),
    "secateur": S(r_secateur, db=-9.5, pan=.1, spread=.3, rev=.04),
    "ronce": S(r_ronce, db=-13, pan=.15, spread=.35, rev=.04),
    "arrache_racine": S(r_arrache_racine, db=-1.0, spread=0, rev=.08),
    "terre_pluie": S(r_terre_pluie, db=-9.5, spread=.2, rev=.05),
    "benne": S(r_benne, db=-7.5, pan=.45, spread=.05, rev=.1),
    "pot_terre": S(r_pot_terre, db=-10, spread=.3, rev=.06),
    "bois": S(r_bois, db=-10.5, spread=.3, rev=.06),
    "souffleur": S(r_souffleur, "lit", db=-13.5, spread=0, rev=.03),
    "feuilles": S(r_feuilles4, db=-11, spread=0, rev=.03),
    "vitre_retire": S(r_vitre_retire, db=-13, pan=pan_passe, spread=.1, rev=.05),
    "verre_benne": S(r_verre_benne, db=-10.5, pan=.4, spread=.1, rev=.07),
    "verre_lot": S(r_verre_lot, db=-10, pan=.4, spread=.1, rev=.07),
    "porte_tombe": S(r_porte_tombe, db=-6.5, spread=0, rev=.08),
    "benne_part": S(r_benne_part, db=-9, pan=.45, spread=0, rev=.1),
    "toc": S(r_toc, db=-11, spread=.25, rev=.05),
    # m2 : le cadre
    "ponceuse": S(r_ponceuse4, "lit", db=-14.5, pan=.3, spread=0, rev=.02),
    "poussiere": S(r_poussiere, db=-17, pan=.3, spread=.3, rev=.03),
    "brosse_eau": S(r_brosse_eau, "lit", db=-15, pan=.25, spread=0, rev=.03),
    "goutte": S(r_goutte, db=-15, spread=.35, rev=.06),
    "pot_ouvre": S(r_pot_ouvre, db=-10, spread=.15, rev=.05),
    "trempe": S(r_trempe, db=-11.5, spread=.15, rev=.04),
    "pinceau": S(r_pinceau, "lit", db=-13.5, spread=.2, rev=.02),
    "pot_ferme": S(r_pot_ferme, db=-11, spread=.15, rev=.05),
    # m3 : les vitres
    "vitre": S(r_vitre4, db=-11, pan=pan_passe, spread=.1, rev=.08),
    "clip": S(r_clip4, db=-14, pan=pan_passe, spread=.1, rev=.04, dbf=dbf_clip),
    "vitre_lot": S(r_vitre_lot, db=-11, spread=0, rev=.08),
    "mastic": S(r_mastic4, "lit", db=-15, pan=.25, spread=0, rev=.03),
    "spray": S(r_spray, db=-12, spread=.3, rev=.04),
    "mousse": S(r_mousse4, "lit", db=-18, spread=.2, rev=.03),
    "raclette": S(r_raclette4, db=-4.5, spread=0, rev=.05),
    "brillance": S(r_brillance, db=-13.5, pan=.2, spread=.3, rev=.15, side=False),
    "faitage": S(r_faitage, db=-8.5, pan=pan_passe, spread=.05, rev=.1),
    "epi": S(r_epi, db=-12.5, pan=pan_alterne, spread=.05, rev=.15, side=False),
    # m4 : le jardin (poêle et citronnier à gauche au fond, lanterne à droite devant)
    "charniere": S(r_charniere, db=-13, pan=-.1, rev=.05),
    "porte": S(r_porte4, db=-7, spread=0, rev=.08),
    "loquet": S(r_loquet, db=-10.5, pan=.05, rev=.06),
    "bac_bois": S(r_bac_bois, db=-8.5, pan=pan_alterne, spread=.05, rev=.06),
    "terre": S(r_terre, "lit", db=-13, spread=0, rev=.03),
    "pop": S(r_pop4, db=-14, spread=.4, rev=.05),
    "pousse": S(r_pousse, db=-16, spread=.4, rev=.04),
    "arrosoir": S(r_arrosoir, "lit", db=-15, spread=.1, rev=.04),
    "poele": S(r_poele4, db=-7.5, pan=-.3, spread=0, rev=.1),
    "tuyau": S(r_tuyau, db=-11, pan=-.3, spread=.05, rev=.08),
    "buche": S(r_buche, db=-10, pan=-.3, spread=.1, rev=.06),
    "tapis": S(r_tapis, db=-10.5, spread=.1, rev=.04),
    "table": S(r_table, db=-10, spread=.1, rev=.06),
    "chaise": S(r_chaise, db=-11, pan=pan_alterne, spread=.05, rev=.06),
    "tasse": S(r_tasse, db=-13, spread=.2, rev=.06),
    "theiere": S(r_theiere, db=-11.5, spread=.1, rev=.06),
    "pas_pierre": S(r_pas_pierre, db=-11, pan=pan_passe, spread=.05, rev=.06),
    "lanterne": S(r_lanterne4, db=-12, pan=.3, spread=0, rev=.06),
    "guirlande_pose": S(r_guirlande_pose4, db=-12, spread=0, rev=.05, dbf=dbf_clip),
    "couronne": S(r_couronne, db=-12, spread=.05, rev=.08),
    # m5 : la nuit
    "poele_allume": S(r_poele_allume, db=-9.5, pan=-.3, rev=.06),
    "feu_on": S(r_feu3, "lit", db=-25, pan=-.3, spread=0, rev=.04),
    "interrupteur": S(r_interrupteur, db=-11, pan=-.1, rev=.06),
    "guirlande_allume": S(r_guirlande_allume4, db=-12, spread=0, rev=.1, side=False),
    "ampoule": S(r_ampoule, db=-15, spread=.45, rev=.1, side=False),
    "bourdon": S(r_bourdon, "lit", db=-31, spread=0, rev=0.0),
    "lanterne_allume": S(r_lanterne_allume, db=-13, pan=.3, spread=0, rev=.1, side=False),
    "neige_pose": S(r_neige_pose, db=-14.5, spread=.45, rev=.05),
    "theiere_vapeur": S(r_theiere_vapeur, "lit", db=-24, spread=0, rev=.04),
    # ambiance, aussi disponible en événement
    "oiseau": S(r_oiseau, "amb", db=-22, pan=.3, spread=.4, rev=.3),
}
SONS = {**SONS_EP2, **SONS_EP3, **SONS_EP4}
BRIEF = set(SONS_EP4) - {"oiseau"} | {"neige"}             # les noms autorisés du brief (m1 à m5)
ALIAS = {"feu": "feu_on", "plic": "goutte", "gouttes": "goutte", "eclat": "eclats", "secateurs": "secateur",
         "ronces": "ronce", "racine": "arrache_racine", "souche": "arrache_racine", "racines": "arrache_racine",
         "terre_retombe": "terre_pluie", "pot": "pot_terre", "pots": "pot_terre", "planche": "bois",
         "feuille": "feuilles", "vitres_lot": "vitre_lot", "verres_lot": "verre_lot", "vitres": "vitre_lot",
         "squeegee": "raclette", "raclage": "raclette", "pschit": "spray", "pulverisateur": "spray",
         "terreau": "terre", "plante": "pousse", "citron": "pop", "citrons": "pop", "pierre_pas": "pas_pierre",
         "pas_japonais": "pas_pierre", "guirlande": "guirlande_allume", "ampoules": "ampoule", "hum": "bourdon",
         "vapeur_theiere": "theiere_vapeur", "theiere_fume": "theiere_vapeur", "grelot": "couronne",
         "clochette": "couronne", "flocons": "neige", "snow": "neige", "oiseaux": "oiseau", "mesange": "oiseau",
         "rouge_gorge": "oiseau", "robin": "oiseau", "birds": "oiseau", "crete": "faitage", "crête": "faitage"}
SILENCE = {"coupe"}                                       # changement de plan : rien à jouer
TO_END = {"feu_on", "bulles_on", "bourdon"}               # lits qui durent jusqu'à la fin
TO_END_SANS_D = {"theiere_vapeur"}                        # jusqu'à la fin si le module ne donne pas d
SPECIAL = {"neige"}                                       # traité avec l'ambiance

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
        if t is None or t >= dur or t < -1: continue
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
HERO = "verre_casse"    # l'accroche (0.80) : le coup le plus fort de la vidéo, sa crête sert de plafond à tout le reste
CREST_HERO = 6.0        # crête de 'verre_casse' au plus 6 dB au-dessus de son punch
UNDER_HERO = {"arrache_racine": 1.0}   # puis la souche (héros 1), 1 dB dessous
UNDER_DEFAULT = 2.5               # tout autre son (raclette comprise) : au moins 2,5 dB sous 'verre_casse'

def crest_max(name, level_db):
    """crête permise (dB au-dessus du niveau) : 15 dB, moins pour les gros coups, pour que leur crête reste sous
    celle de 'verre_casse' sans avoir à les raboter après coup (ce qui leur ferait perdre du punch)"""
    if name == HERO: return CREST_HERO
    return max(3.0, min(CREST_MAX, CREST_HERO - UNDER_HERO.get(name, UNDER_DEFAULT) - level_db))

def cap_peak(x, ceil, look=.001, rel=.015):
    """limiteur rapide propre à un son : rabote les quelques échantillons qui dépassent ceil, sans toucher au corps"""
    if np.abs(x).max() <= .85 * ceil: return x
    return soft_limit(x / ceil, look=look, rel=rel) * ceil

def hierarchie_mix(mix, items, n):
    """la hiérarchie des crêtes tenue dans le mix lui-même : les sons se superposent (éclats sur fracas, terre sur souche,
    réverbération, ambiance) et leur somme peut dépasser 'verre_casse'. Plafond variable dans le temps, relatif
    à la crête du mix pendant 'verre_casse' : fenêtres de 'verre_casse' libres, celles de 'arrache_racine' 1 dB dessous,
    tout le reste 2,5 dB (limiteur doux : seuls les échantillons au-dessus de 85 % du plafond
    bougent ; sortie = mix × gain lissé, donc pas de clic aux bords des fenêtres)"""
    ix = lambda t: min(n, max(0, int(round(t * SR))))
    def win(x, t0):                                      # fenêtre d'un héros : de son départ à 150 ms après sa crête
        a = ix(t0); ip = int(np.abs(x).max(axis=0).argmax())   # (sa longue queue n'ouvre pas le plafond aux voisins)
        return a, min(ix(t0 + x.shape[1] / SR), a + ip + N(.15))
    hw = [win(x, t0) for nm, _, x, t0, _ in items if nm == HERO]
    ph = max((np.abs(mix[:, a:b]).max() for a, b in hw if b > a), default=0.0)
    pi = max((np.abs(x).max() for nm, _, x, _, _ in items if nm == HERO), default=0.0)
    if ph <= 0 or pi <= 0: return mix                    # pas de 'verre_casse' (solo, autre scénario) : rien à tenir
    ce = np.full(n, db(-UNDER_DEFAULT))
    for nm, _, x, t0, _ in items:                        # la fenêtre ne s'ouvre que de ce dont le son a besoin :
        u = UNDER_HERO.get(nm)                           # un héros à crête basse n'offre pas sa marge aux voisins
        if u is not None:
            r = min(db(-u), max(db(-UNDER_DEFAULT), np.abs(x).max() / pi * db(.5)))
            a, b = win(x, t0); ce[a:b] = np.maximum(ce[a:b], r)
    for a, b in hw: ce[max(0, a - N(.005)):b] = 1e3
    c = ph * ce
    if (np.abs(mix).max(axis=0) <= .85 * c).all(): return mix
    return soft_limit(mix / c, look=.001, rel=.015) * c

# ================================================================= rendu
def render_event(e, name, spec, dur):
    """rend un événement : (stéréo (2, n) à son niveau final, instant de départ) ou None"""
    if e.v < 1e-3: return None                           # v = 0 : son coupé
    if name in TO_END or (name in TO_END_SANS_D and not e.d): e.d = max(.5, dur - e.t)
    reseed(name, round(e.t, 3), e.k)
    try:
        res = spec["fn"](e); pre = 0.0
        if isinstance(res, tuple): res, pre = res
        x = np.nan_to_num(np.asarray(res, float))
    except Exception as ex:                              # un son raté ne doit jamais faire tomber le rendu
        print(f"[sfx4] erreur dans '{name}' à {e.t:.2f} s : {ex!r}", file=sys.stderr); return None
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

def envv(k): return os.environ.get("SFX4_" + k) or ""
PLUIE_DEF = [[0, .9], [9.6, .8], [11, 0], [63, 0]]       # courbes de scene4.js (META.amb), en secours
VENT_DEF = [[0, .45], [11, .3], [45, .35], [50, .22], [63, .2]]
OISEAUX_DEF = [11.6, 13.0, 16.2, 19.8, 23.4, 26.0, 31.2, 36.8, 39.9, 43.0]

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
        spec = SONS.get(name)
        if spec is None: unknown[e.s] += 1; continue
        r = render_event(e, name, spec, dur)
        if r is None: continue
        items.append((name, spec, r[0], r[1], e.t)); used[name] += 1

    # ---------------------------------------------------------------- hiérarchie des crêtes
    # 'verre_casse' garde la plus haute crête de l'épisode, puis 'arrache_racine' : le reste est raboté dessous.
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
    if not solo or "amb" in solo:                     # SFX4_SOLO=amb : ambiance seule
        def key(*names, default=None):
            for k in names:
                if amb.get(k) is not None: return amb[k]
            return default
        reseed("vent"); wind, gust = amb_brise(dur); wind = voix_dip(wind, -4.0)
        wind = wind / krms(wind) * db(-21) * curve(key("vent", "wind", default=VENT_DEF), tn)
        rain = np.zeros((2, n)); rk = curve(key("pluie", "rain", default=PLUIE_DEF), tn)
        on = np.nonzero(rk > 1e-4)[0]
        if len(on):                                      # bruine : rendue seulement là où sa courbe n'est pas nulle
            i1 = min(n, int(on[-1]) + N(.5)); reseed("pluie"); r = voix_dip(amb_pluie(i1 / SR), -5.0)
            r = r / krms(r) * db(-19); m_ = min(i1, r.shape[1]); rain[:, :m_] = r[:, :m_] * rk[:m_]
        if neige is not None:                            # neige : le monde devient feutré (fondu de d s)
            t_n, d_n, v_n = neige; m = sstep((tn - t_n) / d_n)
            wind = wind * (1 - m) + lp(wind, 900) * m; rain = rain * (1 - m)
            reseed("neige"); h = amb_hush(dur - t_n)
            h = h / krms(h) * db(-40) * v_n * sstep(np.arange(h.shape[1]) / SR / d_n)
            for c in range(2): put(bus["amb"][c], t_n, h[c])
        bus["amb"] += wind + rain
        bus["rev"] += (wind + rain) * .02

        def amb_call(name, t0, gain=1.0, p=None, rev=None, **kw):
            """un chant d'oiseau de l'ambiance, au niveau de la table SONS"""
            sp = SONS[name]; reseed(name, round(t0, 3)); x = sp["fn"](None, **kw)
            x = x / punch(x) * db(sp["db"]) * gain; gl, gr = pan_gains(sp["pan"] if p is None else p)
            r = sp["rev"] if rev is None else rev
            for c, g in enumerate((gl, gr)): put(bus["amb"][c], t0, x * g); put(bus["rev"][c], t0, x * g, r)
        def times(*keys, default=None):
            v = key(*keys, default=default)
            v = v if isinstance(v, (list, tuple)) else [v]
            return [t for t in (num(x, 0, dur) for x in v) if t is not None and t < dur]
        for t0 in sorted(times("oiseaux", "birds", default=OISEAUX_DEF)):   # un petit chant bref à chaque instant
            reseed("oiseau_choix", round(t0, 3)); kind = I(0, 2); p = U(.25, .65) * (1 if RNG.uniform() < .5 else -1)
            amb_call("oiseau", t0, U(.7, 1.0), p, kind=kind)

    # ---------------------------------------------------------------- mixage
    side = bus["coup"]
    lit = bus["lit"] * duck_gain(side, n, 6.0)
    am = bus["amb"] * duck_gain(side, n, 2.5, rel=.5)
    rev = np.stack([fftconvolve(bus["rev"][c], IR[c])[:n] for c in range(2)]) * db(-12)
    side = side + bus["doux"]
    mix = side + lit + am + rev
    mix = hp(mix, 20)
    mix = hierarchie_mix(mix, items, n)                     # 'verre_casse' garde la plus haute crête du mix final
    mix[:, :N(.003)] *= np.linspace(0, 1, N(.003)); mix[:, -N(.025):] *= np.linspace(1, 0, N(.025))
    g1 = 1.08 / max(np.abs(mix).max(), 1e-9)              # la crête passe à +0.7 dB : le limiteur doux la rabote
    mix = soft_limit(mix * g1)
    mix = hierarchie_mix(mix, items, n)                     # … tenue encore après le limiteur, qui rabote surtout le héros
    g2 = db(-1) / max(np.abs(mix).max(), 1e-9); mix *= g2  # normalisation crête −1 dBFS
    write_wav(out_path, mix)
    if envv("STEMS"):
        for k, x in (("coups", side), ("lits", lit), ("amb", am + rev)):
            write_wav(os.path.join(os.path.dirname(out_path), f"stem_{k}.wav"), x * g1 * g2)
    return dur, used, unknown, aliased, mix, items, g1 * g2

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
    try: raw = json.load(open(os.path.join(D, "events.json"), encoding="utf-8"))
    except (OSError, ValueError) as ex: print(f"[sfx4] events.json illisible ({ex}) : ambiance seule", file=sys.stderr); raw = []
    try: meta = json.load(open(os.path.join(D, "meta.json"), encoding="utf-8"))
    except (OSError, ValueError) as ex: print(f"[sfx4] meta.json illisible ({ex}) : 62,5 s par défaut", file=sys.stderr); meta = {}
    if not isinstance(meta, dict): meta = {}
    out = os.path.join(D, "sons.wav")
    dur, used, unknown, aliased, mix, items, gain = render(raw, meta, out)
    print(f"ok {out}  {dur:.1f} s  {sum(used.values())} sons joués ({len(used)} noms)")
    if aliased: print("alias :", ", ".join(f"{k} ×{v}" for k, v in sorted(aliased.items())))
    print("sons inconnus :", ", ".join(f"{k if k.strip() else repr(k)} ×{v}" for k, v in sorted(unknown.items())) if unknown else "aucun")
    hors = sorted(k for k in used if k not in BRIEF and k != "oiseau")
    if hors: print("hors brief (recettes des épisodes 2 et 3, en secours) :", ", ".join(f"{k} ×{used[k]}" for k in hors))
    manque = sorted(BRIEF - set(used))
    print("noms du brief absents des événements :", ", ".join(manque) if manque else "aucun")
    print(f"sonie intégrée {lufs(mix):.1f} LUFS, crête {20 * math.log10(np.abs(mix).max() + 1e-12):.2f} dBFS")
    heros_rapport(mix, items, gain)

def heros_rapport(mix, items, gain):
    """crêtes finales (dBFS, dans le mix) des coups héros, et crête de tout le reste (hors fenêtres des héros : de leur
    départ à 150 ms après leur crête)"""
    L = lambda x: 20 * math.log10(x + 1e-12); n = mix.shape[1]; a_ = np.abs(mix).max(axis=0); libre = np.ones(n, bool)
    for h in (HERO, *UNDER_HERO, "raclette"):
        w = [(max(0, int(t0 * SR)), min(n, int(t0 * SR) + x.shape[1], int(t0 * SR) + int(np.abs(x).max(axis=0).argmax()) + N(.15)), x, t)
             for nm, _, x, t0, t in items if nm == h]
        if not w: continue
        pk = max((a_[a:b].max() for a, b, _, _ in w if b > a), default=0.0); pu = max(punch(x) for _, _, x, _ in w) * gain
        if h != "raclette":
            for a, b, _, _ in w: libre[a:b] = False
        print(f"héros {h:15s} ×{len(w):2d}  crête dans le mix {L(pk):6.2f} dBFS  punch {L(pu):6.1f} dB  (t = "
              + ", ".join(f"{t:.2f}" for _, _, _, t in w[:6]) + (" …" if len(w) > 6 else "") + ")")
    if libre.any():
        i = int(np.argmax(np.where(libre, a_, 0)))
        print(f"reste (hors fenêtres de {HERO} et des héros) : crête {L(a_[i]):6.2f} dBFS à {i / SR:.2f} s")

if __name__ == "__main__":
    main()
