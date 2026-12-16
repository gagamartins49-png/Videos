// ============================================================================
//  Linha do tempo do Short "E se ARMY e BLINK trocassem de lugar por 1 dia?" (Projeto E se? #030).
//  Parque com dois acampamentos (roxo e rosa/preto) separados por um portal; palco com telão ao fundo.
//  Meia-noite: o portal troca as torcidas de lado (e a cor do bastão de luz). Manhã: confusão.
//  Tarde: votação empatada no programa de música. Noite: cada um dança a música do outro.
//  Só nomes e cores dos fandoms; nenhum rosto de ídolo, nenhum logo oficial.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
const L3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// fandoms: lado de origem (z<0 = ARMY, z>0 = BLINK); cor da camiseta e do bastão
export const FANDOMS = [
  { nome: 'ARMY', lado: -1, cor: 0x8a5ad8, cor2: 0xd8c8ff, ls: 0xb07aff },
  { nome: 'BLINK', lado: 1, cor: 0x24222a, cor2: 0xff7ab4, ls: 0xff5aa8 },
];
export const PORTAL = [0, 2.3, 0];
export const PALCO_Z = -21;
export const ROBO = [3.3, 0, 1.4];
export const FA_A = [2.3, 0, 7.6];      // fã ARMY (depois da troca, no acampamento rosa)
export const FA_B = [-2.3, 0, -7.4];    // fã BLINK (depois da troca, no acampamento roxo)

export const CENAS = [
  ['gancho', 0, 3.6], ['apresenta', 3.6, 8.0], ['acorda', 8.0, 12.4], ['armyLS', 12.4, 14.6], ['blinkLS', 14.6, 16.8],
  ['canto', 16.8, 21.0], ['confusao', 21.0, 25.0], ['palco', 25.0, 29.0], ['votos', 29.0, 34.0], ['empate', 34.0, 39.0],
  ['placa', 39.0, 45.0], ['danca', 45.0, 50.0], ['respeito', 50.0, 55.0], ['enquete', 55.0, 60.6], ['volta', 60.6, 62.01],
];
export const EV = { troca: 0.3, acorda: 8.0, lsA: 12.4, lsB: 14.6, canto: 17.0, erro1: 18.6, erro2: 20.0, confusao: 21.0, palco: 25.0, votos: 29.0, empate: 36.0, pane: 39.2, noite: 45.0, coracao: 50.0, enquete: 55.3, volta: 60.6 };

// relógio das 24 h de troca (horas decimais)
const HK = [[0, 0], [3.6, 0.02], [7.9, 0.4], [8.0, 7.0], [24.9, 10.6], [25.0, 15.0], [44.9, 17.9], [45.0, 21.0], [55.0, 23.2], [60.6, 23.9], [62, 24]];
export function hora(t) { for (let i = 0; i < HK.length - 1; i++) { const [a, va] = HK[i], [b, vb] = HK[i + 1]; if (t <= b) return va + (vb - va) * clamp((t - a) / (b - a)); } return 24; }
// período do dia: 0 noite, 1 dia; nascer = tom quente da manhã
export function dia(t) { return smooth(7.6, 8.4, t) * (1 - smooth(44.6, 45.4, t)); }
export function manha(t) { return smooth(7.6, 8.4, t) * (1 - smooth(24.6, 25.4, t)); }

// progresso da troca de cada pessoa (0 = no lado de origem, 1 = no outro lado)
export const trocaU = (t, atraso) => smooth(EV.troca + atraso, EV.troca + atraso + 1.7, t);
// à noite as torcidas se aproximam do portal e se misturam
export const junta = (t) => smooth(45.4, 49.0, t);
// votação: duas barras que sobem empatadas
export function votos(t) { const u = smooth(EV.votos, EV.empate, t); const a = 50 * u + 3 * Math.sin(t * 5.1) * (1 - u) * u * 4, b = 50 * u + 3 * Math.sin(t * 4.3 + 1) * (1 - u) * u * 4; return [Math.max(0, a), Math.max(0, b)]; }
export const pane = (t) => smooth(EV.pane - 0.1, EV.pane + 0.4, t) * (1 - smooth(44.0, 44.8, t));

// ------------------------------------------------------------------ câmeras
// cam = [posição, alvo, fov, foco?, faixa?]
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': return [[0, 15.5 - 1.8 * k, 24 - 2.5 * k], [0, 0.6, -3], 54, 0, 0];
    case 'apresenta': return [[5.0 - 0.5 * k, 1.85, 6.3 - 0.8 * k], [2.7, 1.45, 1.0], 44];
    case 'acorda': return [[7.6 - 1.2 * k, 3.3 - 0.4 * k, 16.0 - 0.8 * k], [1.6, 1.0, 6.5], 50];
    case 'armyLS': return [[2.95 + 0.15 * k, 1.95, 9.85 - 0.25 * k], [2.6, 1.82, 7.6], 44, 2.4, 1.2];
    case 'blinkLS': return [[-1.5 - 0.15 * k, 1.95, -5.15 + 0.25 * k], [-1.95, 1.82, -7.4], 44, 2.4, 1.2];
    case 'canto': return [[9.0 - 0.6 * k, 3.4, 12.4 - 1.6 * k], [1.2, 1.3, 7.4], 48];
    case 'confusao': return [[7.6 - 0.8 * k, 2.6, 5.8 - 0.4 * k], [1.6, 1.5, 0.4], 48];
    case 'palco': return [[1.4 - 0.6 * k, 2.4, 13.5 - 1.5 * k], [0, 6.2, PALCO_Z], 48 - 4 * k, 30, 30];
    case 'votos': { if (u < 0.5) { const q = smooth(0, 0.5, u); return [[2.95 + 0.1 * q, 2.0, 9.8 - 0.2 * q], [2.55, 1.72, 7.6], 42, 2.3, 1.2]; } const q = smooth(0.5, 1, u); return [[-6.5 + 0.6 * q, 3.6, 13 - 0.6 * q], [0, 1.4, 4.5], 50]; }
    case 'empate': return [[0, 8.2 + 0.2 * k, -5.0 - 1.4 * k], [0, 7.3, PALCO_Z], 56, 15, 12];
    case 'placa': { const a = 0.35 * Math.sin(u * 2.6); return [[3.3 + 2.7 * Math.sin(a), 1.75, 1.4 + 2.7 * Math.cos(a)], [3.3, 1.55, 1.4], 40]; }
    case 'danca': return [[0, 9.5 - 1.8 * k, 18 - 2.5 * k], [0, 1.2, 0.5], 52];
    case 'respeito': return [[0.15, 1.5, 8.2 - 0.7 * k], [0, 1.25, 3.6], 44, 4.4, 2.2];
    case 'enquete': { const a = 0.22 * Math.sin(u * 1.6); return [[22 * Math.sin(a), 12.5, 22 * Math.cos(a)], [0, 0.8, -2], 54, 0, 0]; }
    case 'volta': return [[0, 15.5, 24], [0, 0.6, -3], 54, 0, 0];
  }
  return [[0, 10, 20], [0, 0, 0], 50];
}
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const c = CENAS[CENAS.length - 1]; return { nome: c[0], t0: c[1], t1: c[2], u: 1, cam: camera(c[0], t, c[1], c[2]) };
}
export const PONTOS = {};
