// Coordenadas da planta (metros):
//   x = 0 (lado do Sistema de Lazer) → 10 (Lote 12)
//   z = 0 (Rua Flor de Liz Brancas, frente) → fundos (~29.7 no bico do lote)
//   y = altura. Térreo em 0, pavimento superior em U.
// No mundo 3D: X = x, Y = y, Z = -z (a rua fica em Z positivo).

export const U = 3.75;          // nível do piso do pavimento superior (piso a piso)
export const COBERTURA = 6.75;  // fundo da laje de cobertura
export const T = 0.15;          // espessura das paredes

export const LOTE = [[0, 0], [10, 0], [10, 26.17], [4.7, 29.7], [0, 26.23]];

// Ambientes: [nome, x do rótulo, z do rótulo, pavimento ('G' térreo / 'U' superior), x de chegada, z de chegada]
// (chegada = onde o "Ir para…" coloca a pessoa; null = não aparece na lista)
export const AMBIENTES = [
  ['Rua Flor de Liz Brancas', null, null, 'G', 7.0, -2.5],
  ['Garagem coberta', 3.3, 7.6, 'G', 5.25, 6.2],
  ['Hall de entrada coberto', 8.0, 6.0, 'G', 6.9, 6.0],
  ['Hall de entrada', 6.5, 8.9, 'G', 6.6, 8.6],
  ['Sala de estar', 7.6, 13.0, 'G', 8.8, 11.6],
  ['Sala de jantar', 7.5, 19.5, 'G', 8.9, 21.5],
  ['Cozinha', 3.2, 21.0, 'G', 3.2, 21.0],
  ['Despensa', 3.3, 18.8, 'G', 3.3, 19.0],
  ['Home office 2', 3.3, 16.9, 'G', 3.3, 16.7],
  ['Lavabo', 2.8, 15.4, 'G', 3.2, 15.5],
  ['Home office 1', 3.3, 13.5, 'G', 3.3, 13.9],
  ['Depósito', 3.3, 11.8, 'G', 3.3, 11.9],
  ['Área gourmet', 7.4, 24.2, 'G', 7.3, 23.0],
  ['Pomar', 1.0, 25.5, 'G', 1.5, 25.3],
  ['Vaga dos fundos', 3.5, 26.0, 'G', 4.5, 24.4],
  ['Corredor lateral', .85, 17.0, 'G', .85, 16.0],
  ['Rua dos Girassóis Brancos', -.2, 31.4, 'G', -.2, 31.4],
  ['Varanda coberta 1', 3.8, 7.0, 'U', 4.5, 6.5],
  ['Hall / circulação', 6.6, 12.0, 'U', 6.6, 14.0],
  ['Dormitório 1', 3.8, 10.2, 'U', 4.5, 11.4],
  ['Banheiro 1', 3.3, 12.6, 'U', 3.2, 12.8],
  ['Dormitório 2', 3.8, 15.0, 'U', 4.6, 13.8],
  ['Closet', 3.6, 17.4, 'U', 3.6, 17.4],
  ['Suíte master', 3.6, 20.0, 'U', 3.6, 21.8],
  ['Banheiro 2', 7.6, 22.4, 'U', 7.5, 22.0],
  ['Lavanderia / banho pet', 8.6, 17.6, 'U', 8.6, 17.5],
  ['Jardim de inverno', 8.9, 20.7, 'U', 8.55, 21.8],
  ['Varanda coberta 2', 7.3, 24.6, 'U', 7.2, 24.0],
  ['Vazio · pé-direito duplo', 8.5, 13.3, 'U', null, null],
];

// Zonas para o indicador "onde estou": [pavimento, nome, x1, z1, x2, z2]
export const ZONAS = [
  ['G', 'Garagem coberta', 0, 5, 5.9, 11], ['G', 'Hall de entrada coberto', 5.9, 4.6, 9.9, 7], ['G', 'Hall de entrada / escada', 5.9, 7, 9.9, 10.8],
  ['G', 'Sala de estar', 4.95, 10.8, 9.9, 17.5], ['G', 'Sala de jantar', 4.95, 17.5, 9.9, 22.3], ['G', 'Cozinha', 1.7, 19.45, 4.95, 23.4],
  ['G', 'Despensa', 1.7, 18.15, 4.95, 19.45], ['G', 'Hall dos escritórios', 3.9, 14.5, 4.95, 15.95], ['G', 'Home office 2', 1.7, 15.95, 4.95, 18.15], ['G', 'Lavabo', 1.7, 14.5, 4.95, 15.95],
  ['G', 'Home office 1', 1.7, 12.4, 4.95, 14.5], ['G', 'Depósito', 1.7, 11, 4.95, 12.4], ['G', 'Área gourmet', 4.95, 22.3, 9.9, 25.8],
  ['G', 'Corredor lateral', 0, 11, 1.7, 23.4], ['G', 'Vaga dos fundos', 1.75, 23.4, 5.4, 30], ['G', 'Pomar', 0, 23.4, 10, 30], ['G', 'Jardim frontal', 0, 0, 10, 5.8], ['G', 'Rua Flor de Liz Brancas', -60, -20, 70, 0], ['G', 'Rua dos Girassóis Brancos', -20, 26.3, 14, 50],
  ['U', 'Varanda coberta 1', 1.6, 5.1, 6, 8.9], ['U', 'Hall superior', 6, 7, 7.2, 8.3], ['U', 'Escada', 7.17, 7.1, 9.9, 10.8], ['U', 'Dormitório 1', 1.65, 8.9, 5.95, 11.85],
  ['U', 'Hall dos dormitórios', 5.0, 11.85, 5.95, 13.25], ['U', 'Banheiro 1', 1.65, 11.85, 5.95, 13.25], ['U', 'Dormitório 2', 1.65, 13.25, 5.95, 16.3], ['U', 'Closet', 1.65, 16.3, 5.95, 18.45],
  ['U', 'Suíte master', 1.65, 18.45, 5.95, 22.45], ['U', 'Circulação', 5.95, 8.3, 7.25, 20], ['U', 'Lavanderia / banho pet', 7.25, 15.85, 9.9, 20],
  ['U', 'Jardim de inverno', 7.95, 20, 9.9, 21.4], ['U', 'Banheiro 2', 5.95, 20, 9.9, 23.6], ['U', 'Varanda coberta 2', 1.6, 22.45, 9.9, 26.1],
];

// Cenas (como as do SketchUp). corte = altura (m) acima da qual o modelo é cortado; null = sem corte.
// alvo = ponto para onde a câmera olha (coordenadas da planta); th/ph/r = órbita (giro, inclinação, distância).
export const CENAS = {
  'casa-completa':   {nome: 'Casa completa',   corte: null,     alvo: [5, 2, 15],   th: .55, ph: .62,  r: 38},
  'planta-terreo':   {nome: 'Planta térreo',   corte: 3.1,      alvo: [5, 0, 14.5], th: 0,   ph: 1.52, r: 38},
  'planta-superior': {nome: 'Planta superior', corte: U + 2.3,  alvo: [5, U, 14.5], th: 0,   ph: 1.52, r: 38},
  'fachada':         {nome: 'Fachada',         corte: null,     alvo: [6.8, 3.4, 5], th: -.03, ph: .1, r: 18},
};
