"""Gera texturas realistas e "sem emenda" (que se repetem) com o Gemini e salva em texturas/<nome>.png.
O modelo 3D usa automaticamente qualquer arquivo que existir em texturas/ no lugar do desenho simples.

Uso:
  python tools/gemini_texturas.py               (gera todas)
  python tools/gemini_texturas.py pedra piso    (só algumas)
  python tools/gemini_texturas.py pedra --pedido "pedra mais clara, tipo São Tomé"
"""
import argparse, io
from pathlib import Path
from gemini import gerar_imagem

RAIZ = Path(__file__).resolve().parent.parent
TEXTURAS = {
    'piso': 'porcelanato bege claro acetinado, 2x2 placas de 60x60 cm com rejunte fino, vista de cima',
    'grama': 'grama esmeralda natural bem cuidada, vista de cima',
    'concreto': 'concreto cimentado escovado cinza claro, vista de cima',
    'asfalto': 'asfalto de rua cinza escuro com leve granulado',
    'deck': 'deck de madeira cumaru em réguas horizontais, vista de cima',
    'reboco': 'reboco texturizado fino na cor bege areia, parede externa',
    'pedra': 'revestimento de pedra natural em filetes/cacos irregulares bege e cinza claro, parede de fachada',
    'seixos': 'seixos de rio pretos e cinza escuro, vista de cima',
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('nomes', nargs='*')
    ap.add_argument('--pedido', default='')
    a = ap.parse_args()
    for nome in a.nomes or TEXTURAS:
        if nome not in TEXTURAS:
            print(f'Textura desconhecida: {nome} (opções: {", ".join(TEXTURAS)})'); continue
        prompt = (f'Gere uma textura fotográfica QUADRADA, SEM EMENDAS (seamless, tileable), iluminação uniforme e sem sombras, '
                  f'sem perspectiva, sem objetos nem texto: {TEXTURAS[nome]}. {a.pedido}')
        png = gerar_imagem(prompt)
        saida = RAIZ / 'texturas' / f'{nome}.png'
        try:  # reduz para 1024 px se o Pillow estiver instalado
            from PIL import Image
            im = Image.open(io.BytesIO(png)).convert('RGB'); lado = min(im.size)
            im = im.crop((0, 0, lado, lado)).resize((1024, 1024)); im.save(saida)
        except ImportError:
            saida.write_bytes(png)
        print(f'Textura {nome} salva em {saida}')


if __name__ == '__main__':
    main()
