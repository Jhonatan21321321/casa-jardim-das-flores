"""Renderiza o modelo gerado (modelo/gerado/casa.obj) usando o Blender Cycles.
"""
import argparse, json, sys, time
from pathlib import Path

try:
    import bpy
except ImportError:
    bpy = None

RAIZ = Path(__file__).resolve().parent.parent

def main():
    if not bpy:
        sys.exit("bpy (Blender Python API) não disponível fora do Blender.")
    
    parser = argparse.ArgumentParser()
    parser.add_argument('--cena', default='fachada')
    parser.add_argument('--amostras', type=int, default=128)
    args, unknown = parser.parse_known_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])

    bpy.ops.wm.read_factory_settings(use_empty=True)
    
    obj_path = RAIZ / 'modelo' / 'gerado' / 'casa.obj'
    if not obj_path.exists():
        sys.exit(f'Arquivo OBJ não encontrado: {obj_path}')
    bpy.ops.wm.obj_import(filepath=str(obj_path))

    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = args.amostras
    scene.cycles.use_preview_denoising = False
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 750
    scene.render.image_settings.file_format = 'PNG'

    light_data = bpy.data.lights.new(name='Sun', type='SUN')
    light_data.energy = 5.0
    light_object = bpy.data.objects.new(name='Sun', object_data=light_data)
    bpy.context.collection.objects.link(light_object)
    light_object.location = (10, -10, 15)
    light_object.rotation_euler = (0.8, 0.4, 0.7)

    cam_data = bpy.data.cameras.new(name='Camera')
    cam_object = bpy.data.objects.new(name='Camera', object_data=cam_data)
    bpy.context.collection.objects.link(cam_object)
    scene.camera = cam_object

    if args.cena == 'fachada':
        cam_object.location = (5, -12, 2.5)
        cam_object.rotation_euler = (1.3, 0, 0.38)
    elif args.cena == 'casa-completa':
        cam_object.location = (12, -15, 10)
        cam_object.rotation_euler = (1.0, 0, 0.7)
    elif args.cena == 'planta-terreo':
        cam_object.location = (5, 5, 20)
        cam_object.rotation_euler = (0, 0, 0)
    elif args.cena == 'planta-superior':
        cam_object.location = (5, 5, 20)
        cam_object.rotation_euler = (0, 0, 0)
    else:
        cam_object.location = (5, -12, 2.5)
        cam_object.rotation_euler = (1.3, 0, 0.38)

    ts = time.strftime('%Y%m%d-%H%M%S')
    renders_dir = RAIZ / 'renders'
    renders_dir.mkdir(parents=True, exist_ok=True)
    saida = renders_dir / f'render-blender-{args.cena}-{ts}.png'
    scene.render.filepath = str(saida)

    print(f'Renderizando cena "{args.cena}" com {args.amostras} amostras...')
    bpy.ops.render.render(write_still=True)

    idx = renders_dir / 'index.json'
    lista = json.loads(idx.read_text()) if idx.exists() else []
    lista.append({
        'cena': args.cena,
        'data': time.strftime('%d/%m/%Y %H:%M'),
        'render': str(saida.relative_to(RAIZ)),
        'nota': f'Blender Cycles ({args.amostras} amostras)'
    })
    idx.write_text(json.dumps(lista, ensure_ascii=False, indent=2))
    print(f'Render salvo em {saida} e adicionado à galeria.')

if __name__ == '__main__':
    main()
