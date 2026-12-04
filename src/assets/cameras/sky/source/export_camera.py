import bpy, os
bpy.ops.wm.open_mainfile(filepath='/tmp/cm/blend/now.blend')
bpy.ops.object.select_all(action='DESELECT')
skip={'Lens_Optical_ReflectionFlag'}
n=0
for o in bpy.data.objects:
    if o.type in ('MESH','FONT') and not o.hide_render and o.visible_get() is not None and o.name not in skip and not o.name.startswith('CUT_'):
        try:
            o.hide_set(False); o.hide_viewport=False; o.select_set(True); n+=1
        except Exception as e: print('skip',o.name,e)
print('selected',n)
bpy.ops.export_scene.gltf(filepath='/tmp/cm/out/polaroid-now.glb', export_format='GLB', use_selection=True, export_apply=True,
    export_yup=True, export_cameras=False, export_lights=False, export_animations=False, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=14, export_draco_normal_quantization=10, export_draco_texcoord_quantization=12)
print('size', os.path.getsize('/tmp/cm/out/polaroid-now.glb'))
