// Exporta o modelo interno ATUAL da casa (src/casa/*) para modelo/gerado/casa.obj + casa.mtl,
// para o Blender renderizar (tools/blender_render.py). Roda no Node com o three do npm:
//   npm install && node tools/exportar_obj.mjs
import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {construirCasa} from '../src/casa/index.js';
import {MAT, TAMANHO_TEXTURA} from '../src/materiais.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAIDA = path.join(RAIZ, 'modelo', 'gerado');
fs.mkdirSync(SAIDA, {recursive: true});

const {grupos} = construirCasa();
const TEXTURAS = ['piso', 'grama', 'concreto', 'asfalto', 'deck', 'cobogo', 'reboco', 'pedra', 'seixos', 'ferro'];
const nomeMat = new Map(Object.entries(MAT).map(([k, m]) => [m, k]));

// caminho da textura: a do Gemini (texturas/) tem prioridade sobre a padrão (modelo/texturas/)
function caminhoTextura(nome) {
  for (const p of [path.join(RAIZ, 'texturas', nome + '.png'), path.join(RAIZ, 'modelo', 'texturas', nome + '.png')])
    if (fs.existsSync(p)) return path.relative(SAIDA, p).split(path.sep).join('/');
  return null;
}

const mats = new Map();   // nome -> {kd, d, tex, ke}
function registrar(m) {
  let nome = nomeMat.get(m);
  const transp = m.transparent && !m.alphaTest ? (m.opacity ?? 1) : 1;
  if (!nome) {
    nome = 'cor_' + m.color.getHexString() + (m.metalness > .3 ? '_metal' : '') + (transp < 1 ? '_transp' : '');
  }
  if (!mats.has(nome)) {
    const tex = TEXTURAS.includes(nome) ? caminhoTextura(nome) : null;
    const ke = m.emissive && m.emissiveIntensity > .5 ? m.emissive : null;
    mats.set(nome, {kd: m.color, d: transp, tex, ke, tile: TAMANHO_TEXTURA[nome] || 1});
  }
  return nome;
}

const limpa = s => (s || 'Geral').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
const linhas = ['# Casa Jardim das Flores - gerado por tools/exportar_obj.mjs', 'mtllib casa.mtl'];
let nv = 0, nvt = 0, nObj = 0;
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();

for (const g of Object.values(grupos)) {
  g.updateMatrixWorld(true);
  const prefixo = limpa(g.name);
  g.traverse(o => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const geo = o.geometry, pos = geo.attributes.position, idx = geo.index;
    const total = idx ? idx.count : pos.count;
    const blocos = geo.groups && geo.groups.length ? geo.groups : [{start: 0, count: total, materialIndex: 0}];
    linhas.push(`o ${prefixo}__${limpa(o.name)}__${++nObj}`);
    const base = nv;
    for (let i = 0; i < pos.count; i++) {
      a.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      linhas.push(`v ${a.x.toFixed(4)} ${a.y.toFixed(4)} ${a.z.toFixed(4)}`);
    }
    nv += pos.count;
    for (const bl of blocos) {
      const m = Array.isArray(o.material) ? o.material[bl.materialIndex] : o.material;
      if (!m) continue;
      const nome = registrar(m), info = mats.get(nome);
      linhas.push(`usemtl ${nome}`);
      const fim = Math.min(bl.start + bl.count, total);
      for (let k = bl.start; k + 2 < fim + 0; k += 3) {
        const ia = idx ? idx.getX(k) : k, ib = idx ? idx.getX(k + 1) : k + 1, ic = idx ? idx.getX(k + 2) : k + 2;
        if (info.tex) {
          // UV projetado no plano dominante, em metros / tamanho da textura (igual ao site)
          a.fromBufferAttribute(pos, ia).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(pos, ib).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(pos, ic).applyMatrix4(o.matrixWorld);
          const n = e1.subVectors(b, a).cross(e2.subVectors(c, a)), ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
          for (const p of [a, b, c]) {
            const [u, v] = ay >= ax && ay >= az ? [p.x, -p.z] : ax >= az ? [-p.z, p.y] : [p.x, p.y];
            linhas.push(`vt ${(u / info.tile).toFixed(4)} ${(v / info.tile).toFixed(4)}`);
          }
          linhas.push(`f ${base + ia + 1}/${nvt + 1} ${base + ib + 1}/${nvt + 2} ${base + ic + 1}/${nvt + 3}`);
          nvt += 3;
        } else linhas.push(`f ${base + ia + 1} ${base + ib + 1} ${base + ic + 1}`);
      }
    }
  });
}
fs.writeFileSync(path.join(SAIDA, 'casa.obj'), linhas.join('\n') + '\n');

const mtl = ['# materiais da casa'];
for (const [nome, m] of mats) {
  mtl.push(`newmtl ${nome}`, `Kd ${m.kd.r.toFixed(4)} ${m.kd.g.toFixed(4)} ${m.kd.b.toFixed(4)}`, `d ${m.d.toFixed(3)}`);
  if (m.ke) mtl.push(`Ke ${m.ke.r.toFixed(3)} ${m.ke.g.toFixed(3)} ${m.ke.b.toFixed(3)}`);
  if (m.tex) mtl.push(`map_Kd ${m.tex}`);
  mtl.push('');
}
fs.writeFileSync(path.join(SAIDA, 'casa.mtl'), mtl.join('\n'));
console.log(`Exportado: ${nObj} objetos, ${nv} vértices, ${mats.size} materiais -> modelo/gerado/casa.obj`);
