// ============================================================================
//  Linha do tempo do Short "E se o BTS virasse presidente do Brasil?" (Projeto E se? #024)
//  Humor, sem política real: nenhuma pessoa, partido ou eleição de verdade. Os sete ídolos
//  são bonecos low-poly genéricos. Cada cena acontece num "set" 3D separado (offset em x).
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const CENAS = [
  ['palco', 0, 4.2], ['cadeira', 4.2, 8.9], ['show', 8.9, 13.4], ['fas', 13.4, 17.9], ['fila', 17.9, 22.6], ['urna', 22.6, 26.9],
  ['posse', 26.9, 31.8], ['segunda', 31.8, 36.4], ['escola', 36.4, 41.0], ['praca', 41.0, 45.6], ['turne', 45.6, 50.2],
  ['quem', 50.2, 55.0], ['final', 55.0, 62],
];
export const SETX = { show: 0, gabinete: 200, rua: 400, palacio: 600, escola: 800, praca: 1000 };
export const SET_DE = { palco: 'show', show: 'show', fas: 'show', final: 'show', cadeira: 'gabinete', segunda: 'gabinete', quem: 'gabinete', fila: 'rua', urna: 'rua', posse: 'palacio', turne: 'palacio', escola: 'escola', praca: 'praca' };
export const EV = {
  drop: 0.0, empurra: 5.6, cai: 7.4, show: 9.0, gritos: [9.4, 13.6, 27.4, 55.2], voto: 23.4, cem: 24.0, posse: 27.1, confete: 28.0,
  segunda: 32.4, sinal: 36.5, estatua: 41.4, flash: [42.2, 42.9, 43.5, 44.1, 44.8], aviao: 46.2, decola: 47.0, panico: 48.4, fa: 51.0, enquete: 55.3, volta: 59.6,
};
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const beat = (t) => t * BPM / 60;

// coreografia sincronizada (estilo K-pop): troca de passo a cada 4 tempos
export function danca(t, i = 0, k = 1) {
  const b = beat(t) + i * 0.04, passo = Math.floor(b / 4) % 4, ph = b * Math.PI, s = Math.sin(ph), c = Math.cos(ph), up = Math.abs(s);
  let p;
  if (passo === 0) p = { aLz: 2.3 + 0.4 * s, aRz: -2.3 + 0.4 * s, y: -0.06 * up, torso: 0.05 * s, head: -0.1, lL: 0.2 * s, lR: -0.2 * s, dx: 0.12 * s };
  else if (passo === 1) p = { aRx: -1.6 * Math.max(0, s), aLx: -1.6 * Math.max(0, -s), aLz: 0.3, aRz: -0.3, y: -0.08 * up, headY: 0.3 * s, torso: 0.1 };
  else if (passo === 2) p = { torso: 0.25 * c, head: -0.2 * c, aLz: 1.0 + 0.5 * c, aRz: -1.0 - 0.5 * c, aLx: -0.6, aRx: -0.6, y: -0.12 * up, dx: 0.2 * c };
  else p = { aLx: -1.2, aRx: -1.2, aLz: 0.9 * s, aRz: 0.9 * s, y: -0.1 * up, lL: 0.35 * Math.max(0, s), lR: 0.35 * Math.max(0, -s), headY: -0.25 * s };
  for (const key of Object.keys(p)) p[key] *= k;
  return p;
}
// formação em V dos sete
export const FORM = [[0, 0], [-0.75, 0.5], [0.75, 0.5], [-1.5, 1.0], [1.5, 1.0], [-2.25, 1.5], [2.25, 1.5]];

// câmera: [posição, alvo, fov] em coordenadas locais do set (a cena soma o offset)
export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  switch (nome) {
    case 'palco': { const ang = 0.5 - 0.6 * k; return { nome, cam: [[Math.sin(ang) * 6.5, 2.2 + 0.6 * k, -3 + Math.cos(ang) * 6.5], [0, 2.2, -3.6], 52 - 4 * k] }; }
    case 'cadeira': return { nome, cam: [[0.6 - 0.8 * k, 2.0, 2.6 - 0.4 * k], [0, 1.2, -3.0], 52] };
    case 'show': return { nome, cam: [[0.5, 2.4, 13 - 4 * k], [0, 2.6, -4], 52] };
    case 'fas': { const ang = 0.7 + 0.5 * k; return { nome, cam: [[Math.sin(ang) * 20, 12 - 2 * k, 10 + Math.cos(ang) * 16], [0, 0, 8], 55] }; }
    case 'fila': { const ang = 0.6 + 0.4 * k; return { nome, cam: [[Math.sin(ang) * 16, 13 - 3 * k, -2 + Math.cos(ang) * 16], [0, 0, -3], 52] }; }
    case 'urna': return { nome, cam: [[2.2 - 0.3 * k, 2.3, -7.0 - 0.4 * k], [-0.1, 1.0, -10], 46 - 6 * k] };
    case 'posse': return { nome, cam: [[0.8 * Math.sin(k * 2), 1.9 + 2.5 * k, 7.5 + 2 * k], [0, 1.6 + 0.4 * k, -1], 54] };
    case 'segunda': { const ang = 0.9 - 0.5 * k; return { nome, cam: [[Math.sin(ang) * 8, 4.2, 2 + Math.cos(ang) * 8], [0, 1.0, 1.5], 52] }; }
    case 'escola': return { nome, cam: [[0.6 - 1.2 * k, 1.9, 5.5 - 0.8 * k], [0, 2.3, -4], 56] };
    case 'praca': { const ang = 0.6 + 1.0 * k; return { nome, cam: [[Math.sin(ang) * 8, 1.4, Math.cos(ang) * 8], [0, 3.6, 0], 56] }; }
    case 'turne': { const p = aviaoPos(t); return { nome, cam: [[0, 1.4, 12], [p[0] * 0.6, Math.max(2.6, p[1] - 0.6), -2], 56] }; }
    case 'quem': return { nome, cam: [[1.6 - 0.8 * k, 1.6, 0.4 - 0.6 * k], [0, 1.15, -3.4], 48 - 8 * k] };
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[2.5 * Math.sin(k2 * 1.5), 2.8, 7.5 - 1.5 * k2], [0, 2.4, -3.6], 52] }; }
  }
}

// avião da turnê (coordenadas do set do palácio)
export function aviaoPos(t) { const u = smooth(EV.aviao, 50.2, t), d = smooth(EV.decola, 50.2, t); return [lerp(-14, 14, u), 1.6 + 9 * d * d, -1.5 - 3 * u, 0.22 * d]; }
