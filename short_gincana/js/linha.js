// ============================================================================
//  Linha do tempo do Short "E se os fãs de K-pop competissem com os fãs da Billie Eilish?" (#030)
//  Game show de TV num estúdio genérico: 6 provas, 3 × 3, desempate com troca de lugar e festa.
//  Personagens genéricos e estilizados (sem rostos reais), nenhum logo/música oficial.
//  Estúdio: pódios em x = ±3,6 (K-pop à esquerda, Billie à direita), telão em z = -9.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const beat = (t) => t * BPM / 60;
export const CENAS = [
  ['gancho', 0, 4.2], ['apresenta', 4.2, 8.9], ['grito', 8.9, 13.4], ['silencio', 13.4, 17.9], ['coreo', 17.9, 22.6], ['choro', 22.6, 27.2],
  ['luz', 27.2, 31.8], ['fila', 31.8, 36.4], ['placar', 36.4, 41.0], ['desempate', 41.0, 45.6], ['troca', 45.6, 50.2],
  ['festa', 50.2, 55.0], ['final', 55.0, 62],
];
// pontos: K-pop vence grito, coreo, luz; Billie vence silêncio, choro, fila → 3 × 3
export const PONTOS = [['grito', 'k', 11.6], ['silencio', 'b', 16.4], ['coreo', 'k', 21.2], ['choro', 'b', 25.8], ['luz', 'k', 30.4], ['fila', 'b', 35.0]];
export const placar = (t) => { let k = 0, b = 0; for (const [, q, t0] of PONTOS) if (t >= t0) q === 'k' ? k++ : b++; return [k, b]; };
export const EV = { gritoK: 9.8, sussurro: 10.9, mexe: 15.2, apaga: 27.4, empate: 36.8, troca: 46.4, festa: 50.6, enquete: 55.3, volta: 60.9, gritos: [0.3, 9.8, 21.2, 30.4, 36.9, 50.6, 55.2] };
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const KX = -2.3, BX = 2.3;

export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  const time = (x, d = 5.6, fov = 44) => [[x + 0.6 * (x > 0 ? -1 : 1), 2.1, d], [x, 2.25, 0], fov];
  switch (nome) {
    case 'gancho': return { nome, cam: [[0.6 * Math.sin(k * 2), 5.0 - 1.6 * k, 16 - 4 * k], [0, 2.3, -2], 50] };
    case 'apresenta': return { nome, cam: t < 6.6 ? time(KX, 5.8 - 0.4 * k) : time(BX, 5.8 - 0.4 * k) };
    case 'grito': return { nome, cam: [[0, 2.8, 12.5 - 1.0 * k], [0, 2.5, -1], 52] };
    case 'silencio': return { nome, cam: t < 15.6 ? time(BX, 5.5) : time(KX, 5.5) };
    case 'coreo': { const ang = -0.45 + 0.9 * k; return { nome, cam: [[Math.sin(ang) * 12, 3.0, 2 + Math.cos(ang) * 10], [0, 1.9, 0.6], 52] }; }
    case 'choro': return { nome, cam: time(BX, 5.4 - 0.4 * k) };
    case 'luz': return { nome, cam: [[0, 2.8 + 0.6 * k, 12 - 1 * k], [0, 2.2, 0], 52] };
    case 'fila': return { nome, cam: [[-4.4 + 0.4 * k, 2.1, 10.4 - 0.6 * k], [-0.5, 1.25, 4.3], 53] };
    case 'placar': return { nome, cam: [[0, 3.4 - 0.6 * k, 11 - 3 * k], [0, 3.0, -3.4], 50] };
    case 'desempate': return { nome, cam: [[0.5, 2.05, 6.3 - 0.5 * k], [0, 2.15, 1.6], 42] };
    case 'troca': { const ang = 0.4 - 0.8 * k; return { nome, cam: [[Math.sin(ang) * 10, 2.3, 1 + Math.cos(ang) * 9], [0, 2.0, 0], 52] }; }
    case 'festa': { const ang = -0.8 + 1.6 * k; return { nome, cam: [[Math.sin(ang) * 8, 3.2, 2 + Math.cos(ang) * 7], [0, 1.6, 0.5], 54] }; }
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[1.2 * Math.sin(k2 * 1.5), 4.0, 13 - 2 * k2], [0, 2.6, -3], 52] }; }
  }
}
