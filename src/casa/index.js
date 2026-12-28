// Monta a casa inteira e devolve os grupos (para mostrar/ocultar) e as caixas de colisão.
import * as THREE from 'three';
import {setGroup, solids, mapWalls} from '../construtores.js';
import * as entorno from './entorno.js';
import * as terreo from './terreo.js';
import * as superior from './superior.js';
import * as cobertura from './cobertura.js';

export function construirCasa() {
  const grupos = {
    entorno: new THREE.Group(), terreo: new THREE.Group(), superior: new THREE.Group(), cobertura: new THREE.Group(),
  };
  grupos.entorno.name = 'Terreno e entorno'; grupos.terreo.name = 'Terreo';
  grupos.superior.name = 'Pavimento superior'; grupos.cobertura.name = 'Cobertura';
  for (const [nome, mod] of [['entorno', entorno], ['terreo', terreo], ['superior', superior], ['cobertura', cobertura]]) {
    setGroup(grupos[nome]); mod.construir(grupos[nome]);
  }
  return {grupos, solids, mapWalls};
}
