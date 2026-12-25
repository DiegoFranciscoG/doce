import time

import mitsuba as mi
import numpy as np

mi.set_variant("scalar_rgb")
T = mi.ScalarTransform4f


def paint(rgb, rough=0.22):
    return {
        "type": "principled",
        "base_color": {"type": "rgb", "value": rgb},
        "roughness": rough,
        "specular": 0.5,
        "clearcoat": 0.8,
        "clearcoat_gloss": 0.92,
    }


STEEL = {"type": "roughconductor", "material": "Cr", "alpha": 0.09}
RUBBER = {"type": "principled", "base_color": {"type": "rgb", "value": [0.02, 0.02, 0.025]}, "roughness": 0.55}


def figure(shirt, shorts=None, hair=None, skin=None, at=(0, 0, 0), tilt=0, tag="f", trim=None):
    if skin is None:
        skin = [0.62, 0.36, 0.21]
    if hair is None:
        hair = [0.09, 0.05, 0.03]
    if shorts is None:
        shorts = [0.88, 0.87, 0.82]
    to = T().translate(list(at)).translate([0, 0, 7.45]).rotate([1, 0, 0], tilt).translate([0, 0, -7.45])
    c = {
        "shirt": shirt,
        "collar": trim or shorts,
        "skin": skin,
        "hair": hair,
        "shorts": shorts,
        "sock": shirt,
        "boot": [0.025, 0.025, 0.03],
    }
    return {f"{tag}_{n}": {"type": "ply", "filename": f"{n}.ply", "to_world": to, "bsdf": paint(c[n])} for n in c}


def rod(x0, x1, y=0, z=7.45, r=0.5, tag="rod"):
    return {tag: {"type": "cylinder", "p0": [x0, y, z], "p1": [x1, y, z], "radius": r, "bsdf": STEEL}}


def washer(x, y=0, z=7.45, tag="w"):
    return {
        tag: {
            "type": "cylinder",
            "p0": [x - 0.3, y, z],
            "p1": [x + 0.3, y, z],
            "radius": 0.95,
            "bsdf": {"type": "twosided", "bsdf": RUBBER},
        },
        tag + "a": {
            "type": "disk",
            "to_world": T().translate([x - 0.3, y, z]).rotate([0, 1, 0], -90).scale(0.95),
            "bsdf": {"type": "twosided", "bsdf": RUBBER},
        },
        tag + "b": {
            "type": "disk",
            "to_world": T().translate([x + 0.3, y, z]).rotate([0, 1, 0], 90).scale(0.95),
            "bsdf": {"type": "twosided", "bsdf": RUBBER},
        },
    }


def lights():
    return {
        "sky": {"type": "constant", "radiance": {"type": "rgb", "value": [0.5, 0.55, 0.65]}},
        "key": {
            "type": "rectangle",
            "to_world": T().look_at(origin=[-14, -20, 30], target=[0, 0, 6], up=[0, 0, 1]).scale(7),
            "emitter": {"type": "area", "radiance": {"type": "rgb", "value": [15, 13.8, 12]}},
        },
        "rim": {
            "type": "rectangle",
            "to_world": T().look_at(origin=[20, 10, 18], target=[0, 0, 7], up=[0, 0, 1]).scale([3, 8, 1]),
            "emitter": {"type": "area", "radiance": {"type": "rgb", "value": [9, 10, 12]}},
        },
    }


def render(scene, cam, size, spp, out=None, fov=18, alpha=True):
    s = {
        "type": "scene",
        "integrator": {"type": "path", "max_depth": 7, "hide_emitters": True},
        **scene,
        "sensor": {
            "type": "perspective",
            "fov": fov,
            "fov_axis": "larger",
            "to_world": T().look_at(origin=cam[0], target=cam[1], up=[0, 0, 1]),
            "film": {
                "type": "hdrfilm",
                "width": size[0],
                "height": size[1],
                "pixel_format": "rgba" if alpha else "rgb",
                "rfilter": {"type": "gaussian"},
            },
            "sampler": {"type": "multijitter", "sample_count": spp},
        },
    }
    t = time.time()
    im = np.array(mi.render(mi.load_dict(s)))
    print("render", size, spp, round(time.time() - t, 1), "s", flush=True)
    return im


def save(im, path):
    from PIL import Image

    rgb = im[..., :3]
    a = im[..., 3:] if im.shape[2] > 3 else None
    if a is not None:
        rgb = np.where(a > 1e-4, rgb / np.maximum(a, 1e-4), 0)
    x = rgb * 1.0
    x = x * (1 + x / 6.0) / (1 + x * 0.55)  # soft shoulder
    s = np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.clip(x, 1e-6, None) ** (1 / 2.4) - 0.055)
    o = np.clip(np.concatenate([s, np.clip(a, 0, 1)], 2) if a is not None else s, 0, 1)
    Image.fromarray((o * 255 + 0.5).astype(np.uint8)).save(path)


if __name__ == "__main__":
    sc = {**figure([0.02, 0.09, 0.42]), **rod(-6, 6), **washer(-2.75, tag="w1"), **washer(2.75, tag="w2"), **lights()}
    save(render(sc, ([4, -52, 16], [0, 0, 6.0]), (300, 360), 24), "test.png")
