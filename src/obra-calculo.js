// Cálculos da aba "Obra" (sem DOM e sem three.js, para poder testar no Node).
// Áreas medidas pelos eixos das paredes do modelo 3D — servem para conferir e negociar,
// mas o valor de contrato deve bater com a área do projeto aprovado.
import {U, COBERTURA} from './config.js';

// ambientes que não entram na área construída (terreno e rua)
export const EXTERNOS = new Set(['Rua Flor de Liz Brancas', 'Rua dos Girassóis Brancos', 'Jardim frontal', 'Pomar', 'Vaga dos fundos', 'Corredor lateral']);
// áreas cobertas abertas: entram, mas o fator (100%, 50%…) é negociável
export const COBERTAS = new Set(['Garagem coberta', 'Hall de entrada coberto', 'Área gourmet', 'Varanda coberta 1', 'Varanda coberta 2']);
// dentro da casa, mas sem laje/construção (vazio ou descoberto): começam desmarcadas
export const SEM_CONSTRUCAO = new Set(['Jardim de inverno', 'Escada']);

// laje de cobertura (mesmos retângulos de src/casa/cobertura.js) e caixa d'água
export const LAJE_COBERTURA = [[1.05, 4.5, 9.95, 20.0], [1.05, 21.4, 9.95, 26.6], [1.05, 20.0, 7.95, 21.4]];

const area = r => (r[2] - r[0]) * (r[3] - r[1]);

// área de cada ambiente: amostra o lote numa grade de 5 cm e dá cada ponto à 1ª zona que o contém
// (é a mesma regra do indicador "onde estou", então zonas sobrepostas não contam duas vezes)
export function areasPorAmbiente(ZONAS, passo = .05) {
  const res = new Map();
  for (const fl of ['G', 'U']) {
    const zs = ZONAS.filter(z => z[0] === fl && !EXTERNOS.has(z[1]));
    const xs = zs.flatMap(z => [z[2], z[4]]), ys = zs.flatMap(z => [z[3], z[5]]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...ys), z1 = Math.max(...ys);
    const todas = ZONAS.filter(z => z[0] === fl);
    for (let x = x0 + passo / 2; x < x1; x += passo) for (let z = z0 + passo / 2; z < z1; z += passo) {
      const q = todas.find(q => x >= q[2] && x <= q[4] && z >= q[3] && z <= q[5]);
      if (!q || EXTERNOS.has(q[1])) continue;
      const k = fl + '|' + q[1];
      if (!res.has(k)) res.set(k, {id: k, nome: q[1], fl, area: 0, x1: q[2], z1: q[3], x2: q[4], z2: q[5],
        tipo: COBERTAS.has(q[1]) ? 'coberta' : SEM_CONSTRUCAO.has(q[1]) ? 'vazio' : 'interna'});
      res.get(k).area += passo * passo;
    }
  }
  return [...res.values()].map(a => ({...a, area: Math.round(a.area * 100) / 100, perimetro: Math.round(2 * ((a.x2 - a.x1) + (a.z2 - a.z1)) * 100) / 100}));
}

// paredes (alvenaria) por pavimento, descontando portas e janelas
export function alvenaria(mapWalls) {
  const r = {G: 0, U: 0, vaos: {G: 0, U: 0}, comprimento: {G: 0, U: 0}};
  for (const w of mapWalls) {
    const fl = w.fl === 'U' ? 'U' : 'G', h = (w.y1 ?? (fl === 'G' ? U : COBERTURA)) - (w.y0 ?? (fl === 'G' ? 0 : U));
    const len = Math.abs(w.b - w.a);
    let vao = 0;
    for (const o of w.ops || []) vao += Math.abs(o.e - o.s) * Math.min(o.h ?? 2.1, h);
    r.comprimento[fl] += len; r.vaos[fl] += vao; r[fl] += Math.max(0, len * h - vao);
  }
  return r;
}

// quantitativos de referência para conferir o preço global (ou contratar por serviço)
export function quantitativos(ambientes, mapWalls) {
  const soma = (f) => ambientes.filter(f).reduce((s, a) => s + a.area, 0);
  const alv = alvenaria(mapWalls);
  const laje = (rs) => rs.reduce((s, r) => s + area(r), 0);
  const q = [
    {id: 'alv-G', nome: 'Alvenaria do térreo (paredes, sem vãos)', un: 'm²', qtd: alv.G, local: 'G'},
    {id: 'alv-U', nome: 'Alvenaria do superior (paredes, sem vãos)', un: 'm²', qtd: alv.U, local: 'U'},
    {id: 'laje-U', nome: 'Laje do piso superior', un: 'm²', qtd: soma(a => a.fl === 'U' && a.tipo !== 'vazio'), local: 'U'},
    {id: 'laje-C', nome: 'Laje de cobertura', un: 'm²', qtd: laje(LAJE_COBERTURA), local: 'C'},
    {id: 'cob', nome: 'Cobertura: impermeabilização, calhas e rufos', un: 'm²', qtd: laje(LAJE_COBERTURA), local: 'C'},
    {id: 'reb', nome: 'Reboco (2 faces das paredes)', un: 'm²', qtd: 2 * (alv.G + alv.U), local: 'T'},
    {id: 'ctp', nome: 'Contrapiso (áreas internas e cobertas)', un: 'm²', qtd: soma(a => a.tipo !== 'vazio'), local: 'T'},
  ];
  return q.map(i => ({...i, qtd: Math.round(i.qtd * 100) / 100}));
}

// sequência típica da parte cinza de um sobrado em alvenaria convencional (ordem de grandeza;
// depende de equipe, clima, liberação de dinheiro e mudanças de escopo)
export const ETAPAS_PADRAO = [
  {id: 'pre', nome: 'Serviços preliminares (limpeza, gabarito, ligações provisórias)', pct: 3, sem: 2, sobre: 0, local: 'T'},
  {id: 'fun', nome: 'Fundações (estacas, blocos, baldrames, impermeabilização)', pct: 12, sem: 5, sobre: 0, local: 'G'},
  {id: 'est-G', nome: 'Estrutura do térreo (pilares, vigas, corpos de prova)', pct: 13, sem: 5, sobre: 0, local: 'G'},
  {id: 'laje-U', nome: 'Laje do piso superior (forma, armação, concretagem, cura)', pct: 9, sem: 3, sobre: 0, local: 'U'},
  {id: 'alv-G', nome: 'Alvenaria do térreo', pct: 9, sem: 4, sobre: 1, local: 'G'},
  {id: 'est-U', nome: 'Estrutura do superior (pilares, vigas, corpos de prova)', pct: 10, sem: 4, sobre: 0, local: 'U'},
  {id: 'alv-U', nome: 'Alvenaria do superior', pct: 8, sem: 4, sobre: 1, local: 'U'},
  {id: 'laje-C', nome: 'Laje de cobertura', pct: 7, sem: 3, sobre: 0, local: 'C'},
  {id: 'cob', nome: 'Cobertura (estrutura do telhado, telhas, calhas, rufos)', pct: 9, sem: 4, sobre: 0, local: 'C'},
  {id: 'inst', nome: 'Instalações embutidas (tubulações elétrica e hidráulica)', pct: 5, sem: 3, sobre: 2, local: 'T'},
  {id: 'ctp', nome: 'Contrapiso', pct: 4, sem: 2, sobre: 0, local: 'T'},
  {id: 'reb', nome: 'Reboco interno e externo', pct: 11, sem: 6, sobre: 1, local: 'T'},
];

// cronograma: cada etapa começa quando a anterior termina, menos as semanas de sobreposição
export function cronograma(etapas, inicioISO) {
  const ini = new Date((inicioISO || '2027-01-04') + 'T12:00:00');
  let fim = 0;
  return etapas.map((e, i) => {
    const s = i === 0 ? 0 : Math.max(0, fim - (+e.sobre || 0));
    const f = s + Math.max(0, +e.sem || 0); fim = Math.max(fim, f);
    const d = n => { const x = new Date(ini); x.setDate(x.getDate() + Math.round(n * 7)); return x.toISOString().slice(0, 10); };
    return {...e, semIni: s, semFim: f, dataIni: d(s), dataFim: d(f)};
  });
}

// totais: área equivalente (área × fator), custo, reserva, medição e pagamentos
export function resumo({ambientes, sel, preco, reserva = 10, etapas, medicao = {}}) {
  const itens = ambientes.map(a => {
    const fator = sel[a.id] ?? (a.tipo === 'vazio' ? 0 : 100);
    const eq = a.area * fator / 100;
    return {...a, fator, eq, custo: eq * preco};
  });
  const areaEq = itens.reduce((s, a) => s + a.eq, 0);
  const total = areaEq * preco, comReserva = total * (1 + reserva / 100);
  const somaPct = etapas.reduce((s, e) => s + (+e.pct || 0), 0);
  const et = etapas.map(e => {
    const valor = total * (+e.pct || 0) / 100, m = medicao[e.id] || {};
    const exec = Math.min(100, Math.max(0, +m.exec || 0)), pago = Math.max(0, +m.pago || 0);
    return {...e, valor, exec, pago, executado: valor * exec / 100};
  });
  const executado = et.reduce((s, e) => s + e.executado, 0), pago = et.reduce((s, e) => s + e.pago, 0);
  const porFl = fl => itens.filter(a => a.fl === fl).reduce((s, a) => s + a.eq, 0);
  return {itens, areaEq, areaG: porFl('G'), areaU: porFl('U'), total, comReserva, somaPct, etapas: et, executado, pago,
    adiantado: pago - executado, prazoSem: Math.max(0, ...cronograma(etapas).map(e => e.semFim))};
}
