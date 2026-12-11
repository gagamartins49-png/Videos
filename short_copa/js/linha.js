// ============================================================================
//  Linha do tempo do Short "E se os fandoms de K-pop fizessem uma Copa do Mundo?" (Projeto E se? #027)
//  Humor saudável: final ARMY x BLINK num estádio genérico. Nada de logos oficiais; o resultado fica
//  em aberto (a bola para em cima da linha) e a pergunta vai pros comentários.
//  Campo: x ±20, z ±30 (gol norte em z = -30). Funções PURAS do tempo.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const beat = (t) => t * BPM / 60;
export const CENAS = [
  ['gancho', 0, 4.2], ['sorteio', 4.2, 8.9], ['torcida', 8.9, 13.4], ['saida', 13.4, 17.9], ['drible', 17.9, 22.6], ['gol', 22.6, 27.2],
  ['var', 27.2, 31.8], ['cartao', 31.8, 36.4], ['intervalo', 36.4, 41.0], ['votacao', 41.0, 45.6], ['penalti', 45.6, 50.2],
  ['taca', 50.2, 55.0], ['final', 55.0, 62],
];
export const EV = {
  apito: 13.9, passe: 14.6, chute: 24.0, rede: 24.9, comemora: 25.2, varApito: 27.5, cartao: 33.0, showLuz: 36.8, fogos: [37.4, 38.3, 39.2, 40.0],
  votos: [41.4, 45.0], cobra: 47.2, linha: 48.6, taca: 50.6, enquete: 55.3, volta: 60.9, gritos: [0.3, 9.2, 25.0, 37.0, 48.7, 55.2],
};
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const GOL_Z = -30;

// bola: posição [x, y, z] por cena
export function bola(t) {
  const [nome] = cenaAt(t);
  if (nome === 'saida') { const u = smooth(EV.passe, EV.passe + 0.8, t); return [lerp(0, -4, u), 0.11, lerp(0, -2, u)]; }
  if (nome === 'drible') { const u = (t - 17.9) / 4.7; return [-4 + 3 * Math.sin(u * 5) * (1 - u) + 2 * u, 0.11, lerp(-2, -18, u) - 0.7]; }
  if (nome === 'gol') {
    if (t < EV.chute) return [-1.6, 0.11, -18.7];
    const u = clamp((t - EV.chute) / (EV.rede - EV.chute)); if (u < 1) return [lerp(-1.6, 2.2, u), 0.11 + 1.6 * Math.sin(u * Math.PI * 0.8), lerp(-18.7, GOL_Z - 0.6, u)];
    const d = t - EV.rede; return [2.2, Math.max(0.11, 1.3 - 4.9 * d * d), GOL_Z - 1.0 + 0.2 * Math.exp(-d * 3)];
  }
  if (nome === 'penalti') {
    if (t < EV.cobra) return [0, 0.11, GOL_Z + 9];
    const u = clamp((t - EV.cobra) / (EV.linha - EV.cobra)); const e = 1 - (1 - u) * (1 - u);   // desacelera e PARA na linha
    return [lerp(0, 1.4, e), 0.11, lerp(GOL_Z + 9, GOL_Z + 0.02, e)];
  }
  return [0, 0.11, 0];
}

// câmera: [posição, alvo, fov]
export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  switch (nome) {
    case 'gancho': { const ang = 0.8 + 0.6 * k; return { nome, cam: [[Math.sin(ang) * 46, 30 - 18 * k, Math.cos(ang) * 46], [0, 1.5, 0], 50 - 8 * k] }; }
    case 'sorteio': return { nome, cam: [[0, 5 + 1 * k, 4 - 4 * k], [2.2, 16.5, -41], 50] };
    case 'torcida': { return { nome, cam: [[12 + 2 * k, 4.5, 10 - 12 * k], [38, 8, -6 - 10 * k], 50] }; }
    case 'saida': return { nome, cam: [[-6 + 3 * k, 2.4, 8 - 2 * k], [-1, 1.0, -1], 50] };
    case 'drible': { const bb = bola(t); return { nome, cam: [[bb[0] + 7.5, 2.2, bb[2] + 3.5], [bb[0], 1.0, bb[2] - 1.5], 46] }; }
    case 'gol': return t < EV.rede + 0.15 ? { nome, cam: [[6.5, 1.6, -14.5], [0.5, 1.2, -26], 50] } : { nome, cam: [[11.5, 2.4, -16], [lerp(8, 15.5, smooth(EV.rede, EV.comemora + 0.6, t)), 1.2, lerp(-21, -24.5, smooth(EV.rede, EV.comemora + 0.6, t))], 52] };
    case 'var': return { nome, cam: [[17.5 - 0.8 * k, 1.7, 3.2], [21.4, 1.5, 0], 46 - 4 * k] };
    case 'cartao': return { nome, cam: [[2.8, 1.7, 7.2 - 1.2 * k], [0.4, 1.5, 2], 44] };
    case 'intervalo': { const ang = 0.4 - 0.9 * k; return { nome, cam: [[Math.sin(ang) * 13, 3.2 + 1.5 * k, Math.cos(ang) * 13], [0, 2.2, 0], 54] }; }
    case 'votacao': return { nome, cam: [[0, 2.0, 2 - 4 * k], [0, 10, -40], 56] };
    case 'penalti': return t < EV.cobra + 0.1 ? { nome, cam: [[3.5, 1.5, GOL_Z + 13], [0, 1.1, GOL_Z + 3], 46] } : { nome, cam: [[0.5, 0.42, GOL_Z - 1.1], [1.7, 0.2, GOL_Z + 0.9], 50] };
    case 'taca': { const ang = -0.4 + 0.8 * k; return { nome, cam: [[Math.sin(ang) * 10, 3.0 + 0.8 * k, Math.cos(ang) * 10], [0, 1.8, 0], 46] }; }
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[1.5 * Math.sin(k2 * 1.5), 3.2, 12 - 1.5 * k2], [0, 2.4, 0], 56] }; }
  }
}
