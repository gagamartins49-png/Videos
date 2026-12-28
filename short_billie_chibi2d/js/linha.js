// ============================================================================
//  Linha do tempo do Short "Como eles começaram: Billie Eilish — parte 2" (Projeto E se? #036 • versão chibi 2D).
//  Os primeiros sucessos: contrato, primeiro EP, shows pequenos, turnê, álbum gravado no quarto,
//  1º lugar, música no topo da parada e a grande noite de prêmios.
//  Cenários em pontos diferentes do mundo 3D:
//    x = 0   quarto do irmão (estúdio caseiro)
//    x = 100 rua de Los Angeles (à noite, com a van da turnê)
//    x = 300 palco enorme (show) / mesmo palco como cerimônia de prêmios (luz dourada)
//    x = 400 casa de show pequena (parede de tijolo, palco baixo, pouca gente)
//  Personagens estilizados e genéricos (sem rosto real); nomes só em texto.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export const DUR = 75;
export const CENAS = [
  ['gancho', 0, 4.3], ['assina', 4.3, 9.3], ['ep', 9.3, 13.8], ['clube', 13.8, 21.5], ['estrada', 21.5, 29.2], ['album', 29.2, 35.5],
  ['lanca', 35.5, 41.0], ['badguy', 41.0, 48.1], ['premio', 48.1, 53.0], ['trofeus', 53.0, 62.0], ['irmaos', 62.0, 66.8], ['final', 66.8, 74.0], ['volta', 74.0, 75.01],
];
export const EV = { titulo: 0.05, assina: 4.3, assinado: 7.3, ep: 9.3, clube: 13.8, letras: 18.3, estrada: 21.5, parte: 25.2, album: 29.2, lanca: 35.5, numero1: 38.4, badguy: 41.0, topo: 43.0, premio: 48.1, trofeus: 53.0, jovem: 57.9, irmaos: 62.0, final: 66.8, volta: 74.0 };
// os 4 prêmios aparecem um por um
export const TROF_T = [53.4, 54.5, 55.6, 56.7];
export const nTrofeus = (t) => (t < EV.trofeus ? 0 : TROF_T.filter((x) => t >= x).length);
// contador do EP / álbum
export function plays(t) {
  if (t < 10.2) return 0;
  if (t < 13.8) { const u = clamp((t - 10.2) / 3.6); return Math.floor(Math.pow(10, 3 + 4.2 * Math.pow(u, 0.7))); }
  const u = clamp((t - 36.0) / 4.8); return Math.floor(Math.pow(10, 5 + 3.0 * Math.pow(u, 0.6)));
}

// ------------------------------------------------------------------ câmeras (personagem inteiro no quadro, abaixo da legenda)
// q(): alvo nos pés do personagem; centro do quadro 1,3 m acima dos pés; ang = direção da câmera; d = distância.
const ALT = 1.3;
function q(x, yp, z, ang, d, fov = 42, el = 0.3, near = 0) { const ty = yp + ALT; const c = [[x + Math.sin(ang) * d, ty + el, z + Math.cos(ang) * d], [x, ty, z], fov, d, Math.max(2.5, d * 0.5)]; if (near) c.push(near); return c; }
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': return q(-0.4, 0, -1.0, 0.22 - 0.06 * k, 6.6 - 0.4 * k);
    case 'volta': return q(-0.4, 0, -1.0, 0.22, 6.6);
    case 'assina': { if (t < 7.3) { const g = smooth(4.3, 7.3, t); return [[0.55, 1.13, -0.35 - 0.12 * g], [0.55, 1.12, -1.8], 40, 1.4, 1.0]; } return q(-0.05, 0, -0.5, 0.1, 6.5 - 0.2 * smooth(7.3, 9.3, t)); }
    case 'ep': return q(-0.2, 0, -0.1, 0.12 + 0.05 * k, 6.3 - 0.4 * k);
    case 'clube': if (t < 18.3) return q(400, 0.5, -1.0, 0.12 - 0.05 * smooth(13.8, 18.3, t), 6.8 - 0.4 * smooth(13.8, 18.3, t));
      return q(400, 0.5, -1.0, 0.55 + 0.08 * smooth(18.3, 21.5, t), 6.3);
    case 'estrada': if (t < 25.8) { const v = clamp((t - 21.5) / 4.3); return q(98.0 + 1.9 * v, 0, 1.8, 0.3, 6.4); }
      return q(102.0, 0, 5.7, 0.12 - 0.05 * smooth(25.8, 29.2, t), 6.3 - 0.3 * smooth(25.8, 29.2, t));
    case 'album': return q(0.15, 0, -1.0, 0.08 + 0.05 * k, 6.8 - 0.3 * k);
    case 'lanca': { if (t < 39.2) { const g = smooth(35.5, 39.2, t); return [[0.55, 1.13, -0.35 - 0.12 * g], [0.55, 1.12, -1.8], 40, 1.4, 1.0]; } return q(0.1, 0, -0.6, 0.1, 6.6); }
    case 'badguy': { if (t < 45.8) { const g = smooth(41.0, 45.8, t); return [[300.6, 3.2 + 4 * g, 7.4 + 12 * g], [300, 2.9 + 0.4 * g, -0.6], 46 + 6 * g, 7.4 + 12 * g, 6 + 6 * g]; } return q(300, 1.4, -0.1, 0.12 - 0.04 * smooth(45.8, 48.1, t), 6.4 - 0.3 * smooth(45.8, 48.1, t)); }
    case 'premio': return q(299.4 + 0.6 * k, 1.4, 0.0, 0.1, 6.8 - 0.3 * k);
    case 'trofeus': { if (t < 57.9) { const g = smooth(53.0, 57.9, t); return [[300.62 + 0.3 - 0.15 * g, 2.75, 2.0 - 0.2 * g], [300.62, 2.62, -0.15], 40, 2.1, 1.5]; } return q(300.1, 1.4, 0.0, 0.1, 6.3 - 0.3 * smooth(57.9, 62.0, t)); }
    case 'irmaos': return q(300.02, 1.4, 0.0, 0.06 + 0.04 * k, 6.7 - 0.3 * k);
    case 'final': return q(300, 1.4, 0.0, 0.04 * Math.sin(u * 2), 6.4 - 0.3 * k);
  }
  return [[0, 2, 5], [0, 1, 0], 50];
}
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const c = CENAS[CENAS.length - 1]; return { nome: c[0], t0: c[1], t1: c[2], u: 1, cam: camera(c[0], t, c[1], c[2]) };
}
export const PONTOS = {};
