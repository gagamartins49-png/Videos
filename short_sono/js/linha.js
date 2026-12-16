// ============================================================================
//  Linha do tempo do Short "E se você ficasse 7 dias sem dormir?" (Projeto E se? #029).
//  Apartamento em corte (cozinha • sala • quarto) + uma rua com faixa de pedestre. Contador de dias sempre na tela.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const beat = (t) => t * BPM / 60;
export const CENAS = [
  ['gancho', 0, 4.0], ['apresenta', 4.0, 8.0], ['cafe', 8.0, 15.2], ['transito', 15.2, 20.0], ['sombras', 20.0, 30.0],
  ['humor', 30.0, 40.0], ['desliga', 40.0, 55.0], ['final', 55.0, 62],
];
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const EV = { dia1: 8.0, dia2: 15.2, buzina: 17.4, dia3: 20.0, sombra: 24.2, dia4: 30.0, ri: 34.6, chora: 36.2, briga: 37.8, dia6: 40.0, cochilo: 44.6, dia7: 49.8, apaga: 53.0, dorme: 55.0, enquete: 55.3, volta: 60.4, sustos: [0.3, 17.4, 24.2, 37.8, 44.6, 53.0] };
export const ROBO_X = { cozinha: -3.6, sala: 0, quarto: 3.6 };
export const RUA_X = 60;   // a rua fica longe do apartamento

// dia (inteiro) e horas acordado; o gancho folheia do dia 1 ao 7
const DIAS = [[1, 4.0, 15.2], [2, 15.2, 20], [3, 20, 30], [4, 30, 40], [6, 40, 49.8], [7, 49.8, 62]];
export function dia(t) { if (t < 4) return 1 + Math.floor(6 * clamp((t - 0.6) / 2.8)); for (const [d, a, b] of DIAS) if (t < b) return d; return 7; }
export function horas(t) { if (t < 4) return (dia(t) - 1) * 24; for (const [d, a, b] of DIAS) if (t < b) return (d - 1) * 24 + Math.floor(23 * clamp((t - a) / (b - a))); return 167; }
// luz do dia (1 = manhã clara, 0 = madrugada)
export const luzDia = (t) => { const n = cenaAt(t)[0]; return n === 'cafe' ? 0.85 : n === 'transito' ? 0.35 : n === 'humor' ? 0.6 : 0; };

export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  switch (nome) {
    case 'gancho': return { nome, cam: [[0.05, 1.86, 1.55 - 0.25 * k], [0, 1.82, 0.2], 38, 1.35, 1.2] };
    case 'apresenta': return { nome, cam: [[1.2 - 1.0 * k, 2.6, 9.4 - 0.8 * k], [0.2, 1.3, -0.6], 50] };
    case 'cafe': return { nome, cam: [[-2.0 - 0.4 * k, 1.75, 1.9 - 0.3 * k], [-3.7, 1.25, -2.0], 46] };
    case 'transito': { const u = smooth(EV.buzina - 0.4, EV.buzina + 0.4, t); return { nome, cam: [[RUA_X + 3.6 - 0.8 * u, 1.4, 5.2 - 1.0 * u], [RUA_X - 0.6, 1.0, 0.2], 46] }; }
    case 'sombras': return { nome, cam: [[1.9 - 1.2 * k, 1.9, 4.6 - 0.6 * k], [0.3, 1.4, -2.4], 48] };
    case 'humor': { const u = smooth(EV.briga - 0.2, EV.briga + 0.6, t); return { nome, cam: [[lerp(0.6 - 0.4 * k, -1.6, u), 1.75, lerp(3.2 - 0.6 * k, 1.6, u)], [lerp(-0.6, -4.3, u), 1.35, lerp(-0.2, -1.9, u)], 44] }; }
    case 'desliga': { const u = smooth(EV.dia7, EV.apaga, t); return { nome, cam: [[0.1, 1.8 - 0.1 * u, 3.6 - 1.4 * u], [0, 1.55, 0], 44 - 4 * u] }; }
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[3.2 + 0.4 * k2, 2.0 - 0.2 * k2, 2.2 - 0.5 * k2], [4.0, 0.75, -1.5], 46] }; }
  }
}
