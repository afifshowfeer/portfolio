"""The tabletop parking prototype.  Run: blender -b -P blender/parking.py

1 unit = 1 cm. Layout must match src/parking/sim.ts. The sensor and cars are
templates authored at the origin, facing +X; the viewer places copies of them.
"""
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as c  # noqa: E402

c.MATERIALS.update({
    "paper": ("#ece9df", 0.95, 0.0, 0),
    "ink": ("#6b5560", 0.9, 0.0, 0),
    "table": ("#4a3527", 0.55, 0.0, 0),
    "sensor_pcb": ("#1d4f9c", 0.5, 0.1, 0),
    "mesh": ("#3c3f45", 0.4, 0.7, 0),
    "breadboard": ("#dedbd2", 0.8, 0.0, 0),
    "rack": ("#2c3a52", 0.45, 0.4, 0),
    "violet": ("#7a5cc7", 0.4, 0.2, 0),
})
c.reset()

# table, paper and hand-drawn slot lines (paper surface at z = 0)
table = c.Part("table")
table.box((0, -2, -2.1), (96, 74, 3.0), "table")
table.box((0, 0, -0.3), (64, 42, 0.5), "paper")
table.build(bevel=0.25)

lines = c.Part("lines")
for side in (-1, 1):
    # two stalls per side, open toward the driving lane: side lines and a back line
    for y in (-14, -4, 4, 14):
        lines.box((side * 18.5, y, -0.04), (19.4, 0.22, 0.05), "ink")
    for y in (-9, 9):
        lines.box((side * 28, y, -0.04), (0.22, 10.2, 0.05), "ink")
# dashed centre line of the driving lane
for k in range(-4, 5):
    lines.box((0, k * 4.4, -0.04), (0.22, 2.2, 0.05), "ink")
lines.build()

# breadboard under the controller
board = c.Part("breadboard")
board.box((0, -27, 0.1), (24, 11, 1.2), "breadboard")
for i in range(-10, 11):
    for j in (-4, -3, 3, 4):
        board.box((i * 1.05, -27 + j, 0.72), (0.3, 0.3, 0.06), "chip")
board.build(bevel=0.12)

# ESP32 development board, which comes apart
E = (0, -27, 1.7)


def esp(name, explode, build, bevel=0.06):
    part = c.Part(name)
    build(part)
    part.build(origin=E, explode=explode, bevel=bevel)


esp("pcb", (0, 0, 2), lambda p: p.box((0, -27, 1.6), (13, 6.4, 0.35), "chip"))


def pins(p):
    for i in range(15):
        for side in (-1, 1):
            p.box((-5.9 + i * 0.84, -27 + side * 2.8, 1.35), (0.28, 0.28, 1.5), "gold")
            p.box((-5.9 + i * 0.84, -27 + side * 2.8, 1.92), (0.62, 0.62, 0.3), "chip")


esp("pins", (0, 0, 0), pins, 0)
esp("module", (3, -8, 7), lambda p: p.box((2.2, -27, 2.2), (5.2, 4.2, 0.8), "metal"), 0.15)


def antenna(p):
    p.box((5.7, -27, 1.85), (1.7, 4.2, 0.12), "chip")
    for k in range(5):
        y = -28.6 + k * 0.8
        p.box((5.7, y, 1.95), (1.3, 0.16, 0.08), "gold")
        p.box((6.3 if k % 2 else 5.1, y + 0.4, 1.95), (0.16, 0.8, 0.08), "gold")


esp("antenna", (10, -6, 3), antenna, 0)
esp("usb", (-12, -6, 4), lambda p: (p.box((-6.2, -27, 2.25), (1.9, 2.4, 0.9), "metal"),
                                    p.box((-7.15, -27, 2.25), (0.1, 1.8, 0.5), "chip")))


def buttons(p):
    for side in (-1, 1):
        p.box((-4.4, -27 + side * 1.9, 2.0), (1.1, 1.1, 0.45), "metal")
        p.cylinder((-4.4, -27 + side * 1.9, 2.35), 0.32, 0.3, "dark", 12)
    p.box((-2.0, -27 + 1.3, 1.9), (1.4, 1.4, 0.3), "dark")
    p.box((-2.0, -27 - 1.3, 1.85), (0.5, 0.35, 0.18), "led")


esp("regulator", (-5, -9, 6), buttons)


# cloud stations: raised plinths behind the table (viewer y = 9, z = -36)
def plinth(name, x, y, paint):
    p = c.Part(name)
    p.box((x, y, 4.2), (11, 9, 1.0), "rack")
    p.box((x, y, 4.85), (10, 8, 0.3), "dark")
    p.cylinder((x, y, 0.1), 0.8, 7.4, "metal", 12)
    paint(p, x, y)
    p.build(bevel=0.18)


def broker(p, x, y):
    for k in range(3):
        p.box((x - 3 + k * 3, y, 7.4), (2.4, 5, 4.6), "rack")
        for j in range(5):
            p.box((x - 3 + k * 3, y - 2.55, 5.9 + j * 0.8), (1.7, 0.1, 0.22), "led" if (j + k) % 3 == 0 else "metal")


def function(p, x, y):
    p.box((x, y, 8.0), (5.4, 5.4, 5.4), "accent")
    for dx, dz, h in ((-0.9, 0, 3.8), (0.9, 0, 3.8)):
        p.bar((x + dx - 0.7, y - 2.85, 8 - h / 2), (x + dx + 0.5, y - 2.85, 8 + h / 2), 0.55, "shell")


def database(p, x, y):
    for k in range(3):
        p.cylinder((x, y, 6.0 + k * 1.9), 3.0, 1.6, "violet", 28)
        p.cylinder((x, y, 6.9 + k * 1.9), 2.7, 0.2, "shell", 28)


def monitor(p, x, y):
    p.box((x, y, 5.5), (3.4, 2.4, 0.4), "metal")
    p.box((x, y + 0.4, 7.0), (0.9, 0.6, 3.0), "metal")
    p.box((x, y, 10.6), (13, 0.8, 8.6), "dark")


plinth("station_iot", -24, 36, broker)
plinth("station_lambda", -8, 39, function)
plinth("station_db", 8, 39, database)
plinth("station_dash", 25, 36, monitor)


def sensor():
    """HC-SR04: face at x = 0, looking toward +X."""
    p = c.Part("sensor")
    p.box((-1.3, 0, 2.3), (0.3, 6.4, 3.0), "sensor_pcb")
    for side in (-1, 1):
        p.cylinder((-0.6, side * 1.75, 2.3), 1.22, 1.1, "metal", 28, axis="X")
        p.cylinder((-0.03, side * 1.75, 2.3), 0.95, 0.08, "mesh", 28, axis="X")
        p.cylinder((0.02, side * 1.75, 2.3), 0.45, 0.06, "chip", 20, axis="X")
    p.box((-0.9, 0, 3.4), (0.55, 1.1, 0.45), "metal")
    for i in range(4):
        p.box((-1.5, -0.75 + i * 0.5, 0.45), (0.16, 0.16, 1.4), "gold")
    p.box((-1.5, 0, 0.9), (0.45, 2.2, 0.4), "chip")
    p.build(bevel=0.05)


def toy_car(name, roof_back, roof_front, spoiler):
    """Die-cast toy, 9 cm long, nose toward +X."""
    p = c.Part(name)
    p.profile([(-4.4, 0.7), (4.3, 0.7), (4.55, 1.5), (3.9, 1.95), (1.4, 2.2),
               (-2.8, 2.3), (-4.45, 2.0)], 3.9, "paint")
    p.profile([(roof_back - 1.0, 2.2), (roof_front + 1.1, 2.15), (roof_front, 3.35), (roof_back, 3.4)], 3.4, "glass")
    p.profile([(roof_back, 3.3), (roof_front, 3.25), (roof_front - 0.15, 3.55), (roof_back + 0.1, 3.6)], 3.45, "paint")
    for y in (-0.55, 0.55):
        p.box((2.8, y, 2.1), (2.4, 0.42, 0.06), "shell")
    if spoiler:
        p.box((-4.1, 0, 2.75), (0.8, 4.0, 0.18), "paint")
        for y in (-1.5, 1.5):
            p.box((-4.1, y, 2.4), (0.35, 0.18, 0.6), "dark")
    for x in (-2.8, 2.8):
        for side in (-1, 1):
            p.cylinder((x, side * 2.0, 0.92), 0.92, 0.75, "tyre", 24, axis="Y")
            p.cylinder((x, side * 2.4, 0.92), 0.48, 0.1, "metal", 14, axis="Y")
    for side in (-1, 1):
        p.box((4.5, side * 1.25, 1.35), (0.15, 0.8, 0.35), "headlight")
        p.box((-4.45, side * 1.3, 1.6), (0.12, 0.75, 0.3), "taillight")
    p.build(bevel=0.18)


sensor()
toy_car("car_a", -1.9, 0.1, True)
toy_car("car_b", -2.4, 0.5, False)
c.export_glb("parking")

# poster: stand copies of the templates in their places
scene = bpy.context.scene.collection
templates = {n: bpy.data.objects[n] for n in ("sensor", "car_a", "car_b")}
for obj in templates.values():
    obj.hide_render = True


def place(name, x, y, flip):
    copy = templates[name].copy()
    copy.hide_render = False
    copy.location = (x, y, 0)
    copy.rotation_euler = (0, 0, 3.14159265 if flip else 0)
    scene.objects.link(copy)


for x, y in ((-26, 9), (-26, -9), (26, 9), (26, -9)):
    place("sensor", x, y, x > 0)
place("car_a", -17.5, 9, True)
place("car_b", 17.5, -9, False)
c.render_poster("parking", (50, -80, 70), (0, 4, 0), 100)
