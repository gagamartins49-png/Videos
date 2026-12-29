// ============================================================================
//  Linha do tempo do Short "Como eles começaram: Billie Eilish — parte 3" (Projeto E se? #038 • chibi 3D).
//  O julgamento que ela sofreu (e as respostas dela): "fabricada", roupas largas, o vídeo nos shows,
//  o novo visual numa capa de revista — até os 2 Oscars antes dos 23. Sempre do lado dela.
//  Cenários: x = 0 quarto/estúdio caseiro • x = 100 rua à noite • x = 300 palco grande
//            x = 500 palco com cortina vermelha (estatuetas) • x = 600 estúdio de fotos
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export const DUR = 70;
export const CENAS = [['gancho', 0, 7.6], ['comentarios', 7.6, 15.6], ['irmaos', 15.6, 24.6], ['roupas', 24.6, 33.6], ['palco', 33.6, 41.6], ['revista', 41.6, 51.0], ['oscars', 51.0, 61.4], ['final', 61.4, 70.01]];
export const EV = { titulo: 0.05, comentarios: 7.6, irmaos: 15.6, roupas: 24.6, palco: 33.6, resposta: 36.6, revista: 41.6, vendida: 45.0, autonomia: 48.6, oscars: 51.0, recorde: 56.4, final: 61.4, pergunta: 62.0 };
export const FLASH = [42.3, 43.1, 43.8, 46.0, 48.8, 49.4, 50.2];

const ALT = 1.3;
function q(x, yp, z, ang, d, fov = 42, el = 0.3, near = 0) { const ty = yp + ALT; const c = [[x + Math.sin(ang) * d, ty + el, z + Math.cos(ang) * d], [x, ty, z], fov, d, Math.max(2.5, d * 0.5)]; if (near) c.push(near); return c; }
function camera(nome, t, t0, t1) {
  const u = (t - t0) / (t1 - t0), k = smooth(0, 1, u);
  switch (nome) {
    case 'gancho': return q(500, 0, 0, 0.1 - 0.05 * k, 6.5 - 0.4 * k);
    case 'comentarios': return q(0.1, 0, -0.6, 0.22, 6.4 - 0.4 * k);
    case 'irmaos': return q(0.25, 0, -0.95, 0.05, 7.7 - 0.3 * k);
    case 'roupas': return q(100, 0, 1.8, 0.08, 6.5 - 0.4 * k);
    case 'palco': return q(300, 1.4, -0.1, 0.1, 8.2 - 1.8 * k);
    case 'revista': return q(600, 0, -0.8, -0.12 + 0.06 * k, 6.6 - 0.3 * k);
    case 'oscars': return q(500, 0, 0, 0.05, 7.1 - 0.3 * k);
    case 'final': return q(0.1, 0, -0.6, 0.22, 6.2);
  }
  return [[0, 2, 5], [0, 1, 0], 50];
}
export function shot(t) {
  for (const [nome, t0, t1] of CENAS) if (t < t1) return { nome, t0, t1, u: (t - t0) / (t1 - t0), cam: camera(nome, t, t0, t1) };
  const c = CENAS[CENAS.length - 1]; return { nome: c[0], t0: c[1], t1: c[2], u: 1, cam: camera(c[0], t, c[1], c[2]) };
}
export const PONTOS = {};
