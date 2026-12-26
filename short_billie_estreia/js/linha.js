// ============================================================================
//  Linha do tempo do Short "Como eles começaram: Billie Eilish — parte 2" (Projeto E se? #036).
//  Os primeiros sucessos: contrato, primeiro EP, shows pequenos, turnê, álbum gravado no quarto,
//  1º lugar, música no topo da parada e a grande noite de prêmios.
//  Cenários em pontos diferentes do mundo 3D:
//    x = 0   quarto do irmão (estúdio caseiro)
//    x = 100 rua de Los Angeles (à noite, com a van da turnê)
//    x = 300 palco enorme (show) / mesmo palco como cerimônia de prêmios (luz dourada)
//    x = 400 casa de show pequena (parede de tijolo, palco baixo, pouca gente)
//  Personagens estilizados e genéricos (sem rosto real); nomes só em texto.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export const DUR = 75;
export const CENAS = [
  ['gancho', 0, 4.3], ['assina', 4.3, 9.3], ['ep', 9.3, 13.8], ['clube', 13.8, 21.5], ['estrada', 21.5, 29.2], ['album', 29.2, 35.5],
  ['lanca', 35.5, 41.0], ['badguy', 41.0, 48.1], ['premio', 48.1, 53.0], ['trofeus', 53.0, 62.0], ['irmaos', 62.0, 66.8], ['final', 66.8, 74.0], ['volta', 74.0, 75.01],
];
export const EV = { titulo: 0.05, assina: 4.3, assinado: 7.3, ep: 9.3, clube: 13.8, letras: 18.3, estrada: 21.5, parte: 25.2, album: 29.2, lanca: 35.5, numero1: 38.4, badguy: 41.0, topo: 43.0, premio: 48.1, trofeus: 53.0, jovem: 57.9, irmaos: 62.0, final: 66.8, volta: 74.0 };
// os 4 prêmios aparecem um por um
export const TROF_T = [53.4, 54.5, 55.6, 56.7];
export const nTrofeus = (t) => (t < EV.trofeus ? (t >= EV.premio + 2.2 ? 1 : 0) : TROF_T.filter((x) => t >= x).length);
// contador do EP / álbum
export function plays(t) {
  if (t < 10.2) return 0;
  if (t < 13.8) { const u = clamp((t - 10.2) / 3.6); return Math.floor(Math.pow(10, 3 + 4.2 * Math.pow(u, 0.7))); }
  const u = clamp((t - 36.0) / 4.8); return Math.floor(Math.pow(10, 5 + 3.0 * Math.pow(u, 0.6)));
}

// ------------------------------------------------------------------ câmeras
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': return [[1.7 - 0.4 * k, 1.75, 2.9 - 0.4 * k], [-0.2, 1.15, -0.9], 58, 2.8, 2.4];
    case 'volta': return [[1.7, 1.75, 2.9], [-0.2, 1.15, -0.9], 58, 2.8, 2.4];
    case 'assina': { if (t < 7.0) { const g = smooth(4.3, 7.0, t); return [[-0.3 + 0.12 * g, 1.5, -0.5 - 0.15 * g], [0.5, 1.3, -1.75], 46, 1.4, 0.9]; } const g = smooth(7.0, 9.3, t); return [[1.6 - 0.2 * g, 1.7, 1.6 - 0.2 * g], [0.3, 1.35, -1.0], 56, 2.4, 2.0]; }
    case 'ep': { const g = smooth(0, 1, u); return [[-0.15 - 0.25 * g, 1.55, 2.3 - 0.35 * g], [-1.3, 1.12, 0.2], 54, 2.4 - 0.3 * g, 2.0]; }
    case 'clube': {
      if (t < 18.3) { const g = smooth(13.8, 18.3, t); return [[400 + 1.6 - 0.8 * g, 2.25 - 0.1 * g, 8.2 - 1.6 * g], [400, 2.3, -1.0], 46, 8.6 - 1.6 * g, 5]; }
      const g = smooth(18.3, 21.5, t); return [[400 - 0.5 + 0.6 * g, 1.6, -0.1 + 0.1 * g], [400 + 0.2, 1.45, 4.0], 58, 2.4, 2.4];
    }
    case 'estrada': {
      if (t < 25.2) { const g = smooth(21.5, 25.2, t); return [[100 - 3.4 + 0.8 * g, 1.7, 9.0 - 1.2 * g], [100 - 0.4, 1.65, 3.7], 46, 5.6 - 1.0 * g, 5]; }
      const g = smooth(25.2, 29.2, t); return [[100 - 1.5 + 3.0 * g, 2.0, 10.0], [100 + 3.0 + 6.0 * g, 1.2, 4.0], 50, 7.5, 6];
    }
    case 'album': { const g = smooth(0, 1, u); return [[0.45 + 0.2 * g, 1.62, 0.9 - 0.25 * g], [-0.25, 1.62, -1.0], 54, 2.1, 1.8]; }
    case 'lanca': { if (t < 39.2) { const g = smooth(35.5, 39.2, t); return [[-0.3 + 0.12 * g, 1.5, -0.5 - 0.15 * g], [0.5, 1.3, -1.75], 46, 1.4, 0.9]; } const g = smooth(39.2, 41.0, t); return [[1.7 - 0.2 * g, 1.75, 2.3 - 0.3 * g], [0.0, 1.35, -0.6], 58, 2.6, 2.2]; }
    case 'badguy': {
      if (t < 45.8) { const g = smooth(41.0, 45.8, t); return [[300 + 0.6, 3.0 + 4 * g, 7.0 + 12 * g], [300, 3.4 + 0.3 * g, -1.0], 46 + 6 * g, 7 + 12 * g, 6 + 6 * g]; }
      const g = smooth(45.8, 48.1, t); return [[300 + 0.9 - 0.3 * g, 2.6, 3.6 - 0.5 * g], [300, 3.1, 0.0], 50, 3.5 - 0.5 * g, 2.6];
    }
    case 'premio': { const g = smooth(0, 1, u); return [[300 - 1.2 + 1.0 * g, 3.0 - 0.1 * g, 8.4 - 2.4 * g], [300, 3.2, -0.2], 46, 8.4 - 2.4 * g, 5]; }
    case 'trofeus': {
      if (t < 57.9) { const g = smooth(53.0, 57.9, t); return [[300 + 1.6 - 0.3 * g, 2.55, 2.1 - 0.2 * g], [300 + 0.55, 2.45, -0.15], 50, 2.3, 1.8]; }
      const g = smooth(57.9, 62.0, t); return [[300 + 0.5 - 0.2 * g, 2.65, 2.9 - 0.4 * g], [300 - 0.05, 3.2, 0.0], 50, 2.9 - 0.4 * g, 2.2];
    }
    case 'irmaos': { const g = smooth(0, 1, u); return [[299.0 + 0.4 * g, 3.0, 3.6 - 0.5 * g], [299.7, 3.2, 0.0], 52, 3.5 - 0.5 * g, 2.6]; }
    case 'final': { const g = smooth(0, 1, u); return [[300 + 0.25 + 0.4 * Math.sin(u * 2), 3.6 + 0.15 * g, -2.4 + 0.3 * g], [300, 1.2, 6.0], 58, 6.5, 6]; }
  }
  return [[0, 2, 5], [0, 1, 0], 50];
}
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const c = CENAS[CENAS.length - 1]; return { nome: c[0], t0: c[1], t1: c[2], u: 1, cam: camera(c[0], t, c[1], c[2]) };
}
export const PONTOS = {};
