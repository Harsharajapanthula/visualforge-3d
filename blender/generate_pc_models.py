"""Blender Python script to procedurally generate and export optimized GLB models for VisualForge 3D.

Run headless via Blender:
    blender --background --python blender/generate_pc_models.py -- --output ./frontend/public/models
"""

import argparse
import os
import sys

try:
    import bpy  # type: ignore
except ImportError:
    print("This script must be run inside Blender: blender --background --python blender/generate_pc_models.py")
    sys.exit(0)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_material(name: str, rgba: tuple[float, float, float, float], metallic: float = 0.4, roughness: float = 0.4):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
    return mat


def add_box(name: str, size: tuple[float, float, float], location: tuple[float, float, float], mat):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    obj.data.materials.append(mat)
    return obj


def export_glb(filepath: str):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_draco_mesh_compression_enable=True,
        export_apply=True,
    )


def build_all_models(output_dir: str):
    specs = {
        "pc_case.glb": (1.6, 2.6, 2.6, (0.12, 0.16, 0.23, 1.0)),
        "motherboard.glb": (0.08, 1.55, 1.3, (0.06, 0.09, 0.16, 1.0)),
        "cpu.glb": (0.05, 0.28, 0.28, (0.65, 0.72, 0.80, 1.0)),
        "ram.glb": (0.22, 0.46, 0.04, (0.22, 0.74, 0.97, 1.0)),
        "ssd.glb": (0.04, 0.14, 0.44, (0.06, 0.72, 0.50, 1.0)),
        "cpu_cooler.glb": (0.52, 0.44, 0.34, (0.80, 0.84, 0.88, 1.0)),
        "gpu.glb": (0.66, 0.24, 1.18, (0.39, 0.40, 0.95, 1.0)),
        "psu.glb": (0.90, 0.52, 0.95, (0.20, 0.25, 0.33, 1.0)),
    }
    for filename, (w, h, d, color) in specs.items():
        clear_scene()
        mat = create_material(filename.replace(".glb", "_mat"), color)
        add_box(filename.replace(".glb", ""), (w, h, d), (0.0, 0.0, 0.0), mat)
        export_glb(os.path.join(output_dir, filename))
        print(f"Exported {filename} -> {output_dir}")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="./exports/models")
    args = parser.parse_args(argv)
    build_all_models(args.output)
