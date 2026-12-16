// ============================================================================
//  Short 9:16 "E se você pulasse de 15 metros numa piscina?" — Projeto E se? • Experimento #025
//  Cena 3D low-poly (cena.js) + camada 2D: título-gancho, avisos estilo "laboratório",
//  relógio da madrugada, mascote O Interrogador no canto (fala com a narração), legendas,
//  cartão de comentário. Função pura de t.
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
  const W = cfg.largura || 1080, H = cfg.altura || 1920, DUR = cfg.duracao || 62, FPS = cfg.fps || 30;
  const comp = document.createElement('canvas'); comp.width = W; comp.height = H;
  const ctx = comp.getContext('2d');
  const scene3d = await createScene({ width: W, height: H, quality: cfg.qualidade3d || 0.8 });
  const mascot = await createInterrogador({ width: 540, height: 960, quality: 0.5, corner: 560, levels: [] });
  const bl = document.createElement('canvas'); bl.width = W / 4; bl.height = H / 4; const blx = bl.getContext('2d');
  function bloom(t, info) { blx.filter = 'brightness(1.25) contrast(3.2) blur(5px)'; blx.globalCompositeOperation = 'copy'; blx.drawImage(comp, 0, 0, bl.width, bl.height); ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = info.noite ? 0.35 : 0.09; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bl, 0, 0, W, H); ctx.restore(); }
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
    const txt = `${cfg.projeto || 'PROJETO E SE?'}  |  EXPERIMENTO #${cfg.experimento || '025'}`;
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
  function drawTitle(t) { bigLines([['15 METROS.', '#ffffff', 150], ['VOCÊ SOBREVIVE?', '#ff5a3a', 112]], 200, 1 - smooth(3.0, 3.4, t), 1 + 0.06 * (1 - smooth(0, 0.5, t))); }
  // aviso estilo laboratório
  function aviso(txt, sub, t0, t1, t, cor = '#ffd23f') {
    const a = smooth(t0, t0 + 0.3, t) * (1 - smooth(t1 - 0.3, t1, t)); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; const x = 34, y = 130, w = 640, h = sub ? 150 : 96;
    roundRect(x, y, w, h, 20); ctx.fillStyle = 'rgba(5,10,18,0.72)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.stroke(); ctx.fillStyle = cor; ctx.fillRect(x, y + 16, 6, h - 32);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; fitFont(txt, 800, 40, F_MONO, w - 60); ctx.fillStyle = cor; ctx.fillText(txt, x + 28, y + 60);
    if (sub) { fitFont(sub, 700, 30, F_MONO, w - 60); ctx.fillStyle = '#e8f0ff'; ctx.fillText(sub, x + 28, y + 115); }
    ctx.restore();
  }
  function relogio() {}
  function contador(lbl, val, t0, t1, t, cor = '#5dff7a') {
    const a = smooth(t0, t0 + 0.3, t) * (1 - smooth(t1 - 0.3, t1, t)); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.font = `800 34px ${F_MONO}`; ctx.fillStyle = '#e8f0ff'; ctx.fillText(lbl, W / 2, 1700);
    fitFont(val, 400, 130, F_TITLE, 980); ctx.lineWidth = 14; ctx.strokeStyle = '#000'; ctx.strokeText(val, W / 2, 1830); ctx.fillStyle = cor; ctx.fillText(val, W / 2, 1830);
    ctx.restore();
  }
  function carimbo(txt, t0, t1, t, cor = '#ff3b3b', y = 330) {
    const x = smooth(t0, t0 + 0.25, t) * (1 - smooth(t1 - 0.4, t1, t)); if (x <= 0) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, x * 1.4); ctx.translate(W / 2, y); ctx.rotate(-0.1); const s = 1 + 1.5 * (1 - Math.min(1, x)); ctx.scale(s, s);
    fitFont(txt, 400, 110, F_TITLE, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(txt).width + 60; roundRect(-w / 2, -85, w, 170, 18);
    ctx.fillStyle = 'rgba(5,5,10,0.35)'; ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = cor; ctx.stroke(); ctx.fillStyle = cor; ctx.fillText(txt, 0, 6); ctx.restore();
  }
  function coracao(x, y, r, cor) { ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, r * 0.35); ctx.bezierCurveTo(-r * 1.1, -r * 0.35, -r * 0.55, -r * 1.05, 0, -r * 0.45); ctx.bezierCurveTo(r * 0.55, -r * 1.05, r * 1.1, -r * 0.35, 0, r * 0.35); ctx.closePath(); ctx.fillStyle = cor; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.restore(); }
  function xis(x, y, r, cor) { ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; for (const [lw, c] of [[r * 0.5, '#000'], [r * 0.32, cor]]) { ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.55); ctx.lineTo(r * 0.55, r * 0.55); ctx.moveTo(r * 0.55, -r * 0.55); ctx.lineTo(-r * 0.55, r * 0.55); ctx.stroke(); } ctx.restore(); }
  function drawCards(t, info) {
    aviso('15 METROS', '= PRÉDIO DE 5 ANDARES (3 m CADA)', 3.6, 6.9, t, '#ffd23f');
    aviso('TRAMPOLIM • 3 m', '28 km/h • TRANQUILO', 7.2, 11.2, t, '#5dff7a');
    aviso('PLATAFORMA OLÍMPICA • 10 m', '50 km/h • JÁ DÓI', 11.6, 15.4, t, '#ffb03a');
    aviso('15 METROS', '62 km/h • PERIGO', 15.8, 20.2, t, '#ff5a3a');
    if (info.vel != null) contador(`VELOCIDADE • ALTURA ${info.alt.toFixed(1).replace('.', ',')} m`, `${Math.round(info.vel)} km/h`, L.EV.pulo, L.EV.impacto + 0.6, t, info.vel > 50 ? '#ff5a3a' : info.vel > 28 ? '#ffb03a' : '#5dff7a');
    carimbo('62 km/h', L.EV.impacto, 28.0, t, '#ff3b3b', 420);
    carimbo('ÁGUA = CONCRETO', L.EV.barriga, 32.4, t, '#ff3b3b', 420);
    aviso('DE BARRIGA', 'COSTELA TRINCADA • ÓRGÃOS', 32.6, 36.6, t, '#ff5a3a');
    aviso('DE PÉ, BEM RETO', 'BRAÇOS COLADOS NO CORPO', 37.0, 40.6, t, '#5dff7a');
    aviso('PISCINA DE 5 m', 'VOCÊ FREIA ANTES DO FUNDO', 41.0, 44.4, t, '#5dff7a');
    aviso('PISCINA DE 1,5 m', 'O FUNDO CHEGA ANTES', 44.8, 49.4, t, '#ff5a3a');
    carimbo('BATEU NO FUNDO', L.EV.fundo, 49.2, t, '#ff3b3b', 420);
    aviso('MÍNIMO PRA ESSE PULO', 'UNS 5 m DE FUNDO', 49.8, 54.7, t, '#5dff7a');
    const c = smooth(L.EV.enquete, L.EV.enquete + 0.5, t) * (1 - smooth(61.0, 61.5, t));
    if (c > 0) {
      ctx.save(); ctx.globalAlpha = c; ctx.translate(W / 2, 290); const s = 1 + 0.1 * Math.exp(-(t - L.EV.enquete) * 7); ctx.scale(s, s); ctx.rotate(-0.02);
      roundRect(-470, -150, 940, 350, 36); ctx.fillStyle = 'rgba(8,8,14,0.86)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd23f'; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#fff'; fitFont('VOCÊ PULARIA', 400, 80, F_TITLE, 840); ctx.fillText('VOCÊ PULARIA', 0, -62); ctx.fillStyle = '#ffd23f'; fitFont('DE 15 METROS?', 400, 84, F_TITLE, 860); ctx.fillText('DE 15 METROS?', 0, 20);
      ctx.font = `400 58px ${F_TITLE}`; ctx.fillStyle = '#5dff7a'; ctx.textAlign = 'right'; ctx.fillText('DE PÉ', -50, 102); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText('×', 0, 98); ctx.fillStyle = '#ff5a3a'; ctx.textAlign = 'left'; ctx.fillText('DE BARRIGA', 50, 102);
      ctx.textAlign = 'center'; ctx.font = `800 32px ${F_MONO}`; ctx.fillStyle = '#ffd23f'; ctx.fillText('COMENTA ⤵', 0, 165); ctx.restore();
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
    const bubble = surprise > 0.4 ? '?!' : crouch > 0.6 ? '!!' : nod > 0.5 ? 'UFA' : mood > 1.5 ? '!!!' : mood > 0.6 ? '!' : null;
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
    vg.addColorStop(0, 'rgba(70,40,60,0)'); vg.addColorStop(1, info.noite ? 'rgba(20,14,40,0.55)' : 'rgba(90,50,70,0.32)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // brilho dourado do pôr do sol vazando pelo canto (luz quente e suave)
    if (!info.noite) { const lk = ctx.createRadialGradient(W * 0.05, H * 0.28, 0, W * 0.05, H * 0.28, W * 1.1); lk.addColorStop(0, 'rgba(255,190,120,0.30)'); lk.addColorStop(1, 'rgba(255,190,120,0)'); ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = lk; ctx.fillRect(0, 0, W, H); ctx.restore(); }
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
    relogio(t);
    if (info.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${0.55 * info.flash})`; ctx.fillRect(0, 0, W, H); }
    drawCards(t, info);
    drawMascot(t);
    drawBadge(t);
    drawSubtitles(t);
    return comp;
  }
  return { canvas: comp, renderFrame, frameJPEG: (t, q = 0.92) => { renderFrame(t); return comp.toDataURL('image/jpeg', q); } };
}
