"""Models a table football player with distance fields and saves one mesh per kind of paint."""

import numpy as np
import trimesh
from skimage import measure

LO, HI, H = np.array([-3.2, -3.4, -0.3]), np.array([3.2, 2.4, 12.6]), 0.045
ax = [np.arange(LO[i], HI[i], H) for i in range(3)]
X, Y, Z = np.meshgrid(*ax, indexing="ij", copy=False)
X, Y, Z = (a.astype(np.float32) for a in (X, Y, Z))


def ell(c, r):
    q = np.sqrt(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2)
    return (q - 1) * min(r)


def rbox(c, h, r, sx=1.0, sy=1.0):
    qx, qy, qz = np.abs((X - c[0]) * sx) - h[0] + r, np.abs((Y - c[1]) * sy) - h[1] + r, np.abs(Z - c[2]) - h[2] + r
    return (
        np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2)
        + np.minimum(np.maximum(np.maximum(qx, qy), qz), 0)
        - r
    )


def cap(a, b, r):
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / d.dot(d), 0, 1)
    return np.sqrt((X - a[0] - t * d[0]) ** 2 + (Y - a[1] - t * d[1]) ** 2 + (Z - a[2] - t * d[2]) ** 2) - r


def su(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def above(z):
    return z - Z


def below(z):
    return Z - z


waist = 1 + np.clip((7.4 - Z) * 0.07, 0, 0.16)
torso = su(rbox((0, 0, 7.3), (1.75, 1.05, 1.75), 0.65, waist, waist), ell((0, 0, 8.35), (2.05, 1.1, 1.0)), 0.5)
arm = np.minimum(cap((-1.95, 0.05, 8.35), (-2.2, -0.15, 5.9), 0.5), cap((1.95, 0.05, 8.35), (2.2, -0.15, 5.9), 0.5))
sleeve = np.maximum(arm - 0.07, above(7.15))
shirt = np.maximum(su(torso, sleeve, 0.25), above(5.65))
collar = np.sqrt((np.sqrt(X**2 + (Y * 1.05) ** 2) - 0.72) ** 2 + (Z - 9.32) ** 2) - 0.16
hands = np.maximum(arm, below(7.2))
neck = cap((0, 0, 9.0), (0, 0, 9.9), 0.58)
head = su(ell((0, -0.05, 10.72), (0.98, 1.02, 1.2)), ell((0, -0.98, 10.55), (0.16, 0.22, 0.26)), 0.16)
ears = np.minimum(ell((-0.97, 0.05, 10.65), (0.14, 0.2, 0.27)), ell((0.97, 0.05, 10.65), (0.14, 0.2, 0.27)))
skin = np.minimum(np.minimum(hands, su(neck, np.minimum(head, ears), 0.2)), 9e9)
hair = np.maximum(ell((0, 0.1, 10.9), (1.07, 1.08, 1.2)), -ell((0, -1.35, 10.3), (1.25, 1.15, 1.05)))
hair = np.maximum(hair, above(9.95))
taper = 1 + np.clip((4.4 - Z) * 0.09, 0, 0.3)
shorts = rbox((0, 0, 5.0), (1.68, 1.12, 0.95), 0.4)
shorts = np.maximum(shorts, -cap((0, -1.2, 3.6), (0, -1.2, 4.7), 0.16))
legs = rbox((0, 0, 2.6), (1.42, 0.85, 2.3), 0.42, taper, taper)
groove = np.minimum(cap((0, -0.95, 0.9), (0, -0.95, 4.4), 0.24), cap((0, 0.95, 0.9), (0, 0.95, 4.4), 0.24))
legs = np.maximum(legs, -groove)
sock = np.maximum(legs - 0.05, below(2.35))
legskin = np.maximum(legs, above(2.3))
foot = rbox((0, -0.75, 0.62), (1.28, 1.55, 0.6), 0.35)
foot = np.maximum(foot, (-(Y + 2.35) * 0.55 + (Z - 0.95) * 0.85))
foot = np.maximum(foot, -cap((0, -2.4, 1.25), (0, 0.9, 1.25), 0.16))
hole = np.sqrt(Y**2 + (Z - 7.45) ** 2) - 0.62
parts = {
    "shirt": np.maximum(np.minimum(shirt, collar * 9), -hole),
    "collar": collar,
    "skin": np.minimum(skin, legskin),
    "hair": hair,
    "shorts": shorts,
    "sock": np.maximum(sock, above(0.7)),
    "boot": foot,
}
for n, f in parts.items():
    v, t, _, _ = measure.marching_cubes(f, 0.0, spacing=(H,) * 3)
    m = trimesh.Trimesh(v + LO, t[:, ::-1])
    trimesh.smoothing.filter_taubin(m, iterations=6)
    m.fix_normals()
    m.export(f"{n}.ply")
    print(n, len(m.faces), m.bounds.round(1).tolist())
