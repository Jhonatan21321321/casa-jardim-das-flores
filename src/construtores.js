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
  mapWalls.push({ax, c, a, b, ops, fl, y0, y1});
  const halfT = T / 2;
  // caixa no sistema da parede: s..e ao longo da parede, d1..d2 = profundidade a partir do eixo da parede
  const peca = (s, e, d1, d2, ya, yb, mm, f) => {
    if (e - s < .005 || yb - ya < .005) return;
    if (ax === 'x') box(s, c + d1, e, c + d2, ya, yb, mm, f); else box(c + d1, s, c + d2, e, ya, yb, mm, f);
  };
  const seg = (s, e, ya, yb, mm = m, f = 's') => peca(s, e, -halfT, halfT, ya, yb, mm, f);
  const vaos = ops.slice().sort((u, v) => u.s - v.s);
  const livre = (s, e) => s >= a && e <= b && !vaos.some(o => s < o.e && e > o.s);
  const batente = M('#5a3a22'), folha = M('#8f6540'), bw = .07;
  let p = a;
  vaos.forEach(o => {
    seg(p, o.s, y0, y1);
    const sill = o.sill || 0, head = o.h || 2.1;
    if (sill > 0) seg(o.s, o.e, y0, y0 + sill);
    seg(o.s, o.e, y0 + head, y1);
    if (o.w) seg(o.s, o.e, y0 + sill, y0 + head, MAT.vidro, 'sx');
    else if (o.vazio) { /* vão aberto: sem vidro e sem batente */ }
    else {
      // porta: batentes de madeira escura (7 cm) nos dois lados e em cima, saltando 1 cm das faces da parede
      peca(o.s, o.s + bw, -halfT - .01, halfT + .01, y0, y0 + head, batente, 'x');
      peca(o.e - bw, o.e, -halfT - .01, halfT + .01, y0, y0 + head, batente, 'x');
      peca(o.s, o.e, -halfT - .01, halfT + .01, y0 + head - bw, y0 + head + .01, batente, 'x');
      // folha só em vãos de até 1 m (os maiores são de correr/passagem): aberta, encostada na parede ao lado do vão
      const w = o.e - o.s - 2 * bw;
      if (w > .3 && o.e - o.s <= 1.0 && !ext) {
        const lado = livre(o.e, o.e + w) ? [o.e, o.e + w] : livre(o.s - w, o.s) ? [o.s - w, o.s] : null;
        if (lado) peca(lado[0], lado[1], halfT + .002, halfT + .042, y0 + .01, y0 + head - bw - .01, folha, 'x');
      }
    }
    p = o.e;
  });
  seg(p, b, y0, y1);
  // rodapé cinza-escuro (10 cm) nas duas faces das paredes internas, interrompido nas portas
  if (!ext && (y1 - y0) > .5) {
    const rod = M('#6b6660');
    let q = a;
    [...vaos.filter(o => !o.w), {s: b, e: b}].forEach(o => {
      peca(q, o.s, -halfT - .012, -halfT, y0, y0 + .1, rod, 'x');
      peca(q, o.s, halfT, halfT + .012, y0, y0 + .1, rod, 'x');
      q = o.e;
    });
  }
}
export const D = (s, e, h = 2.1) => ({s, e, h});
export const W = (s, e, sill, h) => ({s, e, sill, h, w: true});
// vão aberto (sem vidro nem batente), ex.: abertura do jardim de inverno na fachada
export const V = (s, e, sill, h) => ({s, e, sill, h, vazio: true});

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
// carro na direção do eixo x (frente para +x), de x1 a x2, centrado em cz
export function carroX(x1, x2, cz, cor = '#9e2b25') {
  const z1 = cz - .88, z2 = cz + .88;
  B(x1, z1, x2, z2, .3, .92, M(cor, {roughness: .3, metalness: .4}), 'n');
  B(x1 + 1.05, z1 + .1, x2 - 1.15, z2 - .1, .92, 1.42, M('#1d2730', {roughness: .1, metalness: .5}));
  [[x1 + .8, z1 + .02], [x1 + .8, z2 - .02], [x2 - .75, z1 + .02], [x2 - .75, z2 - .02]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .22, 18), M('#151515')); w.rotation.x = Math.PI / 2; w.position.set(x, .32, -z); w.castShadow = true; w.name = secao; cur.add(w); });
  B(x2 - .01, z1 + .18, x2 + .01, z1 + .48, .65, .78, '#fff8d0', 'x'); B(x2 - .01, z2 - .48, x2 + .01, z2 - .18, .65, .78, '#fff8d0', 'x');
  B(x1 - .01, z1 + .18, x1 + .01, z1 + .48, .65, .78, '#b3261e', 'x'); B(x1 - .01, z2 - .48, x1 + .01, z2 - .18, .65, .78, '#b3261e', 'x');
}
// carro em qualquer ângulo (graus, na planta: 0 = frente para +x, 90 = frente para os fundos), centro em (cx, cz)
export function carro(cx, cz, ang, cor = '#9e2b25') {
  const antes = cur, n0 = solids.length, g = new THREE.Group();
  cur = g; carroX(-2.25, 2.25, 0, cor); solids.length = n0; cur = antes;
  const a = ang * Math.PI / 180, ux = Math.cos(a), uz = Math.sin(a);
  g.position.set(cx, 0, -cz); g.rotation.y = a; g.name = secao; cur.add(g);
  for (let t = -2.0; t <= 2.01; t += .4) { const x = cx + ux * t, z = cz + uz * t; addSolid(x - .62, z - .62, x + .62, z + .62, 0, 1.4, true); }
}
// árvore frutífera enxertada (porte baixo): 'limao', 'laranja', 'acerola', 'jabuticaba', 'mamao'
export function arvoreFruta(x, z, tipo) {
  const frutas = (cx, cy, cz, r, n, cor, tam) => {
    for (let i = 0; i < n; i++) {
      const th = rnd() * Math.PI * 2, ph = Math.acos(1 - rnd() * 1.4);   // mais frutas nas laterais e embaixo da copa
      const d = r * .97;
      sph(cx + Math.sin(ph) * Math.cos(th) * d, cz + Math.sin(ph) * Math.sin(th) * d, cy - Math.cos(ph) * d * .9, tam, cor);
    }
  };
  cyl(x, z, .55, .004, .025, '#6b4a2e', 20);                                  // coroa de terra/cobertura
  addSolid(x - .12, z - .12, x + .12, z + .12, 0, 1.6, true);
  if (tipo === 'mamao') {
    cyl(x, z, .08, 0, 2.5, '#9a8c6a', 10);
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; const m = sph(x + Math.cos(a) * .42, z + Math.sin(a) * .42, 2.55, .42, k % 2 ? '#4f8f3a' : '#5f9e45', .18); m.rotation.y = -a; }
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; sph(x + Math.cos(a) * .13, z + Math.sin(a) * .13, 2.2 - (k % 2) * .12, .09, k % 3 ? '#7da13c' : '#e0a83a', 1.5); }
    return;
  }
  if (tipo === 'jabuticaba') {
    for (const [dx, dz] of [[-.08, -.06], [.09, -.04], [0, .1], [.12, .1]]) {
      cyl(x + dx, z + dz, .045, 0, 1.35, '#8a7a68', 8);
      for (let y = .35; y < 1.3; y += .09) sph(x + dx + (rnd() - .5) * .1, z + dz + (rnd() - .5) * .1, y, .035, '#24122b');   // frutas no tronco
    }
    sph(x, z, 1.75, .72, '#2f6a32', .85); frutas(x, 1.75, z, .72, 14, '#24122b', .035);
    return;
  }
  const cfg = {
    limao: {tronco: .85, r: .72, y: 1.55, folha: '#3f7d34', fruta: '#c9d84a', n: 22, tam: .045},
    laranja: {tronco: .9, r: .85, y: 1.7, folha: '#3b7531', fruta: '#f08a1c', n: 24, tam: .06},
    acerola: {tronco: .45, r: .55, y: 1.05, folha: '#4a8a3c', fruta: '#d0232a', n: 34, tam: .03},
  }[tipo] || {tronco: .8, r: .7, y: 1.5, folha: '#3f7d34', fruta: '#d0232a', n: 15, tam: .04};
  cyl(x, z, .06, 0, cfg.tronco + .3, '#6b4a2e', 8);
  sph(x, z, cfg.y, cfg.r, cfg.folha, .9);
  if (tipo === 'acerola') { sph(x + .28, z - .1, cfg.y + .3, .42, '#548f42'); frutas(x + .28, cfg.y + .3, z - .1, .42, 14, cfg.fruta, cfg.tam); }
  frutas(x, cfg.y, z, cfg.r, cfg.n, cfg.fruta, cfg.tam);
}
export function luz(x, y, z, intensidade = .35, alcance = 7, cor = '#ffe8c4') {
  const l = new THREE.PointLight(cor, intensidade, alcance, 2); l.position.set(x, y, -z); cur.add(l); return l;
}
export {WALL, WOOD, LWOOD, DARK, WHITE};

// ---------- móveis abertos (sem portas): despensa, depósito e closet
// sistema local: s = ao longo do móvel, d = profundidade (0 = fundo na parede), y = altura.
// frente: '+z' | '-z' | '+x' | '-x' (para onde o móvel abre)
function localizador(x1, z1, x2, z2, frente) {
  const ao = frente === '+z' || frente === '-z';
  const L = ao ? x2 - x1 : z2 - z1, P = ao ? z2 - z1 : x2 - x1;
  const box = (s0, s1, d0, d1, y0, y1, c) => {
    let a, b2, c1, c2;
    if (frente === '+z') { a = x1 + s0; b2 = x1 + s1; c1 = z1 + d0; c2 = z1 + d1; }
    else if (frente === '-z') { a = x1 + s0; b2 = x1 + s1; c1 = z2 - d1; c2 = z2 - d0; }
    else if (frente === '+x') { a = x1 + d0; b2 = x1 + d1; c1 = z1 + s0; c2 = z1 + s1; }
    else { a = x2 - d1; b2 = x2 - d0; c1 = z1 + s0; c2 = z1 + s1; }
    B(a, c1, b2, c2, y0, y1, c, 'x');
  };
  const cil = (s, d, r, y0, y1, c) => {
    const p = frente === '+z' ? [x1 + s, z1 + d] : frente === '-z' ? [x1 + s, z2 - d] : frente === '+x' ? [x1 + d, z1 + s] : [x2 - d, z1 + s];
    cyl(p[0], p[1], r, y0, y1, c, 12);
  };
  return {L, P, box, cil};
}
const sorteio = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };

// despensa aberta: gavetas embaixo e prateleiras com mantimentos (potes, latas, caixas, garrafas)
export function despensaAberta(x1, z1, x2, z2, b, frente, h = 2.2) {
  const {L, P, box, cil} = localizador(x1, z1, x2, z2, frente), MAD = '#c9a77c', LAT = '#b48f63';
  addSolid(x1, z1, x2, z2, b, b + h, true);
  box(0, L, 0, .02, b, b + h, '#e8e1d4');                                     // fundo
  box(0, .03, 0, P, b, b + h, LAT); box(L - .03, L, 0, P, b, b + h, LAT);      // laterais
  // gavetas (2 fileiras) até 0,8 m
  const nG = Math.max(1, Math.round(L / .6));
  for (let i = 0; i < nG; i++) for (let r = 0; r < 2; r++) {
    const s0 = .03 + i * (L - .06) / nG, s1 = .03 + (i + 1) * (L - .06) / nG, y0 = b + .08 + r * .36;
    box(s0 + .008, s1 - .008, P - .02, P, y0, y0 + .34, MAD); box((s0 + s1) / 2 - .08, (s0 + s1) / 2 + .08, P, P + .015, y0 + .27, y0 + .29, '#2b2b2d');
  }
  box(.03, L - .03, 0, P, b, b + .08, '#3a3a3c');                              // rodapé
  // prateleiras abertas
  const niveis = [.82, 1.2, 1.58, 1.96, h - .03];
  niveis.forEach(y => box(.03, L - .03, 0, P, b + y, b + y + .025, MAD));
  let k = 0;
  niveis.slice(0, -1).forEach((y, n) => {
    const y0 = b + y + .025;
    for (let s = .1; s < L - .12; k++) {
      const t = Math.floor(sorteio(k + n * 17) * 4), d = P * .5;
      if (t === 0) { const c = ['#e9d9a6', '#c9452f', '#7a5a3a', '#f0efe8'][k % 4]; cil(s + .05, d, .05, y0, y0 + .15, M('#dfe8ea', {transparent: true, opacity: .55})); cil(s + .05, d, .045, y0, y0 + .11, c); cil(s + .05, d, .052, y0 + .15, y0 + .17, '#b02a2a'); s += .13; }
      else if (t === 1) { const c = ['#c62f2f', '#2f7a3b', '#d9a441', '#3a5fa8'][k % 4]; for (let j = 0; j < 3; j++) cil(s + .04 + j * .085, d, .038, y0, y0 + .11, c); s += .28; }
      else if (t === 2) { const c = ['#e2b33c', '#d4542f', '#5c8fc9', '#f2e6c8', '#8d5a3b'][k % 5], hh = .18 + sorteio(k) * .12; box(s, s + .16, d - .08, d + .08, y0, y0 + hh, c); s += .19; }
      else { const c = ['#2f5d2a', '#a3301f', '#d8c15a'][k % 3]; cil(s + .035, d, .035, y0, y0 + .24, c); cil(s + .035, d, .015, y0 + .24, y0 + .3, c); s += .1; }
    }
  });
}

// depósito: estante de aço aberta com caixas, latas de tinta e ferramentas
export function estanteDeposito(x1, z1, x2, z2, b, frente, h = 2.0) {
  const {L, P, box, cil} = localizador(x1, z1, x2, z2, frente), ACO = M('#8e949a', {metalness: .5, roughness: .45});
  addSolid(x1, z1, x2, z2, b, b + h, true);
  [[0, .035], [L - .035, L]].forEach(([s0, s1]) => { box(s0, s1, 0, .035, b, b + h, ACO); box(s0, s1, P - .035, P, b, b + h, ACO); });
  const niveis = [.12, .62, 1.12, 1.62, h - .03];
  niveis.forEach(y => box(0, L, 0, P, b + y, b + y + .02, ACO));
  let k = 3;
  niveis.slice(0, -1).forEach((y, n) => {
    const y0 = b + y + .02;
    for (let s = .06; s < L - .2; k++) {
      const t = Math.floor(sorteio(k * 3 + n) * 3);
      if (t === 0) { const w = .3 + sorteio(k) * .15, hh = .22 + sorteio(k + 9) * .18; box(s, s + w, .04, P - .04, y0, y0 + hh, ['#b88c5a', '#a87d4e', '#c79c69'][k % 3]); box(s, s + w, P - .04, P - .035, y0 + hh * .45, y0 + hh * .55, '#d9cfa8'); s += w + .05; }
      else if (t === 1) { cil(s + .1, P / 2, .1, y0, y0 + .2, '#d7d9db'); cil(s + .1, P / 2, .101, y0 + .06, y0 + .14, ['#3a6fb0', '#c9452f', '#e9e4d6'][k % 3]); s += .25; }
      else { box(s, s + .38, .08, P - .1, y0, y0 + .16, '#c0392b'); box(s + .12, s + .26, P / 2 - .02, P / 2 + .02, y0 + .16, y0 + .21, '#222'); s += .45; }
    }
  });
}

// closet aberto (estilo estrutura metálica preta + madeira): cabideiros com roupas, nichos com roupas dobradas, gavetas e sapatos
export function closetAberto(x1, z1, x2, z2, b, frente, h = 2.25) {
  const {L, P, box} = localizador(x1, z1, x2, z2, frente), PRETO = M('#1d1d1f', {metalness: .4, roughness: .5}), MAD = '#a37a52';
  addSolid(x1, z1, x2, z2, b, b + h, true);
  const larg = [.38, .24, .38].map(f => f * L / 1.0), cortes = [0, larg[0], larg[0] + larg[1], L];
  cortes.forEach(s => { const a = Math.max(0, Math.min(L - .04, s - .02)); box(a, a + .04, .02, .06, b, b + h, PRETO); box(a, a + .04, P - .06, P - .02, b, b + h, PRETO); });
  const roupas = ['#f1eee8', '#6b6f75', '#c9a593', '#2d3542', '#9b5a3c', '#d8d4cc', '#3c3f44', '#b7c4cf', '#7c3d33', '#e9e2d0'];
  const xadrez = ['#c98a3a', '#7d5b3c', '#2f3238', '#a9a39a', '#5a6b7c', '#8d3a32'];
  for (let m = 0; m < 3; m++) {
    const s0 = cortes[m] + .03, s1 = cortes[m + 1] - .03;
    box(s0, s1, 0, P, b + h - .04, b + h - .01, MAD);                       // tampo
    box(s0, s1, 0, P, b + .06, b + .085, MAD);                              // base
    if (m === 1) {                                                         // nichos com roupas dobradas, chapéu e bolsas
      [.5, .9, 1.3, 1.7].forEach((y, i) => {
        box(s0, s1, 0, P, b + y, b + y + .025, MAD);
        for (let j = 0; j < 3; j++) box(s0 + .04 + j * (s1 - s0 - .08) / 3, s0 + .04 + (j + .85) * (s1 - s0 - .08) / 3, P * .25, P * .8, b + y + .025, b + y + .1 + (j % 2) * .04, roupas[(i * 3 + j) % roupas.length]);
      });
      box(s0 + .05, s0 + .22, P * .3, P * .7, b + .085, b + .33, '#d9ccb5'); box(s1 - .2, s1 - .05, P * .3, P * .7, b + .085, b + .3, '#3a3a3c');
      continue;
    }
    // cabideiro e roupas penduradas
    const yb = b + 1.92, longo = m === 2;
    box(s0, s1, P / 2 - .012, P / 2 + .012, yb, yb + .025, PRETO);
    for (let s = s0 + .05, i = 0; s < s1 - .05; s += .065, i++) {
      const cor = longo ? xadrez[(i * 5 + 2) % xadrez.length] : roupas[(i * 7 + m) % roupas.length], comp = longo ? .95 + (i % 3) * .05 : .62 + (i % 4) * .06;
      box(s, s + .03, P * .15, P * .85, yb - comp, yb - .03, cor);
      if (longo && i % 2) box(s + .006, s + .024, P * .15 - .004, P * .85 + .004, yb - comp * .7, yb - comp * .68, '#3b2b22');   // listras do xadrez
    }
    // gavetas abaixo
    const yg = longo ? b + .5 : b + .62;
    box(s0, s1, 0, P, yg + .4, yg + .425, MAD);
    [0, 1].forEach(r => { box(s0 + .01, s1 - .01, P - .03, P, yg + r * .2, yg + r * .2 + .18, MAD); box((s0 + s1) / 2 - .1, (s0 + s1) / 2 + .1, P, P + .012, yg + r * .2 + .15, yg + r * .2 + .165, '#1d1d1f'); });
    // embaixo: caixas (esquerda) ou sapatos (direita)
    if (!longo) { box(s0 + .05, s0 + .32, P * .2, P * .8, b + .085, b + .23, '#6f6a66'); box(s0 + .36, s0 + .6, P * .2, P * .8, b + .085, b + .2, '#9a948d'); box(s0 + .1, s0 + .37, P * .25, P * .75, b + .23, b + .36, '#8b857f'); }
    else for (let s = s0 + .06, i = 0; s < s1 - .14; s += .17, i++) { const c = ['#6b4a35', '#4a4f55', '#c8b9a2', '#8d6a4f'][i % 4]; box(s, s + .065, P * .3, P * .85, b + .085, b + .16, c); box(s + .075, s + .14, P * .3, P * .85, b + .085, b + .16, c); }
  }
}

// coqueiro: tronco fino levemente curvado, anéis, copa com folhas (palmas) arqueadas e cocos
export function coqueiro(x, z, h = 6, inclina = .5, dir = 0, sem = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, -z); g.rotation.y = dir; g.name = secao; cur.add(g);
  const TRONCO = M('#8a7356', {roughness: .95}), ANEL = M('#6f5c44', {roughness: .95});
  const pt = t => [inclina * t * t, h * t];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pt(i / n), [bx, by] = pt((i + 1) / n), L = Math.hypot(bx - ax, by - ay);
    const r1 = .17 - .06 * (i / n), r2 = .17 - .06 * ((i + 1) / n);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, L, 10), TRONCO);
    m.position.set((ax + bx) / 2, (ay + by) / 2, 0); m.rotation.z = -Math.atan2(bx - ax, by - ay); m.castShadow = m.receiveShadow = true; g.add(m);
    const a = new THREE.Mesh(new THREE.CylinderGeometry(r2 + .012, r2 + .012, .04, 10), ANEL); a.position.set(bx, by, 0); a.rotation.z = m.rotation.z; g.add(a);
  }
  const [tx, ty] = pt(1);
  const FOLHA = [M('#3f7a2e', {roughness: .8, side: THREE.DoubleSide}), M('#4f8c36', {roughness: .8, side: THREE.DoubleSide})];
  const nF = 11;
  for (let k = 0; k < nF; k++) {
    const fr = new THREE.Group(); fr.position.set(tx, ty, 0);
    fr.rotation.y = k * (Math.PI * 2 / nF) + Math.sin(k * 3.7 + sem) * .25; g.add(fr);
    let px = 0, py = 0, ang = .55 + Math.sin(k * 1.9 + sem) * .2;           // começa subindo e vai caindo
    const segs = 7, len = .42 + (k % 3) * .04;
    for (let s = 0; s < segs; s++) {
      const w = .62 * Math.sin(Math.PI * (s + .6) / (segs + .4)) + .08;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, .015, w), FOLHA[(k + s) % 2]);
      m.position.set(px + Math.cos(ang) * len / 2, py + Math.sin(ang) * len / 2, 0); m.rotation.z = ang; m.castShadow = true; fr.add(m);
      px += Math.cos(ang) * len; py += Math.sin(ang) * len; ang -= .26;
    }
  }
  for (let c = 0; c < 6; c++) { const a = c * 1.05 + sem, s = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), M(c % 2 ? '#6b5a2a' : '#7c6a32')); s.position.set(tx + Math.cos(a) * .16, ty - .18 - (c % 2) * .08, Math.sin(a) * .16); s.castShadow = true; g.add(s); }
  addSolid(x - .2, z - .2, x + .2, z + .2, 0, 3, true);
}
