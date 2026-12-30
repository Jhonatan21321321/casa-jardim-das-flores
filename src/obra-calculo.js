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

// ---------- lista completa de itens orçáveis (cômodos + áreas externas + itens especiais)
export const NIVEIS_PADRAO = {baixa: 400, moderada: 500, alta: 600};
export const NOME_NIVEL = {baixa: 'Baixa', moderada: 'Média', alta: 'Alta', custom: 'Personalizado', fora: 'Fora'};
export const GRUPOS = {G: 'Térreo', U: 'Pavimento superior', E: 'Áreas externas e muros', X: 'Escada, pergolado e telhado'};
// recuos (áreas descobertas do lote): contrapiso / concretagem da base
const RECUOS = {'Jardim frontal': 'Recuo frontal', 'Corredor lateral': 'Recuo lateral', 'Pomar': 'Recuo dos fundos', 'Vaga dos fundos': 'Recuo dos fundos'};

function dentroDoLote(L, x, z) {
  let s = 0;
  for (let i = 0; i < L.length; i++) { const [ax, az] = L[i], [bx, bz] = L[(i + 1) % L.length], c = (bx - ax) * (z - az) - (bz - az) * (x - ax); if (c !== 0) { if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } }
  return true;
}
// amostra cada pavimento numa grade e junta as células de cada item em faixas (para área e para desenhar no 3D)
function amostrar(ZONAS, LOTE, passo) {
  const itens = new Map();
  const add = (id, base, x, z) => {
    if (!itens.has(id)) itens.set(id, {...base, id, n: 0, faixas: []});
    const it = itens.get(id); it.n++;
    const f = it.faixas.at(-1);
    if (f && Math.abs(f[1] - (z - passo / 2)) < 1e-6 && Math.abs(f[2] - (x - passo / 2)) < 1e-6) f[2] = x + passo / 2; else it.faixas.push([x - passo / 2, z - passo / 2, x + passo / 2, z + passo / 2]);
  };
  for (const fl of ['G', 'U']) {
    const todas = ZONAS.filter(z => z[0] === fl);
    for (let z = passo / 2; z < 30; z += passo) for (let x = passo / 2; x < 10; x += passo) {
      const q = todas.find(q => x >= q[2] && x <= q[4] && z >= q[3] && z <= q[5]); if (!q) continue;
      if (fl === 'G' && RECUOS[q[1]]) { if (!dentroDoLote(LOTE, x, z)) continue; const nome = RECUOS[q[1]]; add('E|' + nome, {nome, grupo: 'E', fl: 'G', tipo: 'externa', servico: 'contrapiso / concretagem da base'}, x, z); continue; }
      if (EXTERNOS.has(q[1])) continue;
      add(fl + '|' + q[1], {nome: fl === 'U' && q[1] === 'Escada' ? 'Vazio da escada (sem laje)' : q[1], grupo: fl, fl, tipo: COBERTAS.has(q[1]) ? 'coberta' : SEM_CONSTRUCAO.has(q[1]) ? 'vazio' : 'interna'}, x, z);
    }
  }
  return [...itens.values()].map(it => ({...it, qtd: Math.round(it.n * passo * passo * 100) / 100}));
}
const ret = (x1, z1, x2, z2) => [[x1, z1, x2, z2]];

// áreas do projeto aprovado (quadro de iluminação e ventilação do PDF = área interna de cada ambiente).
// Quando existe, é ela que entra no orçamento; a medida do modelo 3D (pelos eixos das paredes) fica só como referência.
// Sala + jantar + hall de entrada/escada + hall dos escritórios somam 70,88 m² no projeto: dividido na proporção do 3D.
const SALA = {'G|Sala de estar': 32.98, 'G|Sala de jantar': 23.76, 'G|Hall de entrada / escada': 15.2, 'G|Hall dos escritórios': 1.52};
const somaSala = Object.values(SALA).reduce((a, b) => a + b, 0);
const salaProj = Object.fromEntries(Object.entries(SALA).map(([k, v]) => [k, Math.round(v * 70.88 / somaSala * 100) / 100]));
salaProj['G|Sala de estar'] = Math.round((70.88 - salaProj['G|Sala de jantar'] - salaProj['G|Hall de entrada / escada'] - salaProj['G|Hall dos escritórios']) * 100) / 100;
export const AREAS_PROJETO = {
  'G|Hall de entrada coberto': 4.74, 'G|Garagem coberta': 26.52, ...salaProj, 'G|Depósito': 3.84, 'G|Home office 1': 6.40, 'G|Home office 2': 6.40,
  'G|Lavabo': 2.79, 'G|Cozinha': 12.32, 'G|Despensa': 3.84, 'G|Área gourmet': 16.25, 'U|Varanda coberta 1': 16.94, 'U|Dormitório 1': 11.90,
  'U|Banheiro 1': 4.16, 'U|Dormitório 2': 11.90, 'U|Closet': 8.50, 'U|Suíte master': 19.58, 'U|Banheiro 2': 9.72, 'U|Lavanderia / banho pet': 10.73,
  'U|Jardim de inverno': 2.50, 'U|Varanda coberta 2': 16.84,
  // muros pelas medidas do loteamento (1,80 m de altura): fundos = 5,55 + 6,79 m menos o portão basculante de 4,50 m
  'E|Muro esquerdo': 26.23 * 1.8, 'E|Muro direito': 26.17 * 1.8, 'E|Muro fundos': Math.round((5.55 + 6.79 - 4.5) * 1.8 * 100) / 100,
};
export function itensObra(ZONAS, LOTE, passo = .05) {
  const base = amostrar(ZONAS, LOTE, passo).map(({n, ...it}) => ({un: 'm²', clicavel: true, ...it}));
  const L = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const fundos = (L([0, 26.23], [4.7, 29.7]) * .23 + L([10, 26.17], [4.7, 29.7])) * 1.8;   // descontando o portão basculante
  const extras = [
    {id: 'X|Escada', nome: 'Escada (projeção em planta)', grupo: 'X', fl: 'G', tipo: 'especial', qtd: (9.9 - 7.17) * (10.79 - 7.1), faixas: ret(7.17, 7.1, 9.9, 10.79), servico: 'escada em U, degraus vazados'},
    {id: 'X|Pergolado', nome: 'Pergolado lateral (madeira)', grupo: 'X', fl: 'U', tipo: 'especial', qtd: (1.55 - .12) * (11.4 - 5.0), faixas: ret(.12, 5.0, 1.55, 11.4), y: 3.62},
    {id: 'X|Telhado', nome: 'Telhado (estrutura, telhas, calhas, rufos)', grupo: 'X', fl: 'C', tipo: 'especial', qtd: LAJE_COBERTURA.reduce((s, r) => s + (r[2] - r[0]) * (r[3] - r[1]), 0), faixas: LAJE_COBERTURA, y: 7.0},
    {id: 'E|Muro esquerdo', nome: 'Muro do lado esquerdo (1,80 m)', grupo: 'E', fl: 'G', tipo: 'muro', qtd: 26.23 * 1.8, faixas: ret(-.15, 0, .3, 26.23), servico: 'm² de face do muro'},
    {id: 'E|Muro direito', nome: 'Muro do lado direito (1,80 m)', grupo: 'E', fl: 'G', tipo: 'muro', qtd: 26.17 * 1.8, faixas: ret(9.7, 0, 10.15, 26.17), servico: 'm² de face do muro', fatorPadrao: 0},
    {id: 'E|Muro fundos', nome: 'Muro dos fundos (sem o portão)', grupo: 'E', fl: 'G', tipo: 'muro', qtd: fundos, faixas: [[4.5, 26.3, 9.9, 29.6]], servico: 'm² de face do muro', fatorPadrao: 0},
  ].map(e => ({un: 'm²', clicavel: false, ...e, qtd: Math.round(e.qtd * 100) / 100}));
  const ordem = {G: 0, U: 1, E: 2, X: 3};
  return [...base, ...extras].sort((a, b) => ordem[a.grupo] - ordem[b.grupo]).map(it => {
    const proj = AREAS_PROJETO[it.id];
    return {...it, qtdModelo: it.qtd, qtdProjeto: proj ?? null, qtd: proj !== undefined ? Math.round(proj * 100) / 100 : it.qtd, fonte: proj !== undefined ? 'projeto' : 'modelo 3D'};
  });
}

// preço e fator de um item: individual > nível da casa
export function precoDoItem(cfg, st) {
  const niv = (cfg.nivel && cfg.nivel !== 'fora') ? cfg.nivel : (st.nivelCasa || 'baixa'), N = {...NIVEIS_PADRAO, ...(st.niveis || {})};
  return {nivel: niv, preco: niv === 'custom' ? (+cfg.preco || 0) : (+N[niv] || 0)};
}

// totais do orçamento (lista completa de itens)
export function orcamento({itens, st, etapas, medicao = {}}) {
  const linhas = itens.map(it => {
    const cfg = (st.itens || {})[it.id] || {};
    // 'fora' tira o item do total; itens que começam fora (vazios, muros direito/fundos) entram ao escolher um nível
    const fator = cfg.nivel === 'fora' ? 0 : (cfg.fator ?? it.fatorPadrao ?? (it.tipo === 'vazio' ? 0 : 100));
    const qtd = cfg.qtd !== undefined && cfg.qtd !== '' ? +cfg.qtd : it.qtd;
    const {nivel, preco} = precoDoItem(cfg, st);
    const eq = qtd * fator / 100;
    return {...it, qtd, qtdEditada: cfg.qtd !== undefined && cfg.qtd !== '', fator, nivel, preco, eq, custo: eq * preco, editado: !!Object.keys(cfg).length};
  });
  const soma = f => linhas.filter(f).reduce((s, a) => s + a.custo, 0);
  const total = soma(() => true), reserva = +st.reserva || 0;
  const casa = linhas.filter(a => a.grupo === 'G' || a.grupo === 'U');
  const areaEq = casa.reduce((s, a) => s + a.eq, 0);
  const porGrupo = Object.fromEntries(Object.keys(GRUPOS).map(g => [g, {custo: soma(a => a.grupo === g), area: linhas.filter(a => a.grupo === g).reduce((s, a) => s + a.eq, 0)}]));
  const somaPct = etapas.reduce((s, e) => s + (+e.pct || 0), 0);
  const et = etapas.map(e => {
    const valor = total * (+e.pct || 0) / 100, m = medicao[e.id] || {};
    const exec = Math.min(100, Math.max(0, +m.exec || 0)), pago = Math.max(0, +m.pago || 0);
    return {...e, valor, exec, pago, executado: valor * exec / 100};
  });
  const executado = et.reduce((s, e) => s + e.executado, 0), pago = et.reduce((s, e) => s + e.pago, 0);
  return {linhas, total, comReserva: total * (1 + reserva / 100), areaEq, areaG: porGrupo.G.area, areaU: porGrupo.U.area, porGrupo,
    precoMedio: areaEq ? soma(a => a.grupo === 'G' || a.grupo === 'U') / areaEq : 0, somaPct, etapas: et, executado, pago, adiantado: pago - executado,
    prazoSem: Math.max(0, ...cronograma(etapas).map(e => e.semFim))};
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

// ---------- backup legível: uma linha por item, com o m² usado (editável no próprio JSON)
const SEM_ACENTO = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export function linhasBackup(itens, st) {
  return itens.map(it => {
    const cfg = (st.itens || {})[it.id] || {};
    const fora = cfg.nivel === 'fora' || (cfg.fator ?? it.fatorPadrao ?? (it.tipo === 'vazio' ? 0 : 100)) === 0;
    const qtd = cfg.qtd !== undefined && cfg.qtd !== '' ? +cfg.qtd : it.qtd;
    return {id: it.id, nome: it.nome, grupo: GRUPOS[it.grupo], m2: Math.round(qtd * 100) / 100, m2Projeto: it.qtdProjeto, m2Modelo3D: it.qtdModelo,
      dificuldade: fora ? 'Fora' : cfg.nivel && cfg.nivel !== 'fora' ? NOME_NIVEL[cfg.nivel] : 'Padrão da casa',
      precoPersonalizado: cfg.nivel === 'custom' && cfg.preco !== '' && cfg.preco !== undefined ? +cfg.preco : null};
  });
}
const NIVEL_DE = {'padrao da casa': '', padrao: '', '': '', baixa: 'baixa', media: 'moderada', moderada: 'moderada', alta: 'alta', personalizado: 'custom', custom: 'custom', fora: 'fora'};
// converte as linhas do backup de volta para a configuração de cada item
export function lerLinhasBackup(linhas, itens) {
  const porId = new Map(itens.map(i => [i.id, i])), cfgs = {}, avisos = [];
  for (const l of linhas || []) {
    const it = porId.get(l.id) || itens.find(i => SEM_ACENTO(i.nome) === SEM_ACENTO(l.nome));
    if (!it) { avisos.push(`item não encontrado: ${l.nome || l.id}`); continue; }
    const c = {}, nv = NIVEL_DE[SEM_ACENTO(l.dificuldade)];
    if (nv === undefined) avisos.push(`dificuldade desconhecida em ${it.nome}: ${l.dificuldade}`);
    const comecaFora = (it.fatorPadrao ?? (it.tipo === 'vazio' ? 0 : 100)) === 0;
    if (nv === 'fora') c.nivel = 'fora';
    else { if (comecaFora) c.fator = 100; if (nv) c.nivel = nv; if (nv === 'custom') { const p = parseFloat(String(l.precoPersonalizado ?? '').replace(',', '.')); if (isFinite(p)) c.preco = p; else avisos.push(`${it.nome}: personalizado sem preço`); } }
    const m = parseFloat(String(l.m2 ?? '').replace(',', '.'));
    if (isFinite(m) && Math.abs(m - it.qtd) > .005) c.qtd = m;
    if (Object.keys(c).length) cfgs[it.id] = c;
  }
  return {cfgs, avisos};
}
