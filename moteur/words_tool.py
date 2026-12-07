"""Temps des mots ElevenLabs (words.json de Scribe) -> module w_<nom>.py, avec option d'étirement de la voix.

Usage :
  python3 words_tool.py words.json voix.mp3 w_nom.py voix_out.wav [tempo] [t1:pause1,t2:pause2,...]
- tempo < 1 ralentit légèrement la voix (atempo, hauteur conservée) ;
- chaque t:pause insère un silence de `pause` secondes à l'instant t (temps d'origine, à placer entre deux phrases).
Le module écrit WORDS (mot, début, fin), VEND, et M(t) qui convertit un temps d'origine en temps final.
"""
import sys, json, subprocess
import numpy as np

SR = 48000

def main():
    wj, mp3, out_py, out_wav = sys.argv[1:5]
    tempo = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
    pauses = []
    if len(sys.argv) > 6 and sys.argv[6]:
        pauses = sorted((float(a), float(b)) for a, b in (x.split(':') for x in sys.argv[6].split(',')))
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', mp3, '-af', f'atempo={tempo}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    a = np.frombuffer(raw, np.float32).astype(float)
    def M(t):
        return t / tempo + sum(p for tp, p in pauses if t >= tp)
    segs = []; prev = 0
    for tp, p in pauses:
        k = int(tp / tempo * SR); segs += [a[prev:k], np.zeros(int(p * SR))]; prev = k
    segs.append(a[prev:])
    y = np.concatenate(segs)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', str(SR), '-ac', '1', '-i', '-', out_wav], input=y.tobytes(), check=True)
    words = [w for w in json.load(open(wj))['words'] if w.get('type') == 'word' and w['text'].strip(':;') != '']
    W = [(w['text'], round(M(w['start']), 3), round(M(w['end']), 3)) for w in words]
    with open(out_py, 'w') as f:
        f.write('"""Temps des mots (ElevenLabs Scribe), convertis par words_tool.py."""\n')
        f.write(f'TEMPO = {tempo}\nPAUSES = {pauses!r}\n')
        f.write('def M(t):\n    return t / TEMPO + sum(p for tp, p in PAUSES if t >= tp)\n')
        f.write('WORDS = [\n' + ''.join(f'    ({w!r}, {s}, {e}),\n' for w, s, e in W) + ']\n')
        f.write(f'VEND = {W[-1][2]}\n')
    print('voix', round(len(y) / SR, 2), 's ; VEND', W[-1][2])

if __name__ == '__main__':
    main()
