// ============================================================================
//  Cena 3D do Short "E se os fandoms de K-pop jogassem contra os fãs da Billie Eilish?" (Projeto E se? #029)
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

// ambiente de estúdio gerado por código (reflexos e luz de preenchimento suaves) — sem arquivos externos
function ambiente(THREE, renderer, cores) {
  const env = new THREE.Scene(); env.background = new THREE.Color(cores[0]);
  const painel = (c, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  painel(cores[1], 8, 3, 0, 7, 3); painel(cores[2], 5, 5, -7, 2, 1); painel(cores[3], 5, 5, 7, 2, -2); painel(0x101014, 30, 30, 0, -6, 0);
  const pm = new THREE.PMREMGenerator(renderer); const tex = pm.fromScene(env, 0.04).texture; pm.dispose(); return tex;
}

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = width, H = height;
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(Math.round(W * quality), Math.round(H * quality), false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  const ENV = ambiente(THREE, renderer, [0x1a1830, 0xffffff, 0xc8b8ff, 0xd8ffe0]);
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 600);
  const scene = new THREE.Scene(); scene.environment = ENV;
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
  const sol = new THREE.DirectionalLight(0xfff6e8, 2.6); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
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
  const tCorpo = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.38, 4, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), NT), tCab = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), NT), tLuz = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), NT);
  lugares.forEach(([x, y, z, li, r, i], k) => { const lado = (li === 0 || li === 2) ? (hash(k) < 0.85 ? 'roxo' : 'rosa') : (hash(k) < 0.85 ? 'rosa' : 'roxo'); lugares[k].push(lado); tCorpo.setColorAt(k, corC.set(lado === 'roxo' ? [0xb89aff, 0xff8ac8, 0xffffff, 0x7a3ad8][k % 4] : [0x26262c, 0x1a1a1e, 0x3a4a30, 0x9aff3a][k % 4])); tCab.setColorAt(k, corC.set([0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0, 0x2a1a12][k % 5])); tLuz.setColorAt(k, corC.set(lado === 'roxo' ? (k % 2 ? 0xc8a8ff : 0xff9ad8) : 0xeaffd8)); });
  scene.add(tCorpo, tCab, tLuz);
  function atualizaTorcida(t, pulo, modo) {
    const b = L.beat(t), pulse = 0.5 + 0.5 * Math.abs(Math.sin(b * Math.PI));
    lugares.forEach(([x, y, z, li, r, i, lado], k) => {
      const ph = hash(k) * 6, j = (lado === 'roxo' ? 1 : 0.3) * pulo * Math.abs(Math.sin(b * Math.PI + (modo === 'onda' ? -(li < 2 ? x : z) * 0.15 : ph * 0.2)));
      dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.position.set(x, y + 0.38 + j, z); dm.updateMatrix(); tCorpo.setMatrixAt(k, dm.matrix);
      dm.position.set(x, y + 0.9 + j, z); dm.updateMatrix(); tCab.setMatrixAt(k, dm.matrix);
      const sw = 0.3 * Math.sin(b * Math.PI * 0.5 + ph); dm.position.set(x + 0.22 + sw * 0.3, y + 1.45 + j + 0.08 * pulse, z); dm.scale.setScalar(lado === 'roxo' ? 1 + 0.35 * pulse : 0.62); dm.updateMatrix(); tLuz.setMatrixAt(k, dm.matrix);
    });
    tCorpo.instanceMatrix.needsUpdate = tCab.instanceMatrix.needsUpdate = tLuz.instanceMatrix.needsUpdate = true;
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
  function placar(g, a, b, sub) { const w = 768, h = 432; const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2a1060'); gr.addColorStop(1, '#5a1040'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `900 40px ${F}`; g.fillText('AMISTOSO DOS FANDOMS', w / 2, 52); g.font = `900 92px ${F}`; g.fillStyle = '#d8c8ff'; g.fillText('K-POP', w * 0.18, h / 2); g.fillStyle = '#9aff3a'; g.fillText('CHILL', w * 0.82, h / 2); g.fillStyle = '#fff'; g.font = `900 110px ${F}`; g.font = `900 96px ${F}`; g.fillText(`${a} × ${b}`, w / 2, h / 2 + 4); if (sub) { g.font = `700 36px monospace`; g.fillStyle = '#ffd23a'; g.fillText(sub, w / 2, h - 54); } }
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
      const sc = { gancho: [0, 0, 'HOJE • 20H'], perfil: [0, 0, 'ESCALAÇÕES'], aquece: [0, 0, 'AQUECIMENTO'], saida: [0, 0, '1º TEMPO'], posse: [0, 0, 'POSSE DE BOLA: 92% × 8%'], roubo: [0, 0, "1º TEMPO • 30'"], gol: t > L.EV.rede ? [0, 1, 'GOL… ANDANDO'] : [0, 0, "1º TEMPO • 31'"], comemora: [0, 1, 'COMEMORAÇÃO: 👍'], empate: t > L.EV.rede2 ? [1, 1, 'BICICLETA SINCRONIZADA!'] : [0, 1, "2º TEMPO • 70'"], torcida: [1, 1, "2º TEMPO • 80'"], ultimo: [1, 1, "90+5'"], apito: [1, 1, 'FIM DE JOGO'], final: [1, 1, 'QUEM GANHA?'] }[nome] || [0, 0, ''];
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
  const army = [1, 4, 5, 7, 9, 10, 11].map((n, i) => A({ camisa: i === 0 ? 0x5ad8ff : 0xb89aff, camisa2: 0xffffff, calcao: 0xffffff, meiao: i === 0 ? 0x5ad8ff : 0xff8ac8, num: n, nome: 'K-POP', estilo: ESTILOS[i], pele: PELES[i], cabelo: [0xd8c8ff, 0x1a1410, 0xff9ac8, 0x101010, 0xf0e0a0][i % 5], goleiro: i === 0, barba: false }));
  const blink = [1, 2, 3, 6, 8, 10, 17].map((n, i) => A({ moletom: true, camisa: i === 0 ? 0x3a3a46 : 0x2a2a32, camisa2: 0x9aff3a, calcao: 0x1e1e24, meiao: 0x1e1e24, meiaBaixa: true, chuteira: 0xf0f0f0, num: n, estampa: i % 2 ? 'pingo' : 'CHILL', estilo: ['longo', 'curto', 'longo', 'volume', 'longo', 'raspado', 'curto'][i], raiz: i % 3 === 0 ? 0x9aff3a : null, pele: PELES[(i + 2) % 7], cabelo: [0x0e0e10, 0x3a2010, 0x1a1410][i % 3], goleiro: i === 0, barba: i === 5 }));
  const juiz = A({ camisa: 0xffd23a, camisa2: 0x15151c, calcao: 0x15151c, meiao: 0x15151c, num: '', nome: 'ÁRBITRO', estilo: 'raspado', pele: 0xd8a878, barba: true });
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
    palco.visible = false; taca.visible = false; cartao.visible = false; confete.visible = false; fogos.visible = false; fogoLuz.intensity = 0;
    luzesPalco.forEach((l) => (l.intensity = 0));
    ledTex.offset.x = (t * 0.08) % 1;
    // ---- bola
    const bb = L.bola(t); bola.position.set(...bb); bola.rotation.set(t * 8, t * 3, 0); bola.visible = !['gancho', 'perfil', 'aquece', 'torcida', 'apito', 'final'].includes(nome);
    // ---- rede (estufa no gol)
    gols.forEach((gl) => { const p = gl.fundoGeo.attributes.position.array; const [d, x0, fz] = nome === 'gol' && gl.s < 0 ? [t - L.EV.rede, 0.6, 0.5] : nome === 'empate' && gl.s > 0 ? [t - L.EV.rede2, 1.8, 1.0] : [99, 0, 0]; const k = d > 0 && d < 1.4 ? Math.sin(Math.min(1, d * 4) * Math.PI / 2) * Math.exp(-d * 2.2) * fz : 0; for (let i = 0; i < p.length; i += 3) { const dx = p[i] - x0 * gl.s * -1, dy = p[i + 1] + 0.3; p[i + 2] = gl.base[i + 2] + 0.9 * k * Math.exp(-(dx * dx + dy * dy) * 0.4); } gl.fundoGeo.attributes.position.needsUpdate = true; });
    // ---- torcida
    atualizaTorcida(t, ['gol', 'empate', 'apito', 'final', 'gancho', 'torcida'].includes(nome) ? 0.2 : 0.07, nome === 'torcida' ? 'onda' : '');
    // ---- telão
    desenhaTela(nome, t); telaLuz.material.opacity = 0.25 + 0.1 * Math.sin(t * 3);
    // ---- atletas por cena
    const K = army, C = blink;
    const largado = (t, i) => ({ torso: 0.22, head: 0.18 + 0.05 * Math.sin(t + i), headY: 0.3 * Math.sin(t * 0.4 + i), aLx: -0.15, aRx: -0.15, aLz: 0.05, aRz: -0.05, eL: 0.7, eR: 0.7, hipZ: 0.06, lRz: 0.12, kL: 0.15 });
    const deitado = { hipX: -1.5, y: -0.82, lL: 0.1, lR: 0.25, kR: 0.4, aLz: 2.6, aRz: -2.6, eL: 1.2, eR: 1.2, head: 0.3 };
    const sentadoP = { lL: -1.5, lR: -1.4, kL: 1.5, kR: 1.6, y: -0.5, aLx: 0.4, aRx: 0.4, eL: 0.2, eR: 0.2, torso: -0.15 };
    const linhaTimes = (t, kModo, cModo) => {
      K.forEach((a, i) => por(a, -1.2 - i * 1.25, 3.2, 0, kModo === 'danca' ? danca(t, 0) : parado(t, 0)));
      C.forEach((a, i) => { const p = cModo === 'deitado' ? (i % 3 === 0 ? sentadoP : deitado) : cModo === 'misto' ? (i === 3 ? sentadoP : largado(t, i)) : largado(t, i); por(a, 1.2 + i * 1.25, 3.2 + (cModo === 'deitado' ? 0.3 * (i % 2) : 0.15 * hash(i)), cModo === 'deitado' ? 0.6 * hash(i + 3) - 0.3 : 0.25 * Math.sin(i * 2.3), p); });
      por(juiz, 0, 1.0, 0, parado(t, 7));
    };
    if (nome === 'gancho' || nome === 'perfil') linhaTimes(t, 'parado', 'misto');
    else if (nome === 'aquece') linhaTimes(t, 'danca', 'deitado');
    else if (nome === 'saida' || nome === 'posse') {
      const i = bb[3] | 0;
      K.forEach((a, n) => { if (n === 0) { por(a, 0, 0, 27, parado(t)); return; } const alvo = L.PASSES[(i + 1 + (n - 1) % 5) % L.PASSES.length]; const tem = (n - 1) % 5 === 0; const x = tem ? bb[0] - 0.2 : alvo[0] + 1.2 * Math.sin(t + n), z = tem ? bb[2] + 0.5 : alvo[1] + 0.8; por(a, x, z, Math.PI + 0.2 * Math.sin(t * 2 + n), tem ? correr(t, n, 0.7) : danca(t, 0, 0.45)); });
      const fila = [[6, -6], [-7, -9], [5, -13], [-6, -17], [8, -19], [0, -26]];
      C.forEach((a, n) => { if (n === 0) { por(a, 0, 0, -29, largado(t, 0)); return; } const [x, z] = fila[n - 1]; por(a, x + 0.3 * Math.sin(t * 0.5 + n), z + (t - 13.4) * 0.15, Math.PI * 0.95, andar(t * 0.6, n)); });
      por(juiz, bb[0] + 4, bb[2] + 3, Math.PI * 0.8, andar(t, 3));
    } else if (nome === 'roubo') {
      const pega = t > L.EV.rouba;
      K.forEach((a, n) => { if (n === 0) { a.root.visible = false; return; } const ang = (n / 6) * Math.PI * 2; por(a, 2.5 + Math.cos(ang) * 2.4, -15.2 + Math.sin(ang) * 1.6, Math.PI + 0.3, danca(t, 0)); });
      C.forEach((a, n) => (a.root.visible = false));
      const u = smooth(22.6, L.EV.rouba, t);
      por(C[4], pega ? bb[0] + 0.25 : lerp(6.5, 2.3, u), pega ? bb[2] + 0.5 : lerp(-12.5, -15.6, u), pega ? Math.PI : yawPara(6.5, -12.5, 2, -16), andar(t * 0.7, 1));
      juiz.root.visible = false;
    } else if (nome === 'gol') {
      [...K, ...C].forEach((a) => (a.root.visible = false)); juiz.root.visible = false;
      por(C[4], 1.25, -21.4, Math.PI, t > L.EV.chip - 0.3 && t < L.EV.chip + 0.6 ? { ...chute(clamp((t - L.EV.chip + 0.3) / 0.9)), lR: -0.6 * Math.sin(clamp((t - L.EV.chip + 0.3) / 0.9) * Math.PI) } : largado(t, 4));
      por(K[0], -1.2, -29.3, 0, { ...danca(t, 0), aLz: 2.5, aRz: -2.5 });
      por(K[1], -3.5, -25, Math.PI * 0.9, danca(t, 0)); por(K[2], -1.5, -26.5, Math.PI, danca(t, 0));
    } else if (nome === 'comemora') {
      [...K, ...C].forEach((a) => (a.root.visible = false)); juiz.root.visible = false;
      por(C[4], 0.4, -21.6, 0.3, { aRz: -0.4, aRx: -1.2, eR: 1.8, head: 0.05, torso: 0.1 });
      por(C[2], -1.8, -22.2, 0.6, deitado); por(C[5], 2.2, -22.6, -0.5, sentadoP);
      [K[1], K[2], K[3]].forEach((a, i) => por(a, -2.5 + i * 2.5, -25.5, 0.2 * (i - 1), { aLx: -2.9, aRx: -2.9, eL: 1.9, eR: 1.9, aLz: 0.5, aRz: -0.5, head: -0.1 }));
    } else if (nome === 'empate') {
      [...K, ...C].forEach((a) => (a.root.visible = false)); juiz.root.visible = false;
      por(K[3], -9.3, 21.7, 0.6, t > L.EV.cruza - 0.4 && t < L.EV.cruza + 0.5 ? chute(clamp((t - L.EV.cruza + 0.4) / 0.9)) : correr(t, 0, 0.6));
      const bk = clamp((t - (L.EV.bike - 0.35)) / 0.8);
      por(K[5], -0.3, 25.0, Math.PI, bk > 0 && bk < 1 ? { hipX: -2.6 * Math.sin(bk * Math.PI * 0.8), y: 0.9 * Math.sin(bk * Math.PI), lR: -2.2 * Math.sin(bk * Math.PI), lL: 0.6, kL: 0.8, aLz: 1.6, aRz: -1.6 } : bk >= 1 ? comemora(t, 1) : correr(t, 1, 0.7));
      [K[1], K[2], K[4]].forEach((a, i) => por(a, -4 + i * 3, 23 - i, Math.PI * 0.1, t > L.EV.rede2 ? comemora(t, i) : correr(t, i, 0.7)));
      por(C[0], 0.8 - 1.0 * smooth(L.EV.bike, L.EV.rede2, t), 29.4, Math.PI, largado(t, 0)); por(C[2], -2.5, 27.5, Math.PI * 0.9, largado(t, 2)); por(C[6], 3, 26.5, Math.PI * 1.1, andar(t * 0.5, 2));
    } else if (nome === 'torcida') { linhaTimes(t, 'danca', 'misto'); }
    else if (nome === 'ultimo') {
      [...K, ...C].forEach((a) => (a.root.visible = false)); juiz.root.visible = false;
      por(K[6], -0.25, 17.4, 0, t > L.EV.chute3 - 0.35 && t < L.EV.chute3 + 0.6 ? chute(clamp((t - L.EV.chute3 + 0.35) / 0.9)) : correr(t, 2, 0.7));
      const pega = smooth(L.EV.defesa - 0.25, L.EV.defesa, t);
      por(C[0], 0.2, 29.1, Math.PI, { ...sentadoP, aLx: -1.4 * pega - 0.2, aRx: -1.4 * pega - 0.2, eL: 0.3, eR: 0.3, head: -0.1 + 0.2 * Math.sin(t * 2) * (1 - pega) });
      [C[2], C[3]].forEach((a, i) => por(a, -4.5 + i * 9, 26.8, Math.PI, largado(t, i)));
    } else if (nome === 'apito') {
      const tr = t > L.EV.troca;
      K.forEach((a, n) => por(a, -1.0 - n * 0.9, 1.2, Math.PI / 2, tr ? comemora(t, n) : { aRx: -1.3, eR: 0.3, aRz: -0.1 }));
      C.forEach((a, n) => por(a, -1.0 - n * 0.9, 2.2, -Math.PI / 2, tr ? { ...largado(t, n), aRz: -2.4, eR: 0.3 } : { aRx: -1.3, eR: 0.3, aRz: -0.1 }));
      juiz.root.visible = false;
      K.forEach((a, n) => { a.mats.camisa.color.setHex(tr && n % 2 ? 0x2a2a32 : 0xffffff); });
      confete.visible = t > L.EV.troca; if (confete.visible) { for (let i = 0; i < NC; i++) { const alt = 12, fall = ((t - L.EV.troca) * (1 + 0.6 * hash(i + 2)) + hash(i + 5) * alt) % alt; cPos[i * 3] = (hash(i) - 0.5) * 16 - 3; cPos[i * 3 + 1] = alt - fall; cPos[i * 3 + 2] = (hash(i + 7) - 0.5) * 10; } cGeo.attributes.position.needsUpdate = true; }
    } else if (nome === 'final') { linhaTimes(t, 'danca', 'misto'); C.forEach((a, n) => a.pose({ ...danca(t, 0, 0.35), torso: 0.15 })); }
    if (nome !== 'apito') K.forEach((a) => a.mats.camisa.color.setHex(0xffffff));
    taca.visible = false; palco.visible = false;
    // ---- câmera e luzes que seguem a ação
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const foco = new THREE.Vector3(cam[1][0], 0, cam[1][2]);
    if (Math.abs(cam[1][2]) > 36 || Math.abs(cam[1][0]) > 30) foco.set(cam[0][0] * 0.5, 0, cam[0][2] * 0.5);
    const ladoCam = Math.sign(cam[0][2] - cam[1][2]) || 1; sol.target.position.copy(foco); sol.position.set(foco.x + 16, 34, foco.z + 20 * ladoCam);
    rim.target.position.copy(foco); rim.position.set(foco.x - 14, 18, foco.z - 24 * ladoCam);
    renderer.render(scene, camera);
    return { canvas: glCanvas, info: { nome, noite: true } };
  }
  const GOL_Z = (d) => L.GOL_Z + d;
  return { renderFrame };
}
