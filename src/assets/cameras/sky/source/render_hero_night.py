# hero-night-pano.webp 를 만든 Blender(bpy 5.3) 스크립트 — 렌즈에 비친 어두운 밤 구름 하늘 360° 파노라마
# 실행: python3 render_hero_night.py -- 10080 1400 night_pano.png 10 pano 0.505 8 58  (이후 좌우 끝 이음매 맞춤 · 미세 노이즈 → webp q92)
# (2026-12-15 다시 렌더: 전 5040x700 은 2520 폭을 가로로 2배 늘린 이미지라 화면에서 세로 줄 · 네모 블록이 보였음)
import bpy, sys, math, time, mathutils
a=sys.argv[sys.argv.index('--')+1:]
W,H=int(a[0]),int(a[1]); OUT=a[2]; S=int(a[3])
MODE=a[4] if len(a)>4 else 'persp'
COVER=float(a[5]) if len(a)>5 else 0.48
LAT0,LAT1=(float(a[6]),float(a[7])) if len(a)>7 else (8,58)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=S; sc.cycles.use_denoising=True
sc.cycles.volume_step_rate=1.0; sc.cycles.volume_max_steps=384; sc.cycles.max_bounces=8; sc.cycles.volume_bounces=6
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_depth='16'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast' if 'AgX - Medium High Contrast' else 'None'
sc.view_settings.exposure=0.0
w=bpy.data.worlds.new('W'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
# night sky gradient: deep navy at zenith, lighter indigo near horizon
tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sep.inputs[0])
ramp=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(sep.outputs['Z'],ramp.inputs[0])
r=ramp.color_ramp; r.elements[0].position=0.0; r.elements[0].color=(0.03,0.032,0.085,1); r.elements[1].position=0.6; r.elements[1].color=(0.004,0.004,0.018,1)
nt.links.new(ramp.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1.0
# moon light from side/behind clouds (lavender)
def sunlamp(az,el,energy,col):
  l=bpy.data.lights.new('l','SUN'); l.energy=energy; l.color=col; l.angle=math.radians(3)
  o=bpy.data.objects.new('l',l); sc.collection.objects.link(o)
  tosun=mathutils.Vector((math.sin(math.radians(az))*math.cos(math.radians(el)), math.cos(math.radians(az))*math.cos(math.radians(el)), math.sin(math.radians(el))))
  o.rotation_euler=(-tosun).to_track_quat('-Z','Y').to_euler()
sunlamp(30,22,1.1,(0.84,0.8,0.98))
sunlamp(-150,60,0.25,(0.5,0.55,0.9))
bpy.ops.mesh.primitive_cube_add(size=1); s=bpy.context.object
s.scale=(1400,1400,9.0); s.location=(0,0,10.0)
m=bpy.data.materials.new('c'); m.use_nodes=True; s.data.materials.append(m)
n=m.node_tree.nodes; L=m.node_tree.links
for x in list(n): n.remove(x)
out=n.new('ShaderNodeOutputMaterial'); vol=n.new('ShaderNodeVolumePrincipled')
vol.inputs['Anisotropy'].default_value=0.55
try: vol.inputs['Color'].default_value=(0.95,0.93,1.0,1)
except Exception: pass
tco=n.new('ShaderNodeTexCoord')
pos=n.new('ShaderNodeVectorMath'); pos.operation='SCALE'; pos.inputs['Scale'].default_value=1.0
L.new(tco.outputs['Object'],pos.inputs[0])
# object coords: -0.5..0.5 scaled by object scale -> convert to world meters
mul=n.new('ShaderNodeVectorMath'); mul.operation='MULTIPLY'; mul.inputs[1].default_value=(1400,1400,9.0)
L.new(tco.outputs['Object'],mul.inputs[0])
def noise(vec, period, detail, rough, dist=0.0, lac=2.0):
  mp=n.new('ShaderNodeVectorMath'); mp.operation='SCALE'; mp.inputs['Scale'].default_value=1.0/period
  L.new(vec,mp.inputs[0])
  no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.0; no.inputs['Detail'].default_value=detail; no.inputs['Roughness'].default_value=rough; no.inputs['Distortion'].default_value=dist
  try: no.inputs['Lacunarity'].default_value=lac
  except Exception: pass
  L.new(mp.outputs[0],no.inputs['Vector'])
  return no
# domain warp for billowy shapes
warp=noise(mul.outputs[0], 18.0, 3, 0.5)
wv=n.new('ShaderNodeVectorMath'); wv.operation='SCALE'; wv.inputs['Scale'].default_value=7.0; L.new(warp.outputs['Color'],wv.inputs[0])
p2=n.new('ShaderNodeVectorMath'); p2.operation='ADD'; L.new(mul.outputs[0],p2.inputs[0]); L.new(wv.outputs[0],p2.inputs[1])
base=noise(p2.outputs[0], 22.0, 6, 0.55)
det=noise(p2.outputs[0], 2.6, 12, 0.62, 0.0, 2.3)
# vertical profile from object z (-0.5..0.5)
sp=n.new('ShaderNodeSeparateXYZ'); L.new(tco.outputs['Object'],sp.inputs[0])
zr=n.new('ShaderNodeMapRange'); zr.inputs['From Min'].default_value=-0.5; zr.inputs['From Max'].default_value=0.5; L.new(sp.outputs['Z'],zr.inputs['Value'])
prof=n.new('ShaderNodeFloatCurve'); L.new(zr.outputs[0],prof.inputs['Value'])
c=prof.mapping.curves[0]; c.points[0].location=(0,0); c.points[1].location=(1,0)
for x,y in ((0.06,0.85),(0.3,1.0),(0.7,0.7),(0.92,0.25)): c.points.new(x,y)
prof.mapping.update()
# shape = base*profile - (1-det)*erosion
m1=n.new('ShaderNodeMath'); m1.operation='MULTIPLY'; L.new(base.outputs['Fac'],m1.inputs[0]); L.new(prof.outputs[0],m1.inputs[1])
er=n.new('ShaderNodeMath'); er.operation='MULTIPLY_ADD'; er.inputs[1].default_value=0.22; er.inputs[2].default_value=-0.11; L.new(det.outputs['Fac'],er.inputs[0])
sh=n.new('ShaderNodeMath'); sh.operation='ADD'; L.new(m1.outputs[0],sh.inputs[0]); L.new(er.outputs[0],sh.inputs[1])
rp=n.new('ShaderNodeMapRange'); rp.inputs['From Min'].default_value=COVER; rp.inputs['From Max'].default_value=COVER+0.12; rp.inputs['To Max'].default_value=1.0
L.new(sh.outputs[0],rp.inputs['Value'])
pw=n.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=1.6; L.new(rp.outputs[0],pw.inputs[0])
dm=n.new('ShaderNodeMath'); dm.operation='MULTIPLY'; dm.inputs[1].default_value=2.2; L.new(pw.outputs[0],dm.inputs[0])
L.new(dm.outputs[0],vol.inputs['Density']); L.new(vol.outputs[0],out.inputs['Volume'])
cd=bpy.data.cameras.new('c'); cd.clip_end=4000
if MODE=='pano':
  cd.type='PANO'
  try: cd.panorama_type='EQUIRECTANGULAR'
  except Exception: pass
  cd.latitude_min=math.radians(LAT0); cd.latitude_max=math.radians(LAT1); cd.longitude_min=-math.pi; cd.longitude_max=math.pi
  rot=(math.radians(90),0,0)
else:
  cd.lens=22; rot=(math.radians(90+32),0,0)
co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); sc.camera=co; co.rotation_euler=rot
sc.render.filepath=OUT
t=time.time(); bpy.ops.render.render(write_still=True); print('TIME',round(time.time()-t,1))
