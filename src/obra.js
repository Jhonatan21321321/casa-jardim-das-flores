// Aba "Obra": orçamento e acompanhamento da parte cinza, ligado ao modelo 3D.
// Lista completa de itens (cômodos, recuos, muros, escada, pergolado, telhado), preço por m² por item:
// nível Baixa / Moderada / Alta (valores editáveis) ou Personalizado; fator 100% / 75% / 50% / fora;
// etapas com prazo, medição e pagamentos; quantitativos; orçamento e relatório para exportar.
// Tudo fica salvo neste navegador (localStorage) e volta ao recarregar. Nada aqui altera o desenho:
// os destaques são camadas transparentes que só aparecem com a aba aberta.
import * as THREE from 'three';
import {U, ZONAS, LOTE, COBERTURA} from './config.js';
import {itensObra, orcamento, quantitativos, ETAPAS_PADRAO, cronograma, NIVEIS_PADRAO, NOME_NIVEL, GRUPOS, linhasBackup, lerLinhasBackup} from './obra-calculo.js';

const CHAVE = 'casa.obra';
const brl = v => (isFinite(v) ? v : 0).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL', maximumFractionDigits: 0});
const brl2 = v => (isFinite(v) ? v : 0).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2});
const num = (v, d = 2) => (isFinite(v) ? v : 0).toLocaleString('pt-BR', {maximumFractionDigits: d});
const m2 = v => num(v) + ' m²';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const dataBR = iso => iso ? iso.split('-').reverse().join('/') : '';
const NOME_FL = {G: 'Térreo', U: 'Superior', C: 'Cobertura', T: 'Casa toda'};
const TAG = {coberta: 'coberta', vazio: 'vazio/descoberto', externa: 'área externa', muro: 'muro', especial: 'item especial'};
// campos aceitam 512,50 · 512.50 · 1.200,50; mostram sem separador de milhar para não confundir
const lerDec = v => { if (v === '' || v === null || v === undefined) return ''; let t = String(v).trim().replace(/\s|R\$/g, ''); if (t === '') return '';
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); const n = parseFloat(t); return isFinite(n) ? n : ''; };
const numIn = v => (v === '' || v === undefined || v === null || !isFinite(+v)) ? '' : (+v).toLocaleString('pt-BR', {maximumFractionDigits: 2, useGrouping: false});

const ESTILO = `
#obra{position:fixed;top:62px;right:10px;bottom:10px;width:min(500px,calc(100vw - 20px));background:rgba(18,22,26,.95);border:1px solid rgba(255,255,255,.14);
  border-radius:14px;z-index:13;display:flex;flex-direction:column;overflow:hidden;font-size:13.5px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
#obra[hidden],#obra [hidden]{display:none!important}
#obra header{display:flex;align-items:center;gap:8px;padding:12px 14px 8px}
#obra header h2{font-size:16px;margin:0;flex:1}
#obra header small{opacity:.7;font-weight:400}
#obra .salvo{font-size:11.5px;opacity:.75;white-space:nowrap}
#obra .x{min-height:32px;padding:0 10px}
#obra .corpo{overflow:auto;padding:0 14px 14px;flex:1}
#obra .bloco{background:rgba(255,255,255,.05);border-radius:12px;padding:10px 12px;margin-bottom:10px}
#obra .bloco h3{font-size:13px;margin:0 0 6px;font-weight:600;opacity:.9}
#obra .niveis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#obra .niveis label,#obra .linha2 label,#obra .campos label{font-size:12px;color:#e6e2da;display:flex;flex-direction:column;gap:2px}
#obra .linha2{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:8px;margin-top:8px;align-items:end}
#obra input,#obra select,#obra textarea{font:inherit;color:var(--ink);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:8px;padding:5px 8px;min-height:32px;width:100%}
#obra,#obraPop{color-scheme:light dark}
#obra select option,#obraPop select option{background:#ffffff;color:#1d1f22}
#obra input[type=number],#obra input.n{text-align:right}
#obra input:disabled{opacity:.55}
#obra textarea{min-height:70px;resize:vertical}
#obra .kpis{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px}
#obra .kpi{background:rgba(255,255,255,.05);border-radius:12px;padding:9px 11px}
#obra .kpi span{display:block;font-size:12px;opacity:.75}
#obra .kpi b{font-size:17px}
#obra .kpi i{display:block;font-style:normal;font-size:12px;opacity:.75}
#obra .alerta{border-radius:10px;padding:8px 11px;margin-bottom:8px;font-size:13px}
#obra .alerta.r{background:rgba(214,84,70,.22);border:1px solid rgba(214,84,70,.55)}
#obra .alerta.a{background:rgba(224,164,88,.16);border:1px solid rgba(224,164,88,.5)}
#obra .alerta.ok{background:rgba(110,170,110,.16);border:1px solid rgba(110,170,110,.45)}
#obra nav{display:flex;gap:4px;margin:4px 0 8px;flex-wrap:wrap}
#obra nav button{min-height:32px;font-size:13px;flex:1 1 auto;padding:0 8px}
#obra table{width:100%;border-collapse:collapse}
#obra th{font-weight:600;font-size:12px;opacity:.75;text-align:left;padding:4px 4px;border-bottom:1px solid rgba(255,255,255,.12)}
#obra td{padding:5px 4px;border-bottom:1px solid rgba(255,255,255,.06);vertical-align:middle}
#obra td.n,#obra th.n{text-align:right;white-space:nowrap}
#obra tr.on{background:rgba(224,164,88,.16)}
#obra .grupo{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:12px 0 6px;padding-bottom:4px;border-bottom:1px solid rgba(255,255,255,.18)}
#obra .grupo b{font-size:14px}
#obra .grupo span{color:var(--acc);font-weight:700;white-space:nowrap}
#obra .grupo select{width:auto;min-height:28px;font-size:12px;padding:2px 6px}
#obra .it{background:rgba(255,255,255,.04);border-radius:12px;padding:8px 10px;margin-bottom:6px;border:1px solid transparent;cursor:pointer}
#obra .it.on{border-color:rgba(255,207,122,.8);background:rgba(224,164,88,.12)}
#obra .it.fora{opacity:.6}
#obra .it.fora .t span{color:#b9b4ab}
#obra .it .t{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
#obra .it .t span{white-space:nowrap;color:var(--acc);font-weight:700}
#obra .it .campos{grid-template-columns:.9fr 1.7fr 1fr auto}
#obra .it .campos button{min-height:30px;padding:0 9px;align-self:end}
#obra .it small{display:block;color:#cfcac0;font-size:12px}
#obra .tag{display:inline-block;font-size:11px;padding:1px 6px;border-radius:6px;background:rgba(255,255,255,.1);margin-left:4px;opacity:.85;font-weight:400}
#obra .tag.ed{background:rgba(224,164,88,.25)}
#obra .gantt{position:relative;height:6px;background:rgba(255,255,255,.07);border-radius:3px;margin-top:4px}
#obra .gantt i{position:absolute;top:0;bottom:0;background:var(--acc);border-radius:3px;opacity:.85}
#obra .gantt u{position:absolute;top:0;bottom:0;left:0;background:#7fc48a;border-radius:3px;text-decoration:none}
#obra .etc{background:rgba(255,255,255,.04);border-radius:12px;padding:9px 11px;margin-bottom:7px;cursor:pointer;border:1px solid transparent}
#obra .etc.on{border-color:rgba(127,196,138,.7);background:rgba(127,196,138,.1)}
#obra .etc .t{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
#obra .etc .t span{white-space:nowrap;color:var(--acc);font-weight:600}
#obra .etc.tot .t span{color:var(--ink);font-weight:400;white-space:normal;text-align:right}
#obra .etc small{display:block;opacity:.7;font-size:12px;margin-top:3px}
#obra .campos{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:6px}
#obra .campos input,#obra .campos select{min-height:30px;padding:3px 6px}
#obra .nota{font-size:12px;opacity:.72;margin:8px 0}
#obra .rodape{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
#obra .rodape button{min-height:34px;font-size:13px}
#obra .bts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
#obra .bts button{min-height:32px;font-size:13px}
#obra .form{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#obra .form label{font-size:11.5px;opacity:.85;display:flex;flex-direction:column;gap:2px}
#obra .form .l2{grid-column:1/-1}
body.obra-aberta #map{display:none}
#obraPop{position:fixed;z-index:14;width:270px;background:rgba(18,22,26,.97);border:1px solid rgba(224,164,88,.6);border-radius:14px;padding:11px 12px;font-size:13.5px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
#obraPop[hidden]{display:none}
#obraPop .t{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
#obraPop .t button{min-height:28px;padding:0 9px}
#obraPop small{display:block;color:#cfcac0;margin:2px 0 8px}
#obraPop .g{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#obraPop .g button{min-height:40px;font-size:13px;flex-direction:column;justify-content:center;line-height:1.15;padding:4px 6px}
#obraPop .g button b{font-size:13.5px}
#obraPop .g button span{font-size:12px;opacity:.85}
#obraPop .c{display:flex;gap:6px;margin-top:8px}
#obraPop .c input{flex:1;font:inherit;color:var(--ink);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.22);border-radius:8px;padding:5px 8px;min-height:36px;text-align:right;width:100%}
#obraPop .c button{min-height:36px}
#obraPop .on{background:var(--acc);color:#1b1b1b;border-color:var(--acc)}
#obraPop .rod{display:flex;justify-content:space-between;gap:6px;margin-top:8px;font-size:12.5px}
#obraPop .rod b{color:var(--acc)}
#bObra.on{background:var(--acc);color:#1b1b1b;border-color:var(--acc)}
@media(max-width:700px){#obra{top:auto;left:6px;right:6px;width:auto;height:62vh;bottom:6px}#obra .it .campos{grid-template-columns:1fr 1fr 1fr}}
`;

function carregar() { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; } }
function padrao() {
  return {niveis: {...NIVEIS_PADRAO}, nivelCasa: 'baixa', reserva: 10, areaProjeto: '', inicio: proximaSegunda(), itens: {}, medicao: {}, servico: {},
    aba: 'itens', etapas: ETAPAS_PADRAO.map(e => ({...e})), dados: {contratante: '', empreiteiro: '', validade: 30, escopo: 'Mão de obra', obs: ''}};
}

export function iniciarObra(ctx) {
  const {scene, camera, canvas, mapWalls, labels} = ctx;
  const ITENS = itensObra(ZONAS, LOTE);
  const POR_ID = new Map(ITENS.map(i => [i.id, i]));
  const QTD = quantitativos(ITENS.filter(i => i.grupo === 'G' || i.grupo === 'U').map(i => ({...i, area: i.qtd})), mapWalls);
  const salvo = carregar();
  const st = {...padrao(), ...salvo};
  st.niveis = {...NIVEIS_PADRAO, ...(salvo.niveis || {})}; st.dados = {...padrao().dados, ...(salvo.dados || {})};
  if (!salvo.etapas || !salvo.etapas.length) st.etapas = ETAPAS_PADRAO.map(e => ({...e}));
  if (salvo.sel && !salvo.itens) { st.itens = {}; Object.entries(salvo.sel).forEach(([id, f]) => { st.itens[id] = {fator: f}; }); delete st.sel; }  // versão anterior
  if (!['itens', 'et', 'qtd', 'cen', 'orc'].includes(st.aba)) st.aba = 'itens';
  Object.entries(st.itens || {}).forEach(([id, c]) => { if (c.fator === 0 && !(POR_ID.get(id)?.fatorPadrao === 0)) { c.nivel = 'fora'; delete c.fator; } else if (c.fator !== undefined && c.fator !== 0 && c.fator !== 100) delete c.fator; });
  let aberto = false, escolhido = null, destaqueLocal = null, filtro = '', horaSalvo = salvo.salvoEm || '';

  const salvar = () => {
    horaSalvo = new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
    try { localStorage.setItem(CHAVE, JSON.stringify({...st, salvoEm: horaSalvo})); pn.querySelector('.salvo').textContent = '✓ salvo neste navegador · ' + horaSalvo; }
    catch (e) { pn.querySelector('.salvo').textContent = 'não consegui salvar neste navegador'; }
  };
  const cfg = id => (st.itens[id] = st.itens[id] || {});
  const limparCfg = id => { const c = st.itens[id]; if (c) Object.keys(c).forEach(k => (c[k] === '' || c[k] === undefined) && delete c[k]); if (c && !Object.keys(c).length) delete st.itens[id]; };

  // ---------- interface
  const estilo = document.createElement('style'); estilo.textContent = ESTILO; document.head.appendChild(estilo);
  const btn = document.getElementById('bObra');
  const pn = document.createElement('aside'); pn.id = 'obra'; pn.hidden = true; pn.setAttribute('aria-label', 'Obra: orçamento e acompanhamento');
  document.body.appendChild(pn);
  pn.innerHTML = `
    <header><h2>Obra <small>· parte cinza</small></h2><span class="salvo">${horaSalvo ? '✓ salvo neste navegador · ' + esc(horaSalvo) : 'salva sozinho neste navegador'}</span><button class="x" data-a="fechar" aria-label="Fechar">✕</button></header>
    <div class="corpo">
      <div class="bloco">
        <h3>Preço por m² de cada nível de dificuldade</h3>
        <div class="niveis">
          <label>Baixa (R$/m²)<input class="n" inputmode="decimal" data-nv="baixa"></label>
          <label>Média (R$/m²)<input class="n" inputmode="decimal" data-nv="moderada"></label>
          <label>Alta (R$/m²)<input class="n" inputmode="decimal" data-nv="alta"></label>
        </div>
        <div class="linha2">
          <label>Nível da casa inteira<select data-f="nivelCasa"><option value="baixa">Baixa</option><option value="moderada">Média</option><option value="alta">Alta</option></select></label>
          <label>Reserva p/ imprevistos (%)<input class="n" inputmode="decimal" data-f="reserva"></label>
          <label>Área do projeto (m²)<input class="n" inputmode="decimal" placeholder="opcional" data-f="areaProjeto"></label>
        </div>
        <div class="bts"><button data-a="salvarJa">Salvar valores</button><button data-a="aplicarTodos" title="Tira o nível individual de todos os itens e usa o nível da casa inteira (itens marcados como Fora continuam fora)">Aplicar o nível da casa a todos os itens</button></div>
      </div>
      <div class="kpis">
        <div class="kpi"><span>Área construída considerada</span><b data-k="area"></b><i data-k="areaFl"></i></div>
        <div class="kpi"><span>Total do orçamento</span><b data-k="total"></b><i data-k="totalRes"></i></div>
        <div class="kpi"><span>Prazo estimado</span><b data-k="prazo"></b><i data-k="fim"></i></div>
        <div class="kpi"><span>Executado · pago</span><b data-k="exec"></b><i data-k="pago"></i></div>
      </div>
      <div data-k="alertas"></div>
      <nav>
        <button data-aba="itens">Itens</button><button data-aba="et">Etapas e prazos</button><button data-aba="qtd">Quantitativos</button>
        <button data-aba="cen">Cenários</button><button data-aba="orc">Orçamento</button>
      </nav>
      <div data-k="aba"></div>
      <div class="rodape">
        <button data-a="orcamento">Baixar orçamento</button>
        <button data-a="relatorio">Relatório para reunião</button>
        <button data-a="csv">Planilha (CSV)</button>
        <button data-a="backup">Backup</button>
        <button data-a="importar">Importar backup</button>
        <button data-a="limpar">Restaurar tudo</button>
      </div>
      <input type="file" accept="application/json,.json" data-k="arquivo" hidden>
      <p class="nota">Áreas medidas no modelo 3D pelos eixos das paredes (ordem de grandeza). Os cômodos usam a área interna do projeto aprovado (quadro de iluminação e ventilação); onde o projeto não traz a área, vale a medida do modelo 3D. Muros em m² de face (comprimento × 1,80 m); escada e pergolado em m² de projeção; telhado em m² de cobertura.
        Para o contrato, vale a área do projeto aprovado. Prazos e % por etapa são típicos de sobrado em alvenaria convencional e mudam com equipe, clima, liberação de dinheiro e mudanças de escopo.
        Os dados ficam salvos neste navegador e voltam ao recarregar. O Backup traz cada item com o m² usado, que você pode corrigir no próprio arquivo e importar de volta.</p>
    </div>`;
  const $ = s => pn.querySelector(s);
  const k = n => pn.querySelector(`[data-k="${n}"]`);

  function abrir(sim) {
    aberto = sim; pn.hidden = !sim; btn.classList.toggle('on', sim); document.body.classList.toggle('obra-aberta', sim);
    if (sim) { if (ctx.getModo() !== 'orbita' || !ctx.getCena().startsWith('planta')) ctx.definirCena('planta-terreo'); render(); }
    else { destaqueLocal = null; fecharPop(); ctx.atualizarRotulos(); }
    atualizar3D();
  }
  btn.onclick = () => abrir(!aberto);

  const calc = () => orcamento({itens: ITENS, st, etapas: st.etapas, medicao: st.medicao});

  function render() {
    pn.querySelectorAll('[data-nv]').forEach(i => { i.value = numIn(st.niveis[i.dataset.nv]); });
    $('[data-f="nivelCasa"]').value = st.nivelCasa; $('[data-f="reserva"]').value = numIn(st.reserva); $('[data-f="areaProjeto"]').value = numIn(st.areaProjeto);
    pn.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.aba === st.aba));
    k('aba').innerHTML = {itens: htmlItens, et: htmlEt, qtd: htmlQtd, cen: htmlCen, orc: htmlOrc}[st.aba]();
    valores();
  }

  // ---------- aba Itens: lista completa e editável
  function htmlItens() {
    const card = it => `<div class="it" data-id="${esc(it.id)}">
      <div class="t"><b>${esc(it.nome)}<span class="tag">${TAG[it.tipo] || NOME_FL[it.fl]}</span><span class="tag ed" data-k="ed-${esc(it.id)}" hidden>editado</span></b><span data-k="c-${esc(it.id)}"></span></div>
      <small>${it.qtdProjeto !== null ? `projeto ${num(it.qtdProjeto)} m² · modelo 3D ${num(it.qtdModelo)} m²` : `medido no modelo 3D: ${num(it.qtdModelo)} ${it.un}`}${it.servico ? ' · ' + esc(it.servico) : ''}</small>
      <div class="campos">
        <label>${it.un}<input class="n" inputmode="decimal" data-q="${esc(it.id)}" placeholder="${numIn(it.qtd)}"></label>
        <label>Dificuldade<select data-nivel="${esc(it.id)}">${OPCOES.map(n => `<option value="${n}"></option>`).join('')}</select></label>
        <label>R$/${it.un}<input class="n" inputmode="decimal" data-preco="${esc(it.id)}"></label>
        <button data-reset="${esc(it.id)}" title="Voltar este item ao padrão">↺</button>
      </div></div>`;
    const grupos = Object.keys(GRUPOS).map(g => {
      const lista = ITENS.filter(i => i.grupo === g && (!filtro || i.nome.toLowerCase().includes(filtro)));
      if (!lista.length) return '';
      return `<div class="grupo"><b>${GRUPOS[g]}</b><select data-gnivel="${g}" aria-label="Nível para todo o grupo"><option value="">nível do grupo…</option>${['baixa', 'moderada', 'alta', 'fora'].map(n => `<option value="${n}">${NOME_NIVEL[n]}</option>`).join('')}</select><span data-k="g-${g}"></span></div>${lista.map(card).join('')}`;
    }).join('');
    return `<div style="display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap"><input data-a="filtro" placeholder="Filtrar itens (ex.: banheiro, muro)" value="${esc(filtro)}" style="flex:2 1 180px">
        <button data-ver="planta-terreo">Ver térreo</button><button data-ver="planta-superior">Ver superior</button><button data-ver="casa-completa">Ver telhado</button></div>
      <p class="nota" style="margin-top:0">Clique num cômodo na planta ou na lista. Clicando no cômodo na planta já aparece a escolha de Baixa, Média, Alta, Personalizado ou Fora. Cada item usa o nível da casa, a menos que você escolha outro; em <b>Personalizado</b> digite o valor que quiser (ex.: 512,50).
      A quantidade pode ser corrigida à mão; ↺ volta o item ao padrão.</p>${grupos}`;
  }

  function htmlEt() {
    const campo = (rot, attrs, v) => `<label>${rot}<input type="number" ${attrs} value="${v}"></label>`;
    return `<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap"><label for="oIni">Início da obra</label><input id="oIni" type="date" data-f="inicio" value="${esc(st.inicio)}" style="width:auto"></div>
      ${st.etapas.map((e, i) => `<div class="etc" data-et="${i}">
        <div class="t"><b>${i + 1}. ${esc(e.nome)}</b><span data-k="ev-${i}"></span></div>
        <div class="gantt"><i data-k="g-${i}"></i></div><small data-k="ed-${i}"></small>
        <div class="campos">
          ${campo('% do valor', `min="0" max="100" step=".5" data-e="pct" data-i="${i}"`, e.pct)}
          ${campo('Semanas', `min="0" step=".5" data-e="sem" data-i="${i}"`, e.sem)}
          ${campo('Sobrepõe', `min="0" step=".5" data-e="sobre" data-i="${i}" title="semanas em paralelo com a etapa anterior"`, e.sobre)}
          ${campo('Executado %', `min="0" max="100" step="5" data-m="exec" data-i="${i}"`, st.medicao[e.id]?.exec ?? 0)}
          ${campo('Pago R$', `min="0" step="100" data-m="pago" data-i="${i}"`, st.medicao[e.id]?.pago ?? 0)}
        </div></div>`).join('')}
      <div class="etc tot"><div class="t"><b>Total</b><span><span data-k="somaPct"></span> · <span data-k="somaSem"></span> · executado <span data-k="execPct"></span> · pago <span data-k="pagoTot"></span></span></div></div>
      <p class="nota">Clique numa etapa para ver no 3D onde ela acontece. Pague por medição: o pago de cada etapa não deve passar do executado.
      “Sobrepõe” são semanas em que a etapa corre em paralelo com a anterior.</p>`;
  }

  function htmlQtd() {
    return `<p class="nota" style="margin-top:0">Para conferir o preço por m², ou se o empreiteiro cobrar por serviço. Preencha o preço unitário de cada serviço (opcional).</p>
      <table><thead><tr><th>Serviço</th><th class="n">Quantidade</th><th class="n">R$/un</th><th class="n">Subtotal</th></tr></thead><tbody>
      ${QTD.map(q => `<tr><td>${esc(q.nome)} <span class="tag">${NOME_FL[q.local]}</span></td><td class="n">${num(q.qtd)} ${q.un}</td>
        <td class="n"><input class="n" style="width:72px" inputmode="decimal" data-s="${q.id}" value="${numIn(st.servico[q.id])}" placeholder="—"></td><td class="n" data-k="qs-${q.id}"></td></tr>`).join('')}
      <tr><td colspan="3"><b>Soma por serviço</b></td><td class="n" data-k="qsTot"></td></tr></tbody></table>
      <div data-k="qsComp" class="nota"></div>`;
  }

  function htmlCen() {
    return `<p class="nota" style="margin-top:0">Quanto ficaria se todos os itens tivessem o mesmo preço por m² (com as quantidades e fatores atuais), comparado com a sua escolha item a item.</p>
      <table><thead><tr><th>R$/m²</th><th class="n">Total</th><th class="n">Com reserva</th><th class="n">Média por mês</th></tr></thead><tbody data-k="cen"></tbody></table>`;
  }

  function htmlOrc() {
    const d = st.dados;
    return `<div class="bloco"><h3>Dados que saem no orçamento</h3><div class="form">
        <label>Contratante<input data-d="contratante" value="${esc(d.contratante)}" placeholder="seu nome"></label>
        <label>Empreiteiro<input data-d="empreiteiro" value="${esc(d.empreiteiro)}" placeholder="nome / empresa"></label>
        <label>Escopo do preço<select data-d="escopo">${['Mão de obra', 'Material e mão de obra'].map(o => `<option${o === d.escopo ? ' selected' : ''}>${o}</option>`).join('')}</select></label>
        <label>Validade (dias)<input type="number" min="0" data-d="validade" value="${esc(d.validade)}"></label>
        <label class="l2">Observações e condições<textarea data-d="obs" placeholder="ex.: pagamento por medição quinzenal; materiais por conta do contratante; limpeza diária…">${esc(d.obs)}</textarea></label>
      </div></div>
      <table><thead><tr><th>Grupo</th><th class="n">Área cobrada</th><th class="n">Valor</th></tr></thead><tbody data-k="orcRes"></tbody></table>
      <p class="nota">“Baixar orçamento” gera um documento pronto para imprimir ou salvar em PDF (no navegador: Imprimir → Salvar como PDF), com todos os itens, níveis, preços, subtotais, total, reserva e cronograma de pagamentos.</p>`;
  }

  // ---------- números (sem redesenhar campos, para não perder o foco)
  function valores() {
    const r = calc(), cr = cronograma(st.etapas, st.inicio), meses = r.prazoSem / 4.345;
    k('area').textContent = m2(r.areaEq);
    k('areaFl').textContent = `térreo ${m2(r.areaG)} · superior ${m2(r.areaU)} · média casa ${brl2(r.precoMedio)}/m²`;
    k('total').textContent = brl(r.total);
    k('totalRes').textContent = `com ${num(+st.reserva || 0, 1)}% de reserva: ${brl(r.comReserva)}`;
    k('prazo').textContent = `${num(r.prazoSem, 1)} semanas`;
    k('fim').textContent = `≈ ${num(meses, 1)} meses · término ${dataBR(cr.at(-1)?.dataFim)}`;
    k('exec').textContent = `${brl(r.executado)} · ${num(r.total ? r.executado / r.total * 100 : 0, 0)}%`;
    k('pago').textContent = `pago ${brl(r.pago)}`;
    const al = [];
    if (Math.abs(r.somaPct - 100) > .01) al.push(['r', `As etapas somam ${num(r.somaPct, 1)}% do valor (deveria ser 100%).`]);
    if (r.adiantado > Math.max(500, r.total * .01)) al.push(['r', `Pagamento à frente do executado em ${brl(r.adiantado)}. Segure os próximos pagamentos até a medição alcançar.`]);
    const sem = r.linhas.filter(l => l.fator && !l.preco);
    if (sem.length) al.push(['a', `${sem.length} item(ns) com preço zero: ${sem.slice(0, 3).map(l => l.nome).join(', ')}${sem.length > 3 ? '…' : ''}.`]);
    const ap = +st.areaProjeto;
    if (ap > 0) {
      const d = (r.areaEq - ap) / ap * 100;
      al.push([Math.abs(d) > 3 ? 'a' : 'ok', `Área do projeto: ${m2(ap)}. O modelo considera ${m2(r.areaEq)} na casa (${d > 0 ? '+' : ''}${num(d, 1)}%). ` +
        (Math.abs(d) > 3 ? 'Combine no contrato qual área vale e como entram varandas e garagem.' : 'Diferença pequena.')]);
    }
    k('alertas').innerHTML = al.map(([c, t]) => `<div class="alerta ${c}">${esc(t)}</div>`).join('');
    if (st.aba === 'itens') {
      r.linhas.forEach(l => {
        const id = CSS.escape(l.id), c = k('c-' + l.id); if (!c) return;
        c.textContent = l.fator ? brl(l.custo) : 'fora';
        const card = pn.querySelector(`.it[data-id="${id}"]`); card.classList.toggle('fora', !l.fator); card.classList.toggle('on', l.id === escolhido);
        k('ed-' + l.id).hidden = !l.editado;
        const cf = st.itens[l.id] || {};
        const q = pn.querySelector(`[data-q="${id}"]`); if (document.activeElement !== q) q.value = l.qtdEditada ? numIn(l.qtd) : '';
        const nv = pn.querySelector(`[data-nivel="${id}"]`); rotularOpcoes(nv); if (document.activeElement !== nv) nv.value = l.fator ? (cf.nivel && cf.nivel !== 'fora' ? cf.nivel : '') : 'fora';
        const p = pn.querySelector(`[data-preco="${id}"]`); p.disabled = l.nivel !== 'custom' || !l.fator;
        if (document.activeElement !== p) p.value = l.nivel === 'custom' ? numIn(cf.preco) : numIn(l.preco);
        p.placeholder = l.nivel === 'custom' ? 'digite' : '';
      });
      Object.keys(GRUPOS).forEach(g => { const e = k('g-' + g); if (e) e.textContent = brl(r.porGrupo[g].custo); });
    }
    if (st.aba === 'et') {
      const tot = Math.max(1, r.prazoSem);
      cr.forEach((e, i) => {
        const re = r.etapas[i];
        k('ev-' + i).textContent = brl(re.valor);
        k('ed-' + i).textContent = `sem ${num(e.semIni, 1)}–${num(e.semFim, 1)} · ${dataBR(e.dataIni)} a ${dataBR(e.dataFim)} · ${NOME_FL[e.local]}`;
        const g = k('g-' + i); g.style.left = (e.semIni / tot * 100) + '%'; g.style.width = Math.max(1, (e.semFim - e.semIni) / tot * 100) + '%';
        g.innerHTML = `<u style="width:${re.exec}%"></u>`;
        pn.querySelector(`[data-et="${i}"]`).classList.toggle('on', !!(destaqueLocal && destaqueLocal.i === i));
      });
      k('somaPct').textContent = num(r.somaPct, 1) + '%'; k('somaSem').textContent = num(r.prazoSem, 1) + ' sem';
      k('execPct').textContent = num(r.total ? r.executado / r.total * 100 : 0, 0) + '%'; k('pagoTot').textContent = brl(r.pago);
    }
    if (st.aba === 'qtd') {
      let tot = 0, algum = false;
      QTD.forEach(q => { const p = +st.servico[q.id]; const v = p > 0 ? p * q.qtd : 0; if (p > 0) algum = true; tot += v; k('qs-' + q.id).textContent = p > 0 ? brl(v) : '—'; });
      const casa = r.porGrupo.G.custo + r.porGrupo.U.custo;
      k('qsTot').textContent = algum ? brl(tot) : '—';
      k('qsComp').textContent = algum ? `Por serviço: ${brl(tot)} (≈ ${brl2(r.areaEq ? tot / r.areaEq : 0)}/m² da casa). Pelos itens da casa (térreo + superior): ${brl(casa)}. ` +
        (tot > casa ? `Pelo m² sai ${brl(tot - casa)} mais barato.` : `Por serviço sai ${brl(casa - tot)} mais barato.`) : 'Sem preços unitários: só as quantidades para conferência.';
    }
    if (st.aba === 'cen') {
      const eqTot = r.linhas.reduce((s, l) => s + l.eq, 0), res = 1 + (+st.reserva || 0) / 100;
      const lista = [...new Set([300, 350, 400, 450, 500, 550, 600, ...Object.values(st.niveis).map(Number)])].filter(v => v > 0).sort((a, b) => a - b);
      k('cen').innerHTML = lista.map(p => { const t = eqTot * p; return `<tr><td>${brl(p)}</td><td class="n">${brl(t)}</td><td class="n">${brl(t * res)}</td><td class="n">${brl(meses ? t * res / meses : 0)}</td></tr>`; }).join('') +
        `<tr class="on"><td><b>Sua escolha</b></td><td class="n"><b>${brl(r.total)}</b></td><td class="n">${brl(r.comReserva)}</td><td class="n">${brl(meses ? r.comReserva / meses : 0)}</td></tr>`;
    }
    if (st.aba === 'orc') {
      k('orcRes').innerHTML = Object.entries(GRUPOS).map(([g, n]) => `<tr><td>${n}</td><td class="n">${m2(r.porGrupo[g].area)}</td><td class="n">${brl(r.porGrupo[g].custo)}</td></tr>`).join('') +
        `<tr><td><b>Total</b></td><td></td><td class="n"><b>${brl(r.total)}</b></td></tr><tr><td>Com reserva de ${num(+st.reserva || 0, 1)}%</td><td></td><td class="n">${brl(r.comReserva)}</td></tr>`;
    }
    atualizar3D(r);
  }

  // ---------- eventos
  pn.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (d.a === 'filtro') { filtro = t.value.trim().toLowerCase(); const pos = t.selectionStart; render(); const f = pn.querySelector('[data-a="filtro"]'); f.focus(); try { f.setSelectionRange(pos, pos); } catch (x) {} return; }
    if (d.nv) { const v = lerDec(t.value); st.niveis[d.nv] = v === '' ? 0 : v; }
    else if (d.f === 'nivelCasa' || d.f === 'inicio') st[d.f] = t.value;
    else if (d.f) { const v = lerDec(t.value); st[d.f] = v; }
    else if (d.e) st.etapas[+d.i][d.e] = +t.value || 0;
    else if (d.m) { const id = st.etapas[+d.i].id; st.medicao[id] = {...st.medicao[id], [d.m]: +t.value || 0}; }
    else if (d.s) st.servico[d.s] = lerDec(t.value);
    else if (d.q) { cfg(d.q).qtd = lerDec(t.value); limparCfg(d.q); }
    else if (d.nivel !== undefined) definirNivel(d.nivel, t.value);
    else if (d.preco) { cfg(d.preco).preco = lerDec(t.value); }
    else if (d.gnivel !== undefined) { if (!t.value) return; ITENS.filter(i => i.grupo === d.gnivel).forEach(i => definirNivel(i.id, t.value)); t.value = ''; }
    else if (d.d) st.dados[d.d] = t.value;
    else return;
    salvar(); valores();
  });
  pn.addEventListener('click', e => {
    const t = e.target.closest('button,.it,.etc'); if (!t) return;
    const a = t.dataset.a;
    if (a === 'fechar') { abrir(false); fecharPop(); }
    else if (a === 'orcamento') baixar(`orcamento-obra-${hoje()}.html`, docOrcamento(), 'text/html');
    else if (a === 'relatorio') baixar(`relatorio-obra-${hoje()}.html`, relatorio(), 'text/html');
    else if (a === 'csv') baixar(`obra-${hoje()}.csv`, '\ufeff' + csv(), 'text/csv');
    else if (a === 'backup') baixar(`backup-obra-${hoje()}.json`, JSON.stringify(montarBackup(), null, 2), 'application/json');
    else if (a === 'importar') k('arquivo').click();
    else if (a === 'limpar') { if (confirm('Apagar tudo o que foi editado (preços, níveis, itens, etapas, medição, pagamentos e dados do orçamento) e voltar aos padrões?')) { Object.keys(st).forEach(x => delete st[x]); Object.assign(st, padrao()); escolhido = null; salvar(); render(); } }
    else if (a === 'aplicarTodos') { if (confirm('Usar o nível da casa em TODOS os itens? Níveis e preços personalizados de cada item serão removidos (quantidades e fatores ficam).')) { Object.keys(st.itens).forEach(id => { if (st.itens[id].nivel !== 'fora') { delete st.itens[id].nivel; delete st.itens[id].preco; } limparCfg(id); }); salvar(); render(); } }
    else if (a === 'salvarJa') { salvar(); t.textContent = '✓ Salvo'; setTimeout(() => { t.textContent = 'Salvar valores'; }, 1500); }
    else if (t.dataset.aba) { st.aba = t.dataset.aba; destaqueLocal = null; salvar(); render(); }
    else if (t.dataset.ver) ctx.definirCena(t.dataset.ver);
    else if (t.dataset.reset) { delete st.itens[t.dataset.reset]; salvar(); valores(); }
    else if (t.classList.contains('it') && !e.target.closest('input,select,button,label')) escolher(t.dataset.id, false);
    else if (t.classList.contains('etc') && t.dataset.et !== undefined && !e.target.closest('input,label')) destacarLocal(+t.dataset.et);
  });
  k('arquivo').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text()); if (typeof d !== 'object' || !d) throw new Error('arquivo inválido');
      const avisos = importar(d); salvar(); render();
      alert('Backup importado.' + (avisos.length ? '\n\nAtenção:\n• ' + avisos.slice(0, 12).join('\n• ') : ''));
    } catch (x) { alert('Não consegui ler esse backup: ' + x.message); }
    e.target.value = '';
  });

  // ---------- nível de cada item: '' = nível da casa · baixa · moderada (Média) · alta · custom · fora
  const OPCOES = ['', 'baixa', 'moderada', 'alta', 'custom', 'fora'];
  const nomeOpcao = n => n === '' ? `Padrão da casa (${NOME_NIVEL[st.nivelCasa]})` : n === 'custom' ? 'Personalizado' : n === 'fora' ? 'Fora (não cobrar)' : `${NOME_NIVEL[n]} · ${brl2(st.niveis[n])}`;
  function rotularOpcoes(sel) { [...sel.options].forEach(o => { const t = nomeOpcao(o.value); if (o.textContent !== t) o.textContent = t; }); }
  function definirNivel(id, v, preco) {
    const it = POR_ID.get(id), c = cfg(id);
    if (v === 'fora') { c.nivel = 'fora'; delete c.preco; delete c.fator; }
    else {
      const comecaFora = (it.fatorPadrao ?? (it.tipo === 'vazio' ? 0 : 100)) === 0;
      if (comecaFora) c.fator = 100; else delete c.fator;
      if (v) c.nivel = v; else delete c.nivel;
      if (v === 'custom') { if (preco !== undefined) c.preco = preco; } else delete c.preco;
    }
    limparCfg(id);
  }
  // janelinha ao clicar num cômodo na planta
  const pop = document.createElement('div'); pop.id = 'obraPop'; pop.hidden = true; document.body.appendChild(pop);
  let popId = null;
  function fecharPop() { pop.hidden = true; popId = null; }
  function desenharPop() {
    if (!popId) return;
    const l = calc().linhas.find(x => x.id === popId); if (!l) return fecharPop();
    const cf = st.itens[popId] || {}, atual = !l.fator ? 'fora' : (cf.nivel && cf.nivel !== 'fora' ? cf.nivel : '');
    const b = n => `<button data-pn="${n}" class="${atual === n || (atual === '' && n === st.nivelCasa) ? 'on' : ''}"><b>${NOME_NIVEL[n]}</b><span>${n === 'fora' ? 'não cobrar' : brl2(st.niveis[n]) + '/m²'}</span></button>`;
    pop.innerHTML = `<div class="t"><div><b>${esc(l.nome)}</b></div><button data-pa="x" aria-label="Fechar">✕</button></div>
      <small>${num(l.qtd)} ${l.un} · ${NOME_FL[l.fl]}${atual === '' && l.fator ? ' · usando o nível da casa' : ''}</small>
      <div class="g">${b('baixa')}${b('moderada')}${b('alta')}${b('fora')}</div>
      <div class="c"><input inputmode="decimal" data-pc placeholder="Personalizado R$/m²" value="${l.nivel === 'custom' && l.fator ? numIn(cf.preco) : ''}" class="${l.nivel === 'custom' && l.fator ? 'on' : ''}"><button data-pa="custom">Usar</button></div>
      <div class="rod"><span>${l.fator ? `${brl2(l.preco)}/m² · <b>${brl(l.custo)}</b>` : 'fora do orçamento'}</span><a href="#" data-pa="lista" style="color:var(--acc)">ver na lista</a></div>`;
  }
  function abrirPop(id, x, y) {
    popId = id; desenharPop(); pop.hidden = false;
    const w = pop.offsetWidth, h = pop.offsetHeight, limX = aberto && innerWidth > 700 ? pn.getBoundingClientRect().left - 8 : innerWidth - 8;
    pop.style.left = Math.max(8, Math.min(x + 14, limX - w)) + 'px'; pop.style.top = Math.max(8, Math.min(y + 14, innerHeight - h - 8)) + 'px';
  }
  pop.addEventListener('click', e => {
    const t = e.target.closest('[data-pn],[data-pa]'); if (!t || !popId) return; e.preventDefault();
    if (t.dataset.pn) definirNivel(popId, t.dataset.pn === st.nivelCasa && !(st.itens[popId] || {}).nivel ? '' : t.dataset.pn);
    else if (t.dataset.pa === 'x') return fecharPop();
    else if (t.dataset.pa === 'lista') { const id = popId; fecharPop(); filtro = ''; if (st.aba !== 'itens') st.aba = 'itens'; render(); const el = pn.querySelector(`.it[data-id="${CSS.escape(id)}"]`); if (el) el.scrollIntoView({block: 'center'}); return; }
    else if (t.dataset.pa === 'custom') { const v = lerDec(pop.querySelector('[data-pc]').value); if (v === '') { pop.querySelector('[data-pc]').focus(); return; } definirNivel(popId, 'custom', v); }
    salvar(); valores(); desenharPop();
  });
  pop.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-pc]')) pop.querySelector('[data-pa="custom"]').click(); if (e.key === 'Escape') fecharPop(); });

  // backup legível (versão 3): uma linha por item com m², m² do projeto, m² do modelo, dificuldade e preço personalizado
  function montarBackup() {
    const {itens, sel, salvoEm, aba, ...resto} = st;
    return {versao: 3, comoEditar: 'Edite "m2", "dificuldade" (Padrão da casa, Baixa, Média, Alta, Personalizado ou Fora) e "precoPersonalizado" de cada item; depois use Importar backup. m2Projeto e m2Modelo3D são só referência.',
      niveis: st.niveis, nivelCasa: st.nivelCasa, reserva: st.reserva, areaProjeto: st.areaProjeto, inicio: st.inicio,
      itens: linhasBackup(ITENS, st), etapas: st.etapas, medicao: st.medicao, servico: st.servico, dados: st.dados};
  }
  function importar(d) {
    const base = padrao(), avisos = [];
    let cfgs;
    if (Array.isArray(d.itens)) ({cfgs} = lerLinhasBackup(d.itens, ITENS), avisos.push(...lerLinhasBackup(d.itens, ITENS).avisos));
    else {
      cfgs = d.itens || (d.sel ? Object.fromEntries(Object.entries(d.sel).map(([id, f]) => [id, {fator: f}])) : {});
      // versões antigas: fatores 50%/75% (ou ajustes de % para "acertar" a área) não existem mais; a área agora vem do projeto
      Object.entries(cfgs).forEach(([id, c]) => { if (c.fator !== undefined && c.fator !== 0 && c.fator !== 100) { delete c.fator; avisos.push(`${POR_ID.get(id)?.nome || id}: fator antigo removido (a área agora segue o projeto)`); } else if (c.fator === 0 && POR_ID.get(id)?.fatorPadrao !== 0) { c.nivel = 'fora'; delete c.fator; } });
    }
    Object.keys(st).forEach(x => delete st[x]);
    Object.assign(st, base, {
      niveis: {...NIVEIS_PADRAO, ...(d.niveis || {})}, nivelCasa: d.nivelCasa || base.nivelCasa, reserva: d.reserva ?? base.reserva, areaProjeto: d.areaProjeto ?? '',
      inicio: d.inicio || base.inicio, itens: cfgs, etapas: Array.isArray(d.etapas) && d.etapas.length ? d.etapas : base.etapas,
      medicao: d.medicao || {}, servico: d.servico || {}, dados: {...base.dados, ...(d.dados || {})}});
    return avisos;
  }

  function escolher(id, rolar = true) {
    escolhido = escolhido === id ? null : id; destaqueLocal = null;
    const it = POR_ID.get(id);
    if (it && escolhido) {
      const alvo = it.fl === 'U' ? 'planta-superior' : it.fl === 'C' ? 'casa-completa' : 'planta-terreo';
      if (ctx.getCena() !== alvo || ctx.getModo() !== 'orbita') ctx.definirCena(alvo);
    }
    if (st.aba !== 'itens') { st.aba = 'itens'; render(); } else valores();
    const el = pn.querySelector(`.it[data-id="${CSS.escape(id)}"]`); if (el && escolhido && rolar) el.scrollIntoView({block: 'nearest'});
  }
  function destacarLocal(i) {
    const e = st.etapas[i]; if (!e) return;
    destaqueLocal = destaqueLocal && destaqueLocal.i === i ? null : {i, local: e.local}; escolhido = null;
    if (destaqueLocal) ctx.definirCena(e.local === 'U' ? 'planta-superior' : e.local === 'C' ? 'casa-completa' : 'planta-terreo');
    valores();
  }

  // ---------- camadas no 3D (só com a aba aberta)
  const camada = new THREE.Group(); camada.name = 'Obra (destaques)'; camada.visible = false; scene.add(camada);
  const mat = (c, o) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, side: THREE.DoubleSide});
  const MAT = {baixa: mat('#e0c070', .2), moderada: mat('#e0a458', .26), alta: mat('#d9714f', .3), custom: mat('#b98ad6', .26), fora: mat('#8a8f96', .08), sel: mat('#ffcf7a', .55), etapa: mat('#7fc48a', .4)};
  const yDe = it => it.y ?? (it.tipo === 'muro' ? 1.86 : (it.fl === 'U' ? U : it.fl === 'C' ? COBERTURA + .25 : 0) + .04);
  const planos = ITENS.map(it => {
    const y = yDe(it), pos = [], idx = [];
    it.faixas.forEach(([x1, z1, x2, z2]) => { const b = pos.length / 3; pos.push(x1, y, -z1, x2, y, -z1, x2, y, -z2, x1, y, -z2); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, MAT.baixa); m.renderOrder = 20;
    // rótulo no centro da maior faixa (cômodos) ou no centro do retângulo (itens especiais)
    let cx = 0, cz = 0, a = 0; it.faixas.forEach(([x1, z1, x2, z2]) => { const w = (x2 - x1) * (z2 - z1); cx += (x1 + x2) / 2 * w; cz += (z1 + z2) / 2 * w; a += w; });
    const s = rotulo(); s.position.set(cx / a, y + .45, -cz / a);
    camada.add(m, s); return {it, m, s, txt: ''};
  });

  function rotulo() {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 150;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthTest: false, depthWrite: false})); s.renderOrder = 22;
    s.scale.set(1.7, .5, 1); s.userData.cv = cv; return s;
  }
  function escrever(p, l1, l2, l3) {
    const txt = l1 + l2 + l3; if (p.txt === txt) return; p.txt = txt;
    const cv = p.s.userData.cv, g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = 'rgba(18,22,26,.82)'; g.beginPath(); g.roundRect ? g.roundRect(4, 4, 504, 142, 26) : g.rect(4, 4, 504, 142); g.fill();
    g.fillStyle = '#f3f1ec'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 38px Inter, system-ui, sans-serif'; g.fillText(l1, 256, 42, 480);
    g.fillStyle = '#e0a458'; g.font = '700 36px Inter, system-ui, sans-serif'; g.fillText(l2, 256, 90, 480);
    g.fillStyle = 'rgba(243,241,236,.75)'; g.font = '500 26px Inter, system-ui, sans-serif'; g.fillText(l3, 256, 127, 480);
    p.s.material.map.needsUpdate = true;
  }

  const vista = () => { const c = ctx.getCena(); return c === 'planta-superior' ? 'U' : c === 'planta-terreo' ? 'G' : 'C'; };
  function atualizar3D(r) {
    const vis = aberto && ctx.getModo() === 'orbita';
    camada.visible = vis; if (!vis) return;
    r = r || calc();
    const v = vista(), porId = new Map(r.linhas.map(l => [l.id, l]));
    planos.forEach(p => {
      const l = porId.get(p.it.id), mostra = p.it.fl === v;
      p.m.visible = p.s.visible = mostra; if (!mostra) return;
      const naEtapa = destaqueLocal && (destaqueLocal.local === 'T' ? p.it.grupo !== 'E' : destaqueLocal.local === p.it.fl);
      p.m.material = p.it.id === escolhido ? MAT.sel : naEtapa && l.fator ? MAT.etapa : !l.fator ? MAT.fora : MAT[l.nivel] || MAT.baixa;
      p.s.visible = l.qtd >= 2.5 || p.it.id === escolhido;
      escrever(p, l.nome.replace(/ \(.*\)$/, ''), l.fator ? `${num(l.eq, 1)} m² · ${brl(l.custo)}` : `${num(l.qtd, 1)} m² · fora`,
        l.fator ? `${NOME_NIVEL[l.nivel]} · ${brl2(l.preco)}/m²` : 'não cobrado');
    });
  }

  // clique na planta: escolhe o item (arrastar continua girando a vista)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pt = new THREE.Vector3();
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY, t: performance.now()}; });
  canvas.addEventListener('pointerup', e => {
    if (!aberto || !down || ctx.getModo() !== 'orbita') return;
    const moveu = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 600; down = null; if (moveu) return;
    const rc = canvas.getBoundingClientRect(); ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const v = vista();
    // testa primeiro os itens especiais (muro, escada, pergolado, telhado), depois os cômodos
    const cand = ITENS.filter(i => i.fl === v).sort((a, b) => (a.tipo === 'muro' || a.tipo === 'especial' ? 0 : 1) - (b.tipo === 'muro' || b.tipo === 'especial' ? 0 : 1));
    for (const it of cand) {
      if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -yDe(it)), pt)) continue;
      const x = pt.x, z = -pt.z;
      if (it.faixas.some(([x1, z1, x2, z2]) => x >= x1 && x <= x2 && z >= z1 && z <= z2)) { if (escolhido !== it.id) escolher(it.id); abrirPop(it.id, e.clientX, e.clientY); return; }
    }
    fecharPop(); if (escolhido) { escolhido = null; valores(); }
  });

  // a cada quadro: esconde os nomes normais com a aba aberta (os rótulos da obra já têm o nome)
  function quadro() {
    if (!aberto) return;
    const vis = ctx.getModo() === 'orbita';
    if (vis) labels.forEach(l => { l.visible = false; });
    if (camada.visible !== vis) atualizar3D();
    if (vis && quadro.cena !== ctx.getCena()) { quadro.cena = ctx.getCena(); atualizar3D(); }
  }

  // ---------- exportações
  function csv() {
    const r = calc(), cr = cronograma(st.etapas, st.inicio), L = [];
    const c = v => typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : '"' + String(v ?? '').replace(/"/g, '""') + '"';
    L.push([c('Orçamento da parte cinza'), c(dataBR(hoje()))].join(';'));
    L.push([c('Nível'), c('R$/m²')].join(';')); ['baixa', 'moderada', 'alta'].forEach(n => L.push([c(NOME_NIVEL[n]), c(+st.niveis[n])].join(';')));
    L.push('', ['Grupo', 'Item', 'Quantidade', 'Un', 'Dificuldade', 'R$/un', 'Total (R$)'].map(c).join(';'));
    r.linhas.forEach(l => L.push([GRUPOS[l.grupo], l.nome, l.qtd, l.un, l.fator ? NOME_NIVEL[l.nivel] : 'Fora', l.fator ? l.preco : 0, l.custo].map(c).join(';')));
    L.push([c(''), c('TOTAL'), '', '', '', '', c(r.total)].join(';'), [c(''), c(`Total com reserva de ${st.reserva}%`), '', '', '', '', c(r.comReserva)].join(';'));
    L.push('', ['Etapa', 'Onde', '% do valor', 'Valor (R$)', 'Semanas', 'Início', 'Fim', 'Executado (%)', 'Executado (R$)', 'Pago (R$)'].map(c).join(';'));
    r.etapas.forEach((e, i) => L.push([e.nome, NOME_FL[e.local], e.pct, e.valor, e.sem, dataBR(cr[i].dataIni), dataBR(cr[i].dataFim), e.exec, e.executado, e.pago].map(c).join(';')));
    return L.join('\r\n');
  }
  const CSS_DOC = `body{font:12.5px/1.45 Inter,system-ui,sans-serif;color:#1d1f22;max-width:980px;margin:24px auto;padding:0 18px}h1{font-size:21px;margin:0}h2{font-size:14.5px;margin:20px 0 6px;border-bottom:2px solid #e0a458;padding-bottom:3px}
.cab{display:flex;justify-content:space-between;gap:20px;align-items:flex-start;border-bottom:1px solid #ddd;padding-bottom:12px}.cab div{font-size:12px;color:#444}
.k{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}.k div{border:1px solid #ddd;border-radius:10px;padding:8px 10px}.k span{display:block;font-size:11px;color:#666}.k b{font-size:15px}
table{width:100%;border-collapse:collapse}th,td{padding:4px 6px;border-bottom:1px solid #e9e9e9;text-align:left}th{font-size:11px;color:#555;background:#faf7f2}.n{text-align:right;white-space:nowrap}
tr.sub td{font-weight:700;background:#f6f3ee}tr.tot td{font-weight:800;font-size:14px;border-top:2px solid #1d1f22}tr.fora td{color:#999}
.bar{height:8px;background:#eee;border-radius:4px;position:relative;min-width:110px}.bar i{position:absolute;top:0;bottom:0;background:#e0a458;border-radius:4px}.bar u{position:absolute;top:0;bottom:0;left:0;background:#5fa36a;border-radius:4px}
.nota{color:#666;font-size:11px}.ass{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:50px}.ass div{border-top:1px solid #333;padding-top:4px;text-align:center;font-size:12px}
.pauta li{margin:3px 0}@media print{body{margin:0}h2{break-after:avoid}tr{break-inside:avoid}}`;
  function tabelaItens(r) {
    let n = 0;
    return `<table><thead><tr><th>#</th><th>Item</th><th class="n">Quantidade</th><th>Dificuldade</th><th class="n">R$/un</th><th class="n">Total</th></tr></thead><tbody>
      ${Object.entries(GRUPOS).map(([g, nome]) => {
        const ls = r.linhas.filter(l => l.grupo === g);
        return `<tr class="sub"><td colspan="5">${nome}</td><td class="n">${brl2(r.porGrupo[g].custo)}</td></tr>` + ls.map(l => `<tr class="${l.fator ? '' : 'fora'}"><td>${++n}</td><td>${esc(l.nome)}${l.servico ? `<br><span class="nota">${esc(l.servico)}</span>` : ''}</td>
          <td class="n">${num(l.qtd)} ${l.un}</td><td>${l.fator ? NOME_NIVEL[l.nivel] : 'Fora'}</td><td class="n">${l.fator ? brl2(l.preco) : '—'}</td><td class="n">${l.fator ? brl2(l.custo) : '—'}</td></tr>`).join('');
      }).join('')}
      <tr class="tot"><td colspan="5">Total</td><td class="n">${brl2(r.total)}</td></tr>
      <tr><td colspan="5">Reserva para imprevistos (${num(+st.reserva || 0, 1)}%)</td><td class="n">${brl2(r.comReserva - r.total)}</td></tr>
      <tr class="tot"><td colspan="5">Total com reserva</td><td class="n">${brl2(r.comReserva)}</td></tr></tbody></table>`;
  }
  function docOrcamento() {
    const r = calc(), cr = cronograma(st.etapas, st.inicio), d = st.dados;
    const val = new Date(); val.setDate(val.getDate() + (+d.validade || 0));
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Orçamento · parte cinza · ${dataBR(hoje())}</title><style>${CSS_DOC}</style></head><body>
<div class="cab"><div><h1>Orçamento · construção da parte cinza</h1>Casa Jardim das Flores · lote 13, quadra 02<br>Sobrado em alvenaria convencional · ${m2(r.areaEq)} de área construída considerada</div>
<div><b>Data:</b> ${dataBR(hoje())}<br><b>Validade:</b> ${d.validade ? `${esc(d.validade)} dias (até ${val.toLocaleDateString('pt-BR')})` : '—'}<br><b>Contratante:</b> ${esc(d.contratante) || '—'}<br><b>Empreiteiro:</b> ${esc(d.empreiteiro) || '—'}<br><b>Escopo do preço:</b> ${esc(d.escopo)}</div></div>
<div class="k"><div><span>Total</span><b>${brl2(r.total)}</b></div><div><span>Total com reserva (${num(+st.reserva || 0, 1)}%)</span><b>${brl2(r.comReserva)}</b></div>
<div><span>Preço médio da casa</span><b>${brl2(r.precoMedio)}/m²</b></div><div><span>Prazo estimado</span><b>${num(r.prazoSem, 1)} semanas</b><br>${dataBR(cr[0]?.dataIni)} a ${dataBR(cr.at(-1)?.dataFim)}</div></div>
<h2>Preço por nível de dificuldade</h2><table><tbody><tr><td>Baixa</td><td class="n">${brl2(st.niveis.baixa)}/m²</td><td>Média</td><td class="n">${brl2(st.niveis.moderada)}/m²</td><td>Alta</td><td class="n">${brl2(st.niveis.alta)}/m²</td><td>Personalizado</td><td class="n">por item</td></tr></tbody></table>
<h2>Itens</h2>${tabelaItens(r)}
<h2>Cronograma físico-financeiro (pagamento por medição)</h2><table><thead><tr><th>Etapa</th><th>Onde</th><th class="n">%</th><th class="n">Valor</th><th class="n">Início</th><th class="n">Fim</th></tr></thead><tbody>
${r.etapas.map((e, i) => `<tr><td>${i + 1}. ${esc(e.nome)}</td><td>${NOME_FL[e.local]}</td><td class="n">${num(e.pct, 1)}%</td><td class="n">${brl2(e.valor)}</td><td class="n">${dataBR(cr[i].dataIni)}</td><td class="n">${dataBR(cr[i].dataFim)}</td></tr>`).join('')}
<tr class="tot"><td colspan="3">Total</td><td class="n">${brl2(r.total)}</td><td colspan="2"></td></tr></tbody></table>
<h2>Condições e observações</h2><p>${esc(d.obs || 'Pagamento por medição do serviço executado. Mudanças de escopo só com aditivo por escrito (valor e prazo).').replace(/\n/g, '<br>')}</p>
<p class="nota">Quantidades medidas no modelo 3D (eixos das paredes; muros em m² de face com 1,80 m; escada e pergolado em m² de projeção; telhado em m² de cobertura) e conferíveis em obra. Para o contrato, vale a área do projeto aprovado${st.areaProjeto ? ` (${m2(+st.areaProjeto)})` : ''}.</p>
<div class="ass"><div>Contratante${d.contratante ? '<br>' + esc(d.contratante) : ''}</div><div>Empreiteiro${d.empreiteiro ? '<br>' + esc(d.empreiteiro) : ''}</div></div>
</body></html>`;
  }
  function relatorio() {
    const r = calc(), cr = cronograma(st.etapas, st.inicio), meses = r.prazoSem / 4.345;
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Reunião de obra · ${dataBR(hoje())}</title><style>${CSS_DOC}</style></head><body>
<h1>Casa Jardim das Flores · acompanhamento da obra</h1><div class="nota">Reunião de ${dataBR(hoje())} · gerado pela aba Obra do modelo 3D</div>
<div class="k"><div><span>Total contratado (estimado)</span><b>${brl(r.total)}</b><br>com reserva ${brl(r.comReserva)}</div><div><span>Executado</span><b>${brl(r.executado)}</b> (${num(r.total ? r.executado / r.total * 100 : 0, 0)}%)</div>
<div><span>Pago</span><b>${brl(r.pago)}</b><br>${r.adiantado > 0 ? 'à frente do executado: ' + brl(r.adiantado) : 'saldo do executado: ' + brl(-r.adiantado)}</div><div><span>Prazo</span><b>${num(r.prazoSem, 1)} sem (≈ ${num(meses, 1)} meses)</b><br>${dataBR(cr[0]?.dataIni)} a ${dataBR(cr.at(-1)?.dataFim)}</div></div>
<h2>Etapas, prazos e medição</h2><table><thead><tr><th>Etapa</th><th>Onde</th><th class="n">%</th><th class="n">Valor</th><th class="n">Período</th><th>Andamento</th><th class="n">Executado</th><th class="n">Pago</th></tr></thead><tbody>
${r.etapas.map((e, i) => `<tr><td>${esc(e.nome)}</td><td>${NOME_FL[e.local]}</td><td class="n">${num(e.pct, 1)}%</td><td class="n">${brl(e.valor)}</td><td class="n">${dataBR(cr[i].dataIni)} a ${dataBR(cr[i].dataFim)}</td>
<td><div class="bar"><i style="left:${cr[i].semIni / Math.max(1, r.prazoSem) * 100}%;width:${Math.max(1, (cr[i].semFim - cr[i].semIni) / Math.max(1, r.prazoSem) * 100)}%"></i></div><div class="bar" style="margin-top:3px"><u style="width:${e.exec}%"></u></div></td><td class="n">${e.exec}%</td><td class="n">${brl(e.pago)}</td></tr>`).join('')}</tbody></table>
<h2>Itens do orçamento</h2>${tabelaItens(r)}
<h2>Pauta sugerida</h2><ol class="pauta"><li>Conferir o andamento de cada etapa (fotos, medição em obra) e atualizar o % executado.</li>
<li>Comparar pago × executado e liberar só o que foi medido.</li><li>Prazos: etapas atrasadas, causas (clima, material, equipe) e plano para recuperar.</li>
<li>Mudanças de escopo: registrar por escrito, com valor e prazo, antes de executar.</li><li>Próximas compras de material e datas de concretagem (corpos de prova).</li></ol>
</body></html>`;
  }
  function baixar(nome, texto, tipo) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], {type: tipo + ';charset=utf-8'})); a.download = nome;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  if (new URLSearchParams(location.search).get('obra') === '1') setTimeout(() => abrir(true), 0);
  return {quadro, abrir, abrirPop};
}

function hoje() { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
function proximaSegunda() { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return d.toISOString().slice(0, 10); }
