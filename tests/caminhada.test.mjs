// Garante que a casa continua "andável": da rua até a porta, subir a escada e chegar aos cômodos.
// Rode com: npm test   (roda também no GitHub Actions a cada push)
import test from 'node:test';
import assert from 'node:assert/strict';
import {construirCasa} from '../src/casa/index.js';
import {FisicaCaixas, mover} from '../src/fisica.js';
import {U} from '../src/config.js';

const {solids} = construirCasa();
const fis = new FisicaCaixas(solids);

function andarAte(P, tx, tz) {
  for (let k = 0; k < 4000; k++) {
    const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
    if (d < .03) return true;
    const st = Math.min(.03, d), x0 = P.x, z0 = P.z;
    mover(P, dx / d * st, dz / d * st, 1 / 60, fis);
    if (Math.hypot(P.x - x0, P.z - z0) < 1e-4) return false;
  }
  return false;
}
function rota(nome, inicio, pontos) {
  test(nome, () => {
    const P = {x: inicio[0], z: inicio[1], pe: inicio[2] || 0, vy: 0};
    for (const [x, z, alturaEsperada] of pontos) {
      assert.ok(andarAte(P, x, z), `${nome}: ficou preso em (${P.x.toFixed(2)}, ${P.z.toFixed(2)}) a caminho de (${x}, ${z})`);
      if (alturaEsperada !== undefined) assert.ok(Math.abs(P.pe - alturaEsperada) < .05, `${nome}: altura ${P.pe.toFixed(2)} em (${x}, ${z}), esperado ${alturaEsperada}`);
    }
  });
}

rota('da rua até o hall e subir a escada', [6.9, -2], [[6.9, 4], [6.65, 6.2], [6.65, 7.5, 0], [6.6, 9.5], [7.6, 10.3], [9.4, 10.3], [9.4, 7.6], [6.6, 7.6, U]]);
rota('pavimento superior: circulação, suíte e varanda 2', [6.6, 8.4, U], [[6.6, 19.1], [5.4, 19.1], [5.2, 20.8], [3.6, 21.8], [3.0, 22.2], [3.0, 23.0], [5.4, 23.0], [5.45, 24.5], [7.2, 24.0, U]]);
rota('varanda 1 pela porta de vidro', [6.6, 8.4, U], [[5.0, 8.4], [4.5, 6.5, U]]);
rota('térreo: sala, escritórios, lavabo, cozinha e gourmet', [6.6, 11.5], [[5.4, 13.9], [4.4, 14.0], [5.4, 14.0], [5.4, 15.2], [4.4, 15.45], [3.2, 15.45], [4.4, 15.45], [5.4, 16.6], [4.4, 16.6], [5.4, 16.6], [5.4, 21.9], [4.4, 21.9], [3.2, 21], [5.6, 22.0], [6.5, 22.0], [5.6, 22.6], [5.2, 24.6], [4.0, 24.6]]);
rota('garagem até o corredor lateral e quintal', [6.6, 9.5], [[5.3, 10.5], [5.3, 6.0], [4.6, 10.22], [1.0, 10.22], [0.85, 11.5], [0.85, 23.0], [1.4, 23.9], [1.4, 24.8], [2.6, 24.85], [2.6, 25.75]]);
rota('área gourmet, pomar e portão de carro até a Rua dos Girassóis', [7.3, 23.0], [[7.3, 25.38], [5.4, 25.38], [5.4, 25.15], [4.4, 25.15], [2.6, 25.75], [2.5, 27.0], [3.3, 28.25], [2.75, 29.6], [-.2, 31.4]]);
rota('vão livre embaixo da escada, ao lado da porta', [6.65, 7.6], [[7.6, 7.6], [8.6, 7.6, 0]]);
rota('patamar da plataforma no superior', [6.6, 8.4, U], [[6.6, 9.0], [7.6, 9.0, U]]);
