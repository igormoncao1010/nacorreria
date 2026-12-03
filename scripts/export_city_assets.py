"""Bake selected LowPoly_City_01 models into the game's vertex-color format.

Run with Blender 5.x: blender --background --python scripts/export_city_assets.py
The source RARs remain outside the website; only the compact baked meshes ship.
"""
import array
import json
import subprocess
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "textures" / "LowPoly_City_01fbx.rar"
TEXTURES = ROOT / "textures" / "textures.rar"
OUTPUT = ROOT / "assets"
MODEL_NAMES = [
    *(f"house_{n:02d}" for n in range(1, 11)),
    "highlivingbuilding_a", "highlivingbuilding_b", "highlivingbuilding_c", "highlivingbuilding_d",
    "hospital_a", "school_a", "bank", "postoffice", "policestation", "restaurant",
    "gasstation_a", "gasstation_b", "factorybuilding_a", "factorybuilding_b", "factorybuilding_c",
    "farmbuilding_05", "farmbuilding_08", "cheesemarket", "supermarket_a", "supermarket_b",
    "nationalstadium", *(f"park_{name}" for name in "abcdefg"),
    "land.001", *("tree" if n == 0 else f"tree.{n:03d}" for n in range(20)),
    "plant", *(f"plant.{n:03d}" for n in range(1, 20)),
    *(f"grass{n:03d}" for n in range(1, 25)),
    *(f"road_a_{n:02d}" for n in range(1, 14)),
    *(f"road_b_{n:02d}" for n in range(1, 25)),
    *(f"road_c_{n:02d}" for n in range(1, 5)),
    "road_c_01.001", "road_c_02.001", "road_c_03.001", "road_c_03.002", "road_c_04.001",
    "streetsign_a004_Mesh.001", "streetsign_a004_Mesh.002",
]
DECIMATE = {"bank": .25, "postoffice": .42, "nationalstadium": .11, "park_a": .12,
            "house_07": .72, "house_10": .8,
            **{f"tree.{n:03d}": .75 for n in range(20)}, "tree": .75,
            **{f"plant.{n:03d}": .7 for n in range(1, 20)}, "plant": .7,
            **{f"grass{n:03d}": .7 for n in range(1, 25)},
            **{f"park_{name}": .45 for name in "bcdefg"}}


def srgb(value):
    value = max(0.0, min(1.0, value))
    return 12.92 * value if value <= .0031308 else 1.055 * value ** (1 / 2.4) - .055


def main():
    with tempfile.TemporaryDirectory(prefix="nacorreria-city-") as temp:
        temp = Path(temp)
        subprocess.run(["tar", "-xf", str(SOURCE), "-C", str(temp)], check=True)
        subprocess.run(["tar", "-xf", str(TEXTURES), "-C", str(temp)], check=True)
        fbx = temp / "LowPoly_City_01fbx.fbx"
        bpy.ops.import_scene.fbx(filepath=str(fbx), use_image_search=True)
        bpy.context.view_layer.update()

        all_materials = list(bpy.data.materials)
        image_pixels = {}
        for material in all_materials:
            if not material.use_nodes:
                continue
            for node in material.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image:
                    image = node.image
                    if image.size[0] and image.size[1]:
                        values = array.array("f", [0.0]) * (image.size[0] * image.size[1] * 4)
                        image.pixels.foreach_get(values)
                        image_pixels[image.name] = (image.size[0], image.size[1], values)

        data = array.array("f")
        manifest = {"format": 1, "stride": 6, "models": {}}
        for name in MODEL_NAMES:
            obj = bpy.data.objects.get(name)
            if not obj or obj.type != "MESH":
                print("SKIP missing", name)
                continue
            ratio = DECIMATE.get(name)
            if ratio:
                modifier = obj.modifiers.new("GameAssetReduction", "DECIMATE")
                modifier.ratio = ratio
                bpy.context.view_layer.update()
            evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            mesh = evaluated.to_mesh()
            mesh.calc_loop_triangles()
            uv_layer = mesh.uv_layers.active.data if mesh.uv_layers.active else None
            world = obj.matrix_world
            verts = [world @ vertex.co for vertex in mesh.vertices]
            if not verts:
                evaluated.to_mesh_clear()
                continue
            min_x, max_x = min(v.x for v in verts), max(v.x for v in verts)
            min_y, max_y = min(v.y for v in verts), max(v.y for v in verts)
            min_z, max_z = min(v.z for v in verts), max(v.z for v in verts)
            center_x, center_depth = (min_x + max_x) / 2, (min_y + max_y) / 2
            start = len(data)

            for tri in mesh.loop_triangles:
                polygon = mesh.polygons[tri.polygon_index]
                material = mesh.materials[polygon.material_index] if polygon.material_index < len(mesh.materials) else None
                image = None
                if material and material.use_nodes:
                    for node in material.node_tree.nodes:
                        if node.type == "TEX_IMAGE" and node.image and node.image.name in image_pixels:
                            image = node.image
                            break
                sampled = image_pixels.get(image.name) if image else None
                for loop_index, vertex_index in zip(tri.loops, tri.vertices):
                    point = verts[vertex_index]
                    if sampled and uv_layer:
                        width, height, pixels = sampled
                        uv = uv_layer[loop_index].uv
                        px = max(0, min(width - 1, int(uv.x * (width - 1))))
                        py = max(0, min(height - 1, int(uv.y * (height - 1))))
                        offset = (py * width + px) * 4
                        color = [srgb(pixels[offset + k]) for k in range(3)]
                    else:
                        diffuse = material.diffuse_color[:3] if material else (.65, .65, .65)
                        color = [srgb(c) for c in diffuse]
                    # Blender's source pack is Z-up; map its original vertical
                    # axis to the browser game's Y-up world.
                    data.extend((point.x - center_x, point.z - min_z, center_depth - point.y, *color))

            count = len(data) - start
            if count:
                manifest["models"][name] = {
                    "offset": start, "count": count,
                    "width": max_x - min_x, "height": max_z - min_z, "depth": max_y - min_y,
                }
                print("BAKED", name, "vertices", count // 6, "faces", count // 18)
            evaluated.to_mesh_clear()
            if ratio:
                obj.modifiers.clear()

        OUTPUT.mkdir(parents=True, exist_ok=True)
        with (OUTPUT / "city-models.bin").open("wb") as handle:
            data.tofile(handle)
        (OUTPUT / "city-models.json").write_text(json.dumps(manifest, separators=(",", ":")), encoding="utf-8")
        print("WROTE", len(manifest["models"]), "models,", len(data), "floats,", len(data) * 4, "bytes")


main()
