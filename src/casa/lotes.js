// Marcação ilustrativa dos lotes vizinhos (como no mapa do loteamento): contorno, cor, número, área e medidas.
// Não muda nada no lote 13 nem na casa: são só pinturas finas no chão, que o botão "Lotes" liga e desliga.
import * as THREE from 'three';
import {M} from '../materiais.js';

// geometria (planta: x da esquerda p/ direita, z da rua da frente p/ os fundos)
export const RUA_FUNDOS = {C: [-8.8, 43.06], R: 19};
const u = [0.8322918, -0.5543378], n = [0.5543378, 0.8322918];      // direção do fundo do lote 11 e direção das faixas 9–11
const P0 = [4.7, 29.7], E = [10, 26.17], D = [25.2309, 16.0256], C12 = [24.034, 0.632];
const T = [7.0135, 32.5276];                                          // fim da curva da rua dos fundos (dali ela segue reta)
const add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];
const arco = (a1, a2, passos = 6) => Array.from({length: passos + 1}, (_, i) => { const a = a1 + (a2 - a1) * i / passos; return [RUA_FUNDOS.C[0] + RUA_FUNDOS.R * Math.cos(a), RUA_FUNDOS.C[1] + RUA_FUNDOS.R * Math.sin(a)]; });
const naReta = base => { const w = [base[0] - T[0], base[1] - T[1]], s = w[0] * u[0] + w[1] * u[1]; return add(base, u, -s); };
const Q1 = naReta(add(D, n, 6.4)), Q2 = naReta(add(D, n, 12.8)), Q3 = naReta(add(D, n, 19.2));

export const LOTES = [
  {num: '12', area: '313,71', cor: '#f1b3e3', pts: [[10, 0], [22, 0], C12, D, E],
    medidas: [[[10, 0], [22, 0], '12,00'], [[22, 0], C12, '2,13'], [C12, D, '15,44'], [D, E, '18,30']]},
  {num: '11', area: '160,00', cor: '#bfe5b5', pts: [P0, D, add(D, n, 6.4), Q1, ...arco(-0.5876, -0.78).slice(0, -1)],
    medidas: [[add(D, n, 6.4), D, '6,40'], [Q1, add(D, n, 6.4), '25,00'], [P0, Q1, '6,50']]},
  {num: '10', area: '160,00', cor: '#f7c7a0', pts: [Q1, add(D, n, 6.4), add(D, n, 12.8), Q2],
    medidas: [[add(D, n, 12.8), add(D, n, 6.4), '6,40'], [Q2, add(D, n, 12.8), '25,00'], [Q1, Q2, '6,40']]},
  {num: '09', area: '160,00', cor: '#bcd2ee', pts: [Q2, add(D, n, 12.8), add(D, n, 19.2), Q3],
    medidas: [[add(D, n, 19.2), add(D, n, 12.8), '6,40'], [Q3, add(D, n, 19.2), '25,00'], [Q2, Q3, '6,40']]},
  // do outro lado da Rua Flor de Liz: 01 a 08, 6,00 × 25,00
  ...['#fbefb3', '#d7c4ef', '#e5f3a3', '#f2c2c2', '#f6a98b', '#a8cbee', '#bde8c7', '#d8b898'].map((cor, i) => {
    const x2 = 20 - 6 * i, x1 = x2 - 6;
    return {num: String(i + 1).padStart(2, '0'), area: '150,00', cor, pts: [[x1, -11], [x2, -11], [x2, -36], [x1, -36]],
      medidas: [[[x1, -11], [x2, -11], '6,00'], ...(i === 0 ? [[[x2, -11], [x2, -36], '25,00']] : []), [[x1, -36], [x1, -11], '25,00']]};
  }),
];
// lote 13 (o seu): só as medidas do mapa, sem pintar o terreno
const LOTE13 = {medidas: [[[0, 0], [10, 0], '10,00'], [[0, 26.23], [0, 0], '26,23'], [E, [10, 0], '26,17'], [P0, [0, 26.23], '5,55'], [E, P0, '6,79']]};

// ---------- desenho
function textura(linhas, w, h) {
  if (typeof document === 'undefined') return null;                  // testes / exportação no Node: sem texto
  const cv = document.createElement('canvas'), esc = 128; cv.width = Math.round(w * esc); cv.height = Math.round(h * esc);
  const g = cv.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  const tot = linhas.reduce((s, l) => s + l.tam, 0);
  let y = (cv.height - tot * esc) / 2;
  linhas.forEach(l => {
    g.font = `${l.peso || 700} ${Math.round(l.tam * esc * .82)}px Inter, system-ui, sans-serif`;
    if (l.contorno) { g.lineWidth = l.tam * esc * .12; g.strokeStyle = l.contorno; g.strokeText(l.t, cv.width / 2, y + l.tam * esc / 2, cv.width * .96); }
    g.fillStyle = l.cor || '#1f2328'; g.fillText(l.t, cv.width / 2, y + l.tam * esc / 2, cv.width * .96); y += l.tam * esc;
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function placa(grupo, linhas, x, z, ang, w, h, y = .05) {
  const map = textura(linhas, w, h); if (!map) return;
  if (ang > Math.PI / 2) ang -= Math.PI; if (ang <= -Math.PI / 2) ang += Math.PI;   // nunca de cabeça para baixo
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false}));
  m.rotation.set(-Math.PI / 2, 0, ang); m.position.set(x, y, -z); m.renderOrder = 3; m.name = 'Lotes vizinhos'; grupo.add(m);
}
function poligono(pts, mat, y) {
  const sh = new THREE.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; m.name = 'Lotes vizinhos'; return m;
}
function linha(grupo, a, b, mat, y = .045, larg = .08) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  const m = new THREE.Mesh(new THREE.BoxGeometry(L, .015, larg), mat);
  m.position.set((a[0] + b[0]) / 2, y, -(a[1] + b[1]) / 2); m.rotation.y = Math.atan2(dz, dx); m.name = 'Lotes vizinhos'; grupo.add(m);
}
const centro = pts => { let a = 0, cx = 0, cz = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], c = p[0] * q[1] - q[0] * p[1]; a += c; cx += (p[0] + q[0]) * c; cz += (p[1] + q[1]) * c; }); return [cx / (3 * a), cz / (3 * a)]; };
function medida(grupo, a, b, txt, dentro) {
  // número da medida no meio do lado, um pouco para dentro do lote
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  let nx = -dz / L, nz = dx / L; if ((dentro[0] - mx) * nx + (dentro[1] - mz) * nz < 0) { nx = -nx; nz = -nz; }
  placa(grupo, [{t: txt, tam: .5, peso: 600, cor: '#2b2f34'}], mx + nx * .45, mz + nz * .45, Math.atan2(dz, dx), Math.min(2.2, Math.max(1.4, L * .5)), .55);
}

export function construirLotes(grupo) {
  const g = new THREE.Group(); g.name = 'Lotes vizinhos'; grupo.add(g);
  const contorno = M('#3c4046', {roughness: .9});
  LOTES.forEach(l => {
    const mat = new THREE.MeshStandardMaterial({color: l.cor, roughness: 1, transparent: true, opacity: .55, depthWrite: false});
    g.add(poligono(l.pts, mat, .02));
    l.pts.forEach((p, i) => linha(g, p, l.pts[(i + 1) % l.pts.length], contorno));
    const c = centro(l.pts), a = Math.atan2(l.pts[1][1] - l.pts[0][1], l.pts[1][0] - l.pts[0][0]);
    const vertical = l.num.length === 2 && +l.num <= 8;                // lotes 01–08: texto ao longo da profundidade
    placa(g, [{t: l.num, tam: 1.5, cor: '#1f2328'}, {t: l.area + ' m²', tam: .8, peso: 600, cor: '#2b2f34'}], c[0], c[1], vertical ? Math.PI / 2 : a, 5.2, 2.5, .055);
    l.medidas.forEach(([p, q, t]) => medida(g, p, q, t, c));
  });
  // lote 13: medidas e identificação na calçada, sem tocar no terreno
  LOTE13.medidas.forEach(([p, q, t]) => medida(g, p, q, t, [5, 13]));
  placa(g, [{t: 'LOTE 13 · QUADRA 02 · 280,34 m²', tam: .6, cor: '#1f2328'}], 5, -.75, 0, 7.5, .75, .06);
  // nomes das ruas e áreas
  placa(g, [{t: 'RUA FLOR DE LIZ BRANCAS', tam: .9, cor: '#f3f1ea'}], -6, -5.5, 0, 12, 1.1, .03);
  placa(g, [{t: 'RUA FLOR DE LIZ BRANCAS', tam: .9, cor: '#f3f1ea'}], 14, -5.5, 0, 12, 1.1, .03);
  { const p = add(add(T, n, 12), u, -4.5); placa(g, [{t: 'RUA DOS GIRASSÓIS BRANCOS', tam: .9, cor: '#f3f1ea'}], p[0], p[1], Math.atan2(n[1], n[0]), 13, 1.1, .03); }
  placa(g, [{t: 'SISTEMA DE LAZER', tam: 1.1, cor: '#ffffff', contorno: 'rgba(30,40,30,.55)'}], -7.5, 12, Math.PI / 2, 10, 1.4, .06);
  placa(g, [{t: 'ÁREA VERDE', tam: 1.1, cor: '#ffffff', contorno: 'rgba(30,40,30,.55)'}], 33, 10, Math.PI / 2, 8, 1.4, .06);
  return g;
}
