"""Renderiza uma cena da casa com o Blender Cycles (roda sem tela, no GitHub Actions ou em qualquer PC).

Uso (depois de `node tools/exportar_obj.mjs`):
  blender -b --factory-startup --python tools/blender_render.py -- --cena fachada --amostras 128

Cenas: fachada, casa-completa, planta-terreo, planta-superior
O resultado vai para renders/ e entra na galeria (renders/index.json).
"""
import argparse, json, math, os, sys, time
import bpy
from mathutils import Vector

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--cena', default='fachada')
ap.add_argument('--amostras', type=int, default=128)
ap.add_argument('--largura', type=int, default=1600)
ap.add_argument('--altura', type=int, default=1000)
ap.add_argument('--obj', default=os.path.join(RAIZ, 'modelo', 'gerado', 'casa.obj'))
a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
bpy.ops.wm.obj_import(filepath=a.obj, forward_axis='NEGATIVE_Z', up_axis='Y')
# Depois da importação, no Blender: X = x da planta, Y = z da planta (rua em Y<0), Z = altura.

# ---------- cortes das plantas
remover = {'planta-terreo': ('Pavimento_superior', 'Cobertura'), 'planta-superior': ('Cobertura',)}.get(a.cena, ())
for ob in list(bpy.data.objects):
    if remover and ob.name.startswith(remover):
        bpy.data.objects.remove(ob, do_unlink=True)


# ---------- materiais mais realistas
def entrada(no, nomes, valor):
    for n in nomes:
        if n in no.inputs:
            no.inputs[n].default_value = valor
            return


for m in bpy.data.materials:
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bsdf:
        continue
    nome = m.name.lower()
    entrada(bsdf, ['Roughness'], .75)
    if nome.startswith('vidro') or nome.endswith('_transp'):
        entrada(bsdf, ['Transmission Weight', 'Transmission'], 1.0)
        entrada(bsdf, ['Roughness'], .02)
        entrada(bsdf, ['IOR'], 1.45)
        entrada(bsdf, ['Alpha'], 1.0)
    elif nome in ('agua', 'queda'):
        entrada(bsdf, ['Transmission Weight', 'Transmission'], .85)
        entrada(bsdf, ['Roughness'], .05)
        entrada(bsdf, ['Alpha'], 1.0)
    elif nome in ('led', 'arandela'):
        entrada(bsdf, ['Emission Strength'], 6.0 if nome == 'led' else 2.0)
    elif nome.endswith('_metal'):
        entrada(bsdf, ['Metallic'], .7)
        entrada(bsdf, ['Roughness'], .3)
    elif nome in ('piso',):
        entrada(bsdf, ['Roughness'], .35)
    if nome in ('ferro', 'cobogo'):   # recortes pela transparência da textura
        img = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None)
        if img and 'Alpha' in bsdf.inputs:
            nt.links.new(img.outputs['Alpha'], bsdf.inputs['Alpha'])
            m.blend_method = 'HASHED'

# ---------- sol e céu
L = Vector((-19, -27, 32)).normalized()          # direção de onde vem o sol (mesma do site)
sol = bpy.data.objects.new('Sol', bpy.data.lights.new('Sol', 'SUN'))
sol.data.energy = 4.0
sol.data.angle = math.radians(1.5)
sol.rotation_euler = (-L).to_track_quat('-Z', 'Y').to_euler()
cena.collection.objects.link(sol)
mundo = bpy.data.worlds.new('Ceu')
cena.world = mundo
mundo.use_nodes = True
nt = mundo.node_tree
ceu = nt.nodes.new('ShaderNodeTexSky')
try:
    ceu.sky_type = 'NISHITA'
    ceu.sun_disc = False
    ceu.sun_elevation = math.asin(L.z)
    ceu.sun_rotation = math.atan2(L.x, L.y)
except Exception:
    pass
fundo = nt.nodes['Background']
nt.links.new(ceu.outputs['Color'], fundo.inputs['Color'])
fundo.inputs['Strength'].default_value = .35

# ---------- câmera
cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
cena.collection.objects.link(cam)
cena.camera = cam
if a.cena in ('planta-terreo', 'planta-superior'):
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 31
    cam.location = (5.0, 14.5, 40.0)
    cam.rotation_euler = (0, 0, 0)          # olhando para baixo, rua embaixo
    a.largura, a.altura = 1100, 1700
else:
    pos, alvo = {
        'fachada': ((6.26, -12.9, 5.2), (6.8, 5.0, 3.4)),
        'casa-completa': ((21.2, -11.4, 24.1), (5.0, 15.0, 2.0)),
    }.get(a.cena, ((6.26, -12.9, 5.2), (6.8, 5.0, 3.4)))
    cam.location = pos
    cam.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = 30

# ---------- render
cena.render.engine = 'CYCLES'
cena.cycles.device = 'CPU'
cena.cycles.samples = a.amostras
cena.cycles.max_bounces = 6
# o Blender do Ubuntu vem sem OpenImageDenoise: desliga todo denoise (render, viewport e passes)
for alvo, attr in ((cena.cycles, 'use_denoising'), (cena.cycles, 'use_preview_denoising')):
    try: setattr(alvo, attr, False)
    except Exception: pass
for vl in cena.view_layers:
    try: vl.cycles.denoising_store_passes = False
    except Exception: pass
try: cena.use_nodes = False        # sem compositor (o nó Denoise também exige OIDN)
except Exception: pass
for vt in ('AgX', 'Filmic'):
    try:
        cena.view_settings.view_transform = vt
        break
    except Exception:
        pass
cena.render.resolution_x, cena.render.resolution_y = a.largura, a.altura
cena.render.resolution_percentage = 100
cena.render.image_settings.file_format = 'PNG'
ts = time.strftime('%Y%m%d-%H%M%S')
rel = f'renders/blender-{a.cena}-{ts}.png'
cena.render.filepath = os.path.join(RAIZ, rel)
inicio = time.time()
bpy.ops.render.render(write_still=True)
print(f'Render salvo em {rel} ({time.time() - inicio:.0f}s)')

# ---------- galeria
idx = os.path.join(RAIZ, 'renders', 'index.json')
lista = json.load(open(idx, encoding='utf-8')) if os.path.exists(idx) else []
lista.append({'cena': a.cena, 'data': time.strftime('%d/%m/%Y %H:%M'), 'render': rel,
              'nota': f'Blender Cycles · {a.amostras} amostras'})
json.dump(lista, open(idx, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
