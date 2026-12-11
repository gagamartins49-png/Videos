// ============================================================================
//  Cena 3D do Short "E se os fandoms de K-pop fizessem uma Copa do Mundo?" (Projeto E se? #027)
//  Estádio genérico à noite: gramado listrado com linhas, gols com rede que estufa, arquibancadas
//  com torcida instanciada e lightsticks (roxo × rosa), torres de refletor, placas de LED, telão,
//  monitor do VAR, palco do intervalo, taça genérica. Atletas low-poly "realistas" (atleta.js).
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { fabricaAtleta, parado, correr, andar, chute, comemora, danca } from './atleta.js';

const { clamp, smooth, lerp } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  if (repeat) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(repeat[0], repeat[1]); }
  tx.userData = { c, g: c.getContext('2d') }; return tx;
}
const ROXO = 0x7a3ad8, ROSA = 0xff5aa8;

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = width, H = height;
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(Math.round(W * quality), Math.round(H * quality), false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 600);
  const scene = new THREE.Scene();
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, flatShading: true, ...extra });
  const glow = (color) => new THREE.MeshBasicMaterial({ color });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.6, par = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };
  const dm = new THREE.Object3D(), corC = new THREE.Color();

  // ------------------------------------------------------------ céu e luz de estádio
  scene.background = canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#04030c'); gr.addColorStop(0.55, '#140c34'); gr.addColorStop(1, '#3a1a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.FogExp2(0x1a1236, 0.006);
  const hemi = new THREE.HemisphereLight(0xb8c8ff, 0x2a3a2a, 0.75); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xfff6e8, 2.6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 140 }); scene.add(sol, sol.target);
  const fill = new THREE.DirectionalLight(0xc8d8ff, 0.9); fill.position.set(-30, 40, 30); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xd8b8ff, 1.0); scene.add(rim, rim.target);

  // ------------------------------------------------------------ gramado (listras + linhas)
  const PX = 16;   // pixels por metro na textura
  const grama = canvasTex(48 * PX, 72 * PX, (g, w, h) => {
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#2f8a3a' : '#38983f'; g.fillRect(0, i * h / 12, w, h / 12 + 1); }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${hash(i) > 0.5 ? '20,60,20' : '120,190,110'},0.08)`; g.fillRect(hash(i + 1) * w, hash(i + 2) * h, 3, 3); }
    const X = (x) => (x + 24) * PX, Z = (z) => (z + 36) * PX;
    g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 0.13 * PX;
    g.strokeRect(X(-20), Z(-30), 40 * PX, 60 * PX); g.beginPath(); g.moveTo(X(-20), Z(0)); g.lineTo(X(20), Z(0)); g.stroke();
    g.beginPath(); g.arc(X(0), Z(0), 6 * PX, 0, Math.PI * 2); g.stroke();
    for (const s of [-1, 1]) { const zg = Z(30 * s); g.strokeRect(X(-11), s < 0 ? zg : zg - 11 * PX, 22 * PX, 11 * PX); g.strokeRect(X(-5), s < 0 ? zg : zg - 4 * PX, 10 * PX, 4 * PX); g.beginPath(); g.arc(X(0), Z(30 * s - 8 * s), 0.25 * PX, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(X(0), Z(30 * s - 8 * s), 6 * PX, s < 0 ? 0.25 * Math.PI : 1.25 * Math.PI, s < 0 ? 0.75 * Math.PI : 1.75 * Math.PI); g.stroke(); }
    g.beginPath(); g.arc(X(0), Z(0), 0.3 * PX, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  });
  const campo = mesh(new THREE.PlaneGeometry(48, 72), new THREE.MeshStandardMaterial({ map: grama, roughness: 0.92 }), 0, 0, 0, scene, false); campo.rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(130, 130), std(0x2a2a34), 0, -0.02, 0, scene, false).rotation.x = -Math.PI / 2;

  // ------------------------------------------------------------ gols com rede
  const redeTex = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 21) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } }, [4, 2]);
  const redeM = new THREE.MeshStandardMaterial({ map: redeTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 });
  const traveM = std(0xffffff, { roughness: 0.3, metalness: 0.2 });
  const gols = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.z = 30 * s; scene.add(g);
    for (const x of [-3.66, 3.66]) mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.44, 10), traveM, x, 1.22, 0, g);
    mesh(new THREE.CylinderGeometry(0.07, 0.07, 7.46, 10), traveM, 0, 2.44, 0, g).rotation.z = Math.PI / 2;
    const fundoGeo = new THREE.PlaneGeometry(7.3, 2.4, 14, 6); const fundo = new THREE.Mesh(fundoGeo, redeM); fundo.position.set(0, 1.2, 2 * s); g.add(fundo);
    const base = Float32Array.from(fundoGeo.attributes.position.array);
    for (const x of [-3.66, 3.66]) { const lado = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.4), redeM); lado.rotation.y = Math.PI / 2; lado.position.set(x, 1.2, s); g.add(lado); }
    const teto = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 2), redeM); teto.rotation.x = Math.PI / 2; teto.position.set(0, 2.42, s); g.add(teto);
    return { g, fundoGeo, base, s };
  });
  // bola
  const bolaTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; for (let k = 0; k < 12; k++) { const x = (k % 6) * w / 6 + (k > 5 ? w / 12 : 0), y = k > 5 ? h * 0.72 : h * 0.28; g.beginPath(); for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; g.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); } g.fill(); } });
  const bola = mesh(new THREE.IcosahedronGeometry(0.11, 2), new THREE.MeshStandardMaterial({ map: bolaTex, roughness: 0.5, flatShading: true }), 0, 0.11, 0);

  // ------------------------------------------------------------ arquibancadas + torcida
  const concreto = std(0x3a3848), assento = [std(0x5a3aa8), std(0x8a2a5a)];
  const lugares = [];
  const lados = [[0, -1, 34, 70], [0, 1, 34, 70], [-1, 0, 26, 56], [1, 0, 26, 56]];   // [dirX, dirZ, dist, largura]
  lados.forEach(([dx, dz, d, larg], li) => {
    for (let r = 0; r < 14; r++) {
      const dist = d + r * 1.05, y = 0.5 + r * 0.6;
      const geo = new THREE.BoxGeometry(dx ? 1.05 : larg + r * 2, 0.6, dx ? larg + r * 2 : 1.05);
      mesh(geo, r % 3 === 2 ? concreto : assento[(li + r) % 2], dx * dist, y, dz * dist, scene, false);
      const n = Math.floor((larg + r * 2) / 0.7);
      for (let i = 0; i < n; i++) { if (hash(li * 999 + r * 77 + i) < 0.08) continue; const s = -((larg + r * 2) / 2) + (i + 0.5) * 0.7; lugares.push([dx ? dx * dist : s, y + 0.3, dz ? dz * dist : s, li, r, i]); }
    }
    const topo = mesh(new THREE.BoxGeometry(dx ? 3 : larg + 34, 1.2, dx ? larg + 34 : 3), std(0x1a1828), dx * (d + 15.5), 9.8, dz * (d + 15.5), scene, false);
    const faixa = mesh(new THREE.BoxGeometry(dx ? 0.2 : larg + 30, 0.3, dx ? larg + 30 : 0.2), new THREE.MeshStandardMaterial({ color: 0xd8b8ff, emissive: 0xb08aff, emissiveIntensity: 1.5 }), dx * (d - 0.4), 0.9, dz * (d - 0.4), scene, false);
  });
  const NT = lugares.length;
  const tCorpo = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.25, 0.75, 7), std(0xffffff), NT), tCab = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.15, 1), std(0xffffff), NT), tLuz = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), NT);
  lugares.forEach(([x, y, z, li, r, i], k) => { const lado = (li === 0 || li === 2) ? (hash(k) < 0.85 ? 'roxo' : 'rosa') : (hash(k) < 0.85 ? 'rosa' : 'roxo'); lugares[k].push(lado); tCorpo.setColorAt(k, corC.set(lado === 'roxo' ? [0x7a3ad8, 0x5a2aa8, 0xffffff, 0x2a2a34][k % 4] : [0xff5aa8, 0x111114, 0xff8ac8, 0xffffff][k % 4])); tCab.setColorAt(k, corC.set([0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0, 0x2a1a12][k % 5])); tLuz.setColorAt(k, corC.set(lado === 'roxo' ? 0xc8a8ff : 0xff9ad8)); });
  scene.add(tCorpo, tCab, tLuz);
  function atualizaTorcida(t, pulo, modo) {
    const b = L.beat(t), pulse = 0.5 + 0.5 * Math.abs(Math.sin(b * Math.PI));
    lugares.forEach(([x, y, z, li, r, i, lado], k) => {
      const ph = hash(k) * 6, j = pulo * Math.abs(Math.sin(b * Math.PI + (modo === 'onda' ? -(li < 2 ? x : z) * 0.15 : ph * 0.2)));
      dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.position.set(x, y + 0.38 + j, z); dm.updateMatrix(); tCorpo.setMatrixAt(k, dm.matrix);
      dm.position.set(x, y + 0.9 + j, z); dm.updateMatrix(); tCab.setMatrixAt(k, dm.matrix);
      const sw = 0.3 * Math.sin(b * Math.PI * 0.5 + ph); dm.position.set(x + 0.22 + sw * 0.3, y + 1.45 + j + 0.08 * pulse, z); dm.scale.setScalar(modo === 'celular' ? 0.7 : 1 + 0.35 * pulse); dm.updateMatrix(); tLuz.setMatrixAt(k, dm.matrix);
      if (modo === 'celular') tLuz.setColorAt(k, corC.setHex(0xf4f8ff)); else tLuz.setColorAt(k, corC.setHex(lado === 'roxo' ? 0xc8a8ff : 0xff9ad8));
    });
    tCorpo.instanceMatrix.needsUpdate = tCab.instanceMatrix.needsUpdate = tLuz.instanceMatrix.needsUpdate = true; tLuz.instanceColor.needsUpdate = true;
  }

  // ------------------------------------------------------------ torres de refletor
  for (const [x, z] of [[-30, -40], [30, -40], [-30, 40], [30, 40]]) {
    mesh(new THREE.CylinderGeometry(0.4, 0.6, 26, 8), std(0x4a4a58, { metalness: 0.5 }), x, 13, z, scene, false);
    const painel = mesh(new THREE.BoxGeometry(6, 3.2, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 2.2 }), x, 27, z, scene, false); painel.lookAt(0, 0, 0);
    brilho(0xfff4e0, 22, x * 0.98, 27, z * 0.98, 0.55);
  }
  // placas de LED rolando
  const ledTex = canvasTex(1024, 64, (g, w, h) => { g.fillStyle = '#0a0614'; g.fillRect(0, 0, w, h); g.font = '900 46px Anton, Impact, sans-serif'; g.textBaseline = 'middle'; for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#ff8ac8' : '#c8a8ff'; g.fillText('COPA DOS FANDOMS  •  FINAL  •  ', k * 256 - 10, h / 2 + 2); } }, [3, 1]);
  const ledM = new THREE.MeshStandardMaterial({ map: ledTex, emissive: 0xffffff, emissiveMap: ledTex, emissiveIntensity: 1.1 });
  for (const [x, z, w, r] of [[0, -32.5, 40, 0], [0, 32.5, 40, Math.PI], [-21.5, 0, 60, Math.PI / 2], [21.5, 0, 60, -Math.PI / 2]]) { const p = mesh(new THREE.BoxGeometry(w, 0.9, 0.12), ledM, x, 0.45, z, scene, false); p.rotation.y = r; }

  // ------------------------------------------------------------ telão (canvas redesenhado por cena)
  const telaTex = canvasTex(768, 432, () => {}); const tg = telaTex.userData.g;
  const telao = mesh(new THREE.PlaneGeometry(18, 10.1), new THREE.MeshBasicMaterial({ map: telaTex }), 0, 13, -41, scene, false);
  mesh(new THREE.BoxGeometry(19, 11, 0.6), std(0x14121c), 0, 13, -41.4, scene, false); mesh(new THREE.BoxGeometry(0.6, 8, 0.6), std(0x2a2a34), -6, 4, -41.4, scene, false); mesh(new THREE.BoxGeometry(0.6, 8, 0.6), std(0x2a2a34), 6, 4, -41.4, scene, false);
  const telaLuz = brilho(0xb8a0ff, 30, 0, 13, -40.6, 0.25);
  const F = 'Anton, Impact, sans-serif';
  function placar(g, a, b, sub) { const w = 768, h = 432; const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2a1060'); gr.addColorStop(1, '#5a1040'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `900 40px ${F}`; g.fillText('COPA DOS FANDOMS • FINAL', w / 2, 52); g.font = `900 120px ${F}`; g.fillStyle = '#c8a8ff'; g.fillText('ARMY', w * 0.25, h / 2); g.fillStyle = '#ff8ac8'; g.fillText('BLINK', w * 0.75, h / 2); g.fillStyle = '#fff'; g.font = `900 110px ${F}`; g.fillText(`${a} × ${b}`, w / 2, h / 2 + 4); if (sub) { g.font = `700 36px monospace`; g.fillStyle = '#ffd23a'; g.fillText(sub, w / 2, h - 54); } }
  let telaChave = '';
  function desenhaTela(nome, t) {
    const g = tg, w = 768, h = 432; let chave = nome;
    if (nome === 'votacao' || nome === 'var') chave += Math.floor(t * 15);
    if (chave === telaChave) return; telaChave = chave;
    g.save(); g.clearRect(0, 0, w, h);
    if (nome === 'sorteio') {
      g.fillStyle = '#120a28'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#ffd23a'; g.font = `900 50px ${F}`; g.fillText('SORTEIO DOS GRUPOS', w / 2, 60);
      const gr = [['GRUPO A', ['ARMY', 'ONCE', 'STAY', 'MOA']], ['GRUPO B', ['BLINK', 'CARAT', 'ENGENE', 'MY']]];
      gr.forEach(([n, l], i) => { const x = w * (0.2 + 0.36 * i); g.fillStyle = i ? '#ff8ac8' : '#c8a8ff'; g.font = `900 44px ${F}`; g.fillText(n, x, 130); g.fillStyle = '#fff'; g.font = `900 52px ${F}`; l.forEach((f, k) => { const vis = clamp((t - 4.6 - k * 0.6 - i * 0.3) * 3); g.globalAlpha = vis; g.fillText(f, x, 200 + k * 58); g.globalAlpha = 1; }); });
    } else if (nome === 'var') {
      g.fillStyle = '#05050c'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `900 70px ${F}`; g.fillText('VAR', w / 2, 80); g.font = `700 34px monospace`; g.fillText('CHECANDO SINCRONIA DA DANÇA…', w / 2, 140);
      const p = Math.min(98, Math.floor(smooth(27.6, 30.6, t) * 98)); g.fillStyle = '#2a2a3a'; g.fillRect(100, 220, w - 200, 50); g.fillStyle = '#7dff8a'; g.fillRect(100, 220, (w - 200) * p / 100, 50); g.fillStyle = '#fff'; g.font = `900 64px ${F}`; g.fillText(`${p}%`, w / 2, 340); if (p >= 98) { g.fillStyle = '#7dff8a'; g.font = `900 46px ${F}`; g.fillText('GOL VALIDADO ✔', w / 2, 400); }
    } else if (nome === 'votacao') {
      g.fillStyle = '#0c0820'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#ffd23a'; g.font = `900 48px ${F}`; g.fillText('VOTAÇÃO AO VIVO', w / 2, 60);
      const u = smooth(L.EV.votos[0], L.EV.votos[1], t), va = Math.round(48.2e6 * u * (1 + 0.04 * Math.sin(t * 9))), vb = Math.round(47.9e6 * u * (1 + 0.04 * Math.cos(t * 8)));
      [['ARMY', va, '#b08aff'], ['BLINK', vb, '#ff7ab8']].forEach(([n, v, c], i) => { const y = 160 + i * 130; g.textAlign = 'left'; g.fillStyle = c; g.font = `900 52px ${F}`; g.fillText(n, 40, y + 30); g.fillStyle = '#22203a'; g.fillRect(240, y, 480, 56); g.fillStyle = c; g.fillRect(240, y, 480 * v / 52e6, 56); g.fillStyle = '#fff'; g.font = `700 30px monospace`; g.fillText(v.toLocaleString('pt-BR'), 250, y + 90); });
    } else {
      const sc = { gancho: [0, 0, 'HOJE • 20H'], torcida: [0, 0, 'ESTÁDIO LOTADO'], saida: [0, 0, '1º TEMPO'], drible: [0, 0, "1º TEMPO • 23'"], gol: t > L.EV.rede ? [1, 0, 'GOOOL!'] : [0, 0, "1º TEMPO • 31'"], cartao: [1, 0, "1º TEMPO • 44'"], intervalo: [1, 0, 'INTERVALO • SHOW'], penalti: [1, 1, 'PÊNALTIS'], taca: ['?', '?', 'CAMPEÃO: ???'], final: ['?', '?', 'QUEM GANHA?'] }[nome] || [0, 0, ''];
      placar(g, sc[0], sc[1], sc[2]);
    }
    g.restore(); telaTex.needsUpdate = true;
  }

  // ------------------------------------------------------------ VAR, palco do intervalo, taça
  const varG = new THREE.Group(); varG.position.set(22.2, 0, 0); scene.add(varG);
  mesh(new THREE.BoxGeometry(0.15, 1.3, 0.15), std(0x2a2a34), 0, 0.65, 0, varG); const varTela = mesh(new THREE.BoxGeometry(0.1, 0.8, 1.3), new THREE.MeshBasicMaterial({ map: telaTex }), -0.08, 1.55, 0, varG); varTela.rotation.y = 0;
  const palco = new THREE.Group(); scene.add(palco);
  mesh(new THREE.CylinderGeometry(5.5, 5.8, 0.6, 32), std(0x1a1a28, { metalness: 0.6, roughness: 0.25 }), 0, 0.3, 0, palco);
  const anel = mesh(new THREE.TorusGeometry(5.6, 0.08, 6, 64), new THREE.MeshStandardMaterial({ color: 0xd8b8ff, emissive: 0xc89aff, emissiveIntensity: 2 }), 0, 0.6, 0, palco); anel.rotation.x = Math.PI / 2;
  const arco = mesh(new THREE.TorusGeometry(6, 0.25, 8, 40, Math.PI), new THREE.MeshStandardMaterial({ color: 0xff8ac8, emissive: 0xff5aa8, emissiveIntensity: 1.6 }), 0, 0, -3.5, palco);
  const feixes = [0xc89aff, 0xff8ac8, 0x8ad8ff, 0xc89aff, 0xff8ac8, 0x8ad8ff].map((c, i) => { const g = new THREE.Group(); g.position.set(-5 + i * 2, 9, -3.5); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); cone.position.y = -4.5; g.add(cone); palco.add(g); return g; });
  const luzesPalco = [0xb070ff, 0xff70c0, 0x70c0ff].map((c, i) => { const l = new THREE.PointLight(c, 0, 22, 1.4); l.position.set(-4 + i * 4, 5, 2); palco.add(l); return l; });
  const ouro = new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 0.9, roughness: 0.22, flatShading: true });
  const taca = new THREE.Group(); scene.add(taca);
  mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.1, 8), std(0xf4f0fa), 0, 0.55, 0, taca);
  const perfilT = [[0.32, 0], [0.32, 0.08], [0.18, 0.14], [0.11, 0.3], [0.1, 0.55], [0.16, 0.65], [0.34, 0.8], [0.4, 1.02], [0.37, 1.1], [0.001, 1.1]].map(([r, y]) => new THREE.Vector2(r, y));
  mesh(new THREE.LatheGeometry(perfilT, 16), ouro, 0, 1.1, 0, taca);
  for (const sx of [-1, 1]) { const al = mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 14, Math.PI * 1.2), ouro, sx * 0.4, 2.0, 0, taca); al.rotation.z = sx > 0 ? -Math.PI * 0.6 : Math.PI * 1.6; }
  const estrela = mesh(new THREE.OctahedronGeometry(0.12, 0), ouro, 0, 2.32, 0, taca);
  const tacaBrilho = brilho(0xffd878, 3.5, 0, 1.9, 0, 0.5, taca);
  // confete e fogos
  const confM = new THREE.PointsMaterial({ size: 0.14, vertexColors: true, transparent: true, depthWrite: false });
  const NC = 1200, cPos = new Float32Array(NC * 3), cCol = new Float32Array(NC * 3);
  for (let i = 0; i < NC; i++) { corC.set([0xc8a8ff, 0xff8ac8, 0xffd23a, 0xffffff][i % 4]); cCol.set([corC.r, corC.g, corC.b], i * 3); }
  const cGeo = new THREE.BufferGeometry(); cGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3)); cGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  const confete = new THREE.Points(cGeo, confM); confete.frustumCulled = false; scene.add(confete);
  const NF = 6 * 110, fPos = new Float32Array(NF * 3), fCol = new Float32Array(NF * 3);
  for (let i = 0; i < NF; i++) { corC.set([0xc8a8ff, 0xff8ac8, 0xffd23a, 0x8ad8ff, 0xffffff, 0xd8b8ff][Math.floor(i / 110)]); fCol.set([corC.r, corC.g, corC.b], i * 3); }
  const fGeo = new THREE.BufferGeometry(); fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3)); fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  const fogos = new THREE.Points(fGeo, new THREE.PointsMaterial({ size: 0.5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fogos.frustumCulled = false; scene.add(fogos);
  const fogoLuz = new THREE.PointLight(0xe0c8ff, 0, 90, 1.1); fogoLuz.position.set(0, 30, -10); scene.add(fogoLuz);

  // ------------------------------------------------------------ atletas
  const A = fabricaAtleta(THREE);
  const PELES = [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0, 0xd8a878, 0x6a4028, 0xe0b088];
  const ESTILOS = ['franja', 'curto', 'volume', 'raspado', 'franja', 'curto', 'volume'];
  const army = [1, 4, 5, 7, 9, 10, 11].map((n, i) => A({ camisa: i === 0 ? 0x2ad8a8 : ROXO, camisa2: 0xffffff, calcao: 0xffffff, meiao: i === 0 ? 0x2ad8a8 : ROXO, num: n, nome: 'ARMY', estilo: ESTILOS[i], pele: PELES[i], cabelo: [0x1a1410, 0x2a1a12, 0x101010, 0x5a3a20][i % 4], goleiro: i === 0, barba: i === 4 }));
  const blink = [1, 2, 3, 6, 8, 10, 17].map((n, i) => A({ camisa: i === 0 ? 0xffd23a : ROSA, camisa2: 0x111114, calcao: 0x111114, meiao: i === 0 ? 0xffd23a : ROSA, num: n, nome: 'BLINK', estilo: ESTILOS[(i + 3) % 7], pele: PELES[(i + 2) % 7], cabelo: [0x101010, 0x3a2010, 0x1a1410][i % 3], goleiro: i === 0, barba: i === 5 }));
  const juiz = A({ camisa: 0x15151c, camisa2: 0xffd23a, calcao: 0x15151c, meiao: 0x15151c, num: '', nome: 'ÁRBITRO', estilo: 'raspado', pele: 0xd8a878, barba: true });
  [...army, ...blink, juiz].forEach((a) => scene.add(a.root));
  const cartao = mesh(new THREE.BoxGeometry(0.07, 0.1, 0.005), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0x6a5000 }), 0, 0, 0);
  const AR = { gk: army[0], p4: army[1], p5: army[2], p7: army[3], p9: army[4], p10: army[5], p11: army[6] }, BL = { gk: blink[0], p2: blink[1], p3: blink[2], p6: blink[3], p8: blink[4], p10: blink[5], p17: blink[6] };
  const por = (a, x, z, rot, p) => { a.root.visible = true; a.root.position.set(x, 0, z); a.root.rotation.set(0, rot, 0); a.pose(p); };
  const yawPara = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
  function escalacao(t, modo) {   // fila lado a lado (hino / fim)
    army.forEach((a, i) => por(a, -1.0 - i * 1.25, 3.2, 0, modo === 'danca' ? danca(t, i) : modo === 'comemora' ? comemora(t, i) : parado(t, i)));
    blink.forEach((a, i) => por(a, 1.0 + i * 1.25, 3.2, 0, modo === 'danca' ? danca(t, i) : modo === 'comemora' ? comemora(t, i + 9) : parado(t, i + 3)));
    por(juiz, 0, 1.2, 0, parado(t, 7));
  }

  function renderFrame(t) {
    const { nome, cam } = L.shot(t), b = L.beat(t);
    // reset de visibilidade
    palco.visible = nome === 'intervalo'; taca.visible = nome === 'taca' || nome === 'final'; cartao.visible = false; confete.visible = false; fogos.visible = false; fogoLuz.intensity = 0;
    luzesPalco.forEach((l) => (l.intensity = 0));
    ledTex.offset.x = (t * 0.08) % 1;
    // ---- bola
    const bb = L.bola(t); bola.position.set(...bb); bola.rotation.set(t * 8, t * 3, 0); bola.visible = !['gancho', 'sorteio', 'torcida', 'intervalo', 'votacao', 'taca', 'final', 'var'].includes(nome);
    // ---- rede (estufa no gol)
    gols.forEach((gl) => { const p = gl.fundoGeo.attributes.position.array; const d = nome === 'gol' && gl.s < 0 ? t - L.EV.rede : 99; const k = d > 0 && d < 1.2 ? Math.sin(Math.min(1, d * 4) * Math.PI / 2) * Math.exp(-d * 2.5) : 0; for (let i = 0; i < p.length; i += 3) { const dx = p[i] - 2.2, dy = p[i + 1] - 0.0; p[i + 2] = gl.base[i + 2] - 0.9 * k * Math.exp(-(dx * dx + dy * dy) * 0.4) * gl.s * -1 * -1; } gl.fundoGeo.attributes.position.needsUpdate = true; });
    // ---- torcida
    atualizaTorcida(t, ['gol', 'intervalo', 'taca', 'final', 'gancho'].includes(nome) ? 0.22 : nome === 'torcida' ? 0.16 : 0.06, nome === 'votacao' ? 'celular' : nome === 'torcida' ? 'onda' : '');
    // ---- telão
    desenhaTela(nome, t); telaLuz.material.opacity = 0.25 + 0.1 * Math.sin(t * 3);
    // ---- atletas por cena
    if (['gancho', 'sorteio', 'torcida', 'votacao'].includes(nome)) escalacao(t, 'parado');
    else if (nome === 'final') escalacao(t, 'danca');
    else if (nome === 'saida') {
      const corre = t > L.EV.apito + 0.3;
      const fA = [[0, 0, 27], [-8, 0, 12], [8, 0, 12], [-4.5, 0, -1.4], [5, 0, 4], [0.5, 0, 0.7], [-12, 0, 5]], fB = [[0, 0, -27], [-8, 0, -12], [8, 0, -12], [-4, 0, -7], [4, 0, -6], [1, 0, -4], [11, 0, -5]];
      army.forEach((a, i) => { const [x, , z] = fA[i]; const dz = corre && i ? -(t - L.EV.apito) * 0.8 : 0; por(a, x, z + dz, Math.PI, i === 5 ? (t > L.EV.passe - 0.4 && t < L.EV.passe + 0.5 ? chute(clamp((t - L.EV.passe + 0.4) / 0.9)) : parado(t, i)) : corre && i ? correr(t, i, 0.7) : parado(t, i)); });
      blink.forEach((a, i) => { const [x, , z] = fB[i]; const dz = corre && i ? (t - L.EV.apito) * 0.5 : 0; por(a, x, z + dz, 0, corre && i ? correr(t, i + 2, 0.6) : parado(t, i)); });
      por(juiz, 2.5, 3, -2.6, t > L.EV.apito - 0.3 && t < L.EV.apito + 0.6 ? { aRx: -1.4, eR: 2.2, head: -0.1 } : parado(t));
    } else if (nome === 'drible') {
      const u = (t - 17.9) / 4.7;
      por(AR.p7, bb[0] - 0.15, bb[2] + 0.55, Math.PI + 0.3 * Math.sin(u * 5), { ...correr(t, 0, 1.1), torsoY: 0.5 * Math.sin(t * 5) });
      const def = [[BL.p3, 0.32, -1.4], [BL.p6, 0.62, 1.3], [BL.p2, 0.85, -0.8]];
      def.forEach(([a, uu, lado]) => { const pb = L.bola(17.9 + uu * 4.7); const passou = u > uu + 0.05; const cai = clamp((u - uu - 0.05) * 6); a.root.visible = true; a.root.position.set(pb[0] + lado * (0.6 + 0.6 * cai), 0, pb[2] - 0.4); a.root.rotation.set(0, lado > 0 ? -0.6 : 0.6, 0); a.pose(passou ? { lL: -0.4, kL: 0.8, kR: 1.2, lR: -0.9, y: -0.55 * cai, torso: 0.4 * cai, aLz: 1.2, aRz: -1.2, hipZ: lado * 0.5 * cai } : correr(t, uu * 9, 0.8)); });
      [AR.p9, AR.p10, AR.p11].forEach((a, i) => por(a, bb[0] + (i - 1) * 5, bb[2] + 4 + i, Math.PI, correr(t, i * 2, 0.9)));
      [BL.p8, BL.p10, BL.p17].forEach((a, i) => por(a, bb[0] + (i - 1) * 6 + 2, bb[2] + 2.5, Math.PI, correr(t, i * 3 + 1, 0.9)));
      [AR.gk, AR.p4, AR.p5, BL.gk].forEach((a) => (a.root.visible = false)); por(juiz, bb[0] + 5, bb[2] + 6, Math.PI, correr(t, 4, 0.6));
    } else if (nome === 'gol') {
      [...army, ...blink].forEach((a) => (a.root.visible = false)); juiz.root.visible = false;
      if (t < L.EV.rede + 0.15) {
        por(AR.p7, -1.9, -18.0, Math.PI + 0.2, t > L.EV.chute - 0.4 ? chute(clamp((t - L.EV.chute + 0.4) / 0.9)) : correr(t, 0, 0.8));
        const mergulha = clamp((t - L.EV.chute - 0.15) / 0.45);
        por(BL.gk, -1.3 * mergulha, -29.4, 0, mergulha > 0 ? { y: 0.5 * Math.sin(mergulha * Math.PI) - 0.6 * mergulha, hipZ: 1.3 * mergulha, aLz: 2.4, aRz: -0.8, eL: 0.2, lLz: 0.4, kR: 0.5 } : { kL: 0.5, kR: 0.5, y: -0.12, aLz: 0.8, aRz: -0.8, eL: 0.5, eR: 0.5, torso: 0.2 });
        por(BL.p3, 1.2, -21.5, 0, correr(t, 1, 0.8)); por(BL.p6, -4.5, -22.5, 0.4, correr(t, 2, 0.8));
      } else {
        const corre = smooth(L.EV.rede, L.EV.comemora + 0.6, t), sinc = t > L.EV.comemora + 0.6;
        [AR.p7, AR.p9, AR.p10, AR.p11, AR.p4, AR.p5].forEach((a, i) => { const tx = 15.5 + (i % 3 - 1) * 1.3, tz = -24.5 + Math.floor(i / 3) * 1.4; a.root.visible = true; a.root.position.set(lerp(tx - 8, tx, corre), 0, lerp(tz + 4, tz, corre)); a.root.rotation.set(0, sinc ? yawPara(tx, tz, 11.5, -16) : yawPara(tx - 8, tz + 4, tx, tz), 0); a.pose(sinc ? danca(t, 0) : correr(t, i, 1)); });
      }
    } else if (nome === 'var') {
      escalacao(t, 'parado'); army.forEach((a) => (a.root.visible = false)); blink.forEach((a) => (a.root.visible = false));
      por(juiz, 21.2, 0.55, Math.PI / 2 - 0.25, { aRx: -0.3, aRz: -2.3, eR: 2.4, head: 0.05, headY: 0.15, aLx: -0.4, eL: 0.4 });
    } else if (nome === 'cartao') {
      blink.forEach((a, i) => { if (i === 0) { a.root.visible = false; return; } const x = -5 + i * 1.5, z = -2.5; por(a, x, z, 0, i === 4 ? { ...danca(t + 0.9, 0), headY: -0.5 } : danca(t, 0)); });
      army.forEach((a) => (a.root.visible = false));
      por(BL.p8, -0.4, 2.2, 0.5, { ...danca(t + 1.1, 2), headY: 0.6 });
      const levanta = smooth(L.EV.cartao - 0.3, L.EV.cartao, t);
      por(juiz, 1.0, 2.0, -0.9, { aRx: -0.3, aRz: -2.75 * levanta, eR: 0.1, aLz: 0.2, head: -0.05 });
      cartao.visible = levanta > 0.2; juiz.root.updateMatrixWorld(true); juiz.maoR.getWorldPosition(cartao.position); cartao.position.y += 0.1; cartao.rotation.set(0, -0.9, 0);
    } else if (nome === 'intervalo') {
      [...army, ...blink].forEach((a, i) => { const ang = (i / 14) * Math.PI * 2 + 0.2, r = i % 2 ? 3.2 : 4.4; por(a, Math.cos(ang) * r, Math.sin(ang) * r * 0.6 + 0.3, 0, { ...danca(t, 0), y: 0.6 + danca(t, 0).y }); });
      juiz.root.visible = false;
      feixes.forEach((f, i) => { f.rotation.z = 0.5 * Math.sin(t * 1.3 + i * 1.1); f.rotation.x = 0.3 + 0.25 * Math.sin(t * 0.9 + i); });
      luzesPalco.forEach((l, i) => (l.intensity = 40 * (0.4 + 0.6 * (Math.floor(b) % 3 === i ? 1 : 0.3))));
      fogos.visible = true; let fl = 0;
      L.EV.fogos.forEach((f0, j) => { const u = (t - f0) / 1.6, cx = (hash(j + 1) - 0.5) * 40, cy = 26 + hash(j + 2) * 10, cz = -30 - hash(j + 4) * 10; for (let i = 0; i < 110; i++) { const k = j * 110 + i; if (u < 0 || u > 1) { fPos[k * 3 + 1] = -99; continue; } const a = hash(i + j * 7) * Math.PI * 2, e = Math.acos(2 * hash(i + 3 + j) - 1), r = 9 * Math.sqrt(u); fPos[k * 3] = cx + Math.sin(e) * Math.cos(a) * r; fPos[k * 3 + 1] = cy + Math.cos(e) * r - 4 * u * u; fPos[k * 3 + 2] = cz + Math.sin(e) * Math.sin(a) * r; } if (u > 0 && u < 0.3) fl = Math.max(fl, 1 - u / 0.3); });
      fGeo.attributes.position.needsUpdate = true; fogoLuz.intensity = 3000 * fl;
    } else if (nome === 'penalti') {
      [...army, ...blink].forEach((a) => (a.root.visible = false)); juiz.root.visible = false;
      const corre = clamp((t - (L.EV.cobra - 0.9)) / 0.9);
      por(BL.p10, lerp(-1.2, -0.25, corre), 0, lerp(GOL_Z(10.6), GOL_Z(9.35), corre), Math.PI + 0.2, t > L.EV.cobra - 0.35 ? chute(clamp((t - L.EV.cobra + 0.35) / 0.8)) : corre > 0 ? correr(t, 0, 0.8) : parado(t));
      const mergulha = clamp((t - L.EV.cobra - 0.1) / 0.5);
      por(AR.gk, -1.6 * mergulha, GOL_Z(0.4), 0, mergulha > 0 ? { y: 0.45 * Math.sin(mergulha * Math.PI) - 0.6 * mergulha, hipZ: 1.3 * mergulha, aLz: 2.5, aRz: -0.7, eL: 0.2, lLz: 0.4, kR: 0.5 } : { kL: 0.5, kR: 0.5, y: -0.12, aLz: 0.9, aRz: -0.9, eL: 0.5, eR: 0.5, torso: 0.2, dx: 0.15 * Math.sin(t * 5) });
      [AR.p7, AR.p9, BL.p3, BL.p6, AR.p10, BL.p8].forEach((a, i) => por(a, -6 + i * 2.4, GOL_Z(17 + (i % 2)), Math.PI, { aLx: -2.9, aRx: -2.9, eL: 1.9, eR: 1.9, aLz: 0.5, aRz: -0.5, head: t > L.EV.linha ? -0.3 : 0.15 }));
    } else if (nome === 'taca') {
      [...army, ...blink].forEach((a, i) => { const ang = (i / 14) * Math.PI * 2, r = 3.2 + (i % 2) * 0.9; por(a, Math.cos(ang) * r, Math.sin(ang) * r, yawPara(Math.cos(ang) * r, Math.sin(ang) * r, 0, 0), t > L.EV.taca + 0.6 ? comemora(t, i) : parado(t, i)); });
      juiz.root.visible = false;
      confete.visible = true; for (let i = 0; i < NC; i++) { const alt = 14, fall = ((t - L.EV.taca) * (1 + 0.6 * hash(i + 2)) + hash(i + 5) * alt) % alt; cPos[i * 3] = (hash(i) - 0.5) * 16 + 0.4 * Math.sin(t * 2 + i); cPos[i * 3 + 1] = alt - fall; cPos[i * 3 + 2] = (hash(i + 7) - 0.5) * 16; } cGeo.attributes.position.needsUpdate = true;
      tacaBrilho.material.opacity = 0.4 + 0.2 * Math.sin(t * 4); taca.rotation.y = t * 0.3;
    }
    if (nome === 'final') { taca.position.set(0, 0, 0.8); taca.scale.setScalar(0.8); confete.visible = true; for (let i = 0; i < NC; i++) { const alt = 12, fall = ((t - 55) * (1 + 0.6 * hash(i + 2)) + hash(i + 5) * alt) % alt; cPos[i * 3] = (hash(i) - 0.5) * 22; cPos[i * 3 + 1] = alt - fall; cPos[i * 3 + 2] = (hash(i + 7) - 0.5) * 10; } cGeo.attributes.position.needsUpdate = true; }
    else { taca.position.set(0, 0, 0); taca.scale.setScalar(1); }
    // ---- câmera e luzes que seguem a ação
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const foco = new THREE.Vector3(cam[1][0], 0, cam[1][2]);
    if (Math.abs(cam[1][2]) > 36 || Math.abs(cam[1][0]) > 30) foco.set(cam[0][0] * 0.5, 0, cam[0][2] * 0.5);
    sol.target.position.copy(foco); sol.position.set(foco.x + 16, 34, foco.z + 20);
    rim.target.position.copy(foco); rim.position.set(foco.x - 14, 18, foco.z - 24);
    renderer.render(scene, camera);
    return { canvas: glCanvas, info: { nome, noite: true } };
  }
  const GOL_Z = (d) => L.GOL_Z + d;
  return { renderFrame };
}
