// Lote, ruas (Flor de Liz na frente e Girassóis nos fundos), muros com portão basculante, vaga na diagonal e pomar nos dois cantos dos fundos, jardim frontal com a fonte e Sistema de Lazer.
import * as THREE from 'three';
import {construirLotes} from './lotes.js';
import {U, LOTE} from '../config.js';
import {M, MAT, CORES} from '../materiais.js';
import {secaoAtual, addSolid, box, B, cyl, sph, floorRect, vPlane, wall, D, W, rail, ironRail, sofa, bed, table, chair, stool, plant, wardrobe, desk, officeChair,
  toilet, sinkCab, mirror, shower, rug, pendant, frame, tree, cypress, flowers, car, carroX, carro, arvoreFruta, coqueiro, luz, WALL, WOOD, LWOOD, DARK, WHITE} from '../construtores.js';

export function construir(grupo) {
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M('#7f9a66', {roughness: 1})); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -.03; gnd.receiveShadow = true; grupo.add(gnd);
  // Rua Flor de Liz Brancas: reta na frente dos lotes e termina num balão (cul-de-sac) depois do lote 12
  floorRect(-60, -9.5, 31, -1.5, -.02, MAT.asfalto, 3);
  floorRect(-60, -1.5, 23, 0, -.01, MAT.concreto, 1.5);
  floorRect(-60, -11, 23.8, -9.5, -.01, MAT.concreto, 1.5);
  for (let x = -55; x < 24; x += 6) B(x, -5.6, x + 3, -5.4, -.02, -.005, '#e8e3cf', 'x');
  {
    const Q = [31, -5];
    const disco = (r1, r2, y, m, t0 = 0, dt = Math.PI * 2) => {
      const g = r1 > 0 ? new THREE.RingGeometry(r1, r2, 72, 1, t0, dt) : new THREE.CircleGeometry(r2, 72), uv = g.attributes.uv, pos = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 3, pos.getY(i) / 3);
      const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(Q[0], y, -Q[1]); mesh.receiveShadow = true; mesh.name = 'Rua Flor de Liz Brancas'; grupo.add(mesh);
    };
    disco(0, 8, -.021, MAT.asfalto);                                   // pista do balão
    disco(8, 9.5, -.01, MAT.concreto, Math.PI + .54, Math.PI * 2 - .95); // calçada (aberta onde chega a rua)
    disco(7.95, 8.0, -.005, M('#9d998f'), Math.PI + .54, Math.PI * 2 - .95);
  }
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
  // portão de carro nos fundos: basculante de 4,5 m ao longo de quase todo o muro da rua (aberto, na horizontal)
  const VAO = [.2, .97];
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
    const ponto = t => [4.7 * t, 26.23 + 3.47 * t], p1 = ponto(VAO[0]), p2 = ponto(VAO[1]), PRETO = M('#1d1d1f', {metalness: .5, roughness: .4});
    for (const [x, z] of [p1, p2]) B(x - .18, z - .18, x + .18, z + .18, 0, 2.45, CORES.CREAM, 's');
    inclinada(p1[0], p1[1], p2[0], p2[1], 2.3, 2.45, .2, M(CORES.CREAM));                       // viga sobre o portão
    inclinada(p1[0], p1[1], p2[0], p2[1], 2.16, 2.22, 1.1, PRETO, .55);                          // folha basculante aberta
    for (let t = VAO[0] + .03; t < VAO[1] - .01; t += .03) { const q = ponto(t); inclinada(q[0], q[1], q[0] + .004, q[1] + .003, 2.13, 2.16, 1.1, M('#2b2b2d'), .55); }
  }
  // vaga do carro: piso de concreto do portão até a frente da cozinha
  secaoAtual('Vaga dos fundos');
  {
    const sh = new THREE.Shape(), pts = [[.94, 26.92], [4.56, 29.6], [5.4, 29.0], [5.4, 25.95], [4.9, 25.95], [4.85, 23.55], [2.0, 23.55], [1.75, 26.0]];
    pts.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z));
    const g = new THREE.ShapeGeometry(sh), uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.5, pos.getY(i) / 1.5);
    const m = new THREE.Mesh(g, MAT.concreto); m.rotation.x = -Math.PI / 2; m.position.y = .01; m.receiveShadow = true; m.name = 'Vaga dos fundos'; grupo.add(m);
    carro(3.485, 25.92, -105, '#e9eaec');                // entrou pelo portão na diagonal, frente para a cozinha
  }
  // pomar enxertado nos dois cantos: à esquerda (acima do corredor) e à direita (acima da área gourmet)
  secaoAtual('Pomar');
  {
    [[.6, 24.5, 'limao'], [.75, 25.6, 'acerola'], [.85, 26.55, 'mamao'], [6.3, 26.6, 'laranja'], [7.8, 26.55, 'jabuticaba']]
      .forEach(([x, z, tipo]) => arvoreFruta(x, z, tipo));
  }
  // Rua dos Girassóis Brancos (fundos): curva de raio 19 m passando pelo muro de trás, como no levantamento
  secaoAtual('Rua dos Girassóis Brancos');
  {
    const C = [-8.8, 43.06], a0 = -2.5, da = 2.5 - .5876;   // centro da curva e trecho em curva (radianos); depois segue reta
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
    // trecho reto (em frente aos lotes 09 a 11), tangente ao fim da curva
    const T = [7.0135, 32.5276], u = [0.8322918, -0.5543378], n = [0.5543378, 0.8322918];
    const faixa = (o1, o2, l0, l1, y, m) => {
      const p = (o, l) => [T[0] + n[0] * l - u[0] * o, T[1] + n[1] * l - u[1] * o];
      const sh = new THREE.Shape(); [p(o1, l0), p(o2, l0), p(o2, l1), p(o1, l1)].forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z));
      const g = new THREE.ShapeGeometry(sh), uv = g.attributes.uv, pos = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2, pos.getY(i) / 2);
      const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.receiveShadow = true; mesh.name = 'Rua dos Girassóis Brancos'; grupo.add(mesh);
    };
    faixa(0, .95, 0, 26, .02, MAT.concreto); faixa(.95, 8, 0, 26, .01, MAT.asfalto); faixa(8, 9.4, 0, 26, .02, MAT.concreto);
    faixa(.95, 1.0, 0, 26, .03, M('#9d998f'));
    for (let l = .6; l < 25; l += 1.7) faixa(4.4, 4.55, l, l + .85, .015, M('#e8e3cf'));
  }
  construirLotes(grupo);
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
  // sem os ciprestes (pinheirinhos) na frente da casa
  flowers(5.95, .3, 6.28, 4.0, 22); flowers(7.8, 4.2, 8.4, 4.55, 8);

  // Sistema de Lazer (área verde à esquerda); à direita (Lote 12) não há construção
  secaoAtual('Sistema de Lazer');
  // coqueiros: uma fileira acompanhando o muro e outros espalhados pela área verde
  [4.5, 8.2, 11.9, 15.6, 19.3].forEach((z, i) => coqueiro(-3.2, z, 6.2 + (i % 3) * .5, .35 + (i % 2) * .25, Math.PI + (i % 2 ? .35 : -.25), i));
  [[-6.6, 6.2, 5.4], [-9.6, 2.8, 7.2], [-8.4, 11.2, 6.6], [-6.4, 16.8, 5.8], [-10, 15.6, 7.4], [-9.2, 21.2, 6.2], [-6.8, 23.6, 6.9]]
    .forEach(([x, z, h], i) => coqueiro(x, z, h, .4 + (i % 3) * .25, i * 1.7, 10 + i));
  B(-12, 6, -2.5, 24, -.01, .005, MAT.grama, 'x');
}
