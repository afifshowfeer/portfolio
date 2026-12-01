"""Shared helpers for the headless Blender asset scripts (realistic miniature)."""
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "public" / "models"
POSTERS = ROOT / "public" / "media" / "posters"

# name: (hex colour, roughness, metallic, emission strength)
MATERIALS = {
    "asphalt": ("#3b3e44", 0.95, 0.0, 0),
    "paint_white": ("#e9e6da", 0.7, 0.0, 0),
    "paint_yellow": ("#e2b33c", 0.7, 0.0, 0),
    "pavement": ("#a9a39a", 0.9, 0.0, 0),
    "kerb": ("#c9c4b8", 0.85, 0.0, 0),
    "grass": ("#6f8f4e", 1.0, 0.0, 0),
    "soil": ("#6b4f3a", 1.0, 0.0, 0),
    "wood": ("#8a6446", 0.7, 0.0, 0),
    "trunk": ("#6d4c33", 0.9, 0.0, 0),
    "leaf_a": ("#4f7f3f", 0.9, 0.0, 0),
    "leaf_b": ("#6a9a45", 0.9, 0.0, 0),
    "wall_cream": ("#e4d3b4", 0.85, 0.0, 0),
    "wall_brick": ("#b3634a", 0.9, 0.0, 0),
    "wall_blue": ("#8fa9ba", 0.8, 0.0, 0),
    "wall_white": ("#e8e6e1", 0.8, 0.0, 0),
    "roof_red": ("#9b4a38", 0.8, 0.0, 0),
    "roof_grey": ("#6c7077", 0.85, 0.0, 0),
    "glass": ("#33536b", 0.12, 0.35, 0),
    "awning": ("#d4604a", 0.7, 0.0, 0),
    "metal": ("#8d939c", 0.35, 0.8, 0),
    "dark": ("#202329", 0.6, 0.2, 0),
    "paint": ("#d8d8d8", 0.28, 0.35, 0),  # re-tinted per vehicle in the viewer
    "tyre": ("#16171a", 0.9, 0.0, 0),
    "headlight": ("#fff4d0", 0.3, 0.0, 1.5),
    "taillight": ("#d63a2f", 0.3, 0.0, 1.0),
    "shell": ("#e7e9ec", 0.3, 0.2, 0),
    "carbon": ("#2a2d33", 0.45, 0.4, 0),
    "pcb": ("#1f7a4d", 0.6, 0.1, 0),
    "chip": ("#151619", 0.4, 0.3, 0),
    "gold": ("#d9ae4c", 0.35, 0.9, 0),
    "copper": ("#c0754a", 0.35, 0.9, 0),
    "battery": ("#3568c9", 0.5, 0.1, 0),
    "accent": ("#ff8a2a", 0.4, 0.1, 0),
    "led": ("#46e08a", 0.4, 0.0, 2.0),
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _linear(channel):
    return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4


def material(name):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    colour, roughness, metallic, emission = MATERIALS[name]
    h = colour.lstrip("#")
    rgba = (*[_linear(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission:
        bsdf.inputs["Emission Color"].default_value = rgba
        bsdf.inputs["Emission Strength"].default_value = emission
    mat.diffuse_color = rgba
    return mat


class Part:
    """Collects primitives into a single mesh object."""

    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.materials = []

    def _slot(self, mat_name):
        if mat_name not in self.materials:
            self.materials.append(mat_name)
        return self.materials.index(mat_name)

    def _paint(self, verts, mat_name):
        index = self._slot(mat_name)
        for face in {f for v in verts for f in v.link_faces}:
            face.material_index = index

    def box(self, center, size, mat, yaw=0.0):
        matrix = Matrix.LocRotScale(Vector(center), Matrix.Rotation(yaw, 3, "Z"), Vector(size))
        self._paint(bmesh.ops.create_cube(self.bm, size=1.0, matrix=matrix)["verts"], mat)

    def cylinder(self, center, radius, depth, mat, segments=16, axis="Z", top=None):
        rotation = {"Z": Matrix(), "X": Matrix.Rotation(1.5707963, 4, "Y"),
                    "Y": Matrix.Rotation(1.5707963, 4, "X")}[axis]
        verts = bmesh.ops.create_cone(
            self.bm, cap_ends=True, segments=segments, radius1=radius,
            radius2=radius if top is None else top, depth=depth,
            matrix=Matrix.Translation(center) @ rotation)["verts"]
        self._paint(verts, mat)

    def blob(self, center, radius, mat, squash=1.0):
        matrix = Matrix.LocRotScale(Vector(center), None, Vector((1, 1, squash)))
        verts = bmesh.ops.create_icosphere(self.bm, subdivisions=2, radius=radius, matrix=matrix)["verts"]
        self._paint(verts, mat)

    def bar(self, start, end, thickness, mat):
        a, b = Vector(start), Vector(end)
        rotation = (b - a).to_track_quat("X", "Z").to_matrix()
        matrix = Matrix.LocRotScale((a + b) / 2, rotation, Vector(((b - a).length, thickness, thickness)))
        self._paint(bmesh.ops.create_cube(self.bm, size=1.0, matrix=matrix)["verts"], mat)

    def profile(self, points, width, mat, y=0.0):
        """Extrude a side profile [(x, z), ...] across the Y axis."""
        index = self._slot(mat)
        left = [self.bm.verts.new((px, y - width / 2, pz)) for px, pz in points]
        right = [self.bm.verts.new((px, y + width / 2, pz)) for px, pz in points]
        faces = [self.bm.faces.new(left), self.bm.faces.new(list(reversed(right)))]
        for i in range(len(points)):
            j = (i + 1) % len(points)
            faces.append(self.bm.faces.new((left[j], left[i], right[i], right[j])))
        for face in faces:
            face.material_index = index

    def build(self, origin=(0, 0, 0), explode=None, parent=None, bevel=0.0, segments=1):
        """Create the object. Geometry is authored in world space."""
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        bmesh.ops.translate(self.bm, vec=-Vector(origin), verts=self.bm.verts)
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for mat_name in self.materials:
            mesh.materials.append(material(mat_name))
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.location = origin
        if parent:
            obj.parent = parent
            obj.location = Vector(origin) - parent.location
        if bevel:
            mod = obj.modifiers.new("bevel", "BEVEL")
            mod.width = bevel
            mod.segments = segments
            mod.limit_method = "ANGLE"
        if explode:
            x, y, z = explode
            # glTF is Y-up; custom properties are not axis-converted on export.
            obj["explode"] = [float(x), float(z), float(-y)]
        return obj


def export_glb(name):
    MODELS.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(MODELS / f"{name}.glb"), export_format="GLB",
        export_extras=True, export_apply=True, export_animations=False, export_texcoords=False)


def render_poster(name, camera_pos, target, ortho_scale):
    """Sunlit Workbench render, used as the no-WebGL fallback."""
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_end = 1000
    cam = bpy.data.objects.new("cam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = camera_pos
    cam.rotation_euler = (Vector(target) - Vector(camera_pos)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    scene.render.engine = "BLENDER_WORKBENCH"
    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.color_type = "MATERIAL"
    shading.show_shadows = True
    shading.show_cavity = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x = 1400
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    POSTERS.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(POSTERS / f"{name}.png")
    bpy.ops.render.render(write_still=True)
