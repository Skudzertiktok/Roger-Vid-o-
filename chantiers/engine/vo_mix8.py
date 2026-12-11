#!/usr/bin/env python3
"""Épisode 8 (station-service → café d'hiver) : voix off de Roger (voix D, une seule génération) découpée en répliques et posée sur la vidéo.

Usage : python3 vo_mix8.py <dossier> <voix.wav> <voix_words.json> <script.txt> [<voix2.wav> <words2.json> <script2.txt>]
  - script.txt : une réplique par ligne (le texte de la génération) ;
  - voix_words.json (format Scribe de voix/roger_tts.py) : les mots du script, dans l'ordre, avec leurs temps ;
  - chaque réplique est coupée dans voix.wav (de son premier mot - PRE à son dernier mot + POST), sans aucune
    déformation, puis posée dans la vidéo à son départ (CUES : départ du premier mot, ou mot-repère calé sur une action) ;
  - mix (bruitages baissés sous la voix) et sous-titres mot à mot : même code que vo_mix.py.
Sorties : <dossier>/mix.wav, <dossier>/voix.wav, <dossier>/capt/, <dossier>/vo_lines.json (répliques et temps).
"""
import json, os, re, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly
import vo_mix as V

SR = V.SR
PRE, POST = .06, .14
# (départ du premier mot) ou ("mot-repère", instant) : le mot de la réplique qui doit tomber sur l'action
CUES = [1.15, 4.6, (("solide.",), 13.75), 14.6, 18.0, 22.6, 30.45, 35.8, (("couronne,",), 43.45), (("allume.",), 50.15),
        (("s'illumine.",), 53.4), 58.7]
# 2e génération facultative (répliques refaites) : ligne j du 2e script -> réplique i
REPLACE = {0: 1, 1: 2}   # vo8b : répliques 2 et 3 réécrites (« pompes rouillées », « auvent » mal prononcés)


def tokens(line):
    out = []
    for tok in line.split():
        if out and not re.search(r"[\wÀ-ÿœæ]", tok): out[-1] += " " + tok
        else: out.append(tok)
    return out


def load_wav(p):
    sr, x = wavfile.read(p)
    x = x.astype(np.float64) / (32768.0 if x.dtype == np.int16 else 1.0)
    if x.ndim > 1: x = x.mean(axis=1)
    if sr != SR: x = resample_poly(x, SR, sr)
    return x


def main():
    D = sys.argv[1]
    srcs = [sys.argv[2:5]] + ([sys.argv[5:8]] if len(sys.argv) >= 8 else [])
    parsed = []                                  # par génération : [(texte, mots, audio)]
    for wav, wj, sc in srcs:
        txts = [l.strip() for l in open(sc, encoding="utf-8") if l.strip()]
        words = [w for w in json.load(open(wj, encoding="utf-8"))["words"] if w.get("type") == "word"]
        audio = load_wav(wav); k = 0; out = []
        for txt in txts:
            n = len(tokens(txt)); ws = words[k:k + n]; k += n
            assert len(ws) == n, f"{sc} : « {txt} » : mots manquants"
            out.append((txt, ws, audio))
        if k != len(words): print(f"attention : {len(words) - k} mots non attribués dans {wj}")
        parsed.append(out)
    chosen = list(parsed[0])
    if len(parsed) > 1:
        for j, i in REPLACE.items(): chosen[i] = parsed[1][j]; print(f"  réplique {i + 1} remplacée : {parsed[1][j][0]}")
    lines = []
    for i, (txt, ws, audio) in enumerate(chosen):
        a0 = ws[0]["start"]
        w = [[x["text"], round(x["start"] - a0, 3), round(x["end"] - a0, 3)] for x in ws]
        cue = CUES[i]
        if isinstance(cue, tuple):
            j = next(j for j, x in enumerate(w) if x[0].strip().lower() in [c.lower() for c in cue[0]])
            start = cue[1] - w[j][1]
        else: start = cue
        lines.append({"id": f"e8_{i + 1:02d}", "start": round(start, 3), "w": w, "src": (a0, ws[-1]["end"]), "txt": txt, "audio": audio})
    # pas de chevauchement ; la dernière réplique finit avant 62.3 s
    for i in range(len(lines) - 1):
        end = lines[i]["start"] + lines[i]["w"][-1][2] + .15
        if end > lines[i + 1]["start"]: print(f"  décale {lines[i + 1]['id']} : {lines[i + 1]['start']:.2f} -> {end:.2f}"); lines[i + 1]["start"] = round(end, 3)
    last = lines[-1]; over = last["start"] + last["w"][-1][2] - 62.2
    if over > 0: last["start"] = round(last["start"] - over, 3); print(f"  dernière réplique avancée à {last['start']:.2f}")

    sr, s = wavfile.read(os.path.join(D, "sons.wav")); assert sr == SR
    sfx = s.astype(np.float64) / (32768.0 if s.dtype == np.int16 else 1.0)
    N = len(sfx); dur = N / SR
    p_sfx = V.chan_power(sfx); L_sfx = V.integrated(p_sfx)
    hp = butter(2, 80, "highpass", fs=SR, output="sos")
    # niveau commun pour toute la voix (une seule génération : on garde ses nuances d'une réplique à l'autre)
    segs = []
    for L in lines:
        a, b = L["src"]; i0, i1 = int((a - PRE) * SR), int((b + POST) * SR)
        v = sosfilt(hp, L["audio"][max(0, i0):i1].copy())
        nfi, nfo = int(.01 * SR), int(.04 * SR)
        v[:nfi] *= np.linspace(0, 1, nfi); v[-nfo:] *= np.linspace(1, 0, nfo)
        segs.append(v)
    Lv = V.integrated(V.chan_power(np.concatenate(segs)))
    g = 10 ** ((L_sfx + V.VOICE_OVER - Lv) / 20)
    voice = np.zeros(N); duck = np.ones(N); tt = np.arange(N) / SR
    print(f"bruitages : {L_sfx:.1f} LUFS ; voix {Lv:.1f} -> {L_sfx + V.VOICE_OVER:.1f}")
    for li, (L, v) in enumerate(zip(lines, segs)):
        v = v * g; i0 = int(round((L["start"] - PRE) * SR)); n = min(len(v), N - i0); voice[i0:i0 + n] += v[:n]
        a = L["start"] - .03; b = L["start"] + L["w"][-1][2] + .10
        ia, ib = int(a * SR), int(b * SR)
        z = V.blocks(p_sfx[ia:ib], int(.2 * SR), int(.05 * SR))
        L_line = float(np.percentile(V.lufs(z), 75))
        d = float(np.clip(V.CLEAR - (L_sfx + V.VOICE_OVER - L_line), V.DUCK_MIN, V.DUCK_MAX)); gmin = 10 ** (-d / 20)
        rel = V.REL
        cur = np.where(tt < a, 1 - (1 - gmin) * V.smooth((tt - (a - V.ATT)) / V.ATT),
                       np.where(tt <= b, gmin, 1 - (1 - gmin) * (1 - V.smooth((tt - b) / rel))))
        duck = np.minimum(duck, cur)
        print(f"  {L['id']}  {L['start']:6.2f}-{b:6.2f}  baisse {d:4.1f} dB  {L['txt']}")
    mix = sfx * duck[:, None] + voice[:, None]
    mix *= 10 ** ((V.MIX_LUFS - V.integrated(V.chan_power(mix))) / 20)
    wavfile.write(os.path.join(D, "mix.wav"), SR, mix.astype(np.float32))
    wavfile.write(os.path.join(D, "voix.wav"), SR, voice.astype(np.float32))
    print(f"mix : crête {20 * np.log10(np.abs(mix).max()):.1f} dBFS")
    G = V.caption_groups(lines)
    ns, nF = V.write_captions(G, D, dur)
    print(f"sous-titres : {len(G)} groupes, {ns} images distinctes, {nF} images")
    json.dump([{k: L[k] for k in ("id", "start", "txt", "w")} for L in lines], open(os.path.join(D, "vo_lines.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
