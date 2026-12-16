// ============================================================================
//  Linha do tempo do Short "E se todos os fandoms de K-pop morassem no mesmo prédio por 30 dias?"
//  (Projeto E se? #026). Prédio de 6 níveis (térreo = salão + 5 andares, um por fandom).
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const beat = (t) => t * BPM / 60;
export const CENAS = [
  ['gancho', 0, 4.4], ['apresenta', 4.4, 8.0], ['terraco', 8.0, 20.0], ['som', 20.0, 27.0], ['elevador', 27.0, 31.0],
  ['banheiro', 31.0, 40.0], ['reuniao', 40.0, 55.0], ['final', 55.0, 62],
];
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const EV = { dia1: 8.0, dia15: 20.0, treme: 24.6, porta: 28.2, dia30: 40.0, racha: 42.8, voto: 45.6, empate: 49.0, desliga: 52.4, enquete: 55.3, volta: 60.9, sustos: [0.3, 20.0, 24.6, 42.8, 49.0, 52.4] };
// fandoms (andar 1 a 5) — só nomes e cores, nada de logo oficial
export const FANDOMS = [
  { nome: 'ARMY', cor: 0xb59cf0, cor2: 0x6a4ab8, ls: 0xd8c4ff },
  { nome: 'BLINK', cor: 0xf6a8c8, cor2: 0x24222a, ls: 0xff9ac8 },
  { nome: 'ONCE', cor: 0xffc49c, cor2: 0xff5a9a, ls: 0xffb070 },
  { nome: 'STAY', cor: 0xf29090, cor2: 0x7a2a3a, ls: 0xff6a6a },
  { nome: 'CARAT', cor: 0xa8c8f0, cor2: 0xf4b8c8, ls: 0xbfe0ff },
];
export const ANDAR = 3, W2 = 5, D2 = 3, SHAFT = 3.4;   // prédio: x −5..5, z −3..3; poço do elevador x 3,4..5

export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  switch (nome) {
    case 'gancho': return { nome, cam: [[5 - 2 * k, 2.2, 25 - 2 * k], [0, 10.5, 0], 52] };
    case 'apresenta': return { nome, cam: [[2.2 - 0.6 * k, 1.9, 9.2 - 0.6 * k], [0.4, 2.3, 3.6], 46] };
    case 'terraco': { const ang = -0.5 + 1.0 * k; return { nome, cam: [[Math.sin(ang) * 8.5, 21.6, Math.cos(ang) * 8.5], [0, 19.4, 0], 54] }; }
    case 'som': { const u = smooth(24.6, 26.8, t); return { nome, cam: [[0, 9.2, 27 - 6 * u], [0, 9.2 - 0.4 * u, 0], 50] }; }
    case 'elevador': return { nome, cam: [[3.9 - 0.2 * k, 10.9, 6.0 - 0.5 * k], [4.2, 10.75, 0], 46] };
    case 'banheiro': return { nome, cam: [[-0.6 - 0.6 * k, 7.7, 6.8], [-2.6, 7.4, -0.6], 50] };
    case 'reuniao': return { nome, cam: [[0.3 - 0.2 * k, 3.1, 7.6 - 1.0 * k], [-0.5, 2.2, -2.7], 46] };
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[3.4 + 1.6 * k2, 2.2, 23 + 2 * k2], [0, 10.5, 0], 52] }; }
  }
}
