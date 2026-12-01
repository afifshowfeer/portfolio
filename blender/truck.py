"""Truck Rumble assets.  Run: blender -b -P blender/truck.py

1 unit = 1 m, truck nose toward +X. A cab-over tractor, a curtain-sider trailer, a wheel
template, an assembled gamepad and roadside props. Axle positions must match AXLES in
src/rumble/truck.ts.
"""
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as c  # noqa: E402

c.MATERIALS.update({
    "cab_paint": ("#27509a", 0.28, 0.35, 0),
    "cab_dark": ("#1c3b73", 0.35, 0.3, 0),
    "trailer": ("#e8ebee", 0.55, 0.1, 0),
    "stripe": ("#e0662b", 0.6, 0.1, 0),
    "chrome": ("#c9ced6", 0.15, 1.0, 0),
    "amber_lamp": ("#ffa31a", 0.3, 0.0, 1.0),
    "bumpy": ("#e2b33c", 0.7, 0.0, 0),
    "bump_black": ("#23262b", 0.8, 0.0, 0),
    "pad_shell": ("#eceef2", 0.35, 0.1, 0),
    "pad_dark": ("#2b2f36", 0.5, 0.2, 0),
    "stick_cap": ("#3a3f48", 0.7, 0.1, 0),
    "btn_a": ("#4caf6a", 0.4, 0.1, 0),
    "btn_b": ("#d9483f", 0.4, 0.1, 0),
    "btn_x": ("#3f7fd6", 0.4, 0.1, 0),
    "btn_y": ("#e8b23a", 0.4, 0.1, 0),
})
c.reset()

AXLES = [2.9, 0.0, -1.3, -6.9, -8.2]


# ---------------------------------------------------------------- truck
def tractor():
    p = c.Part("tractor")

    # chassis: rails, cross members, fifth wheel, fuel tanks, air tanks
    for side in (-1, 1):
        p.box((0.6, side * 0.55, 0.95), (9.0, 0.17, 0.3), "dark")
    for x in (-3.0, -1.6, 0.4, 1.8, 3.4):
        p.box((x, 0, 0.9), (0.14, 1.3, 0.2), "dark")
    p.cylinder((-0.55, 0, 1.3), 0.55, 0.1, "metal", 24)
    p.box((-0.55, 0, 1.2), (1.3, 1.5, 0.16), "metal")
    for x in AXLES[:3]:
        p.box((x, 0, 0.62), (0.2, 2.1, 0.2), "dark")
    for side in (-1, 1):
        p.cylinder((1.05, side * 1.1, 0.78), 0.34, 1.5, "chrome", 20, axis="X")        # fuel tanks
        p.cylinder((-0.7, side * 1.05, 0.65), 0.2, 1.0, "metal", 14, axis="X")         # air tanks
        # side skirts behind the cab, and mudguards over the drive tandem
        p.box((-0.65, side * 1.2, 1.22), (3.3, 0.5, 0.06), "cab_paint")
        p.box((-2.12, side * 1.2, 0.8), (0.06, 0.6, 0.55), "dark")                    # mudflap
        for x in (0.0, -1.3):
            p.cylinder((x, side * 1.19, 0.5), 0.62, 0.05, "dark", 24, axis="Y")        # wheel arch backing

    # ---- the cab, a modern cab-over: raked windscreen, flat face, high roof
    cab = [(1.7, 1.15), (4.12, 1.15), (4.2, 1.28), (4.22, 2.45), (4.12, 2.62), (3.73, 3.66),
           (3.35, 3.72), (2.78, 3.74), (2.62, 4.1), (1.78, 4.12), (1.7, 3.98)]
    p.profile(cab, 2.5, "cab_paint")
    # lower body in a darker shade
    p.profile([(1.7, 1.15), (4.12, 1.15), (4.2, 1.28), (4.22, 1.75), (1.7, 1.75)], 2.52, "cab_dark")
    # windscreen: a thin glass slab on the rake, with a dark frame behind it
    rake = math.atan2(3.66 - 2.62, 3.73 - 4.12)
    nx, nz = math.sin(rake) * -1, math.cos(rake) * -1
    a, b = (4.115, 2.62), (3.735, 3.64)
    off = 0.025
    p.profile([a, b, (b[0] + nx * off, b[1] + nz * off), (a[0] + nx * off, a[1] + nz * off)], 2.28, "glass")
    p.profile([(4.13, 2.58), (3.72, 3.7), (3.76, 3.72), (4.17, 2.6)], 2.4, "dark")
    # sun visor and roof deflector
    p.profile([(3.78, 3.8), (4.2, 3.64), (4.23, 3.72), (3.8, 3.9)], 2.42, "cab_paint")
    p.profile([(2.72, 4.12), (1.72, 4.12), (1.72, 4.62)], 2.3, "cab_paint")
    for k in range(5):
        p.box((3.95, -0.8 + k * 0.4, 3.73), (0.08, 0.14, 0.07), "amber_lamp")          # roof markers
    p.box((2.4, 0, 4.14), (0.7, 0.8, 0.05), "glass")                                    # roof hatch

    for side in (-1, 1):
        y = side * 1.262
        # door: window, outline, handle, sleeper window
        p.profile([(4.0, 2.62), (3.7, 3.55), (2.98, 3.55), (2.98, 2.62)], 0.03, "glass", y=y)
        p.profile([(2.5, 2.7), (2.5, 3.5), (1.85, 3.5), (1.85, 2.7)], 0.03, "glass", y=y)
        p.box((3.0, y, 2.2), (0.02, 0.02, 1.35), "dark")
        p.box((4.0, y, 2.2), (0.02, 0.02, 1.35), "dark")
        p.box((3.5, y, 1.54), (1.0, 0.02, 0.02), "dark")
        p.box((3.5, y, 2.88), (1.0, 0.02, 0.02), "dark")
        p.box((3.2, y + side * 0.02, 2.3), (0.22, 0.04, 0.05), "metal")
        # steps under the door
        p.box((3.82, side * 1.34, 0.72), (0.5, 0.3, 0.05), "metal")
        # mirrors: arm, housing and glass
        p.bar((3.85, side * 1.2, 3.25), (3.7, side * 1.56, 3.2), 0.05, "dark")
        p.bar((3.85, side * 1.2, 2.35), (3.7, side * 1.56, 2.5), 0.05, "dark")
        p.box((3.68, side * 1.62, 2.85), (0.2, 0.15, 1.0), "dark")
        p.box((3.585, side * 1.62, 2.85), (0.02, 0.12, 0.9), "glass")
        # headlights, indicators, fog lights
        p.box((4.2, side * 0.98, 1.62), (0.1, 0.55, 0.34), "dark")
        p.box((4.25, side * 0.98, 1.62), (0.04, 0.46, 0.24), "headlight")
        p.box((4.25, side * 0.98, 1.4), (0.04, 0.46, 0.07), "amber_lamp")
        p.box((4.24, side * 0.72, 1.02), (0.06, 0.2, 0.12), "headlight")
        # front wheel arch trim
        p.cylinder((2.9, side * 1.27, 0.5), 0.62, 0.04, "dark", 24, axis="Y")
    # grille with slats and badge
    p.box((4.225, 0, 1.95), (0.04, 1.35, 0.95), "dark")
    for k in range(6):
        p.box((4.25, 0, 1.55 + k * 0.15), (0.03, 1.28, 0.05), "chrome")
    p.cylinder((4.255, 0, 2.2), 0.13, 0.03, "chrome", 20, axis="X")
    # bumper with air dam and tow hooks
    p.box((4.2, 0, 1.0), (0.22, 2.5, 0.3), "cab_paint")
    p.box((4.22, 0, 0.78), (0.14, 2.0, 0.2), "dark")
    for side in (-1, 1):
        p.box((4.3, side * 0.5, 0.95), (0.12, 0.1, 0.1), "metal")
    # wipers and exhaust stack
    p.bar((4.05, -0.95, 2.78), (3.9, -0.15, 3.2), 0.03, "dark")
    p.bar((4.05, 0.05, 2.78), (3.9, 0.85, 3.2), 0.03, "dark")
    p.cylinder((1.5, -1.2, 2.6), 0.1, 3.3, "chrome", 14)
    p.cylinder((1.5, -1.2, 4.3), 0.13, 0.12, "chrome", 14)
    p.cylinder((1.5, 1.2, 2.4), 0.07, 2.8, "metal", 12)
    p.build(bevel=0.045)


def trailer():
    p = c.Part("trailer")
    p.box((-5.0, 0, 1.08), (9.7, 2.4, 0.22), "dark")
    p.box((-5.0, 0, 2.62), (9.5, 2.5, 2.9), "trailer")
    for side in (-1, 1):
        p.box((-5.0, side * 1.27, 2.62), (9.5, 0.04, 0.46), "stripe")
        p.box((-5.0, side * 1.0, 1.35), (9.0, 0.06, 0.3), "dark")                       # side guard
        for k in range(11):
            p.box((-9.7 + k * 0.94, side * 1.26, 2.62), (0.05, 0.06, 2.9), "metal")     # curtain ribs
        p.box((-5.0, side * 1.27, 4.05), (9.5, 0.08, 0.1), "metal")                     # top rail
        p.box((-5.0, side * 1.27, 1.2), (9.5, 0.08, 0.1), "metal")
        p.box((-9.77, side * 1.0, 1.4), (0.06, 0.3, 0.2), "taillight")
        p.box((-9.77, side * 0.5, 1.4), (0.06, 0.16, 0.12), "amber_lamp")
    p.box((-0.32, 0, 2.62), (0.1, 2.5, 2.9), "metal")
    p.box((-9.76, 0, 1.05), (0.12, 2.4, 0.18), "metal")                                 # rear underrun bar
    for side in (-1, 1):
        p.box((-3.0, side * 0.9, 0.75), (0.1, 0.1, 0.7), "metal")                       # landing legs
        p.box((-3.0, side * 0.9, 0.42), (0.5, 0.1, 0.06), "metal")
    p.build(bevel=0.05)


def wheel():
    p = c.Part("wheel")
    p.cylinder((0, 0, 0), 0.5, 0.42, "tyre", 32, axis="Y")
    for s in (-1, 1):
        p.cylinder((0, s * 0.22, 0), 0.31, 0.05, "chrome", 28, axis="Y")
        p.cylinder((0, s * 0.245, 0), 0.1, 0.05, "dark", 14, axis="Y")
        for k in range(10):
            a = k * math.tau / 10
            p.cylinder((math.cos(a) * 0.2, s * 0.25, math.sin(a) * 0.2), 0.022, 0.04, "dark", 8, axis="Y")
    p.build(bevel=0.02)


# ---------------------------------------------------------------- gamepad (about 22x life size)
def _spline(points, per=14):
    """Closed Catmull-Rom curve through the points."""
    out = []
    n = len(points)
    for i in range(n):
        p0, p1, p2, p3 = (points[(i + k - 1) % n] for k in range(4))
        for j in range(per):
            t = j / per
            out.append(tuple(0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t
                                    + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t
                                    + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t ** 3) for d in (0, 1)))
    return out


def _slab(name, outline, z0, z1, mat, bevel, segments=6):
    """A smooth rounded slab from a 2D outline."""
    p = c.Part(name)
    index = p._slot(mat)
    bottom = [p.bm.verts.new((x, y, z0)) for x, y in outline]
    top = [p.bm.verts.new((x, y, z1)) for x, y in outline]
    faces = [p.bm.faces.new(list(reversed(bottom))), p.bm.faces.new(top)]
    for i in range(len(outline)):
        j = (i + 1) % len(outline)
        faces.append(p.bm.faces.new((bottom[i], bottom[j], top[j], top[i])))
    for f in faces:
        f.material_index = index
    return p.build(bevel=bevel, segments=segments)


def _round(name, center, radius, depth, mat, bevel, segments=32, axis="Z", top=None):
    p = c.Part(name)
    p.cylinder(center, radius, depth, mat, segments, axis, top)
    return p.build(bevel=bevel, segments=4)


def pad():
    parts = []
    # the shell: one smooth outline, mirrored, pillowed by a wide bevel
    half = [(0.0, 0.62), (0.7, 0.72), (1.25, 0.66), (1.72, 0.42), (1.98, -0.1), (2.02, -0.7),
            (1.86, -1.2), (1.5, -1.3), (1.18, -0.95), (0.8, -0.6), (0.4, -0.6)]
    outline = _spline([(x, y) for x, y in half[:-1]] + [(0.4, -0.6), (0.0, -0.62), (-0.4, -0.6)]
                      + [(-x, y) for x, y in reversed(half[1:-1])])
    parts.append(_slab("shell", outline, -0.2, 0.2, "pad_shell", 0.16))
    # darker faceplate inlay
    inner = [(x * 0.72, y * 0.7 - 0.02) for x, y in outline]
    parts.append(_slab("plate", inner, 0.18, 0.25, "pad_dark", 0.05, 3))
    # sticks: dark base, cap on a short stem
    for sx, sy in ((-1.0, 0.18), (0.62, -0.5)):
        parts.append(_round("sbase", (sx, sy, 0.3), 0.34, 0.1, "pad_shell", 0.04))
        parts.append(_round("sstem", (sx, sy, 0.42), 0.12, 0.2, "stick_cap", 0.02))
        parts.append(_round("scap", (sx, sy, 0.56), 0.27, 0.14, "stick_cap", 0.06))
    # d-pad as a soft cross
    for size in ((0.6, 0.2, 0.1), (0.2, 0.6, 0.1)):
        q = c.Part("dpad")
        q.box((-0.45, -0.5, 0.3), size, "stick_cap")
        parts.append(q.build(bevel=0.04, segments=3))
    # face buttons
    for bx, by, mat in ((1.2, 0.48, "btn_y"), (1.2, -0.04, "btn_a"), (0.94, 0.22, "btn_x"), (1.46, 0.22, "btn_b")):
        parts.append(_round("face", (bx, by, 0.3), 0.15, 0.1, mat, 0.04, 24))
    parts.append(_round("led", (0, 0.2, 0.28), 0.14, 0.06, "led", 0.02, 24))
    for x in (-0.35, 0.35):
        q = c.Part("menu")
        q.box((x, 0.22, 0.27), (0.22, 0.09, 0.05), "stick_cap")
        parts.append(q.build(bevel=0.02, segments=2))
    # bumpers and triggers on the far edge
    for side in (-1, 1):
        q = c.Part("bumper")
        q.box((side * 1.2, 0.68, 0.05), (0.95, 0.26, 0.3), "pad_dark")
        parts.append(q.build(bevel=0.1, segments=5))
        q = c.Part("trigger")
        q.box((side * 1.25, 0.85, 0.0), (0.6, 0.22, 0.32), "stick_cap")
        parts.append(q.build(bevel=0.09, segments=5))
    # bake modifiers, smooth the shading and merge into one object
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.convert(target="MESH")
    for o in parts:
        for poly in o.data.polygons:
            poly.use_smooth = True
    bpy.ops.object.join()
    merged = bpy.context.view_layer.objects.active
    merged.name = "pad"
    merged.data.name = "pad"


tractor()
trailer()
wheel()
pad()


# ---------------------------------------------------------------- roadside
def tree():
    p = c.Part("tree")
    p.cylinder((0, 0, 1.0), 0.2, 2.0, "trunk", 8)
    p.blob((0, 0, 3.0), 1.5, "leaf_a", 0.9)
    p.blob((0.7, 0.3, 2.5), 1.0, "leaf_b")
    p.blob((-0.6, -0.3, 2.7), 1.1, "leaf_a")
    p.build()


def bump():
    p = c.Part("bump")
    for k in range(7):
        p.box((0, -3.3 + k * 1.1, 0.03), (1.4, 0.55, 0.06), "bumpy" if k % 2 == 0 else "bump_black")
    p.build(bevel=0.02)


def post():
    p = c.Part("post")
    p.cylinder((0, 0, 0.55), 0.06, 1.1, "paint_white", 8)
    p.box((0, 0, 0.95), (0.1, 0.1, 0.2), "taillight")
    p.build()


tree()
bump()
post()
c.export_glb("truck")

# poster: the truck with the pad above it, then a close look at the cab for checking
scene = bpy.context.scene.collection
for name in ("tree", "bump", "post", "wheel"):
    bpy.data.objects[name].hide_render = True
for x in AXLES:
    for side in (-1, 1):
        w = bpy.data.objects["wheel"].copy()
        w.hide_render = False
        w.location = (x, side * 1.05, 0.5)
        scene.objects.link(w)
pad_obj = bpy.data.objects["pad"]
pad_obj.location = (0.5, 0, 8.5)
pad_obj.scale = (1.6, 1.6, 1.6)
pad_obj.rotation_euler = (math.radians(70), 0, 0)
c.render_poster("truck", (20, -26, 11), (0, 0, 5.2), 22)
