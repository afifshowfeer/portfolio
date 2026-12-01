"""Vehicle kit, one object per type, nose toward +X.  Run: blender -b -P blender/vehicles.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as c  # noqa: E402

c.reset()


def wheels(part, xs, track, radius=0.38):
    for x in xs:
        for side in (-1, 1):
            part.cylinder((x, side * track, radius), radius, 0.3, "tyre", 18, axis="Y")
            part.cylinder((x, side * (track + 0.13), radius), radius * 0.55, 0.08, "metal", 12, axis="Y")


def lights(part, front, back, width, z):
    for side in (-1, 1):
        part.box((front, side * width, z), (0.08, 0.38, 0.17), "headlight")
        part.box((back, side * width, z), (0.08, 0.34, 0.16), "taillight")
        part.box((front - 1.35 if front < 3 else front - 0.5, side * (width + 0.42), z + 0.5),
                 (0.16, 0.24, 0.14), "dark")


def car():
    p = c.Part("car")
    p.profile([(-2.2, 0.35), (2.15, 0.35), (2.22, 0.7), (1.95, 0.92), (0.95, 1.02),
               (-1.55, 1.06), (-2.18, 0.95)], 1.84, "paint")
    p.profile([(-1.5, 1.0), (1.0, 0.98), (0.3, 1.58), (-0.95, 1.6)], 1.66, "glass")
    p.profile([(-1.0, 1.56), (0.34, 1.54), (0.2, 1.65), (-0.9, 1.67)], 1.7, "paint")
    p.box((-0.3, 0, 1.28), (0.1, 1.7, 0.58), "paint")
    wheels(p, (-1.4, 1.4), 0.84)
    lights(p, 2.2, -2.2, 0.6, 0.7)
    p.build(bevel=0.06)


def van():
    p = c.Part("van")
    p.profile([(-2.45, 0.4), (2.35, 0.4), (2.45, 1.05), (1.75, 1.35), (1.15, 2.15),
               (-2.35, 2.2), (-2.45, 2.05)], 1.98, "paint")
    p.profile([(1.19, 2.04), (1.72, 1.36), (0.75, 1.36), (0.75, 2.04)], 2.0, "glass")
    p.box((-0.15, 0, 1.72), (1.5, 2.0, 0.55), "glass")
    wheels(p, (-1.55, 1.6), 0.9, 0.42)
    lights(p, 2.45, -2.45, 0.68, 0.8)
    p.build(bevel=0.08)


def truck():
    p = c.Part("truck")
    p.profile([(1.5, 0.55), (3.55, 0.55), (3.6, 1.55), (3.25, 2.65), (1.5, 2.7)], 2.3, "paint")
    p.profile([(3.58, 1.62), (3.28, 2.5), (2.35, 2.5), (2.35, 1.62)], 2.33, "glass")
    p.box((-1.15, 0, 2.05), (4.9, 2.4, 2.35), "shell")
    for x in (-3.2, -2.2, -1.2, -0.2, 0.8):
        p.box((x, 0, 2.05), (0.08, 2.46, 2.3), "metal")
    p.box((0.0, 0, 0.7), (6.9, 1.4, 0.32), "dark")
    wheels(p, (-2.75, -1.65, 2.55), 1.05, 0.52)
    lights(p, 3.58, -3.62, 0.82, 0.85)
    p.build(bevel=0.07)


def bus():
    p = c.Part("bus")
    p.profile([(-4.6, 0.5), (4.5, 0.5), (4.65, 1.4), (4.5, 3.05), (-4.5, 3.1), (-4.65, 2.8)], 2.45, "paint")
    p.box((0, 0, 2.15), (8.4, 2.49, 0.95), "glass")
    for i in range(7):
        p.box((-3.6 + i * 1.2, 0, 2.15), (0.12, 2.52, 0.98), "paint")
    p.box((4.54, 0, 2.15), (0.16, 2.2, 1.15), "glass")
    p.box((0, 0, 3.18), (5.0, 1.8, 0.18), "shell")
    wheels(p, (-3.0, 3.0), 1.1, 0.52)
    lights(p, 4.62, -4.62, 0.85, 0.9)
    p.build(bevel=0.1)


car()
van()
truck()
bus()
c.export_glb("vehicles")
