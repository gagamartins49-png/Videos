// ============================================================================
//  Linha do tempo do Short "E se os fandoms de K-pop jogassem contra os fãs da Billie Eilish?" (#029)
//  Humor saudável, resultado 1 × 1 e troca de camisas. Personagens genéricos e estilizados (sem rostos
//  reais), estádio genérico, nenhum logo oficial. Campo: x ±20, z ±30 (gol norte z = -30, gol sul z = +30).
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const beat = (t) => t * BPM / 60;
export const CENAS = [
  ['gancho', 0, 4.2], ['perfil', 4.2, 8.9], ['aquece', 8.9, 13.4], ['saida', 13.4, 17.9], ['posse', 17.9, 22.6], ['roubo', 22.6, 27.2],
  ['gol', 27.2, 31.8], ['comemora', 31.8, 36.4], ['empate', 36.4, 41.0], ['torcida', 41.0, 45.6], ['ultimo', 45.6, 50.2],
  ['apito', 50.2, 55.0], ['final', 55.0, 62],
];
export const EV = {
  apito: 13.7, rouba: 24.6, chip: 28.0, rede: 30.2, cruza: 37.4, bike: 38.3, rede2: 38.75, chute3: 47.0, defesa: 47.6, fim: 50.5, troca: 52.0,
  enquete: 55.3, volta: 60.9, gritos: [0.3, 9.2, 30.3, 38.8, 41.4, 47.7, 50.6, 55.2],
};
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const GOL_Z = -30;
// toques do K-pop (triângulos perfeitos)
export const PASSES = [[0, 0], [-5, -4], [3, -7], [-2, -11], [4, -14], [-3, -16], [3, -18], [-1, -14], [3.5, -11.5], [2, -16]];
const passeEm = (t, t0, dt) => { const k = Math.max(0, (t - t0) / dt), i = Math.min(PASSES.length - 2, Math.floor(k)), u = smooth(0, 1, k - i); const a = PASSES[i], b = PASSES[i + 1]; return [lerp(a[0], b[0], u), 0.11, lerp(a[1], b[1], u), i]; };
export function bola(t) {
  const [nome] = cenaAt(t);
  if (nome === 'saida') return passeEm(t, EV.apito + 0.3, 1.05);
  if (nome === 'posse') return passeEm(t, 17.9 - 1.05 * 3.5, 1.05);
  if (nome === 'roubo') { if (t < EV.rouba) return [2, 0.11, -16]; const u = smooth(EV.rouba, 27.2, t); return [lerp(2, 1, u), 0.11, lerp(-16, -22, u)]; }
  if (nome === 'gol') { if (t < EV.chip) return [1, 0.11, -22]; const u = clamp((t - EV.chip) / (EV.rede - EV.chip)); if (u < 1) return [lerp(1, 0.6, u), 0.11 + 1.7 * Math.sin(u * Math.PI) * (u < 0.85 ? 1 : 1), lerp(-22, GOL_Z - 0.4, u)]; const d = t - EV.rede; return [0.6, 0.11, GOL_Z - 0.6 - 0.3 * (1 - Math.exp(-d * 3))]; }
  if (nome === 'empate') { if (t < EV.cruza) return [-9, 0.11, 22]; if (t < EV.bike) { const u = (t - EV.cruza) / (EV.bike - EV.cruza); return [lerp(-9, -0.3, u), 0.11 + 2.0 * Math.sin(u * Math.PI * 0.9), lerp(22, 25.2, u)]; } const u = clamp((t - EV.bike) / (EV.rede2 - EV.bike)); if (u < 1) return [lerp(-0.3, 1.8, u), lerp(1.6, 1.3, u), lerp(25.2, 30.4, u)]; return [1.8, Math.max(0.11, 1.3 - 4.9 * (t - EV.rede2) ** 2), 30.8]; }
  if (nome === 'ultimo') { if (t < EV.chute3) return [0, 0.11, 18]; const u = clamp((t - EV.chute3) / (EV.defesa - EV.chute3)); return [lerp(0, 0.15, u), lerp(0.11, 0.85, u), lerp(18, 28.7, u)]; }
  return [0, 0.11, 0];
}
export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  switch (nome) {
    case 'gancho': { const ang = 0.8 + 0.6 * k; return { nome, cam: [[Math.sin(ang) * 46, 30 - 18 * k, Math.cos(ang) * 46], [0, 1.5, 0], 50 - 8 * k] }; }
    case 'perfil': return { nome, cam: [[-8 + 16 * k, 1.5, 10.5], [-8 + 16 * k, 1.75, 3.2], 46] };
    case 'aquece': { const ang = 0.5 - 0.6 * k; return { nome, cam: [[Math.sin(ang) * 15, 5 - 1.5 * k, 3 + Math.cos(ang) * 13], [0, 0.8, 1], 52] }; }
    case 'saida': case 'posse': { const bb = bola(t); return { nome, cam: [[bb[0] + 9, 7, bb[2] + 9], [bb[0] * 0.6, 0.6, bb[2] - 1], 50] }; }
    case 'roubo': { const bb = bola(t); return { nome, cam: [[bb[0] + 6.5, 2.2, bb[2] + 5], [bb[0], 1.0, bb[2] - 0.5], 48] }; }
    case 'gol': return t < EV.chip + 0.6 ? { nome, cam: [[6.2, 1.9, -16.5], [0.8, 1.0, -23.5], 48] } : { nome, cam: [[5.5, 1.8, -21], [0.8, 1.0, -29], 50] };
    case 'comemora': return { nome, cam: [[2.5 - 1 * k, 1.5, -17.5 + 1 * k], [0, 0.8, -21.5], 50] };
    case 'empate': return t < EV.bike - 0.3 ? { nome, cam: [[-10, 3, 15], [-3, 1.2, 24], 52] } : { nome, cam: [[5.5, 1.4, 21], [0, 1.3, 27], 52] };
    case 'torcida': return { nome, cam: [[0, 3 + 2 * k, 14 - 10 * k], [0, 7, -36], 58] };
    case 'ultimo': return t < EV.chute3 - 0.2 ? { nome, cam: [[4, 1.6, 15], [0, 1.0, 22], 50] } : { nome, cam: [[3.6, 1.6, 24.2], [0.2, 0.8, 29], 48] };
    case 'apito': { const ang = -0.3 + 0.6 * k; return { nome, cam: [[Math.sin(ang) * 9, 2.4, 3 + Math.cos(ang) * 8], [0, 1.2, 1], 50] }; }
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[1.5 * Math.sin(k2 * 1.5), 3.2, 12 - 1.5 * k2], [0, 2.0, 0], 56] }; }
  }
}
