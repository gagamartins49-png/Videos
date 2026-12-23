// ============================================================================
//  Linha do tempo do Short "E se o Papai Noel tivesse só 1 hora para entregar todos os presentes?"
//  (Projeto E se? #032). O trenó fica perto da origem (de frente para -z) e o mundo passa por baixo:
//  cada trecho é uma cidade (Polo Norte, Tóquio, Cairo, Paris, Londres, Rio, Nova York, Cidade do México)
//  e, no fim, a última casa. Relógio regressivo de 60:00 até 00:01.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
const interp = (K, t) => { for (let i = 0; i < K.length - 1; i++) { const [a, va] = K[i], [b, vb] = K[i + 1]; if (t <= b) return va + (vb - va) * clamp((t - a) / (b - a)); } return K[K.length - 1][1]; };
const interpS = (K, t) => { for (let i = 0; i < K.length - 1; i++) { const [a, va] = K[i], [b, vb] = K[i + 1]; if (t <= b) return va + (vb - va) * smooth(a, b, t); } return K[K.length - 1][1]; };

export const CENAS = [
  ['gancho', 0, 3.8], ['apresenta', 3.8, 8.0], ['acelera', 8.0, 15.4], ['toquio', 15.4, 19.0], ['cairo', 19.0, 21.0], ['paris', 21.0, 23.0],
  ['londres', 23.0, 26.2], ['fogo', 26.2, 33.4], ['rio', 33.4, 35.4], ['novayork', 35.4, 37.6], ['mexico', 37.6, 41.0],
  ['chega', 41.0, 44.2], ['pousa', 44.2, 48.2], ['entrega', 48.2, 51.6], ['exausto', 51.6, 55.3], ['enquete', 55.3, 60.6], ['volta', 60.6, 62.01],
];
export const EV = { decola: 1.5, boom1: 9.3, boom2: 10.9, boom3: 12.4, fogo: 26.4, chamas: 29.6, ultimo: 41.0, freia: 41.4, pousa: 44.6, presente: 49.6, fim: 49.6, enquete: 55.3, volta: 60.6 };
// cidade em cada cena (o "chão" que passa por baixo)
export const CIDADE = { gancho: 'polo', apresenta: 'polo', volta: 'polo', enquete: 'vila', toquio: 'toquio', cairo: 'cairo', paris: 'paris', londres: 'londres', rio: 'rio', novayork: 'novayork', mexico: 'mexico', chega: 'vila', pousa: 'vila' };
export const NOME_CIDADE = { toquio: ['TÓQUIO', 'JAPÃO'], cairo: ['CAIRO', 'EGITO'], paris: ['PARIS', 'FRANÇA'], londres: ['LONDRES', 'REINO UNIDO'], rio: ['RIO DE JANEIRO', 'BRASIL'], novayork: ['NOVA YORK', 'EUA'], mexico: ['CIDADE DO MÉXICO', 'MÉXICO'] };

// segundos que faltam
const RK = [[0, 3600], [EV.decola, 3600], [8.0, 3420], [15.4, 3000], [26.2, 2100], [33.4, 900], [37.6, 600], [41.0, 59], [44.2, 31], [EV.presente - 0.3, 1], [62, 1]];
export function falta(t) { if (t >= 60.6) return 3600; if (t >= EV.presente + 1) return 0; return Math.max(1, Math.round(interp(RK, t))); }
export function casas(t) { if (t < EV.decola || t >= 60.6) return 0; if (t >= EV.presente) return 1000000000; return Math.floor(999999999 * clamp(1 - (interp(RK, t) - 1) / 3599)); }
// velocidade (km/s) e altitude do trenó (m) — o chão fica em y = -alt
export function vel(t) { if (t >= 60.6) return 0; return interpS([[0, 0], [EV.decola, 0], [3.8, 0.4], [8.0, 0.6], [13.0, 30000], [41.0, 30000], [44.0, 0], [62, 0]], t); }
export function alt(t) { if (t >= 60.6) return 0; return interpS([[0, 0], [EV.decola, 0], [3.8, 22], [7.9, 60], [8.0, 160], [15.3, 160], [15.4, 30], [26.1, 30], [26.2, 260], [33.3, 260], [33.4, 30], [41.0, 30], [44.2, 0], [62, 0]], t); }
// calor do atrito (0..1) e chamas
export const calor = (t) => (t < 60.6 ? smooth(24.0, 30.5, t) * (1 - smooth(42.0, 46.0, t)) : 0);
export const chamas = (t) => smooth(EV.chamas - 0.4, EV.chamas + 0.6, t) * (1 - smooth(41.0, 43.0, t));
export const fumaca = (t) => smooth(41.0, 42.0, t) * (1 - smooth(52, 56, t));
// cansaço do Papai Noel
export const cansaco = (t) => smooth(33.0, 41.0, t) * (t < 60.6 ? 1 : 0);
// velocidade de rolagem do chão (m/s, estilizada)
export function rolagem(t) { const n = shot(t).nome; if (n === 'gancho' || n === 'volta') return 0 + 22 * smooth(EV.decola, 3.8, t); if (n === 'apresenta') return 30; if (n === 'acelera') return 60; if (n === 'fogo') return 80; if (n === 'chega') return 30 * (1 - smooth(41.4, 44.0, t)); if (n === 'pousa' || n === 'entrega' || n === 'exausto' || n === 'enquete') return 0; return 70; }

// ------------------------------------------------------------------ câmeras (trenó perto da origem, de frente para -z)
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': return [[4.6 + 0.2 * k, 2.0 + 0.9 * k, -2.6 + 5.4 * k], [0, 1.3 + 0.3 * k, -0.6 + 0.6 * Math.sin(Math.PI * k) - 1.2 * k * k], 52, 5.2, 3.5];
    case 'volta': return [[4.6, 2.0, -2.6], [0, 1.3, -0.6], 52, 5.2, 3.5];
    case 'apresenta': return [[7.5 - 2 * k, 2.5 + 1.5 * k, 3 - 2 * k], [0, 0.8, -3], 50];
    case 'acelera': { const a = 0.4 * Math.sin(u * 2.2); return [[4.2 * Math.cos(a) + 0.6, 1.4 + 0.6 * k, 5.5 * Math.sin(a) + 4.5], [0, 0.9, -3.5], 54 + 8 * k]; }
    case 'toquio': case 'novayork': return [[2.6 + 0.6 * u, 4.4, 8.4], [-0.4, 0.5, -10], 56, 8.5, 5];
        case 'rio': return [[-6.0, 4.8 - 0.3 * u, 1.6 - 0.8 * u], [0.6, 0.4, -2.4], 54, 7.6, 5];
    case 'paris': case 'mexico': case 'cairo': return [[-2.6, 3.8, 7.2], [-0.4, 0.3, -12], 56, 8, 5];
    case 'londres': return [[3.6, -0.6, 3.6], [0, 2.4, -2.6], 54, 6, 4];
    case 'fogo': { if (u < 0.45) return [[-3.6 + 0.4 * k, 1.6, -7.4], [0, 1.6, -2.4], 50, 5.6, 3.5]; return [[2.5 + 0.3 * k, 2.3, -3.5 - 0.3 * k], [0.1, 1.2, -0.4], 50, 4.4, 4.5]; }
    case 'chega': return [[-7 + 1.5 * k, 1.6 + 0.4 * k, 8.5], [-0.5, 2.0 - 0.6 * k, -3], 50, 9, 6];
    case 'pousa': return [[-2.5 - 0.3 * k, 1.85, -2.3 + 0.3 * k], [0.1, 1.4, 0.2], 48, 3.5, 2.5];
    case 'entrega': return [[200 + 2.7, 1.15, 1.6], [200 + 0.8, 0.75, -1.1], 46, 3.2, 2.0];
    case 'exausto': return [[200 + 1.1 - 0.2 * k, 1.05, 2.5 - 0.3 * k], [200 - 0.5, 0.75, -0.3], 46, 2.8, 2.0];
    case 'enquete': { const a = -0.75 + 0.3 * u; return [[-2 + 9.5 * Math.sin(a), 3.4, -2 + 9.5 * Math.cos(a)], [-2.2, 2.2, -2.5], 50, 9, 6]; }
  }
  return [[0, 5, 10], [0, 0, 0], 50];
}
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const c = CENAS[CENAS.length - 1]; return { nome: c[0], t0: c[1], t1: c[2], u: 1, cam: camera(c[0], t, c[1], c[2]) };
}
export const PONTOS = {};
