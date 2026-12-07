"""Bruitages ASMR fabriqués par le code (aucune banque de sons) d'après events.json.
Usage : python3 sfx.py events.json 62.5 sons.wav"""
import json, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
rng = np.random.default_rng(5)
EV = json.load(open(sys.argv[1])); DUR = float(sys.argv[2]); OUT = sys.argv[3]
N = int(DUR * SR) + SR
mix = np.zeros((N, 2))

def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def bp(x, a, b, o=2): return sosfilt(butter(o, [a / (SR / 2), min(b, SR / 2 - 200) / (SR / 2)], 'band', output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR / 2 - 200) / (SR / 2), output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def env(n, a, r):
    e = np.ones(n); ka = max(1, int(a * SR)); kr = max(1, min(n, int(r * SR)))
    e[:ka] = np.linspace(0, 1, ka); e[-kr:] *= np.linspace(1, 0, kr); return e
def expd(d, k): return np.exp(-tt(d) * k)

def put(buf, i, g):
    i = max(0, int(i)); n = min(len(g), len(buf) - i)
    if n > 0: buf[i:i + n] += g[:n]

def add(sig, t, vol=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or len(sig) == 0: return
    sig = sig[:N - i] * vol
    l, r = np.sqrt(.5 * (1 - pan)), np.sqrt(.5 * (1 + pan))
    mix[i:i + len(sig), 0] += sig * l; mix[i:i + len(sig), 1] += sig * r

def modal(freqs, decays, amps, d):
    t = tt(d); s = np.zeros_like(t)
    for f, k, a in zip(freqs, decays, amps):
        s += a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * k)
    return s
def click(d=.006, a=2000, b=7000):
    return bp(noise(d), a, b) * env(int(d * SR), .0005, d * .8)

# ------------------------------------------------------------------ bois
def wood(f0=320, d=.35, bright=1.0, body=1.0):
    r = rng.uniform(.95, 1.05); f0 *= r
    s = modal([f0, f0 * 2.31, f0 * 3.9, f0 * 5.7, f0 * 8.1], [28, 45, 70, 95, 130], [1, .6 * bright, .45 * bright, .3 * bright, .2 * bright], d)
    s += .5 * body * lp(noise(d), 300) * expd(d, 35)
    s[:int(.008 * SR)] += click(.008, 1500, 6000) * 1.4 * bright
    return s * .55
def thunk(): return wood(rng.uniform(120, 150), .5, .6, 1.6) * 1.2
def board():
    s = wood(rng.uniform(260, 330), .4, 1.0, 1.0)
    s2 = wood(rng.uniform(380, 460), .3, .8, .5)          # petit rebond de la planche
    out = np.zeros(int(.5 * SR)); out[:len(s)] += s; k = int(.07 * SR); put(out, k, .45 * s2[:len(out) - k])
    return out
def log_clonk(): return wood(rng.uniform(330, 520), .3, 1.3, .7) * 1.1
def toc(): return wood(rng.uniform(600, 800), .2, 1.2, .3) * .8
def hammer():
    d = .35; t = tt(d)
    s = modal([rng.uniform(2400, 2700), 3900, 6100], [60, 90, 120], [.5, .3, .2], d)      # tête sur le clou
    s += wood(rng.uniform(170, 210), d, .5, 1.2)
    s[:int(.004 * SR)] += click(.004, 3000, 9000) * 2
    return s * .55
def crack():
    d = .5; s = np.zeros(int(d * SR))
    for k in range(9):
        i = int(rng.uniform(0, .12) * SR); g = click(rng.uniform(.004, .012), 800, 6000) * rng.uniform(.5, 1.5)
        put(s, i, g)
    s += wood(140, d, .7, 1.4)[:len(s)] * .8
    return s
def scrape(d=.7):
    n = noise(d); grain = np.abs(lp(noise(d), 25)); grain /= grain.max() + 1e-9
    return bp(n, 400, 2500) * grain * env(len(n), .05, .2) * .9
def creak_wood(d=.7, f0=55):
    t = tt(d); f = f0 * (1 + .35 * np.sin(2 * np.pi * .9 * t) + .1 * lp(noise(d), 8) * 10)
    ph = np.cumsum(f) / SR; pulse = (np.mod(ph, 1) < .12).astype(float) * (1 + .3 * noise(d))
    return bp(pulse, 500, 2600) * env(len(t), .05, .15) * .9

# ------------------------------------------------------------------ métal, verre
def clang(f0=420, d=1.0, v=1):
    s = modal([f0, f0 * 1.47, f0 * 2.09, f0 * 2.76, f0 * 3.61, f0 * 5.1], [6, 8, 10, 13, 17, 24], [1, .8, .6, .5, .4, .3], d)
    s += .4 * bp(noise(d), 1500, 7000) * expd(d, 40)
    return s * .32 * v
def sheet(): return clang(rng.uniform(260, 340), 1.1) + .5 * lp(noise(1.1), 120) * expd(1.1, 12)
def glass():
    d = .5; s = modal([rng.uniform(2100, 2300), 3450, 5200, 7100], [22, 30, 40, 55], [.6, .45, .35, .25], d)
    s += .35 * lp(noise(d), 250) * expd(d, 30)
    return s * .5
def metal_creak(d=.6):
    t = tt(d); f = 140 * (1 + .5 * np.sin(2 * np.pi * 1.3 * t)); ph = np.cumsum(f) / SR
    pulse = (np.mod(ph, 1) < .08).astype(float)
    return bp(pulse, 900, 4500) * env(len(t), .05, .2) * .7
def old_door():
    s = np.zeros(int(1.4 * SR)); c = metal_creak(.55); s[:len(c)] += c
    k = int(.62 * SR); g = clang(190, .8, 1.3) + .8 * lp(noise(.8), 150) * expd(.8, 9); put(s, k, g)
    return s

# ------------------------------------------------------------------ débroussaillage
def pluck():
    d = .35; s = np.zeros(int(d * SR))
    for k in range(int(rng.integers(6, 11))):
        i = int(rng.uniform(0, .13) * SR); g = bp(noise(.012), 1200, 6500) * env(int(.012 * SR), .001, .01) * rng.uniform(.4, 1)
        put(s, i, g)
    s += .6 * lp(noise(d), 500) * expd(d, 14) * (tt(d) > .1)       # terre qui retombe
    return s * .8
def barrel():
    d = 1.4; s = clang(230, d, 1.0) * .8
    roll = lp(noise(d), 180) * (1 + .6 * np.sin(2 * np.pi * 7 * tt(d))) * env(int(d * SR), .2, .5)
    return s + roll * .9
def tire():
    d = 1.2; s = np.zeros(int(d * SR))
    for k, (t0, a) in enumerate([(0, 1), (.33, .7), (.58, .45), (.76, .25)]):
        g = modal([rng.uniform(70, 90), 140], [18, 30], [1, .3], .25) + .3 * lp(noise(.25), 400) * expd(.25, 30)
        i = int(t0 * SR); put(s, i, g * a)
    return s * 1.1

# ------------------------------------------------------------------ outils électriques
def motor(d, f0, f1, band, grit=.4):
    t = tt(d); f = np.linspace(f0, f1, len(t)) * (1 + .01 * np.sin(2 * np.pi * 13 * t))
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1; s = bp(saw + .3 * np.sign(np.sin(2 * np.pi * ph * 2)), *band)
    s += grit * bp(noise(d), band[0] * 2, band[1] * 2)
    return s
def screw():
    d = .2; s = motor(d, 210, 260, (250, 3500), .25) * env(int(d * SR), .01, .04)
    for k in range(6):                       # crantage de l'embout
        i = int((.02 + k * .028) * SR); g = click(.003, 3000, 8000) * .4; put(s, i, g)
    return s * .55
def drill():
    d = .34; s = motor(d, 120, 95, (150, 2200), .2) * env(int(d * SR), .02, .06)
    s += .9 * lp(noise(d), 600) * np.abs(np.sin(2 * np.pi * 18 * tt(d))) * env(int(d * SR), .05, .08)
    return s * .6
def grinder(d):
    t = tt(d); f = 2900 + 250 * np.exp(-t * 4) - 300 * np.clip((t - .1) / .2, 0, 1)
    ph = np.cumsum(f) / SR
    s = .35 * np.sin(2 * np.pi * ph) + .2 * np.sin(4 * np.pi * ph) + .12 * np.sin(6 * np.pi * ph)
    s += .9 * bp(noise(d), 2500, 9000) * (.7 + .3 * np.abs(lp(noise(d), 30)) * 8)
    sp = np.zeros(len(t))
    for k in range(int(d * 90)):
        i = int(rng.uniform(0, d) * SR); g = click(.002, 4000, 12000) * rng.uniform(.2, .9); put(sp, i, g[:len(sp) - i])
    s += sp * 1.2
    return s * env(len(t), .03, .12) * .55

# ------------------------------------------------------------------ continus
def washer(t0, t1):
    d = t1 - t0 + .3; t = tt(d)
    hiss = bp(noise(d), 3000, 8500) * .45 + bp(noise(d), 900, 3200) * .8
    splat = bp(noise(d), 300, 1800) * (.6 + .4 * np.abs(lp(noise(d), 40)) * 6)
    stroke = .75 + .25 * np.abs(np.sin(2 * np.pi * 1.25 * t))          # suit le va-et-vient de la lance
    pump = .18 * bp(np.sign(np.sin(2 * np.pi * 48 * t)), 40, 400)
    trig = np.ones(len(t)); x = rng.uniform(1.6, 2.4)                   # on relâche la gâchette de temps en temps
    while x < d - .5:
        g = rng.uniform(.18, .3); i0, i1 = int(x * SR), int((x + g) * SR); trig[i0:i1] = 0; x += g + rng.uniform(1.6, 2.6)
    trig = lp(trig, 25)
    return (hiss + splat * stroke) * trig * env(len(t), .08, .3) * .5 + pump * env(len(t), .3, .5) * .5
def roller(t0, t1):
    d = t1 - t0 + .2; t = tt(d)
    speed = np.abs(np.sin(2 * np.pi * .95 * t))
    squish = bp(noise(d), 180, 900) * (.3 + .7 * speed) * (.8 + .4 * np.abs(lp(noise(d), 60)) * 5)
    tack = bp(noise(d), 2000, 6000) * .15 * speed                       # la peinture qui colle
    return (squish + tack) * env(len(t), .1, .2) * 1.7
def fire(t0, d):
    t = tt(d); s = .25 * lp(noise(d), 180) * (.8 + .2 * np.sin(2 * np.pi * .3 * t))
    for k in range(int(d * 14)):
        i = int(rng.uniform(0, d) * SR); g = bp(noise(rng.uniform(.002, .01)), 1500, 9000) * rng.uniform(.1, 1) ** 2 * 1.6
        put(s, i, g[:len(s) - i])
    for k in range(int(d * 1.2)):
        i = int(rng.uniform(0, d) * SR); g = wood(rng.uniform(500, 900), .08, 1.5, .2) * .5; put(s, i, g[:len(s) - i])
    return s * env(len(t), 1.0, .5) * .55
def rain(d, ramp):
    t = tt(d); k = np.clip(t / ramp, 0, 1)
    bed = (lp(noise(d), 4500) * .35 + bp(noise(d), 300, 1200) * .25)
    drops = np.zeros(len(t))
    for j in range(int(d * 140)):
        i = int(rng.uniform(0, d) * SR); f = rng.uniform(1800, 5500)
        g = np.sin(2 * np.pi * f * tt(.012)) * np.exp(-tt(.012) * 400) * rng.uniform(.05, .35)
        put(drops, i, g[:len(drops) - i])
    roof = np.zeros(len(t))                                               # gouttes sur la tôle du toit
    for j in range(int(d * 18)):
        i = int(rng.uniform(0, d) * SR); g = modal([rng.uniform(900, 1600)], [80], [1], .05) * rng.uniform(.1, .3)
        put(roof, i, g[:len(roof) - i])
    return (bed + drops + roof) * k * .75
def wind(d, vol):
    t = tt(d); s = lp(noise(d), 700) * (.6 + .4 * np.sin(2 * np.pi * .13 * t + 1)) + .3 * bp(noise(d), 800, 2000) * (.5 + .5 * np.sin(2 * np.pi * .07 * t))
    return s * vol
def chirp():
    s = np.zeros(int(.8 * SR)); n = int(rng.integers(2, 6)); f0 = rng.uniform(2800, 4300)
    for k in range(n):
        d = rng.uniform(.05, .11); t = tt(d); f = f0 * (1 + rng.uniform(-.15, .25) * t / d) * (1 + .04 * np.sin(2 * np.pi * 40 * t))
        g = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2
        i = int(k * rng.uniform(.09, .15) * SR); put(s, i, g[:len(s) - i])
    return s * .08
def crow():
    d = .38; t = tt(d); f = 700 * (1 - .25 * t / d)
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (1 + .6 * np.sin(2 * np.pi * 31 * t))
    return bp(s, 500, 2500) * np.sin(np.pi * t / d) ** .6 * .16
def crickets(d, k_env):
    t = tt(d); s = np.zeros(len(t))
    for c in range(3):
        f = 4200 + c * 230; per = .55 + c * .13; ph0 = rng.uniform(0, per)
        gate = ((np.mod(t + ph0, per) < .1) & (np.mod((t + ph0) * 30, 1) < .5)).astype(float)
        s += np.sin(2 * np.pi * f * t) * lp(gate, 300) * .05
    return s * k_env(t)
def pop():
    d = .07; t = tt(d); f = 380 + 600 * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 60) * .35
def switch():
    s = np.zeros(int(.06 * SR)); g = click(.004, 1500, 7000) * 1.2; s[:len(g)] += g; i = int(.018 * SR); put(s, i, .6 * g)
    s += .3 * modal([2400], [150], [1], .06)
    return s * .8

def caulk(d=.75):
    t = tt(d); press = np.clip(np.sin(np.pi * t / d), 0, 1) ** .5
    wet = bp(noise(d), 150, 1100) * (.5 + .9 * np.abs(lp(noise(d), 35)) * 6)
    bub = np.zeros(len(t))
    for k in range(9):
        i = int(rng.uniform(.05, d - .05) * SR); g = pop() * rng.uniform(.15, .4); put(bub, i, g)
    return (wet * press * .9 + bub) * env(len(t), .03, .1)
def owl():
    s = np.zeros(int(1.6 * SR))
    for t0, d, f in ((0, .35, 420), (.55, .9, 400)):
        t = tt(d); g = np.sin(2 * np.pi * np.cumsum(f * (1 - .06 * t / d)) / SR) * np.sin(np.pi * t / d) ** 1.5
        put(s, int(t0 * SR), g * .12)
    return lp(s, 1500)
def leaves(d):
    t = tt(d); g = np.abs(lp(noise(d), 1.5)); g = g / (g.max() + 1e-9)
    return (bp(noise(d), 1500, 7000) * .35 + lp(noise(d), 500) * .35) * (.35 + .65 * g)

# ------------------------------------------------------------------ partition
P = lambda: rng.uniform(-.35, .35)
on = {}
for e in EV:
    t, s, v = e["t"], e["s"], e.get("v", 1.0)
    if s in ("karcher_on", "rouleau_on", "feu_on", "pluie_on"): on[s] = t; continue
    if s == "karcher_off": add(washer(on["karcher_on"], t), on["karcher_on"], 1.0, .1); continue
    if s == "rouleau_off": add(roller(on["rouleau_on"], t), on["rouleau_on"], 1.0, .1); continue
    fn = {"porte": old_door, "arrache": pluck, "tonneau": barrel, "pneu": tire, "craque": crack, "racle": scrape,
          "tole": sheet, "vitre": glass, "perceuse": drill, "poutre": thunk, "planche": board, "visseuse": screw,
          "marteau": hammer, "grince": creak_wood, "toc": toc, "buche": log_clonk, "pop": pop, "interrupteur": switch}.get(s)
    if s == "meuleuse": add(grinder(e.get("d", 1.0)), t, v, P()); continue
    if s == "clips":
        for k in range(8): add(click(.004, 2500, 9000) * .5, t + k * .05, v, -.5 + k * .14)
        continue
    if s == "guirlande":
        for k in range(15): add(modal([rng.uniform(3000, 3600)], [90], [1], .08) * .1, t + k * .06, v, -.6 + k * .085)
        continue
    if fn: add(fn(), t, v, P())
    if s == "vitre":                         # pose du cadre : mastic puis deux tocs de calage
        add(caulk(), t + .3, .9, .2); add(toc(), t + 1.1, .5, .1); add(toc(), t + 1.25, .4, .1)

if "feu_on" in on: add(fire(on["feu_on"], DUR - on["feu_on"] + .5), on["feu_on"], 1.0, -.15)
if "pluie_on" in on: add(rain(DUR - on["pluie_on"] + .5, 2.0), on["pluie_on"], 1.0, 0)
# ambiance : vent et corbeaux du terrain abandonné, oiseaux le jour, grillons le soir
w = wind(DUR + .5, 1.0) * np.interp(tt(DUR + .5), [0, 8.5, 10.5, 51, 55, DUR + .5], [.55, .55, .12, .12, .25, .3])
add(w, 0, .6, 0)
for t0 in (.6, 2.3): add(crow(), t0, 1.0, .4); add(crow(), t0 + .45, .8, .4)
t0 = 9.5
while t0 < 51:
    add(chirp(), t0, rng.uniform(.6, 1.1), rng.uniform(-.8, .8)); t0 += rng.uniform(.8, 2.4)
add(leaves(DUR + .5) * np.interp(tt(DUR + .5), [0, 8.5, 10.5, 51, 53, DUR + .5], [0, 0, .5, .5, .15, .1]), 0, .5, 0)
add(crickets(10.7, lambda t: np.interp(t, [0, 1.2, 4, 10.7], [0, 1, .8, .35])), 51.8, 3.0, .2)
add(owl(), 52.3, 1.0, -.5)

# ------------------------------------------------------------------ sortie
mix = mix[:int(DUR * SR)]
mix /= max(1e-9, np.abs(mix).max()) / .9
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open(OUT, "wb") as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())
print("ok", OUT, f"{DUR:.1f} s", len(EV), "événements")
