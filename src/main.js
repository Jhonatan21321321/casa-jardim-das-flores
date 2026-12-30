// Visualizador: cenas (Casa completa, Planta térreo, Planta superior, Fachada), passeio em 1ª pessoa,
// modelo interno ou modelo exportado do SketchUp, minimapa e captura de foto.
import * as THREE from 'three';
import {U, LOTE, AMBIENTES, ZONAS, CENAS} from './config.js';
import {tQueda} from './materiais.js';
import {construirCasa} from './casa/index.js';
import {FisicaCaixas, FisicaMalha, mover, OLHOS} from './fisica.js';
import {lerConfig, carregarUrl, carregarArquivos} from './modelo-importado.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {iniciarObra} from './obra.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const semUI = params.get('ui') === '0';
if (semUI) document.body.classList.add('sem-ui');

// ---------- renderer / cena
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
renderer.useLegacyLights = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const plano = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#bcd7ea');
scene.fog = new THREE.Fog('#bcd7ea', 70, 180);
const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 400);
camera.rotation.order = 'YXZ';
const hemi = new THREE.HemisphereLight('#eef5ff', '#8b7b66', 0.75), amb = new THREE.AmbientLight('#ffffff', 0.15);
scene.add(hemi, amb);
const sun = new THREE.DirectionalLight('#fff4e2', 1.0);
sun.position.set(-14, 32, 12); sun.target.position.set(5, 0, -15);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90});
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);

// ---------- modo realista: céu físico, reflexos do céu (environment), sombras finas e oclusão de ambiente (SSAO)
// "Rápido" = visual simples (bom para celular). A escolha fica salva neste navegador.
const sky = new Sky(); sky.scale.setScalar(350); sky.visible = false; scene.add(sky);
const solDir = sun.position.clone().sub(sun.target.position).normalize();
{ const u = sky.material.uniforms; u.turbidity.value = 3.5; u.rayleigh.value = 1.4; u.mieCoefficient.value = .004; u.mieDirectionalG.value = .8; }
sky.material.uniforms.sunPosition.value.copy(solDir);
let ambiente = null;
function criarAmbiente() {
  const pm = new THREE.PMREMGenerator(renderer), cena = new THREE.Scene(), s2 = new Sky(); s2.scale.setScalar(100);
  Object.keys(sky.material.uniforms).forEach(k => { const v = sky.material.uniforms[k].value; s2.material.uniforms[k].value = v && v.clone ? v.clone() : v; });
  cena.add(s2); const t = pm.fromScene(cena).texture; pm.dispose(); return t;
}
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const ssao = new SSAOPass(scene, camera, innerWidth, innerHeight);
Object.assign(ssao, {kernelRadius: .45, minDistance: .0008, maxDistance: .06});
composer.addPass(ssao); composer.addPass(new OutputPass());
function ajustarMateriais(raiz, realista) {
  raiz.traverse(o => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m && 'envMapIntensity' in m) { m.envMapIntensity = realista ? (m.metalness > .3 ? 1 : .45) : 1; m.needsUpdate = true; } }); });
}
let realista = false;
function definirQualidade(r) {
  realista = r;
  if (r && !ambiente) ambiente = criarAmbiente();
  scene.environment = r ? ambiente : null;
  scene.background = r ? null : new THREE.Color('#bcd7ea'); sky.visible = r;
  scene.fog.color.set(r ? '#d4e3ee' : '#bcd7ea');
  hemi.intensity = r ? .3 : .75; amb.intensity = r ? 0 : .15; sun.intensity = r ? 1.6 : 1.0;
  sun.shadow.mapSize.set(r ? 4096 : 2048, r ? 4096 : 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  renderer.toneMappingExposure = r ? .95 : 1.05;
  ajustarMateriais(scene, r);
  const b = document.getElementById('bQual'); if (b) { b.textContent = r ? 'Realista' : 'Rápido'; b.classList.toggle('on', r); }
  try { localStorage.setItem('casa.qualidade', r ? 'realista' : 'rapido'); } catch (e) {}
}
function desenhar() { if (realista) composer.render(); else renderer.render(scene, camera); }

// ---------- casa (modelo interno)
const {grupos, solids, mapWalls} = construirCasa();
const interno = new THREE.Group(); interno.name = 'Modelo interno';
Object.values(grupos).forEach(g => interno.add(g));
scene.add(interno);
const fisInterna = new FisicaCaixas(solids);
let fis = fisInterna, importado = null;

// rótulos dos ambientes
const labels = [];
function label(txt, x, z, y, fl) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), fonte = '600 44px Inter, system-ui, sans-serif';
  g.font = fonte; const w = Math.ceil(g.measureText(txt).width) + 44; cv.width = w; cv.height = 72;
  g.font = fonte; g.fillStyle = 'rgba(20,24,28,.78)'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, 72, 20) : g.rect(0, 0, w, 72); g.fill();
  g.fillStyle = '#f3f1ec'; g.textBaseline = 'middle'; g.fillText(txt, 22, 38);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true}));
  s.scale.set(w / 72 * .32, .32, 1); s.position.set(x, y, -z); s.renderOrder = 5; s.userData.fl = fl; scene.add(s); labels.push(s);
}
AMBIENTES.forEach(([n, x, z, f]) => { if (x !== null) label(n, x, z, (f === 'G' ? 0 : U) + 1.7, f); });

// ---------- estado
const P = {x: 7.0, z: -2.5, pe: 0, vy: 0};
let yaw = 0, pitch = 0, modo = 'orbita', cena = 'casa-completa', labOn = true;
const orb = {th: .55, ph: .62, r: 38, alvo: new THREE.Vector3(5, 2, -15)};

const touch = matchMedia('(pointer:coarse)').matches;
const start = $('start'), joy = $('joy'), knob = joy.querySelector('i');

function atualizarRotulos() {
  const filtro = modo === 'passear' ? null : (cena === 'planta-terreo' ? 'G' : cena === 'planta-superior' ? 'U' : 'nenhum');
  labels.forEach(l => l.visible = labOn && (filtro === null || l.userData.fl === filtro));
}
function definirCena(id) {
  const c = CENAS[id]; if (!c) return;
  cena = id; modo = 'orbita';
  orb.th = c.th; orb.ph = c.ph; orb.r = c.r; orb.alvo.set(c.alvo[0], c.alvo[1], -c.alvo[2]);
  plano.constant = c.corte ?? 100; renderer.clippingPlanes = c.corte ? [plano] : [];
  if (document.pointerLockElement) document.exitPointerLock();
  start.style.display = 'none'; joy.style.display = 'none'; $('cross').style.display = 'none';
  document.querySelectorAll('[data-cena]').forEach(b => b.classList.toggle('on', b.dataset.cena === id));
  $('bWalk').classList.remove('on'); atualizarRotulos();
}
function passear() {
  modo = 'passear'; renderer.clippingPlanes = [];
  document.querySelectorAll('[data-cena]').forEach(b => b.classList.remove('on'));
  $('bWalk').classList.add('on'); $('cross').style.display = '';
  joy.style.display = touch ? 'block' : 'none';
  if (!semUI) start.style.display = 'grid';
  atualizarRotulos();
}
window.__definirCena = definirCena;  // usado por tools/capturar.py

// plataforma elevatória: perto da porta dela (lado do hall), aperte E (ou toque no aviso) para subir/descer
const pertoPlataforma = () => modo === 'passear' && P.x > 7.2 && P.x < 8.0 && P.z > 8.3 && P.z < 9.8;
let avisoPlat = false;
function usarPlataforma() {
  if (!pertoPlataforma()) return;
  const sobe = P.pe < 2; P.x = 7.6; P.z = 9.0; P.pe = sobe ? U : 0; P.vy = 0;
  mostrarAviso(sobe ? 'Plataforma: pavimento superior' : 'Plataforma: térreo', 2000);
}

// ---------- HUD
const hud = $('cenas');
Object.entries(CENAS).forEach(([id, c]) => {
  const b = document.createElement('button'); b.textContent = c.nome; b.dataset.cena = id; b.onclick = () => definirCena(id); hud.appendChild(b);
});
$('bWalk').onclick = passear;
$('bLab').onclick = () => { labOn = !labOn; $('bLab').classList.toggle('on', labOn); atualizarRotulos(); };
$('bQual').onclick = () => definirQualidade(!realista);
// marcação dos lotes vizinhos (ilustração): liga/desliga e lembra a escolha
{
  const g = scene.getObjectByName?.('Lotes vizinhos'), b = $('bLotes');
  if (g && b) {
    let on = true; try { on = localStorage.getItem('casa.lotes') !== '0'; } catch (e) {}
    const aplicar = () => { g.visible = on; b.classList.toggle('on', on); };
    b.onclick = () => { on = !on; try { localStorage.setItem('casa.lotes', on ? '1' : '0'); } catch (e) {} aplicar(); };
    aplicar();
  }
}
$('bFoto').onclick = () => {
  desenhar();
  const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = `casa-${modo === 'passear' ? 'passeio' : cena}.png`; a.click();
};
const sel = $('go');
AMBIENTES.forEach(([n, , , f, sx], i) => { if (sx === null) return; const o = document.createElement('option'); o.value = i; o.textContent = (f === 'G' ? 'Térreo · ' : 'Superior · ') + n; sel.appendChild(o); });
sel.onchange = () => {
  const r = AMBIENTES[+sel.value]; if (!r) return;
  P.x = r[4]; P.z = r[5]; P.pe = fis.chao(P.x, P.z, (r[3] === 'G' ? 0 : U) + .1); P.vy = 0; yaw = 0; pitch = 0;
  sel.value = ''; sel.blur(); passear(); if (touch) start.style.display = 'none';
};

// fonte do modelo: interno x SketchUp
const selModelo = $('modelo'), aviso = $('aviso');
aviso.addEventListener('click', () => usarPlataforma());
function mostrarAviso(t, ms = 4000) { aviso.textContent = t; aviso.style.display = 'block'; clearTimeout(mostrarAviso.t); if (ms) mostrarAviso.t = setTimeout(() => aviso.style.display = 'none', ms); }
function usarModelo(qual) {
  const skp = qual === 'skp' && importado;
  interno.visible = !skp; if (importado) importado.visible = !!skp;
  fis = skp ? new FisicaMalha(importado) : fisInterna;
  selModelo.value = skp ? 'skp' : 'interno';
}
let cfgModelo = null;
async function carregarSkp() {
  cfgModelo = cfgModelo || await lerConfig();
  if (!cfgModelo || !cfgModelo.arquivo) { mostrarAviso('Nenhum modelo do SketchUp em modelo/config.json. Arraste um .dae ou .glb para a página.'); usarModelo('interno'); return; }
  mostrarAviso('Carregando o modelo do SketchUp…', 0);
  try {
    if (importado) scene.remove(importado);
    importado = await carregarUrl('modelo/' + cfgModelo.arquivo, cfgModelo, p => mostrarAviso(`Carregando o modelo do SketchUp… ${Math.round(p * 100)}%`, 0));
    scene.add(importado); ajustarMateriais(importado, realista); usarModelo('skp'); mostrarAviso('Modelo do SketchUp carregado.');
  } catch (e) { console.error(e); mostrarAviso('Não consegui abrir o modelo do SketchUp: ' + e.message, 8000); usarModelo('interno'); }
}
selModelo.onchange = () => { if (selModelo.value === 'skp') { importado ? usarModelo('skp') : carregarSkp(); } else usarModelo('interno'); };
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', async e => {
  e.preventDefault(); if (!e.dataTransfer.files.length) return;
  mostrarAviso('Abrindo arquivo…', 0);
  try {
    if (importado) scene.remove(importado);
    importado = await carregarArquivos(e.dataTransfer.files, cfgModelo || {}); scene.add(importado); ajustarMateriais(importado, realista); usarModelo('skp');
    mostrarAviso('Modelo aberto (só neste navegador; para publicar, salve em modelo/).', 6000);
  } catch (err) { mostrarAviso(err.message, 8000); }
});

// ---------- aba Obra (orçamento e acompanhamento da parte cinza)
const obra = semUI ? null : iniciarObra({scene, camera, canvas, mapWalls, labels, definirCena, atualizarRotulos, getCena: () => cena, getModo: () => modo});
window.__obra = obra;  // usado nos testes da aba Obra

// ---------- controles
const keys = {};
addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,[contenteditable]')) return; keys[e.code] = true; if (e.code === 'KeyL') $('bLab').click(); if (e.code === 'KeyE') usarPlataforma(); if (e.code.startsWith('Arrow') && document.activeElement?.tagName !== 'SELECT') e.preventDefault(); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('keyup', e => { keys[e.code] = false; });
start.addEventListener('click', () => {
  start.style.display = 'none';
  if (!touch && modo === 'passear') { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
});
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && modo === 'passear' && !touch && !semUI) start.style.display = 'grid'; });
document.addEventListener('mousemove', e => {
  if (document.pointerLockElement === canvas) { yaw -= e.movementX * .0023; pitch = Math.max(-1.45, Math.min(1.45, pitch - e.movementY * .0023)); }
});
let drag = null, joyId = null, joyV = [0, 0], pinch = null;
const pts = new Map();
function moveJoy(e) { const r = joy.getBoundingClientRect(), cx = r.left + 60, cy = r.top + 60; let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy); if (l > 50) { dx *= 50 / l; dy *= 50 / l; } joyV = [dx / 50, dy / 50]; knob.style.transform = `translate(${dx}px,${dy}px)`; }
canvas.addEventListener('pointerdown', e => {
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (document.pointerLockElement === canvas) return;
  const jr = joy.getBoundingClientRect();
  if (modo === 'passear' && touch && e.clientX < jr.right + 40 && e.clientY > jr.top - 40) { if (joyId === null) { joyId = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} moveJoy(e); } return; }
  drag = {id: e.pointerId, x: e.clientX, y: e.clientY, b: e.button}; canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (e.pointerId === joyId) { moveJoy(e); return; }
  if (modo === 'orbita' && pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) orb.r = Math.max(6, Math.min(90, orb.r * pinch / d)); pinch = d; return; }
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (modo === 'passear') { yaw -= dx * .005; pitch = Math.max(-1.45, Math.min(1.45, pitch - dy * .005)); }
  else if (drag.b === 2 || e.shiftKey) { // arrastar com botão direito/shift: mover o alvo
    const k = orb.r * .0016, c = Math.cos(orb.th), s = Math.sin(orb.th);
    orb.alvo.x += (-dx * c - dy * s) * k; orb.alvo.z += (dx * s - dy * c) * k;
  } else { orb.th -= dx * .006; orb.ph = Math.max(.05, Math.min(1.553, orb.ph - dy * .006)); }
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
const solta = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (e.pointerId === joyId) { joyId = null; joyV = [0, 0]; knob.style.transform = ''; } if (drag && drag.id === e.pointerId) drag = null; };
canvas.addEventListener('pointerup', solta); canvas.addEventListener('pointercancel', solta); canvas.addEventListener('lostpointercapture', solta);
// o próprio joystick recebe o toque (antes o toque em cima dele não chegava ao canvas e ele "travava")
joy.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (joyId !== null && joyId !== e.pointerId) return; joyId = e.pointerId; try { joy.setPointerCapture(e.pointerId); } catch (x) {} moveJoy(e); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) { e.preventDefault(); moveJoy(e); } });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => joy.addEventListener(t, e => { if (e.pointerId === joyId) { joyId = null; joyV = [0, 0]; knob.style.transform = ''; } }));
addEventListener('blur', () => { joyId = null; joyV = [0, 0]; knob.style.transform = ''; });
canvas.addEventListener('wheel', e => { if (modo === 'orbita') { orb.r = Math.max(6, Math.min(90, orb.r * (1 + e.deltaY * .001))); e.preventDefault(); } }, {passive: false});

// ---------- minimapa e "onde estou"
const map = $('map'), mg = map.getContext('2d'), SC = 7.2, OX = 12, OY = 240;
const mx = x => OX + x * SC, mz = z => OY - (z + 2.6) * SC;
function drawMap(fl) {
  mg.clearRect(0, 0, map.width, map.height);
  mg.fillStyle = 'rgba(255,255,255,.08)'; mg.beginPath();
  LOTE.forEach(([x, z], i) => i ? mg.lineTo(mx(x), mz(z)) : mg.moveTo(mx(x), mz(z))); mg.closePath(); mg.fill();
  mg.lineWidth = 2;
  mapWalls.filter(w => w.fl === fl).forEach(w => {
    let p = w.a; const segs = []; w.ops.slice().sort((a, b) => a.s - b.s).forEach(o => { segs.push([p, o.s]); if (o.w) segs.push([o.s, o.e, 1]); p = o.e; }); segs.push([p, w.b]);
    segs.forEach(([a, b, g]) => { mg.strokeStyle = g ? '#7fc4e6' : '#e8e4dc'; mg.beginPath(); if (w.ax === 'x') { mg.moveTo(mx(a), mz(w.c)); mg.lineTo(mx(b), mz(w.c)); } else { mg.moveTo(mx(w.c), mz(a)); mg.lineTo(mx(w.c), mz(b)); } mg.stroke(); });
  });
  mg.fillStyle = 'rgba(224,164,88,.35)'; mg.fillRect(mx(7.17), mz(10.79), (9.9 - 7.17) * SC, (10.79 - 7.1) * SC);
  if (modo !== 'passear') return;
  mg.save(); mg.translate(mx(P.x), mz(P.z)); mg.rotate(-yaw); mg.fillStyle = '#e0a458';
  mg.beginPath(); mg.moveTo(0, -8); mg.lineTo(5, 5); mg.lineTo(-5, 5); mg.closePath(); mg.fill(); mg.restore();
}
let ultimo = '';
function ondeEstou(fl) {
  let s;
  if (modo === 'passear') {
    const z = ZONAS.find(q => q[0] === fl && P.x >= q[2] && P.x <= q[4] && P.z >= q[3] && P.z <= q[5]);
    s = (fl === 'G' ? 'Térreo' : 'Pavimento superior') + ' · <b>' + (z ? z[1] : 'Área externa') + '</b>';
  } else s = '<b>' + CENAS[cena].nome + '</b> · setas movem, Q/E giram, +/− aproximam';
  if (s !== ultimo) { $('where').innerHTML = s; ultimo = s; }
}

// ---------- laço principal
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let camY = P.pe + OLHOS, quadros = 0;
// campo de visão ao passear: pensado na largura da tela (no celular em pé a visão ficava estreita e "colada")
const VISOES = [['Normal', 80, 60], ['Ampla', 100, 70], ['Máxima', 120, 80]];   // [nome, graus na horizontal com tela deitada, com tela em pé]
let visao = 1; try { const v = +localStorage.getItem('casa.visao'); if (v >= 0 && v < VISOES.length && localStorage.getItem('casa.visao') !== null) visao = v; } catch (e) {}
function fovPasseio() {
  const h = VISOES[visao][camera.aspect < 1 ? 2 : 1] * Math.PI / 180, v = 2 * Math.atan(Math.tan(h / 2) / Math.max(.3, camera.aspect)) * 180 / Math.PI;
  return Math.max(70, Math.min(120, v));
}
{
  const b = $('bVisao');
  if (b) {
    const rot = () => { b.textContent = 'Visão: ' + VISOES[visao][0]; };
    b.onclick = () => { visao = (visao + 1) % VISOES.length; try { localStorage.setItem('casa.visao', String(visao)); } catch (e) {} rot(); };
    rot();
  }
}
const clock = new THREE.Clock();
function passo(dt) {
  if (tQueda) tQueda.offset.x -= dt * 1.4;
  if (modo === 'passear') {
    let f = 0, s = 0;
    if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (keys.KeyD || keys.ArrowRight) s += 1; if (keys.KeyA || keys.ArrowLeft) s -= 1;
    f -= joyV[1]; s += joyV[0];
    const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 4.4 : 2.2) * dt;
    mover(P, (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp, (Math.cos(yaw) * f + Math.sin(yaw) * s) * sp, dt, fis);
    camY += (P.pe + OLHOS - camY) * Math.min(1, dt * 14);
    camera.position.set(P.x, camY, -P.z); camera.rotation.set(pitch, yaw, 0);
    { const f = fovPasseio(); if (Math.abs(camera.fov - f) > .05) { camera.fov = f; camera.updateProjectionMatrix(); } }
  } else {
    // teclado na vista de cima/órbita: setas ou WASD movem para os lados e para frente/trás mantendo a mesma vista;
    // Q/E giram, +/- (ou PageUp/PageDown) aproximam; Shift acelera
    const foco = document.activeElement && document.activeElement.tagName === 'SELECT';
    if (!foco) {
      let px = 0, pz = 0;
      if (keys.ArrowUp || keys.KeyW) pz += 1; if (keys.ArrowDown || keys.KeyS) pz -= 1;
      if (keys.ArrowRight || keys.KeyD) px += 1; if (keys.ArrowLeft || keys.KeyA) px -= 1;
      const turbo = keys.ShiftLeft || keys.ShiftRight ? 2.5 : 1;
      if (px || pz) {
        const v = orb.r * .5 * dt * turbo, c = Math.cos(orb.th), s = Math.sin(orb.th);
        orb.alvo.x += (px * c - pz * s) * v; orb.alvo.z += (-px * s - pz * c) * v;
      }
      if (keys.KeyQ) orb.th += 1.2 * dt * turbo; if (keys.KeyE) orb.th -= 1.2 * dt * turbo;
      if (keys.Equal || keys.NumpadAdd || keys.PageUp) orb.r = Math.max(6, orb.r * (1 - 1.2 * dt * turbo));
      if (keys.Minus || keys.NumpadSubtract || keys.PageDown) orb.r = Math.min(90, orb.r * (1 + 1.2 * dt * turbo));
    }
    const a = orb.alvo;
    camera.position.set(a.x + orb.r * Math.sin(orb.th) * Math.cos(orb.ph), a.y + orb.r * Math.sin(orb.ph), a.z + orb.r * Math.cos(orb.th) * Math.cos(orb.ph));
    camera.up.set(0, 1, 0); if (orb.ph > 1.5) camera.up.set(-Math.sin(orb.th), 0, -Math.cos(orb.th));
    camera.lookAt(a);
    if (camera.fov !== 50) { camera.fov = 50; camera.updateProjectionMatrix(); }
  }
  const perto = pertoPlataforma();
  if (perto !== avisoPlat) { avisoPlat = perto; if (perto) mostrarAviso(touch ? 'Toque aqui para usar a plataforma elevatória' : 'Aperte E para usar a plataforma elevatória', 0); else aviso.style.display = 'none'; }
  const fl = (modo === 'passear' ? P.pe > 2 : cena === 'planta-superior') ? 'U' : 'G';
  if (!semUI) { drawMap(fl); ondeEstou(fl); }
  if (obra) obra.quadro();
}
function loop() {
  const dt = Math.min(clock.getDelta(), .05); passo(dt); desenhar();
  if (++quadros === 3) window.__pronto = true;
  requestAnimationFrame(loop);
}

// ---------- início
$('load').remove();
{ let q = params.get('qualidade'); try { q = q || localStorage.getItem('casa.qualidade'); } catch (e) {}
  definirQualidade(q ? q === 'realista' : !touch); }
definirCena(CENAS[params.get('cena')] ? params.get('cena') : 'casa-completa');
if (params.get('cena') === 'passear') passear();
if (params.get('modelo') === 'skp') carregarSkp();
if (touch) start.querySelector('.go').textContent = 'Toque para entrar';
loop();
