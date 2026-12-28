// ============================================================================
//  Cena 2D (CHIBI) do Short "Como eles começaram: Billie Eilish — parte 2" (Projeto E se? #036 • versão chibi 2D)
//  Tudo desenhado em vetor no canvas (contorno escuro, cores chapadas com sombra suave), mundo pastel.
//  No máximo 2 personagens por cena, sem contato; telas só com ícones e números; nenhuma palavra no cenário.
// ============================================================================
import * as L from './linha.js';
const { clamp, smooth, lerp, EV } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;

const BILLIE = { pele: '#f8e0d0', cabA: '#9aff3a', cabB: '#16161a', estilo: 'longo', roupa: '#b8f05a', roupa2: '#16161a', calca: '#16161a', tenis: '#f4f2ee', sola: '#9aff3a', olho: '#2a3a5a', largo: true };
const FINNEAS = { pele: '#f2d6c0', cabA: '#7a5434', cabB: '#5a3c26', estilo: 'curto', roupa: '#3a4a6a', roupa2: '#e8e4dc', calca: '#5a6a8a', tenis: '#f4f2ee', sola: '#8a8a94', olho: '#2a2018' };
const TRACO = '#2a2030';
const piscar = (t, ph = 0) => { const c = (t + ph * 1.7) % 3.6; return c < 0.12 ? Math.sin((c / 0.12) * Math.PI) : 0; };

export async function createScene({ width = 1080, height = 1920 }) {
  const W = width, H = height;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const sh = (c, k) => { const n = parseInt(c.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function forma(fill, path, lw = 7) { g.beginPath(); path(); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = TRACO; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } }
  const elip = (x, y, rx, ry, r = 0) => g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), r, 0, TAU);
  function capsula(x1, y1, x2, y2, r) { const a = Math.atan2(y2 - y1, x2 - x1); g.moveTo(x1 + Math.cos(a + Math.PI / 2) * r, y1 + Math.sin(a + Math.PI / 2) * r); g.arc(x2, y2, r, a + Math.PI / 2, a - Math.PI / 2, true); g.arc(x1, y1, r, a - Math.PI / 2, a + Math.PI / 2, true); g.closePath(); }
  function rr(x, y, w, h, r) { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function brilho(x, y, r, cor, a = 1) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  function coracao(x, y, r, cor) { g.fillStyle = cor; g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.45); g.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.fill(); }
  function estrela(x, y, r1, r2, n = 5, rot = -Math.PI / 2) { for (let k = 0; k < n * 2; k++) { const a = rot + k / (n * 2) * TAU, r = k % 2 ? r2 : r1; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); }
  const fmt = (n) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  // ------------------------------------------------------------------ personagem chibi 2D
  // p: { bD, bE (ângulo dos braços a partir de baixo; + = para fora), passo (-1..1), y (pulo), inclina, boca, pisca, olhar }
  // devolve as posições das mãos (para segurar objetos)
  function chibi(sp, cx, base, s, p = {}) {
    g.save(); g.translate(cx, base); g.scale(s, s);
    const jy = -(p.y || 0);
    g.fillStyle = 'rgba(40,20,60,0.22)'; g.beginPath(); elip(0, 4, 118 - (p.y || 0) * 0.2, 20); g.fill();
    g.translate(0, jy);
    const larg = sp.largo ? 1.18 : 1, hy = -520;
    const inc = p.inclina || 0;
    // cabelo de trás (longo)
    if (sp.estilo === 'longo') { g.save(); g.translate(0, hy); g.rotate(inc * 0.5); forma(sp.cabB, () => { g.moveTo(-200, -20); g.quadraticCurveTo(-225, 160, -178, 232); g.lineTo(178, 232); g.quadraticCurveTo(225, 160, 200, -20); g.closePath(); }); g.restore(); }
    // pernas + tênis
    const ps = p.passo || 0;
    for (const k of [-1, 1]) { const sw = ps * k * 26, lv = Math.max(0, ps * k) * 14;
      forma(sp.calca, () => capsula(k * 34, -150, k * 36 + sw, -50 - lv, 27 * larg));
      forma(sp.tenis, () => elip(k * 44 + sw, -24 - lv, 44, 25)); g.fillStyle = sp.sola; g.fillRect(k * 44 + sw - 40, -14 - lv, 80, 9); }
    // tronco
    forma(sp.roupa, () => { g.moveTo(-78 * larg, -150); g.quadraticCurveTo(-90 * larg, -300, -42, -322); g.lineTo(42, -322); g.quadraticCurveTo(90 * larg, -300, 78 * larg, -150); g.quadraticCurveTo(0, -128, -78 * larg, -150); });
    g.fillStyle = sh(sp.roupa, 0.86); g.beginPath(); g.moveTo(12, -312); g.quadraticCurveTo(72 * larg, -290, 75 * larg, -158); g.quadraticCurveTo(40, -146, 22, -150); g.closePath(); g.fill();
    g.fillStyle = sp.roupa2; g.fillRect(-70 * larg, -232, 140 * larg, 15);
    forma(sp.roupa, () => elip(0, -322, 58, 18), 6);
    // braços (sempre afastados do tronco)
    const bD = Math.max(0.42, p.bD ?? 0.45), bE = Math.max(0.42, p.bE ?? 0.45);
    const braco = (sx, ang, len) => { const ex = sx + Math.sin(ang) * len * Math.sign(sx), ey = -295 + Math.cos(ang) * len; forma(sp.roupa, () => capsula(sx, -295, ex, ey, 24 * larg));
      const hx = ex + Math.sin(ang) * 12 * Math.sign(sx), hyy = ey + Math.cos(ang) * 12; forma(sp.pele, () => elip(hx, hyy, 29, 29)); return [hx, hyy]; };
    const lenD = p.lenD || (bD > 1.9 ? 140 : 122), lenE = p.lenE || (bE > 1.9 ? 140 : 122);
    const mD = braco(80 * larg, bD, lenD), mE = braco(-80 * larg, bE, lenE);
    // cabeça
    g.save(); g.translate(0, hy); g.rotate(inc);
    forma(sp.pele, () => elip(0, 0, 200, 182));
    const pi = 1 - 0.92 * (p.pisca || 0), ol = p.olhar || 0;
    for (const k of [-1, 1]) {
      forma(sp.olho, () => elip(k * 72 + ol, 30, 34, 46 * pi), 0);
      if (pi > 0.3) { g.fillStyle = '#fff'; g.beginPath(); elip(k * 72 + 12 + ol, 12, 13, 15 * pi); g.fill(); g.beginPath(); elip(k * 72 - 10 + ol, 52, 6, 6 * pi); g.fill(); }
      g.fillStyle = 'rgba(255,130,150,0.45)'; g.beginPath(); elip(k * 128, 92, 30, 18); g.fill();
      g.strokeStyle = sh(sp.cabB, 0.8); g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(k * 50, -36 - (p.sobr || 0)); g.quadraticCurveTo(k * 74, -48 - (p.sobr || 0), k * 100, -38 - (p.sobr || 0)); g.stroke(); }
    const b = p.boca || 0;
    if (b < 0.15) { g.strokeStyle = '#7a2a34'; g.lineWidth = 7; g.beginPath(); g.arc(0, 88, 20, 0.2, Math.PI - 0.2); g.stroke(); }
    else forma('#7a2a34', () => elip(0, 98, 20 + 6 * b, 10 + 22 * b), 5);
    // cabelo da frente
    if (sp.estilo === 'longo') {
      forma(sp.cabA, () => { g.moveTo(-212, 10); g.quadraticCurveTo(-202, -200, 0, -205); g.quadraticCurveTo(202, -200, 212, 10); g.quadraticCurveTo(150, -70, 70, -86); g.quadraticCurveTo(20, -50, -20, -90); g.quadraticCurveTo(-130, -72, -212, 10); });
      for (const k of [-1, 1]) forma(sp.cabB, () => { g.moveTo(k * 205, -10); g.quadraticCurveTo(k * 232, 110, k * 200, 225); g.lineTo(k * 172, 220); g.quadraticCurveTo(k * 178, 80, k * 168, -30); g.closePath(); });
    } else {
      forma(sp.cabA, () => { g.moveTo(-212, 30); g.quadraticCurveTo(-215, -210, 0, -215); g.quadraticCurveTo(215, -210, 212, 30); for (let k = 6; k >= 0; k--) { const x = -200 + k * 66; g.lineTo(x + 33, -60 + (k % 2) * 22); g.lineTo(x, -95); } g.closePath(); });
      forma(sp.cabA, () => { g.moveTo(40, -205); g.quadraticCurveTo(90, -268, 122, -228); g.quadraticCurveTo(92, -220, 72, -196); g.closePath(); });
    }
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); elip(-70, -150, 60, 18, -0.3); g.fill();
    g.restore();
    g.restore();
    const conv = ([x, y]) => [cx + x * s, base + (y + jy) * s];
    return { mD: conv(mD), mE: conv(mE), cabeca: [cx, base + (hy + jy) * s], s };
  }
  // ------------------------------------------------------------------ objetos
  function pedestal(x, base, s, lado = 1) { g.save(); g.translate(x, base); g.scale(s, s);
    forma('#2a2a32', () => elip(0, -4, 60, 14), 5); forma('#3a3a44', () => g.rect(-6, -470, 12, 466), 5);
    forma('#3a3a44', () => capsula(0, -470, -lado * 70, -505, 6), 5); forma('#8a8a96', () => { g.save(); g.translate(-lado * 92, -512); g.rotate(lado * 0.4); rr(-16, -34, 32, 60, 14); g.restore(); }, 5); g.restore(); }
  function trofeu(x, y, s, a = 1) { if (s <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
    forma('#1a1a20', () => rr(-34, -30, 68, 30, 8), 5); forma('#f0c050', () => { g.moveTo(-10, -30); g.lineTo(-18, -110); g.lineTo(18, -110); g.lineTo(10, -30); g.closePath(); }, 5);
    forma('#f0c050', () => elip(0, -118, 18, 18), 5); forma('#ffd870', () => estrela(0, -168, 46, 20), 5); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); elip(-12, -178, 8, 5, -0.5); g.fill(); g.restore(); }
  function celular(x, y, s, t) { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.15); forma('#1a1a20', () => rr(-34, -62, 68, 116, 12), 5); g.fillStyle = '#9ae8ff'; g.fillRect(-27, -54, 54, 96);
    const n = Math.max(0, Math.floor((t - 10.2) / 0.6)); for (let k = 0; k < Math.min(4, n); k++) coracao(-12 + (k % 2) * 24, -30 + Math.floor(k / 2) * 22, 8, ['#ff6a8a', '#ff9ab8'][k % 2]); g.restore(); }
  function teclado(x, base, s) { g.save(); g.translate(x, base); g.scale(s, s); g.strokeStyle = TRACO; g.lineWidth = 8; g.beginPath(); g.moveTo(-90, 0); g.lineTo(80, -230); g.moveTo(90, 0); g.lineTo(-80, -230); g.stroke();
    forma('#2a2a34', () => rr(-190, -262, 380, 44, 10), 6); g.fillStyle = '#f8f8f4'; g.fillRect(-176, -252, 352, 22); g.fillStyle = '#222'; for (let k = 0; k < 24; k++) { g.fillRect(-176 + k * 14.7, -252, 2, 22); if (k % 7 !== 2 && k % 7 !== 6) g.fillRect(-170 + k * 14.7, -252, 7, 13); } g.restore(); }

  // ------------------------------------------------------------------ telas (só ícones e números)
  function tela(x, y, w, h, nome, t) { g.save(); forma('#1c1b26', () => rr(x - 14, y - 14, w + 28, h + 28, 16), 7); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (nome === 'assina') { g.fillStyle = '#3a3a4c'; g.fillRect(x, y, w, h); const px = x + w * 0.27, pw = w * 0.46; g.fillStyle = '#fff'; g.fillRect(px, y + h * 0.08, pw, h * 0.86);
      g.fillStyle = '#c8c8d6'; g.fillRect(px + pw * 0.1, y + h * 0.17, pw * 0.55, h * 0.06); for (let k = 0; k < 6; k++) g.fillRect(px + pw * 0.1, y + h * (0.3 + k * 0.07), pw * (0.8 - (k % 3) * 0.15), h * 0.025);
      g.strokeStyle = '#9a9aaa'; g.lineWidth = 3; g.beginPath(); g.moveTo(px + pw * 0.1, y + h * 0.84); g.lineTo(px + pw * 0.7, y + h * 0.84); g.stroke();
      const s = clamp((t - 6.0) / 1.2); if (s > 0) { g.strokeStyle = '#2a3aa8'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); const nP = Math.max(1, Math.floor(70 * s)); for (let i = 0; i <= nP; i++) { const u = i / 70, xx = px + pw * (0.12 + 0.55 * u), yy = y + h * 0.8 - 16 * Math.sin(u * 22) * (0.5 + 0.5 * Math.sin(u * 5)); if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke(); }
      if (t >= EV.assinado) { const e = clamp((t - EV.assinado) / 0.3); g.save(); g.translate(x + w * 0.8, y + h * 0.72); g.scale(0.6 + 0.4 * e, 0.6 + 0.4 * e); g.fillStyle = '#2ac87a'; g.beginPath(); g.arc(0, 0, h * 0.18, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = h * 0.04; g.beginPath(); g.moveTo(-h * 0.08, 0); g.lineTo(-h * 0.02, h * 0.06); g.lineTo(h * 0.09, -h * 0.06); g.stroke(); g.restore(); }
    } else if (nome === 'lanca') { g.fillStyle = '#121218'; g.fillRect(x, y, w, h); const on = t >= EV.numero1, e = clamp((t - EV.numero1) / 0.3), s = on ? 0.6 + 0.4 * e + 0.15 * Math.sin(e * Math.PI) : 0.5;
      g.save(); g.translate(x + w / 2, y + h * 0.43); g.scale(s, s); g.fillStyle = on ? '#ffd23f' : '#3a3a4a'; g.beginPath(); g.arc(0, 0, h * 0.32, 0, TAU); g.fill(); g.fillStyle = on ? '#1a1206' : '#6a6a7a'; g.font = `900 ${h * 0.46}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 0, h * 0.03); g.restore();
      coracao(x + w * 0.12, y + h * 0.88, h * 0.05, '#ff6a8a'); g.fillStyle = '#fff'; g.font = `900 ${h * 0.11}px monospace`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(fmt(L.plays(t)), x + w * 0.2, y + h * 0.885);
    } else { g.fillStyle = '#1c1b26'; g.fillRect(x, y, w, h); const cores = ['#7ad8c8', '#ff9ab8', '#b8a8ff', '#ffd27a'], ph = (t * 0.12) % 1;
      for (let k = 0; k < 4; k++) { const y0 = y + h * (0.12 + k * 0.21); g.fillStyle = cores[k]; g.beginPath(); for (let i = 0; i <= 60; i++) { const xx = x + w * (0.12 + 0.86 * i / 60), a = (0.25 + 0.75 * Math.abs(Math.sin(i * 0.4 + k * 2) * Math.sin(i * 0.17 + k))) * h * 0.07; if (i) g.lineTo(xx, y0 - a); else g.moveTo(xx, y0 - a); } for (let i = 60; i >= 0; i--) { const xx = x + w * (0.12 + 0.86 * i / 60), a = (0.25 + 0.75 * Math.abs(Math.sin(i * 0.4 + k * 2) * Math.sin(i * 0.17 + k))) * h * 0.07; g.lineTo(xx, y0 + a); } g.fill(); g.beginPath(); g.arc(x + w * 0.06, y0, h * 0.035, 0, TAU); g.fill(); }
      g.fillStyle = '#fff'; g.fillRect(x + w * (0.12 + 0.86 * ph), y, 3, h); g.fillStyle = `rgba(255,70,70,${0.6 + 0.4 * Math.sin(t * 4)})`; g.beginPath(); g.arc(x + w * 0.95, y + h * 0.05, h * 0.025, 0, TAU); g.fill(); }
    g.restore(); }

  // ------------------------------------------------------------------ cenários
  function quarto(t, nome) {
    const gr = g.createLinearGradient(0, 0, 0, 1500); gr.addColorStop(0, '#d8cdee'); gr.addColorStop(1, '#efe8f8'); g.fillStyle = gr; g.fillRect(0, 0, W, 1500);
    // janela noturna com cidade
    forma('#f4f0ea', () => rr(70, 330, 380, 420, 14), 7); const jg = g.createLinearGradient(0, 345, 0, 735); jg.addColorStop(0, '#1a1a40'); jg.addColorStop(1, '#4a3a6a'); g.fillStyle = jg; g.fillRect(86, 346, 348, 388);
    for (let k = 0; k < 7; k++) { const bx = 92 + k * 50, bh = 120 + hash(k) * 180; g.fillStyle = '#2a2a4a'; g.fillRect(bx, 734 - bh, 44, bh); for (let j = 0; j < bh / 26 - 1; j++) for (let i = 0; i < 2; i++) if (hash(k * 9 + j * 3 + i) < 0.55) { g.fillStyle = '#ffd890'; g.fillRect(bx + 8 + i * 18, 744 - bh + j * 26, 9, 11); } }
    for (let k = 0; k < 12; k++) { g.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(t * 2 + k)})`; g.beginPath(); g.arc(100 + hash(k * 3) * 330, 360 + hash(k * 5) * 120, 2.5, 0, TAU); g.fill(); }
    g.strokeStyle = '#f4f0ea'; g.lineWidth = 10; g.beginPath(); g.moveTo(260, 346); g.lineTo(260, 734); g.moveTo(86, 540); g.lineTo(434, 540); g.stroke();
    // pôsteres e prateleira
    [['#9aff6a', 520, 360], ['#6ac8ff', 680, 380], ['#ff8ab0', 840, 350]].forEach(([c, x, y], k) => { forma('#fff', () => rr(x, y, 130, 170, 8), 6); g.strokeStyle = c; g.lineWidth = 10; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(x + 65, y + 85, 18 + q * 18, 0, TAU); g.stroke(); } });
    forma('#a07a58', () => rr(560, 610, 420, 16, 4), 5); ['#d85a5a', '#5a8ad8', '#e8d090', '#6ab86a', '#b89ae8'].forEach((c, k) => forma(c, () => rr(580 + k * 34, 540 - (k % 2) * 12, 28, 70 + (k % 2) * 12, 4), 4));
    // varal de luzinhas
    g.strokeStyle = '#5a4a5a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 250); g.quadraticCurveTo(540, 330, 1080, 250); g.stroke();
    for (let k = 0; k < 14; k++) { const x = 40 + k * 76, y = 250 + 80 * (1 - Math.pow((x - 540) / 540, 2)) * 0.95; brilho(x, y + 10, 26, 'rgba(255,210,120,0.8)', 0.7 + 0.3 * Math.sin(t * 2 + k)); g.fillStyle = '#ffd890'; g.beginPath(); g.arc(x, y + 10, 9, 0, TAU); g.fill(); }
    // chão
    const fg = g.createLinearGradient(0, 1080, 0, H); fg.addColorStop(0, '#9a8ab8'); fg.addColorStop(1, '#6a5a8a'); g.fillStyle = fg; g.fillRect(0, 1080, W, H - 1080); g.fillStyle = '#e8c8d8'; g.beginPath(); elip(540, 1470, 420, 70); g.fill();
    // escrivaninha com monitor (fundo à direita)
    forma('#a07a58', () => rr(600, 900, 420, 26, 6), 6); forma('#8a6a4e', () => g.rect(620, 926, 22, 170), 5); forma('#8a6a4e', () => g.rect(980, 926, 22, 170), 5);
    tela(680, 700, 260, 160, nome === 'assina' || nome === 'lanca' ? nome : 'rec', t); forma('#2a2a30', () => g.rect(796, 874, 28, 28), 5);
    // cama à esquerda + abajur
    forma('#c8a888', () => rr(-40, 980, 300, 130, 16), 6); forma('#8aa8d8', () => rr(-40, 960, 290, 60, 24), 6); forma('#fff', () => rr(10, 930, 120, 50, 22), 5);
    forma('#a07a58', () => rr(280, 960, 90, 120, 8), 5); forma('#fff4d8', () => { g.moveTo(290, 900); g.lineTo(360, 900); g.lineTo(345, 850); g.lineTo(305, 850); g.closePath(); }, 5); brilho(325, 880, 90, 'rgba(255,200,120,0.6)', 0.8);
  }
  function clube(t) {
    g.fillStyle = '#3a221e'; g.fillRect(0, 0, W, 1250);
    for (let r = 0; r < 40; r++) for (let c = 0; c < 10; c++) { const x = c * 120 + (r % 2 ? 60 : 0) - 60, y = 120 + r * 30, v = hash(r * 13 + c * 7); g.fillStyle = `rgb(${(130 + v * 50) | 0},${(60 + v * 22) | 0},${(46 + v * 14) | 0})`; g.fillRect(x + 4, y + 4, 112, 22); }
    g.fillStyle = 'rgba(20,10,20,0.35)'; g.fillRect(0, 0, W, 1250);
    // neon (estrela e círculos, sem palavras)
    g.save(); g.shadowColor = '#ff5ab8'; g.shadowBlur = 30; g.strokeStyle = '#ffb0e0'; g.lineWidth = 10; g.lineJoin = 'round'; g.beginPath(); estrela(540, 300, 80, 34); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(540 + s * 200, 300, 30, 0, TAU); g.stroke(); } g.restore();
    // varal de lâmpadas
    for (let r = 0; r < 2; r++) { g.strokeStyle = '#2a1a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 120 + r * 90); g.quadraticCurveTo(540, 200 + r * 90, 1080, 120 + r * 90); g.stroke(); for (let k = 0; k < 12; k++) { const x = 45 + k * 90, y = 120 + r * 90 + 80 * (1 - Math.pow((x - 540) / 540, 2)) * 0.95; brilho(x, y + 10, 30, 'rgba(255,190,100,0.8)', 0.8); g.fillStyle = '#ffc070'; g.beginPath(); g.arc(x, y + 10, 10, 0, TAU); g.fill(); } }
    // caixas de som
    for (const s of [-1, 1]) { forma('#16161a', () => rr(540 + s * 380 - 70, 900, 140, 230, 12), 6); for (const y of [960, 1060]) forma('#2a2a30', () => elip(540 + s * 380, y, 42, 42), 5); }
    // palco baixo
    forma('#1c181e', () => rr(-20, 1250, W + 40, 260, 0), 7); g.fillStyle = '#ffb070'; g.fillRect(0, 1250, W, 8); brilho(540, 1254, 520, 'rgba(255,170,100,0.25)', 1);
    // cones de luz
    g.save(); g.globalCompositeOperation = 'lighter'; [[200, '#ff9ad0'], [540, '#fff0e0'], [880, '#ffb060']].forEach(([x, c], k) => { const lg = g.createLinearGradient(0, 0, 0, 1480); lg.addColorStop(0, c); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.16; g.fillStyle = lg; g.beginPath(); g.moveTo(x - 30, 0); g.lineTo(x + 30, 0); g.lineTo(540 + (x - 540) * 0.3 + 260, 1480); g.lineTo(540 + (x - 540) * 0.3 - 260, 1480); g.closePath(); g.fill(); }); g.restore();
    // plateia: só luzinhas de celular (sem pessoas)
    g.fillStyle = '#120a12'; g.fillRect(0, 1510, W, H - 1510);
  }
  function luzesPlateia(t, n, cor) { for (let i = 0; i < n; i++) { const x = hash(i * 3.7) * W, y = 1560 + hash(i * 5.9) * 330 + 10 * Math.sin(t * 2 + i); brilho(x, y, 26, cor, 0.6 + 0.4 * Math.sin(t * 3 + i)); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } }
  function rua(t, cx) {
    const gr = g.createLinearGradient(0, 0, 0, 1200); gr.addColorStop(0, '#141a3a'); gr.addColorStop(1, '#4a3a6a'); g.fillStyle = gr; g.fillRect(0, 0, W, 1200);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * Math.abs(Math.sin(t + k))})`; g.beginPath(); g.arc(hash(k) * W, hash(k * 7) * 700, 2.4, 0, TAU); g.fill(); }
    g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(860, 220, 60, 0, TAU); g.fill(); brilho(860, 220, 200, 'rgba(255,240,200,0.4)', 1);
    g.save(); g.translate(-cx * 0.4, 0);
    // casinha e palmeiras
    forma('#e8dcc8', () => rr(260, 720, 560, 380, 8), 7); forma('#8a5a4a', () => { g.moveTo(220, 730); g.lineTo(540, 560); g.lineTo(860, 730); g.closePath(); }, 7);
    for (const x of [320, 660]) { forma('#2a2a3a', () => rr(x, 820, 120, 110, 6), 6); g.fillStyle = 'rgba(255,200,110,0.9)'; g.fillRect(x + 8, 828, 104, 94); brilho(x + 60, 875, 120, 'rgba(255,190,100,0.35)', 1); }
    forma('#6a3a3a', () => rr(500, 900, 90, 200, 6), 6);
    for (const [x, h] of [[120, 620], [1000, 680], [1400, 600]]) { g.strokeStyle = '#2a2030'; g.lineWidth = 30; g.beginPath(); g.moveTo(x, 1150); g.quadraticCurveTo(x + 30, 1150 - h / 2, x + 10, 1150 - h); g.stroke(); for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.45; forma('#2a4a3a', () => { g.moveTo(x + 10, 1150 - h); g.quadraticCurveTo(x + 10 + Math.cos(a) * 120, 1150 - h + Math.sin(a) * 80 - 40, x + 10 + Math.cos(a) * 200, 1150 - h + Math.sin(a) * 60 + 60); g.quadraticCurveTo(x + 10 + Math.cos(a) * 110, 1150 - h + Math.sin(a) * 60, x + 10, 1150 - h); }, 5); } }
    // poste
    for (const x of [-60, 1180]) { forma('#3a3a44', () => g.rect(x - 8, 560, 16, 590), 5); forma('#ffe8b0', () => elip(x, 556, 30, 20), 5); brilho(x, 560, 260, 'rgba(255,210,130,0.5)', 1); }
    g.restore();
    // calçada e rua
    g.fillStyle = '#b8acb8'; g.fillRect(0, 1150, W, 360); g.fillStyle = '#9a8ea0'; g.fillRect(0, 1150, W, 14); g.fillStyle = '#4a4458'; g.fillRect(0, 1510, W, H - 1510); g.fillStyle = '#e8d890'; for (let k = 0; k < 8; k++) g.fillRect(((k * 260 - cx * 1.0) % 1300 + 1300) % 1300 - 110, 1700, 130, 14);
  }
  function van(x, base, s) { g.save(); g.translate(x, base); g.scale(s, s);
    forma('#e8e4dc', () => rr(-360, -330, 640, 280, 50), 7); forma('#e8e4dc', () => rr(220, -230, 160, 180, 40), 7); forma('#1a2230', () => rr(-320, -300, 500, 100, 20), 6); forma('#1a2230', () => rr(210, -210, 110, 80, 20), 6); g.fillStyle = '#5ad890'; g.fillRect(-358, -160, 736, 22);
    for (const wx of [-220, 200]) { forma('#1a1a1e', () => elip(wx, -50, 62, 62), 7); forma('#b8b8c0', () => elip(wx, -50, 28, 28), 5); } forma('#fff4d8', () => elip(372, -150, 14, 20), 4); brilho(380, -150, 120, 'rgba(255,240,200,0.6)', 1); g.restore(); }
  function palco(t, dourado) {
    const gr = g.createLinearGradient(0, 0, 0, 1300); if (dourado) { gr.addColorStop(0, '#2a1a06'); gr.addColorStop(1, '#6a4a14'); } else { gr.addColorStop(0, '#061a12'); gr.addColorStop(1, '#1a4a2e'); } g.fillStyle = gr; g.fillRect(0, 0, W, 1300);
    // telão com ondas
    const tx = 140, ty = 280, tw = 800, th = 520; const tg = g.createRadialGradient(540, 540, 20, 540, 540, 520); if (dourado) { tg.addColorStop(0, '#fff2c8'); tg.addColorStop(0.5, '#c8902a'); tg.addColorStop(1, '#2a1a06'); } else { tg.addColorStop(0, '#d8ffb0'); tg.addColorStop(0.5, '#3aa86a'); tg.addColorStop(1, '#0a1a14'); }
    forma('#0e0c14', () => rr(tx - 16, ty - 16, tw + 32, th + 32, 14), 7); g.fillStyle = tg; g.fillRect(tx, ty, tw, th); g.save(); g.beginPath(); g.rect(tx, ty, tw, th); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 5; for (let q = 0; q < 7; q++) { const r = (t * 60 + q * 80) % 560; g.globalAlpha = 1 - r / 560; g.beginPath(); elip(540, 540, r * 1.3, r * 0.7); g.stroke(); } g.restore();
    // plateia ao longe: só pontos de luz em faixas
    for (let i = 0; i < 260; i++) { const x = hash(i * 1.7) * W, y = 900 + hash(i * 2.9) * 280; const c = dourado ? (hash(i) < 0.4 ? 'rgba(255,210,120,0.9)' : 'rgba(255,240,220,0.9)') : (hash(i) < 0.4 ? 'rgba(160,255,110,0.9)' : 'rgba(255,255,240,0.9)'); g.fillStyle = c; g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.5 + i)); g.beginPath(); g.arc(x, y, 3 + hash(i * 4) * 3, 0, TAU); g.fill(); } g.globalAlpha = 1;
    // feixes
    g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 6; k++) { const x = 90 + k * 180, a = 0.3 * Math.sin(t * 0.8 + k * 1.3); g.save(); g.translate(x, 0); g.rotate(a); const lg = g.createLinearGradient(0, 0, 0, 1300); lg.addColorStop(0, dourado ? 'rgba(255,220,140,0.22)' : 'rgba(170,255,120,0.2)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(-20, 0); g.lineTo(20, 0); g.lineTo(160, 1300); g.lineTo(-160, 1300); g.closePath(); g.fill(); g.restore(); } g.restore();
    // chão do palco
    const fg = g.createLinearGradient(0, 1250, 0, H); fg.addColorStop(0, dourado ? '#3a2a1a' : '#1e2a24'); fg.addColorStop(1, '#0c0c10'); g.fillStyle = fg; g.fillRect(0, 1250, W, H - 1250); g.fillStyle = dourado ? '#ffd27a' : '#a8ff5a'; g.fillRect(0, 1250, W, 8);
    brilho(540, 1470, 480, dourado ? 'rgba(255,220,150,0.35)' : 'rgba(200,255,170,0.3)', 1);
  }
  function confete(t, dourado, a) { if (a <= 0) return; for (let i = 0; i < 90; i++) { const f = (t * 0.25 + hash(i * 1.3)) % 1, x = hash(i * 2.1) * W + 30 * Math.sin(t * 2 + i), y = f * 1500 + 100; g.save(); g.globalAlpha = a * Math.min(1, (1 - f) * 4); g.translate(x, y); g.rotate(t * 3 + i); g.fillStyle = dourado ? ['#ffd27a', '#fff2c8', '#f0c050'][i % 3] : ['#a8ff5a', '#ffffff', '#d8ffb0'][i % 3]; g.fillRect(-7, -4, 14, 8); g.restore(); } }

  // ------------------------------------------------------------------ poses
  const respira = (t, ph = 0) => ({ y: 3 * Math.sin(t * 2 + ph), inclina: 0.04 * Math.sin(t * 0.7 + ph) });
  const canta = (t, ph = 0) => ({ bD: 0.55, bE: 0.5 + 0.35 * Math.max(0, Math.sin(t * 1.1 + ph)), inclina: 0.06 * Math.sin(t * 1.3 + ph), boca: 0.3 + 0.5 * Math.abs(Math.sin(t * 6.3 + ph) * Math.sin(t * 2.1)) });
  const comemora = (t, ph = 0) => { const s = Math.abs(Math.sin(t * 5.5 + ph)); return { y: 40 * s, bD: 2.2, bE: 2.2, lenD: 150, lenE: 150, boca: 0.7, sobr: 8 }; };
  const aceno = (t, ph = 0) => ({ bD: 2.1 + 0.2 * Math.sin(t * 7 + ph), lenD: 150, bE: 0.5, inclina: 0.07 * Math.sin(t * 1.4 + ph), boca: 0.25 });
  const anda = (t, ph = 0) => { const w = t * 7 + ph; return { passo: Math.sin(w), y: 8 * Math.abs(Math.cos(w)), bD: 0.5 + 0.18 * Math.sin(w), bE: 0.5 - 0.18 * Math.sin(w) }; };
  const ergue = (t, ph = 0) => ({ bD: 2.2, lenD: 150, bE: 0.55, y: 6 * Math.abs(Math.sin(t * 4 + ph)), boca: 0.55, sobr: 6 });

  // ------------------------------------------------------------------ quadro
  const PE = 1470, ESC = 0.9;
  function renderFrame(t) {
    const s_ = L.shot(t), nome = s_.nome, u = s_.u, k = smooth(0, 1, u);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const zoom = (z, ox = 540, oy = 1150) => { g.translate(ox, oy); g.scale(z, z); g.translate(-ox, -oy); };
    const pB = piscar(t, 0), pF = piscar(t, 1);
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (nome === 'gancho' || nome === 'volta' || nome === 'ep' || nome === 'album' || (nome === 'assina' && t >= EV.assinado) || (nome === 'lanca' && t >= 39.2)) {
      g.save(); zoom(1 + 0.04 * k); quarto(t, nome);
      if (nome === 'gancho' || nome === 'volta') { const c = chibi(BILLIE, 470, PE, ESC, { ...respira(t), ...canta(t), pisca: pB }); pedestal(470 + 320, PE, 1.0, 1); }
      else if (nome === 'assina') { const v = smooth(EV.assinado, EV.assinado + 0.4, t); const p = comemora(t); chibi(BILLIE, 470, PE, ESC, { y: p.y * v, bD: lerp(0.45, p.bD, v), bE: lerp(0.45, p.bE, v), lenD: 150, lenE: 150, boca: p.boca * v, sobr: 8 * v, pisca: pB }); }
      else if (nome === 'ep') { const c = chibi(BILLIE, 470, PE, ESC, { ...respira(t), bE: 1.35, lenE: 100, bD: 0.5, inclina: -0.08, olhar: -12, boca: t > 11.5 ? 0.25 : 0, pisca: pB }); celular(c.mE[0] - 6, c.mE[1] - 50, 1.2, t); }
      else if (nome === 'album') { chibi(BILLIE, 250, PE, ESC * 0.9, { ...respira(t), ...canta(t), pisca: pB }); pedestal(250 + 280, PE, 0.9, 1); const toq = Math.sin(t * 8);
        chibi(FINNEAS, 820, PE, ESC * 0.9, { bD: 1.2 + 0.06 * toq, bE: 1.2 - 0.06 * toq, lenD: 110, lenE: 110, inclina: 0.05 * Math.sin(t * 0.6), olhar: 0, pisca: pF }); teclado(820, PE, 0.9); }
      else if (nome === 'lanca') { chibi(BILLIE, 320, PE, ESC * 0.92, { ...comemora(t, 0), pisca: pB }); chibi(FINNEAS, 770, PE, ESC * 0.92, { ...comemora(t, 1.4), pisca: pF }); }
      g.restore();
    } else if (nome === 'assina' || nome === 'lanca') {
      g.save(); zoom(1 + 0.05 * k, 540, 980); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a2438'); gr.addColorStop(1, '#4a3a5a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      forma('#a07a58', () => rr(-40, 1420, W + 80, 60, 10), 7); tela(90, 760, 900, 560, nome, t); forma('#2a2a30', () => g.rect(500, 1334, 80, 90), 6); g.restore();
    } else if (nome === 'clube') {
      g.save(); zoom(1 + 0.04 * k); clube(t); const ab = smooth(EV.letras - 0.2, EV.letras + 0.5, t);
      const base = 1450; chibi(BILLIE, 470, base, ESC * 0.95, { ...canta(t), bE: lerp(0.5, 1.8 + 0.12 * Math.sin(t * 3), ab), lenE: lerp(122, 150, ab), boca: lerp(canta(t).boca, 0.65, ab), pisca: pB }); pedestal(470 + 310, base, 0.98, 1);
      luzesPlateia(t, 24 + Math.floor(36 * ab), 'rgba(220,235,255,0.9)'); g.restore();
    } else if (nome === 'estrada') {
      if (t < 25.8) { const v = clamp((t - 21.5) / 4.3), cx = v * 420; rua(t, cx); chibi(BILLIE, 380 + v * 300 - cx * 0.4, PE, ESC, { ...anda(t), pisca: pB }); }
      else { const cx = 420 + 30 * smooth(25.8, 29.2, t); rua(t, cx); g.save(); zoom(1 + 0.04 * smooth(25.8, 29.2, t)); van(640, 1420, 0.95); chibi(FINNEAS, 400, PE, ESC, { ...respira(t, 1), ...aceno(t, 1), pisca: pF }); g.restore(); }
    } else {
      const dour = nome !== 'badguy';
      if (nome === 'badguy' && t < 45.8) { const z = 0.55 + 0.45 * (1 - smooth(41, 45.8, t)) ; g.save(); palco(t, false); zoom(z * 0 + 1, 540, 1300); chibi(BILLIE, 540, 1330, ESC * (0.5 + 0.5 * (1 - smooth(41, 45.8, t))), { ...canta(t), y: 8 * Math.abs(Math.sin(t * 5.4)), pisca: pB }); pedestal(540 + 320 * (0.5 + 0.5 * (1 - smooth(41, 45.8, t))), 1330, 0.98 * (0.5 + 0.5 * (1 - smooth(41, 45.8, t))), 1); confete(t, false, 1); g.restore(); }
      else {
        g.save(); zoom(1 + 0.04 * k); palco(t, dour);
        if (nome === 'badguy') { chibi(BILLIE, 470, PE, ESC, { ...canta(t), y: 10 * Math.abs(Math.sin(t * 5.4)), pisca: pB }); pedestal(470 + 320, PE, 1.0, 1); confete(t, false, 1); }
        else if (nome === 'premio') { const v = smooth(48.4, 51.6, t), anda_ = t > 48.4 && t < 51.6; chibi(BILLIE, 200 + 340 * v, PE, ESC, anda_ ? { ...anda(t), pisca: pB } : { ...respira(t), bD: 0.55, bE: 0.55, boca: t > 51.8 ? 0.4 : 0, pisca: pB }); }
        else if (nome === 'trofeus') {
          if (t < EV.jovem) { forma('#1a1622', () => rr(160, 1180, 760, 40, 10), 7); forma('#1a1622', () => g.rect(500, 1220, 80, 300), 6); g.fillStyle = '#ffd27a'; g.fillRect(170, 1214, 740, 6);
            L.TROF_T.forEach((tk, i) => { const e = clamp((t - tk) / 0.35); if (e > 0) trofeu(260 + i * 186, 1182, 1.35 * (e < 1 ? 0.2 + 0.8 * e + 0.25 * Math.sin(e * Math.PI) : 1)); }); }
          else { const c = chibi(BILLIE, 470, PE, ESC, { ...ergue(t), pisca: pB }); trofeu(c.mD[0], c.mD[1] + 10, 1.1); forma('#1a1622', () => rr(760, 1150, 260, 26, 8), 6); forma('#1a1622', () => g.rect(870, 1176, 40, 300), 5); trofeu(830, 1152, 0.8); trofeu(890, 1152, 0.8); trofeu(950, 1152, 0.8); confete(t, true, smooth(EV.jovem, EV.jovem + 0.4, t)); }
        } else if (nome === 'irmaos') { const b1 = chibi(BILLIE, 300, PE, ESC * 0.92, { ...ergue(t, 0), pisca: pB }); trofeu(b1.mD[0], b1.mD[1] + 10, 1.0); const b2 = chibi(FINNEAS, 780, PE, ESC * 0.92, { ...ergue(t, 1.3), pisca: pF }); trofeu(b2.mD[0], b2.mD[1] + 10, 1.0); confete(t, true, 1); }
        else if (nome === 'final') { chibi(BILLIE, 540, PE, ESC, { ...respira(t), ...aceno(t), boca: 0.35, pisca: pB }); confete(t, true, 1); }
        g.restore();
      }
    }
    return { canvas: cv, info: { nome } };
  }
  return { renderFrame };
}
