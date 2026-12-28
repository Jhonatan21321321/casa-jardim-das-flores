// Peças básicas para montar a casa: caixas, paredes com vãos, guarda-corpos e móveis.
// Todas as funções recebem coordenadas da PLANTA (x, z) e alturas (y) em metros. Veja config.js.
import * as THREE from 'three';
import {T, U} from './config.js';
import {M, MAT, CORES} from './materiais.js';

const {WALL, WOOD, LWOOD, DARK, WHITE} = CORES;

// ---------- estado compartilhado
export const solids = [];     // caixas de colisão {x1,z1,x2,z2,y0,y1,ns}; ns = móvel (não dá para subir)
export const mapWalls = [];   // paredes para o minimapa
let cur = null;               // grupo onde as peças são adicionadas
export const setGroup = g => { cur = g; };
let secao = 'Geral';          // nome da seção atual (vira o nome do grupo ao exportar)
export const secaoAtual = s => { secao = s; };

export function addSolid(x1, z1, x2, z2, y0, y1, ns) {
  solids.push({x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2), y0, y1, ns: !!ns});
}

// f: 's' = sólido (dá para pisar em cima se for baixo), 'n' = móvel sólido, 'x' = sem sombra
export function box(x1, z1, x2, z2, y0, y1, m, f = '') {
  const w = Math.max(Math.abs(x2 - x1), .002), d = Math.max(Math.abs(z2 - z1), .002), h = Math.max(y1 - y0, .002);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set((x1 + x2) / 2, (y0 + y1) / 2, -(z1 + z2) / 2);
  mesh.castShadow = !f.includes('x'); mesh.receiveShadow = true; mesh.name = secao;
  if (f.includes('s')) addSolid(x1, z1, x2, z2, y0, y1, false);
  if (f.includes('n')) addSolid(x1, z1, x2, z2, y0, y1, true);
  cur.add(mesh); return mesh;
}
export const B = (x1, z1, x2, z2, y0, y1, c, f = '') => box(x1, z1, x2, z2, y0, y1, typeof c === 'string' ? M(c) : c, f);
export function cyl(x, z, r, y0, y1, c, seg = 20, sx = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, seg), typeof c === 'string' ? M(c) : c);
  m.position.set(x, (y0 + y1) / 2, -z); m.scale.set(sx, 1, sz); m.castShadow = m.receiveShadow = true; m.name = secao; cur.add(m); return m;
}
export function sph(x, z, y, r, c, sy = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), M(c)); m.position.set(x, y, -z); m.scale.y = sy; m.castShadow = true; m.name = secao; cur.add(m); return m;
}
export function floorRect(x1, z1, x2, z2, y, m, tile = 1.2) {
  const w = x2 - x1, d = z2 - z1, g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * d / tile);
  const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set((x1 + x2) / 2, y, -(z1 + z2) / 2);
  mesh.receiveShadow = true; mesh.name = secao; cur.add(mesh); return mesh;
}
// plano vertical: ax 'x' = paralelo à rua em z=c (x de a até b); ax 'z' = em x=c (z de a até b)
export function vPlane(ax, c, a, b, y0, y1, m, tx = 1, ty = 1) {
  const w = b - a, h = y1 - y0, g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tx, uv.getY(i) * h / ty);
  const mesh = new THREE.Mesh(g, m);
  if (ax === 'x') mesh.position.set((a + b) / 2, (y0 + y1) / 2, -c);
  else { mesh.position.set(c, (y0 + y1) / 2, -(a + b) / 2); mesh.rotation.y = Math.PI / 2; }
  mesh.receiveShadow = true; mesh.castShadow = !!m.alphaTest; mesh.name = secao; cur.add(mesh); return mesh;
}

// ---------- paredes
// ext: face externa ('+x', '-x', '+z', '-z' na planta) recebe reboco externo
function wallMat(ext) {
  if (!ext) return M(WALL);
  const a = [M(WALL), M(WALL), M(WALL), M(WALL), M(WALL), M(WALL)];
  a[{'+x': 0, '-x': 1, '-z': 4, '+z': 5}[ext]] = MAT.reboco;
  return a;
}
// wall('x', z, x1, x2, ...) parede ao longo de x;  wall('z', x, z1, z2, ...) parede ao longo de z
// ops: vãos D(início, fim, altura) para portas e W(início, fim, peitoril, altura) para janelas
export function wall(ax, c, a, b, y0, y1, ops = [], ext = null, fl = 'G') {
  const m = wallMat(ext);
  mapWalls.push({ax, c, a, b, ops, fl});
  const seg = (s, e, ya, yb, mm = m, f = 's') => {
    if (e - s < .005 || yb - ya < .005) return;
    if (ax === 'x') box(s, c - T / 2, e, c + T / 2, ya, yb, mm, f); else box(c - T / 2, s, c + T / 2, e, ya, yb, mm, f);
  };
  let p = a;
  ops.slice().sort((u, v) => u.s - v.s).forEach(o => {
    seg(p, o.s, y0, y1);
    const sill = o.sill || 0, head = o.h || 2.1;
    if (sill > 0) seg(o.s, o.e, y0, y0 + sill);
    seg(o.s, o.e, y0 + head, y1);
    if (o.w) {
      seg(o.s, o.e, y0 + sill, y0 + head, MAT.vidro, 'sx');
    } else {
      // É vão de porta (D): batentes de madeira escura (#5a3a22) nos dois lados e em cima (7 cm largura)
      // Só cria a folha de porta se a largura for <= 1.0m. Vãos maiores (> 1.0m) são de correr/passagem.
      const doorW = o.e - o.s;
      const batenteMat = M('#5a3a22');
      const folhaMat = M('#8f6540');
      const halfT = T / 2;
      const bw = 0.07; // 7 cm largura

      if (ax === 'x') {
        box(o.s, c - halfT, o.s + bw, c + halfT, y0, y0 + head, batenteMat, 'x');
        box(o.e - bw, c - halfT, o.e, c + halfT, y0, y0 + head, batenteMat, 'x');
        box(o.s, c - halfT, o.e, c + halfT, y0 + head - bw, y0 + head, batenteMat, 'x');
        if (doorW <= 1.0) {
          // Folha de porta encostada na parede por dentro do cômodo (não sólida)
          box(o.s, c + halfT, o.e, c + halfT + 0.04, y0, y0 + head - 0.02, folhaMat, 'x');
        }
      } else {
        box(c - halfT, o.s, c + halfT, o.s + bw, y0, y0 + head, batenteMat, 'x');
        box(c - halfT, o.e - bw, c + halfT, o.e, y0, y0 + head, batenteMat, 'x');
        box(c - halfT, o.s, c + halfT, o.e, y0 + head - bw, y0 + head, batenteMat, 'x');
        if (doorW <= 1.0) {
          box(c + halfT, o.s, c + halfT + 0.04, o.e, y0, y0 + head - 0.02, folhaMat, 'x');
        }
      }
    }
    p = o.e;
  });
  seg(p, b, y0, y1);

  // Rodapé cinza-escuro (#6b6660), 10 cm de altura, nas duas faces de todas as paredes internas (!ext)
  if (!ext && (y1 - y0) > 0.5) {
    const rH = 0.10;
    const rCol = '#6b6660';
    const offset = T / 2 + 0.001;
    if (ax === 'x') {
      box(a, c - offset, b, c - offset + 0.002, y0, y0 + rH, rCol, 'x');
      box(a, c + offset - 0.002, b, c + offset, y0, y0 + rH, rCol, 'x');
    } else {
      box(c - offset, a, c - offset + 0.002, b, y0, y0 + rH, rCol, 'x');
      box(c + offset - 0.002, a, c + offset, b, y0, y0 + rH, rCol, 'x');
    }
  }
}
export const D = (s, e, h = 2.1) => ({s, e, h});
export const W = (s, e, sill, h) => ({s, e, sill, h, w: true});

export function rail(ax, c, a, b, y0, h = 1.1, collide = true) {
  if (ax === 'x') { box(a, c - .03, b, c + .03, y0, y0 + h, MAT.vidro, 'x'); B(a, c - .04, b, c + .04, y0 + h - .04, y0 + h, '#222', 'x'); }
  else { box(c - .03, a, c + .03, b, y0, y0 + h, MAT.vidro, 'x'); B(c - .04, a, c + .04, b, y0 + h - .04, y0 + h, '#222', 'x'); }
  if (collide) { if (ax === 'x') addSolid(a, c - .05, b, c + .05, y0, y0 + h, false); else addSolid(c - .05, a, c + .05, b, y0, y0 + h, false); }
}
export function ironRail(ax, c, a, b, y0, h = 1.1) {
  const n = Math.max(1, Math.round((b - a) / .95));
  vPlane(ax, c, a, b, y0 + .06, y0 + h - .05, MAT.ferro, (b - a) / n, h - .11);
  const bar = (p, q, ya, yb) => ax === 'x' ? B(p, c - .025, q, c + .025, ya, yb, '#151515', 'x') : B(c - .025, p, c + .025, q, ya, yb, '#151515', 'x');
  bar(a, b, y0 + h - .05, y0 + h); bar(a, b, y0, y0 + .06);
  for (let i = 0; i <= n; i++) { const p = a + (b - a) * i / n; bar(p - .025, p + .025, y0, y0 + h); }
  if (ax === 'x') addSolid(a, c - .05, b, c + .05, y0, y0 + h, false); else addSolid(c - .05, a, c + .05, b, y0, y0 + h, false);
}

// ---------- móveis e paisagismo
// lados: 'n' = fundos (+z), 's' = rua (-z), 'e' = Lote 12 (+x), 'w' = Sistema de Lazer (-x)
export function sofa(x1, z1, x2, z2, back, b, c) {
  B(x1, z1, x2, z2, b, b + .1, '#2e2e30', 'n'); B(x1, z1, x2, z2, b + .1, b + .44, c);
  const t = .22, a = .18;
  if (back === 'w') B(x1, z1, x1 + t, z2, b + .1, b + .88, c); if (back === 'e') B(x2 - t, z1, x2, z2, b + .1, b + .88, c);
  if (back === 's') B(x1, z1, x2, z1 + t, b + .1, b + .88, c); if (back === 'n') B(x1, z2 - t, x2, z2, b + .1, b + .88, c);
  if (back === 'w' || back === 'e') { B(x1, z1, x2, z1 + a, b + .1, b + .64, c); B(x1, z2 - a, x2, z2, b + .1, b + .64, c); }
  else { B(x1, z1, x1 + a, z2, b + .1, b + .64, c); B(x2 - a, z1, x2, z2, b + .1, b + .64, c); }
}
function pillows(x1, z1, x2, z2, b) { const w = x2 - x1, n = w > 1.2 ? 2 : 1, pw = (w - .2) / n; for (let i = 0; i < n; i++) B(x1 + .1 + i * pw + .03, z1, x1 + .1 + (i + 1) * pw - .03, z2, b + .52, b + .66, '#ffffff'); }
export function bed(x1, z1, x2, z2, head, b, blanket) {
  B(x1, z1, x2, z2, b, b + .3, WOOD, 'n'); B(x1 + .03, z1 + .03, x2 - .03, z2 - .03, b + .3, b + .52, WHITE);
  const L = (head === 'n' || head === 's') ? z2 - z1 : x2 - x1, cut = L * .58;
  if (head === 's') { B(x1 + .02, z1 + L - cut, x2 - .02, z2 - .01, b + .5, b + .56, blanket); B(x1, z1 - .06, x2, z1, b, b + 1.15, WOOD); pillows(x1, z1 + .1, x2, z1 + .45, b); }
  if (head === 'n') { B(x1 + .02, z1 + .01, x2 - .02, z1 + cut, b + .5, b + .56, blanket); B(x1, z2, x2, z2 + .06, b, b + 1.15, WOOD); pillows(x1, z2 - .45, x2, z2 - .1, b); }
  if (head === 'w') { B(x1 + L - cut, z1 + .02, x2 - .01, z2 - .02, b + .5, b + .56, blanket); B(x1 - .06, z1, x1, z2, b, b + 1.15, WOOD); }
}
export function table(x1, z1, x2, z2, b, h, top = LWOOD, leg = DARK) {
  B(x1, z1, x2, z2, b + h - .04, b + h, top, 'n'); addSolid(x1, z1, x2, z2, b, b + h, true);
  const l = .05; [[x1, z1], [x2 - l, z1], [x1, z2 - l], [x2 - l, z2 - l]].forEach(([x, z]) => B(x + .03, z + .03, x + l + .03, z + l + .03, b, b + h - .04, leg));
}
export function chair(x, z, face, b, c = '#cfc6b8') {
  const s = .22; B(x - s, z - s, x + s, z + s, b + .42, b + .47, c); B(x - .02, z - .02, x + .02, z + .02, b, b + .42, DARK);
  const bk = {n: [x - s, z - s, x + s, z - s + .05], s: [x - s, z + s - .05, x + s, z + s], e: [x - s, z - s, x - s + .05, z + s], w: [x + s - .05, z - s, x + s, z + s]}[face];
  B(bk[0], bk[1], bk[2], bk[3], b + .47, b + .9, c);
}
export function stool(x, z, b) { cyl(x, z, .02, b, b + .7, DARK, 8); cyl(x, z, .18, b + .7, b + .76, '#3c3c3e'); }
export function plant(x, z, b, s = 1) { cyl(x, z, .17 * s, b, b + .38 * s, '#d8d2c6', 14); sph(x, z, b + .38 * s + .32 * s, .34 * s, '#4f8a43', 1.15); sph(x + .12 * s, z + .05, b + .38 * s + .58 * s, .22 * s, '#5f9c4e'); }
export function wardrobe(x1, z1, x2, z2, b, c = '#e4ddd2') {
  B(x1, z1, x2, z2, b, b + 2.4, c, 'n');
  if ((x2 - x1) > (z2 - z1)) for (let x = x1 + .5; x < x2 - .1; x += .5) B(x - .006, z1 - .002, x + .006, z2 + .002, b + .05, b + 2.35, '#b9b0a2', 'x');
  else for (let z = z1 + .5; z < z2 - .1; z += .5) B(x1 - .002, z - .006, x2 + .002, z + .006, b + .05, b + 2.35, '#b9b0a2', 'x');
}
export function desk(x1, z1, x2, z2, b, mon) {
  table(x1, z1, x2, z2, b, .75, '#ece7de', '#555');
  if (mon) { const [mx, mz] = mon; B(mx - .28, mz - .02, mx + .28, mz + .02, b + .9, b + 1.24, '#111'); B(mx - .02, mz - .02, mx + .02, mz + .02, b + .75, b + .9, '#333'); B(mx - .2, mz + .1, mx + .2, mz + .25, b + .75, b + .77, '#ddd'); }
}
export function officeChair(x, z, b) { cyl(x, z, .03, b, b + .45, '#333', 8); cyl(x, z, .24, b + .45, b + .52, '#2f3a4a'); B(x - .22, z + .2, x + .22, z + .25, b + .52, b + 1.0, '#2f3a4a'); }
export function toilet(x, z, face, b) {
  const [fx, fz] = {n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0]}[face];
  cyl(x + fx * .1, z + fz * .1, .19, b, b + .42, WHITE, 18, fz ? 1 : 1.25, fz ? 1.25 : 1);
  const tx = x - fx * .17, tz = z - fz * .17;
  if (fz) B(tx - .2, tz - .09, tx + .2, tz + .09, b + .3, b + .8, WHITE); else B(tx - .09, tz - .2, tx + .09, tz + .2, b + .3, b + .8, WHITE);
  addSolid(x - .25, z - .25, x + .25, z + .25, b, b + .42, true);
}
export function sinkCab(x1, z1, x2, z2, b, basins = [[(x1 + x2) / 2, (z1 + z2) / 2]]) {
  B(x1, z1, x2, z2, b + .2, b + .82, WOOD, 'n'); B(x1 - .01, z1 - .01, x2 + .01, z2 + .01, b + .82, b + .86, '#efefed');
  basins.forEach(([x, z]) => { cyl(x, z, .18, b + .86, b + .98, WHITE, 18); cyl(x, z, .14, b + .97, b + .985, '#cfd6da', 18); });
}
const espelho = () => M('#cfe2ea', {metalness: .7, roughness: .08});
export function mirror(ax, c, a, b2, y0, y1) { if (ax === 'x') B(a, c - .015, b2, c + .015, y0, y1, espelho(), 'x'); else B(c - .015, a, c + .015, b2, y0, y1, espelho(), 'x'); }
export function shower(x1, z1, x2, z2, b, gx = null, gz = null) {
  B(x1, z1, x2, z2, b, b + .04, '#dfe3e5');
  if (gx !== null) box(gx - .01, z1, gx + .01, z2, b, b + 2.0, MAT.vidro, 'x');
  if (gz !== null) box(x1, gz - .01, x2, gz + .01, b, b + 2.0, MAT.vidro, 'x');
  cyl((x1 + x2) / 2, (z1 + z2) / 2, .12, b + 2.15, b + 2.18, '#bbb');
}
export function rug(x1, z1, x2, z2, b, c) { B(x1, z1, x2, z2, b + .006, b + .02, c, 'x'); }
export function pendant(x, z, y, r = .22, c = '#2b2b2d') {
  cyl(x, z, .006, y, y < U - .15 ? U - .15 : 6.75, '#222', 4);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r, r * .9, 20, 1, true), M(c, {side: THREE.DoubleSide})); cone.position.set(x, y, -z); cone.name = secao; cur.add(cone);
  sph(x, z, y - .12, .06, '#fff6d8');
}
export function frame(ax, c, a, b2, y0, y1, col) {
  if (ax === 'x') { B(a, c - .02, b2, c + .02, y0, y1, '#222', 'x'); B(a + .04, c - .025, b2 - .04, c + .025, y0 + .04, y1 - .04, col, 'x'); }
  else { B(c - .02, a, c + .02, b2, y0, y1, '#222', 'x'); B(c - .025, a + .04, c + .025, b2 - .04, y0 + .04, y1 - .04, col, 'x'); }
}
export function tree(x, z, s = 1) { cyl(x, z, .1 * s, 0, 2.2 * s, '#6b4a2e', 8); sph(x, z, 2.8 * s, 1.3 * s, '#4c7d3a', .9); sph(x + .5 * s, z - .3, 3.3 * s, .8 * s, '#5a8f45'); addSolid(x - .15, z - .15, x + .15, z + .15, 0, 3, true); }
export function cypress(x, z, h = 2.6) {
  cyl(x, z, .05, 0, .3, '#5a4030', 6);
  const m = new THREE.Mesh(new THREE.ConeGeometry(.3, h, 12), M('#2f5c36')); m.position.set(x, .3 + h / 2, -z); m.castShadow = true; m.name = secao; cur.add(m);
  const m2 = new THREE.Mesh(new THREE.ConeGeometry(.22, h * .7, 10), M('#3a6d40')); m2.position.set(x + .04, .3 + h * .55, -z + .03); m2.name = secao; cur.add(m2);
}
let semente = 11;
const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647; // aleatório fixo: o jardim não muda a cada carga
export function flowers(x1, z1, x2, z2, n) {
  const cs = ['#d97aa8', '#b77fd1', '#f0c6d8', '#e9e1f0', '#4f8a43', '#6aa55a'];
  for (let i = 0; i < n; i++) { const x = x1 + rnd() * (x2 - x1), z = z1 + rnd() * (z2 - z1); sph(x, z, .18 + rnd() * .2, .12 + rnd() * .14, cs[i % cs.length], 1.3); }
}
export function car(cx, z1, z2) {
  B(cx - .88, z1, cx + .88, z2, .3, .92, M('#9e2b25', {roughness: .35, metalness: .4}), 'n');
  B(cx - .78, z1 + 1.15, cx + .78, z2 - 1.05, .92, 1.42, M('#1d2730', {roughness: .1, metalness: .5}));
  [[cx - .86, z1 + .75], [cx + .86, z1 + .75], [cx - .86, z2 - .8], [cx + .86, z2 - .8]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .22, 18), M('#151515')); w.rotation.z = Math.PI / 2; w.position.set(x, .32, -z); w.castShadow = true; w.name = secao; cur.add(w); });
  B(cx - .7, z1 - .01, cx - .4, z1 + .01, .65, .78, '#fff8d0', 'x'); B(cx + .4, z1 - .01, cx + .7, z1 + .01, .65, .78, '#fff8d0', 'x');
}
export function luz(x, y, z, intensidade = .35, alcance = 7, cor = '#ffe8c4') {
  const l = new THREE.PointLight(cor, intensidade, alcance, 2); l.position.set(x, y, -z); cur.add(l); return l;
}
export {WALL, WOOD, LWOOD, DARK, WHITE};
