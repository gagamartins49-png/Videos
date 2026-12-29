// ============================================================================
//  Linha do tempo do Short "Como eles começaram: BTS — parte 3" (Projeto E se? #037 • versão chibi 3D).
//  Os dois primeiros anos (jun/2013 → mai/2015): estreia, nome ARMY, trilogia da escola, estúdio, Japão,
//  Los Angeles, 1º álbum completo, 1ª turnê, a espera pelo 1º lugar, ensaios, I Need U e a vitória.
//  Cenários:  x = 0 dormitório/estúdio • x = 100 rua de Los Angeles (pôr do sol) • x = 200 sala de ensaio
//             x = 300 palco grande • x = 400 palco pequeno da estreia
//  No máximo 2 personagens por cena (sem contato); cada membro aparece sozinho antes da cena em grupo.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export const DUR = 75;
export const CENAS = [
  ['gancho', 0, 4.1], ['estreia', 4.1, 8.9], ['army', 8.9, 12.8], ['discos', 12.8, 16.6], ['estudio', 16.6, 21.1], ['japao', 21.1, 26.1],
  ['la', 26.1, 31.3], ['album', 31.3, 35.9], ['turne', 35.9, 39.3], ['espera', 39.3, 43.2], ['ensaio', 43.2, 47.5], ['ineedu', 47.5, 52.4],
  ['vitoria', 52.4, 59.5], ['final', 59.5, 67.1], ['parte4', 67.1, 72.6], ['volta', 72.6, 75.01],
];
export const EV = { titulo: 0.05, estreia: 4.1, army: 8.9, nome: 10.9, discos: 12.8, estudio: 16.6, japao: 21.1, top10: 24.2, la: 26.1, album: 31.3, segundo: 33.6,
  turne: 35.9, espera: 39.3, ensaio: 43.2, ineedu: 47.5, vitoria: 52.4, numero1: 53.0, choro: 55.4, final: 59.5, pergunta: 64.0, parte4: 67.1, volta: 72.6 };
export const DISCO_T = [13.3, 14.2, 15.1];
// contador de comentários/corações no celular
export function fas(t) { if (t < 9.3) return 0; const u = clamp((t - 9.3) / 3.3); return Math.floor(Math.pow(10, 2 + 2.6 * Math.pow(u, 0.7))); }

// ------------------------------------------------------------------ câmeras (personagem inteiro, abaixo da legenda)
const ALT = 1.3;
function q(x, yp, z, ang, d, fov = 42, el = 0.3, near = 0) { const ty = yp + ALT; const c = [[x + Math.sin(ang) * d, ty + el, z + Math.cos(ang) * d], [x, ty, z], fov, d, Math.max(2.5, d * 0.5)]; if (near) c.push(near); return c; }
const TELA = (g) => [[0.55, 1.13, -0.35 - 0.12 * g], [0.55, 1.12, -1.8], 40, 1.4, 1.0];
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': return q(200, 0, 0, 0.18 - 0.06 * k, 6.6 - 0.4 * k, 42, 0.3, 1.2);
    case 'volta': return q(200, 0, 0, 0.18, 6.6, 42, 0.3, 1.2);
    case 'estreia': return q(400, 0.5, -1.0, 0.12 - 0.06 * k, 6.7 - 0.4 * k);
    case 'army': return q(-0.2, 0, -0.1, 0.12 + 0.05 * k, 6.3 - 0.4 * k);
    case 'discos': return TELA(k);
    case 'estudio': return q(0.55, 0, -1.0, 0.1 + 0.06 * k, 6.6 - 0.3 * k);
    case 'japao': return q(300, 1.4, -0.1, 0.1 - 0.05 * k, 6.6 - 0.3 * k);
    case 'la': { const v = clamp(u); return q(98.0 + 1.9 * v, 0, 1.8, 0.3, 6.4); }
    case 'album': return TELA(k);
    case 'turne': return [[300.5, 3.4 - 0.4 * k, 9.5 - 2.6 * k], [300, 2.6, -0.4], 44, 9.5 - 2.6 * k, 6];
    case 'espera': return q(0.15, 0, -0.5, 0.25 + 0.05 * k, 6.3 - 0.3 * k);
    case 'ensaio': return q(200, 0, 0.1, 0.03 * k, 7.6 - 0.3 * k, 42, 0.3, 2.0);
    case 'ineedu': return q(300, 1.4, -0.1, 0.12 - 0.06 * k, 6.7 - 0.4 * k);
    case 'vitoria': { if (t < 55.4) { const g = smooth(52.4, 55.4, t); return TELA(g); } return q(300, 1.4, 0, 0.06, 7.0 - 0.3 * smooth(55.4, 59.5, t)); }
    case 'final': return q(300, 1.4, 0, 0.04 * Math.sin(u * 2), 6.4 - 0.3 * k);
    case 'parte4': return [[300, 3.25, 13.4 - 0.8 * k], [300, 3.0, -0.5], 42, 13.4 - 0.8 * k, 8];
  }
  return [[0, 2, 5], [0, 1, 0], 50];
}
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t >= t0 && t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const [nome, t0, t1] = CENAS[CENAS.length - 1]; return { nome, t0, t1, u: 1, cam: camera(nome, t, t0, t1) };
}
export const PONTOS = {};
