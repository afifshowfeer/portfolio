"""Illustrative quadcopter that comes apart.  Run: blender -b -P blender/drone.py

Built at roughly 1 unit = arm length; the viewer scales it up.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as c  # noqa: E402

c.reset()
O = (0, 0, 0)
HUBS = [(sx * 1.05, sy * 0.95) for sx in (1, -1) for sy in (1, -1)]


def frame():
    p = c.Part("frame")
    p.box((0, 0, 0), (1.1, 0.72, 0.09), "carbon")
    for x, y in HUBS:
        p.bar((x * 0.25, y * 0.25, 0), (x, y, 0), 0.13, "carbon")
        p.cylinder((x, y, 0.01), 0.17, 0.1, "carbon", 20)
        p.box((x * 0.86, y * 0.86, 0.075), (0.09, 0.09, 0.03), "led" if x > 0 else "taillight")
    for side in (-1, 1):
        p.bar((-0.55, side * 0.55, -0.68), (0.55, side * 0.55, -0.68), 0.07, "carbon")
        for x in (-0.3, 0.3):
            p.bar((x, side * 0.3, -0.03), (x, side * 0.55, -0.68), 0.055, "carbon")
    p.build(bevel=0.015)


def shell():
    p = c.Part("shell")
    p.profile([(-0.66, 0.2), (0.72, 0.2), (0.8, 0.3), (0.45, 0.47), (-0.45, 0.5), (-0.68, 0.36)], 0.66, "shell")
    p.box((-0.05, 0, 0.5), (0.42, 0.2, 0.03), "accent")
    p.box((0.74, 0, 0.3), (0.06, 0.3, 0.08), "glass")
    p.build(origin=(0, 0, 0.35), explode=(0, 0, 2.1), bevel=0.05)


def battery():
    p = c.Part("battery")
    p.box((-0.28, 0, 0.14), (0.56, 0.42, 0.17), "battery")
    p.box((-0.28, 0, 0.235), (0.36, 0.43, 0.012), "shell")
    p.box((-0.58, 0, 0.14), (0.05, 0.2, 0.09), "gold")
    p.build(origin=(-0.28, 0, 0.14), explode=(-1.35, 0, 0.9), bevel=0.025)


def board():
    p = c.Part("board")
    p.box((0.24, 0, 0.085), (0.44, 0.46, 0.035), "pcb")
    p.box((0.2, 0.02, 0.125), (0.17, 0.17, 0.05), "chip")
    for i in range(6):
        p.box((0.08 + i * 0.06, 0.2, 0.115), (0.032, 0.045, 0.028), "gold")
        p.box((0.08 + i * 0.06, -0.2, 0.115), (0.032, 0.045, 0.028), "gold")
    for x, y in ((0.36, 0.11), (0.36, -0.07), (0.07, -0.11)):
        p.cylinder((x, y, 0.135), 0.032, 0.065, "metal", 10)
    p.box((0.4, -0.14, 0.12), (0.07, 0.1, 0.04), "chip")
    p.box((0.1, 0.12, 0.112), (0.035, 0.035, 0.02), "led")
    p.build(origin=(0.24, 0, 0.085), explode=(0.45, 0, 1.45))


def gps():
    p = c.Part("gps")
    p.cylinder((-0.55, 0, 0.62), 0.025, 0.35, "carbon", 8)
    p.cylinder((-0.55, 0, 0.82), 0.19, 0.07, "chip", 24)
    p.cylinder((-0.55, 0, 0.865), 0.07, 0.02, "accent", 16)
    p.build(origin=(-0.55, 0, 0.75), explode=(-1.1, 0, 2.1), bevel=0.012)


def motors():
    for i, (x, y) in enumerate(HUBS, 1):
        p = c.Part(f"motor_{i}")
        p.cylinder((x, y, 0.12), 0.14, 0.12, "metal", 24)
        p.cylinder((x, y, 0.2), 0.135, 0.05, "carbon", 24)
        for k in range(9):
            a = k * math.tau / 9
            p.box((x + math.cos(a) * 0.1, y + math.sin(a) * 0.1, 0.12), (0.045, 0.045, 0.13), "copper", yaw=a)
        p.cylinder((x, y, 0.26), 0.025, 0.1, "metal", 10)
        motor = p.build(origin=(x, y, 0.12), explode=(x * 0.55, y * 0.55, 0.55))

        blade = c.Part(f"prop_{i}")
        for side in (-1, 1):
            blade.profile([(x + side * 0.03, 0.31), (x + side * 0.56, 0.31),
                           (x + side * 0.56, 0.322), (x + side * 0.03, 0.33)], 0.11, "carbon", y=y)
            blade.box((x + side * 0.53, y, 0.316), (0.07, 0.112, 0.016), "accent")
        blade.cylinder((x, y, 0.325), 0.045, 0.06, "metal", 12)
        blade.build(origin=(x, y, 0.32), parent=motor)


def gimbal():
    p = c.Part("gimbal")
    p.box((0.42, 0, -0.1), (0.22, 0.22, 0.05), "carbon")
    for side in (-1, 1):
        p.box((0.42, side * 0.19, -0.27), (0.07, 0.05, 0.3), "metal")
        p.cylinder((0.42, side * 0.2, -0.37), 0.065, 0.07, "carbon", 14, axis="Y")
    p.box((0.42, 0, -0.14), (0.09, 0.4, 0.045), "metal")
    p.build(origin=(0.42, 0, -0.2), explode=(0.9, 0, -0.35), bevel=0.012)


def camera():
    p = c.Part("camera")
    p.box((0.43, 0, -0.37), (0.28, 0.31, 0.24), "shell")
    p.cylinder((0.59, 0, -0.37), 0.095, 0.08, "carbon", 24, axis="X")
    p.cylinder((0.64, 0, -0.37), 0.065, 0.04, "glass", 24, axis="X")
    p.cylinder((0.605, 0, -0.37), 0.105, 0.012, "accent", 24, axis="X")
    p.build(origin=(0.43, 0, -0.37), explode=(1.75, 0, -0.85), bevel=0.025)


frame()
shell()
battery()
board()
gps()
motors()
gimbal()
camera()
c.export_glb("drone")
