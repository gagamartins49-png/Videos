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

export const DUR = 70;
export const CENAS = [
  ['gancho', 0, 3.8], ['empresa', 3.8, 8.6], ['chegada', 8.6, 22.0], ['dorm', 22.0, 31.0], ['treino', 31.0, 39.0], ['mesa', 39.0, 45.0],
  ['janela', 45.0, 51.0], ['estreia', 51.0, 58.0], ['estadio', 58.0, 64.2], ['final', 64.2, 69.0], ['volta', 69.0, 70.01],
];
// ordem de chegada (fatos públicos): RM primeiro (2010) ... Jimin por último (2012)
export const MEMBROS = [
  { nome: 'RM', ano: '2010', sub: 'O PRIMEIRO • ESCREVIA RAP' },
  { nome: 'SUGA', ano: '2010', sub: 'PRODUZIA AS PRÓPRIAS BATIDAS' },
  { nome: 'J-HOPE', ano: '2010', sub: 'DANÇARINO DE RUA' },
  { nome: 'JIN', ano: '2011', sub: 'CHAMADO NA RUA' },
  { nome: 'V', ano: '2011', sub: 'MANTIDO EM SEGREDO' },
  { nome: 'JUNGKOOK', ano: '2011', sub: 'O CAÇULA, COM 13 ANOS' },
  { nome: 'JIMIN', ano: '2012', sub: 'O ÚLTIMO A ENTRAR' },
];
export const CHEGA0 = 8.8, CHEGA_DT = 1.86;   // membro k chega em CHEGA0 + k * CHEGA_DT
export const EV = { titulo: 0.05, empresa: 3.8, chegada: CHEGA0, dorm: 22.0, treino: 31.0, mesa: 39.0, janela: 45.0, estreia: 51.0, palmas: 53.2, vira: 58.0, estadio: 59.6, final: 64.2, enquete: 64.2, volta: 69.0 };

// ------------------------------------------------------------------ câmeras
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': return [[2.0 - 0.3 * k, 2.05 + 0.2 * k, 3.1 + 0.6 * k], [-0.7, 0.85, -0.4], 64, 3.4, 3];
    case 'volta': return [[2.0, 2.05, 3.1], [-0.7, 0.85, -0.4], 64, 3.4, 3];
    case 'empresa': return [[100 + 6.5 - 2.5 * k, 2.2 + 1.2 * (1 - k), 11 - 3 * k], [100 - 0.5, 3.2, 0], 50, 9, 6];
    case 'chegada': return [[100 + 1.2 - 0.6 * k, 1.75, 8.6 - 1.4 * k], [100 - 0.2, 1.45, 0.8], 44, 7.6 - 1.4 * k, 4];
    case 'dorm': return [[1.9 - 0.5 * k, 1.85 - 0.2 * k, 3.4 - 0.5 * k], [-0.4, 0.95, -0.7], 60, 3.4, 2.6];
    case 'treino': { const a = 0.35 * Math.sin(u * 2.2); return [[200 + 4.6 * Math.sin(a), 1.5, 5.8 * Math.cos(a)], [200, 1.0, -0.4], 52, 5.8, 3.5]; }
    case 'mesa': return [[1.25 + 0.3 * k, 2.45 - 0.15 * k, 2.55 - 0.2 * k], [0.1, 0.35, 0.25], 56, 2.8, 2.2];
    case 'janela': return [[1.2 - 0.15 * k, 1.55, 1.9 - 0.5 * k], [1.2, 1.45, -2.2], 58, 3.4, 3.0];
    case 'estreia': return [[300 + 1.8 - 0.8 * k, 2.7, 10.5 - 1.5 * k], [300, 1.7, -1.2], 46, 10, 5];
    case 'estadio': { const e = smooth(0, 1, u); return [[300 + 1.0 - 0.2 * e, 2.7 + 20.8 * e * e, 9 + 52 * e], [300, 1.7 + 2.8 * e, -1.2 - 0.8 * e], 46 + 10 * e, 0, 0]; }
    case 'final': { const a = 0.15 * u; return [[300 + 6 * Math.sin(a) + 0.8, 23.5 - 1.5 * u, 61 - 4 * u], [300, 4.5, -2], 56, 0, 0]; }
  }
  return [[0, 2, 5], [0, 1, 0], 50];
}
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const c = CENAS[CENAS.length - 1]; return { nome: c[0], t0: c[1], t1: c[2], u: 1, cam: camera(c[0], t, c[1], c[2]) };
}
export const PONTOS = {};
