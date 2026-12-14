import bpy, bmesh, math, os
bpy.ops.wm.read_factory_settings(use_empty=True)
mm=0.001
W,H,T=88*mm,107*mm,0.9*mm
IMG=79*mm; SIDE=4.5*mm; TOP=6*mm
# --- frame: rounded box
bpy.ops.mesh.primitive_cube_add(size=1)
fr=bpy.context.object; fr.name='Film_Frame'
fr.scale=(W,H,T); bpy.ops.object.transform_apply(scale=True)
bev=fr.modifiers.new('bevel','BEVEL'); bev.width=1.6*mm; bev.segments=6; bev.limit_method='ANGLE'; bev.angle_limit=math.radians(60)
# subdivide along length for bending
sub=fr.modifiers.new('sub','SUBSURF'); sub.levels=0
bpy.ops.object.modifier_apply(modifier='bevel')
# loop cuts for bend: use bmesh bisect
bm=bmesh.new(); bm.from_mesh(fr.data)
for i in range(1,24):
    y=-H/2+H*i/24
    geom=bm.verts[:]+bm.edges[:]+bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0,y,0), plane_no=(0,1,0))
bm.to_mesh(fr.data); bm.free()
fr.modifiers.remove(sub)
# materials by normal: front (+Z) white frame, back (-Z) black, edges white
def mat(name,color,rough,metal=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(*color,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    return m
m_frame=mat('Film_Frame',(0.92,0.91,0.88),0.55)
m_back=mat('Film_Back',(0.03,0.03,0.035),0.45)
fr.data.materials.append(m_frame); fr.data.materials.append(m_back)
for p in fr.data.polygons:
    p.material_index = 1 if p.normal.z < -0.5 else 0
# --- photo plane (front face, offset), UV 0..1
cx=0; cy=H/2-TOP-IMG/2
bpy.ops.mesh.primitive_grid_add(x_subdivisions=1, y_subdivisions=24, size=1)
ph=bpy.context.object; ph.name='Film_Photo'
ph.scale=(IMG,IMG,1); bpy.ops.object.transform_apply(scale=True)
ph.location=(cx,cy,T/2+0.1*mm); bpy.ops.object.transform_apply(location=True)
# uv from position
me=ph.data; uv=me.uv_layers.active or me.uv_layers.new()
for poly in me.polygons:
    for li in poly.loop_indices:
        v=me.vertices[me.loops[li].vertex_index].co
        uv.data[li].uv=((v.x-cx)/IMG+0.5,(v.y-cy)/IMG+0.5)
img=bpy.data.images.new('film-photo-placeholder',8,8); img.pixels[:]=[0.55,0.6,0.65,1.0]*64; img.pack()
m_ph=mat('Film_Photo',(1,1,1),0.18)
tex=m_ph.node_tree.nodes.new('ShaderNodeTexImage'); tex.image=img
m_ph.node_tree.links.new(tex.outputs['Color'], m_ph.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
me.materials.append(m_ph)
# --- gentle curl along the length (both meshes, same formula): z += CURL * (y / (H/2))^2
CURL=1.2*mm
for o in (fr,ph):
    for v in o.data.vertices:
        v.co.z += CURL*(v.co.y/(H/2))**2
    for p in o.data.polygons: p.use_smooth=True
    o.data.update()
# parent photo to frame as one object hierarchy root 'Film'
root=bpy.data.objects.new('Film',None); bpy.context.scene.collection.objects.link(root)
fr.parent=root; ph.parent=root
bpy.ops.wm.save_as_mainfile(filepath='/tmp/cm/out/polaroid-film.blend')
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/tmp/cm/out/polaroid-film.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
print('size', os.path.getsize('/tmp/cm/out/polaroid-film.glb'))
