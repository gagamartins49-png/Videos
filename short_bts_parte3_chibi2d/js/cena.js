// ============================================================================
//  Cena 2D (CHIBI) do Short "Como eles começaram: BTS — parte 3" (Projeto E se? #037 • versão chibi 2D)
//  Tudo desenhado em vetor no canvas (contorno escuro, cores chapadas com sombra suave), mundo pastel.
//  No máximo 2 personagens por cena, sem contato; telas só com ícones e números; nenhuma palavra no cenário.
// ============================================================================
import * as L from './linha.js';
const { clamp, smooth, lerp, EV } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;

const SP = {
  RM: { pele: '#f0d2b8', cabA: '#2a2040', cabB: '#1c1628', estilo: 'curto', mecha: 'lado', roupa: '#3a5a9a', roupa2: '#f4f2ee', calca: '#2a2a34', tenis: '#f4f2ee', sola: '#3a5a9a', olho: '#1e1610' },
  JIN: { pele: '#f6dcc8', cabA: '#5a3a2a', cabB: '#4a2e20', estilo: 'curto', mecha: 'franja', roupa: '#f2a0b8', roupa2: '#ffffff', calca: '#e8e4dc', tenis: '#ffffff', sola: '#f2a0b8', olho: '#2a1a14' },
  SUGA: { pele: '#f8e4d4', cabA: '#9ae0cc', cabB: '#6ab8a4', estilo: 'curto', mecha: 'franja', roupa: '#2a2a34', roupa2: '#9ae0cc', calca: '#2a2a34', tenis: '#f4f2ee', sola: '#9ae0cc', olho: '#1e1610' },
  JHOPE: { pele: '#f0d0b0', cabA: '#e8944a', cabB: '#c87a3a', estilo: 'curto', mecha: 'topete', roupa: '#f06a3a', roupa2: '#ffd23f', calca: '#3a3a4a', tenis: '#ffffff', sola: '#ffd23f', olho: '#2a1a10' },
  JIMIN: { pele: '#f6dcc8', cabA: '#f0d070', cabB: '#c8a840', estilo: 'curto', mecha: 'lado', roupa: '#faf6ee', roupa2: '#f0d070', calca: '#8aa0c8', tenis: '#f4f2ee', sola: '#f0d070', olho: '#2a1a14' },
  V: { pele: '#ecc8a8', cabA: '#7a5ac8', cabB: '#5e44a8', estilo: 'curto', mecha: 'cachos', roupa: '#5e9a70', roupa2: '#e8e4dc', calca: '#3a3a44', tenis: '#f4f2ee', sola: '#5e9a70', olho: '#1e1610' },
  JK: { pele: '#f0d2b8', cabA: '#18161c', cabB: '#3a3640', estilo: 'curto', mecha: '', roupa: '#9a7ad8', roupa2: '#18161c', calca: '#18161c', tenis: '#f4f2ee', sola: '#9a7ad8', olho: '#1e1610' },
};
const ORDEM = ['RM', 'JIN', 'SUGA', 'JHOPE', 'JIMIN', 'V', 'JK'];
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
    if (p.lagrima) for (const k of [-1, 1]) for (let j = 0; j < 2; j++) { const f = (p.lagrima + j * 0.5 + (k > 0 ? 0.25 : 0)) % 1; g.globalAlpha = 1 - f * 0.6; forma('#7ac8ff', () => { const x = k * 100, y = 70 + f * 90; g.moveTo(x, y - 18); g.quadraticCurveTo(x + 12, y + 2, x, y + 10); g.quadraticCurveTo(x - 12, y + 2, x, y - 18); }, 4); g.globalAlpha = 1; }
    const b = p.boca || 0;
    if (b < 0.15) { g.strokeStyle = '#7a2a34'; g.lineWidth = 7; g.beginPath(); g.arc(0, 88, 20, 0.2, Math.PI - 0.2); g.stroke(); }
    else forma('#7a2a34', () => elip(0, 98, 20 + 6 * b, 10 + 22 * b), 5);
    // cabelo da frente
    if (sp.estilo === 'longo') {
      forma(sp.cabA, () => { g.moveTo(-212, 10); g.quadraticCurveTo(-202, -200, 0, -205); g.quadraticCurveTo(202, -200, 212, 10); g.quadraticCurveTo(150, -70, 70, -86); g.quadraticCurveTo(20, -50, -20, -90); g.quadraticCurveTo(-130, -72, -212, 10); });
      for (const k of [-1, 1]) forma(sp.cabB, () => { g.moveTo(k * 205, -10); g.quadraticCurveTo(k * 232, 110, k * 200, 225); g.lineTo(k * 172, 220); g.quadraticCurveTo(k * 178, 80, k * 168, -30); g.closePath(); });
    } else {
      forma(sp.cabA, () => { g.moveTo(-212, 30); g.quadraticCurveTo(-215, -210, 0, -215); g.quadraticCurveTo(215, -210, 212, 30); for (let k = 6; k >= 0; k--) { const x = -200 + k * 66; g.lineTo(x + 33, -60 + (k % 2) * 22); g.lineTo(x, -95); } g.closePath(); });
      if (sp.mecha !== 'topete') forma(sp.cabA, () => { g.moveTo(40, -205); g.quadraticCurveTo(90, -268, 122, -228); g.quadraticCurveTo(92, -220, 72, -196); g.closePath(); });
      if (sp.mecha === 'topete') { forma(sp.cabA, () => elip(-10, -212, 120, 50, -0.15)); forma(sp.cabB, () => elip(-60, -222, 50, 22, -0.25), 4); }
      if (sp.mecha === 'lado') forma(sp.cabA, () => { g.moveTo(-205, -40); g.quadraticCurveTo(-120, -200, 120, -170); g.quadraticCurveTo(40, -120, -30, -40); g.quadraticCurveTo(-110, -80, -205, -40); });
      if (sp.mecha === 'franja') { g.strokeStyle = sh(sp.cabA, 0.75); g.lineWidth = 6; for (let k = 0; k < 5; k++) { const x = -110 + k * 55; g.beginPath(); g.moveTo(x, -150); g.quadraticCurveTo(x + 8, -110, x - 4, -78); g.stroke(); } }
      if (sp.mecha === 'cachos') for (let k = 0; k < 11; k++) { const a = Math.PI + k / 10 * Math.PI; forma(k % 2 ? sp.cabA : sp.cabB, () => elip(Math.cos(a) * 205, -40 + Math.sin(a) * 175, 42, 42), 6); }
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
    const n = Math.max(0, Math.floor((t - 9.5) / 0.45)); for (let k = 0; k < Math.min(4, n); k++) coracao(-12 + (k % 2) * 24, -34 + Math.floor(k / 2) * 22, 8, ['#c8a8ff', '#ff9ab8'][k % 2]); g.fillStyle = '#1a1a2a'; g.font = '900 15px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(fmt(L.fas(t)), 0, 28); g.restore(); }
  function teclado(x, base, s) { g.save(); g.translate(x, base); g.scale(s, s); g.strokeStyle = TRACO; g.lineWidth = 8; g.beginPath(); g.moveTo(-90, 0); g.lineTo(80, -230); g.moveTo(90, 0); g.lineTo(-80, -230); g.stroke();
    forma('#2a2a34', () => rr(-190, -262, 380, 44, 10), 6); g.fillStyle = '#f8f8f4'; g.fillRect(-176, -252, 352, 22); g.fillStyle = '#222'; for (let k = 0; k < 24; k++) { g.fillRect(-176 + k * 14.7, -252, 2, 22); if (k % 7 !== 2 && k % 7 !== 6) g.fillRect(-170 + k * 14.7, -252, 7, 13); } g.restore(); }

  // ------------------------------------------------------------------ telas (só ícones e números)
  function disco(x, y, r, cor, e = 1) { g.save(); g.translate(x, y); g.scale(e, e); g.fillStyle = '#16161c'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 2; for (let k = 1; k < 5; k++) { g.beginPath(); g.arc(0, 0, r * (0.45 + k * 0.12), 0, TAU); g.stroke(); } g.fillStyle = cor; g.beginPath(); g.arc(0, 0, r * 0.36, 0, TAU); g.fill(); g.fillStyle = '#16161c'; g.beginPath(); g.arc(0, 0, r * 0.06, 0, TAU); g.fill(); g.restore(); }
  function medalha(x, y, r, num, cor, txt) { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = txt; g.font = `900 ${r * 1.4}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, x, y + r * 0.08); }
  function tela(x, y, w, h, nome, t) { g.save(); forma('#1c1b26', () => rr(x - 14, y - 14, w + 28, h + 28, 16), 7); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (nome === 'assina') { g.fillStyle = '#3a3a4c'; g.fillRect(x, y, w, h); const px = x + w * 0.27, pw = w * 0.46; g.fillStyle = '#fff'; g.fillRect(px, y + h * 0.08, pw, h * 0.86);
      g.fillStyle = '#c8c8d6'; g.fillRect(px + pw * 0.1, y + h * 0.17, pw * 0.55, h * 0.06); for (let k = 0; k < 6; k++) g.fillRect(px + pw * 0.1, y + h * (0.3 + k * 0.07), pw * (0.8 - (k % 3) * 0.15), h * 0.025);
      g.strokeStyle = '#9a9aaa'; g.lineWidth = 3; g.beginPath(); g.moveTo(px + pw * 0.1, y + h * 0.84); g.lineTo(px + pw * 0.7, y + h * 0.84); g.stroke();
      const s = clamp((t - 6.0) / 1.2); if (s > 0) { g.strokeStyle = '#2a3aa8'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); const nP = Math.max(1, Math.floor(70 * s)); for (let i = 0; i <= nP; i++) { const u = i / 70, xx = px + pw * (0.12 + 0.55 * u), yy = y + h * 0.8 - 16 * Math.sin(u * 22) * (0.5 + 0.5 * Math.sin(u * 5)); if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke(); }
      if (t >= EV.assinado) { const e = clamp((t - EV.assinado) / 0.3); g.save(); g.translate(x + w * 0.8, y + h * 0.72); g.scale(0.6 + 0.4 * e, 0.6 + 0.4 * e); g.fillStyle = '#2ac87a'; g.beginPath(); g.arc(0, 0, h * 0.18, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = h * 0.04; g.beginPath(); g.moveTo(-h * 0.08, 0); g.lineTo(-h * 0.02, h * 0.06); g.lineTo(h * 0.09, -h * 0.06); g.stroke(); g.restore(); }
    } else if (nome === 'discos') { g.fillStyle = '#1a1626'; g.fillRect(x, y, w, h); ['#ff6a6a', '#ffd27a', '#7ad8ff'].forEach((c, k) => { const e = clamp((t - L.DISCO_T[k]) / 0.3); if (e > 0) disco(x + w * (0.2 + k * 0.3), y + h * 0.5, h * 0.22, c, 0.4 + 0.6 * e + 0.15 * Math.sin(e * Math.PI)); });
    } else if (nome === 'album') { g.fillStyle = '#121218'; g.fillRect(x, y, w, h); disco(x + w * 0.3, y + h * 0.5, h * 0.32, '#c8a8ff', 1); const e = clamp((t - EV.segundo) / 0.3); if (e > 0) { const s = 0.5 + 0.5 * e + 0.15 * Math.sin(e * Math.PI); medalha(x + w * 0.72, y + h * 0.5, h * 0.27 * s, '2', '#d8dce8', '#2a2a34'); }
    } else if (nome === 'espera') { g.fillStyle = '#121218'; g.fillRect(x, y, w, h); medalha(x + w / 2, y + h * 0.45, h * 0.3, t < 41 ? '3' : '2', '#4a4a5a', '#c8c8d8'); g.fillStyle = '#2a2a38'; g.fillRect(x + w * 0.2, y + h * 0.84, w * 0.6, h * 0.06); g.fillStyle = '#6a6a7a'; g.fillRect(x + w * 0.2, y + h * 0.84, w * 0.6 * (t < 41 ? 0.55 : 0.75), h * 0.06);
    } else if (nome === 'vitoria') { g.fillStyle = '#121218'; g.fillRect(x, y, w, h); const on = t >= EV.numero1, e = clamp((t - EV.numero1) / 0.3), s = on ? 0.6 + 0.4 * e + 0.15 * Math.sin(e * Math.PI) : 0.5;
      medalha(x + w / 2, y + h * 0.45, h * 0.32 * s, '1', on ? '#ffd23f' : '#3a3a4a', on ? '#1a1206' : '#6a6a7a'); if (on) for (let k = 0; k < 6; k++) coracao(x + w * (0.1 + k * 0.16), y + h * 0.9 - ((t * 40 + k * 17) % 30), h * 0.04, ['#ff6a8a', '#c8a8ff', '#ffd27a'][k % 3]);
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
    tela(680, 700, 260, 160, ['discos', 'album', 'espera', 'vitoria'].includes(nome) ? nome : 'rec', t); forma('#2a2a30', () => g.rect(796, 874, 28, 28), 5);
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
  function rua(t, cx) {   // Los Angeles ao pôr do sol
    const gr = g.createLinearGradient(0, 0, 0, 1200); gr.addColorStop(0, '#6a5ab8'); gr.addColorStop(0.45, '#f08a8a'); gr.addColorStop(1, '#ffd08a'); g.fillStyle = gr; g.fillRect(0, 0, W, 1200);
    g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(800, 900, 110, 0, TAU); g.fill(); brilho(800, 900, 380, 'rgba(255,220,150,0.6)', 1);
    for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); elip(((k * 330 + t * 12) % 1400) - 150, 260 + k * 70, 140, 26); g.fill(); }
    g.save(); g.translate(-cx * 0.4, 0);
    forma('#f4e4d0', () => rr(260, 720, 560, 380, 8), 7); forma('#d8806a', () => { g.moveTo(220, 730); g.lineTo(540, 560); g.lineTo(860, 730); g.closePath(); }, 7);
    for (const x of [320, 660]) { forma('#2a2a3a', () => rr(x, 820, 120, 110, 6), 6); g.fillStyle = '#9ad8f0'; g.fillRect(x + 8, 828, 104, 94); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 14, 834, 30, 82); }
    forma('#6a8ab8', () => rr(500, 900, 90, 200, 6), 6);
    for (const [x, h] of [[120, 620], [1000, 680], [1400, 600]]) { g.strokeStyle = '#6a4a3a'; g.lineWidth = 30; g.beginPath(); g.moveTo(x, 1150); g.quadraticCurveTo(x + 30, 1150 - h / 2, x + 10, 1150 - h); g.stroke(); for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.45; forma('#3a8a5a', () => { g.moveTo(x + 10, 1150 - h); g.quadraticCurveTo(x + 10 + Math.cos(a) * 120, 1150 - h + Math.sin(a) * 80 - 40, x + 10 + Math.cos(a) * 200, 1150 - h + Math.sin(a) * 60 + 60); g.quadraticCurveTo(x + 10 + Math.cos(a) * 110, 1150 - h + Math.sin(a) * 60, x + 10, 1150 - h); }, 5); } }
    g.restore();
    g.fillStyle = '#e8d8d0'; g.fillRect(0, 1150, W, 360); g.fillStyle = '#c8b4b0'; g.fillRect(0, 1150, W, 14); g.fillStyle = '#6a6070'; g.fillRect(0, 1510, W, H - 1510); g.fillStyle = '#f8e8a0'; for (let k = 0; k < 8; k++) g.fillRect(((k * 260 - cx * 1.0) % 1300 + 1300) % 1300 - 110, 1700, 130, 14);
  }
  function sala(t) {   // sala de ensaio (sem espelho): parede lilás, barra, chão de madeira
    const gr = g.createLinearGradient(0, 0, 0, 1200); gr.addColorStop(0, '#d8cdf0'); gr.addColorStop(1, '#ece6f8'); g.fillStyle = gr; g.fillRect(0, 0, W, 1200);
    for (let k = 0; k < 3; k++) { forma('#fbfaff', () => rr(80 + k * 330, 150, 260, 40, 14), 5); brilho(210 + k * 330, 175, 180, 'rgba(255,255,255,0.5)', 0.7); }
    for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(160,140,200,0.25)'; g.fillRect(k * 290 + 40, 300, 8, 880); }
    g.strokeStyle = TRACO; g.lineWidth = 6; g.fillStyle = '#c8a070'; g.beginPath(); rr(-20, 880, W + 40, 22, 10); g.fill(); g.stroke(); for (const x of [120, 540, 960]) forma('#8a8a96', () => g.rect(x - 7, 902, 14, 120), 5);
    forma('#3a3a46', () => rr(860, 1060, 150, 130, 14), 6); forma('#2a2a30', () => elip(935, 1125, 38, 38), 5);
    const fg = g.createLinearGradient(0, 1180, 0, H); fg.addColorStop(0, '#d8a878'); fg.addColorStop(1, '#b0805a'); g.fillStyle = fg; g.fillRect(0, 1180, W, H - 1180); g.strokeStyle = 'rgba(90,50,30,0.25)'; g.lineWidth = 3; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(540 + (k - 4) * 60, 1180); g.lineTo(540 + (k - 4) * 260, H); g.stroke(); }
    g.fillStyle = TRACO; g.fillRect(0, 1176, W, 8);
  }
  function van(x, base, s) { g.save(); g.translate(x, base); g.scale(s, s);
    forma('#e8e4dc', () => rr(-360, -330, 640, 280, 50), 7); forma('#e8e4dc', () => rr(220, -230, 160, 180, 40), 7); forma('#1a2230', () => rr(-320, -300, 500, 100, 20), 6); forma('#1a2230', () => rr(210, -210, 110, 80, 20), 6); g.fillStyle = '#5ad890'; g.fillRect(-358, -160, 736, 22);
    for (const wx of [-220, 200]) { forma('#1a1a1e', () => elip(wx, -50, 62, 62), 7); forma('#b8b8c0', () => elip(wx, -50, 28, 28), 5); } forma('#fff4d8', () => elip(372, -150, 14, 20), 4); brilho(380, -150, 120, 'rgba(255,240,200,0.6)', 1); g.restore(); }
  const PAL = {
    roxo: { a: '#efe0ff', b: '#7a4ad8', c: '#120a24', fundo: ['#120a24', '#3a2066'], borda: '#c8a8ff', luz: ['rgba(200,170,255,0.9)', 'rgba(255,255,255,0.9)'], feixe: 'rgba(200,170,255,0.2)', conf: ['#c8a8ff', '#ffffff', '#e8d8ff'] },
    rosa: { a: '#ffe4ef', b: '#e85a9a', c: '#240a16', fundo: ['#240a16', '#6a2048'], borda: '#ff9ac8', luz: ['rgba(255,160,200,0.9)', 'rgba(255,255,255,0.9)'], feixe: 'rgba(255,170,210,0.2)', conf: ['#ff9ac8', '#ffffff', '#ffd0e4'] },
    azul: { a: '#dcefff', b: '#3a6ad8', c: '#060c24', fundo: ['#060c24', '#1a3466'], borda: '#8ab8ff', luz: ['rgba(150,190,255,0.9)', 'rgba(255,255,255,0.9)'], feixe: 'rgba(150,190,255,0.2)', conf: ['#8ab8ff', '#ffffff', '#c8dcff'] },
    dourado: { a: '#fff2c8', b: '#c8902a', c: '#2a1a06', fundo: ['#2a1a06', '#6a4a14'], borda: '#ffd27a', luz: ['rgba(255,210,120,0.9)', 'rgba(255,240,220,0.9)'], feixe: 'rgba(255,220,140,0.22)', conf: ['#ffd27a', '#fff2c8', '#f0c050'] },
  };
  function palco(t, modo) { const P = PAL[modo];
    const gr = g.createLinearGradient(0, 0, 0, 1300); gr.addColorStop(0, P.fundo[0]); gr.addColorStop(1, P.fundo[1]); g.fillStyle = gr; g.fillRect(0, 0, W, 1300);
    const tx = 140, ty = 280, tw = 800, th = 520; const tg = g.createRadialGradient(540, 540, 20, 540, 540, 520); tg.addColorStop(0, P.a); tg.addColorStop(0.5, P.b); tg.addColorStop(1, P.c);
    forma('#0e0c14', () => rr(tx - 16, ty - 16, tw + 32, th + 32, 14), 7); g.fillStyle = tg; g.fillRect(tx, ty, tw, th); g.save(); g.beginPath(); g.rect(tx, ty, tw, th); g.clip(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 5; for (let q = 0; q < 7; q++) { const r = (t * 60 + q * 80) % 560; g.globalAlpha = 1 - r / 560; g.beginPath(); elip(540, 540, r * 1.3, r * 0.7); g.stroke(); } g.restore();
    for (let i = 0; i < 260; i++) { const x = hash(i * 1.7) * W, y = 900 + hash(i * 2.9) * 280; g.fillStyle = P.luz[hash(i) < 0.6 ? 0 : 1]; g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.5 + i)); g.beginPath(); g.arc(x, y, 3 + hash(i * 4) * 3, 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 6; k++) { const x = 90 + k * 180, a = 0.3 * Math.sin(t * 0.8 + k * 1.3); g.save(); g.translate(x, 0); g.rotate(a); const lg = g.createLinearGradient(0, 0, 0, 1300); lg.addColorStop(0, P.feixe); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(-20, 0); g.lineTo(20, 0); g.lineTo(160, 1300); g.lineTo(-160, 1300); g.closePath(); g.fill(); g.restore(); } g.restore();
    const fg = g.createLinearGradient(0, 1250, 0, H); fg.addColorStop(0, P.fundo[1]); fg.addColorStop(1, '#0c0c10'); g.fillStyle = fg; g.fillRect(0, 1250, W, H - 1250); g.fillStyle = P.borda; g.fillRect(0, 1250, W, 8);
    brilho(540, 1470, 480, 'rgba(255,255,255,0.18)', 1);
  }
  function confete(t, modo, a) { if (a <= 0) return; const cs = PAL[modo].conf; for (let i = 0; i < 90; i++) { const f = (t * 0.25 + hash(i * 1.3)) % 1, x = hash(i * 2.1) * W + 30 * Math.sin(t * 2 + i), y = f * 1500 + 100; g.save(); g.globalAlpha = a * Math.min(1, (1 - f) * 4); g.translate(x, y); g.rotate(t * 3 + i); g.fillStyle = cs[i % 3]; g.fillRect(-7, -4, 14, 8); g.restore(); } }

  // ------------------------------------------------------------------ poses
  const respira = (t, ph = 0) => ({ y: 3 * Math.sin(t * 2 + ph), inclina: 0.04 * Math.sin(t * 0.7 + ph) });
  const canta = (t, ph = 0) => ({ bD: 0.55, bE: 0.5 + 0.35 * Math.max(0, Math.sin(t * 1.1 + ph)), inclina: 0.06 * Math.sin(t * 1.3 + ph), boca: 0.3 + 0.5 * Math.abs(Math.sin(t * 6.3 + ph) * Math.sin(t * 2.1)) });
  const comemora = (t, ph = 0) => { const s = Math.abs(Math.sin(t * 5.5 + ph)); return { y: 40 * s, bD: 2.2, bE: 2.2, lenD: 150, lenE: 150, boca: 0.7, sobr: 8 }; };
  const aceno = (t, ph = 0) => ({ bD: 2.1 + 0.2 * Math.sin(t * 7 + ph), lenD: 150, bE: 0.5, inclina: 0.07 * Math.sin(t * 1.4 + ph), boca: 0.25 });
  const anda = (t, ph = 0) => { const w = t * 7 + ph; return { passo: Math.sin(w), y: 8 * Math.abs(Math.cos(w)), bD: 0.5 + 0.18 * Math.sin(w), bE: 0.5 - 0.18 * Math.sin(w) }; };
  const danca = (t, ph = 0) => { const w = t * 6.4 + ph, sn = Math.sin(w), lado = Math.sin(w * 0.5); return { y: 18 * Math.abs(sn), passo: 0.6 * sn, bD: 1.0 + 0.9 * Math.max(0, lado), bE: 1.0 + 0.9 * Math.max(0, -lado), lenD: 140, lenE: 140, inclina: 0.1 * lado, boca: 0.2 }; };
  const triste = (t) => ({ y: 2 * Math.sin(t * 1.5), bD: 0.45, bE: 0.45, inclina: 0.05 * Math.sin(t * 0.6), olhar: 0, sobr: -6 });
  const ombros = (t) => { const e = 0.5 + 0.5 * Math.sin(t * 2.2); return { bD: 0.8 + 0.25 * e, bE: 0.8 + 0.25 * e, lenD: 115, lenE: 115, y: 3 * e, inclina: 0.06 * Math.sin(t * 1.1), boca: 0 }; };
  const ergue = (t, ph = 0) => ({ bD: 2.2, lenD: 150, bE: 0.55, y: 6 * Math.abs(Math.sin(t * 4 + ph)), boca: 0.55, sobr: 6 });

  // ------------------------------------------------------------------ quadro
  const PE = 1470, ESC = 0.9;
  const FRENTE = [['JIN', 150], ['RM', 365], ['JIMIN', 580], ['JK', 795]], ATRAS = [['SUGA', 257], ['JHOPE', 472], ['V', 687]];
  function renderFrame(t) {
    const s_ = L.shot(t), nome = s_.nome, u = s_.u, k = smooth(0, 1, u);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const zoom = (z, ox = 540, oy = 1150) => { g.translate(ox, oy); g.scale(z, z); g.translate(-ox, -oy); };
    const pk = (m) => piscar(t, ORDEM.indexOf(m));
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const telaPerto = nome === 'discos' || nome === 'album' || (nome === 'vitoria' && t < 55.4);
    if (telaPerto) {
      g.save(); zoom(1 + 0.05 * k, 540, 980); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a2438'); gr.addColorStop(1, '#4a3a5a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      forma('#a07a58', () => rr(-40, 1420, W + 80, 60, 10), 7); tela(90, 760, 900, 560, nome, t); forma('#2a2a30', () => g.rect(500, 1334, 80, 90), 6); g.restore();
    } else if (['army', 'estudio', 'espera'].includes(nome)) {
      g.save(); zoom(1 + 0.04 * k); quarto(t, nome);
      if (nome === 'army') { const c = chibi(SP.JIMIN, 470, PE, ESC, { ...respira(t), bE: 1.35, lenE: 100, bD: 0.5, inclina: -0.08, olhar: -12, boca: t > EV.nome ? 0.35 : 0, pisca: pk('JIMIN') }); celular(c.mE[0] - 6, c.mE[1] - 50, 1.2, t); }
      else if (nome === 'estudio') { const toq = Math.sin(t * 8); chibi(SP.SUGA, 540, PE, ESC, { bD: 1.2 + 0.06 * toq, bE: 1.2 - 0.06 * toq, lenD: 110, lenE: 110, inclina: 0.05 * Math.sin(t * 0.6), pisca: pk('SUGA') }); teclado(540, PE, ESC); }
      else chibi(SP.JK, 470, PE, ESC, { ...triste(t), pisca: pk('JK') });
      g.restore();
    } else if (['gancho', 'volta', 'ensaio'].includes(nome)) {
      g.save(); zoom(1 + 0.04 * k); sala(t);
      if (nome === 'ensaio') { chibi(SP.JHOPE, 270, PE, ESC * 0.85, { ...danca(t, 0), pisca: pk('JHOPE') }); chibi(SP.JIMIN, 740, PE, ESC * 0.85, { ...danca(t, 0), pisca: pk('JIMIN') }); }
      else chibi(SP.RM, 540, PE, ESC, { ...respira(t), ...ombros(t), pisca: pk('RM') });
      g.restore();
    } else if (nome === 'estreia') {
      g.save(); zoom(1 + 0.04 * k); clube(t); chibi(SP.JK, 470, 1450, ESC * 0.95, { ...canta(t), pisca: pk('JK') }); pedestal(470 + 310, 1450, 0.98, 1); luzesPlateia(t, 30, 'rgba(210,190,255,0.9)'); g.restore();
    } else if (nome === 'la') {
      const v = clamp(u), cx = v * 420; rua(t, cx); chibi(SP.V, 380 + v * 300 - cx * 0.4, PE, ESC, { ...anda(t), pisca: pk('V') });
    } else {
      const modo = { japao: 'rosa', turne: 'roxo', ineedu: 'azul', vitoria: 'dourado', final: 'dourado', parte4: 'roxo' }[nome] || 'roxo';
      g.save(); zoom(1 + 0.04 * k); palco(t, modo);
      if (nome === 'japao') chibi(SP.JHOPE, 540, PE, ESC, { ...danca(t), pisca: pk('JHOPE') });
      else if (nome === 'turne') { chibi(SP.JIN, 540, 1420, ESC * 0.7, { ...respira(t), ...aceno(t), boca: 0.4, pisca: pk('JIN') }); confete(t, 'roxo', 0.6); }
      else if (nome === 'ineedu') { chibi(SP.V, 470, PE, ESC, { ...canta(t), pisca: pk('V') }); pedestal(470 + 320, PE, 1.0, 1); }
      else if (nome === 'vitoria') { const lg = (t * 0.9) % 1; const r = chibi(SP.RM, 300, PE, ESC * 0.92, { ...ergue(t, 0), lagrima: lg, pisca: 0 }); trofeu(r.mD[0], r.mD[1] + 10, 1.0); chibi(SP.JK, 780, PE, ESC * 0.92, { ...ergue(t, 1.3), lagrima: (lg + 0.4) % 1, pisca: 0 }); confete(t, 'dourado', smooth(55.4, 55.8, t)); }
      else if (nome === 'final') { chibi(SP.RM, 540, PE, ESC, { ...respira(t), ...aceno(t), boca: 0.35, pisca: pk('RM') }); confete(t, 'dourado', 1); }
      else if (nome === 'parte4') {
        forma('#221c30', () => rr(180, 1130, 680, 190, 12), 7); g.fillStyle = PAL.roxo.borda; g.fillRect(186, 1130, 668, 6);
        ATRAS.forEach(([m, x], i) => chibi(SP[m], x, 1130, 0.4, { ...respira(t, i), ...(i % 2 ? aceno(t, i) : ergue(t, i)), boca: 0.4, pisca: pk(m) }));
        FRENTE.forEach(([m, x], i) => chibi(SP[m], x, 1390, 0.44, { ...respira(t, i + 3), ...(i % 2 ? ergue(t, i) : aceno(t, i)), boca: 0.4, pisca: pk(m) }));
        confete(t, 'roxo', 1);
      }
      g.restore();
    }
    return { canvas: cv, info: { nome } };
  }
  return { renderFrame };
}
