// Carrega o modelo exportado do SketchUp (.dae, .glb/.gltf ou .obj).
// Como usar: no SketchUp, Arquivo > Exportar > Modelo 3D > COLLADA (.dae) ou glTF (.glb),
// salve em modelo/ e ajuste modelo/config.json. Também dá para arrastar o arquivo para a página.
import * as THREE from 'three';
import {ColladaLoader} from 'three/addons/loaders/ColladaLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';

export async function lerConfig() {
  try { const r = await fetch('modelo/config.json', {cache: 'no-store'}); if (r.ok) return await r.json(); } catch (e) {}
  return null;
}

function preparar(obj, cfg = {}) {
  obj.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m) { m.side = THREE.DoubleSide; if (m.map) m.map.colorSpace = THREE.SRGBColorSpace; } });
  });
  const g = new THREE.Group(); g.name = 'Modelo do SketchUp'; g.add(obj);
  const [dx = 0, dy = 0, dz = 0] = cfg.deslocamento || [];
  g.position.set(dx, dy, -dz); g.rotation.y = (cfg.rotacao || 0) * Math.PI / 180; g.scale.setScalar(cfg.escala || 1);
  g.updateMatrixWorld(true);
  return g;
}

function carregador(nome, manager) {
  const ext = nome.toLowerCase().split('.').pop();
  if (ext === 'dae') return [new ColladaLoader(manager), r => r.scene];
  if (ext === 'glb' || ext === 'gltf') return [new GLTFLoader(manager), r => r.scene];
  if (ext === 'obj') return [new OBJLoader(manager), r => r];
  throw new Error('Formato não suportado: .' + ext + ' (use .dae, .glb, .gltf ou .obj)');
}

// url relativa ao site (ex.: modelo/casa.dae)
export function carregarUrl(url, cfg, progresso) {
  const [ld, pega] = carregador(url);
  return new Promise((ok, erro) => ld.load(url, r => ok(preparar(pega(r), cfg)), e => progresso && e.total && progresso(e.loaded / e.total), erro));
}

// arquivos soltos na página (o .dae/.glb + texturas juntos)
export function carregarArquivos(files, cfg) {
  const lista = [...files], principal = lista.find(f => /\.(dae|glb|gltf|obj)$/i.test(f.name));
  if (!principal) return Promise.reject(new Error('Solte um arquivo .dae, .glb, .gltf ou .obj'));
  const urls = new Map(lista.map(f => [f.name.toLowerCase(), URL.createObjectURL(f)]));
  const manager = new THREE.LoadingManager();
  manager.setURLModifier(u => { const n = decodeURIComponent(u.split('/').pop()).toLowerCase(); return urls.get(n) || u; });
  const [ld, pega] = carregador(principal.name, manager);
  return new Promise((ok, erro) => ld.load(urls.get(principal.name.toLowerCase()), r => ok(preparar(pega(r), cfg)), undefined, erro));
}
