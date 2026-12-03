"""Export individual editable GLB scenes from the downloaded LowPoly City pack."""
import json
import subprocess
import tempfile
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "godot-map" / "Models"
PACK = ROOT / "textures" / "LowPoly_City_01.rar"
TEXTURES = ROOT / "textures" / "textures.rar"
FBX_PACK = ROOT / "textures" / "LowPoly_City_01fbx.rar"
NAMES = [
    *(f"house_{i:02d}" for i in range(1, 11)),
    "highlivingbuilding_a", "highlivingbuilding_b", "highlivingbuilding_c", "highlivingbuilding_d",
    "hospital_a", "school_a", "government_a", "bank", "postoffice", "policestation", "restaurant",
    "gasstation_a", "gasstation_b", "factorybuilding_a", "factorybuilding_b", "factorybuilding_c",
    "farmbuilding_05", "farmbuilding_08", "cheesemarket", "supermarket_a", "supermarket_b",
    "nationalstadium", *(f"park_{letter}" for letter in "abcdefg"), "land.001",
    *("tree" if i == 0 else f"tree.{i:03d}" for i in range(20)),
    "plant", *(f"plant.{i:03d}" for i in range(1, 20)),
    *(f"grass{i:03d}" for i in range(1, 25)),
    *(f"road_a_{i:02d}" for i in range(1, 14)),
    *(f"road_b_{i:02d}" for i in range(1, 25)),
    *(f"road_c_{i:02d}" for i in range(1, 5)),
    "road_c_01.001", "road_c_02.001", "road_c_03.001", "road_c_03.002", "road_c_04.001",
    "streetsign_a004_Mesh.001", "streetsign_a004_Mesh.002",
]


def export_model(source, name):
    src = bpy.data.objects.get(name)
    if not src or src.type != "MESH":
        print("SKIP", name)
        return None
    matrix = src.matrix_world.copy()
    points = [matrix @ vertex.co for vertex in src.data.vertices]
    if not points:
        return None
    min_z = min(point.z for point in points)
    center_x = (min(point.x for point in points) + max(point.x for point in points)) * .5
    center_y = (min(point.y for point in points) + max(point.y for point in points)) * .5
    mesh = src.data.copy()
    for vertex in mesh.vertices:
        point = matrix @ vertex.co
        # Keep Blender Z-up coordinates until the glTF exporter performs the
        # standard Z-up to Y-up conversion for Godot.
        vertex.co = Vector((point.x - center_x, point.y - center_y, point.z - min_z))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = Matrix.Identity(4)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    path = MODEL_DIR / f"{name.replace('.', '_')}.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format="GLB", use_selection=True,
        export_apply=True, export_texcoords=True, export_normals=True,
        export_materials="EXPORT", export_image_format="AUTO", export_yup=True,
    )
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.meshes.remove(mesh)
    return {"file": path.name, "width": round(max(p.x for p in points) - min(p.x for p in points), 4),
            "height": round(max(p.z for p in points) - min(p.z for p in points), 4),
            "depth": round(max(p.y for p in points) - min(p.y for p in points), 4)}


with tempfile.TemporaryDirectory(prefix="nacorreria-models-") as tmp:
    temp = Path(tmp)
    subprocess.run(["tar", "-xf", str(PACK), "-C", str(temp)], check=True)
    subprocess.run(["tar", "-xf", str(TEXTURES), "-C", str(temp)], check=True)
    blend = temp / "LowPoly_City_01.blend"
    if not blend.exists():
        subprocess.run(["tar", "-xf", str(FBX_PACK), "-C", str(temp)], check=True)
        bpy.ops.import_scene.fbx(filepath=str(temp / "LowPoly_City_01fbx.fbx"), use_image_search=True)
    else:
        bpy.ops.wm.open_mainfile(filepath=str(blend))
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for index, name in enumerate(NAMES, 1):
        result = export_model(bpy.context.scene, name)
        if result:
            manifest[name] = result
        if index % 10 == 0:
            print("EXPORTED", index, "of", len(NAMES))
    (MODEL_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("WROTE", len(manifest), "downloaded meshes to", MODEL_DIR)
