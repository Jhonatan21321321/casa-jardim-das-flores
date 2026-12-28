"""Tira uma foto (PNG) de uma cena do modelo 3D, sem a interface.

Uso:
  python tools/capturar.py --cena fachada [--modelo skp] [--saida renders/base.png]

Cenas: casa-completa, planta-terreo, planta-superior, fachada
Precisa de: pip install playwright && python -m playwright install chromium
"""
import argparse, functools, http.server, os, socketserver, sys, threading, time
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def servidor():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(RAIZ))
    handler.log_message = lambda *a: None
    httpd = socketserver.TCPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def capturar(cena: str, saida: Path, modelo: str = 'interno', largura=1600, altura=1000) -> Path:
    from playwright.sync_api import sync_playwright
    httpd = servidor()
    url = f'http://127.0.0.1:{httpd.server_address[1]}/index.html?cena={cena}&ui=0' + ('&modelo=skp' if modelo == 'skp' else '')
    saida.parent.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        nav = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = nav.new_page(viewport={'width': largura, 'height': altura})
        erros = []
        pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.goto(url)
        pg.wait_for_function('() => window.__pronto === true', timeout=90000)
        time.sleep(6 if modelo == 'skp' else 2.5)  # texturas e modelo importado
        pg.screenshot(path=str(saida))
        nav.close()
    httpd.shutdown()
    if erros:
        print('Avisos da página:', *erros, sep='\n  ', file=sys.stderr)
    print(f'Foto salva em {saida}')
    return saida


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--cena', default='fachada')
    ap.add_argument('--modelo', default='interno', choices=['interno', 'skp'])
    ap.add_argument('--saida')
    a = ap.parse_args()
    capturar(a.cena, Path(a.saida) if a.saida else RAIZ / 'renders' / f'base-{a.cena}-{time.strftime("%Y%m%d-%H%M%S")}.png', a.modelo)
