// Pavimento térreo: paredes, fachada com as duas colunas, escada em U e mobiliário.
import * as THREE from 'three';
import {U, LOTE} from '../config.js';
import {M, MAT, CORES} from '../materiais.js';
import {secaoAtual, addSolid, box, B, cyl, sph, floorRect, vPlane, wall, D, W, rail, ironRail, despensaAberta, estanteDeposito, sofa, bed, table, chair, stool, plant, wardrobe, desk, officeChair,
  toilet, sinkCab, mirror, shower, rug, pendant, frame, tree, cypress, flowers, car, luz, WALL, WOOD, LWOOD, DARK, WHITE} from '../construtores.js';

export function construir(grupo) {
  const H = U; // paredes do térreo até a laje
  // pisos internos
  secaoAtual('Pisos internos');
  [[1.7, 11, 9.9, 22.3], [5.9, 7.0, 9.9, 11], [4.95, 22.3, 9.9, 25.8], [1.7, 22.3, 4.95, 23.4], [5.9, 4.6, 9.9, 7.0]].forEach(r => floorRect(...r, .008, MAT.piso));
  // paredes do térreo
  secaoAtual('Paredes do térreo');
  wall('z', 1.7, 11.0, 23.4, 0, H, [W(11.3, 12.1, 1.3, 2.1), W(13.1, 13.7, .6, 2.1), W(14.85, 15.65, 1.3, 2.1), W(16.8, 17.4, .6, 2.1), W(18.4, 19.2, 1.3, 2.1), W(20.6, 22.2, 1.1, 1.6)], '-x');
  wall('x', 11.0, 1.7, 5.9, 0, H, [], '-z');
  wall('x', 11.0, 0.08, 1.62, 0, 2.3, [D(.4, 1.3)], '-z');
  wall('z', 5.9, 7.0, 11.0, 0, H, [D(10.05, 10.95)], '-x');
  // uma porta só da sala para o hall dos escritórios; dele saem home office 1, home office 2 e lavabo
  wall('z', 4.95, 11.0, 19.45, 0, H, [D(11.15, 11.95), D(14.82, 15.62)]);
  wall('x', 12.4, 1.7, 4.95, 0, H); wall('x', 14.5, 1.7, 4.95, 0, H, [D(4.02, 4.82)]); wall('x', 15.95, 1.7, 4.95, 0, H, [D(4.02, 4.82)]);
  wall('x', 18.15, 1.7, 4.95, 0, H); wall('x', 19.45, 1.7, 4.95, 0, H, [D(2.6, 3.4)]);
  wall('z', 3.9, 14.5, 15.95, 0, H, [D(15.05, 15.8)]);
  wall('x', 23.4, 1.7, 4.95, 0, H, [W(2.5, 4.0, 1.1, 2.1)], '+z');
  wall('z', 4.95, 22.3, 25.8, 0, H, [D(23.6, 25.6, 2.2)], '-x');
  wall('x', 22.3, 4.95, 9.9, 0, H, [D(5.4, 9.4, 2.6)]);
  box(7.4, 22.3 - .03, 9.4, 22.3 + .03, 0, 2.6, MAT.vidro, 'sx'); B(7.4, 22.26, 9.4, 22.34, 2.55, 2.6, '#333', 'x');
  wall('z', 9.9, 7.0, 25.8, 0, H, [], '+x');
  wall('x', 7.0, 5.9, 9.9, 0, H, [D(6.05, 7.85, 2.2)], '-z');   // P1: porta dupla 1,80 x 2,20
  // revestimento de pedra na fachada
  secaoAtual('Revestimento de pedra na fachada');
  vPlane('x', 6.918, 7.93, 9.83, 0, 3.75, MAT.pedra, 1.6, 1.6); vPlane('x', 6.918, 5.98, 7.93, 2.28, 3.75, MAT.pedra, 1.6, 1.6);
  // porta de entrada P1: dupla de madeira (1,80 x 2,20) com almofadas; folha direita fechada, esquerda aberta para dentro
  secaoAtual('Porta de entrada dupla de madeira + batente');
  {
    const BAT = '#5a3a22', MAD = M('#8f5a30', {roughness: .55}), ALM = M('#9c6538', {roughness: .5}), FRISO = M('#6a3f1f', {roughness: .6});
    const INOX = M('#c9ced2', {metalness: .8, roughness: .25});
    B(5.97, 6.84, 6.05, 6.93, 0, 2.28, BAT, 'x'); B(7.85, 6.84, 7.93, 6.93, 0, 2.28, BAT, 'x'); B(5.97, 6.84, 7.93, 6.93, 2.2, 2.28, BAT, 'x');
    // almofadas de uma folha: ao longo de "a" (largura) e altura y; face = função que desenha uma caixa na face
    const almofadas = (caixa) => {
      [[.1, .2, .82], [.1, .96, 1.16], [.1, 1.3, 2.08]].forEach(([m, y0, y1]) => {
        caixa(m, .9 - m, y0 - .03, y1 + .03, FRISO, .006); caixa(m + .03, .9 - m - .03, y0, y1, ALM, .014);
      });
    };
    // folha direita (fechada), de x 6.95 a 7.85, face externa voltada para a rua
    B(6.95, 6.95, 7.85, 7.01, 0, 2.2, MAD, 'n');
    almofadas((a0, a1, y0, y1, m, e) => { B(6.95 + a0, 6.95 - e, 6.95 + a1, 6.95, y0, y1, m, 'x'); B(6.95 + a0, 7.01, 6.95 + a1, 7.01 + e, y0, y1, m, 'x'); });
    B(6.97, 6.92, 7.0, 6.95, 1.0, 1.04, INOX, 'x'); B(6.99, 6.88, 7.13, 6.92, 1.0, 1.035, INOX, 'x');     // maçaneta de alavanca
    // folha esquerda (aberta 90° para dentro), presa no batente da esquerda, ao longo de z de 7.02 a 7.92
    B(6.07, 7.02, 6.13, 7.92, 0, 2.2, MAD, 'n');
    almofadas((a0, a1, y0, y1, m, e) => { B(6.13, 7.02 + a0, 6.13 + e, 7.02 + a1, y0, y1, m, 'x'); B(6.07 - e, 7.02 + a0, 6.07, 7.02 + a1, y0, y1, m, 'x'); });
    B(6.13, 7.84, 6.17, 7.87, 1.0, 1.04, INOX, 'x'); B(6.16, 7.72, 6.2, 7.86, 1.0, 1.035, INOX, 'x');
    B(6.05, 6.97, 7.85, 7.03, 0, .012, '#9a948a', 'x');                                                       // soleira
  }
  // duas colunas (pilares) do pórtico - térreo
  secaoAtual('Duas colunas do pórtico - térreo');
  [[5.72, 6.22], [9.42, 9.92]].forEach(([a, b]) => {
    B(a, 4.7, b, 5.22, 0, U, CORES.CREAM, 's');
    B(a - .07, 4.63, b + .07, 5.29, 0, .4, CORES.CREAM2); B(a - .04, 4.66, b + .04, 5.26, .4, .5, CORES.CREAM);
    B(a + .1, 4.688, b - .1, 4.7, .65, U, '#e2d9c8', 'x');
    B((a + b) / 2 - .05, 4.6, (a + b) / 2 + .05, 4.69, 2.05, 2.45, MAT.arandela, 'x');
  });
  [[6.9, 5.6], [8.7, 5.6], [7.8, 6.5]].forEach(([x, z]) => cyl(x, z, .07, 6.73, 6.75, MAT.led, 16));
  { const l = new THREE.PointLight('#ffe2b8', .5, 9, 2); l.position.set(7.8, 5.5, -5.6); grupo.add(l); }
  B(2.2, 6.4, 5.4, 6.43, 3.585, 3.6, MAT.led, 'x'); B(2.2, 8.4, 5.4, 8.43, 3.585, 3.6, MAT.led, 'x');
  // gourmet: mureta
  secaoAtual('Gourmet: mureta');
  B(4.95, 25.73, 9.9, 25.88, 0, 1.2, CORES.EXT, 's');
  // sem cobogó: só a mureta, com vista livre para os fundos
  // ---- escada em U (18 degraus) com degraus vazados (espelho aberto) e vão livre embaixo
  secaoAtual('Escada em U');
  const h = U / 18, SW = LWOOD, ESP = .06;                    // ESP = espessura do degrau
  const degrau = (x1, z1, x2, z2, topo) => B(x1, z1, x2, z2, topo - ESP, topo, SW, 's');
  for (let i = 1; i <= 4; i++) degrau(8.0 + (i - 1) * .235, 9.84, 8.0 + i * .235, 10.79, i * h);
  degrau(8.94, 9.84, 9.9, 10.79, 4 * h);
  for (let i = 5; i <= 11; i++) { const z2 = 9.84 - (i - 5) * .234; degrau(8.94, z2 - .234, 9.9, z2, i * h); }
  degrau(8.94, 7.1, 9.9, 8.2, 11 * h);
  for (let i = 12; i <= 18; i++) { const x2 = 8.94 - (i - 12) * .253; degrau(x2 - .253, 7.1, x2, 8.2, i * h); }
  // longarinas (vigas metálicas pretas que sustentam os degraus)
  B(8.0, 10.74, 8.94, 10.79, 0, .04, '#222', 'x');
  for (let i = 1; i <= 4; i++) B(8.0 + (i - 1) * .235, 10.73, 8.0 + i * .235, 10.79, i * h - ESP - .12, i * h - ESP, '#222', 'x');
  for (let i = 5; i <= 11; i++) { const z2 = 9.84 - (i - 5) * .234; B(8.94, z2 - .234, 9.0, z2, i * h - ESP - .12, i * h - ESP, '#222', 'x'); }
  for (let i = 12; i <= 18; i++) { const x2 = 8.94 - (i - 12) * .253; B(x2 - .253, 8.14, x2, 8.2, i * h - ESP - .12, i * h - ESP, '#222', 'x'); }
  for (let i = 1; i <= 4; i++) rail('x', 10.79, 8.0 + (i - 1) * .235, 8.0 + i * .235, i * h, 1.0, false);
  rail('x', 10.79, 8.94, 9.9, 4 * h, 1.0, false); addSolid(8.0, 10.74, 9.9, 10.84, 0, 4.9, false);
  for (let i = 15; i <= 18; i++) { const x2 = Math.min(8.0, 8.94 - (i - 12) * .253); rail('x', 8.2, x2 - .253, x2, i * h, 1.0, false); }
  addSolid(7.17, 8.15, 8.0, 8.25, 0, 4.9, false);
  // ---- plataforma elevatória simples no meio da escada: cabine baixa (1,1 m) de vidro com estrutura preta,
  //      piso de madeira e coluna-trilho preta que sobe até o pavimento superior; portinhola no patamar de cima
  secaoAtual('Plataforma elevatória');
  {
    const PRETO = M('#1b1b1d', {metalness: .6, roughness: .35});
    const x1 = 8.04, xc = 8.78, z1 = 8.24, z2 = 9.8, hc = 1.12;   // cabine de x1 até xc; coluna de xc até 8.92
    B(xc, z1 + .3, 8.92, z2 - .3, 0, U + 1.15, PRETO, 'x');        // coluna-trilho
    B(xc - .02, z1 + .45, xc, z2 - .45, .3, U + .9, '#3a3a3d', 'x'); // guia
    B(x1, z1, xc, z2, 0, .1, PRETO, 'x');                           // base
    B(x1 + .03, z1 + .03, xc - .03, z2 - .03, .1, .12, '#b08458', 'x');  // piso de madeira
    for (const [x, z] of [[x1, z1], [xc, z1], [x1, z2], [xc, z2]]) B(x - .025, z - .025, x + .025, z + .025, .1, .1 + hc, PRETO, 'x');
    B(x1 - .025, z1 - .025, xc + .025, z1 + .025, .1 + hc - .05, .1 + hc, PRETO, 'x'); B(x1 - .025, z2 - .025, xc + .025, z2 + .025, .1 + hc - .05, .1 + hc, PRETO, 'x');
    B(x1 - .025, z1, x1 + .025, z2, .1 + hc - .05, .1 + hc, PRETO, 'x'); B(xc - .025, z1, xc + .025, z2, .1 + hc - .05, .1 + hc, PRETO, 'x');
    box(x1, z1 - .008, xc, z1 + .008, .12, .1 + hc - .05, MAT.vidro, 'x'); box(x1, z2 - .008, xc, z2 + .008, .12, .1 + hc - .05, MAT.vidro, 'x');
    box(x1 - .008, z1, x1 + .008, z2, .12, .1 + hc - .05, MAT.vidro, 'x');          // porta de vidro (lado do hall)
    B(x1 - .04, z2 - .35, x1 - .02, z2 - .2, .9, 1.05, '#2a2a2c', 'x');              // botoeira
    // portinhola no patamar do superior
    for (const z of [z1, z2]) B(x1 - .03, z - .03, x1 + .03, z + .03, U, U + 1.1, PRETO, 'x');
    B(x1 - .03, z1, x1 + .03, z2, U + 1.05, U + 1.1, PRETO, 'x');
    box(x1 - .008, z1, x1 + .008, z2, U + .05, U + 1.05, MAT.vidro, 'x');
    addSolid(8.0, 8.2, 8.94, 9.84, 0, U + 1.2, false);
  }
  // ---- Garagem
  secaoAtual('Garagem');
  car(3.3, 5.5, 9.9);

  // ---- Hall coberto / entrada
  secaoAtual('Hall coberto / entrada');
  B(8.4, 6.35, 9.75, 6.8, 0, .45, WOOD, 'n');
  B(6.3, 6.6, 7.0, 6.95, 0, .01, '#5b4b3a', 'x');
  B(5.98, 8.2, 6.32, 9.6, 0, .85, WOOD, 'n'); mirror('z', 5.99, 8.35, 9.45, 1.1, 2.0); sph(6.15, 8.5, .98, .1, '#d26a4a');
  // ---- Sala de estar
  secaoAtual('Sala de estar');
  rug(6.15, 11.9, 9.1, 15.9, 0, '#b8ab98');
  sofa(6.0, 12.3, 6.95, 15.5, 'w', 0, '#7b7f87');
  B(6.15, 12.6, 6.4, 12.95, .44, .7, '#c9a87e', 'x'); B(6.15, 14.8, 6.4, 15.15, .44, .7, '#c9a87e', 'x');
  table(7.35, 13.3, 8.35, 14.5, 0, .4, LWOOD, LWOOD);
  for (let z = 11.95; z < 15.9; z += .12) B(9.8, z, 9.84, z + .07, 0, 3.6, WOOD, 'x');
  B(9.4, 12.6, 9.8, 15.2, 0, .5, '#2f2f31', 'n');
  B(9.76, 13.0, 9.8, 14.85, 1.0, 2.05, M('#0d0d0f', {roughness: .2}), 'x');
  sofa(7.6, 16.1, 8.45, 16.9, 'n', 0, '#c58a5a');
  cyl(6.3, 16.4, .2, 0, .55, LWOOD); cyl(6.3, 16.4, .015, .55, 1.6, '#222', 6); cyl(6.3, 16.4, .2, 1.55, 1.8, '#f3e8cf');

  pendant(8.5, 13.3, 4.8, .5, '#e9e4da');
  // ---- Sala de jantar
  secaoAtual('Sala de jantar');
  rug(6.4, 17.9, 8.6, 21.1, 0, '#9c8f7f');
  table(7.0, 18.4, 8.0, 20.6, 0, .76, '#6e4b2e');
  [18.85, 19.5, 20.15].forEach(z => { chair(6.65, z, 'e', 0); chair(8.35, z, 'w', 0); });
  chair(7.5, 18.05, 'n', 0); chair(7.5, 20.95, 's', 0);
  B(9.45, 18.2, 9.85, 20.8, 0, .8, '#3d3d40', 'n');
  frame('z', 9.84, 18.6, 20.4, 1.4, 2.5, '#c9714a');
  [18.9, 19.5, 20.1].forEach(z => pendant(7.5, z, 2.2, .16));
  // ---- Cozinha
  secaoAtual('Cozinha');
  B(1.78, 19.55, 2.38, 23.3, 0, .86, WHITE, 'n'); B(1.76, 19.53, 2.4, 23.32, .86, .9, '#3b3b3d');
  B(2.38, 22.73, 4.0, 23.3, 0, .86, WHITE, 'n'); B(2.38, 22.71, 4.0, 23.32, .86, .9, '#3b3b3d');
  B(1.86, 21.1, 2.28, 21.8, .89, .905, '#9aa1a6', 'x');
  B(2.85, 22.8, 3.55, 23.25, .9, .91, '#111', 'x');
  B(2.9, 22.95, 3.5, 23.33, 1.6, 2.4, '#c7c9cb', 'x');
  B(1.78, 19.55, 2.13, 20.55, 1.7, 2.4, WOOD); B(1.78, 22.25, 2.13, 23.3, 1.7, 2.4, WOOD);
  B(4.05, 22.62, 4.85, 23.3, 0, 1.9, M('#c9ccce', {metalness: .6, roughness: .3}), 'n');
  B(4.12, 19.6, 4.85, 21.4, 0, 1.12, WOOD, 'n'); B(4.08, 19.56, 4.95, 21.44, 1.12, 1.18, '#e9e7e3');
  [19.9, 20.5, 21.1].forEach(z => stool(5.3, z, 0));
  [20.0, 21.2].forEach(z => pendant(4.5, z, 2.3, .14, '#d6a24a'));
  // ---- Despensa
  secaoAtual('Despensa');
  // despensa aberta (sem portas): gavetas embaixo e prateleiras com mantimentos
  despensaAberta(1.8, 18.22, 4.42, 18.62, 0, '+z'); despensaAberta(4.45, 18.22, 4.87, 19.37, 0, '-x');
  // ---- Home office 2
  secaoAtual('Home office 2');
  desk(1.85, 17.45, 3.45, 18.05, 0, [2.65, 17.9]); officeChair(2.65, 17.05, 0);
  B(1.8, 16.05, 2.15, 16.75, 0, 2.0, WOOD, 'n');
  for (let y = .4; y < 2; y += .4) B(1.82, 16.1, 2.17, 16.7, y, y + .25, '#c8b9a0', 'x');

  // ---- Lavabo
  secaoAtual('Lavabo');
  toilet(2.2, 14.85, 'n', 0); sinkCab(2.9, 14.57, 3.8, 15.0, 0); mirror('x', 14.58, 3.0, 3.7, 1.15, 1.95);
  // ---- Home office 1
  secaoAtual('Home office 1');
  desk(2.2, 12.45, 3.8, 13.05, 0, [3.0, 12.6]); officeChair(3.0, 13.45, 0);
  B(1.78, 13.8, 2.12, 14.42, 0, 1.8, WOOD, 'n');
  // ---- Depósito
  secaoAtual('Depósito');
  estanteDeposito(1.8, 11.05, 4.2, 11.5, 0, '+z');   // estante de aço aberta
  // ---- Área gourmet
  secaoAtual('Área gourmet');
  B(7.9, 23.5, 8.6, 25.0, 0, 1.15, '#4a4a4d', 'n'); B(7.86, 23.46, 8.64, 25.04, 1.15, 1.2, '#e3e0da');
  B(8.05, 23.9, 8.45, 24.3, 1.195, 1.205, '#9aa1a6', 'x');
  B(9.25, 23.1, 9.85, 25.55, 0, .86, '#4a4a4d', 'n'); B(9.22, 23.08, 9.85, 25.57, .86, .9, '#e3e0da');
  B(9.3, 23.8, 9.85, 24.8, .9, 1.5, '#a5543b', 'n'); B(9.35, 23.85, 9.8, 24.75, 1.0, 1.35, '#1c1c1c', 'x');
  // chaminé da churrasqueira: sobe pela varanda do superior e sai acima da laje de cobertura
  secaoAtual('Chaminé da churrasqueira');
  B(9.38, 23.9, 9.85, 24.7, 1.85, 8.25, '#a5543b', 'n');
  B(9.43, 23.95, 9.8, 24.65, 8.25, 8.26, '#1c1c1c', 'x');
  {
    const GRAF = M('#3a3d40', {metalness: .6, roughness: .45});
    [[9.36, 23.88], [9.83, 23.88], [9.36, 24.68], [9.83, 24.68]].forEach(([x, z]) => B(x - .02, z - .02, x + .02, z + .02, 8.25, 8.5, GRAF, 'x'));
    B(9.26, 23.78, 9.97, 24.82, 8.5, 8.56, GRAF, 'x');                                       // chapéu
  }
  secaoAtual('Área gourmet');
  table(6.0, 23.0, 6.9, 25.0, 0, .76, '#6e4b2e');
  [23.4, 24.0, 24.6].forEach(z => { chair(5.62, z, 'e', 0, '#3b3b3d'); chair(7.28, z, 'w', 0, '#3b3b3d'); });
  [23.6, 24.4].forEach(z => pendant(6.45, z, 2.4, .2, '#d6a24a'));

  // pontos de luz
  secaoAtual('Pontos de luz');
  [[7.6, 2.9, -14], [7.5, 2.9, -19.5], [3.3, 2.9, -21], [7, 2.9, -24]].forEach(p => { const l = new THREE.PointLight('#ffe8c4', .35, 7, 2); l.position.set(...p); grupo.add(l); });
}
