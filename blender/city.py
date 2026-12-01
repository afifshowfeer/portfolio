"""The miniature junction.  Run:  blender -b -P blender/city.py

Units are metres. Blender +Y is "north"; the viewer sees it as -Z.
Road layout must match src/sim/traffic.ts.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as c  # noqa: E402

random.seed(7)
c.reset()

base, roads, marks, walks, build, green, street = (
    c.Part(n) for n in ("base", "roads", "marks", "walks", "buildings", "trees", "street"))

# plinth: wooden stand, soil layer, grass top (surface at z = 0)
base.box((0, 0, -3.4), (94, 68, 1.6), "wood")
base.box((0, 0, -1.55), (90, 64, 2.1), "soil")
base.box((0, 0, -0.3), (90, 64, 0.4), "grass")

# carriageways
roads.box((0, 0, -0.05), (90, 14, 0.14), "asphalt")        # main road
roads.box((0, 0, -0.06), (7, 64, 0.14), "asphalt")         # cross road
roads.box((0, 11, -0.055), (90, 3.6, 0.14), "asphalt")     # one-way service lane
roads.box((24.5, -8.7, -0.05), (41, 3.4, 0.14), "asphalt")  # kerbside strip

Z = 0.03
for side in (-1, 1):
    # centre double line, lane dashes, edge lines
    for seg in (-26, 26):
        marks.box((seg, side * 0.18, Z), (38, 0.12, 0.02), "paint_yellow")
        marks.box((seg, side * 6.75, Z), (38, 0.14, 0.02), "paint_white")
    x = 8.5
    while x < 44:
        marks.box((side * x, 3.5, Z), (2.2, 0.14, 0.02), "paint_white")
        marks.box((side * x, -3.5, Z), (2.2, 0.14, 0.02), "paint_white")
        x += 4.6
    # zebra crossings
    y = -6.2
    while y <= 6.2:
        marks.box((side * 5.2, y, Z), (1.9, 0.55, 0.02), "paint_white")
        y += 1.25
    x = -3.0
    while x <= 3.0:
        marks.box((x, side * 8.3 if side < 0 else 8.1, Z), (0.45, 1.5, 0.02), "paint_white")
        x += 1.0
# stop lines (left-hand traffic)
marks.box((-7.0, 3.5, Z), (0.35, 6.6, 0.02), "paint_white")
marks.box((7.0, -3.5, Z), (0.35, 6.6, 0.02), "paint_white")
marks.box((-1.75, -11.0, Z), (3.2, 0.35, 0.02), "paint_white")
marks.box((1.75, 14.0, Z), (3.2, 0.35, 0.02), "paint_white")
# service lane arrows point east
for x in (-32, -14, 14, 32):
    marks.box((x, 11, Z), (2.4, 0.22, 0.02), "paint_white")
    marks.bar((x + 1.9, 11, Z), (x + 0.7, 11.75, Z), 0.18, "paint_white")
    marks.bar((x + 1.9, 11, Z), (x + 0.7, 10.25, Z), 0.18, "paint_white")
# no-parking zone: hatched yellow box
marks.box((18, -7.45, Z), (16, 0.16, 0.02), "paint_yellow")
marks.box((18, -9.95, Z), (16, 0.16, 0.02), "paint_yellow")
for i in range(13):
    x = 10.4 + i * 1.2
    marks.bar((x, -9.9, Z), (x + 1.5, -7.5, Z), 0.12, "paint_yellow")

# median, sidewalks and kerbs
for side in (-1, 1):
    walks.box((side * 24.25, 8.1, 0.05), (41.5, 1.9, 0.26), "kerb")
    walks.box((side * 24.25, 8.1, 0.19), (41.1, 1.5, 0.06), "grass")
    walks.box((side * 24.25, 14.4, 0.04), (41.5, 3.0, 0.24), "pavement")
walks.box((-24.25, -8.6, 0.04), (41.5, 3.0, 0.24), "pavement")
walks.box((24.25, -11.9, 0.04), (41.5, 2.8, 0.24), "pavement")
for sx in (-5.2, 5.2):
    walks.box((sx, 23.5, 0.03), (2.6, 15, 0.2), "pavement")
    walks.box((sx, -22.5, 0.03), (2.6, 19, 0.2), "pavement")


def building(x, y, w, d, h, wall, roof, front):
    """front = +1/-1: which Y side faces the main road."""
    build.box((x, y, h / 2), (w, d, h), wall)
    build.box((x, y, h + 0.12), (w + 0.35, d + 0.35, 0.28), "kerb")
    build.box((x, y, h + 0.3), (w - 0.3, d - 0.3, 0.1), roof)
    face = y + front * (d / 2 + 0.04)
    floors = max(1, int((h - 1.6) // 1.8))
    columns = max(2, int(w // 1.9))
    step = w / columns
    for floor in range(floors):
        z = 2.7 + floor * 1.8
        if z + 0.6 > h:
            break
        for col in range(columns):
            wx = x - w / 2 + step * (col + 0.5)
            build.box((wx, face, z), (step * 0.6, 0.1, 1.05), "glass")
            build.box((wx, face + front * 0.06, z - 0.6), (step * 0.7, 0.2, 0.1), "kerb")
        for side in (-1, 1):
            for k in range(max(1, int(d // 2.6))):
                wy = y - d / 2 + 1.4 + k * 2.4
                build.box((x + side * (w / 2 + 0.04), wy, z), (0.1, 1.2, 1.05), "glass")
    build.box((x, face, 0.9), (w * 0.78, 0.12, 1.5), "glass")
    build.box((x, face + front * 0.55, 1.85), (w * 0.86, 1.1, 0.14), "awning")
    for _ in range(random.randint(1, 3)):
        ux = x + random.uniform(-w / 3, w / 3)
        uy = y + random.uniform(-d / 3, d / 3)
        build.box((ux, uy, h + 0.7), (1.1, 0.9, 0.7), "metal")
    build.cylinder((x + w / 3.2, y - d / 3.2, h + 1.0), 0.55, 1.2, "dark", 14)


walls = ["wall_cream", "wall_brick", "wall_blue", "wall_white"]
# tall on the far (north) side, low on the near side so the camera sees the road
for i, (x, w, h) in enumerate([(-37, 11, 9), (-25, 9, 13), (-13, 10, 7.5), (13, 9, 11), (24.5, 10, 7), (37, 11, 14.5)]):
    building(x, 22 + random.uniform(-0.8, 0.8), w, 8.5, h, walls[i % 4], "roof_grey", -1)
for i, (x, w, h) in enumerate([(-37, 10, 5), (-25, 9, 3.6), (-13, 9, 4.6), (14, 10, 3.4), (27, 11, 4.4), (39, 8, 3.2)]):
    building(x, -22 + random.uniform(-1, 1), w, 8, h, walls[(i + 2) % 4], "roof_red", 1)


def tree(x, y, s=1.0):
    green.cylinder((x, y, 0.8 * s), 0.18 * s, 1.6 * s, "trunk", 8)
    leaf = random.choice(["leaf_a", "leaf_b"])
    green.blob((x, y, 2.2 * s), 1.05 * s, leaf, 0.9)
    for _ in range(3):
        green.blob((x + random.uniform(-0.6, 0.6) * s, y + random.uniform(-0.6, 0.6) * s,
                    (2.0 + random.uniform(0, 0.9)) * s), 0.65 * s, leaf)


for x in range(-40, 44, 8):
    if abs(x) < 9:
        continue
    tree(x + random.uniform(-1, 1), 8.1, 0.62)
    tree(x + random.uniform(-1.5, 1.5), 16.4, 0.9)
    tree(x + random.uniform(-1.5, 1.5), -15.2 + random.uniform(-0.6, 0.6), 0.95)
for _ in range(46):
    x = random.choice([-1, 1]) * random.uniform(7.5, 43)
    tree(x, random.choice([random.uniform(27.5, 30.5), random.uniform(-30.5, -27)]), random.uniform(0.8, 1.35))


def lamp(x, y, toward):
    street.cylinder((x, y, 2.7), 0.11, 5.4, "metal", 8)
    street.bar((x, y, 5.4), (x, y + toward * 1.5, 5.55), 0.1, "metal")
    street.box((x, y + toward * 1.7, 5.5), (0.35, 0.65, 0.14), "dark")
    street.box((x, y + toward * 1.7, 5.4), (0.26, 0.5, 0.05), "headlight")


for x in (-34, -18, 18, 34):
    lamp(x, 13.4, -1)
    lamp(x + 4, -12.6 if x > 0 else -7.9, 1)

# signal masts; the coloured lamps are added by the viewer
for x, y in ((-7.6, 7.7), (7.6, -7.7), (-4.4, -11.0), (4.4, 14.0)):
    street.cylinder((x, y, 2.2), 0.14, 4.4, "dark", 10)
    street.box((x, y, 4.85), (0.55, 0.55, 1.5), "dark")

# benches, bins, bollards, people
for x in (-30, -21, -11, 12, 29, 36):
    street.box((x, 15.2, 0.62), (1.6, 0.45, 0.1), "wood")
    street.box((x, 15.45, 0.95), (1.6, 0.08, 0.45), "wood")
    for dx in (-0.65, 0.65):
        street.box((x + dx, 15.2, 0.38), (0.1, 0.4, 0.45), "dark")
    street.cylinder((x + 1.4, 15.2, 0.55), 0.25, 0.8, "dark", 10)
for i in range(26):
    x = random.choice([-1, 1]) * random.uniform(6.5, 40)
    y = random.choice([13.7, 14.6, -12.4 if x > 0 else -8.2])
    shirt = random.choice(["wall_brick", "battery", "accent", "shell", "pcb"])
    street.cylinder((x, y, 0.55), 0.16, 0.75, "carbon", 8)
    street.cylinder((x, y, 1.2), 0.24, 0.7, shirt, 8, top=0.18)
    street.blob((x, y, 1.75), 0.19, "wall_cream")
# bus shelter
for dx in (-2, 2):
    street.cylinder((-18 + dx, -9.4, 1.35), 0.09, 2.4, "metal", 8)
street.box((-18, -9.2, 2.6), (4.8, 1.8, 0.16), "battery")
street.box((-18, -9.9, 1.4), (4.2, 0.08, 1.7), "glass")

for part in (base, roads, marks, walks):
    part.build()
street.build()
for part in (build,):
    part.build(bevel=0.05)
green.build()

c.export_glb("city")
c.render_poster("city", (45, -75, 55), (0, 0, 0), 105)
