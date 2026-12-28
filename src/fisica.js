// Física do passeio: colisão com paredes/móveis e altura do chão (para subir a escada).
// Dois modos:
//  - FisicaCaixas: usa as caixas de colisão do modelo interno (rápido e preciso).
//  - FisicaMalha: usa raios contra qualquer malha 3D (para o modelo exportado do SketchUp).
import * as THREE from 'three';

export const RAIO = 0.24;     // "largura" da pessoa
export const OLHOS = 1.62;    // altura dos olhos
export const DEGRAU = 0.45;   // maior degrau que dá para subir andando

export class FisicaCaixas {
  constructor(solids) { this.solids = solids; }
  bate(x, z, pe) {
    for (const s of this.solids) {
      const lim = s.ns ? pe + .05 : pe + DEGRAU;
      if (s.y1 <= lim || s.y0 >= pe + 1.75) continue;
      const nx = Math.max(s.x1, Math.min(x, s.x2)), nz = Math.max(s.z1, Math.min(z, s.z2));
      if ((x - nx) ** 2 + (z - nz) ** 2 < RAIO * RAIO) return true;
    }
    return false;
  }
  chao(x, z, pe) {
    let g = 0;
    for (const s of this.solids) {
      if (s.ns || s.y1 > pe + DEGRAU + .01 || s.y1 <= g) continue;
      if (x >= s.x1 - .012 && x <= s.x2 + .012 && z >= s.z1 - .012 && z <= s.z2 + .012) g = s.y1;
    }
    return g;
  }
}

export class FisicaMalha {
  constructor(objeto) {
    this.alvos = []; objeto.traverse(o => { if (o.isMesh) this.alvos.push(o); });
    this.ray = new THREE.Raycaster();
    this.dirs = Array.from({length: 8}, (_, i) => new THREE.Vector3(Math.cos(i * Math.PI / 4), 0, Math.sin(i * Math.PI / 4)));
    this.o = new THREE.Vector3(); this.down = new THREE.Vector3(0, -1, 0);
  }
  bate(x, z, pe) {
    for (const h of [DEGRAU + .1, 1.0, 1.6]) {
      this.o.set(x, pe + h, -z);
      for (const d of this.dirs) {
        this.ray.set(this.o, d); this.ray.far = RAIO;
        if (this.ray.intersectObjects(this.alvos, false).length) return true;
      }
    }
    return false;
  }
  chao(x, z, pe) {
    this.o.set(x, pe + DEGRAU + .05, -z); this.ray.set(this.o, this.down); this.ray.far = 50;
    const hit = this.ray.intersectObjects(this.alvos, false)[0];
    return hit ? hit.point.y : 0;
  }
}

// Move a pessoa de (P.x, P.z) por (dx, dz) escorregando nas paredes; aplica gravidade.
export function mover(P, dx, dz, dt, fis) {
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .08) || 1;
  for (let i = 0; i < n; i++) {
    if (!fis.bate(P.x + dx / n, P.z, P.pe)) P.x += dx / n;
    if (!fis.bate(P.x, P.z + dz / n, P.pe)) P.z += dz / n;
    const g = fis.chao(P.x, P.z, P.pe); if (g > P.pe) { P.pe = g; P.vy = 0; }
  }
  const g = fis.chao(P.x, P.z, P.pe);
  if (P.pe > g) { P.vy -= 12 * dt; P.pe = Math.max(g, P.pe + P.vy * dt); if (P.pe === g) P.vy = 0; } else P.vy = 0;
}
