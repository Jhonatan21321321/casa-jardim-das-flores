"""Chamada mínima à API do Gemini para gerar imagens (sem dependências além da biblioteca padrão).

Variáveis de ambiente:
  GEMINI_API_KEY       chave da API (obrigatória)
  GEMINI_IMAGE_MODEL   modelo de imagem (padrão: gemini-2.5-flash-image)
"""
import base64, json, os, sys, urllib.request, urllib.error
from pathlib import Path

MODELO = os.environ.get('GEMINI_IMAGE_MODEL', 'gemini-2.5-flash-image')
URL = 'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent'


def gerar_imagem(prompt: str, imagens: list[Path] = (), saida: Path | None = None) -> bytes:
    chave = os.environ.get('GEMINI_API_KEY')
    if not chave:
        sys.exit('Defina GEMINI_API_KEY (no OpenClaw ou nos Secrets do GitHub).')
    partes = [{'text': prompt}]
    for img in imagens:
        mime = 'image/jpeg' if str(img).lower().endswith(('.jpg', '.jpeg')) else 'image/png'
        partes.append({'inline_data': {'mime_type': mime, 'data': base64.b64encode(Path(img).read_bytes()).decode()}})
    corpo = json.dumps({'contents': [{'parts': partes}], 'generationConfig': {'responseModalities': ['TEXT', 'IMAGE']}}).encode()
    req = urllib.request.Request(URL.format(m=MODELO), data=corpo, method='POST',
                                 headers={'Content-Type': 'application/json', 'x-goog-api-key': chave})
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            resp = json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f'Erro do Gemini ({e.code}): {e.read().decode(errors="replace")[:800]}')
    for cand in resp.get('candidates', []):
        for p in cand.get('content', {}).get('parts', []):
            dado = p.get('inlineData') or p.get('inline_data')
            if dado and dado.get('data'):
                png = base64.b64decode(dado['data'])
                if saida:
                    saida.parent.mkdir(parents=True, exist_ok=True)
                    saida.write_bytes(png)
                return png
    texto = ' '.join(p.get('text', '') for c in resp.get('candidates', []) for p in c.get('content', {}).get('parts', []))
    sys.exit(f'O Gemini não devolveu imagem. Resposta: {texto[:500] or json.dumps(resp)[:500]}')
