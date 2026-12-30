// Pavimento superior: lajes, paredes, guarda-corpos e mobiliário.
import * as THREE from 'three';
import {U, LOTE} from '../config.js';
import {M, MAT, CORES} from '../materiais.js';
import {secaoAtual, addSolid, box, B, cyl, sph, floorRect, vPlane, wall, D, W, V, rail, ironRail, closetAberto, sofa, bed, table, chair, stool, plant, wardrobe, desk, officeChair,
  toilet, sinkCab, mirror, shower, rug, pendant, frame, tree, cypress, flowers, car, luz, WALL, WOOD, LWOOD, DARK, WHITE} from '../construtores.js';

export function construir(grupo) {
  const y0 = U, y1 = 6.75;
  // lajes (teto do térreo + piso do superior)
  secaoAtual('Lajes');
  const SL = '#ecebe8';
  [[1.55, 5.05, 6.0, 23.55], [6.0, 7.0, 7.17, 23.6], [7.17, 15.85, 9.95, 23.6], [5.0, 23.55, 9.95, 26.05], [7.17, 7.0, 9.95, 7.1]].forEach(r => B(r[0], r[1], r[2], r[3], U - .15, U, SL, 's'));
  // pisos
  secaoAtual('Pisos');
  [[1.65, 8.9, 5.95, 22.45], [5.95, 7.0, 7.17, 20.0], [7.17, 15.85, 9.9, 23.6], [5.95, 20.0, 7.17, 23.6]].forEach(r => floorRect(...r, U + .006, MAT.piso));
  [[1.62, 5.1, 6.0, 8.9], [1.62, 22.45, 5.95, 23.55], [5.0, 23.55, 9.9, 26.0]].forEach(r => floorRect(...r, U + .006, MAT.deck, 1.2));
  // pergolado lateral
  secaoAtual('Pergolado lateral');
  for (let z = 5.1; z < 11.4; z += .3) B(.12, z, 1.55, z + .08, 3.45, 3.6, WOOD);
  B(.12, 5.0, .25, 11.4, 3.3, 3.45, WOOD); B(1.45, 5.0, 1.55, 11.4, 3.3, 3.45, WOOD);
  // paredes
  secaoAtual('Paredes');
  wall('z', 1.65, 8.9, 22.45, y0, y1, [W(9.6, 11.2, .6, 2.1), W(12.2, 13.0, 1.3, 2.1), W(14.0, 15.6, .6, 2.1), W(17.0, 17.8, .6, 2.1), W(19.7, 21.3, .6, 2.1)], '-x', 'U');
  wall('x', 8.9, 1.65, 6.0, y0, y1, [], '-z', 'U');
  wall('z', 6.0, 7.0, 8.9, y0, y1, [D(7.2, 8.8)], null, 'U');
  box(6.0 - .03, 7.2, 6.0 + .03, 8.0, y0, y0 + 2.1, MAT.vidro, 'sx');
  wall('x', 7.0, 6.0, 9.9, y0, y1, [W(6.55, 9.3, 1.45, 2.25)], '-z', 'U');
  B(6.47, 6.89, 9.38, 6.925, y0 + 1.37, y0 + 1.45, '#1d1d1f', 'x'); B(6.47, 6.89, 9.38, 6.925, y0 + 2.25, y0 + 2.33, '#1d1d1f', 'x');
  B(6.47, 6.89, 6.55, 6.925, y0 + 1.37, y0 + 2.33, '#1d1d1f', 'x'); B(9.3, 6.89, 9.38, 6.925, y0 + 1.37, y0 + 2.33, '#1d1d1f', 'x');
  // colunas - parte superior com capitel
  secaoAtual('Colunas - parte superior com capitel');
  [[5.72, 6.22], [9.42, 9.92]].forEach(([a, b]) => {
    B(a, 4.7, b, 5.22, U, 6.75, CORES.CREAM, 's');
    B(a + .1, 4.688, b - .1, 4.7, U, 5.75, '#e2d9c8', 'x');
    B(a - .05, 4.65, b + .05, 5.27, 5.9, 6.05, CORES.CREAM2); B(a - .1, 4.6, b + .1, 5.32, 6.05, 6.22, CORES.CREAM); B(a - .06, 4.64, b + .06, 5.28, 6.22, 6.4, CORES.CREAM2); B(a - .12, 4.58, b + .12, 5.34, 6.4, 6.75, CORES.CREAM);
  });
  // coluna redonda da varanda + testeira da laje
  secaoAtual('Coluna redonda da varanda + testeira da laje');
  cyl(1.86, 5.32, .13, U, 6.75, CORES.CREAM, 24); cyl(1.86, 5.32, .18, U, U + .12, CORES.CREAM2, 24); cyl(1.86, 5.32, .18, 6.62, 6.75, CORES.CREAM2, 24);
  addSolid(1.72, 5.18, 2.0, 5.46, U, 6.75, false);
  B(1.48, 4.92, 6.0, 5.1, 3.2, 3.9, CORES.CREAM, 's'); B(1.48, 4.92, 1.62, 11.0, 3.2, 3.9, CORES.CREAM);
  B(5.5, 6.9, 5.6, 6.95, y0 + 1.6, y0 + 1.95, MAT.arandela, 'x');
  // vão aberto na fachada lateral sobre o jardim de inverno (peitoril de 1,10 m, sem vidro, até a laje)
  wall('z', 9.9, 7.0, 23.6, y0, y1, [V(20.07, 21.33, 1.1, y1 - y0)], '+x', 'U');
  B(9.8, 20.07, 10.0, 21.33, y0 + 1.1, y0 + 1.125, M('#a9adb1', {metalness: .7, roughness: .35}), 'x');   // rufo do peitoril
  // uma porta só da circulação para o hall dos dormitórios; dele saem dormitório 1, dormitório 2 e banheiro 1
  wall('z', 5.95, 8.9, 23.6, y0, y1, [D(12.15, 12.95), D(17.1, 17.9), D(18.6, 19.6), D(20.3, 21.0)], null, 'U');
  wall('x', 11.85, 1.65, 5.95, y0, y1, [D(5.1, 5.88)], null, 'U');
  wall('x', 13.25, 1.65, 5.95, y0, y1, [D(5.1, 5.88)], null, 'U');
  wall('z', 5.0, 11.85, 13.25, y0, y1, [D(12.45, 13.15)], null, 'U');
  wall('x', 16.3, 1.65, 5.95, y0, y1, [], null, 'U');
  wall('x', 18.45, 1.65, 5.95, y0, y1, [], null, 'U');
  wall('x', 22.45, 1.65, 5.95, y0, y1, [D(2.5, 4.3)], '+z', 'U');
  box(3.4, 22.42, 4.3, 22.48, y0, y0 + 2.1, MAT.vidro, 'sx');
  wall('x', 20.0, 5.95, 9.9, y0, y1, [W(8.15, 9.75, 1.1, 2.1)], null, 'U');   // janela da lavanderia (sobre o tanque) para o jardim de inverno
  wall('z', 7.25, 15.85, 20.0, y0, y1, [D(16.5, 17.3)], null, 'U');
  wall('x', 15.85, 7.17, 9.9, U - .15, y1, [], null, 'U');
  wall('z', 7.95, 20.0, 21.4, y0, y1, [], null, 'U');
  wall('x', 21.4, 7.95, 9.9, y0, y1, [D(8.2, 9.7, 2.1)], null, 'U');            // porta de correr de vidro do banheiro 2 para o jardim
  wall('x', 23.6, 5.95, 9.9, y0, y1, [W(7.1, 8.5, 1.75, 2.35)], '+z', 'U');   // janela alta do banheiro 2 (privacidade), afastada da chaminé
  // guarda-corpos
  secaoAtual('Guarda-corpos');
  ironRail('z', 1.65, 5.1, 8.9, y0); ironRail('x', 5.1, 1.65, 6.0, y0); ironRail('z', 6.0, 5.1, 7.0, y0);
  rail('z', 7.17, 9.84, 15.85, y0);
  // patamar da plataforma elevatória no superior (liga a circulação à porta da plataforma)
  B(7.17, 8.25, 8.0, 9.84, U - .15, U, '#ecebe8', 's'); floorRect(7.17, 8.25, 8.0, 9.84, U + .006, MAT.piso);
  rail('x', 9.84, 7.17, 8.0, y0);
  rail('z', 1.65, 22.45, 23.5, y0); rail('x', 23.5, 1.65, 5.0, y0); rail('z', 5.0, 23.5, 26.0, y0); rail('x', 26.0, 5.0, 9.9, y0); rail('z', 9.9, 23.6, 26.0, y0);
  const b = U;
  // ---- Varanda 1
  secaoAtual('Varanda 1');
  rug(2.2, 5.6, 5.4, 8.2, b, '#cfc3ad');
  sofa(2.1, 6.0, 2.8, 6.75, 'w', b, '#e9e2d4'); sofa(2.1, 7.1, 2.8, 7.85, 'w', b, '#e9e2d4');
  cyl(3.5, 6.95, .3, b, b + .42, LWOOD);
  // ---- Hall / circulação
  secaoAtual('Hall / circulação');

  frame('z', 5.87, 14.4, 15.6, b + 1.2, b + 2.1, '#5f7fa0'); frame('z', 5.87, 9.0, 10.2, b + 1.2, b + 2.1, '#d6a24a');
  pendant(6.6, 10.5, b + 2.4, .13); pendant(6.6, 14.0, b + 2.4, .13); pendant(6.6, 17.5, b + 2.4, .13);
  // ---- Dormitório 1
  secaoAtual('Dormitório 1');
  rug(2.2, 9.6, 4.4, 11.4, b, '#a8b8c4');
  bed(2.5, 9.06, 3.9, 10.95, 's', b, '#5f7fa0');
  B(2.05, 9.06, 2.45, 9.46, b, b + .5, WOOD, 'n'); B(3.95, 9.06, 4.35, 9.46, b, b + .5, WOOD, 'n');
  wardrobe(5.3, 9.0, 5.87, 10.85, b);
  desk(1.75, 11.25, 2.9, 11.78, b, [2.3, 11.68]); officeChair(2.3, 10.95, b);
  // ---- Banheiro 1
  secaoAtual('Banheiro 1');
  shower(1.72, 11.92, 2.6, 13.18, b, 2.6, null);
  toilet(3.25, 12.15, 'n', b); sinkCab(4.0, 11.93, 4.9, 12.42, b); mirror('x', 11.94, 4.05, 4.85, b + 1.15, b + 1.95);
  // ---- Dormitório 2
  secaoAtual('Dormitório 2');
  rug(2.2, 13.8, 4.4, 15.5, b, '#d6b9a4');
  bed(2.5, 14.3, 3.9, 16.2, 'n', b, '#c58a5a');
  B(2.05, 15.8, 2.45, 16.2, b, b + .5, WOOD, 'n'); B(3.95, 15.8, 4.35, 16.2, b, b + .5, WOOD, 'n');
  wardrobe(5.3, 14.3, 5.87, 16.2, b);
  desk(1.75, 13.32, 2.9, 13.85, b, [2.3, 13.42]); officeChair(2.3, 14.1, b);
  // ---- Closet
  secaoAtual('Closet');
  // closet aberto, sem portas: estrutura preta, madeira, cabideiros, nichos, gavetas e sapateira
  closetAberto(1.75, 16.38, 5.4, 16.93, b, '+z'); closetAberto(1.75, 17.9, 5.4, 18.38, b, '-z');
  cyl(3.6, 17.4, .3, b, b + .42, '#a46d5a'); mirror('z', 5.85, 17.95, 18.35, b + .2, b + 2.0);
  // ---- Suíte master
  secaoAtual('Suíte master');
  rug(2.3, 18.8, 5.0, 21.3, b, '#bfb2a0');
  bed(2.6, 18.55, 4.6, 20.6, 's', b, '#3e5563');
  B(2.1, 18.55, 2.55, 19.0, b, b + .5, WOOD, 'n'); B(4.65, 18.55, 5.1, 19.0, b, b + .5, WOOD, 'n');
  cyl(2.33, 18.78, .1, b + .5, b + .78, '#f3e8cf'); cyl(4.88, 18.78, .1, b + .5, b + .78, '#f3e8cf');
  B(2.8, 20.72, 4.4, 21.12, b, b + .45, '#7b6a58', 'n');
  sofa(1.78, 21.5, 2.5, 22.25, 'w', b, '#c58a5a');
  B(5.3, 21.2, 5.88, 22.35, b, b + .8, WOOD, 'n'); B(5.85, 21.3, 5.88, 22.25, b + 1.3, b + 2.0, M('#0d0d0f', {roughness: .2}), 'x');
  // ---- Banheiro 2
  secaoAtual('Banheiro 2');
  sinkCab(7.4, 20.1, 7.88, 21.3, b, [[7.64, 20.4], [7.64, 21.0]]); mirror('z', 7.86, 20.15, 21.25, b + 1.15, b + 2.0);
  shower(6.02, 22.4, 7.0, 23.53, b, 7.0, 22.4);
  toilet(7.55, 23.32, 's', b);
  cyl(9.15, 22.6, .55, b, b + .55, WHITE, 28, 1.25, 1); cyl(9.15, 22.6, .45, b + .5, b + .56, '#bfe1ef', 28, 1.25, 1);
  addSolid(8.45, 22.05, 9.85, 23.15, b, b + .55, true);

  // ---- Jardim de inverno (área descoberta entre banheiro 2 e lavanderia)
  secaoAtual('Jardim de inverno');
  {
    const PRETO = M('#1d1d1f', {metalness: .5, roughness: .4});
    // porta de correr de vidro 1,50 x 2,10: folha fixa à direita, folha móvel aberta por cima dela
    box(8.95, 21.37, 9.7, 21.39, b, b + 2.1, MAT.vidro, 's'); box(8.9, 21.43, 9.65, 21.45, b, b + 2.1, MAT.vidro, 'x');
    [[8.95, 21.36, 9.7, 21.40], [8.9, 21.42, 9.65, 21.46]].forEach(([a, z1, c, z2]) => {
      B(a, z1, c, z2, b, b + .05, PRETO, 'x'); B(a, z1, c, z2, b + 2.05, b + 2.1, PRETO, 'x');
      B(a, z1, a + .04, z2, b, b + 2.1, PRETO, 'x'); B(c - .04, z1, c, z2, b, b + 2.1, PRETO, 'x');
    });
    B(8.2, 21.33, 9.7, 21.47, b, b + .012, '#8d8a85', 'x');               // trilho
    // piso de seixos brancos com pisantes
    B(8.03, 20.08, 9.82, 21.32, b, b + .02, '#dcd6ca', 'x');
    [[8.35, 21.0], [8.6, 20.7]].forEach(([x, z]) => B(x - .17, z - .13, x + .17, z + .13, b + .02, b + .04, '#9a948a', 'x'));
    // canteiro em L (sob a janela da lavanderia e na parede lateral)
    const solo = '#4a3626', borda = '#8a7f72';
    B(8.03, 20.08, 9.82, 20.48, b, b + .3, borda, 'n'); B(8.07, 20.12, 9.78, 20.44, b + .3, b + .32, solo, 'x');
    B(9.18, 20.48, 9.82, 21.3, b, b + .3, borda, 'n'); B(9.22, 20.48, 9.78, 21.26, b + .3, b + .32, solo, 'x');
    const t = b + .32;
    // palmeira ráfis (vários caules finos com tufos de folhas)
    [[9.5, 20.28, 1.9], [9.62, 20.4, 1.55], [9.38, 20.36, 1.3]].forEach(([x, z, h]) => {
      cyl(x, z, .02, t, t + h, '#5b4a32', 6);
      for (let k = 0; k < 5; k++) { const a = k * 1.26; sph(x + Math.cos(a) * .14, z + Math.sin(a) * .14, t + h - .05 + (k % 2) * .08, .16, k % 2 ? '#3f7a3a' : '#4f8f45', .35); }
    });
    // costela-de-adão (folhas grandes e achatadas)
    for (let k = 0; k < 7; k++) {
      const a = k * .9, r = .18 + (k % 3) * .06, x = 9.5 + Math.cos(a) * r, z = 20.95 + Math.sin(a) * r * .8;
      cyl((9.5 + x) / 2, (20.95 + z) / 2, .012, t, t + .35 + (k % 3) * .15, '#4f7a3a', 5);
      sph(x, z, t + .4 + (k % 3) * .16, .17, k % 2 ? '#2f6a35' : '#3b7d3f', .25);
    }
    // samambaias e forração sob a janela
    [[8.25, 20.28], [8.65, 20.3], [9.0, 20.26]].forEach(([x, z], i) => {
      for (let k = 0; k < 6; k++) { const a = k * 1.05; sph(x + Math.cos(a) * .1, z + Math.sin(a) * .07, t + .12 + (k % 2) * .05, .13, i % 2 ? '#6aa55a' : '#5a9a4c', .45); }
    });
    [[8.45, 20.2, '#e9e1f0'], [8.85, 20.38, '#d97aa8'], [9.3, 21.15, '#f0c6d8'], [9.65, 21.2, '#e9e1f0']].forEach(([x, z, c]) => sph(x, z, t + .06, .06, c, .8));
    addSolid(9.25, 20.15, 9.78, 21.25, b, b + 2.3, true); addSolid(8.1, 20.12, 9.78, 20.45, b, b + 1.0, true);
    // luz de balizamento
    cyl(8.1, 21.25, .03, b, b + .35, '#2b2b2d', 8); sph(8.1, 21.25, b + .37, .045, '#fff3d6');
  }

  // ---- Lavanderia / banho pet
  secaoAtual('Lavanderia / banho pet');
  B(7.4, 19.3, 8.0, 19.92, b, b + .85, WHITE, 'n'); cyl(7.7, 19.29, .2, b + .3, b + .7, '#9fb3bf', 20);
  B(8.05, 19.3, 8.65, 19.92, b, b + .85, WHITE, 'n');
  B(9.2, 19.3, 9.85, 19.92, b, b + .85, '#e9e7e3', 'n'); B(9.3, 19.4, 9.75, 19.85, b + .7, b + .855, '#bcc3c7', 'x');
  B(7.32, 17.6, 7.9, 18.7, b, b + .55, '#7b8b96', 'n'); B(7.32, 17.6, 7.9, 18.7, b + .55, b + .9, '#e9e7e3', 'n'); B(7.4, 17.7, 7.82, 18.6, b + .89, b + .905, '#9fc2d2', 'x');
  B(9.5, 16.0, 9.85, 18.5, b + 1.6, b + 1.64, WOOD, 'x'); B(9.5, 16.0, 9.85, 18.5, b + 2.1, b + 2.14, WOOD, 'x');
  [16.2, 16.8, 17.4, 18.0].forEach((z, i) => B(9.55, z, 9.8, z + .4, b + 1.64, b + 1.9, ['#e6c35c', '#7da06b', '#d8d1c4', '#c97c4f'][i], 'x'));
  // ---- Varanda 2
  secaoAtual('Varanda 2');
  rug(6.1, 24.1, 8.6, 25.6, b, '#d0c4ae');
  sofa(6.0, 25.2, 8.4, 25.9, 'n', b, '#e9e2d4');
  table(6.7, 24.35, 7.7, 24.85, b, .38, LWOOD, LWOOD);
  sofa(8.8, 24.3, 9.55, 25.05, 'e', b, '#c58a5a');

  [[3.8, b + 2.7, -10.4], [3.8, b + 2.7, -20.5], [6.6, b + 2.7, -13]].forEach(p => { const l = new THREE.PointLight('#ffe8c4', .3, 6, 2); l.position.set(...p); grupo.add(l); });
}
