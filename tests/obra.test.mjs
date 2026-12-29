// Confere os cálculos da aba Obra (áreas, quantitativos, cronograma e medição).
import test from 'node:test';
import assert from 'node:assert/strict';
import {construirCasa} from '../src/casa/index.js';
import {ZONAS} from '../src/config.js';
import {areasPorAmbiente, quantitativos, ETAPAS_PADRAO, cronograma, resumo} from '../src/obra-calculo.js';

const {mapWalls} = construirCasa();
const AMB = areasPorAmbiente(ZONAS);

test('áreas: todos os cômodos medidos, sem rua nem terreno', () => {
  const nomes = AMB.map(a => a.nome);
  for (const n of ['Sala de estar', 'Cozinha', 'Lavabo', 'Home office 1', 'Dormitório 1', 'Suíte master', 'Lavanderia / banho pet']) assert.ok(nomes.includes(n), n);
  for (const n of ['Pomar', 'Rua dos Girassóis Brancos', 'Jardim frontal']) assert.ok(!nomes.includes(n), n);
  const tot = AMB.filter(a => a.tipo !== 'vazio').reduce((s, a) => s + a.area, 0);
  assert.ok(tot > 250 && tot < 380, `área construída ${tot}`);
});

test('preço por m²: total = área considerada × preço; fator 50% e "fora"', () => {
  const r1 = resumo({ambientes: AMB, sel: {}, preco: 400, etapas: ETAPAS_PADRAO});
  assert.ok(Math.abs(r1.total - r1.areaEq * 400) < .01);
  const gar = AMB.find(a => a.nome === 'Garagem coberta');
  const r2 = resumo({ambientes: AMB, sel: {[gar.id]: 50}, preco: 400, etapas: ETAPAS_PADRAO});
  assert.ok(Math.abs((r1.total - r2.total) - gar.area * 200) < .01);
  const r3 = resumo({ambientes: AMB, sel: {[gar.id]: 0}, preco: 500, reserva: 10, etapas: ETAPAS_PADRAO});
  assert.ok(Math.abs(r3.comReserva - r3.total * 1.1) < .01);
});

test('etapas somam 100% e o cronograma é sequencial com sobreposição', () => {
  assert.equal(ETAPAS_PADRAO.reduce((s, e) => s + e.pct, 0), 100);
  const c = cronograma(ETAPAS_PADRAO, '2027-01-04');
  assert.equal(c[0].dataIni, '2027-01-04');
  for (let i = 1; i < c.length; i++) assert.ok(c[i].semIni >= c[i - 1].semIni, c[i].nome);
  assert.ok(c.at(-1).semFim > 30 && c.at(-1).semFim < 60);
});

test('medição: pago acima do executado aparece como adiantamento', () => {
  const r = resumo({ambientes: AMB, sel: {}, preco: 400, etapas: ETAPAS_PADRAO, medicao: {fun: {exec: 50, pago: 30000}}});
  const fun = r.etapas.find(e => e.id === 'fun');
  assert.ok(Math.abs(fun.executado - fun.valor / 2) < .01);
  assert.ok(Math.abs(r.adiantado - (30000 - fun.executado)) < .01);
});

test('quantitativos: paredes, lajes, reboco e contrapiso com valores positivos', () => {
  const q = quantitativos(AMB, mapWalls);
  for (const id of ['alv-G', 'alv-U', 'laje-U', 'laje-C', 'reb', 'ctp']) assert.ok(q.find(x => x.id === id).qtd > 10, id);
});
