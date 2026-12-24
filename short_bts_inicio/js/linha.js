// ============================================================================
//  Linha do tempo do Short "Como eles começaram: BTS — parte 1" (Projeto E se? #033).
//  Cenários em pontos diferentes do mundo 3D:
//    x = 0   dormitório apertado (beliches, mesinha, janela para a cidade)
//    x = 100 rua de Seul com o prédio pequeno da empresa (chegadas)
//    x = 200 sala de treino com espelho
//    x = 300 palco pequeno da estreia que vira estádio lotado em roxo
//  Personagens estilizados e genéricos (sem rosto real); nomes só em texto.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export const DUR = 76;
export const CENAS = [
  ['gancho', 0, 4.2], ['empresa', 4.2, 10.4], ['chegada', 10.4, 31.6], ['dorm', 31.6, 41.0], ['treino', 41.0, 50.5], ['mesa', 50.5, 56.8],
  ['janela', 56.8, 63.4], ['vespera', 63.4, 69.4], ['final', 69.4, 75.0], ['volta', 75.0, 76.01],
];
// ordem de chegada (fatos públicos): RM primeiro (2010) ... Jimin por último (2012)
export const MEMBROS = [
  { nome: 'RM', ano: '2010', sub: 'O PRIMEIRO • ESCREVIA RAP' },
  { nome: 'SUGA', ano: '2010', sub: 'PRODUZIA AS PRÓPRIAS BATIDAS' },
  { nome: 'J-HOPE', ano: '2010', sub: 'DANÇARINO DE RUA' },
  { nome: 'JIN', ano: '2011', sub: 'CHAMADO NA RUA PELO VISUAL' },
  { nome: 'V', ano: '2011', sub: 'MANTIDO EM SEGREDO' },
  { nome: 'JUNGKOOK', ano: '2011', sub: 'O CAÇULA, COM 13 ANOS' },
  { nome: 'JIMIN', ano: '2012', sub: 'O ÚLTIMO A ENTRAR' },
];
// instante em que cada um chega ao seu lugar (sincronizado com a narração)
export const CHEGA = [11.2, 14.6, 17.8, 20.6, 23.8, 26.4, 29.2];
export const CHEGA0 = CHEGA[0], CHEGA_DT = 2.9;
export const EV = { titulo: 0.05, empresa: 4.2, chegada: CHEGA[0], dorm: 31.6, treino: 41.0, desistem: 45.2, mesa: 50.5, janela: 56.8, vespera: 63.4, data: 64.0, final: 69.4, enquete: 69.4, volta: 75.0 };

// ------------------------------------------------------------------ câmeras
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': return [[2.0 - 0.3 * k, 2.05 + 0.2 * k, 3.1 + 0.6 * k], [-0.7, 0.85, -0.4], 64, 3.4, 3];
    case 'volta': return [[2.0, 2.05, 3.1], [-0.7, 0.85, -0.4], 64, 3.4, 3];
    case 'empresa': return [[100 + 6.5 - 5.3 * k, 2.2 + 1.2 * (1 - k) - 0.45 * k, 11 - 2.4 * k], [100 - 0.5 + 0.3 * k, 3.2 - 1.75 * k, 0.8 * k], 50 - 6 * k, 9 - 1.4 * k, 6 - 2 * k];
    case 'chegada': return [[100 + 1.2 - 0.6 * k, 1.75 + 0.45 * k, 8.6 - 1.0 * k], [100 - 0.2, 1.45 - 0.05 * k, 0.8], 44, 7.6 - 1.0 * k, 4];
    case 'dorm': return [[1.9 - 0.5 * k, 1.85 - 0.2 * k, 3.4 - 0.5 * k], [-0.4, 0.95, -0.7], 60, 3.4, 2.6];
    case 'treino': { if (t < 45.3) { const v = smooth(41, 45.3, t); return [[200 + 1.7 - 1.2 * v, 1.5, -2.45], [200 - 0.15, 1.05, 1.0], 62, 3.0, 3.5]; } const a = 0.3 * Math.sin((t - 45.3) * 0.5); return [[200 + 4.0 * Math.sin(a), 1.5, 5.6 * Math.cos(a)], [200, 1.1, -0.6], 50, 5.6, 3.5]; }
    case 'mesa': return [[1.25 + 0.3 * k, 2.45 - 0.15 * k, 2.55 - 0.2 * k], [0.1, 0.35, 0.25], 56, 2.8, 2.2];
    case 'janela': return [[1.2 - 0.15 * k, 1.55, 1.9 - 0.5 * k], [1.2, 1.45, -2.2], 58, 3.4, 3.0];
    case 'vespera': { if (t < 65.55) { const g = smooth(63.4, 65.55, t); return [[1.35 + 0.1 * g, 2.3 - 0.15 * g, 2.6 - 0.45 * g], [0.4, 0.7, -0.3], 58, 3.0, 2.4]; } const q = smooth(65.55, 69.4, t); const px = 0.5 + 0.3 * q; return [[px, 1.74, -1.14], [2.62, 1.765, -1.19], 40, 2.1 - px + 0.5, 1.4]; }
    case 'final': return [[1.2 + 0.3 * k, 2.4 + 0.1 * k, 3.0 + 0.4 * k], [0.0, 0.7, -0.1], 58, 3.4, 3];
    case 'estreia': return [[300 + 1.8 - 0.8 * k, 2.7, 10.5 - 1.5 * k], [300, 1.7, -1.2], 46, 10, 5];
    case 'estadio': { const e = smooth(0, 1, u); return [[300 + 1.0 - 0.2 * e, 2.7 + 20.8 * e * e, 9 + 52 * e], [300, 1.7 + 2.8 * e, -1.2 - 0.8 * e], 46 + 10 * e, 0, 0]; }
  }
  return [[0, 2, 5], [0, 1, 0], 50];
}
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const c = CENAS[CENAS.length - 1]; return { nome: c[0], t0: c[1], t1: c[2], u: 1, cam: camera(c[0], t, c[1], c[2]) };
}
export const PONTOS = {};
