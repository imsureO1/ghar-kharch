"""Builds the sky for the app: tex/sky.bin (stars brighter than magnitude 8, brightest first) and tex/mw.jpg (the Milky Way's
brightness in equatorial coordinates, RA 0→360° left→right, Dec +90→-90 top→bottom).
Source: d3-celestial (Olaf Frohn, BSD-3-Clause) — Hipparcos stars and the Milky Way outlines."""
import json, sys, struct
import numpy as np
from PIL import Image, ImageFilter
SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/dl_cel/d3c/data'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/pwa/tex'
MAGLIM = float(sys.argv[3]) if len(sys.argv) > 3 else 8.0
# ---- stars: RA, Dec, magnitude, colour index → 6 bytes each
feats = json.load(open(f'{SRC}/stars.14.json'))['features']
rows = []
for f in feats:
    m = f['properties'].get('mag')
    if m is None or float(m) > MAGLIM: continue
    lon, lat = f['geometry']['coordinates']
    try: bv = float(f['properties'].get('bv'))
    except (TypeError, ValueError): bv = 0.6
    rows.append(((lon % 360.0), lat, float(m), bv))
rows.sort(key=lambda r: r[2])
buf = bytearray()
for ra, dec, m, bv in rows:
    buf += struct.pack('<HHBB', int(round(ra / 360 * 65535)) % 65536, int(round((dec + 90) / 180 * 65535)),
                       max(0, min(255, int(round((m + 2) * 25)))), max(0, min(255, int(round((bv + .5) * 100)))))
open(f'{OUT}/sky.bin', 'wb').write(bytes(buf))
print('stars', len(rows), 'bytes', len(buf))
# ---- the Milky Way: five nested outlines → brightness. Inside/outside by counting crossings along each galactic meridian,
#      which works even for the band's edges that run all the way round the sky.
E2G = np.array([[-0.0548755604, -0.8734370902, -0.4838350155],
                [0.4941094279, -0.4448296300, 0.7469822445],
                [-0.8676661490, -0.1980763734, 0.4559837762]])
def eq2gal(ra, dec):
    ra, dec = np.radians(ra), np.radians(dec)
    v = np.stack([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)], -1)
    g = v @ E2G.T
    return np.degrees(np.arctan2(g[..., 1], g[..., 0])) % 360, np.degrees(np.arcsin(np.clip(g[..., 2], -1, 1)))
GW, GH = 1440, 720
lc = (np.arange(GW) + .5) / GW * 360
bc = 90 - (np.arange(GH) + .5) / GH * 180
mw = json.load(open(f'{SRC}/milkyway.json'))['features']
total = np.zeros((GH, GW), np.float32)
for ft in mw:
    E = []
    for ring in ft['geometry']['coordinates']:
        r = np.array(ring, float)
        if len(r) < 3: continue
        l, b = eq2gal(r[:, 0] % 360, r[:, 1])
        l2, b2 = np.roll(l, -1), np.roll(b, -1)
        d = l2 - l
        l2 = np.where(d > 180, l2 - 360, np.where(d < -180, l2 + 360, l2))
        E.append(np.stack([l, b, l2, b2], 1))
    E = np.concatenate(E)
    lo, hi = np.minimum(E[:, 0], E[:, 2]), np.maximum(E[:, 0], E[:, 2])
    inside = np.zeros((GH, GW), np.uint8)
    for j, L in enumerate(lc):
        cross = []
        for sh in (-360, 0, 360):
            x = L + sh
            k = (lo <= x) & (x < hi)
            if not k.any(): continue
            e = E[k]
            t = (x - e[:, 0]) / np.where(e[:, 2] == e[:, 0], 1e-9, e[:, 2] - e[:, 0])
            cross.append(e[:, 1] + t * (e[:, 3] - e[:, 1]))
        if not cross: continue
        c = np.sort(np.concatenate(cross))
        n_above = len(c) - np.searchsorted(c, bc, side='right')   # crossings north of each row
        inside[:, j] = n_above % 2
    total += inside
    print(ft['id'], 'filled', round(float(inside.mean()) * 100, 1), '% of the sky')
base = Image.fromarray(np.clip(total / 5 * 255, 0, 255).astype(np.uint8))
# soft edges: a close blur for the structure, a wide one for the glow around it
G = (np.asarray(base.filter(ImageFilter.GaussianBlur(5)), np.float32) * .62 + np.asarray(base.filter(ImageFilter.GaussianBlur(16)), np.float32) * .55) / 255
# resample to equatorial RA/Dec
W, H = 1024, 512
ra = (np.arange(W) + .5) / W * 360
dec = 90 - (np.arange(H) + .5) / H * 180
RA, DEC = np.meshgrid(ra, dec)
l, b = eq2gal(RA, DEC)
x = l / 360 * GW - .5; y = (90 - b) / 180 * GH - .5
x0 = np.floor(x).astype(int); y0 = np.clip(np.floor(y).astype(int), 0, GH - 2); fx = x - x0; fy = np.clip(y - y0, 0, 1)
x0m, x1m = x0 % GW, (x0 + 1) % GW
v = (G[y0, x0m] * (1 - fx) + G[y0, x1m] * fx) * (1 - fy) + (G[y0 + 1, x0m] * (1 - fx) + G[y0 + 1, x1m] * fx) * fy
v = np.power(np.clip(v, 0, 1), .85)
Image.fromarray((v * 255).astype(np.uint8)).save(f'{OUT}/mw.jpg', quality=88)
print('milky way map', W, H, 'mean', round(float(v.mean()), 3))
