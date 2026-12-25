import sys

from PIL import Image, ImageDraw
from shot import *

W, L = 68, 110  # field in centimetres
S = 16
im = Image.new("RGB", (W * S, L * S), (143, 190, 222))
d = ImageDraw.Draw(im)
w = int(0.7 * S)


def box(x0, y0, x1, y1):
    d.rectangle([x0 * S, (L - y1) * S, x1 * S, (L - y0) * S], outline=(246, 247, 242), width=w)


box(1.2, 1.2, W - 1.2, L - 1.2)
box(14, L - 22, W - 14, L - 1.2)
box(24, L - 9, W - 24, L - 1.2)
d.line([1.2 * S, L / 2 * S, (W - 1.2) * S, L / 2 * S], fill=(246, 247, 242), width=w)
r = 9.5
d.ellipse([(W / 2 - r) * S, (L / 2 - r) * S, (W / 2 + r) * S, (L / 2 + r) * S], outline=(246, 247, 242), width=w)
d.ellipse([(W / 2 - 0.7) * S, (16 - 0.7) * S, (W / 2 + 0.7) * S, (16 + 0.7) * S], fill=(246, 247, 242))
d.arc([(W / 2 - 9) * S, (16 - 9) * S, (W / 2 + 9) * S, (16 + 9) * S], 42, 138, fill=(246, 247, 242), width=w)
im.save("field.png")
IV = [0.80, 0.78, 0.70]
WINE = [0.30, 0.012, 0.035]
COB = [0.012, 0.045, 0.30]


def scene():
    s = {
        "field": {
            "type": "rectangle",
            "to_world": T().translate([0, 55, 0]).scale([W / 2, L / 2, 1]),
            "bsdf": {"type": "principled", "base_color": {"type": "bitmap", "filename": "field.png"}, "roughness": 0.16, "specular": 0.5},
        }
    }
    lac = paint(COB, 0.12)

    def cube(n, c, h, b):
        s[n] = {"type": "cube", "to_world": T().translate(c).scale(h), "bsdf": b}

    cube("wl", [-W / 2 - 2, 55, 5], [2, 57, 6.2], lac)
    cube("wr", [W / 2 + 2, 55, 5], [2, 57, 6.2], lac)
    cube("wb1", [-22, 112, 5], [12 + 0, 2, 6.2], lac)
    cube("wb2", [22, 112, 5], [12, 2, 6.2], lac)
    cube("wb3", [0, 112, 9.6], [10, 2, 1.6], lac)
    cube("net", [0, 118, 4], [10, 0.4, 5], paint([0.02, 0.02, 0.03], 0.6))
    rods = [
        (15, IV, [-18, -1.2, 17], 180),
        (31, WINE, [-20, 3.2, 20], 0),
        (52, IV, [-24, -12, 0, 12, 24], 180),
        (72, WINE, [-22, -7.5, 7.5, 22], 0),
        (92, IV, [-14, 14], 180),
    ]
    k = 0
    for y, c, xs, turn in rods:
        s.update(rod(-W / 2 - 26, W / 2 + 12, y=y, tag=f"rod{y}"))
        s[f"grip{y}"] = {
            "type": "cylinder",
            "p0": [-W / 2 - 26, y, 7.45],
            "p1": [-W / 2 - 14, y, 7.45],
            "radius": 1.5,
            "bsdf": {"type": "twosided", "bsdf": RUBBER},
        }
        s[f"cap{y}"] = {"type": "sphere", "center": [-W / 2 - 26, y, 7.45], "radius": 1.5, "bsdf": RUBBER}
        s[f"boss{y}"] = {
            "type": "cylinder",
            "p0": [-W / 2 - 4.6, y, 7.45],
            "p1": [-W / 2 - 4, y, 7.45],
            "radius": 1.3,
            "bsdf": {"type": "twosided", "bsdf": STEEL},
        }
        tilt = {15: 34, 31: -30}.get(y, (-1) ** k * 7)
        for x in xs:
            k += 1
            f = figure(
                c,
                shorts=COB if c is IV else IV,
                at=(0, 0, 0),
                tilt=0,
                tag=f"p{k}",
                hair=[[0.09, 0.05, 0.03], [0.02, 0.015, 0.012], [0.3, 0.15, 0.05]][k % 3],
                skin=[[0.62, 0.36, 0.21], [0.33, 0.16, 0.08], [0.72, 0.45, 0.3]][(k * 2) % 3],
            )
            to = T().translate([x, y, 0]).translate([0, 0, 7.45]).rotate([1, 0, 0], tilt).rotate([0, 0, 1], turn).translate([0, 0, -7.45])
            for v in f.values():
                v["to_world"] = to
            s.update(f)
            for dx in (-2.75, 2.75):
                s.update(washer(x + dx, y=y, tag=f"w{k}{'a' if dx < 0 else 'b'}"))
    s["ball"] = {"type": "sphere", "center": [1.0, 23.2, 1.75], "radius": 1.75, "bsdf": paint([0.86, 0.80, 0.62], 0.35)}
    s.update(
        {
            "sky": {"type": "constant", "radiance": {"type": "rgb", "value": [0.62, 0.68, 0.8]}},
            "key": {
                "type": "rectangle",
                "to_world": T().look_at(origin=[-46, -10, 85], target=[0, 40, 0], up=[0, 0, 1]).scale(16),
                "emitter": {"type": "area", "radiance": {"type": "rgb", "value": [26, 24, 20.5]}},
            },
            "rim": {
                "type": "rectangle",
                "to_world": T().look_at(origin=[60, 110, 60], target=[0, 40, 5], up=[0, 0, 1]).scale(12),
                "emitter": {"type": "area", "radiance": {"type": "rgb", "value": [15, 17, 21]}},
            },
        }
    )
    return s


if __name__ == "__main__":
    kind = sys.argv[1]
    spp = int(sys.argv[2])
    k = float(sys.argv[3])
    cam, size, fov = {
        "side": (([-62, -34, 62], [-14, 37, 0]), (1600, 800), 52),
        "wide": (([15, -30, 21], [0, 27, 4.6]), (1600, 900), 42),
        "tall": (([13, -22, 24], [1, 24, 4]), (900, 1000), 44),
        "icon": (([17, -4, 10], [1.2, 22, 5.0]), (1024, 1024), 36),
    }[kind]
    save(render(scene(), cam, (int(size[0] * k), int(size[1] * k)), spp, fov=fov), f"hero-{kind}.png")
