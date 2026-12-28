// Materiais e texturas.
// Cada textura nasce desenhada em canvas. Se existir um arquivo texturas/<nome>.png no repositório
// (por exemplo, gerado com o Gemini por tools/gemini_texturas.py), ele substitui o desenho automaticamente.
import * as THREE from 'three';

const temDOM = typeof document !== 'undefined';
export const CORES = {
  WALL: '#f3f1ec', EXT: '#cdbfac', CREAM: '#eee6d8', CREAM2: '#f6f1e8',
  WOOD: '#8f6540', LWOOD: '#c9a77d', DARK: '#2b2b2d', WHITE: '#f6f6f4',
};

const cache = {};
export function M(c, o = {}) {
  const k = c + JSON.stringify(o);
  if (!cache[k]) cache[k] = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: 0.82, metalness: 0}, o));
  return cache[k];
}

// tamanho = metros cobertos por uma repetição da textura (usado nos UVs)
export const TAMANHO_TEXTURA = {piso: 1.2, grama: 1.5, concreto: 1.5, asfalto: 3, deck: 1.2, cobogo: .5, reboco: 2, pedra: 1.6, seixos: .9, ferro: 1};

function noise(g, s, base, v, n = 4000) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { const a = Math.random() * v; g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${a})`; g.fillRect(Math.random() * s, Math.random() * s, 2, 2); }
}
export const texturas = {};
function tex(nome, draw, size = 256) {
  if (!temDOM) return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  draw(cv.getContext('2d'), size);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texturas[nome] = t;
  // substituição por arquivo do repositório (silenciosa se não existir)
  const img = new Image();
  img.onload = () => { t.image = img; t.needsUpdate = true; };
  img.src = `texturas/${nome}.png`;
  return t;
}

const tPiso = tex('piso', (g, s) => { noise(g, s, '#e7dfd2', .05, 1500); g.strokeStyle = '#c9bfae'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * s / 2, 0); g.lineTo(i * s / 2, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 2); g.lineTo(s, i * s / 2); g.stroke(); } });
const tGrama = tex('grama', (g, s) => noise(g, s, '#6c9a4b', .18, 9000));
const tConcreto = tex('concreto', (g, s) => noise(g, s, '#b9b6af', .12, 6000));
const tAsfalto = tex('asfalto', (g, s) => noise(g, s, '#4a4b4e', .15, 8000));
const tDeck = tex('deck', (g, s) => { g.fillStyle = '#a3774d'; g.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#9a6f46' : '#ad8256'; g.fillRect(0, i * s / 8, s, s / 8 - 3); } });
const tCobogo = tex('cobogo', (g, s) => { g.fillStyle = '#e9e4da'; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'destination-out'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 64 + 32, y * 64 + 32, 22, 0, 7); g.fill(); } });
const tReboco = tex('reboco', (g, s) => noise(g, s, '#cdbfac', .06, 7000));
const tPedra = tex('pedra', (g, s) => {
  g.fillStyle = '#9c9284'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * s, y = Math.random() * s, w = 34 + Math.random() * 70, h = 22 + Math.random() * 40, c = 196 + Math.random() * 44 | 0;
    g.fillStyle = `rgb(${c},${c - 6},${c - 20})`; g.beginPath();
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, px = x + Math.cos(a) * w / 2 * (.7 + Math.random() * .3), py = y + Math.sin(a) * h / 2 * (.7 + Math.random() * .3); k ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); g.fill(); g.strokeStyle = 'rgba(85,75,62,.55)'; g.lineWidth = 2.5; g.stroke();
  }
}, 512);
const tSeixos = tex('seixos', (g, s) => { g.fillStyle = '#26272a'; g.fillRect(0, 0, s, s); for (let i = 0; i < 1100; i++) { const c = 38 + Math.random() * 80 | 0; g.fillStyle = `rgb(${c},${c},${c + 5})`; g.beginPath(); g.ellipse(Math.random() * s, Math.random() * s, 3 + Math.random() * 6, 2 + Math.random() * 4, Math.random() * 3, 0, 7); g.fill(); } });
const tFerro = tex('ferro', (g, s) => {
  g.clearRect(0, 0, s, s); g.strokeStyle = '#141414'; g.lineCap = 'round';
  g.lineWidth = 8; g.strokeRect(4, 4, s - 8, s - 8);
  g.lineWidth = 6; const cx = s / 2;
  g.beginPath(); g.moveTo(cx, 8); g.lineTo(cx, s - 8); g.stroke();
  for (const sx of [1, -1]) {
    const ax = cx + sx * s * .2;
    g.beginPath(); g.arc(ax, s * .3, s * .15, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(ax, s * .7, s * .15, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(ax + sx * 6, s * .3 + 4, s * .07, Math.PI * .2, Math.PI * 1.7); g.stroke();
    g.beginPath(); g.arc(ax - sx * 6, s * .7 - 4, s * .07, Math.PI * 1.2, Math.PI * 2.7); g.stroke();
    g.beginPath(); g.moveTo(ax, s * .45); g.quadraticCurveTo(ax + sx * s * .18, s * .5, ax, s * .55); g.stroke();
  }
});
export const tQueda = tex('agua', (g, s) => { for (let y = 0; y < s; y += 8) { g.fillStyle = y % 16 ? 'rgba(220,240,255,.95)' : 'rgba(150,200,230,.8)'; g.fillRect(0, y, s, 8); } }, 64);

const std = p => new THREE.MeshStandardMaterial(p);
export const MAT = {
  vidro: std({color: '#a9d3ea', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false}),
  piso: std({map: tPiso, color: tPiso ? '#ffffff' : '#e7dfd2', roughness: .45}),
  grama: std({map: tGrama, color: tGrama ? '#ffffff' : '#6c9a4b', roughness: 1}),
  concreto: std({map: tConcreto, color: tConcreto ? '#ffffff' : '#b9b6af', roughness: .95}),
  asfalto: std({map: tAsfalto, color: tAsfalto ? '#ffffff' : '#4a4b4e', roughness: 1}),
  deck: std({map: tDeck, color: tDeck ? '#ffffff' : '#a3774d', roughness: .8}),
  cobogo: std({map: tCobogo, color: tCobogo ? '#ffffff' : '#e9e4da', transparent: true, alphaTest: .5, side: THREE.DoubleSide}),
  reboco: std({map: tReboco, color: tReboco ? '#ffffff' : '#cdbfac', roughness: .95}),
  pedra: std({map: tPedra, color: tPedra ? '#ffffff' : '#c9bca8', roughness: .9}),
  seixos: std({map: tSeixos, color: tSeixos ? '#ffffff' : '#3a3b3e', roughness: .7}),
  ferro: std({map: tFerro, color: tFerro ? '#ffffff' : '#151515', transparent: true, alphaTest: .5, side: THREE.DoubleSide, metalness: .4, roughness: .5}),
  queda: std({map: tQueda, color: '#ffffff', transparent: true, opacity: .85, roughness: .05, emissive: '#4a7d96', emissiveIntensity: .35}),
  agua: std({color: '#5fa6c2', transparent: true, opacity: .8, roughness: .05, metalness: .2, emissive: '#1d4d63', emissiveIntensity: .3}),
  led: std({color: '#ffffff', emissive: '#fff1d2', emissiveIntensity: 1.3}),
  arandela: std({color: '#a07b4f', metalness: .6, roughness: .35, emissive: '#ffcf8a', emissiveIntensity: .55}),
};
