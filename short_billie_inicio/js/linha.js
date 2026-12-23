// ============================================================================
//  Linha do tempo do Short "Como eles começaram: Billie Eilish — parte 1" (Projeto E se? #034).
//  Cenários em pontos diferentes do mundo 3D:
//    x = 0   quarto pequeno do irmão (computador, microfone simples, teclado, cama)
//    x = 100 rua de Los Angeles com a casinha (palmeiras, pôr do sol)
//    x = 200 sala da aula de dança com espelho
//    x = 300 palco enorme diante de uma multidão
//  Personagens estilizados e genéricos (sem rosto real); nomes só em texto.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export const DUR = 70;
export const CENAS = [
  ['gancho', 0, 3.8], ['casa', 3.8, 8.6], ['quarto', 8.6, 18.0], ['aula', 18.0, 25.0], ['upload', 25.0, 31.0], ['plays', 31.0, 44.0],
  ['reacao', 44.0, 51.0], ['palco', 51.0, 64.2], ['final', 64.2, 69.0], ['volta', 69.0, 70.01],
];
export const EV = { titulo: 0.05, casa: 3.8, quarto: 8.6, grava: 12.6, aula: 18.0, upload: 25.0, enviado: 29.2, plays: 31.0, ligacao: 39.6, reacao: 44.0, palco: 51.0, multidao: 52.4, final: 64.2, volta: 69.0 };
// contador de plays (cresce sem parar)
export function plays(t) {
  if (t < EV.enviado) return 0;
  const u = clamp((t - EV.enviado) / (EV.reacao + 4 - EV.enviado));
  return Math.floor(Math.pow(10, 6.2 * Math.pow(u, 0.75)) - 1);
}

// ------------------------------------------------------------------ câmeras
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': return [[1.7 - 0.4 * k, 1.75, 2.9 - 0.4 * k], [-0.2, 1.15, -0.9], 58, 2.8, 2.4];
    case 'volta': return [[1.7, 1.75, 2.9], [-0.2, 1.15, -0.9], 58, 2.8, 2.4];
    case 'casa': return [[100 + 4 - 3 * k, 1.8 + 1.4 * (1 - k), 17 - 5 * k], [100, 3.0, -1], 50, 14, 9];
    case 'quarto': { const a = 0.4 * Math.sin(u * 1.4 - 0.3); return [[0.2 + 2.0 * Math.sin(a), 1.55, 0.6 + 2.0 * Math.cos(a)], [-0.3, 1.2, -1.0], 54, 2.3, 2.0]; }
    case 'aula': { const a = 0.3 * Math.sin(u * 2.0); return [[200 + 4.2 * Math.sin(a), 1.5, 5.6 * Math.cos(a)], [200, 1.0, -0.4], 52, 5.6, 3.5]; }
    case 'upload': return [[-0.15 + 0.1 * k, 1.32, -0.75 - 0.15 * k], [0.5, 1.1, -1.75], 46, 1.15, 0.7];
    case 'plays': { const z = smooth(0, 1, u); return [[-0.05 - 0.35 * z, 1.35 + 0.1 * z, -0.9 + 0.7 * z], [0.5, 1.1, -1.65], 46 + 6 * z, 1.1 + 0.6 * z, 0.8 + 0.4 * z]; }
    case 'reacao': return [[1.9 - 0.3 * k, 1.7, 2.6 - 0.3 * k], [0.0, 1.1, -0.6], 58, 2.6, 2.2];
    case 'palco': { const e = smooth(0, 1, Math.min(1, u * 1.6)); return [[300 + 0.6, 2.4 + 13.5 * e * e, 6.5 + 42 * e], [300, 3.4 + 0.6 * e, -1.2], 46 + 10 * e, 6.3 + 38 * e, 6 + 30 * e]; }
    case 'final': { const a = 0.15 * u; return [[300 + 6 * Math.sin(a) + 0.6, 15.9 - 1.0 * u, 48.5 - 3 * u], [300, 4.0, -1.2], 56, 0, 0]; }
  }
  return [[0, 2, 5], [0, 1, 0], 50];
}
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const c = CENAS[CENAS.length - 1]; return { nome: c[0], t0: c[1], t1: c[2], u: 1, cam: camera(c[0], t, c[1], c[2]) };
}
export const PONTOS = {};
