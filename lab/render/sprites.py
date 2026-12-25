import os

import trimesh
from shot import *

os.makedirs("out", exist_ok=True)


def lin(h):
    v = np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


CAM = ([10, -110, 34], [0, 0, 5.95])


def fig(sh):
    return {**figure(sh, shorts=sh, trim=sh), **washer(-2.75, tag="w1"), **washer(2.75, tag="w2"), **lights()}


def shot(shirt, shorts):
    s = {**figure(shirt, shorts=shorts, trim=shorts), **washer(-2.75, tag="w1"), **washer(2.75, tag="w2"), **lights()}
    return render(s, CAM, (300, 420), 160, fov=7.4)


# Light adds up, so two renders per piece are enough to paint it with any colour afterwards.
bb = shot([0, 0, 0], [0, 0, 0])
wb = shot([1, 1, 1], [0, 0, 0])
bw = shot([0, 0, 0], [1, 1, 1])


def mix(shirt, shorts):
    o = bb.copy()
    o[..., :3] = bb[..., :3] + (wb - bb)[..., :3] * shirt + (bw - bb)[..., :3] * shorts
    return o


KITS = {
    "white": ("#F3F1E8", "#1B3A9C"),
    "black": ("#1B1B20", "#F3F1E8"),
    "grey": ("#8C9097", "#2A2D36"),
    "red": ("#C5182B", "#F3F1E8"),
    "wine": ("#74122B", "#F3F1E8"),
    "orange": ("#EE7A1B", "#1B1B20"),
    "yellow": ("#F2C81E", "#1B3A9C"),
    "green": ("#12804A", "#F3F1E8"),
    "sky": ("#6FB6E8", "#F3F1E8"),
    "blue": ("#1C43B8", "#F3F1E8"),
    "navy": ("#152453", "#F3F1E8"),
    "purple": ("#5B2A86", "#F3F1E8"),
    "pink": ("#EE8FB4", "#1B1B20"),
}
for n, (a, b) in KITS.items():
    save(mix(lin(a), lin(b)), f"out/player-{n}.png")
# Counting beads of the scoreboard
a = np.linspace(0, 2 * np.pi, 96, endpoint=False)


def bead():
    prof = []
    for t in np.linspace(-np.pi / 2, np.pi / 2, 24):
        prof.append((np.sign(np.sin(t)) * abs(np.sin(t)) ** 0.75 * 1.15, 0.55 + abs(np.cos(t)) ** 0.7 * 1.25))
    prof = np.array(prof)
    v = []
    f = []
    for x, r in prof:
        v += [(x, r * np.cos(k), r * np.sin(k)) for k in a]
    n = len(a)
    for i in range(len(prof) - 1):
        for j in range(n):
            p, q = i * n + j, i * n + (j + 1) % n
            f += [(p, q, p + n), (q, q + n, p + n)]
    m = trimesh.Trimesh(v, f)
    m.fix_normals()
    m.export("bead.ply")


bead()
for n, h in {"bone": "#E9E4D2", "green": "#1E8E50", "orange": "#F07F13", "red": "#CF1F2E", "blue": "#1C43B8"}.items():
    s = {"b": {"type": "ply", "filename": "bead.ply", "bsdf": paint(list(lin(h)))}, **lights()}
    save(render(s, ([4, -60, 14], [0, 0, 0]), (132, 176), 128, fov=4.6), f"out/bead-{n}.png")
s = {"b": {"type": "sphere", "radius": 1.75, "bsdf": paint([0.86, 0.80, 0.62], 0.35)}, **lights()}
save(render(s, ([4, -60, 14], [0, 0, 0]), (140, 140), 128, fov=3.6), "out/ball.png")
