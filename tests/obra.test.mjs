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

import {LOTE} from '../src/config.js';
import {itensObra, orcamento} from '../src/obra-calculo.js';
const ITENS = itensObra(ZONAS, LOTE);

test('lista completa: cômodos, recuos, muros, escada, pergolado e telhado', () => {
  const nomes = ITENS.map(i => i.nome).join(' | ');
  for (const n of ['Home office 1', 'Home office 2', 'Recuo frontal', 'Recuo lateral', 'Recuo dos fundos', 'Muro do lado esquerdo', 'Escada', 'Pergolado', 'Telhado']) assert.ok(nomes.includes(n), n);
  const fundos = ITENS.find(i => i.nome === 'Recuo dos fundos');
  assert.ok(fundos.qtd > 15 && fundos.qtd < 60, `recuo dos fundos ${fundos.qtd} (só dentro do lote)`);
});

test('níveis de dificuldade, preço personalizado, nível da casa e quantidade manual', () => {
  const ho1 = 'G|Home office 1', ho2 = 'G|Home office 2', esc = 'X|Escada';
  const st = {niveis: {baixa: 400, moderada: 500, alta: 600}, nivelCasa: 'baixa', reserva: 0,
    itens: {[ho1]: {nivel: 'custom', preco: 512.5}, [ho2]: {nivel: 'alta'}, [esc]: {nivel: 'moderada', qtd: 12}}};
  const r = orcamento({itens: ITENS, st, etapas: ETAPAS_PADRAO});
  const l = id => r.linhas.find(x => x.id === id);
  assert.equal(l(ho1).preco, 512.5); assert.equal(l(ho2).preco, 600); assert.equal(l(esc).preco, 500); assert.equal(l(esc).qtd, 12);
  assert.equal(l('G|Cozinha').preco, 400);
  assert.ok(Math.abs(l(ho1).custo - l(ho1).qtd * 512.5) < .01);
  const r2 = orcamento({itens: ITENS, st: {...st, nivelCasa: 'alta'}, etapas: ETAPAS_PADRAO});
  assert.equal(r2.linhas.find(x => x.id === 'G|Cozinha').preco, 600);
  assert.ok(Math.abs(r.total - r.linhas.reduce((s, x) => s + x.custo, 0)) < .01);
  assert.equal(r.linhas.find(x => x.id === 'E|Muro direito').fator, 0);
});

test('"Fora" tira o item do total e escolher um nível inclui itens que começam fora', () => {
  const st = {niveis: {baixa: 400, moderada: 500, alta: 600}, nivelCasa: 'baixa', itens: {'G|Cozinha': {nivel: 'fora'}, 'E|Muro direito': {nivel: 'alta', fator: 100}}};
  const r = orcamento({itens: ITENS, st, etapas: ETAPAS_PADRAO});
  const coz = r.linhas.find(x => x.id === 'G|Cozinha'), muro = r.linhas.find(x => x.id === 'E|Muro direito');
  assert.equal(coz.custo, 0); assert.equal(muro.preco, 600); assert.ok(muro.custo > 0);
});
