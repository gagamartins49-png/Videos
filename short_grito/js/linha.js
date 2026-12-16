// ============================================================================
//  Linha do tempo do Short "E se o fandom mais barulhento ganhasse 1 milhão?" (Projeto E se? #028).
//  Estádio à noite dividido em 5 setores coloridos (um por fandom), telão com medidor de decibéis,
//  robô apresentador de programa de auditório no palco. Sem rosto de ídolo, só nomes e cores.
// ============================================================================
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;
export const DUR = 62;
export const BPM = 120;
export const beat = (t) => t * BPM / 60;
// fandoms: nome, cor da camiseta, cor 2, cor do lightstick, setor (0..4 em volta do campo), decibéis da rodada
export const FANDOMS = [
  { nome: 'ARMY', cor: 0xb59cf0, cor2: 0x6a4ab8, ls: 0xc8a8ff, setor: 1, db: 122 },
  { nome: 'BLINK', cor: 0xf6a8c8, cor2: 0x24222a, ls: 0xff8ac0, setor: 3, db: 121 },
  { nome: 'ONCE', cor: 0xffc49c, cor2: 0xff5a9a, ls: 0xffb070, setor: 2, db: 108 },
  { nome: 'STAY', cor: 0xf29090, cor2: 0x7a2a3a, ls: 0xff6a6a, setor: 4, db: 112 },
  { nome: 'CARAT', cor: 0xa8c8f0, cor2: 0xf4b8c8, ls: 0x9ad8ff, setor: 0, db: 110 },
];
// ordem das rodadas (o suspense fica pros dois mais altos)
export const RODADAS = [2, 3, 4, 1, 0];               // ONCE, STAY, CARAT, BLINK, ARMY
export const R0 = 7.6, RD = 5.2;                       // começo e duração de cada rodada
export const CENAS = [
  ['gancho', 0, 3.6], ['apresenta', 3.6, 7.6],
  ['r0', 7.6, 12.8], ['r1', 12.8, 18.0], ['r2', 18.0, 23.2], ['r3', 23.2, 28.4], ['r4', 28.4, 33.6],
  ['final', 33.6, 50.0], ['enquete', 50.0, 62],
];
export const cenaAt = (t) => CENAS.find(([, a, b]) => t >= a && t < b) || CENAS[CENAS.length - 1];
export const EV = { rodadas: RODADAS.map((_, i) => R0 + i * RD), final: 33.6, juntos: 37.6, limite: 41.6, confete: 45.6, enquete: 50.3, volta: 60.6, sustos: [0.3, 23.2 + 2.4, 28.4 + 2.4, 41.6, 45.6] };
export const SETOR_ANG = (k) => Math.PI + 0.7 + (k + 0.5) * (Math.PI * 2 - 1.4) / 5;   // centro do setor (phi da Lathe)
export const SETOR_LARG = (Math.PI * 2 - 1.4) / 5;
export const PALCO = [0, 0, -11.5];

// rodada ativa (índice no FANDOMS) e fase dentro dela
export function rodada(t) {
  if (t < R0 || t >= EV.final) return null;
  const i = Math.floor((t - R0) / RD), u = t - (R0 + i * RD);
  return { i, f: RODADAS[i], u };
}
// leitura do medidor (dB) a cada instante
export function medidor(t) {
  const r = rodada(t);
  if (r) { const alvo = FANDOMS[r.f].db; const sob = smooth(0.2, 3.0, r.u); return 45 + (alvo - 45) * sob + (sob > 0.2 ? 1.2 * Math.sin(t * 17) + 0.8 * Math.sin(t * 29) : 0) * (r.u < 4.6 ? 1 : 0) - (alvo - 45) * smooth(4.7, 5.2, r.u); }
  if (t >= EV.final && t < EV.enquete) { const s = smooth(EV.juntos, EV.limite + 0.4, t); return 60 + 70 * s + (s > 0.9 ? 0.6 * Math.sin(t * 31) : 1.5 * Math.sin(t * 13)) * (t > EV.juntos ? 1 : 0); }
  if (t < 3.6) return 50 + 80 * smooth(0.6, 3.0, t);
  return 45;
}
// leitura de cada lado na final (ARMY, BLINK)
export const finalLado = (t, k) => { const s = smooth(EV.juntos + (k ? 0.3 : 0), EV.limite + 0.4, t); return 60 + 70 * s + (s > 0.95 ? 0.5 * Math.sin(t * (27 + k * 6)) : 0); };

export function shot(t) {
  const [nome, a, b] = cenaAt(t), k = smooth(a, b, t);
  if (nome === 'gancho') return { nome, cam: [[0, 6.2 - 0.8 * k, -15.5 + 1.2 * k], [0, 6.8, 12], 58, 30, 40] };
  if (nome === 'apresenta') return { nome, cam: [[1.2 - 0.6 * k, 2.6, -5.6 + 0.6 * k], [0, 2.4, -11.6], 44] };
  if (nome[0] === 'r') {
    const r = rodada(t), ang = SETOR_ANG(FANDOMS[r.f].setor);
    if (r.u < 2.5) { const rc = 13.2 + 1.0 * smooth(0, 2.5, r.u), da = 0.05 * (r.u / 2.5 - 0.5); return { nome, sub: 'grito', cam: [[Math.sin(ang + da) * rc, 2.1, Math.cos(ang + da) * rc], [Math.sin(ang) * 21, 4.0, Math.cos(ang) * 21], 46] }; }
    const kk = smooth(2.5, 5.2, r.u); return { nome, sub: 'medidor', cam: [[-0.3 - 0.4 * kk, 2.4, -2.4 - 0.4 * kk], [-1.5, 4.3, -14], 50] };
  }
  if (nome === 'final') {
    if (t < EV.juntos) { const u = smooth(EV.final + 0.4, EV.juntos - 0.3, t), ang = lerp(SETOR_ANG(1), SETOR_ANG(3), u); return { nome, sub: 'duelo', cam: [[0, 4.2, -1.5], [Math.sin(ang) * 22, 5.5, Math.cos(ang) * 22], 54] }; }
    if (t < EV.limite) { const lado = t < EV.juntos + 2 ? 0 : 1, f = FANDOMS[lado], ang = SETOR_ANG(f.setor), u = (t - EV.juntos) % 2; return { nome, sub: 'grito', lado, cam: [[Math.sin(ang - 0.03 + 0.06 * u / 2) * (13.4 + 0.5 * u), 2.1, Math.cos(ang - 0.03 + 0.06 * u / 2) * (13.4 + 0.5 * u)], [Math.sin(ang) * 21, 4.0, Math.cos(ang) * 21], 46] }; }
    if (t < EV.confete) { const u = smooth(EV.limite, EV.confete, t); return { nome, sub: 'medidor', cam: [[0.6 - 0.4 * u, 2.4, -2.6 + 0.4 * u], [0, 4.6, -14], 50] }; }
    const u = smooth(EV.confete, EV.enquete, t); return { nome, sub: 'confete', cam: [[0.3 - 0.3 * u, 1.7, -2.6 - 0.6 * u], [0, 2.1, -11.5], 62] };
  }
  const k2 = smooth(50, 62, t); return { nome: 'enquete', cam: [[3.0 - 3.0 * k2, 5.0 + 1.2 * k2, -13.8 - 1.7 * k2], [0, 6.8, 12], 58, 30, 40] };
}
