#!/usr/bin/env python3
# Épisode 14 « UN VIEUX HANGAR À BATEAUX → MAISON DU LAC » : mêmes recettes que sfx13.py (clapotis ajouté pour l étang).
"""Les Chantiers de Roger, épisode 12 « UN VIEIL ATELIER ABANDONNÉ → GUINGUETTE D'ÉTÉ » (copie de sfx11.py) ; ancien en-tête : épisode 9 « UNE ÉCOLE ABANDONNÉE → BIBLIOTHÈQUE D'HIVER » : bruitages
(copie de sfx7.py : mêmes recettes ; la scène 9 n'utilise que des sons déjà définis).
Reprend tout le moteur de sfx6.py (mêmes niveaux, même chaîne de mixage, mêmes ambiances) et ajoute deux recettes :
  'baie'      HÉROS 1 : la baie vitrée géante se pose dans l'ouverture (coup sourd du gros cadre, joint qui couine,
              le grand verre qui chante, succion des ventouses) ;
  'coulisse'  HÉROS 2 : la porte coulissante de grange roule sur son rail (roulettes d'acier qui ronronnent en suivant
              la vitesse, cliquetis des joints de rail, souffle du grand vantail) puis l'amorti en fin de course
              (TOUM de bois doux, clonk de la butée, petit rebond).
Usage : python3 sfx8.py <dossier>   (events.json + meta.json -> sons.wav)
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx6 as X
from sfx6 import buf, put, tt, noise, lp, bp, hp, env, expd, modal, click, wood, iron, glass_tink, squeak, U, N, SR, slow, hump


def r_baie(e):
    """la baie se pose (t = contact) : léger frottement d'approche, THOOM grave du cadre lourd, joint caoutchouc qui
    couine, le grand verre chante (modes graves de plaque + tintement), deux « fwip » de ventouses"""
    x = .12; out = buf(x + 1.6)
    put(out, 0, bp(noise(x), 300, 1800) * (tt(x) / x) ** 2, .15)
    put(out, x, modal([U(62, 70), U(128, 140), U(205, 220)], [7, 11, 16], [1, .5, .3], 1.0), 1.1)
    put(out, x, lp(noise(.3), 160) * expd(.3, 14), .7); put(out, x, click(.004, 900, 5000), .6)
    put(out, x + .003, wood(U(230, 270), .35, .8, 1.2), .6)
    put(out, x + .002, glass_tink(U(820, 900), 1.4, .45), .35); put(out, x + .01, glass_tink(U(1900, 2100), 1.0, .6), .25)
    d = .18; t = tt(d)
    put(out, x + .08, squeak(np.full(len(t), 700.0) * (1 + .1 * t / d), .2, .04, (900, 4500)) * hump(t, d, .8), .12)
    return out, x


def r_coulisse(e):
    """la porte coulissante roule (d = durée de la course, profil eInOut) puis s'amortit en butée à t + d"""
    d = e.d or 1.6; L = d + 1.2; out = buf(L); t = tt(d); u = t / d
    v = 6 * u * (1 - u)                                      # vitesse (dérivée de eInOut ≈ cloche), max 1.5
    v = v / v.max()
    rumble = lp(noise(d), 180) * 1.4 + .6 * bp(noise(d), 180, 600)
    ph = np.cumsum(14 + 26 * v) / SR                         # rotation des roulettes
    tick = (np.sin(2 * np.pi * ph) > .96).astype(float)
    tick = bp(tick, 1800, 6000) * 1.2
    hum = np.sin(2 * np.pi * np.cumsum(90 + 70 * v) / SR) * .25 + np.sin(2 * np.pi * np.cumsum(181 + 140 * v) / SR) * .1
    air = bp(noise(d), 400, 2500) * .25
    put(out, 0, (rumble * .7 + hum + tick * .4 + air) * (v ** 1.2) * env(len(t), .06, .05), .9)
    # joints de rail : deux petits clacs quand les vantaux passent
    for k in (.3, .62):
        put(out, d * k, click(.003, 1500, 7000), .5); put(out, d * k, iron(U(900, 1100), .15, 2.0, 5), .12)
    # butée : TOUM de bois amorti + clonk de fer + petit rebond
    put(out, d, wood(U(120, 140), .6, .7, 1.6), 1.0); put(out, d, lp(noise(.25), 170) * expd(.25, 16), .5)
    put(out, d + .004, iron(U(380, 440), .4, 2.2, 6), .25); put(out, d + .002, wood(U(320, 380), .25, 1.0, .4), .45)
    put(out, d + .16, wood(U(300, 360), .15, .8, .3), .25)
    return out


X.SONS["baie"] = X.S(r_baie, db=-3.0, spread=0, rev=.12)
X.SONS["coulisse"] = X.S(r_coulisse, db=-5.0, spread=0, rev=.08, side=False)
X.BRIEF |= {"baie", "coulisse", "tole", "pied_de_biche", "grince", "poutre", "ponceuse", "craque", "zinc", "treuil",
            "brillance", "pop", "loquet", "planche", "plaid", "poele", "tuyau", "feu_on", "douve", "clips", "poele_allume", "remplissage", "bulles", "bulles_on"}

if __name__ == "__main__":
    X.main()
