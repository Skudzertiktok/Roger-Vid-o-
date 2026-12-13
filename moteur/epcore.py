"""Noyau commun des épisodes : sous-titres, particules, rendu des images, son, encodage."""
import os, sys, math, subprocess
import numpy as np
from PIL import Image
from assets import *
import ov
import aud

W, H = 1080, 1920
FPS = int(os.environ.get('FPS', '30'))
SS = int(os.environ.get('SS', '2'))

def at(tv, a, b): return clamp01((tv - a) / (b - a))

def build_subs(words, merges):
    toks = []; i = 0
    while i < len(words):
        done = False
        for seq, rep in merges:
            if tuple(w[0] for w in words[i:i + len(seq)]) == seq:
                toks.append([rep, words[i][1], words[i + len(seq) - 1][2]]); i += len(seq); done = True; break
        if done: continue
        w, s, e = words[i]
        if w == '?':
            if toks and e - toks[-1][2] < 0.6: toks[-1][0] += ' ?'; toks[-1][2] = e
            i += 1; continue
        t = w.strip(',.…:;').upper()
        if t: toks.append([t, s, e])
        i += 1
    for k, tk in enumerate(toks):
        nxt = toks[k + 1][1] if k + 1 < len(toks) else tk[2] + 0.5
        tk[2] = nxt if nxt - tk[2] < 0.45 else tk[2] + 0.3
        tk[2] = max(tk[2], tk[1] + 0.1)
    return toks

# ---------------------------------------------------------------- particules
_PC = {}
def puffm(col, emit=0.45):
    k = tuple(np.round(col, 2)) + (emit,)
    if k not in _PC: _PC[k] = puff(1.0, np.asarray(col), emit=emit)
    return _PC[k]

def smoke(tv, t0, t1, src, rate, life, vel, spread, r0, r1, c0, c1, seed, M=np.eye(4), emit=0.45):
    rng = np.random.default_rng(seed); n = int((t1 - t0) * rate) + 1
    offs = rng.uniform(-1, 1, (n, 3)); ph = rng.uniform(0, 6.3, n); out = []
    src = np.asarray(src, float); vel = np.asarray(vel, float)
    for i in range(n):
        tb = t0 + i / rate; age = tv - tb
        if age < 0 or age > life: continue
        u = age / life
        p = src + vel * age + offs[i] * spread * (0.4 + u) + np.array([0.05 * math.sin(age * 3 + ph[i]), 0, 0.05 * math.cos(age * 2.4 + ph[i])])
        r = (r0 + (r1 - r0) * ease_out(u)) * (1 - clamp01((u - 0.82) / 0.18))
        if r < 0.004: continue
        col = lerp(np.asarray(c0, float), np.asarray(c1, float), round(u * 3) / 3)
        out.append((puffm(col, emit), ch(M, T(*p), S(r))))
    return out

def drops(tv, t0, t1, srcs, every, seed, g=9.0, floor=0.0, M=np.eye(4), mesh=None, vel=(0, 0, 0)):
    out = []; rng = np.random.default_rng(seed); srcs = np.asarray(srcs, float)
    n = int((t1 - t0) / every) + 1; pick = rng.integers(0, len(srcs), n); jit = rng.uniform(-0.02, 0.02, (n, 3))
    mesh = DROP if mesh is None else mesh
    for i in range(n):
        tb = t0 + i * every; age = tv - tb
        if age < 0 or tb > t1: continue
        p = srcs[pick[i]] + jit[i] * [1, 0, 1] + np.asarray(vel) * age
        y = p[1] - 0.5 * g * age * age
        if y < floor: continue
        out.append((mesh, ch(M, T(p[0], y, p[2]), S(1, 1.3, 1))))
    return out

def rog(**kw):
    items, anc = roger(kw); return items, anc

def proj(cam, p):
    q, _ = cam.project(p, W, H); return q[0, 0], q[0, 1]

# ---------------------------------------------------------------- image
class Ep:
    pass

def frame(ep, i):
    t = i / FPS; tv = max(0.0, t - ep.OFF)
    fn = next(f for end, f in ep.SHOTS if tv < end)
    items, cam, env, post = fn(tv)
    RW = int(os.environ.get('RW', str(W)))
    img = render(items, cam, env, RW, RW * 16 // 9, SS)
    if RW != W: img = img.resize((W, H), Image.BICUBIC)
    img = img.convert('RGBA')
    post(img, cam)
    h1, h2, hend = ep.HOOK
    if tv < hend:
        out = at(tv, hend - 0.2, hend)
        ov.paste(img, ov.text_img(h1, 100, ov.WHITE), W / 2, 250, scale=ov.pop(t - 0.05) * (1 - out))
        ov.paste(img, ov.text_img(h2, 100, ov.YEL), W / 2, 380, scale=ov.pop(t - 0.45) * (1 - out))
    c1, c2, cst = ep.CTA
    if tv >= cst:
        ov.paste(img, ov.text_img(c1, 96, ov.WHITE), W / 2, 250, scale=ov.pop(tv - cst))
        ov.paste(img, ov.text_img(c2, 96, ov.YEL), W / 2, 375, scale=ov.pop(tv - cst - 0.3))
    if tv >= ep.VEND + 0.2:
        ov.paste(img, ov.pill("DIS-LE EN COMMENTAIRE", 50, ov.ORANGE), W / 2, 1420, scale=ov.pop(tv - ep.VEND - 0.2))
    for w, s, e in ep.SUBS:
        if s <= tv < e:
            col = ov.YEL if w in ep.HL else ov.WHITE
            sy = ep.sub_y(tv) if hasattr(ep, 'sub_y') else 1080
            ov.paste(img, ov.text_img(w, 118 if len(w) < 11 else 96, col), W / 2, sy, scale=ov.pop(tv - s, 0.1))
            break
    ov.vignette(img, 0.3)
    return img.convert('RGB')

def _render_range(args):
    modname, a, b, path = args
    ep = __import__(modname)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', os.environ.get('PRESET', 'medium'), '-crf', '19', '-pix_fmt', 'yuv420p', path], stdin=subprocess.PIPE)
    for i in range(a, b): p.stdin.write(frame(ep, i).tobytes())
    p.stdin.close(); p.wait(); return path

def build_audio(ep, voice_path, out_wav):
    SR = aud.SR; DUR = ep.OFF + ep.VEND + ep.TAIL; N = int((DUR + 0.5) * SR)
    vo = np.zeros(N); fx = np.zeros(N)
    if voice_path and os.path.exists(voice_path):
        raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', voice_path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
        aud.place(vo, np.frombuffer(raw, np.float32).astype(float), ep.OFF)
    P = lambda clip, tv, g=1.0: aud.place(fx, clip, tv + ep.OFF, g)
    for c in [s for s, _ in ep.SHOTS[:-1]]: P(aud.whoosh(), c - 0.28, 0.35)
    ep.sfx(P)
    mu = aud.music(N / SR)
    envv = np.sqrt(np.convolve(vo ** 2, np.ones(2400) / 2400, 'same')); duck = 1 - 0.55 * np.clip(envv / 0.03, 0, 1)
    tail = np.clip((np.arange(N) / SR - (ep.OFF + ep.VEND)) / 0.5, 0, 1)
    mix = vo * 1.0 + fx * 0.32 + mu * duck * (0.085 + 0.06 * tail)
    mix *= np.clip((DUR - np.arange(N) / SR) / 0.8, 0, 1)
    mix = mix / max(1e-9, np.abs(mix).max()) * 0.9
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', str(SR), '-ac', '1', '-i', '-', out_wav], input=mix.tobytes(), check=True)

def main(modname):
    from multiprocessing import Pool
    ep = __import__(modname)
    mode = sys.argv[1]
    if mode == 'stills':
        ts = [float(x) for x in sys.argv[2].split(',')]
        ims = []
        for tv in ts:
            im = frame(ep, int(round((tv + ep.OFF) * FPS))); ims.append(im.resize((300, 533)))
        cols = min(len(ims), 6); rows = (len(ims) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * 300, rows * 533))
        for k, im in enumerate(ims): sheet.paste(im, ((k % cols) * 300, (k // cols) * 533))
        sheet.save(sys.argv[3] if len(sys.argv) > 3 else f'sheet_{modname}.png')
    elif mode == 'mux':
        voice = sys.argv[2]; out = sys.argv[3]; vid = f'tmp_{modname}_video.mp4'; wav = f'tmp_{modname}_mix.wav'
        build_audio(ep, voice, wav)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vid, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                        '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
        print(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size', '-of', 'csv=p=0', out]).decode())
    elif mode == 'video':
        voice = sys.argv[2]; out = sys.argv[3]
        DUR = ep.OFF + ep.VEND + ep.TAIL
        n = int(DUR * FPS); k = int(os.environ.get('POOL', '2')); parts = int(os.environ.get('PARTS', '10'))
        edges = np.linspace(0, n, parts + 1).astype(int)
        jobs = [(modname, edges[j], edges[j + 1], os.path.abspath(f'tmp_{modname}_{j:02d}.mp4')) for j in range(parts)]
        with Pool(k) as p: paths = p.map(_render_range, jobs, chunksize=1)
        lst = f'parts_{modname}.txt'; open(lst, 'w').write(''.join(f"file '{q}'\n" for q in paths))
        vid = f'tmp_{modname}_video.mp4'; wav = f'tmp_{modname}_mix.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', vid], check=True)
        if not os.path.exists(voice): print('video only'); return
        build_audio(ep, voice, wav)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vid, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                        '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
        print(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size', '-of', 'csv=p=0', out]).decode())

def build_bed(ep, out_wav):
    """Bruitages + musique (sans la voix), musique baissée pendant la parole d'après les temps des mots."""
    SR = aud.SR; DUR = ep.OFF + ep.VEND + ep.TAIL; N = int((DUR + 0.5) * SR)
    fx = np.zeros(N)
    P = lambda clip, tv, g=1.0: aud.place(fx, clip, tv + ep.OFF, g)
    for c in [s for s, _ in ep.SHOTS[:-1]]: P(aud.whoosh(), c - 0.28, 0.35)
    ep.sfx(P)
    mu = aud.music(N / SR)
    mask = np.zeros(N)
    for w, s, e in ep.WORDS:
        a = int(max(0, (s + ep.OFF - 0.12)) * SR); b = int(min(N, (e + ep.OFF + 0.15) * SR)); mask[a:b] = 1
    k = int(0.12 * SR); mask = np.convolve(mask, np.ones(k) / k, 'same')
    duck = 1 - 0.55 * mask
    tail = np.clip((np.arange(N) / SR - (ep.OFF + ep.VEND)) / 0.5, 0, 1)
    bed = fx * 0.32 + mu * duck * (0.085 + 0.06 * tail)
    bed *= np.clip((DUR - np.arange(N) / SR) / 0.8, 0, 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s24le', out_wav], input=bed.tobytes(), check=True)
    return float(np.abs(bed).max())

def make_bed_video(modname, out):
    ep = __import__(modname)
    wav = f'tmp_{modname}_bed.wav'; pk = build_bed(ep, wav)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'tmp_{modname}_video.mp4', '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                    '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', out], check=True)
    return pk
