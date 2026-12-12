// ============================================================================
//  Cena 3D do Short "E se os fãs de K-pop competissem com os fãs da Billie Eilish?" (Projeto E se? #030)
//  Estúdio de game show genérico: chão espelhado com grade de LED, telão com placar, colunas de LED,
//  treliça com refletores coloridos, pódios iluminados (roxo × verde), plateia dos dois lados.
//  Provas: grito (decibelímetro), silêncio (estátua), coreografia (piso de LED), choro (luz azul),
//  luz (lightstick × celular), fila (barracas). Atletas v2 de alta resolução.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { fabricaAtleta, parado, andar, comemora, danca } from './atleta.js';

const { clamp, smooth, lerp } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw && draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.userData = { g: c.getContext('2d') };
  if (rep) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); } return tx;
}
function ambiente(THREE, renderer) {
  const env = new THREE.Scene(); env.background = new THREE.Color(0x14121e);
  const painel = (c, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  painel(0xffffff, 10, 3, 0, 7, 2); painel(0xc8a8ff, 5, 6, -7, 2, 0); painel(0xb8ffc8, 5, 6, 7, 2, 0); painel(0xffd8f0, 8, 3, 0, 3, -8); painel(0x08080c, 30, 30, 0, -6, 0);
  const pm = new THREE.PMREMGenerator(renderer); const tex = pm.fromScene(env, 0.035).texture; pm.dispose(); return tex;
}
const ROXO = 0xb07aff, VERDE = 0x9aff3a, PELES = [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0, 0xd8a878, 0x6a4028];

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = width, H = height;
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(Math.round(W * quality), Math.round(H * quality), false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const ENV = ambiente(THREE, renderer);
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 200);
  const scene = new THREE.Scene(); scene.environment = ENV; scene.background = new THREE.Color(0x07060c); scene.fog = new THREE.FogExp2(0x0a0812, 0.025);
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.1, ...o });
  const neon = (c, i = 1.6) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };
  const dm = new THREE.Object3D(), corC = new THREE.Color();

  const hemi = new THREE.HemisphereLight(0xc8c0ff, 0x1a1420, 0.55); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4ff, 2.0); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 }); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xffffff, 1.4); scene.add(rim, rim.target);
  const luzK = new THREE.PointLight(0xd8b8ff, 14, 12, 1.4); luzK.position.set(L.KX, 4, 2.5); scene.add(luzK);
  const luzB = new THREE.PointLight(0xd8ffc8, 10, 12, 1.4); luzB.position.set(L.BX, 4, 2.5); scene.add(luzB);

  // ------------------------------------------------------------ chão espelhado com grade de LED
  const grade = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 3; for (let i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); } }, [6, 6]);
  const chaoM = new THREE.MeshStandardMaterial({ color: 0x0c0a14, roughness: 0.16, metalness: 0.45, emissive: 0x6a4ab8, emissiveMap: grade, emissiveIntensity: 0.35 });
  mesh(new THREE.PlaneGeometry(40, 40), chaoM, 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  // pódios
  const podio = (x, cor) => { const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g); mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.32, 64), liso(0x16141e, { roughness: 0.25, metalness: 0.5 }), 0, 0.16, 0, g); const an = mesh(new THREE.TorusGeometry(1.5, 0.04, 10, 96), neon(cor, 2.2), 0, 0.32, 0, g, false); an.rotation.x = Math.PI / 2; const an2 = mesh(new THREE.TorusGeometry(1.57, 0.028, 8, 96), neon(cor, 1.4), 0, 0.04, 0, g, false); an2.rotation.x = Math.PI / 2; return g; };
  podio(L.KX, ROXO); podio(L.BX, VERDE);
  mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.18, 48), liso(0x16141e, { roughness: 0.25, metalness: 0.5 }), 0, 0.09, 1.6);
  const anelH = mesh(new THREE.TorusGeometry(0.75, 0.03, 8, 64), neon(0xffd23a, 2), 0, 0.19, 1.6, scene, false); anelH.rotation.x = Math.PI / 2;
  // telão com placar
  const telaTex = canvasTex(1280, 560); const tg = telaTex.userData.g;
  mesh(new THREE.BoxGeometry(17, 7.6, 0.4), liso(0x0e0c14, { roughness: 0.3, metalness: 0.6 }), 0, 4.6, -9.3, scene, false);
  mesh(new THREE.PlaneGeometry(16.2, 7.1), new THREE.MeshBasicMaterial({ map: telaTex }), 0, 4.6, -9.08, scene, false);
  const telaLuz = brilho(0xc8a8ff, 26, 0, 4.6, -8.6, 0.18);
  // colunas de LED
  const colunas = [-8, -6.2, 6.2, 8].map((x, i) => { const m = neon(i < 2 ? ROXO : VERDE, 1.4); mesh(new THREE.BoxGeometry(0.5, 7, 0.5), m, x, 3.5, -8.4, scene, false); return m; });
  for (const x of [-9.5, 9.5]) for (let k = 0; k < 6; k++) { const m = mesh(new THREE.BoxGeometry(0.06, 0.06, 6), neon(x < 0 ? ROXO : VERDE, 1.2), x, 0.6 + k * 1.1, -4, scene, false); }
  // treliça + refletores
  const trelM = liso(0x3a3a48, { metalness: 0.7, roughness: 0.35 });
  for (const z of [-5, 3]) mesh(new THREE.BoxGeometry(20, 0.25, 0.25), trelM, 0, 8.2, z, scene, false);
  const cabecas = Array.from({ length: 10 }, (_, i) => { const g = new THREE.Group(); g.position.set(-8.5 + i * 1.9, 7.9, i % 2 ? 3 : -5); scene.add(g); mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.35, 16), liso(0x1a1a22, { metalness: 0.6 }), 0, 0, 0, g, false); const m = new THREE.MeshBasicMaterial({ color: i < 5 ? ROXO : VERDE, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 8.5, 28, 1, true), m); cone.position.y = -4.3; g.add(cone); return { g, m }; });
  // plateia (arquibancadas laterais)
  const arqM = liso(0x14121c, { roughness: 0.6 });
  const lugares = [];
  for (const sx of [-1, 1]) for (let r = 0; r < 7; r++) { const x = sx * (11 + r * 0.9), y = 0.3 + r * 0.55; mesh(new THREE.BoxGeometry(0.9, 0.55, 18), arqM, x, y, -1, scene, false); for (let i = 0; i < 24; i++) lugares.push([x, y + 0.28, -9.5 + i * 0.72 + (r % 2) * 0.3, sx]); }
  const NP = lugares.length;
  const pC = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.36, 4, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), NP);
  const pH = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), NP);
  const pL = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), NP);
  lugares.forEach(([x, y, z, sx], k) => { pC.setColorAt(k, corC.set(sx < 0 ? [0xb89aff, 0xff8ac8, 0xffffff, 0x7a3ad8][k % 4] : [0x1e1e24, 0x2a2a32, 0x3a4a30, 0x9aff3a][k % 4])); pH.setColorAt(k, corC.set(PELES[k % 6])); pL.setColorAt(k, corC.set(sx < 0 ? (k % 2 ? 0xc8a8ff : 0xff9ad8) : 0xeaffd8)); });
  scene.add(pC, pH, pL);
  function plateia(t, pulo) { const b = L.beat(t), pulse = 0.5 + 0.5 * Math.abs(Math.sin(b * Math.PI)); lugares.forEach(([x, y, z, sx], k) => { const j = (sx < 0 ? 1 : 0.35) * pulo * Math.abs(Math.sin(b * Math.PI + hash(k) * 6)); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.position.set(x, y + 0.38 + j, z); dm.updateMatrix(); pC.setMatrixAt(k, dm.matrix); dm.position.set(x, y + 0.92 + j, z); dm.updateMatrix(); pH.setMatrixAt(k, dm.matrix); dm.position.set(x - sx * 0.2, y + 1.4 + j + (sx < 0 ? 0.08 * pulse : 0), z); dm.scale.setScalar(sx < 0 ? 1 + 0.3 * pulse : 0.6); dm.updateMatrix(); pL.setMatrixAt(k, dm.matrix); }); pC.instanceMatrix.needsUpdate = pH.instanceMatrix.needsUpdate = pL.instanceMatrix.needsUpdate = true; }

  // ------------------------------------------------------------ props das provas
  // decibelímetros
  const medidores = [L.KX, L.BX].map((x, i) => { const segs = Array.from({ length: 20 }, (_, s) => { const c = s < 12 ? 0x5aff8a : s < 16 ? 0xffd23a : 0xff3a5a; const m = new THREE.MeshStandardMaterial({ color: 0x222228, emissive: c, emissiveIntensity: 0, roughness: 0.4 }); mesh(new THREE.BoxGeometry(1.6, 0.2, 0.18), m, x, 0.5 + s * 0.24, -2.1, scene, false); return m; }); const base = mesh(new THREE.BoxGeometry(1.8, 5.2, 0.12), liso(0x14141a, { metalness: 0.5 }), x, 2.8, -2.22, scene, false); return { segs, base }; });
  // piso de LED da coreografia
  const tiles = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const m = new THREE.MeshStandardMaterial({ color: 0x101018, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.3 }); const tl = mesh(new THREE.BoxGeometry(0.95, 0.04, 0.95), m, -3.6 + i * 1.03, 0.02, 1.9 + j * 1.03, scene, false); tiles.push({ m, i, j, tl }); }
  // barracas da fila
  const barracas = [[-1.4, 0xb07aff], [1.4, 0x2a3a2a]].map(([x, c]) => { const g = new THREE.Group(); g.position.set(x, 0, 1.5); scene.add(g); const tenda = mesh(new THREE.ConeGeometry(1.0, 1.4, 4, 1, true), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.7, sheen: 0.5, side: THREE.DoubleSide }), 0, 0.7, 0, g); tenda.rotation.y = Math.PI / 4; mesh(new THREE.BoxGeometry(0.9, 0.14, 1.9), liso(0x3a3a48), 0, 0.07, 0.9, g); return g; });
  const malas = [0, 1].map((k) => mesh(new THREE.BoxGeometry(0.35, 0.5, 0.2), liso([0xff8ac8, 0x5ad8ff][k], { roughness: 0.35 }), 0, 0, 0));
  // confete
  const NC = 1200, cPos = new Float32Array(NC * 3), cCol = new Float32Array(NC * 3);
  for (let i = 0; i < NC; i++) { corC.set([0xc8a8ff, 0x9aff3a, 0xff8ac8, 0xffffff, 0xffd23a][i % 5]); cCol.set([corC.r, corC.g, corC.b], i * 3); }
  const cGeo = new THREE.BufferGeometry(); cGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3)); cGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  const confete = new THREE.Points(cGeo, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, depthWrite: false })); confete.frustumCulled = false; scene.add(confete);
  const lagrimas = Array.from({ length: 12 }, () => brilho(0x9ad8ff, 0.055, 0, -9, 0, 0.9));

  // ------------------------------------------------------------ personagens
  const A = fabricaAtleta(THREE);
  const kCfg = [[0xb89aff, 0xffffff, 'franja', 0xd8c8ff], [0xff8ac8, 0xffffff, 'longo', 0x2a1a12], [0x5ad8ff, 0x2a2a34, 'volume', 0x101010]];
  const bCfg = [['longo', 0x0e0e10, VERDE], ['curto', 0x3a2010, null], ['longo', 0x5a3a20, null]];
  const fansK = kCfg.map(([c, c2, est, cab], i) => A({ casual: true, camisa: c, camisa2: c2, estampa: '♡', calcao: [0x2a3a6a, 0xd8c8ff, 0x1a1a24][i], meiao: 0xffffff, meiaBaixa: true, chuteira: 0xf4f4f4, num: '', estilo: est, cabelo: cab, pele: PELES[i], olhos: 0x2a1a10 }));
  const fansB = bCfg.map(([est, cab, raiz], i) => A({ moletom: true, camisa: [0x1e1e24, 0x2a2a32, 0x24302a][i], camisa2: VERDE, calcao: 0x1e1e24, meiao: 0x1e1e24, meiaBaixa: true, chuteira: 0x1a1a1a, num: '', estampa: i === 1 ? 'pingo' : null, estilo: est, cabelo: cab, raiz, pele: PELES[(i + 3) % 6], olhos: 0x3a6a8a }));
  const fansKm = kCfg.map(([c, c2, est, cab], i) => A({ moletom: true, camisa: 0x1e1e24, camisa2: VERDE, calcao: 0x1e1e24, meiao: 0x1e1e24, meiaBaixa: true, chuteira: 0xf4f4f4, num: '', estampa: 'pingo', estilo: est, cabelo: cab, pele: PELES[i], olhos: 0x2a1a10 }));
  const host = A({ casual: true, camisa: 0x1a2a5a, camisa2: 0xffd23a, calcao: 0x1a1a24, meiao: 0x1a1a24, meiaBaixa: true, chuteira: 0x111111, num: '', estampa: null, estilo: 'curto', cabelo: 0x2a1a10, pele: 0xd8a878, barba: true });
  [...fansK, ...fansB, ...fansKm, host].forEach((a) => scene.add(a.root));
  const mkLS = () => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 12), liso(0x18181c), 0, 0.1, 0, g); const bulb = mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe0c8ff }), 0, 0.27, 0, g, false); g.userData.bulb = bulb; g.userData.glow = brilho(0xc8a8ff, 0.5, 0, 0.27, 0, 0.6, g); scene.add(g); return g; };
  const lsK = fansK.map(() => mkLS()), lsB = fansB.map(() => mkLS());
  const mic = mesh(new THREE.CylinderGeometry(0.02, 0.014, 0.2, 12), liso(0x222222, { metalness: 0.6, roughness: 0.3 }), 0, 0, 0); mesh(new THREE.SphereGeometry(0.035, 14, 10), liso(0x888888, { metalness: 0.8, roughness: 0.3 }), 0, 0.1, 0, mic);
  const por = (a, x, y, z, rot, p) => { a.root.visible = true; a.root.position.set(x, y, z); a.root.rotation.set(0, rot, 0); a.pose(p); };
  const naMao = (obj, a, dy = 0) => { a.root.updateMatrixWorld(true); a.maoR.getWorldPosition(obj.position); obj.position.y += dy; };
  const OFF = [-0.72, 0, 0.72];

  // ------------------------------------------------------------ telão
  let telaChave = '';
  const F = 'Anton, Impact, sans-serif';
  const PROVAS = { grito: 'PROVA 1 • QUEM GRITA MAIS', silencio: 'PROVA 2 • SILÊNCIO TOTAL', coreo: 'PROVA 3 • COREOGRAFIA', choro: 'PROVA 4 • MÚSICA TRISTE', luz: 'PROVA 5 • APAGARAM AS LUZES', fila: 'PROVA 6 • FILA DO SHOW' };
  function desenhaTela(nome, t) {
    const [k, b] = L.placar(t); const chave = nome + k + b + (nome === 'silencio' ? Math.floor(t * 4) : nome === 'grito' ? Math.floor(t * 8) : '');
    if (chave === telaChave) return; telaChave = chave;
    const g = tg, w = 1280, h = 560; const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2a1060'); gr.addColorStop(0.5, '#0c0a18'); gr.addColorStop(1, '#0c3a14'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff'; g.font = `900 52px ${F}`; g.fillText(PROVAS[nome] || (nome === 'placar' || nome === 'desempate' ? 'EMPATE! • DESEMPATE' : 'GINCANA DOS FANDOMS'), w / 2, 64);
    g.font = `900 70px ${F}`; g.fillStyle = '#d8b8ff'; g.fillText('FÃS DE K-POP', w * 0.24, 200); g.fillStyle = '#b8ff7a'; g.fillText('FÃS DA BILLIE', w * 0.76, 200);
    g.font = `900 220px ${F}`; g.fillStyle = '#d8b8ff'; g.fillText(String(k), w * 0.24, 380); g.fillStyle = '#b8ff7a'; g.fillText(String(b), w * 0.76, 380); g.fillStyle = '#fff'; g.font = `900 120px ${F}`; g.fillText('×', w / 2, 370);
    if (nome === 'silencio') { const s = Math.max(0, 15 - Math.floor((t - 13.6) * 3)); g.font = `700 44px monospace`; g.fillStyle = '#ffd23a'; g.fillText(`⏱ 00:${String(s).padStart(2, '0')}`, w / 2, 500); }
    if (nome === 'grito') { g.font = `700 44px monospace`; g.fillStyle = '#ffd23a'; g.fillText(t < L.EV.sussurro ? 'K-POP: 120 dB' : 'BILLIE: 20 dB  🤫', w / 2, 500); }
    telaTex.needsUpdate = true;
  }

  function renderFrame(t) {
    const { nome, cam } = L.shot(t), b = L.beat(t), [pk, pb] = L.placar(t);
    const escuro = nome === 'luz' && t < 31.2, azul = nome === 'choro';
    // ---- luzes do estúdio
    hemi.intensity = escuro ? 0.06 : azul ? 0.4 : 0.6; key.intensity = escuro ? 0.15 : azul ? 1.5 : 2.5; key.color.setHex(azul ? 0x9ac8ff : 0xfff4ff);
    luzK.intensity = escuro ? 0 : 14 + 10 * (nome === 'coreo' ? Math.abs(Math.sin(b * Math.PI)) : 0); luzB.intensity = escuro ? 0 : azul ? 22 : 10;
    chaoM.emissiveIntensity = escuro ? 0.05 : nome === 'festa' || nome === 'final' ? 0.6 + 0.3 * Math.abs(Math.sin(b * Math.PI)) : 0.3; chaoM.emissive.setHex(azul ? 0x2a6aff : nome === 'festa' ? [0xb07aff, 0x9aff3a, 0xff8ac8][Math.floor(b) % 3] : 0x6a4ab8);
    colunas.forEach((m, i) => (m.emissiveIntensity = escuro ? 0.1 : 1.0 + 0.8 * Math.abs(Math.sin(b * Math.PI + i))));
    cabecas.forEach((c, i) => { c.g.rotation.z = 0.45 * Math.sin(t * 1.1 + i * 1.3); c.g.rotation.x = 0.25 * Math.sin(t * 0.8 + i); c.m.opacity = escuro ? 0 : azul ? 0.06 : 0.11; if (azul) c.m.color.setHex(0x5aa8ff); else c.m.color.setHex(i < 5 ? ROXO : VERDE); });
    desenhaTela(nome, t); telaLuz.material.opacity = escuro ? 0.05 : 0.18;
    plateia(t, ['grito', 'coreo', 'luz', 'placar', 'festa', 'final', 'gancho'].includes(nome) ? 0.18 : 0.05);
    pL.visible = true;
    // ---- props
    medidores.forEach((md, i) => { const vis = nome === 'grito'; md.base.visible = vis; const nivel = i === 0 ? Math.round(20 * smooth(L.EV.gritoK, L.EV.gritoK + 0.9, t) * (0.92 + 0.08 * Math.sin(t * 25))) : Math.round(4 * smooth(L.EV.sussurro, L.EV.sussurro + 0.8, t)); md.segs.forEach((m, s) => { m.emissiveIntensity = vis && s < nivel ? 2.2 : 0; m.color.setHex(vis ? 0x222228 : 0x000000); }); md.segs.forEach((m) => (m.visible = vis)); });
    tiles.forEach(({ m, i, j, tl }) => { tl.visible = nome === 'coreo' || nome === 'festa'; const on = (i + j + Math.floor(b)) % 3 === 0; m.emissive.setHex([ROXO, 0xff8ac8, 0x5ad8ff, VERDE][(i + Math.floor(b)) % 4]); m.emissiveIntensity = on ? 1.6 : 0.15; });
    barracas.forEach((g) => (g.visible = nome === 'fila'));
    // ---- personagens
    const trocou = t >= L.EV.troca && t < 55.0 || nome === 'final';
    fansKm.forEach((a) => (a.root.visible = false));
    const K = fansK.map((a, i) => (trocou ? fansKm[i] : a));
    fansK.forEach((a, i) => (a.root.visible = !trocou));
    lsK.forEach((l) => (l.visible = false)); lsB.forEach((l) => (l.visible = false)); malas.forEach((m) => (m.visible = false)); mic.visible = false;
    const podioY = 0.32;
    const comLS = (arr, lsArr, cor) => arr.forEach((a, i) => { lsArr[i].visible = true; naMao(lsArr[i], a, -0.02); lsArr[i].userData.bulb.material.color.setHex(cor); lsArr[i].userData.glow.material.color.setHex(cor); lsArr[i].userData.glow.material.opacity = escuro ? 0.95 : 0.5; });
    let posK = (i) => [L.KX + OFF[i], podioY, 0.2 * (i % 2)], posB = (i) => [L.BX + OFF[i], podioY, 0.2 * (i % 2)];
    if (nome === 'festa' || nome === 'final') { posK = (i) => [-2.6 + i * 0.85, 0, 0.4 + 0.3 * (i % 2)]; posB = (i) => [0.9 + i * 0.85, 0, 0.4 + 0.3 * ((i + 1) % 2)]; }
    if (nome === 'fila') { posK = (i) => [-4.5 + i * 0.6 + lerp(-3, 0, smooth(31.8, 33.4, t)), 0, 2.8]; posB = (i) => [[-1.4, 1.4, 0.2][i], 0.12, [2.0, 2.0, 2.6][i]]; }
    K.forEach((a, i) => {
      const [x, y, z] = posK(i); let p;
      switch (nome) {
        case 'grito': p = t > L.EV.gritoK && t < L.EV.sussurro + 0.4 ? { ...comemora(t, i), aRz: -2.8, head: -0.35 } : parado(t, i); break;
        case 'silencio': p = t > L.EV.mexe && i === 1 ? { ...danca(t, 0, 0.6), aRz: -2.6 } : { aLz: 0.08, aRz: -0.08, eL: 0.1, eR: 0.1, head: 0 }; break;
        case 'coreo': p = danca(t, 0); break;
        case 'choro': p = { ...parado(t, i), aLx: -2.2, aRx: -2.2, eL: 2.0, eR: 2.0, aLz: 0.4, aRz: -0.4, head: 0.25 }; break;
        case 'luz': p = { ...danca(t, 0, 0.5), aRz: -2.6, aRx: 0, eR: 0.2 }; break;
        case 'fila': p = andar(t, i); break;
        case 'placar': p = { aLx: -2.9, aRx: -2.9, eL: 1.9, eR: 1.9, aLz: 0.5, aRz: -0.5 }; break;
        case 'troca': p = trocou ? { ...parado(t, i), torso: 0.12, head: 0.1 } : parado(t, i); break;
        case 'festa': case 'final': p = danca(t, 0); break;
        default: p = { ...parado(t, i), aRz: -0.9, eR: 1.2 };
      }
      por(a, x, y, z, nome === 'fila' ? Math.PI / 2 : 0.25, p);
    });
    if (['gancho', 'apresenta', 'grito', 'coreo', 'luz', 'festa', 'final'].includes(nome) && !trocou) comLS(K, lsK, 0xd8b8ff);
    if (nome === 'fila') K.forEach((a, i) => { if (i < 2) { malas[i].visible = true; naMao(malas[i], a, -0.3); } });
    fansB.forEach((a, i) => {
      const [x, y, z] = posB(i); let p, rot = -0.25;
      switch (nome) {
        case 'grito': p = t > L.EV.sussurro ? { ...parado(t, i), aRx: -1.0, eR: 1.6, aRz: -0.3, head: 0.05 } : { ...parado(t, i), torso: 0.12, head: 0.1 }; break;
        case 'silencio': p = { aLz: 0.05, aRz: -0.05, eL: 0.6, eR: 0.6, aLx: -0.15, aRx: -0.15, torso: 0.1, head: 0.35 + 0.05 * Math.sin(t * 1.3 + i) }; break;
        case 'coreo': p = { ...parado(t, i), dx: 0.05 * Math.sin(b * Math.PI * 0.5), head: 0.08 * Math.sin(b * Math.PI * 0.5), torso: 0.12 }; break;
        case 'choro': p = { ...parado(t, i), aLx: -0.9, eL: 1.8, aLz: 0.7, head: 0.28, torso: 0.1 }; break;
        case 'luz': p = { ...parado(t, i), aRx: -1.6, eR: 0.3, aRz: -0.1, head: -0.2 }; break;
        case 'fila': p = { hipX: -1.5, y: -0.78, lL: 0.05, lR: 0.1, aLz: 2.4, aRz: -2.4, eL: 1.2, eR: 1.2, head: 0.25 }; rot = Math.PI; break;
        case 'placar': p = { ...parado(t, i), torso: 0.15, aLx: -0.2, aRx: -0.2, eL: 0.8, eR: 0.8 }; break;
        case 'troca': p = trocou ? { ...danca(t, 0, 0.7), aRz: -2.5, eR: 0.2 } : parado(t, i); break;
        case 'festa': case 'final': p = danca(t, 0); break;
        default: p = { ...parado(t, i), torso: 0.12, head: 0.1, aLx: -0.1, aRx: -0.1, eL: 0.7, eR: 0.7 };
      }
      por(a, x, y, z, rot, p);
    });
    if (nome === 'luz') fansB.forEach((a, i) => { lsB[i].visible = true; naMao(lsB[i], a, -0.02); lsB[i].userData.bulb.material.color.setHex(0xf4fff0); lsB[i].userData.glow.material.color.setHex(0xeaffd8); lsB[i].userData.bulb.scale.setScalar(0.6); lsB[i].userData.glow.material.opacity = escuro ? 0.9 : 0.4; });
    else lsB.forEach((l) => l.userData.bulb.scale.setScalar(1));
    if (trocou || nome === 'festa' || nome === 'final') comLS(fansB, lsB, 0xd8b8ff);
    if (escuro) lsK.forEach((l) => (l.userData.glow.material.opacity = 1));
    // lágrimas na música triste
    lagrimas.forEach((l, i) => { if (!azul) { l.position.y = -9; return; } const a = fansB[i % 3]; a.root.updateMatrixWorld(true); const p = new THREE.Vector3(); a.head.getWorldPosition(p); const u = ((t - 22.8) * 0.9 + i * 0.29) % 1; l.position.set(p.x + (i % 2 ? 0.037 : -0.037), p.y + 0.12 - u * 0.13, p.z + 0.1); l.material.opacity = 0.9 * (1 - u); });
    // apresentador
    const hostVis = ['gancho', 'apresenta', 'placar', 'desempate', 'troca', 'final'].includes(nome);
    host.root.visible = hostVis; mic.visible = hostVis;
    if (hostVis) { por(host, 0, 0.18, 1.6, 0, nome === 'desempate' ? { ...parado(t), aRx: -1.4, eR: 1.6, aLz: 0.9 + 0.3 * Math.sin(t * 3), eL: 0.6, headY: 0.3 * Math.sin(t * 1.3) } : nome === 'final' ? danca(t, 0, 0.6) : { ...parado(t), aRx: -1.4, eR: 1.6 }); naMao(mic, host, 0.04); mic.rotation.set(0.5, 0, 0.2); }
    // confete
    confete.visible = nome === 'festa' || nome === 'final' || (t > L.EV.troca && nome === 'troca');
    if (confete.visible) { for (let i = 0; i < NC; i++) { const alt = 8, fall = ((t - L.EV.troca) * (0.9 + 0.6 * hash(i + 2)) + hash(i + 5) * alt) % alt; cPos[i * 3] = (hash(i) - 0.5) * 14 + 0.3 * Math.sin(t * 2 + i); cPos[i * 3 + 1] = alt - fall; cPos[i * 3 + 2] = (hash(i + 7) - 0.5) * 10 + 0.5; } cGeo.attributes.position.needsUpdate = true; }
    // ---- câmera e luzes que seguem a ação
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const foco = new THREE.Vector3(cam[1][0], 0, clamp(cam[1][2], -4, 4)); const lado = Math.sign(cam[0][2] - cam[1][2]) || 1;
    key.target.position.copy(foco); key.position.set(foco.x + 6, 16, foco.z + 12 * lado);
    rim.target.position.copy(foco); rim.position.set(foco.x - 7, 9, foco.z - 12 * lado); rim.color.setHex(cam[1][0] < -1 ? 0xe0c8ff : cam[1][0] > 1 ? 0xd8ffd0 : 0xffffff);
    renderer.render(scene, camera);
    return { canvas: glCanvas, info: { nome, noite: true } };
  }
  return { renderFrame };
}
