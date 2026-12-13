# hero-sky-pano.webp 를 만든 Blender(bpy 5.3) 스크립트 — 360° 하늘 파노라마(구름만)
# 실행: python3 render_hero_sky.py -- 6480 810 pano.png 16 0.6 1 40 0 12 57 360  (이후 감마 0.9 · 채도 1.08 → webp q84)
import bpy, sys, math, time
a=sys.argv[sys.argv.index('--')+1:]
W,H=int(a[0]),int(a[1]); OUT=a[2]; S=int(a[3]); COVER=float(a[4]); SEED=float(a[5]); ELEV=float(a[6]) if len(a)>6 else 22
SUNAZ=float(a[7]) if len(a)>7 else 200
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=S; sc.cycles.use_denoising=True
sc.cycles.volume_step_rate=2.0; sc.cycles.volume_max_steps=256; sc.cycles.max_bounces=6; sc.cycles.volume_bounces=4
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGB'; sc.render.image_settings.color_depth='16'
sc.view_settings.view_transform='Standard'; sc.view_settings.look='AgX - Base Contrast' if False else 'None'
sc.view_settings.exposure=-1.8
w=bpy.data.worlds.new('W'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
sky=nt.nodes.new('ShaderNodeTexSky')
for t in ('MULTIPLE_SCATTERING','NISHITA','SINGLE_SCATTERING'):
  try: sky.sky_type=t; break
  except Exception: pass
sky.sun_elevation=math.radians(ELEV); sky.sun_rotation=math.radians(SUNAZ+180)
try: sky.air_density=1.0; sky.dust_density=1.5; sky.sun_intensity=0.35
except Exception: pass
nt.links.new(sky.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=0.4
sun=bpy.data.lights.new('sun','SUN'); sun.energy=5.5; sun.color=(1.0,0.92,0.8); sun.angle=math.radians(1)
so=bpy.data.objects.new('sun',sun); sc.collection.objects.link(so)
import mathutils
az=math.radians(SUNAZ); el=math.radians(ELEV)
tosun=mathutils.Vector((math.sin(az)*math.cos(el), math.cos(az)*math.cos(el), math.sin(el)))
so.rotation_euler=(-tosun).to_track_quat('-Z','Y').to_euler()
sky.sun_rotation=math.atan2(tosun.y,tosun.x) - math.pi/2 if False else sky.sun_rotation
# cloud layer: horizontal slab
bpy.ops.mesh.primitive_cube_add(size=1); s=bpy.context.object
s.scale=(1600,1600,2.2); s.location=(0,0,9.0)
m=bpy.data.materials.new('c'); m.use_nodes=True; s.data.materials.append(m)
n=m.node_tree.nodes; L=m.node_tree.links
for x in list(n): n.remove(x)
out=n.new('ShaderNodeOutputMaterial'); vol=n.new('ShaderNodeVolumePrincipled')
vol.inputs['Anisotropy'].default_value=0.35
tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(SEED*31.0,SEED*17.0,0)
L.new(tc.outputs['Generated'],mp.inputs['Vector'])
mp.inputs['Scale'].default_value=(1600/6.0,1600/6.0,2.2/6.0)  # world units /14 => noise period ~14m
no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.0; no.inputs['Detail'].default_value=12; no.inputs['Roughness'].default_value=0.58; no.inputs['Distortion'].default_value=0.35
L.new(mp.outputs[0],no.inputs['Vector'])
# vertical profile: Generated Z 0..1 -> flat bottom, rounded top
sp=n.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sp.inputs[0])
prof=n.new('ShaderNodeFloatCurve'); L.new(sp.outputs['Z'],prof.inputs['Value'])
c=prof.mapping.curves[0]; c.points[0].location=(0,0); c.points[1].location=(1,0)
for x,y in ((0.08,0.9),(0.35,1.0),(0.75,0.55)): c.points.new(x,y)
prof.mapping.update()
mul=n.new('ShaderNodeMath'); mul.operation='MULTIPLY'; L.new(no.outputs['Fac'],mul.inputs[0]); L.new(prof.outputs[0],mul.inputs[1])
rp=n.new('ShaderNodeMapRange'); rp.inputs['From Min'].default_value=COVER*0.82; rp.inputs['From Max'].default_value=COVER*0.82+0.05; rp.inputs['To Max'].default_value=1.0
L.new(mul.outputs[0],rp.inputs['Value'])
dm=n.new('ShaderNodeMath'); dm.operation='MULTIPLY'; dm.inputs[1].default_value=0.35; L.new(rp.outputs[0],dm.inputs[0])
L.new(dm.outputs[0],vol.inputs['Density']); L.new(vol.outputs[0],out.inputs['Volume'])
cd=bpy.data.cameras.new('c'); cd.type='PANO'
try: cd.panorama_type='EQUIRECTANGULAR'
except Exception: cd.cycles.panorama_type='EQUIRECTANGULAR'
LAT0,LAT1=float(a[8]) if len(a)>8 else 12, float(a[9]) if len(a)>9 else 57
LON=float(a[10]) if len(a)>10 else 360
for obj in (cd, getattr(cd,'cycles',None)):
  if obj is None: continue
  try:
    obj.latitude_min=math.radians(LAT0); obj.latitude_max=math.radians(LAT1)
    obj.longitude_min=-math.radians(LON/2); obj.longitude_max=math.radians(LON/2)
  except Exception as e: print('pano',e)
co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co
co.location=(0,0,0); co.rotation_euler=(math.radians(90),0,0)
cd.clip_end=3000
sc.render.filepath=OUT
t=time.time(); bpy.ops.render.render(write_still=True); print('TIME',round(time.time()-t,1))
