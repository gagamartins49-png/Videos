// ============================================================================
//  Linha do tempo do Short "E se você pulasse de 15 metros numa piscina?" (Projeto E se? #025)
//  Física real: queda de 15 m (com impulso de 1,5 m/s para cima e 2,8 m/s para a frente)
//  → 1,91 s no ar e 17,2 m/s (62 km/h) na água. Mostrada em câmera lenta (4×).
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 112;
export const beat = (t) => t * BPM / 60;
export const CENAS = [
  ['gancho', 0, 3.4], ['predio', 3.4, 7.0], ['trampolim', 7.0, 11.4], ['plataforma', 11.4, 15.6], ['topo', 15.6, 20.4],
  ['queda1', 20.4, 23.6], ['queda2', 23.6, 28.0], ['barriga', 28.0, 36.8], ['pe', 36.8, 40.8], ['corte', 40.8, 55.0], ['final', 55.0, 62],
];
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const EV = {
  pulo: 20.4, impacto: 27.5, barriga: 29.6, pe: 38.0, mergulho: 41.6, sobe: 44.8, mergulho2: 46.2, fundo: 46.75, desce: 49.6, enquete: 55.3, volta: 60.9,
  sustos: [0.3, 20.4, 27.5, 29.6, 46.75],
};
// queda real
export const G = 9.81, Y0 = 15, VY0 = 1.5, VZ0 = 2.8, Z0 = -6.25;
export const TQ = (VY0 + Math.sqrt(VY0 * VY0 + 2 * G * Y0)) / G;          // 1,908 s
export const tau = (t) => clamp((t - EV.pulo) / (EV.impacto - EV.pulo)) * TQ;
export const quedaY = (s) => Y0 + VY0 * s - 0.5 * G * s * s;
export const quedaZ = (s) => Z0 + VZ0 * s;
export const velKmh = (s) => Math.abs(VY0 - G * s) * 3.6;
export const XA = 0, ZA = quedaZ(TQ);                                    // ponto de entrada na água
// profundidade da piscina (5 m; sobe para 1,5 m no "e se fosse rasa")
export const fundo = (t) => lerp(-5, -1.5, smooth(44.6, 45.6, t) * (1 - smooth(49.6, 50.6, t)));

export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  switch (nome) {
    case 'gancho': return { nome, cam: [[-0.35, 19.4 + 0.4 * k, -6.9], [0.1, 0.0, -0.6], 64, 3.6, 30] };
    case 'predio': return { nome, cam: [[11 - 3 * k, 6.5, 15], [-0.6, 7.8, -5], 56] };
    case 'trampolim': return { nome, cam: [[1.8, 2.9 + 0.3 * k, 8.2], [-2.6, 3.9, 1.2], 50] };
    case 'plataforma': return { nome, cam: [[2.6, 8.8 + 0.6 * k, 8.4], [-3.0, 10.1, 0], 50] };
    case 'topo': return { nome, cam: [[3.4 - 0.8 * k, 16.4, -1.0], [0.2, 16.5, -6.2], 50] };
    case 'queda1': return { nome, cam: [[9.5, 10, 2.5], [0, 10.5, -4], 60] };
    case 'queda2': { const s = tau(t), y = Math.max(0.6, quedaY(s)), z = quedaZ(s); return { nome, cam: [[4.6, y + 1.1, z + 3.4], [0, y + 0.2, z], 50] }; }
    case 'barriga': case 'pe': return { nome, cam: [[3.0, 1.05, ZA + 3.3], [0, 0.45, ZA], 50] };
    case 'corte': { const u = smooth(44.6, 45.2, t) * (1 - smooth(49.6, 50.4, t)), y = lerp(-2.5, -0.3, u), d = 8; return { nome, cam: [[d, y, ZA], [0, y, ZA], 46] }; }
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[-0.35, 19.8 - 0.4 * k2, -6.9], [0.1, 0.0, -0.6], 64, 3.6, 30] }; }
  }
}
