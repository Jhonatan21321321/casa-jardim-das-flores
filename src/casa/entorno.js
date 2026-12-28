// Lote, rua, calçada, muros, jardim frontal com a fonte e vizinhança.
import * as THREE from 'three';
import {U, LOTE} from '../config.js';
import {M, MAT, CORES} from '../materiais.js';
import {secaoAtual, addSolid, box, B, cyl, sph, floorRect, vPlane, wall, D, W, rail, ironRail, sofa, bed, table, chair, stool, plant, wardrobe, desk, officeChair,
  toilet, sinkCab, mirror, shower, rug, pendant, frame, tree, cypress, flowers, car, luz, WALL, WOOD, LWOOD, DARK, WHITE} from '../construtores.js';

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
  const diag = (ax, az, bx, bz) => {
    const n = 14; for (let i = 0; i < n; i++) { const x = ax + (bx - ax) * (i + .5) / n, z = az + (bz - az) * (i + .5) / n; addSolid(x - .25, z - .25, x + .25, z + .25, 0, 1.8, false); }
    const len = Math.hypot(bx - ax, bz - az), m = new THREE.Mesh(new THREE.BoxGeometry(len, 1.8, .16), M(MURO));
    m.position.set((ax + bx) / 2, .9, -(az + bz) / 2); m.rotation.y = Math.atan2(bz - az, bx - ax); m.castShadow = m.receiveShadow = true; grupo.add(m);
  };
  diag(0, 26.23, 4.7, 29.7); diag(10, 26.17, 4.7, 29.7);
  // frente: garagem / acesso / jardim
  secaoAtual('Frente: garagem / acesso / jardim');
  floorRect(0.08, 0, 5.9, 5, .004, MAT.concreto, 1.5);
  [[.3, 1.05], [1.85, 2.45], [3.3, 3.9], [4.8, 5.4]].forEach(([a, b]) => floorRect(a, .1, b, 4.95, .006, MAT.grama, 1.5));
  for (let z = .15; z < 4.5; z += .9) B(6.35, z, 7.65, z + .78, 0, .035, '#d8d3ca', 'x');
  floorRect(5.92, .15, 6.3, 4.6, .006, MAT.grama, 1.5);
  floorRect(0.08, 5, 5.9, 11, .004, MAT.concreto, 1.5);
  floorRect(0.08, 11, 1.62, 23.4, .004, MAT.concreto, 1.5);
  [[13], [15.5], [18], [20.5]].forEach(([z]) => floorRect(.3, z, 1.4, z + 1.2, .007, MAT.grama, 1.5));
  floorRect(0.08, 23.4, 4.88, 26.2, .004, MAT.concreto, 1.5);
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
  plant(9.65, .5, 0, .8);
  plant(1.0, 24.6, 0, 1.0); plant(3.9, 26.3, 0, 1.2); plant(.5, 22.6, 0, .8);
  // vizinhos
  secaoAtual('Vizinhos');
  B(10.6, 4, 19.5, 24, 0, 6.6, '#cfc7b8'); B(10.6, 4, 19.5, 24, 6.6, 7.0, '#8d8a85');
  for (let z = 6; z < 22; z += 3.2) B(10.58, z, 10.6, z + 1.6, 1, 2.3, '#556', 'x');
  [[-3, 4], [-6, 9], [-3.5, 15], [-7, 20], [-4, 26], [-9, 3], [-10, 14]].forEach(([x, z], i) => tree(x, z, 1 + (i % 3) * .2));
  B(-12, 6, -2.5, 24, -.01, .005, MAT.grama, 'x');
}
