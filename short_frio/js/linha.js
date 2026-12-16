// ============================================================================
//  Linha do tempo do Short "E se a temperatura caísse 30 graus em 1 hora?" (Projeto E se? #027).
//  Rua de uma cidade brasileira (sobrados coloridos, calçadão, coqueiros), termômetro gigante na praça.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const beat = (t) => t * BPM / 60;
export const CENAS = [
  ['gancho', 0, 4.4], ['apresenta', 4.4, 8.0], ['vento', 8.0, 15.8], ['ar', 15.8, 20.0], ['cano', 20.0, 28.0],
  ['carro', 28.0, 32.2], ['roupa', 32.2, 40.0], ['geada', 40.0, 47.6], ['robo', 47.6, 55.0], ['final', 55.0, 62],
];
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const EV = { m10: 8.0, ar: 15.8, m30: 20.0, cano: 24.4, carro: 28.0, tec: 28.9, roupa: 32.2, esgotado: 33.6, m60: 40.0, geada: 40.6, cobertor: 47.6, congela: 51.6, enquete: 55.3, volta: 60.6, sustos: [0.3, 8.0, 24.4, 40.0, 51.6] };

// minuto do experimento (o gancho é uma prévia: cai tudo de uma vez e volta pros 32°C)
const MK = [[0, 0], [0.6, 0], [3.8, 60], [4.4, 60], [4.41, 0], [7.6, 0], [8.5, 10], [19.4, 17], [20.3, 30], [39.3, 38], [40.3, 60], [62, 60]];
export function minuto(t) {
  for (let i = 0; i < MK.length - 1; i++) { const [a, va] = MK[i], [b, vb] = MK[i + 1]; if (t <= b) return va + (vb - va) * smooth(a, b, t); }
  return 60;
}
export const temp = (m) => 2 + 30 * (1 - m / 60) ** 2;          // queda rápida no começo (frente fria), 32 → 2 °C
export const frio = (t) => clamp((32 - temp(minuto(t))) / 30);  // 0 calor … 1 gelado
export const geada = (t) => (t < 4.4 ? smooth(2.6, 3.8, t) : smooth(40.2, 43.0, t));

export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  switch (nome) {
    case 'gancho': return { nome, cam: [[0.2 + 0.4 * k, 1.05, 11.2 - 0.9 * k], [-1.8, 2.5, 5.8], 50] };
    case 'apresenta': return { nome, cam: [[5 - 2 * k, 3.4, 15.5], [-0.8, 1.9, 1.5], 50] };
    case 'vento': return { nome, cam: [[-0.2 + 1.0 * k, 1.75, 10.6 - 0.6 * k], [-0.6, 1.3, 4.6], 46] };
    case 'ar': return { nome, cam: [[-2.6 - 0.3 * k, 2.0, -0.6 - 0.3 * k], [-6.0, 1.5, -4.4], 48] };
    case 'cano': { const u = smooth(EV.cano - 0.3, EV.cano + 0.6, t); return { nome, cam: [[2.0 + 0.3 * k, 2.1 - 0.1 * u, 0.8 - 0.4 * k], [3.35, 2.3, -4.8], 48 - 4 * u] }; }
    case 'carro': return { nome, cam: [[13.5 - 0.5 * k, 2.0, 8.0 - 0.4 * k], [7.3, 1.0, 1.6], 36] };
    case 'roupa': return { nome, cam: [[-1.4 - 1.2 * k, 1.7, 6.2 - 0.5 * k], [-2.3, 1.45, -3.0], 48] };
    case 'geada': { const d = smooth(43.6, 47.6, t); return { nome, cam: [[-3 + 4 * k, 12 - 6 * d, 17 - 2 * d], [-0.8 * d, 4.5 - 2.6 * d, -6 + 9 * d], 48] }; }
    case 'robo': return { nome, cam: [[-0.2 - 0.3 * k, 1.55, 9.6 - 0.6 * k], [-1.05, 1.3, 6.6], 38] };
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[0.2 + 0.4 * k2, 1.05, 12.0 - 0.8 * k2], [-1.8, 2.5, 5.8], 50] }; }
  }
}

