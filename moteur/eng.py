"""Petit moteur 3D low-poly (peintre + PIL), style cartoon jeu mobile."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# ---------------------------------------------------------------- matrices
def T(x, y, z):
    M = np.eye(4); M[:3, 3] = (x, y, z); return M

def S(x, y=None, z=None):
    y = x if y is None else y; z = x if z is None else z
    return np.diag([x, y, z, 1.0])

def Rx(a):
    c, s = math.cos(a), math.sin(a); M = np.eye(4); M[1, 1] = c; M[1, 2] = -s; M[2, 1] = s; M[2, 2] = c; return M

def Ry(a):
    c, s = math.cos(a), math.sin(a); M = np.eye(4); M[0, 0] = c; M[0, 2] = s; M[2, 0] = -s; M[2, 2] = c; return M

def Rz(a):
    c, s = math.cos(a), math.sin(a); M = np.eye(4); M[0, 0] = c; M[0, 1] = -s; M[1, 0] = s; M[1, 1] = c; return M

def ch(*Ms):
    R = np.eye(4)
    for M in Ms: R = R @ M
    return R

def hexc(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])

def lerp(a, b, u): return a + (b - a) * u
def clamp01(u): return max(0.0, min(1.0, u))
def ease(u): u = clamp01(u); return u * u * (3 - 2 * u)
def ease_out(u): u = clamp01(u); return 1 - (1 - u) ** 3
def back_out(u, k=1.7):
    u = clamp01(u); u -= 1; return 1 + u * u * ((k + 1) * u + k)
def bounce(u):
    u = clamp01(u)
    if u < 1 / 2.75: return 7.5625 * u * u
    if u < 2 / 2.75: u -= 1.5 / 2.75; return 7.5625 * u * u + .75
    if u < 2.5 / 2.75: u -= 2.25 / 2.75; return 7.5625 * u * u + .9375
    u -= 2.625 / 2.75; return 7.5625 * u * u + .984375

# ---------------------------------------------------------------- meshes
class Mesh:
    def __init__(self, V, F, C, cull=True, cast=True, emit=0.0, layer=2):
        self.V = np.asarray(V, float).reshape(-1, 3)
        self.F = np.asarray(F, int).reshape(-1, 3)
        C = np.asarray(C, float)
        if C.ndim == 1: C = np.tile(C, (len(self.F), 1))
        self.C = C
        e = np.asarray(emit, float)
        self.E = np.full(len(self.F), float(e)) if e.ndim == 0 else e
        self.cull, self.cast, self.layer = cull, cast, layer
        self.bias = 0.0

    def copy(self, **kw):
        m = Mesh(self.V.copy(), self.F.copy(), self.C.copy(), self.cull, self.cast, self.E.copy(), self.layer)
        m.bias = self.bias
        for k, v in kw.items():
            if k == 'emit': m.E = np.full(len(m.F), float(v))
            elif k == 'color': m.C = np.tile(np.asarray(v, float), (len(m.F), 1))
            else: setattr(m, k, v)
        return m

    def xf(self, M):
        m = self.copy(); m.V = self.V @ M[:3, :3].T + M[:3, 3]; return m

def merge(ms, **kw):
    V, F, C, E = [], [], [], []; o = 0
    for m in ms:
        V.append(m.V); F.append(m.F + o); C.append(m.C); E.append(m.E); o += len(m.V)
    b = ms[0]
    out = Mesh(np.vstack(V), np.vstack(F), np.vstack(C), b.cull, b.cast, np.concatenate(E), b.layer)
    out.bias = b.bias
    for k, v in kw.items(): setattr(out, k, v)
    return out

def _orient(V, F, center=None):
    V = np.asarray(V, float); F = np.asarray(F, int)
    c = V.mean(0) if center is None else np.asarray(center, float)
    a, b, d = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    n = np.cross(b - a, d - a); cen = (a + b + d) / 3
    flip = (n * (cen - c)).sum(1) < 0
    F = F.copy(); F[flip] = F[flip][:, [0, 2, 1]]
    return F

def jitter(m, amt=0.06, seed=0):
    r = np.random.default_rng(seed).uniform(1 - amt, 1 + amt, (len(m.F), 1))
    m.C = np.clip(m.C * r, 0, 1); return m

def box(sx, sy, sz, col, base=True, **kw):
    x, z = sx / 2, sz / 2; y0, y1 = (0, sy) if base else (-sy / 2, sy / 2)
    V = [(-x, y0, -z), (x, y0, -z), (x, y1, -z), (-x, y1, -z), (-x, y0, z), (x, y0, z), (x, y1, z), (-x, y1, z)]
    Q = [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (3, 2, 6, 7), (0, 3, 7, 4), (1, 2, 6, 5)]
    F = []
    for a, b, c, d in Q: F += [(a, b, c), (a, c, d)]
    return Mesh(V, _orient(V, F), col, **kw)

def cylinder(r, h, seg, col, cap=None, r2=None, **kw):
    r2 = r if r2 is None else r2
    V = []; F = []; C = []
    cap = col if cap is None else cap
    for i in range(seg):
        a = 2 * math.pi * i / seg
        V += [(r * math.cos(a), 0, r * math.sin(a)), (r2 * math.cos(a), h, r2 * math.sin(a))]
    V += [(0, 0, 0), (0, h, 0)]; cb, ct = 2 * seg, 2 * seg + 1
    for i in range(seg):
        j = (i + 1) % seg
        F += [(2 * i, 2 * j, 2 * j + 1), (2 * i, 2 * j + 1, 2 * i + 1)]; C += [col, col]
        F += [(cb, 2 * i, 2 * j)]; C += [cap]
        if r2 > 1e-6: F += [(ct, 2 * j + 1, 2 * i + 1)]; C += [cap]
    return Mesh(V, _orient(V, F, (0, h / 2, 0)), np.array(C, float), **kw)

def sphere(r, nu, nv, col, **kw):
    V = [(0, r, 0)]
    for j in range(1, nv):
        th = math.pi * j / nv
        for i in range(nu):
            ph = 2 * math.pi * i / nu
            V.append((r * math.sin(th) * math.cos(ph), r * math.cos(th), r * math.sin(th) * math.sin(ph)))
    V.append((0, -r, 0)); bot = len(V) - 1; F = []
    for i in range(nu): F.append((0, 1 + i, 1 + (i + 1) % nu))
    for j in range(nv - 2):
        for i in range(nu):
            a = 1 + j * nu + i; b = 1 + j * nu + (i + 1) % nu; c = a + nu; d = b + nu
            F += [(a, c, d), (a, d, b)]
    for i in range(nu):
        a = 1 + (nv - 2) * nu + i; b = 1 + (nv - 2) * nu + (i + 1) % nu
        F.append((a, bot, b))
    return Mesh(V, _orient(V, F, (0, 0, 0)), col, **kw)

def prism(poly2d, length, col, cap=None, **kw):
    """Extrusion d'un polygone convexe (y,z) le long de x (centré)."""
    n = len(poly2d); cap = col if cap is None else cap
    V = [(-length / 2, p[0], p[1]) for p in poly2d] + [(length / 2, p[0], p[1]) for p in poly2d]
    F = []; C = []
    for i in range(n):
        j = (i + 1) % n
        F += [(i, j, n + j), (i, n + j, n + i)]; C += [col[i] if isinstance(col, list) else col] * 2
    for i in range(1, n - 1):
        F += [(0, i, i + 1)]; C += [cap]; F += [(n, n + i, n + i + 1)]; C += [cap]
    cen = (0, np.mean([p[0] for p in poly2d]), np.mean([p[1] for p in poly2d]))
    return Mesh(V, _orient(V, F, cen), np.array(C, float), **kw)

def quad_grid(x0, x1, z0, z1, nx, nz, col, y=0.0, amt=0.0, seed=0, **kw):
    xs = np.linspace(x0, x1, nx + 1); zs = np.linspace(z0, z1, nz + 1)
    V = [(x, y, z) for z in zs for x in xs]; F = []
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i; b = a + 1; c = a + nx + 1; d = c + 1
            F += [(a, c, d), (a, d, b)]
    V = np.array(V, float); F = np.array(F)
    a_, b_, c_ = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    n = np.cross(b_ - a_, c_ - a_); F[n[:, 1] < 0] = F[n[:, 1] < 0][:, [0, 2, 1]]
    m = Mesh(V, F, col, **kw)
    if amt:
        r = np.random.default_rng(seed).uniform(1 - amt, 1 + amt, (len(F) // 2, 1)).repeat(2, 0)
        m.C = np.clip(m.C * r, 0, 1)
    return m

# ---------------------------------------------------------------- caméra
class Cam:
    def __init__(self, eye, target, fov=50.0, roll=0.0):
        self.eye = np.asarray(eye, float); self.target = np.asarray(target, float); self.fov = fov
        f = self.target - self.eye; f /= np.linalg.norm(f)
        r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r)
        u = np.cross(r, f)
        if roll:
            c, s = math.cos(roll), math.sin(roll); r, u = r * c + u * s, u * c - r * s
        self.R = np.stack([r, u, f])

    def view(self, P): return (P - self.eye) @ self.R.T

    def project(self, P, W, H):
        v = self.view(np.asarray(P, float).reshape(-1, 3))
        f = (H / 2) / math.tan(math.radians(self.fov) / 2)
        z = np.maximum(v[:, 2], 1e-3)
        return np.stack([W / 2 + f * v[:, 0] / z, H / 2 - f * v[:, 1] / z], 1), v[:, 2]

def cam_lerp(a, b, u, fov=None):
    u = ease(u)
    return Cam(lerp(np.asarray(a[0], float), np.asarray(b[0], float), u), lerp(np.asarray(a[1], float), np.asarray(b[1], float), u),
               lerp(a[2] if len(a) > 2 else 50, b[2] if len(b) > 2 else 50, u))

# ---------------------------------------------------------------- rendu
_SKY = {}
def sky_img(W, H, top, bot, key):
    k = (W, H, key)
    if k not in _SKY:
        y = np.linspace(0, 1, H)[:, None, None]
        g = (np.asarray(top) * (1 - y) + np.asarray(bot) * y) * 255
        _SKY[k] = Image.fromarray(np.broadcast_to(g, (H, W, 3)).astype(np.uint8))
    return _SKY[k].copy()

def _clip_near(tri, near):
    out = []; n = len(tri)
    for i in range(n):
        a, b = tri[i], tri[(i + 1) % n]; ia, ib = a[2] > near, b[2] > near
        if ia: out.append(a)
        if ia != ib:
            t = (near - a[2]) / (b[2] - a[2]); out.append(a + (b - a) * t)
    return np.array(out)

def render(items, cam, env, W=1080, H=1920, ss=2):
    """items: liste de (Mesh, M4). env: dict d'éclairage. Retourne une PIL RGB W×H."""
    SW, SH = W * ss, H * ss
    f = (SH / 2) / math.tan(math.radians(cam.fov) / 2); near = 0.05
    tris, cols, emis, culls, casts, layers, biases = [], [], [], [], [], [], []
    for m, M in items:
        if m is None or len(m.F) == 0: continue
        Vw = m.V @ M[:3, :3].T + M[:3, 3]
        tris.append(Vw[m.F]); cols.append(m.C); emis.append(m.E)
        n = len(m.F)
        culls.append(np.full(n, m.cull)); casts.append(np.full(n, m.cast)); layers.append(np.full(n, m.layer)); biases.append(np.full(n, m.bias))
    tri = np.concatenate(tris); C = np.concatenate(cols); E = np.concatenate(emis)
    cull = np.concatenate(culls); cast = np.concatenate(casts); layer = np.concatenate(layers); bias = np.concatenate(biases)
    a, b, c = tri[:, 0], tri[:, 1], tri[:, 2]
    n = np.cross(b - a, c - a); nl = np.linalg.norm(n, axis=1, keepdims=True); n = n / np.maximum(nl, 1e-12)
    cen = (a + b + c) / 3
    # backface
    tocam = cam.eye - cen
    front = (n * tocam).sum(1) > 0
    n_eff = np.where(front[:, None], n, -n)  # faces sans cull : éclairer le côté visible
    keep = front | (~cull)
    # éclairage
    L = np.asarray(env.get('sun', (0.4, 0.8, 0.45)), float); L /= np.linalg.norm(L)
    diff = np.clip(n_eff @ L, 0, 1)[:, None]
    hemi = (0.5 + 0.5 * n_eff[:, 1])[:, None]
    light = (np.asarray(env.get('sky_amb', (0.55, 0.58, 0.65))) * hemi + np.asarray(env.get('gnd_amb', (0.35, 0.32, 0.28))) * (1 - hemi)
             + np.asarray(env.get('sun_col', (0.75, 0.72, 0.65))) * diff)
    for (pp, pc, pi, pr) in env.get('points', []):
        d = np.asarray(pp, float) - cen; dist = np.linalg.norm(d, axis=1, keepdims=True)
        lam = np.clip((n_eff * d).sum(1, keepdims=True) / np.maximum(dist, 1e-6), 0, 1)
        light = light + np.asarray(pc) * pi * lam / (1 + (dist / pr) ** 2)
    col = C * light
    col = col * (1 - E[:, None]) + C * E[:, None]
    if 'fog' in env:
        fc, f0, f1, fm = env['fog']
        dcam = np.linalg.norm(tocam, axis=1)
        fu = np.clip((dcam - f0) / (f1 - f0), 0, 1)[:, None] * fm
        col = col * (1 - fu) + np.asarray(fc) * fu
    col = (np.clip(col, 0, 1) * 255).astype(np.int32)
    # vue
    tv = cam.view(tri.reshape(-1, 3)).reshape(-1, 3, 3)
    z = tv[:, :, 2]
    allin = (z > near).all(1); anyin = (z > near).any(1)
    keep &= anyin
    # image de fond
    if 'sky' in env:
        img = sky_img(SW, SH, env['sky'][0], env['sky'][1], env.get('sky_key', str(env['sky'])))
    else:
        img = Image.new('RGB', (SW, SH), tuple(int(v * 255) for v in env.get('bg', (0.1, 0.1, 0.1))))
    dr = ImageDraw.Draw(img)

    def proj_list(idx):
        polys, depth = [], []
        for i in idx:
            if allin[i]:
                p = tv[i]
            else:
                p = _clip_near(tv[i], near)
                if len(p) < 3: polys.append(None); depth.append(0); continue
            zz = p[:, 2]
            xy = np.stack([SW / 2 + f * p[:, 0] / zz, SH / 2 - f * p[:, 1] / zz], 1)
            polys.append(xy); depth.append(p[:, 2].mean())
        return polys, depth

    def draw_set(mask):
        idx = np.nonzero(mask)[0]
        if len(idx) == 0: return
        # projection vectorisée pour les triangles entièrement devant
        full = idx[allin[idx]]; part = idx[~allin[idx]]
        P = tv[full]; zz = P[:, :, 2]
        X = SW / 2 + f * P[:, :, 0] / zz; Y = SH / 2 - f * P[:, :, 1] / zz
        ok = ~((X.max(1) < 0) | (X.min(1) > SW) | (Y.max(1) < 0) | (Y.min(1) > SH))
        full = full[ok]; X = X[ok]; Y = Y[ok]; D = zz[ok].mean(1)
        D = D - bias[full]
        entries = [(D[k], [(X[k, 0], Y[k, 0]), (X[k, 1], Y[k, 1]), (X[k, 2], Y[k, 2])], full[k]) for k in range(len(full))]
        if len(part):
            polys, depth = proj_list(part)
            for p, d, i in zip(polys, depth, part):
                if p is not None: entries.append((d - bias[i], [tuple(q) for q in p], i))
        entries.sort(key=lambda e: -e[0])
        for d, pts, i in entries:
            cc = tuple(col[i]); dr.polygon(pts, fill=cc, outline=cc)

    draw_set(keep & (layer == 0))
    # ombres portées sur le sol (y = gy)
    if env.get('shadow', 0.35) > 0:
        gy = env.get('ground_y', 0.0)
        sel = cast & (layer >= 2) & ((n @ L) > -0.2)
        if sel.any():
            st = tri[sel]
            above = st[:, :, 1] > gy - 1e-4
            t_ = np.where(above, (st[:, :, 1] - gy) / max(L[1], 0.05), 0)
            sp = st - t_[:, :, None] * L[None, None, :]
            if 'shadow_box' in env:
                x0, x1, z0, z1 = env['shadow_box']
                sp[:, :, 0] = np.clip(sp[:, :, 0], x0, x1); sp[:, :, 2] = np.clip(sp[:, :, 2], z0, z1)
            sv = cam.view(sp.reshape(-1, 3)).reshape(-1, 3, 3)
            ok = (sv[:, :, 2] > near).all(1)
            sv = sv[ok]
            if len(sv):
                mk = Image.new('L', (SW, SH), 0); md = ImageDraw.Draw(mk)
                X = SW / 2 + f * sv[:, :, 0] / sv[:, :, 2]; Y = SH / 2 - f * sv[:, :, 1] / sv[:, :, 2]
                for k in range(len(sv)):
                    md.polygon([(X[k, 0], Y[k, 0]), (X[k, 1], Y[k, 1]), (X[k, 2], Y[k, 2])], fill=255)
                mk = mk.filter(ImageFilter.BoxBlur(3 * ss))
                alpha = env.get('shadow', 0.35)
                mk = mk.point(lambda v: int(v * alpha))
                dark = Image.new('RGB', (SW, SH), tuple(int(v * 255) for v in env.get('shadow_col', (0.08, 0.1, 0.18))))
                img = Image.composite(dark, img, mk); dr = ImageDraw.Draw(img)
    draw_set(keep & (layer == 1))
    draw_set(keep & (layer == 2))
    draw_set(keep & (layer == 3))
    return img.reduce(ss) if ss > 1 else img
