// ============================================================================
//  Linha do tempo do Short "E se as ARMYs fundassem um país?" (Projeto E se? #026)
//  Humor e curiosidade. Bonecos genéricos; nenhum logo oficial. Número de fãs: comunidade
//  oficial do grupo no app de fãs passou de 30 milhões (2025). Sets 3D separados (offset em x).
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const beat = (t) => t * BPM / 60;
export const CENAS = [
  ['gancho', 0, 4.2], ['ilha', 4.2, 8.9], ['povo', 8.9, 13.4], ['compara', 13.4, 17.9], ['bandeira', 17.9, 22.6], ['hino', 22.6, 27.2],
  ['borahae', 27.2, 31.8], ['cidade', 31.8, 36.4], ['recordes', 36.4, 41.0], ['caridade', 41.0, 45.6], ['visita', 45.6, 50.2],
  ['feriado', 50.2, 55.0], ['final', 55.0, 62],
];
export const SETX = { oceano: 0, grafico: 200, praca: 400, cidade: 600, campo: 800, aeroporto: 1000 };
export const SET_DE = { gancho: 'oceano', ilha: 'oceano', povo: 'oceano', compara: 'grafico', bandeira: 'praca', hino: 'praca', borahae: 'praca', feriado: 'praca', final: 'praca', cidade: 'cidade', recordes: 'cidade', caridade: 'campo', visita: 'aeroporto' };
export const EV = {
  sobe: [0.2, 3.4], barcos: 9.2, conta: [9.6, 12.4], barras: [14.0, 16.8], ultrapassa: 16.4, bandeira: [18.4, 21.6], hino: 22.9, oi: 28.4,
  predios: [32.0, 35.6], recorde: [36.8, 38.2, 39.6], planta: 41.4, aviao: [45.8, 48.0], porta: 48.2, grito: 48.6, fogos: [50.6, 51.4, 52.1, 52.9, 53.6, 54.3], enquete: 55.3, volta: 60.9,
  gritos: [9.6, 22.9, 48.6, 55.2],
};
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const noite = (nome) => nome === 'feriado' || nome === 'final';
export const ilhaSobe = (t) => t >= 4.2 ? 1 : smooth(EV.sobe[0], EV.sobe[1], t);
export function aviaoPos(t) { const u = smooth(EV.aviao[0], EV.aviao[1], t); return [lerp(-40, 0, u), lerp(9, 0, Math.min(1, u * 1.15)), -2]; }
// populações aproximadas (milhões) — Portugal ~10,6; Austrália ~27; comunidade oficial do grupo: +30
export const BARRAS = [['PORTUGAL', 10.6, '~10 MI'], ['AUSTRÁLIA', 27.2, '~27 MI'], ['ARMY*', 33.5, '+30 MI']];

export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  switch (nome) {
    case 'gancho': { const ang = 0.4 + 0.5 * k; return { nome, cam: [[Math.sin(ang) * 24, 7 - 2 * k, Math.cos(ang) * 24], [0, 2 + 2 * k, 0], 50] }; }
    case 'ilha': { const ang = 0.9 + 0.6 * k; return { nome, cam: [[Math.sin(ang) * 20, 10 - 2 * k, Math.cos(ang) * 20], [0, 2, 0], 52] }; }
    case 'povo': return { nome, cam: [[14 - 4 * k, 4.5, 20 - 3 * k], [0, 1.5, 6], 54] };
    case 'compara': return { nome, cam: [[-1.0, 4.4 + 0.6 * k, 21 + 1 * k], [-1.0, 4.4 + 0.4 * k, 0], 54] };
    case 'bandeira': return { nome, cam: [[2.2, 1.4, 9 - 1.5 * k], [0, 2.4 + 5.5 * smooth(EV.bandeira[0], EV.bandeira[1], t), -2], 56] };
    case 'hino': { const ang = 0.6 - 1.0 * k; return { nome, cam: [[Math.sin(ang) * 16, 9 - 2 * k, 6 + Math.cos(ang) * 14], [0, 1.5, 4], 54] }; }
    case 'borahae': return { nome, cam: [[0.3 + 0.3 * k, 1.8, 8.4 - 0.6 * k], [0, 1.75, 3.6], 46] };
    case 'cidade': { const ang = 0.7 + 0.5 * k; return { nome, cam: [[Math.sin(ang) * 46, 24 - 4 * k, Math.cos(ang) * 46], [0, 3, -2], 50] }; }
    case 'recordes': return { nome, cam: [[0.6 - 0.8 * k, 2.4, 9 - 2 * k], [0, 8, -9.9], 56] };
    case 'caridade': return { nome, cam: [[5 - 2 * k, 3.2 - 0.6 * k, 9 - 1 * k], [0, 0.9, 0], 54] };
    case 'visita': return t < EV.aviao[1] + 0.2 ? { nome, cam: [[6, 2.4, 14], [aviaoPos(t)[0] * 0.6, 2.4, -2], 54] } : { nome, cam: [[3.5, 2.2, 9], [1.0, 2.0, 0], 52] };
    case 'feriado': return { nome, cam: [[0, 3 + 1 * k, 18], [0, 9, -6], 60] };
    default: { const k2 = smooth(55, 62, t); return { nome: 'final', cam: [[2 * Math.sin(k2 * 1.5), 6 - 1 * k2, 20 - 3 * k2], [0, 5, -4], 56] }; }
  }
}
