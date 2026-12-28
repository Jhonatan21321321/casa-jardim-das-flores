# Instruções para o agente (OpenClaw)

Este repositório é o modelo 3D navegável da casa Jardim das Flores.
É um site estático (HTML + JavaScript com three.js via CDN). Não tem build: o GitHub Pages publica a pasta inteira.
O dono da casa pede mudanças em português ("muda o sofá de lugar", "coloca uma piscina", "deixa a fachada mais realista"); você edita os arquivos, testa e faz push na `main`.

## Antes de tudo
1. Leia `REGRAS.md` (decisões do projeto que não podem ser desfeitas sem pedido explícito).
2. Depois de qualquer mudança: `npm install` (uma vez) e `npm test`. O teste anda pela casa (rua → hall → escada → cômodos). Se falhar, a mudança bloqueou uma passagem: corrija antes do push.
3. Commit pequeno, com mensagem em português dizendo o que mudou. O GitHub Actions testa e publica sozinho (workflow `Testar e publicar`).

## Onde fica cada coisa
| Arquivo | O que tem |
|---|---|
| `src/config.js` | Medidas gerais, lista de ambientes (rótulos e "Ir para…"), zonas e as **cenas** (Casa completa, Planta térreo, Planta superior, Fachada) |
| `src/casa/terreo.js` | Paredes, portas, janelas, fachada (pedra, porta, colunas), escada e móveis do térreo |
| `src/casa/superior.js` | Lajes, paredes, guarda-corpos e móveis do pavimento superior |
| `src/casa/cobertura.js` | Laje de cobertura, platibanda, cornijas, caixa d'água |
| `src/casa/entorno.js` | Lote, rua, muros, jardim, fonte, vizinhos |
| `src/construtores.js` | Peças prontas: `wall`, `B` (caixa), `cyl`, `sofa`, `bed`, `table`, `chair`, `plant`, `wardrobe`, `desk`, `toilet`, `sinkCab`, `shower`, `rug`, `pendant`, `cypress`, `flowers`, `car`… |
| `src/materiais.js` | Cores (`CORES`) e materiais com textura (`MAT`) |
| `src/fisica.js` | Colisão e escada do passeio (não costuma precisar mexer) |
| `src/main.js` | Interface, câmera, cenas, passeio, minimapa e o modo **Realista** (céu físico, reflexos do céu, sombras finas e SSAO; botão Realista/Rápido, `?qualidade=rapido` na URL) |
| `modelo/` | Modelo exportado do SketchUp (`casa.dae`) + `config.json`; `modelo/original/` guarda o `.skp` |
| `texturas/` | Texturas realistas (geradas pelo Gemini). Se existir `texturas/<nome>.png`, substitui a textura desenhada |
| `renders/` | Renders realistas do Gemini + `index.json` (lidos por `galeria.html`) |
| `referencias/` | Imagens de referência (ex.: `fachada-referencia.png`) |
| `tools/` | Scripts Python: captura de tela e Gemini |

## Sistema de coordenadas (metros, da planta)
- `x`: 0 = lado do Sistema de Lazer (esquerda de quem olha da rua) → 10 = Lote 12.
- `z`: 0 = Rua Flor de Liz Brancas (frente) → fundos.
- `y`: altura. Térreo em 0; pavimento superior em `U = 3.75`; cobertura em 6.75.
- Paredes: `wall('x', z, x1, x2, y0, y1, vãos, faceExterna, pavimento)` corre ao longo de x; `wall('z', x, z1, z2, …)` ao longo de z.
  Vãos: `D(início, fim, altura)` porta; `W(início, fim, peitoril, altura)` janela.
- Caixa: `B(x1, z1, x2, z2, y0, y1, cor, f)`; `f`: `'s'` sólido (pisável se baixo), `'n'` móvel sólido, `'x'` sem sombra.
- Lados para móveis: `'n'` fundos, `'s'` rua, `'e'` Lote 12, `'w'` Sistema de Lazer.
- Use `secaoAtual('Nome')` antes de cada bloco: vira o nome do grupo.

## Pedidos comuns
- **Mover/adicionar móvel**: edite o arquivo do pavimento. Deixe pelo menos ~0,55 m livres nas passagens e portas (o teste vai acusar).
- **Novo cômodo na lista**: adicione em `AMBIENTES` e `ZONAS` (`src/config.js`).
- **Nova cena/vista**: adicione em `CENAS` (`src/config.js`); `corte` = altura do corte em planta.
- **Mais realista (texturas)**: `python tools/gemini_texturas.py pedra piso` (ou o workflow "Gemini" com tipo `texturas`).
- **Render realista**: `python tools/gemini_render.py --cena fachada --pedido "fim de tarde"` (ou o workflow "Gemini" com tipo `render`). O resultado aparece em `galeria.html`.
  Precisa de `GEMINI_API_KEY`; modelo em `GEMINI_IMAGE_MODEL` (padrão `gemini-2.5-flash-image`). Para rodar no servidor: `pip install playwright pillow && python -m playwright install chromium`.
- **Modelo do SketchUp atualizado**: o dono exporta do SketchUp em `.dae` (ou `.glb`) e você salva como `modelo/casa.dae` (com a pasta de texturas que o SketchUp cria ao lado). Se ficar deslocado em relação ao modelo interno, ajuste `deslocamento` em `modelo/config.json`. No site, escolha "Modelo do SketchUp".

## Não faça
- Não troque a versão do three.js (0.160.0) nem adicione bundler/framework.
- Não apague `modelo/original/`, `referencias/` nem renders antigos.
- Não quebre a escada (`src/casa/terreo.js`, seção "Escada em U") sem rodar o teste.
