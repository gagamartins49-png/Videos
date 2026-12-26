// ============================================================================
//  Linha do tempo do Short "Como eles começaram: BTS — parte 2" (Projeto E se? #035).
//  Da estreia na TV (13/06/2013) à primeira vitória num programa de música (maio de 2015).
//  Cenários em pontos diferentes do mundo 3D:
//    x = 0   dormitório (convivência, brigas, reconciliação, vídeos para os fãs)
//    x = 200 sala de treino com espelho (o caçula aprendendo, treino sem parar)
//    x = 300 palco de programa de TV (estreia, prêmio de revelação, primeira vitória)
//  Personagens estilizados e genéricos (sem rosto real); nomes só em texto.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export const DUR = 76;
export const CENAS = [
  ['gancho', 0, 3.9], ['estreia', 3.9, 8.6], ['publico', 8.6, 13.6], ['convive', 13.6, 22.3], ['briga', 22.3, 25.9], ['paz', 25.9, 30.0],
  ['cacula', 30.0, 35.9], ['fas', 35.9, 42.1], ['premio', 42.1, 47.7], ['espera', 47.7, 52.6], ['treino2', 52.6, 56.6],
  ['vitoria', 56.6, 68.0], ['final', 68.0, 75.0], ['volta', 75.0, 76.01],
];
// membros: 0 RM, 1 SUGA, 2 J-HOPE, 3 JIN, 4 V, 5 JUNGKOOK, 6 JIMIN (mesmo visual da parte 1)
export const EV = { titulo: 0.05, estreia: 3.9, publico: 8.6, convive: 13.6, briga: 22.3, paz: 25.9, toca: 27.0, cacula: 30.0, fas: 35.9, post: 37.0,
  premio: 42.1, trofeu1: 44.6, espera: 47.7, treino2: 52.6, vitoria: 56.6, anuncio: 61.0, emocao: 63.1, final: 68.0, enquete: 68.0, volta: 75.0 };

// ------------------------------------------------------------------ câmeras  [pos, alvo, fov, foco, faixa]
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': return [[300 + 0.6 - 0.3 * k, 2.95, 6.6 - 1.0 * k], [300, 2.85, -1.0], 46, 7.2 - 1.0 * k, 4];
    case 'volta': return [[300 + 0.6, 2.95, 6.6], [300, 2.85, -1.0], 46, 7.2, 4];
    case 'estreia': { const a = -0.45 + 0.9 * k; return [[300 + 6.4 * Math.sin(a), 3.0 - 0.1 * k, -1.2 + 6.4 * Math.cos(a)], [300, 2.85, -1.2], 44, 6.4, 4]; }
    case 'publico': return [[300 - 2.6 + 0.9 * k, 2.3, 9.8 - 0.6 * k], [300 + 0.3, 2.9, -1.0], 46, 10.0, 5];
    case 'convive': return [[1.9 - 0.5 * k, 1.85 - 0.2 * k, 3.4 - 0.5 * k], [-0.4, 0.95, -0.7], 60, 3.4, 2.6];
    case 'briga': return [[1.5 + 0.1 * k, 1.75, 3.2 - 0.2 * k], [-0.45, 1.8, 0.3], 52, 3.3, 2.4];
    case 'paz': return [[1.6 - 0.1 * k, 1.75, 3.0 - 0.15 * k], [-0.45, 1.78, 0.3], 52, 3.2, 2.4];
    case 'cacula': return [[200 + 0.25 - 0.1 * k, 1.8, -1.95], [200 - 0.02, 1.82, 1.0], 64, 2.4, 3];
    case 'fas': return [[1.0 + 0.1 * k, 1.8, 2.9 - 0.25 * k], [-0.1, 1.8, -0.1], 52, 3.0, 2.2];
    case 'premio': return [[300 + 0.9 - 0.4 * k, 2.8, 5.6 - 0.8 * k], [300, 2.8, -0.05], 46, 5.4 - 0.8 * k, 3.5];
    case 'espera': return [[1.25 + 0.3 * k, 2.45 - 0.15 * k, 2.55 - 0.2 * k], [0.1, 0.45, 0.25], 56, 2.8, 2.2];
    case 'treino2': { const a = 0.35 * Math.sin((t - t0) * 0.5); return [[200 + 3.6 * Math.sin(a), 1.95, 5.0 * Math.cos(a)], [200, 1.78, -0.4], 52, 4.8, 3.5]; }
    case 'vitoria': {
      if (t < 61.0) { const g = smooth(56.6, 61.0, t); return [[300 - 1.2 + 1.0 * g, 2.95, 7.6 - 1.8 * g], [300, 2.9, -0.05], 46, 7.6 - 1.8 * g, 4]; }
      if (t < 63.1) { const g = smooth(61.0, 63.1, t); return [[300 + 3.2 - 0.6 * g, 3.4 - 0.3 * g, 5.4 - 0.4 * g], [300, 2.95, -0.2], 50, 6.2, 5]; }
      const g = smooth(63.1, 68.0, t); return [[300 + 0.4 - 0.2 * g, 2.6, 2.9 - 0.4 * g], [299.95, 2.66, -0.05], 50, 2.7 - 0.4 * g, 2.2];
    }
    case 'final': return [[300 + 0.5 * Math.sin((t - t0) * 0.35), 2.9 + 0.2 * k, -2.75 + 0.3 * k], [300, 1.4, 5.0], 58, 6.5, 6];
  }
  return [[0, 2, 5], [0, 1, 0], 50];
}
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const c = CENAS[CENAS.length - 1]; return { nome: c[0], t0: c[1], t1: c[2], u: 1, cam: camera(c[0], t, c[1], c[2]) };
}
export const PONTOS = {};
