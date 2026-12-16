// ============================================================================
//  Linha do tempo do Short "E se um raio caísse a 10 metros de você?" (Projeto E se? #031).
//  Campo aberto à noite, tempestade. O robô é o ponto mais alto. Um raio cai a 10 m; câmera lenta do
//  clarão e do trovão; "cabelo" em pé; corrente se espalhando em círculos no chão molhado; tensão de
//  passo (pés afastados = erro clássico); último recurso: agachado com os pés juntos; segundo raio longe
//  (3 s até o trovão ≈ 1 km); abrigo: carro fechado ou prédio.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export const ROBO = [0, 0, 0];
export const RAIO = [-7, 0, -7.1];          // ponto do impacto: ~10 m do robô
export const RAIO2 = [24, 0, -66];          // segundo raio, ~1 km "na história" (longe no cenário)
export const CASA = [15, 0, -30], CARRO = [9.5, 0, -22];

export const CENAS = [
  ['gancho', 0, 3.6], ['apresenta', 3.6, 8.0], ['clarao', 8.0, 12.4], ['trovao', 12.4, 16.4], ['cabelo', 16.4, 20.2],
  ['corrente', 20.2, 25.8], ['passo', 25.8, 35.0], ['correr', 35.0, 40.2], ['agacha', 40.2, 47.6], ['longe', 47.6, 51.8],
  ['abrigo', 51.8, 55.3], ['enquete', 55.3, 60.6], ['volta', 60.6, 62.01],
];
export const EV = { raio: 0.45, replay: 8.7, trovao: 12.7, cabelo: 16.4, corrente: 20.2, aneis: 22.6, passo: 25.8, sobe: 29.4, erro: 32.6, correr: 35.0, agacha: 40.2, raio2: 47.9, trovao2: 50.9, abrigo: 51.8, enquete: 55.3, volta: 60.6, raio3: 61.75 };

// brilho do raio (0..1) e do clarão por raio
const pulso = (t, t0, d = 0.5) => { const u = t - t0; if (u < 0 || u > d) return 0; return Math.exp(-u * 9) * (0.6 + 0.4 * Math.abs(Math.sin(u * 70))) + (u < 0.18 ? 0.6 * (u > 0.08 ? 1 : 0) : 0); };
export function raio1(t) { return Math.max(pulso(t, EV.raio, 0.7), t >= 8 && t < 12.4 ? pulso(t, EV.replay, 2.6) * 0.95 : 0, pulso(t, EV.raio3, 0.4)); }
// no replay o raio fica aceso em "câmera lenta"
export function raio1Visivel(t) { if (t >= EV.raio && t < 3.0) return (1 - smooth(EV.raio + 0.9, 2.9, t)) * (t < EV.raio + 0.3 || Math.sin(t * 23) > -0.2 ? 1 : 0.25); if (t >= EV.replay && t < 12.4) return 1 - smooth(EV.replay + 1.4, EV.replay + 3.2, t); if (t >= EV.raio3) return 1; return 0; }
export function raio2(t) { return pulso(t, EV.raio2, 0.6); }
export function raio2Visivel(t) { return t >= EV.raio2 && t < EV.raio2 + 1.3 ? (1 - smooth(EV.raio2 + 0.6, EV.raio2 + 1.3, t)) * (Math.sin(t * 29) > -0.3 ? 1 : 0.3) : 0; }
export const flash = (t) => clamp(raio1(t) * 1.0 + raio2(t) * 0.25);
// anéis de corrente no chão (0..1 de força)
export function corrente(t) { return Math.max(smooth(EV.raio, EV.raio + 0.1, t) * (1 - smooth(EV.raio + 0.6, EV.raio + 1.8, t)), t >= 20.2 && t < 40.2 ? smooth(20.2, 21.0, t) : 0, t >= EV.raio3 ? 1 : 0); }
// "cabelo" em pé (carga no ar)
export function cabelo(t) { return Math.max(1 - smooth(0.45, 1.6, t), t < 0.45 ? smooth(0, 0.3, t) : 0, t >= 16.4 && t < 20.2 ? smooth(16.6, 17.6, t) : 0, t >= 60.6 ? smooth(60.8, 61.6, t) : 0); }
export const onda = (t) => (t >= EV.trovao && t < 16.4 ? clamp((t - EV.trovao) / 2.2) : -1);

// ------------------------------------------------------------------ câmeras
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': case 'volta': { const q = nome === 'volta' ? 0 : k; return [[3.6 - 0.4 * q, 1.35, 6.4 - 0.6 * q], [-2.6, 3.4, -5.6], 62, 0, 0]; }
    case 'apresenta': return [[7 + 2 * k, 3.2 + 2.6 * k, 9 + 3 * k], [0, 1.0, 0], 46];
    case 'clarao': return [[1.4 - 0.3 * k, 1.55, 3.1 - 0.4 * k], [-6.4, 4.2, -6.6], 56, 0, 0];
    case 'trovao': return [[-13.5 + 1.0 * k, 1.9, 3.6], [-3.2, 1.6, -3.4], 50, 11, 9];
    case 'cabelo': return [[0.75 - 0.15 * k, 1.9, 1.75 - 0.2 * k], [0, 1.72, 0], 40, 1.9, 0.9];
    case 'corrente': return [[-2.8, 15 - 2 * k, 6.6 - 1 * k], [-3.0, 0, -2.4], 52, 0, 0];
    case 'passo': { if (t < EV.erro) return [[1.5 - 0.2 * k, 1.05, 2.9 - 0.3 * k], [0, 0.55, 0], 46, 3.0, 2.0]; const q = smooth(EV.erro, 35, t); return [[1.3 + 1.2 * q, 1.2 + 0.8 * q, 2.6 + 1.0 * q], [0, 0.6, 0], 46, 3.4, 2.4]; }
    case 'correr': { const x = corridaX(t); return [[x + 1.8, 1.5, 5.5], [x + 0.6, 0.8, 0], 48, 5.6, 3]; }
    case 'agacha': return [[1.9 - 0.3 * k, 1.0, 2.6 - 0.3 * k], [0, 0.45, 0], 44, 3.0, 2.0];
    case 'longe': return [[1.6, 0.95, 3.4], [13, 6.5, -50], 52, 0, 0];
    case 'abrigo': return [[-1.8, 1.6 + 0.4 * k, 4.2], [10, 1.4, -25], 44, 0, 0];
    case 'enquete': { const a = 0.6 + 0.3 * u; return [[Math.sin(a) * 12, 6.5, Math.cos(a) * 12], [-2.5, 1.2, -3], 54, 0, 0]; }
  }
  return [[0, 5, 10], [0, 0, 0], 50];
}
// corrida do robô (35 → 40,2): passos longos de volta e meia volta
export function corridaX(t) { const u = clamp((t - 35.4) / 4.6); return -1.2 + 5.5 * u; }
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const c = CENAS[CENAS.length - 1]; return { nome: c[0], t0: c[1], t1: c[2], u: 1, cam: camera(c[0], t, c[1], c[2]) };
}
export const PONTOS = {};
