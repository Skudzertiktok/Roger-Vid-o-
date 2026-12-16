"""Temps de mots provisoires (3,1 mots/s) depuis un script, pour mettre au point un épisode avant la voix : python3 fake_words.py script.txt w_nom.py"""
import sys, re
txt = open(sys.argv[1], encoding='utf-8').read().split()
W = []; t = 0.0
for w in txt:
    if w in ('?', '!', ':', ';'):
        if W and w in '?!': W[-1] = (W[-1][0] + ' ' + w, W[-1][1], W[-1][2])
        t += 0.25; continue
    d = 0.28 + 0.02 * len(w); W.append((w, round(t, 3), round(t + d, 3))); t += d + (0.3 if w[-1] in '.,' else 0.02)
with open(sys.argv[2], 'w') as f:
    f.write('TEMPO = 1.0\nPAUSES = []\ndef M(t):\n    return t\nWORDS = [\n' + ''.join(f'    ({w!r}, {s}, {e}),\n' for w, s, e in W) + f']\nVEND = {W[-1][2]}\n')
print(W[-1][2])
