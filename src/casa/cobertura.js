// Cobertura: laje, platibanda, cornijas e caixa d'água.
import * as THREE from 'three';
import {U, LOTE} from '../config.js';
import {M, MAT, CORES} from '../materiais.js';
import {secaoAtual, addSolid, box, B, cyl, sph, floorRect, vPlane, wall, D, W, rail, ironRail, sofa, bed, table, chair, stool, plant, wardrobe, desk, officeChair,
  toilet, sinkCab, mirror, shower, rug, pendant, frame, tree, cypress, flowers, car, luz, WALL, WOOD, LWOOD, DARK, WHITE} from '../construtores.js';

export function construir(grupo) {
  // laje com vão aberto sobre o jardim de inverno (área descoberta x 7.95–9.9, z 20.0–21.4)
  [[1.05, 4.5, 9.95, 20.0], [1.05, 21.4, 9.95, 26.6], [1.05, 20.0, 7.95, 21.4]].forEach(r => B(r[0], r[1], r[2], r[3], 6.75, 6.92, '#e4e2de', 's'));
  B(1.05, 4.5, 9.95, 4.65, 6.92, 7.3, CORES.CREAM); B(1.05, 26.45, 9.95, 26.6, 6.92, 7.3, CORES.CREAM);
  B(1.05, 4.5, 1.2, 26.6, 6.92, 7.3, CORES.CREAM); B(9.8, 4.5, 9.95, 26.6, 6.92, 7.3, CORES.CREAM);
  // cornija escalonada do volume esquerdo
  secaoAtual('Cornija escalonada do volume esquerdo');
  B(.97, 4.42, 5.6, 4.62, 6.6, 6.98, CORES.CREAM2); B(.97, 4.42, 1.17, 26.68, 6.6, 6.98, CORES.CREAM2);
  B(1.0, 4.46, 5.6, 4.7, 7.3, 7.4, CORES.CREAM2); B(1.0, 4.46, 1.24, 26.6, 7.3, 7.4, CORES.CREAM2);
  // pórtico das colunas: viga e cornija mais alta
  secaoAtual('Pórtico das colunas: viga e cornija mais alta');
  B(5.5, 4.4, 10.05, 7.0, 6.75, 7.15, CORES.CREAM);
  B(5.4, 4.3, 10.12, 7.1, 7.15, 7.3, CORES.CREAM2);
  B(5.46, 4.36, 10.08, 7.04, 7.3, 7.55, CORES.CREAM);
  B(5.36, 4.26, 10.14, 7.14, 7.55, 7.68, CORES.CREAM2);
  B(7.3, 16.5, 9.6, 19.5, 6.92, 8.4, '#cfc9be'); B(7.2, 16.4, 9.7, 19.6, 8.4, 8.5, '#8d8a85');
  // beirais do térreo (hall coberto)
  secaoAtual('Beirais do térreo');
}
