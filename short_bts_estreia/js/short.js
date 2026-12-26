// ============================================================================
//  Short 9:16 "Como eles começaram: BTS — parte 2" — Projeto E se? • Experimento #035
//  Cena 3D low-poly (cena.js) + camada 2D: título-gancho, selo da série, ficha do caçula, post para os fãs
//  (app genérico, sem logo), cartões, mascote O Interrogador no canto, legendas e cartão final.
//  Função pura de t.
// ============================================================================
import { createScene } from './cena.js';
import { createInterrogador, moodColor } from '../../compilacao/js/interrogador.js';
import * as L from './linha.js';

const { clamp, smooth } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const F_TITLE = '"Anton", "Impact", "Arial Black", "DejaVu Sans", sans-serif';
const F_SERIF = '"Playfair Display", "DejaVu Serif", Georgia, serif';
const F_MONO = '"Roboto Mono", "DejaVu Sans Mono", "Courier New", monospace';
const interp = (pts, t) => { for (let i = 0; i < pts.length - 1; i++) { const [a, va] = pts[i], [b, vb] = pts[i + 1]; if (t <= b) return va + (vb - va) * smooth(a, b, t); } return pts[pts.length - 1][1]; };

export async function createShort({ cfg, envelope = null }) {
  const W = cfg.largura || 1080, H = cfg.altura || 1920, DUR = cfg.duracao || 70, FPS = cfg.fps || 30;
  const comp = document.createElement('canvas'); comp.width = W; comp.height = H;
  const ctx = comp.getContext('2d');
  const scene3d = await createScene({ width: W, height: H, quality: cfg.qualidade3d || 0.8 });
  const mascot = await createInterrogador({ width: 540, height: 960, quality: 0.5, corner: 560, levels: [] });
  const bl = document.createElement('canvas'); bl.width = W / 4; bl.height = H / 4; const blx = bl.getContext('2d');
  function bloom(t, info) { blx.filter = 'brightness(1.05) contrast(2.6) blur(5px)'; blx.globalCompositeOperation = 'copy'; blx.drawImage(comp, 0, 0, bl.width, bl.height); ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.18; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bl, 0, 0, W, H); ctx.restore(); }
  const grains = Array.from({ length: 4 }, (_, k) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256); for (let i = 0; i < 256 * 256; i++) { const v = (hash(i * 0.731 + k * 91.7) * 255) | 0; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return c; });

  const talkAt = (t) => {
    if (envelope && envelope.length) return clamp(envelope[Math.min(envelope.length - 1, Math.max(0, Math.floor(t * FPS)))] || 0);
    for (const f of cfg.frases) if (t >= f.inicio && t <= f.fim) return 0.35 + 0.65 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3 + 1));
    return 0;
  };
  const surpriseAt = (t) => { let s = 0; for (const t0 of cfg.sustos || []) { const d = t - t0; if (d > -0.15 && d < 2) s = Math.max(s, d < 0 ? (d + 0.15) / 0.15 : Math.exp(-d * 3)); } return s; };

  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function fitFont(text, weight, size, family, maxW) { let s = size; ctx.font = `${weight} ${s}px ${family}`; while (ctx.measureText(text).width > maxW && s > 14) { s -= 2; ctx.font = `${weight} ${s}px ${family}`; } }
  function wrapLines(text, font, maxW) { ctx.font = font; const out = []; let line = ''; for (const w of String(text).split(' ')) { const tt = line ? line + ' ' + w : w; if (ctx.measureText(tt).width > maxW && line) { out.push(line); line = w; } else line = tt; } out.push(line); return out; }

  function drawBadge(t) {
    const txt = `${cfg.projeto || 'PROJETO E SE?'}  |  EXPERIMENTO #${cfg.experimento || '033'}`;
    ctx.save(); ctx.font = `700 25px ${F_MONO}`;
    const bw = ctx.measureText(txt).width + 76, bh = 50, bx = (W - bw) / 2, by = 36;
    roundRect(bx, by, bw, bh, 25); ctx.fillStyle = 'rgba(8,12,20,0.55)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.stroke();
    ctx.fillStyle = `rgba(255,59,59,${0.55 + 0.45 * Math.abs(Math.sin(t * Math.PI))})`; ctx.beginPath(); ctx.arc(bx + 30, by + bh / 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, bx + 50, by + bh / 2 + 1);
    ctx.restore();
  }
  function bigLines(lines, y, a, s = 1) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.translate(W / 2, y); ctx.scale(s, s);
    ctx.lineJoin = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = '#000'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 20;
    lines.forEach(([l, c, sz], i) => { fitFont(l, 400, sz || 108, F_TITLE, 1000); ctx.strokeText(l, 0, i * 116); ctx.fillStyle = c; ctx.fillText(l, 0, i * 116); });
    ctx.restore();
  }
  function drawTitle(t) { const a = smooth(0.05, 0.3, t) * (1 - smooth(3.35, 3.8, t)); if (a <= 0) return;
    const linhas = [['ELES ESTREARAM.', '#ffffff', 150, 0, 0.05], ['MAS NINGUÉM', '#c9a2ff', 150, 165, 1.0], ['ESPERAVA NADA.', '#ffd27a', 170, 345, 1.6]];
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 24;
    for (const [l, c, sz, yy, t0] of linhas) { const e = smooth(t0, t0 + 0.28, t); if (e <= 0) continue; const s0 = 1 + 0.35 * (1 - e);
      ctx.save(); ctx.globalAlpha = a * e; ctx.translate(W / 2, 360 + yy); ctx.scale(s0, s0); fitFont(l, 400, sz, F_TITLE, 980); ctx.lineWidth = 18; ctx.strokeStyle = '#120a18'; ctx.strokeText(l, 0, 0); ctx.fillStyle = c; ctx.fillText(l, 0, 0); ctx.restore(); }
    ctx.restore(); }
  // selo da série (fica o vídeo todo, abaixo do badge)
  function selo(t) { const a = smooth(3.5, 4.0, t) * (1 - smooth(DUR - 0.6, DUR, t)); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.font = `400 34px ${F_TITLE}`; const txt1 = 'COMO ELES COMEÇARAM', txt2 = '  BTS • PARTE 2'; const w1 = ctx.measureText(txt1).width, w2 = ctx.measureText(txt2).width, w = w1 + w2 + 50, x = (W - w) / 2, y = 100;
    roundRect(x, y, w, 52, 26); ctx.fillStyle = 'rgba(30,14,54,0.72)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(190,150,255,0.7)'; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; ctx.fillText(txt1, x + 25, y + 28); ctx.fillStyle = '#c9a2ff'; ctx.fillText(txt2, x + 25 + w1, y + 28); ctx.restore(); }
  // ficha do caçula
  function ficha(t) { const t0 = 30.2, t1 = 35.7; const e = smooth(t0, t0 + 0.22, t) * (1 - smooth(t1 - 0.2, t1, t)); if (e <= 0) return;
    ctx.save(); ctx.globalAlpha = e; const x = 40 - 40 * (1 - e), y = 190, w = 620, h = 210; roundRect(x, y, w, h, 24); ctx.fillStyle = 'rgba(14,10,30,0.78)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffd27a'; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = `800 26px ${F_MONO}`; ctx.fillStyle = 'rgba(232,224,255,0.85)'; ctx.fillText('O CAÇULA  •  ESTREIA EM 2013', x + 30, y + 46);
    fitFont('JUNGKOOK', 400, 100, F_TITLE, w - 60); ctx.lineWidth = 10; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.strokeText('JUNGKOOK', x + 28, y + 140); ctx.fillStyle = '#ffd27a'; ctx.fillText('JUNGKOOK', x + 28, y + 140);
    fitFont('15 ANOS • CRESCEU COM O GRUPO', 700, 27, F_MONO, w - 60); ctx.fillStyle = '#c9a2ff'; ctx.fillText('15 ANOS • CRESCEU COM O GRUPO', x + 30, y + 186);
    ctx.restore(); }
  // post para os fãs (app de vídeo genérico): corações subindo e comentários
  function post(t) { const t0 = L.EV.post, t1 = 41.9; const e = smooth(t0, t0 + 0.35, t) * (1 - smooth(t1 - 0.3, t1, t)); if (e <= 0) return;
    ctx.save(); ctx.globalAlpha = e; const w = 560, h = 300, x = 40, y = 1150 + 40 * (1 - e);
    roundRect(x, y, w, h, 26); ctx.fillStyle = 'rgba(14,10,30,0.82)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ff9ab8'; ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 52, y + 52, 26, 0, 7); ctx.fillStyle = '#c9a2ff'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `400 30px ${F_TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('7', x + 52, y + 54);
    ctx.textAlign = 'left'; ctx.font = `800 28px ${F_MONO}`; ctx.fillStyle = '#fff'; ctx.fillText('NOVO VÍDEO', x + 92, y + 42); ctx.font = `700 22px ${F_MONO}`; ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillText('direto do dormitório', x + 92, y + 70);
    const up = smooth(t0 + 0.3, t1 - 0.6, t); roundRect(x + 24, y + 100, w - 48, 14, 7); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill(); roundRect(x + 24, y + 100, (w - 48) * Math.min(1, up * 1.8), 14, 7); ctx.fillStyle = '#ff9ab8'; ctx.fill();
    const coms = ['FIGHTING!! ♥', 'vocês vão longe', 'que vídeo fofo kkk', 'já sou fã!!'];
    coms.forEach((c, k) => { const ck = smooth(t0 + 0.9 + k * 0.9, t0 + 1.2 + k * 0.9, t); if (ck <= 0) return; ctx.globalAlpha = e * ck; ctx.font = `700 26px ${F_MONO}`; ctx.fillStyle = k % 2 ? '#ffd27a' : '#e8e0ff'; ctx.fillText('> ' + c, x + 28, y + 150 + (k % 4) * 36); });
    ctx.globalAlpha = e; const nC = Math.floor(smooth(t0 + 0.5, t1, t) * 22);
    for (let k = 0; k < nC; k++) { const f = ((t - t0) * 0.45 + hash(k * 3.3)) % 1; const hx = x + w - 60 + 30 * Math.sin(f * 6 + k), hy = y + h - 30 - f * 360; ctx.globalAlpha = e * (1 - f); ctx.font = `${28 + 10 * hash(k)}px sans-serif`; ctx.fillStyle = ['#ff6a9a', '#c9a2ff', '#ffd27a'][k % 3]; ctx.fillText('♥', hx, hy); }
    ctx.restore(); }
  // aviso estilo laboratório
  function aviso(txt, sub, t0, t1, t, cor = '#ffd23f') {
    const a = smooth(t0, t0 + 0.3, t) * (1 - smooth(t1 - 0.3, t1, t)); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; const x = 34, y = 190, w = 640, h = sub ? 150 : 96;
    roundRect(x, y, w, h, 20); ctx.fillStyle = 'rgba(5,10,18,0.72)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.stroke(); ctx.fillStyle = cor; ctx.fillRect(x, y + 16, 6, h - 32);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; fitFont(txt, 800, 40, F_MONO, w - 60); ctx.fillStyle = cor; ctx.fillText(txt, x + 28, y + 60);
    if (sub) { fitFont(sub, 700, 30, F_MONO, w - 60); ctx.fillStyle = '#e8f0ff'; ctx.fillText(sub, x + 28, y + 115); }
    ctx.restore();
  }
  function carimbo(txt, t0, t1, t, cor = '#ff3b3b', y = 330) {
    const x = smooth(t0, t0 + 0.25, t) * (1 - smooth(t1 - 0.4, t1, t)); if (x <= 0) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, x * 1.4); ctx.translate(W / 2, y); ctx.rotate(-0.1); const s = 1 + 1.5 * (1 - Math.min(1, x)); ctx.scale(s, s);
    fitFont(txt, 400, 110, F_TITLE, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(txt).width + 60; roundRect(-w / 2, -85, w, 170, 18);
    ctx.fillStyle = 'rgba(5,5,10,0.35)'; ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = cor; ctx.stroke(); ctx.fillStyle = cor; ctx.fillText(txt, 0, 6); ctx.restore();
  }
  function drawCards(t, info) {
    aviso('13 DE JUNHO DE 2013', 'PRIMEIRA APRESENTAÇÃO NA TV', 4.1, 8.5, t, '#ffd27a');
    carimbo('NO MORE DREAM', 5.0, 8.4, t, '#c9a2ff', 1560);
    aviso('EMPRESA PEQUENA', 'PÚBLICO PEQUENO', 8.8, 13.4, t, '#9ad8ff');
    carimbo('DUVIDARAM DELES', 10.8, 13.4, t, '#ff6a7a', 1560);
    aviso('7 GAROTOS • 1 DORMITÓRIO', 'CIDADES E SOTAQUES DIFERENTES', 13.9, 22.1, t, '#9ad8ff');
    aviso('CONVIVER NÃO É FÁCIL', 'TEVE BRIGA • TEVE CHORO', 22.5, 25.8, t, '#ff9ab8');
    aviso('APRENDERAM A CONVERSAR', 'E A CUIDAR UM DO OUTRO', 26.1, 29.9, t, '#8ae8b0');
    carimbo('TOCA AQUI!', 26.8, 28.6, t, '#8ae8b0', 1560);
    aviso('PERTO DOS FÃS', 'VÍDEOS E MENSAGENS QUASE TODO DIA', 36.2, 41.9, t, '#ff9ab8');
    carimbo('ARTISTA REVELAÇÃO • 2013', 44.6, 47.5, t, '#ffd27a', 470);
    aviso('1º LUGAR NA TV?', 'AINDA NÃO...', 48.0, 52.5, t, '#9ad8ff');
    aviso('FÃ POR FÃ', 'TREINO, MÚSICA NOVA, DE NOVO', 52.9, 56.5, t, '#c9a2ff');
    aviso('MAIO DE 2015', 'MÚSICA: I NEED U', 57.0, 60.9, t, '#ffd27a');
    carimbo('1º LUGAR!', 61.0, 63.0, t, '#ffd27a', 470);
    aviso('A PRIMEIRA VITÓRIA', 'DEPOIS DE QUASE 2 ANOS', 63.2, 67.8, t, '#ff9ab8');
    const c = smooth(L.EV.final, L.EV.final + 0.5, t) * (1 - smooth(74.6, 75.1, t));
    if (c > 0) {
      ctx.save(); ctx.globalAlpha = c; ctx.translate(W / 2, 360); const s = 1 + 0.1 * Math.exp(-(t - L.EV.final) * 7); ctx.scale(s, s); ctx.rotate(-0.015);
      roundRect(-470, -170, 940, 420, 36); ctx.fillStyle = 'rgba(16,8,30,0.86)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#c9a2ff'; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#fff'; fitFont('E ISSO ERA', 400, 74, F_TITLE, 860); ctx.fillText('E ISSO ERA', 0, -82);
      ctx.fillStyle = '#c9a2ff'; fitFont('SÓ O COMEÇO...', 400, 110, F_TITLE, 880); ctx.fillText('SÓ O COMEÇO...', 0, 24);
      ctx.fillStyle = '#ffd27a'; fitFont('QUANDO VOCÊ CONHECEU O BTS?', 400, 70, F_TITLE, 880); ctx.fillText('QUANDO VOCÊ CONHECEU O BTS?', 0, 128);
      ctx.font = `800 32px ${F_MONO}`; ctx.fillStyle = '#ffffff'; ctx.fillText('ARMY, COMENTA AQUI ⤵', 0, 200); ctx.restore();
    }
  }
  function drawMascot(t) {
    const mood = interp(cfg.humor, t), panic = interp(cfg.panico, t), surprise = surpriseAt(t), talk = talkAt(t);
    const nod = interp(cfg.balanca, t), crouch = interp(cfg.abaixa, t);
    const c = mascot.renderCorner(t, { talk, mood, surprise, panic, nod, crouch });
    const cx = W - 150, cy = H - 470, r = 126;
    const col = `#${moodColor(mood).getHexString()}`;
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, r); g.addColorStop(0, 'rgba(10,30,50,0.55)'); g.addColorStop(1, 'rgba(5,10,18,0.12)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * (4 + 6 * panic)); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1; ctx.setLineDash([10, 14]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r + 12, t * 0.6, t * 0.6 + Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.drawImage(c, cx - 172, cy - 188, 344, 344);
    roundRect(cx - 78, cy + r - 16, 156, 26, 8); ctx.fillStyle = 'rgba(5,10,18,0.8)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `800 13px ${F_MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('O INTERROGADOR', cx, cy + r - 3);
    const bubble = surprise > 0.4 ? '?!' : nod > 0.5 ? 'UAU' : mood > 1.5 ? '!!!' : mood > 0.6 ? '!' : null;
    if (bubble) {
      const s = 1 + 0.15 * surprise; ctx.save(); ctx.translate(cx - 108, cy - 108); ctx.scale(s * 0.62, s * 0.62);
      roundRect(-48, -34, 96, 68, 18); ctx.fillStyle = col; ctx.fill(); ctx.beginPath(); ctx.moveTo(20, 30); ctx.lineTo(40, 58); ctx.lineTo(36, 28); ctx.fill();
      ctx.fillStyle = '#05070c'; ctx.font = `400 46px ${F_TITLE}`; ctx.fillText(bubble, 0, 2); ctx.restore();
    }
    ctx.restore();
  }
  function drawSubtitles(t) {
    for (const f of cfg.frases) {
      if (f.inicio <= 0.01) continue;
      if (t < f.inicio - 0.05 || t > f.fim + 0.05) continue;
      const a = smooth(f.inicio, f.inicio + 0.3, t) * (f.fim >= DUR ? 1 : 1 - smooth(f.fim - 0.3, f.fim, t)); if (a <= 0) continue;
      const font = `600 56px ${F_SERIF}`, lines = wrapLines(f.legenda || f.texto, font, 900), lh = 72;
      const cy = 680 + (1 - smooth(f.inicio, f.inicio + 0.45, t)) * 16;
      ctx.save(); ctx.globalAlpha = a; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 3; ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      lines.forEach((l, i) => { const yy = cy + (i - (lines.length - 1) / 2) * lh; ctx.strokeText(l, W / 2, yy); ctx.fillStyle = '#fff'; ctx.fillText(l, W / 2, yy); });
      ctx.restore();
    }
  }
  function grade(t, info) {
    const vg = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.3, W / 2, H * 0.5, Math.max(W, H) * 0.66);
    vg.addColorStop(0, 'rgba(70,40,60,0)'); vg.addColorStop(1, 'rgba(20,14,40,0.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // brilho dourado do pôr do sol vazando pelo canto (luz quente e suave)
    if (false) { const lk = ctx.createRadialGradient(W * 0.05, H * 0.28, 0, W * 0.05, H * 0.28, W * 1.1); lk.addColorStop(0, `rgba(255,190,120,${0.3 * (1 - info.frio)})`); lk.addColorStop(1, 'rgba(255,190,120,0)'); ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = lk; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    const fr = Math.floor(t * FPS), g = grains[fr % 4];
    ctx.save(); ctx.globalAlpha = 0.06; ctx.globalCompositeOperation = 'overlay'; const ox = (hash(fr) * 256) | 0, oy = (hash(fr + 9) * 256) | 0; for (let y = -oy; y < H; y += 256) for (let x = -ox; x < W; x += 256) ctx.drawImage(g, x, y); ctx.restore();
    // apagão no provador (gancho) e fim do loop
    const lp = smooth(DUR - 0.6, DUR, t); if (lp > 0) { ctx.fillStyle = `rgba(0,0,0,${0.7 * lp})`; ctx.fillRect(0, 0, W, H); }
  }

  function renderFrame(t) {
    t = clamp(t, 0, DUR - 1e-6);
    const { canvas, info } = scene3d.renderFrame(t);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(canvas, 0, 0, W, H);
    bloom(t, info);
    grade(t, info);
    drawTitle(t);
    selo(t);
    ficha(t);
    post(t);
    drawCards(t, info);
    drawMascot(t);
    drawBadge(t);
    drawSubtitles(t);
    return comp;
  }
  return { canvas: comp, renderFrame, frameJPEG: (t, q = 0.92) => { renderFrame(t); return comp.toDataURL('image/jpeg', q); } };
}
