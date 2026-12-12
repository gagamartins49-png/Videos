// ============================================================================
//  Linha do tempo do Short "E se os fãs de K-pop fossem num show da Billie Eilish (e vice-versa)?" (#028)
//  Humor saudável: os dois fandoms se estranham e terminam juntos. Cantora e idols são personagens
//  genéricos e estilizados (sem rostos reais), arena genérica, música própria. Palco: frente em z = -7.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const beat = (t) => t * BPM / 60;
export const CENAS = [
  ['gancho', 0, 4.2], ['silencio', 4.2, 8.9], ['chegam', 8.9, 13.4], ['fanchant', 13.4, 17.9], ['onda', 17.9, 22.6], ['virou', 22.6, 27.2],
  ['virada', 27.2, 31.8], ['moletom', 31.8, 36.4], ['sussurro', 36.4, 41.0], ['vela', 41.0, 45.6], ['balada', 45.6, 50.2],
  ['juntos', 50.2, 55.0], ['final', 55.0, 62],
];
export const EV = { entram: 9.2, grito: 14.2, onda: 18.2, virou: 23.4, show2: 27.4, empresta: 42.0, choro: 46.6, juntos: 50.6, enquete: 55.3, volta: 60.9, gritos: [0.3, 14.2, 23.6, 27.6, 50.6, 55.2] };
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
// modo do palco: 'chill' (1ª parte) ou 'kpop' (2ª parte); 'mistura' no fim
export const modo = (t) => (t < 22.6 ? 'chill' : t < 27.2 ? 'virando' : t < 45.6 ? 'kpop' : t < 50.2 ? 'balada' : 'juntos');
export const GRUPO_K = [-4.5, 3.5];    // onde ficam os fãs de K-pop na 1ª parte (x, z)
export const GRUPO_B = [0.5, 2.5];     // onde ficam os fãs chill na 2ª parte

export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  switch (nome) {
    case 'gancho': return { nome, cam: [[0.5, 3.4 - 0.8 * k, 18 - 5 * k], [0, 2.0, -8], 50] };
    case 'silencio': return { nome, cam: [[1.6 - 0.8 * k, 2.4, -2.2 - 0.6 * k], [0.45, 2.75, -7.3], 46] };
    case 'chegam': return { nome, cam: [[-1.5, 4.6, 8.8 - 1.2 * k], [GRUPO_K[0] - 0.5 * k, 1.0, GRUPO_K[1]], 50] };
    case 'fanchant': return t < 16.0 ? { nome, cam: [[-2.0, 2.9, 7.8], [GRUPO_K[0], 1.5, GRUPO_K[1]], 46] } : { nome, cam: [[1.2, 2.4, -2.6], [0.4, 2.75, -7.3], 42] };
    case 'onda': { const ang = -0.5 + 0.8 * k; return { nome, cam: [[Math.sin(ang) * 3, 5.5 + 1 * k, -6 + Math.cos(ang) * 1], [0, 1.2, 8], 58] }; }
    case 'virou': return { nome, cam: [[2.2 - 1.2 * k, 2.4, 0.5], [0, 2.2, -8.5], 50] };
    case 'virada': { const ang = 0.5 - 1.0 * k; return { nome, cam: [[Math.sin(ang) * 5, 2.6 + 0.6 * k, -3.2 + Math.cos(ang) * 1.5], [0, 2.3, -9.6], 54] }; }
    case 'moletom': return { nome, cam: [[GRUPO_B[0] + 3.2 - 1 * k, 2.7, GRUPO_B[1] + 4.8], [GRUPO_B[0], 1.35, GRUPO_B[1]], 46] };
    case 'sussurro': return { nome, cam: [[GRUPO_B[0] - 1.2, 1.75, GRUPO_B[1] - 3.6], [GRUPO_B[0], 1.55, GRUPO_B[1]], 44] };
    case 'vela': return { nome, cam: [[GRUPO_B[0] + 1.6, 1.7, GRUPO_B[1] - 2.6], [GRUPO_B[0] - 0.4, 1.4, GRUPO_B[1] + 0.2], 44] };
    case 'balada': return { nome, cam: [[GRUPO_B[0] - 0.8 + 0.6 * k, 1.75, GRUPO_B[1] - 2.8], [GRUPO_B[0], 1.6, GRUPO_B[1] + 0.3], 42 - 4 * k] };
    case 'juntos': { const ang = 0.9 - 1.6 * k; return { nome, cam: [[Math.sin(ang) * 6, 3.8, 3 + Math.cos(ang) * 6], [0, 1.4, 2.6], 54] }; }
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[1.2 * Math.sin(k2 * 1.5), 4.4, 16 - 2 * k2], [0, 2.4, -6], 52] }; }
  }
}
