"""Gera um render realista de uma cena usando o Gemini e coloca na galeria (galeria.html).

Fluxo: captura a cena do modelo 3D → envia ao Gemini com a referência e o pedido → salva em renders/
e atualiza renders/index.json.

Uso:
  python tools/gemini_render.py --cena fachada
  python tools/gemini_render.py --cena casa-completa --pedido "fim de tarde, luzes acesas"
  python tools/gemini_render.py --cena fachada --base renders/minha-foto.png   (usa uma foto já tirada)
"""
import argparse, json, time
from pathlib import Path
from capturar import capturar, RAIZ
from gemini import gerar_imagem

PROMPT = (
    'Transforme esta imagem de um modelo 3D simples em um render arquitetônico FOTORREALISTA. '
    'Mantenha exatamente a mesma câmera, enquadramento, proporções, volumes, aberturas (portas e janelas), '
    'posição das colunas, da fonte, da garagem e do paisagismo. Não invente andares nem mude a planta. '
    'Materiais: fachada em reboco texturizado bege/creme, cornijas e colunas em creme claro, parede da entrada '
    'em pedra natural (filetes irregulares), porta pivotante de madeira escura com puxadores longos, guarda-corpo '
    'de ferro preto trabalhado na varanda, piso de concreto e placas no acesso, grama natural, seixos pretos e '
    'fonte de água com três bicas. Iluminação natural de dia com céu azul suave, sombras realistas.'
)
NOTAS_CENA = {
    'planta-terreo': 'É uma vista de cima (planta humanizada) do pavimento térreo cortado: mantenha a vista de cima e o corte.',
    'planta-superior': 'É uma vista de cima (planta humanizada) do pavimento superior cortado: mantenha a vista de cima e o corte.',
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cena', default='fachada')
    ap.add_argument('--pedido', default='', help='ajustes extras em português')
    ap.add_argument('--modelo', default='interno', choices=['interno', 'skp'])
    ap.add_argument('--base', help='usar esta imagem em vez de capturar')
    ap.add_argument('--sem-referencia', action='store_true')
    a = ap.parse_args()

    ts = time.strftime('%Y%m%d-%H%M%S')
    base = Path(a.base) if a.base else capturar(a.cena, RAIZ / 'renders' / f'base-{a.cena}-{ts}.png', a.modelo)
    imagens = [base]
    prompt = PROMPT + ' ' + NOTAS_CENA.get(a.cena, '')
    ref = RAIZ / 'referencias' / 'fachada-referencia.png'
    if a.cena == 'fachada' and ref.exists() and not a.sem_referencia:
        imagens.append(ref)
        prompt += ' A segunda imagem é a REFERÊNCIA de estilo e acabamento: copie o estilo, não a geometria.'
    if a.pedido:
        prompt += ' Pedido do proprietário: ' + a.pedido
    saida = RAIZ / 'renders' / f'render-{a.cena}-{ts}.png'
    gerar_imagem(prompt, imagens, saida)

    idx = RAIZ / 'renders' / 'index.json'
    lista = json.loads(idx.read_text()) if idx.exists() else []
    lista.append({'cena': a.cena, 'data': time.strftime('%d/%m/%Y %H:%M'), 'base': str(base.relative_to(RAIZ)),
                  'render': str(saida.relative_to(RAIZ)), 'nota': a.pedido})
    idx.write_text(json.dumps(lista, ensure_ascii=False, indent=2))
    print(f'Render salvo em {saida} e adicionado à galeria.')


if __name__ == '__main__':
    main()
