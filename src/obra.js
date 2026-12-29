// Aba "Obra": orçamento e acompanhamento da parte cinza, ligado ao modelo 3D.
// Preço por m² editável, fator por ambiente (100% / 50% / fora), etapas com prazo, medição e pagamentos,
// quantitativos para conferir o preço global e relatório para reunião. Nada aqui altera o desenho da casa:
// os destaques são camadas transparentes que só aparecem com a aba aberta.
import * as THREE from 'three';
import {U, ZONAS, COBERTURA} from './config.js';
import {areasPorAmbiente, quantitativos, ETAPAS_PADRAO, cronograma, resumo, LAJE_COBERTURA, EXTERNOS} from './obra-calculo.js';

const CHAVE = 'casa.obra';
const brl = v => (isFinite(v) ? v : 0).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL', maximumFractionDigits: 0});
const num = (v, d = 2) => (isFinite(v) ? v : 0).toLocaleString('pt-BR', {maximumFractionDigits: d});
const m2 = v => num(v) + ' m²';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const dataBR = iso => iso ? iso.split('-').reverse().join('/') : '';
const NOME_FL = {G: 'Térreo', U: 'Superior', C: 'Cobertura', T: 'Casa toda'};

const ESTILO = `
#obra{position:fixed;top:62px;right:10px;bottom:10px;width:min(480px,calc(100vw - 20px));background:rgba(18,22,26,.95);border:1px solid rgba(255,255,255,.14);
  border-radius:14px;z-index:13;display:flex;flex-direction:column;overflow:hidden;font-size:13.5px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
#obra[hidden]{display:none}
#obra header{display:flex;align-items:center;gap:8px;padding:12px 14px 8px}
#obra header h2{font-size:16px;margin:0;flex:1}
#obra header small{opacity:.7;font-weight:400}
#obra .x{min-height:32px;padding:0 10px}
#obra .corpo{overflow:auto;padding:0 14px 14px;flex:1}
#obra .preco{display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center;background:rgba(255,255,255,.05);border-radius:12px;padding:10px 12px;margin-bottom:10px}
#obra .preco label{font-size:12.5px;opacity:.85}
#obra input,#obra select{font:inherit;color:var(--ink);background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:8px;padding:5px 8px;min-height:32px}
#obra input[type=number]{width:96px;text-align:right}
#obra input.pq{width:64px}
#obra input[type=range]{grid-column:1/-1;width:100%;accent-color:var(--acc);padding:0;min-height:22px;background:none;border:0}
#obra .grande{font-size:20px;font-weight:700;width:120px!important}
#obra .kpis{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px}
#obra .kpi{background:rgba(255,255,255,.05);border-radius:12px;padding:9px 11px}
#obra .kpi span{display:block;font-size:12px;opacity:.75}
#obra .kpi b{font-size:17px}
#obra .kpi i{display:block;font-style:normal;font-size:12px;opacity:.75}
#obra .alerta{border-radius:10px;padding:8px 11px;margin-bottom:8px;font-size:13px}
#obra .alerta.r{background:rgba(214,84,70,.22);border:1px solid rgba(214,84,70,.55)}
#obra .alerta.a{background:rgba(224,164,88,.16);border:1px solid rgba(224,164,88,.5)}
#obra .alerta.ok{background:rgba(110,170,110,.16);border:1px solid rgba(110,170,110,.45)}
#obra .sel{background:rgba(224,164,88,.12);border:1px solid rgba(224,164,88,.45);border-radius:12px;padding:9px 11px;margin-bottom:10px}
#obra .sel .bt{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}
#obra .sel button{min-height:30px;font-size:13px}
#obra nav{display:flex;gap:4px;margin:4px 0 8px;flex-wrap:wrap}
#obra nav button{min-height:32px;font-size:13px;flex:1}
#obra table{width:100%;border-collapse:collapse}
#obra th{font-weight:600;font-size:12px;opacity:.75;text-align:left;padding:4px 4px;border-bottom:1px solid rgba(255,255,255,.12)}
#obra td{padding:5px 4px;border-bottom:1px solid rgba(255,255,255,.06);vertical-align:middle}
#obra td.n,#obra th.n{text-align:right;white-space:nowrap}
#obra tr.amb{cursor:pointer}
#obra tr.amb:hover,#obra tr.et:hover{background:rgba(255,255,255,.05)}
#obra tr.on{background:rgba(224,164,88,.16)!important}
#obra tr.fora td{opacity:.45}
#obra tr.sub td{font-weight:700;border-bottom:1px solid rgba(255,255,255,.18)}
#obra .gantt{position:relative;height:6px;background:rgba(255,255,255,.07);border-radius:3px;margin-top:4px}
#obra .gantt i{position:absolute;top:0;bottom:0;background:var(--acc);border-radius:3px;opacity:.85}
#obra .gantt u{position:absolute;top:0;bottom:0;left:0;background:#7fc48a;border-radius:3px;text-decoration:none}
#obra .nota{font-size:12px;opacity:.72;margin:8px 0}
#obra .rodape{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
#obra .rodape button{min-height:34px;font-size:13px}
#obra .tag{display:inline-block;font-size:11px;padding:1px 6px;border-radius:6px;background:rgba(255,255,255,.1);margin-left:4px;opacity:.85}
#obra .etc{background:rgba(255,255,255,.04);border-radius:12px;padding:9px 11px;margin-bottom:7px;cursor:pointer;border:1px solid transparent}
#obra .etc.on{border-color:rgba(127,196,138,.7);background:rgba(127,196,138,.1)}
#obra .etc .t{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
#obra .etc .t span{white-space:nowrap;color:var(--acc);font-weight:600}
#obra .etc.tot .t span{color:var(--ink);font-weight:400;white-space:normal;text-align:right}
#obra .etc small{display:block;opacity:.7;font-size:12px;margin-top:3px}
#obra .campos{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:6px}
#obra .campos label{font-size:11px;opacity:.85;display:flex;flex-direction:column;gap:2px}
#obra .campos input{width:100%!important;text-align:right;min-height:30px;padding:3px 6px}
body.obra-aberta #map{display:none}
#bObra.on{background:var(--acc);color:#1b1b1b;border-color:var(--acc)}
@media(max-width:700px){#obra{top:auto;left:6px;right:6px;width:auto;height:60vh;bottom:6px}}
`;

function carregar() { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; } }

export function iniciarObra(ctx) {
  const {scene, camera, canvas, mapWalls, labels} = ctx;
  const AMB = areasPorAmbiente(ZONAS);
  const QTD = quantitativos(AMB, mapWalls);
  const salvo = carregar();
  const st = {
    preco: 400, reserva: 10, areaProjeto: '', inicio: proximaSegunda(), sel: {}, medicao: {}, servico: {}, aba: 'amb',
    ...salvo,
    etapas: (salvo.etapas && salvo.etapas.length ? salvo.etapas : ETAPAS_PADRAO.map(e => ({...e}))),
  };
  let aberto = false, escolhido = null, destaqueLocal = null;
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(st)); } catch (e) {} };

  // ---------- interface
  const estilo = document.createElement('style'); estilo.textContent = ESTILO; document.head.appendChild(estilo);
  const btn = document.getElementById('bObra');
  const pn = document.createElement('aside'); pn.id = 'obra'; pn.hidden = true; pn.setAttribute('aria-label', 'Obra: orçamento e acompanhamento');
  document.body.appendChild(pn);
  pn.innerHTML = `
    <header><h2>Obra <small>· parte cinza</small></h2><button class="x" data-a="fechar" aria-label="Fechar">✕</button></header>
    <div class="corpo">
      <div class="preco">
        <label for="oPreco">Preço do empreiteiro (R$ por m² construído)</label>
        <input id="oPreco" class="grande" type="number" min="0" step="10" data-f="preco">
        <input id="oPrecoR" type="range" min="150" max="900" step="10" aria-label="Preço por m²" data-f="preco">
        <label for="oRes">Reserva para imprevistos (%)</label><input id="oRes" type="number" min="0" max="50" step="1" data-f="reserva">
        <label for="oProj">Área do projeto aprovado (m², opcional)</label><input id="oProj" type="number" min="0" step=".01" placeholder="—" data-f="areaProjeto">
      </div>
      <div class="kpis">
        <div class="kpi"><span>Área construída considerada</span><b data-k="area"></b><i data-k="areaFl"></i></div>
        <div class="kpi"><span>Valor da parte cinza</span><b data-k="total"></b><i data-k="totalRes"></i></div>
        <div class="kpi"><span>Prazo estimado</span><b data-k="prazo"></b><i data-k="fim"></i></div>
        <div class="kpi"><span>Executado · pago</span><b data-k="exec"></b><i data-k="pago"></i></div>
      </div>
      <div data-k="alertas"></div>
      <div data-k="sel"></div>
      <nav>
        <button data-aba="amb">Ambientes</button><button data-aba="et">Etapas e prazos</button>
        <button data-aba="qtd">Quantitativos</button><button data-aba="cen">Cenários</button>
      </nav>
      <div data-k="aba"></div>
      <div class="rodape">
        <button data-a="relatorio">Baixar relatório para reunião</button>
        <button data-a="csv">Exportar planilha (CSV)</button>
        <button data-a="limpar">Restaurar padrões</button>
      </div>
      <p class="nota">Áreas medidas no modelo 3D pelos eixos das paredes (ordem de grandeza). Para o contrato, vale a área do projeto aprovado:
        preencha o campo acima e confira a diferença. Prazos e % por etapa são típicos de sobrado em alvenaria convencional e mudam com equipe,
        clima, liberação de dinheiro e mudanças de escopo. Tudo fica salvo só neste navegador.</p>
    </div>`;
  const $ = s => pn.querySelector(s);
  const k = n => pn.querySelector(`[data-k="${n}"]`);

  function abrir(sim) {
    aberto = sim; pn.hidden = !sim; btn.classList.toggle('on', sim); document.body.classList.toggle('obra-aberta', sim);
    if (sim) { if (ctx.getModo() === 'passear') ctx.definirCena('planta-terreo'); else if (ctx.getCena() === 'casa-completa' || ctx.getCena() === 'fachada') ctx.definirCena('planta-terreo'); render(); }
    else { destaqueLocal = null; ctx.atualizarRotulos(); }
    atualizar3D();
  }
  btn.onclick = () => abrir(!aberto);

  // ---------- cálculos
  const calc = () => resumo({ambientes: AMB, sel: st.sel, preco: +st.preco || 0, reserva: +st.reserva || 0, etapas: st.etapas, medicao: st.medicao});

  function render() {
    $('#oPreco').value = st.preco; $('#oPrecoR').value = st.preco; $('#oRes').value = st.reserva; $('#oProj').value = st.areaProjeto;
    pn.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.aba === st.aba));
    k('aba').innerHTML = st.aba === 'amb' ? htmlAmb() : st.aba === 'et' ? htmlEt() : st.aba === 'qtd' ? htmlQtd() : htmlCen();
    valores();
  }

  function htmlAmb() {
    const linhas = fl => AMB.filter(a => a.fl === fl).map(a => `
      <tr class="amb" data-id="${esc(a.id)}"><td>${esc(a.nome)}${a.tipo === 'coberta' ? '<span class="tag">coberta</span>' : a.tipo === 'vazio' ? '<span class="tag">vazio/descoberto</span>' : ''}</td>
      <td class="n">${num(a.area)}</td>
      <td class="n"><select data-fator="${esc(a.id)}" aria-label="Fator de ${esc(a.nome)}">${[100, 75, 50, 0].map(f => `<option value="${f}">${f ? f + '%' : 'fora'}</option>`).join('')}</select></td>
      <td class="n" data-k="c-${esc(a.id)}"></td></tr>`).join('');
    const bloco = fl => `<tr class="sub"><td>${NOME_FL[fl]}</td><td class="n" data-k="sa-${fl}"></td><td></td><td class="n" data-k="sc-${fl}"></td></tr>${linhas(fl)}`;
    return `<div style="display:flex;gap:6px;margin-bottom:6px"><button data-ver="planta-terreo">Ver térreo</button><button data-ver="planta-superior">Ver superior</button></div>
      <p class="nota" style="margin-top:0">Clique num cômodo na planta (ou na lista) para ver área e custo. O fator define quanto da área o empreiteiro cobra:
      áreas cobertas abertas (garagem, varandas, gourmet) costumam ser negociadas a 50%.</p>
      <table><thead><tr><th>Ambiente</th><th class="n">m²</th><th class="n">Cobra</th><th class="n">R$</th></tr></thead><tbody>${bloco('G')}${bloco('U')}</tbody></table>`;
  }

  function htmlEt() {
    const campo = (rot, attrs, v, suf = '') => `<label>${rot}<input type="number" ${attrs} value="${v}">${suf}</label>`;
    return `<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap"><label for="oIni">Início da obra</label><input id="oIni" type="date" data-f="inicio" value="${esc(st.inicio)}"></div>
      ${st.etapas.map((e, i) => `<div class="etc" data-et="${i}">
        <div class="t"><b>${i + 1}. <span data-k="en-${i}"></span></b><span data-k="ev-${i}"></span></div>
        <div class="gantt"><i data-k="g-${i}"></i></div><small data-k="ed-${i}"></small>
        <div class="campos">
          ${campo('% do valor', `min="0" max="100" step=".5" data-e="pct" data-i="${i}"`, e.pct)}
          ${campo('Semanas', `min="0" step=".5" data-e="sem" data-i="${i}"`, e.sem)}
          ${campo('Sobrepõe', `min="0" step=".5" data-e="sobre" data-i="${i}" title="semanas em paralelo com a etapa anterior"`, e.sobre)}
          ${campo('Executado %', `min="0" max="100" step="5" data-m="exec" data-i="${i}"`, st.medicao[e.id]?.exec ?? 0)}
          ${campo('Pago R$', `min="0" step="100" data-m="pago" data-i="${i}"`, st.medicao[e.id]?.pago ?? 0)}
        </div></div>`).join('')}
      <div class="etc tot"><div class="t"><b>Total</b><span><span data-k="somaPct"></span> · <span data-k="somaSem"></span> · executado <span data-k="execPct"></span> · pago <span data-k="pagoTot"></span></span></div></div>
      <p class="nota">Clique numa etapa para ver no 3D onde ela acontece. Pague por medição: o valor pago de cada etapa não deve passar do executado.
      “Sobrepõe” são semanas em que a etapa corre em paralelo com a anterior.</p>`;
  }

  function htmlQtd() {
    return `<p class="nota" style="margin-top:0">Para conferir o preço global, ou se o empreiteiro cobrar por serviço. Preencha o preço unitário de cada item (opcional).</p>
      <table><thead><tr><th>Item</th><th class="n">Quantidade</th><th class="n">R$/un</th><th class="n">Subtotal</th></tr></thead><tbody>
      ${QTD.map(q => `<tr class="et" data-q="${q.id}"><td>${esc(q.nome)} <span class="tag">${NOME_FL[q.local]}</span></td><td class="n">${num(q.qtd)} ${q.un}</td>
        <td class="n"><input class="pq" type="number" min="0" step="1" data-s="${q.id}" value="${st.servico[q.id] ?? ''}" placeholder="—"></td><td class="n" data-k="qs-${q.id}"></td></tr>`).join('')}
      <tr class="sub"><td colspan="3">Soma por serviço</td><td class="n" data-k="qsTot"></td></tr></tbody></table>
      <div data-k="qsComp" class="nota"></div>`;
  }

  function htmlCen() {
    return `<p class="nota" style="margin-top:0">Quanto a parte cinza custa em cada preço por m², com a área e a reserva atuais.</p>
      <table><thead><tr><th>R$/m²</th><th class="n">Total</th><th class="n">Com reserva</th><th class="n">Média por mês</th></tr></thead><tbody data-k="cen"></tbody></table>`;
  }

  // atualiza só os números (sem redesenhar os campos, para não perder o foco ao digitar)
  function valores() {
    const r = calc(), cr = cronograma(st.etapas, st.inicio), meses = r.prazoSem / 4.345;
    k('area').textContent = m2(r.areaEq);
    k('areaFl').textContent = `térreo ${m2(r.areaG)} · superior ${m2(r.areaU)}`;
    k('total').textContent = brl(r.total);
    k('totalRes').textContent = `com ${num(+st.reserva || 0, 1)}% de reserva: ${brl(r.comReserva)}`;
    k('prazo').textContent = `${num(r.prazoSem, 1)} semanas`;
    k('fim').textContent = `≈ ${num(meses, 1)} meses · término ${dataBR(cr.at(-1)?.dataFim)}`;
    k('exec').textContent = `${brl(r.executado)} · ${num(r.total ? r.executado / r.total * 100 : 0, 0)}%`;
    k('pago').textContent = `pago ${brl(r.pago)}`;
    // alertas
    const al = [];
    if (Math.abs(r.somaPct - 100) > .01) al.push(['r', `As etapas somam ${num(r.somaPct, 1)}% do valor (deveria ser 100%).`]);
    if (r.adiantado > Math.max(500, r.total * .01)) al.push(['r', `Pagamento à frente do executado em ${brl(r.adiantado)}. Segure os próximos pagamentos até a medição alcançar.`]);
    const ap = parseFloat(String(st.areaProjeto).replace(',', '.'));
    if (ap > 0) {
      const d = (r.areaEq - ap) / ap * 100;
      al.push([Math.abs(d) > 3 ? 'a' : 'ok', `Área do projeto: ${m2(ap)} → ${brl(ap * st.preco)}. O modelo considera ${m2(r.areaEq)} (${d > 0 ? '+' : ''}${num(d, 1)}%). ` +
        (Math.abs(d) > 3 ? 'Combine no contrato qual área vale e como entram varandas e garagem.' : 'Diferença pequena.')]);
    }
    if (!al.length) al.push(['ok', 'Sem alertas. Lembre de registrar a medição e os pagamentos de cada etapa.']);
    k('alertas').innerHTML = al.map(([c, t]) => `<div class="alerta ${c}">${esc(t)}</div>`).join('');
    // selecionado
    const s = escolhido && r.itens.find(a => a.id === escolhido);
    k('sel').innerHTML = s ? `<div class="sel"><b>${esc(s.nome)}</b> · ${NOME_FL[s.fl]}<br>${m2(s.area)} × ${s.fator}% × ${brl(st.preco)} = <b>${brl(s.custo)}</b>
      <br><small>perímetro ≈ ${num(s.perimetro)} m · paredes ≈ ${m2(s.perimetro * (s.fl === 'G' ? U : COBERTURA - U))} (antes de descontar portas e janelas)</small>
      <div class="bt">${[100, 50, 0].map(f => `<button data-setf="${f}" class="${s.fator === f ? 'on' : ''}">${f ? 'Cobrar ' + f + '%' : 'Deixar fora'}</button>`).join('')}<button data-a="desmarcar">Fechar</button></div></div>` : '';
    // aba ambientes
    if (st.aba === 'amb') {
      r.itens.forEach(a => {
        const c = k('c-' + a.id); if (c) c.textContent = brl(a.custo);
        const sl = pn.querySelector(`[data-fator="${CSS.escape(a.id)}"]`); if (sl && document.activeElement !== sl) sl.value = String(a.fator);
        const tr = pn.querySelector(`tr[data-id="${CSS.escape(a.id)}"]`); if (tr) { tr.classList.toggle('fora', a.fator === 0); tr.classList.toggle('on', a.id === escolhido); }
      });
      ['G', 'U'].forEach(fl => { k('sa-' + fl).textContent = num(fl === 'G' ? r.areaG : r.areaU); k('sc-' + fl).textContent = brl((fl === 'G' ? r.areaG : r.areaU) * st.preco); });
    }
    if (st.aba === 'et') {
      const tot = Math.max(1, r.prazoSem);
      cr.forEach((e, i) => {
        const re = r.etapas[i];
        k('en-' + i).textContent = e.nome; k('ev-' + i).textContent = brl(re.valor);
        k('ed-' + i).textContent = `sem ${num(e.semIni, 1)}–${num(e.semFim, 1)} · ${dataBR(e.dataIni)} a ${dataBR(e.dataFim)} · ${NOME_FL[e.local]}`;
        const g = k('g-' + i); g.style.left = (e.semIni / tot * 100) + '%'; g.style.width = Math.max(1, (e.semFim - e.semIni) / tot * 100) + '%';
        g.innerHTML = `<u style="width:${re.exec}%"></u>`;
        const tr = pn.querySelector(`[data-et="${i}"]`); if (tr) tr.classList.toggle('on', !!(destaqueLocal && destaqueLocal.i === i));
      });
      k('somaPct').textContent = num(r.somaPct, 1) + '%'; k('somaSem').textContent = num(r.prazoSem, 1) + ' sem';
      k('execPct').textContent = num(r.total ? r.executado / r.total * 100 : 0, 0) + '%'; k('pagoTot').textContent = brl(r.pago);
    }
    if (st.aba === 'qtd') {
      let tot = 0, algum = false;
      QTD.forEach(q => { const p = +st.servico[q.id]; const v = p > 0 ? p * q.qtd : 0; if (p > 0) algum = true; tot += v; k('qs-' + q.id).textContent = p > 0 ? brl(v) : '—'; });
      k('qsTot').textContent = algum ? brl(tot) : '—';
      k('qsComp').textContent = algum ? `Por serviço: ${brl(tot)} (equivale a ${brl(r.areaEq ? tot / r.areaEq : 0)}/m²). Preço global: ${brl(r.total)}. ` +
        (tot > r.total ? `O preço global sai ${brl(tot - r.total)} mais barato.` : `Por serviço sai ${brl(r.total - tot)} mais barato.`) : 'Sem preços unitários: só as quantidades para conferência.';
    }
    if (st.aba === 'cen') {
      const lista = [...new Set([300, 350, 400, 450, 500, +st.preco || 0])].sort((a, b) => a - b);
      k('cen').innerHTML = lista.map(p => { const t = r.areaEq * p; return `<tr class="${p === +st.preco ? 'on' : ''}"><td>${brl(p)}</td><td class="n">${brl(t)}</td><td class="n">${brl(t * (1 + st.reserva / 100))}</td><td class="n">${brl(meses ? t * (1 + st.reserva / 100) / meses : 0)}</td></tr>`; }).join('');
    }
    atualizar3D(r);
  }

  // ---------- eventos do painel
  pn.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.f) { st[t.dataset.f] = t.type === 'number' || t.type === 'range' ? (t.value === '' ? '' : +t.value) : t.value; if (t.dataset.f === 'preco') { $('#oPreco').value = st.preco; $('#oPrecoR').value = st.preco; } }
    else if (t.dataset.e) { st.etapas[+t.dataset.i][t.dataset.e] = +t.value || 0; }
    else if (t.dataset.m) { const id = st.etapas[+t.dataset.i].id; st.medicao[id] = {...st.medicao[id], [t.dataset.m]: +t.value || 0}; }
    else if (t.dataset.s) { st.servico[t.dataset.s] = t.value === '' ? '' : +t.value; }
    else if (t.dataset.fator) { st.sel[t.dataset.fator] = +t.value; }
    else return;
    salvar(); valores();
  });
  pn.addEventListener('click', e => {
    const t = e.target.closest('button,tr,.etc'); if (!t) return;
    if (t.dataset.a === 'fechar') abrir(false);
    else if (t.dataset.a === 'relatorio') baixar(`relatorio-obra-${hoje()}.html`, relatorio(), 'text/html');
    else if (t.dataset.a === 'csv') baixar(`obra-${hoje()}.csv`, '\ufeff' + csv(), 'text/csv');
    else if (t.dataset.a === 'limpar') { if (confirm('Voltar preço, fatores, etapas, medição e pagamentos aos padrões?')) { localStorage.removeItem(CHAVE); Object.assign(st, {preco: 400, reserva: 10, areaProjeto: '', sel: {}, medicao: {}, servico: {}, etapas: ETAPAS_PADRAO.map(x => ({...x}))}); escolhido = null; render(); } }
    else if (t.dataset.a === 'desmarcar') { escolhido = null; valores(); }
    else if (t.dataset.aba) { st.aba = t.dataset.aba; destaqueLocal = null; salvar(); render(); }
    else if (t.dataset.ver) ctx.definirCena(t.dataset.ver);
    else if (t.dataset.setf !== undefined) { st.sel[escolhido] = +t.dataset.setf; salvar(); valores(); }
    else if (t.dataset.id && !e.target.closest('select')) escolher(t.dataset.id);
    else if (t.dataset.et !== undefined && !e.target.closest('input')) destacarLocal(+t.dataset.et);
  });

  function escolher(id) {
    escolhido = escolhido === id ? null : id; destaqueLocal = null;
    const a = AMB.find(x => x.id === id);
    if (a && escolhido) { const alvo = a.fl === 'U' ? 'planta-superior' : 'planta-terreo'; if (ctx.getCena() !== alvo || ctx.getModo() !== 'orbita') ctx.definirCena(alvo); }
    valores();
    const tr = pn.querySelector(`tr[data-id="${CSS.escape(id)}"]`); if (tr && escolhido) tr.scrollIntoView({block: 'nearest'});
  }
  function destacarLocal(i) {
    const e = st.etapas[i]; if (!e) return;
    destaqueLocal = destaqueLocal && destaqueLocal.i === i ? null : {i, local: e.local}; escolhido = null;
    if (destaqueLocal) ctx.definirCena(e.local === 'U' ? 'planta-superior' : e.local === 'C' ? 'casa-completa' : 'planta-terreo');
    valores();
  }

  // ---------- camadas no 3D (só com a aba aberta)
  const camada = new THREE.Group(); camada.name = 'Obra (destaques)'; camada.visible = false; scene.add(camada);
  const MAT = {
    dentro: new THREE.MeshBasicMaterial({color: '#e0a458', transparent: true, opacity: .22, depthTest: false, depthWrite: false}),
    meio: new THREE.MeshBasicMaterial({color: '#7fc4e6', transparent: true, opacity: .22, depthTest: false, depthWrite: false}),
    fora: new THREE.MeshBasicMaterial({color: '#8a8f96', transparent: true, opacity: .1, depthTest: false, depthWrite: false}),
    sel: new THREE.MeshBasicMaterial({color: '#ffcf7a', transparent: true, opacity: .5, depthTest: false, depthWrite: false}),
    etapa: new THREE.MeshBasicMaterial({color: '#7fc48a', transparent: true, opacity: .4, depthTest: false, depthWrite: false}),
  };
  const borda = new THREE.LineBasicMaterial({color: '#f3e2c2', transparent: true, opacity: .6, depthTest: false});
  const planos = AMB.map(a => {
    const g = new THREE.PlaneGeometry(a.x2 - a.x1 - .04, a.z2 - a.z1 - .04);
    const m = new THREE.Mesh(g, MAT.dentro); m.rotation.x = -Math.PI / 2;
    m.position.set((a.x1 + a.x2) / 2, (a.fl === 'G' ? 0 : U) + .04, -(a.z1 + a.z2) / 2); m.renderOrder = 20;
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(g), borda); l.rotation.x = -Math.PI / 2; l.position.copy(m.position); l.renderOrder = 21;
    const s = rotulo(); s.position.set((a.x1 + a.x2) / 2, (a.fl === 'G' ? 0 : U) + .5, -(a.z1 + a.z2) / 2);
    camada.add(m, l, s); return {a, m, l, s, txt: ''};
  });
  const tetos = LAJE_COBERTURA.map(r => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r[2] - r[0], r[3] - r[1]), MAT.etapa); m.rotation.x = -Math.PI / 2;
    m.position.set((r[0] + r[2]) / 2, 7.0, -(r[1] + r[3]) / 2); m.renderOrder = 20; camada.add(m); return m;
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
    g.font = '600 40px Inter, system-ui, sans-serif'; g.fillText(l1, 256, 44, 480);
    g.fillStyle = '#e0a458'; g.font = '700 36px Inter, system-ui, sans-serif'; g.fillText(l2, 256, 92, 480);
    g.fillStyle = 'rgba(243,241,236,.7)'; g.font = '500 26px Inter, system-ui, sans-serif'; g.fillText(l3, 256, 128, 480);
    p.s.material.map.needsUpdate = true;
  }

  function andarVisivel() { return ctx.getCena() === 'planta-superior' ? 'U' : 'G'; }
  function atualizar3D(r) {
    const vis = aberto && ctx.getModo() === 'orbita';
    camada.visible = vis; if (!vis) return;
    r = r || calc();
    const fl = andarVisivel(), cob = ctx.getCena() === 'casa-completa' || ctx.getCena() === 'fachada';
    const porId = new Map(r.itens.map(a => [a.id, a]));
    planos.forEach(p => {
      const a = porId.get(p.a.id), mostra = !cob && p.a.fl === fl;
      p.m.visible = p.l.visible = p.s.visible = mostra; if (!mostra) return;
      const naEtapa = destaqueLocal && (destaqueLocal.local === 'T' || destaqueLocal.local === p.a.fl);
      p.m.material = p.a.id === escolhido ? MAT.sel : naEtapa && a.fator ? MAT.etapa : a.fator === 0 ? MAT.fora : a.fator < 100 ? MAT.meio : MAT.dentro;
      p.s.visible = a.area >= 2.5 || p.a.id === escolhido;
      escrever(p, a.nome, a.fator ? `${num(a.area, 1)} m² · ${brl(a.custo)}` : `${num(a.area, 1)} m² · fora`, a.fator && a.fator < 100 ? `cobrado ${a.fator}%` : '');
    });
    tetos.forEach(t => t.visible = !!(cob && destaqueLocal && destaqueLocal.local === 'C'));
  }

  // clique na planta: escolhe o cômodo (arrastar continua girando a vista)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pt = new THREE.Vector3();
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY, t: performance.now()}; });
  canvas.addEventListener('pointerup', e => {
    if (!aberto || !down || ctx.getModo() !== 'orbita') return;
    const moveu = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 600; down = null; if (moveu) return;
    const rc = canvas.getBoundingClientRect(); ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const fl = andarVisivel();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(fl === 'G' ? 0 : U)), pt)) return;
    const x = pt.x, z = -pt.z, q = ZONAS.find(q => q[0] === fl && x >= q[2] && x <= q[4] && z >= q[3] && z <= q[5]);
    if (!q || EXTERNOS.has(q[1])) { escolhido = null; valores(); return; }
    if (st.aba !== 'amb') { st.aba = 'amb'; render(); }
    escolher(fl + '|' + q[1]);
  });

  // chamado a cada quadro: mantém os nomes normais escondidos com a aba aberta (os rótulos da obra já têm o nome)
  function quadro() {
    if (!aberto) return;
    const vis = ctx.getModo() === 'orbita';
    labels.forEach(l => { if (vis) l.visible = false; });
    if (camada.visible !== vis) atualizar3D();
    if (vis && quadro.cena !== ctx.getCena()) { quadro.cena = ctx.getCena(); atualizar3D(); }
  }

  // ---------- exportações
  function csv() {
    const r = calc(), cr = cronograma(st.etapas, st.inicio), L = [];
    const c = v => typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : '"' + String(v).replace(/"/g, '""') + '"';
    L.push(['Resumo'].map(c).join(';'));
    L.push([c('Preço por m²'), c(+st.preco)].join(';'), [c('Área considerada (m²)'), c(r.areaEq)].join(';'), [c('Total'), c(r.total)].join(';'), [c('Total com reserva'), c(r.comReserva)].join(';'));
    L.push('', ['Pavimento', 'Ambiente', 'Área (m²)', 'Fator (%)', 'Área cobrada (m²)', 'Custo (R$)'].map(c).join(';'));
    r.itens.forEach(a => L.push([NOME_FL[a.fl], a.nome, a.area, a.fator, a.eq, a.custo].map(c).join(';')));
    L.push('', ['Etapa', 'Onde', '% do valor', 'Valor (R$)', 'Semanas', 'Início', 'Fim', 'Executado (%)', 'Executado (R$)', 'Pago (R$)'].map(c).join(';'));
    r.etapas.forEach((e, i) => L.push([e.nome, NOME_FL[e.local], e.pct, e.valor, e.sem, dataBR(cr[i].dataIni), dataBR(cr[i].dataFim), e.exec, e.executado, e.pago].map(c).join(';')));
    L.push('', ['Quantitativo', 'Quantidade', 'Unidade'].map(c).join(';'));
    QTD.forEach(q => L.push([q.nome, q.qtd, q.un].map(c).join(';')));
    return L.join('\r\n');
  }
  function relatorio() {
    const r = calc(), cr = cronograma(st.etapas, st.inicio), meses = r.prazoSem / 4.345;
    const tab = (cab, linhas) => `<table><thead><tr>${cab.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table>`;
    const td = (v, n) => `<td${n ? ' class="n"' : ''}>${v}</td>`;
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Obra · parte cinza · ${dataBR(hoje())}</title>
<style>body{font:13px/1.45 Inter,system-ui,sans-serif;color:#1d1f22;max-width:960px;margin:24px auto;padding:0 18px}h1{font-size:22px;margin:0}h2{font-size:15px;margin:22px 0 6px;border-bottom:2px solid #e0a458;padding-bottom:3px}
.k{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}.k div{border:1px solid #ddd;border-radius:10px;padding:8px 10px}.k span{display:block;font-size:11px;color:#666}.k b{font-size:16px}
table{width:100%;border-collapse:collapse}th,td{padding:5px 6px;border-bottom:1px solid #e6e6e6;text-align:left}th{font-size:11px;color:#555}.n{text-align:right;white-space:nowrap}
.bar{height:8px;background:#eee;border-radius:4px;position:relative;min-width:120px}.bar i{position:absolute;top:0;bottom:0;background:#e0a458;border-radius:4px}.bar u{position:absolute;top:0;bottom:0;left:0;background:#5fa36a;border-radius:4px}
.nota{color:#666;font-size:11.5px}.pauta li{margin:3px 0}@media print{body{margin:0}h2{break-after:avoid}}</style></head><body>
<h1>Casa Jardim das Flores · obra da parte cinza</h1><div class="nota">Lote 13, quadra 02 · gerado em ${dataBR(hoje())} pela aba Obra do modelo 3D</div>
<div class="k"><div><span>Preço por m²</span><b>${brl(st.preco)}</b></div><div><span>Área considerada</span><b>${m2(r.areaEq)}</b></div>
<div><span>Total · com ${num(st.reserva, 1)}% de reserva</span><b>${brl(r.total)}</b><br>${brl(r.comReserva)}</div><div><span>Prazo</span><b>${num(r.prazoSem, 1)} sem (≈ ${num(meses, 1)} meses)</b><br>${dataBR(cr[0]?.dataIni)} a ${dataBR(cr.at(-1)?.dataFim)}</div></div>
<div class="k"><div><span>Executado</span><b>${brl(r.executado)}</b> (${num(r.total ? r.executado / r.total * 100 : 0, 0)}%)</div><div><span>Pago</span><b>${brl(r.pago)}</b></div>
<div><span>${r.adiantado > 0 ? 'Pago à frente do executado' : 'Saldo a pagar do executado'}</span><b>${brl(Math.abs(r.adiantado))}</b></div><div><span>A executar</span><b>${brl(r.total - r.executado)}</b></div></div>
<h2>Etapas, prazos e medição</h2>${tab(['Etapa', 'Onde', '%', 'Valor', 'Período', 'Andamento', 'Executado', 'Pago'], r.etapas.map((e, i) => `<tr>${td(esc(e.nome))}${td(NOME_FL[e.local])}${td(num(e.pct, 1) + '%', 1)}${td(brl(e.valor), 1)}${td(dataBR(cr[i].dataIni) + ' a ' + dataBR(cr[i].dataFim), 1)}
<td><div class="bar"><i style="left:${cr[i].semIni / Math.max(1, r.prazoSem) * 100}%;width:${Math.max(1, (cr[i].semFim - cr[i].semIni) / Math.max(1, r.prazoSem) * 100)}%"></i></div><div class="bar" style="margin-top:3px"><u style="width:${e.exec}%"></u></div></td>${td(e.exec + '%', 1)}${td(brl(e.pago), 1)}</tr>`))}
<h2>Ambientes e área cobrada</h2>${tab(['Pavimento', 'Ambiente', 'Área', 'Cobra', 'Custo'], r.itens.map(a => `<tr>${td(NOME_FL[a.fl])}${td(esc(a.nome))}${td(m2(a.area), 1)}${td(a.fator ? a.fator + '%' : 'fora', 1)}${td(brl(a.custo), 1)}</tr>`))}
<h2>Quantitativos de referência</h2>${tab(['Item', 'Quantidade'], QTD.map(q => `<tr>${td(esc(q.nome))}${td(num(q.qtd) + ' ' + q.un, 1)}</tr>`))}
<h2>Pauta sugerida da reunião</h2><ol class="pauta"><li>Conferir o andamento de cada etapa (fotos, medição em obra) e atualizar o % executado.</li>
<li>Comparar pago × executado e liberar só o que foi medido.</li><li>Prazos: etapas atrasadas, causas (clima, material, equipe) e plano para recuperar.</li>
<li>Mudanças de escopo: registrar por escrito, com valor e prazo, antes de executar.</li><li>Próximas compras de material e datas de concretagem (corpos de prova).</li></ol>
<p class="nota">Áreas medidas no modelo 3D pelos eixos das paredes (ordem de grandeza); para contrato vale a área do projeto aprovado${st.areaProjeto ? ` (${m2(+st.areaProjeto)})` : ''}. Prazos e percentuais são típicos de sobrado em alvenaria convencional.</p>
</body></html>`;
  }
  function baixar(nome, texto, tipo) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], {type: tipo + ';charset=utf-8'})); a.download = nome;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  if (new URLSearchParams(location.search).get('obra') === '1') setTimeout(() => abrir(true), 0);
  return {quadro, abrir};
}

function hoje() { return new Date().toISOString().slice(0, 10); }
function proximaSegunda() { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return d.toISOString().slice(0, 10); }
