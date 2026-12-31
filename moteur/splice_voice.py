"""Remplace une phrase d'une voix roger_tts par une phrase régénérée seule (sans déformer la voix).

Usage : python3 splice_voice.py voix.wav voix_words.json i0 i1 neuf.wav neuf_words.json sortie.wav sortie_words.json
  - i0..i1 : indices (inclus) des mots de la phrase à remplacer dans voix_words.json (mots de type « word ») ;
  - on coupe l'ancienne voix de (début du mot i0 - PRE) à (fin du mot i1 + POST), on y met la nouvelle phrase coupée de la même façon,
    et tous les temps des mots suivants sont décalés de la différence de durée.
"""
import sys, json
import numpy as np
from scipy.io import wavfile
PRE, POST = 0.06, 0.15

def load(p):
    sr, x = wavfile.read(p); x = x.astype(np.float64) / (32768.0 if x.dtype == np.int16 else 1.0)
    return sr, (x.mean(1) if x.ndim > 1 else x)

def main():
    a_wav, a_js, i0, i1, b_wav, b_js, o_wav, o_js = sys.argv[1:9]; i0, i1 = int(i0), int(i1)
    sr, A = load(a_wav); srb, B = load(b_wav); assert sr == srb
    ja = json.load(open(a_js, encoding='utf-8')); jb = json.load(open(b_js, encoding='utf-8'))
    wa = [w for w in ja['words'] if w.get('type') == 'word']; wb = [w for w in jb['words'] if w.get('type') == 'word']
    a0, a1 = max(0.0, wa[i0]['start'] - PRE), wa[i1]['end'] + POST     # max : phrase en tout début de voix (i0 = 0)
    b0, b1 = max(0.0, wb[0]['start'] - PRE), wb[-1]['end'] + POST
    seg = B[max(0, int(b0 * sr)):int(b1 * sr)].copy()
    f = int(0.01 * sr); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    out = np.concatenate([A[:int(a0 * sr)], seg, A[int(a1 * sr):]])
    d = len(seg) / sr - (a1 - a0)
    new = [dict(w) for w in wa[:i0]]
    new += [dict(w, start=round(w['start'] - b0 + a0, 3), end=round(w['end'] - b0 + a0, 3)) for w in wb]
    new += [dict(w, start=round(w['start'] + d, 3), end=round(w['end'] + d, 3)) for w in wa[i1 + 1:]]
    wavfile.write(o_wav, sr, out.astype(np.float32))
    json.dump(dict(ja, words=new), open(o_js, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'phrase remplacée ({i1 - i0 + 1} -> {len(wb)} mots), décalage {d:+.2f} s, durée {len(out) / sr:.2f} s')

if __name__ == '__main__':
    main()
