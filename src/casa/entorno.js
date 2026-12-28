// Lote, ruas (Flor de Liz na frente e Girassóis nos fundos), muros com portão de carro, vaga e pomar nos fundos, jardim frontal com a fonte e Sistema de Lazer.
import * as THREE from 'three';
import {U, LOTE} from '../config.js';
import {M, MAT, CORES} from '../materiais.js';
import {secaoAtual, addSolid, box, B, cyl, sph, floorRect, vPlane, wall, D, W, rail, ironRail, sofa, bed, table, chair, stool, plant, wardrobe, desk, officeChair,
  toilet, sinkCab, mirror, shower, rug, pendant, frame, tree, cypress, flowers, car, carroX, arvoreFruta, luz, WALL, WOOD, LWOOD, DARK, WHITE} from '../construtores.js';

export function construir(grupo) {
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M('#7f9a66', {roughness: 1})); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -.03; gnd.receiveShadow = true; grupo.add(gnd);
  floorRect(-60, -9.5, 70, -1.5, -.02, MAT.asfalto, 3);
  floorRect(-60, -1.5, 70, 0, -.01, MAT.concreto, 1.5);
  floorRect(-60, -11, 70, -9.5, -.01, MAT.concreto, 1.5);
  for (let x = -55; x < 70; x += 6) B(x, -5.6, x + 3, -5.4, -.02, -.005, '#e8e3cf', 'x');
  // lote
  secaoAtual('Lote');
  const sh = new THREE.Shape(); LOTE.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z));
  const lg = new THREE.ShapeGeometry(sh), uv = lg.attributes.uv, pos = lg.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.5, pos.getY(i) / 1.5);
  const lot = new THREE.Mesh(lg, MAT.grama); lot.rotation.x = -Math.PI / 2; lot.position.y = 0; lot.receiveShadow = true; grupo.add(lot);
  // muros
  secaoAtual('Muros');
  const MURO = '#d9d3c7';
  B(-.08, 0, .08, 26.23, 0, 1.8, MURO, 's'); B(9.92, 0, 10.08, 26.17, 0, 1.8, MURO, 's');
  // muro inclinado de (ax, az) até (bx, bz); vao = [t1, t2] trecho aberto (0 a 1 ao longo do muro)
  const diag = (ax, az, bx, bz, vao = null) => {
    const trechos = vao ? [[0, vao[0]], [vao[1], 1]] : [[0, 1]];
    for (const [t1, t2] of trechos) {
      const x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1, x2 = ax + (bx - ax) * t2, z2 = az + (bz - az) * t2;
      const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(len / .4));
      for (let i = 0; i < n; i++) { const x = x1 + (x2 - x1) * (i + .5) / n, z = z1 + (z2 - z1) * (i + .5) / n; addSolid(x - .22, z - .22, x + .22, z + .22, 0, 1.8, false); }
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1.8, .16), M(MURO));
      m.position.set((x1 + x2) / 2, .9, -(z1 + z2) / 2); m.rotation.y = Math.atan2(z2 - z1, x2 - x1); m.castShadow = m.receiveShadow = true; m.name = 'Muros'; grupo.add(m);
    }
  };
  // portão de carro nos fundos (3 m), encostado no muro do Lote 11, para a vaga ao lado da área gourmet
  const VAO = [.45, .97];
  diag(0, 26.23, 4.7, 29.7, VAO); diag(10, 26.17, 4.7, 29.7);
  // caixa inclinada de (ax, az) a (bx, bz), deslocada "off" metros para dentro do lote
  const inclinada = (ax, az, bx, bz, y0, y1, esp, mat, off = 0, nome = 'Portão dos fundos') => {
    const nx = .594 * off, nz = -.804 * off, len = Math.hypot(bx - ax, bz - az);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, y1 - y0, esp), mat);
    m.position.set((ax + bx) / 2 + nx, (y0 + y1) / 2, -((az + bz) / 2 + nz)); m.rotation.y = Math.atan2(bz - az, bx - ax);
    m.castShadow = m.receiveShadow = true; m.name = nome; grupo.add(m);
  };
  secaoAtual('Portão dos fundos');
  {
    const ponto = t => [4.7 * t, 26.23 + 3.47 * t], p1 = ponto(VAO[0]), p2 = ponto(VAO[1]);
    for (const [x, z] of [p1, p2]) B(x - .16, z - .16, x + .16, z + .16, 0, 2.1, CORES.CREAM, 's');
    // portão de correr aberto: recolhido por dentro, junto ao muro
    const a = ponto(.02), PRETO = M('#1d1d1f', {metalness: .5, roughness: .4});
    inclinada(a[0], a[1], p1[0], p1[1], .05, 1.85, .05, PRETO, .14);
    for (let t = .04; t < VAO[0] - .01; t += .025) { const q = ponto(t); B(q[0] + .594 * .14 - .012, q[1] - .804 * .14 - .012, q[0] + .594 * .14 + .012, q[1] - .804 * .14 + .012, .05, 1.85, '#2b2b2d', 'x'); }
    inclinada(ponto(.02)[0], ponto(.02)[1], p2[0], p2[1], 0, .03, .08, M('#7a7a7c', {metalness: .6}), .14);   // trilho no chão
  }
  // vaga do carro: piso de concreto do portão até ao lado da área gourmet
  secaoAtual('Vaga dos fundos');
  {
    const sh = new THREE.Shape(), pts = [[2.115, 27.79], [4.56, 29.6], [7.25, 28.0], [8.5, 27.17], [8.5, 25.92], [2.9, 25.92]];
    pts.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z));
    const g = new THREE.ShapeGeometry(sh), uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.5, pos.getY(i) / 1.5);
    const m = new THREE.Mesh(g, MAT.concreto); m.rotation.x = -Math.PI / 2; m.position.y = .01; m.receiveShadow = true; m.name = 'Vaga dos fundos'; grupo.add(m);
    carroX(3.05, 7.35, 26.87, '#e9eaec');
  }
  // pomar enxertado perto da cozinha: limão, acerola, laranja, mamão e jabuticaba
  secaoAtual('Pomar');
  {
    floorRect(.3, 23.6, 4.3, 25.95, .006, MAT.grama, 1.5);
    for (let x = .5; x < 4.5; x += .62) B(x, 23.52, x + .5, 23.6, 0, .12, '#8a857d', 'x');          // bordinha junto à cozinha
    [[.85, 24.25, 'limao'], [2.0, 24.2, 'acerola'], [3.25, 24.35, 'laranja'], [.75, 25.4, 'mamao'], [1.95, 25.35, 'jabuticaba']]
      .forEach(([x, z, tipo]) => arvoreFruta(x, z, tipo));
    for (let x = 2.65; x < 4.9; x += .55) B(x, 25.55, x + .45, 25.85, 0, .03, '#d8d3ca', 'x');       // pisantes até a porta da gourmet
  }
  // Rua dos Girassóis Brancos (fundos): curva de raio 19 m passando pelo muro de trás, como no levantamento
  secaoAtual('Rua dos Girassóis Brancos');
  {
    const C = [-8.8, 43.06], a0 = -1.85, da = 1.85;   // centro da curva e trecho desenhado (radianos)
    const anel = (r1, r2, y, m, t0 = a0, dt = da) => {
      const g = new THREE.RingGeometry(r1, r2, 64, 1, t0, dt), uv = g.attributes.uv, pos = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2, pos.getY(i) / 2);
      const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(C[0], y, -C[1]); mesh.receiveShadow = true; mesh.name = 'Rua dos Girassóis Brancos'; grupo.add(mesh);
    };
    anel(18.05, 19.0, .02, MAT.concreto);     // calçada do lado do lote
    anel(11.0, 18.05, .01, MAT.asfalto);      // pista
    anel(9.6, 11.0, .02, MAT.concreto);       // calçada do outro lado
    for (let t = a0 + .02; t < a0 + da - .06; t += .09) anel(14.45, 14.6, .015, M('#e8e3cf'), t, .045);  // faixa tracejada
    anel(18.0, 18.05, .03, M('#9d998f'));     // meio-fio
  }
  // frente: garagem / acesso / jardim
  secaoAtual('Frente: garagem / acesso / jardim');
  floorRect(0.08, 0, 5.9, 5, .004, MAT.concreto, 1.5);
  [[.3, 1.05], [1.85, 2.45], [3.3, 3.9], [4.8, 5.4]].forEach(([a, b]) => floorRect(a, .1, b, 4.95, .006, MAT.grama, 1.5));
  for (let z = .15; z < 4.5; z += .9) B(6.35, z, 7.65, z + .78, 0, .035, '#d8d3ca', 'x');
  floorRect(5.92, .15, 6.3, 4.6, .006, MAT.grama, 1.5);
  floorRect(0.08, 5, 5.9, 11, .004, MAT.concreto, 1.5);
  floorRect(0.08, 11, 1.62, 23.4, .004, MAT.concreto, 1.5);
  [[13], [15.5], [18], [20.5]].forEach(([z]) => floorRect(.3, z, 1.4, z + 1.2, .007, MAT.grama, 1.5));
  // canteiro de seixos + fonte (no lugar da árvore)
  secaoAtual('Canteiro de seixos + fonte');
  floorRect(7.75, .15, 9.9, 4.6, .012, MAT.seixos, .9);
  B(7.72, .12, 7.76, 4.62, 0, .06, '#8a857d', 'x');
  const STN = '#6f6b65';
  B(8.45, 1.0, 9.5, 1.1, 0, .5, STN, 's'); B(8.45, 4.1, 9.5, 4.2, 0, .5, STN, 's'); B(8.45, 1.0, 8.55, 4.2, 0, .5, STN, 's');
  B(8.42, .97, 9.5, 1.12, .5, .55, '#8a857d'); B(8.42, 4.08, 9.5, 4.23, .5, .55, '#8a857d'); B(8.42, .97, 8.57, 4.23, .5, .55, '#8a857d');
  B(9.5, 1.0, 9.82, 4.2, 0, 1.05, STN, 's'); B(9.47, .97, 9.85, 4.23, 1.05, 1.11, '#8a857d');
  box(8.55, 1.1, 9.5, 4.1, .36, .42, MAT.agua, 'x');
  [1.6, 2.6, 3.6].forEach(z => {
    B(9.36, z - .07, 9.5, z + .07, .86, .93, '#a9afb3', 'x');
    const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(9.37, .895, -z), new THREE.Vector3(9.02, 1.02, -z), new THREE.Vector3(8.86, .42, -z));
    const t = new THREE.Mesh(new THREE.TubeGeometry(cv, 20, .028, 8, false), MAT.queda); grupo.add(t);
    const sp = new THREE.Mesh(new THREE.CircleGeometry(.13, 18), M('#e6f4fb', {transparent: true, opacity: .7})); sp.rotation.x = -Math.PI / 2; sp.position.set(8.86, .425, -z); grupo.add(sp);
  });
  const fl = new THREE.PointLight('#bfe6ff', .35, 3, 2); fl.position.set(9.0, .7, -2.6); grupo.add(fl);
  cypress(9.75, 4.45, 2.9); cypress(6.1, 4.3, 2.6); cypress(7.85, 0.6, 2.2);
  flowers(5.95, .3, 6.28, 4.0, 22); flowers(7.8, 4.2, 8.4, 4.55, 8);

  // Sistema de Lazer (área verde à esquerda); à direita (Lote 12) não há construção
  secaoAtual('Sistema de Lazer');
  [[-3, 4], [-6, 9], [-3.5, 15], [-7, 20], [-4, 22.5], [-9, 3], [-10, 14]].forEach(([x, z], i) => tree(x, z, 1 + (i % 3) * .2));
  B(-12, 6, -2.5, 24, -.01, .005, MAT.grama, 'x');
}
