"""Début nerveux (playbook du 13 déc.) : dans les 10 premières secondes, ramène à 0,20 s les silences après « . » et « ! ».

Usage : python3 tighten.py voix.wav voix_words.json voix_t.wav voix_t_words.json [limite=10] [silence=0.20]
On coupe le milieu du silence entre la fin du mot ponctué et le début du mot suivant (temps de voix_words.json),
sans toucher à la voix elle-même ; les temps des mots suivants sont décalés d'autant.
"""
import sys, json
import numpy as np
import soundfile as sf

def main():
    wav, wj, owav, owj = sys.argv[1:5]
    lim = float(sys.argv[5]) if len(sys.argv) > 5 else 10.0
    tgt = float(sys.argv[6]) if len(sys.argv) > 6 else 0.20
    a, sr = sf.read(wav, dtype='float32')
    data = json.load(open(wj, encoding='utf-8'))
    words = [w for w in data['words'] if w.get('type') == 'word']
    cuts = []                                   # (début de coupe, durée) en secondes, temps d'origine
    for w, n in zip(words, words[1:]):
        if w['end'] > lim: break
        if w['text'].rstrip(' »')[-1:] in '.!':
            gap = n['start'] - w['end']
            if gap > tgt + 0.02:
                d = gap - tgt; c0 = w['end'] + tgt / 2
                cuts.append((c0, d))
    out = []; prev = 0
    for c0, d in cuts:
        i0 = int(c0 * sr); i1 = int((c0 + d) * sr)
        out.append(a[prev:i0]); prev = i1
    out.append(a[prev:])
    y = np.concatenate(out)
    def M(t):
        return t - sum(d for c0, d in cuts if t >= c0 + d) - sum(t - c0 for c0, d in cuts if c0 < t < c0 + d)
    for w in data['words']:
        for k in ('start', 'end'):
            if k in w: w[k] = round(M(w[k]), 3)
    sf.write(owav, y, sr)
    json.dump(data, open(owj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(cuts)} silences raccourcis, {sum(d for _, d in cuts):.2f} s gagnées ; voix {len(a) / sr:.2f} -> {len(y) / sr:.2f} s')

if __name__ == '__main__':
    main()
