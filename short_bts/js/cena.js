// ============================================================================
//  Cena 3D low-poly do Short "E se o BTS virasse presidente do Brasil?" (Projeto E se? #024)
//  Sets separados: palco do show com plateia e lightsticks, gabinete (uma cadeira para sete),
//  rua com a fila da votação e a urna, palácio genérico (posse e avião da turnê), escola,
//  praça com a estátua do lightstick. Sete ídolos genéricos (desenho próprio, sem rostos reais).
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';

const { clamp, smooth, lerp } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  if (repeat) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(repeat[0], repeat[1]); }
  return tx;
}
const dotTex = () => canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
// cores dos sete (cabelo, terno, camisa)
const IDOLS = [[0x1a1a24, 0xf2f2f6, 0x9a6ad8], [0xd8d8e8, 0x2a2a34, 0xffffff], [0xff9ac8, 0xf2f2f6, 0x2a2a34], [0xffd88a, 0x6a4ab8, 0xffffff],
  [0x8ae8d0, 0x2a2a34, 0xc8a8ff], [0x6a4a3a, 0xc8b8f0, 0xffffff], [0xa88aff, 0x1a1a24, 0xf2f2f6]];

export async function createScene({ width = 1080, height = 1920, quality = 0.8 }) {
  const W = width, H = height;
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(Math.round(W * quality), Math.round(H * quality), false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 600);
  const scene = new THREE.Scene();
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, flatShading: true, ...extra });
  const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  const mesh = (geo, mat, x, y, z, par = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  const DOT = dotTex();
  const dm = new THREE.Object3D(), corC = new THREE.Color();

  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4a4a3a, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d8, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 }); scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0xc8b8ff, 0.9); scene.add(rim, rim.target);   // luz de recorte (contorno)

  // ------------------------------------------------------------ bonecos low-poly
  function boneco({ pele = 0xe8c09a, cabelo = 0x1a1a24, terno = 0x2a2a34, camisa = 0xffffff, calca = null, gravata = null, faixa = false, escala = 1, franja = true } = {}) {
    const T = std(terno), C = std(camisa), P = std(calca ?? terno), K = std(0x15151a), S = std(pele), Hm = std(cabelo);
    const root = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(escala); root.add(body);
    const hips = new THREE.Group(); hips.position.y = 0.93; body.add(hips);
    hips.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.22), P));
    const torso = new THREE.Group(); torso.position.y = 0.09; hips.add(torso);
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.52, 8), T); chest.position.y = 0.27; torso.add(chest);
    const peito = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.02), C); peito.position.set(0, 0.3, 0.17); torso.add(peito);
    for (const sx of [-1, 1]) { const lap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.02), std(terno, { roughness: 0.4 })); lap.position.set(sx * 0.07, 0.4, 0.182); lap.rotation.z = sx * 0.35; torso.add(lap); }
    for (let k = 0; k < 2; k++) { const bt = new THREE.Mesh(new THREE.IcosahedronGeometry(0.014, 0), std(0xd8c08a, { metalness: 0.7, roughness: 0.3 })); bt.position.set(0.075, 0.2 - k * 0.1, 0.18); torso.add(bt); }
    const ombro = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.24), T); ombro.position.y = 0.5; torso.add(ombro);
    if (gravata) { const gv = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.02), std(gravata)); gv.position.set(0, 0.32, 0.185); torso.add(gv); }
    let sash = null;
    if (faixa) { sash = new THREE.Group(); torso.add(sash); const v = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.03), std(0x2aa84a)); v.position.set(0, 0.28, 0.19); v.rotation.z = 0.75; sash.add(v); const a = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.72, 0.035), std(0xffd23a)); a.position.set(0.01, 0.29, 0.2); a.rotation.z = 0.75; sash.add(a); sash.visible = false; }
    const head = new THREE.Group(); head.position.y = 0.56; torso.add(head);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 6), S); neck.position.y = 0.03; head.add(neck);
    const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 2), S); skull.scale.set(0.95, 1.08, 0.95); skull.position.y = 0.19; head.add(skull);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.168, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), Hm); hair.position.y = 0.21; hair.rotation.x = -0.15; head.add(hair);
    for (let k = 0; k < 7; k++) { const tuf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 5), Hm); const a = -1.2 + k * 0.4; tuf.position.set(Math.sin(a) * 0.13, 0.31 - 0.02 * Math.abs(a), Math.cos(a) * 0.08 - 0.02); tuf.rotation.set(0.9 - 0.2 * Math.abs(a), 0, -a * 0.6); head.add(tuf); }
    const nuca = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), Hm); nuca.position.set(0, 0.2, -0.12); head.add(nuca);
    for (const sx of [-1, 1]) { const ore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), S); ore.position.set(sx * 0.145, 0.18, 0); head.add(ore); }
    if (franja) { const fr = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.06), Hm); fr.position.set(0, 0.315, 0.1); fr.rotation.x = 0.6; fr.scale.set(1, 0.8, 0.7); head.add(fr); }
    const branco = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.01), K); e.position.set(sx * 0.055, 0.2, 0.142); head.add(e); const br = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.01), branco); br.position.set(sx * 0.055 + 0.009, 0.208, 0.148); head.add(br); const sb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.01), Hm); sb.position.set(sx * 0.055, 0.235, 0.14); sb.rotation.z = -sx * 0.12; head.add(sb); }
    const boca = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), std(0xa85a5a)); boca.position.set(0, 0.12, 0.138); head.add(boca);
    const limb = (parent, x, y, len, wd, mat, hand) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = new THREE.Mesh(new THREE.BoxGeometry(wd, len, wd), mat); m.position.y = -len / 2; p.add(m); if (hand) { const h = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 0), S); h.position.y = -len - 0.03; p.add(h); } parent.add(p); return p; };
    const armL = limb(torso, -0.25, 0.48, 0.5, 0.1, T, true), armR = limb(torso, 0.25, 0.48, 0.5, 0.1, T, true);
    const legL = limb(hips, -0.09, -0.06, 0.84, 0.13, P), legR = limb(hips, 0.09, -0.06, 0.84, 0.13, P);
    for (const lg of [legL, legR]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.24), std(0x15151a, { roughness: 0.25, metalness: 0.3 })); sh.position.set(0, -0.86, 0.04); lg.add(sh); }
    root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const pose = (p) => { hips.position.y = 0.93 + (p.y || 0); hips.position.x = p.dx || 0; torso.rotation.x = p.torso || 0; torso.rotation.z = p.torsoZ || 0; head.rotation.set(p.head || 0, p.headY || 0, 0); armL.rotation.set(p.aLx || 0, 0, p.aLz || 0); armR.rotation.set(p.aRx || 0, 0, p.aRz || 0); legL.rotation.x = p.lL || 0; legR.rotation.x = p.lR || 0; };
    return { root, pose, armR, sash };
  }
  const sentado = { lL: -1.5, lR: -1.5, y: -0.45, aLx: -0.4, aRx: -0.4 };
  const idols = (par) => IDOLS.map(([c, t, s], i) => { const b = boneco({ cabelo: c, terno: t, camisa: s, faixa: true, franja: i !== 1 }); par.add(b.root); return b; });
  // lightstick genérico (cabo + esfera brilhante)
  function lightstick(par, s = 1) { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.02 * s, 0.025 * s, 0.25 * s, 6), std(0x1a1a24), 0, 0.12 * s, 0, g); mesh(new THREE.IcosahedronGeometry(0.07 * s, 1), glow(0xd8b8ff), 0, 0.3 * s, 0, g); par.add(g); return g; }

  // ============================================================ SET: palco do show (x = 0)
  const show = new THREE.Group(); show.position.x = L.SETX.show; scene.add(show);
  mesh(new THREE.PlaneGeometry(120, 120), std(0x1a1a28), 0, 0, 10, show).rotation.x = -Math.PI / 2;
  const palcoM = std(0x1a1a28, { metalness: 0.6, roughness: 0.22 });
  mesh(new THREE.BoxGeometry(16, 1.2, 7), palcoM, 0, 0.6, -4, show);
  mesh(new THREE.BoxGeometry(16.2, 0.06, 0.2), glow(0xc89aff), 0, 1.2, -0.45, show);
  const telaTex = canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3a1a7a'); gr.addColorStop(0.5, '#b04ac8'); gr.addColorStop(1, '#2a3aa8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.95)'; g.font = '900 84px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PRESIDENTES', w / 2, h / 2 - 20); g.font = '700 34px monospace'; g.fillText('TURNÊ DA CAMPANHA', w / 2, h / 2 + 52); });
  const tela = mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: telaTex }), 0, 5.2, -7.4, show); tela.castShadow = false;
  for (const sx of [-1, 1]) { mesh(new THREE.BoxGeometry(0.5, 9, 0.5), std(0x3a3a4a, { metalness: 0.5 }), sx * 7.6, 4.5, -7.2, show); mesh(new THREE.BoxGeometry(1.4, 2.4, 1.2), std(0x1a1a22), sx * 7, 2.4, -1.4, show); }
  mesh(new THREE.BoxGeometry(16, 0.4, 0.4), std(0x3a3a4a, { metalness: 0.5 }), 0, 8.8, -6.5, show);
  const showIdols = idols(show);
  // feixes de luz (cones aditivos) que varrem o palco
  const feixeM = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const feixes = [0xc89aff, 0xff8ad8, 0x8ad8ff, 0xc89aff, 0xff8ad8, 0x8ad8ff].map((c, i) => { const g = new THREE.Group(); g.position.set(-6.5 + i * 2.6, 8.6, -6.4); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 9, 16, 1, true), feixeM(c)); cone.position.y = -4.5; g.add(cone); show.add(g); return g; });
  const showLuzes = [0xb070ff, 0xff70c0, 0x70c0ff].map((c, i) => { const l = new THREE.PointLight(c, 0, 18, 1.4); l.position.set(-4 + i * 4, 4, -1); show.add(l); return l; });
  // plateia com lightsticks
  const NP = 1400;
  const corpos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.23, 1.1, 6), std(0xffffff), NP), cabecas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), std(0x2a2020), NP);
  const lsM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), glow(0xe0c8ff), NP);
  const fas = []; for (let i = 0; i < NP; i++) { const x = (hash(i) - 0.5) * 40, z = 1.5 + hash(i + 5) * 34; fas.push([x, z, hash(i + 9) * 6]); corpos.setColorAt(i, corC.set([0x2a2a34, 0x8a5ad8, 0xf2f2f6, 0x5a3aa8][i % 4])); lsM.setColorAt(i, corC.set(hash(i + 3) > 0.25 ? 0xe0c8ff : 0xff9ad8)); }
  show.add(corpos, cabecas, lsM);
  const confM = new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
  const mkConf = (n, par) => { const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { corC.set([0xc89aff, 0xffd23a, 0xff8ad8, 0xffffff, 0x2aa84a][i % 5]); col.set([corC.r, corC.g, corC.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, confM); p.frustumCulled = false; par.add(p); return { p, pos, n }; };
  const confShow = mkConf(700, show);
  const moveConf = (c, t, t0, area, alt) => { for (let i = 0; i < c.n; i++) { const fall = ((t - t0) * (0.8 + 0.6 * hash(i + 2)) + hash(i + 5) * alt) % alt; c.pos[i * 3] = (hash(i) - 0.5) * area[0] + 0.3 * Math.sin(t * 2 + i); c.pos[i * 3 + 1] = alt - fall; c.pos[i * 3 + 2] = (area[2] || 0) + (hash(i + 7) - 0.5) * area[1]; } c.p.geometry.attributes.position.needsUpdate = true; };

  // ============================================================ SET: gabinete (x = 200)
  const gab = new THREE.Group(); gab.position.x = L.SETX.gabinete; scene.add(gab);
  const madeira = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9a6a42'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = y % 64 ? '#8a5a38' : '#a47248'; g.fillRect(0, y, w, 30); } }, [6, 6]);
  mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ map: madeira, roughness: 0.6 }), 0, 0, 0, gab).rotation.x = -Math.PI / 2;
  const paredeM = std(0xe8e2d4);
  mesh(new THREE.BoxGeometry(24, 6, 0.3), paredeM, 0, 3, -5, gab); mesh(new THREE.BoxGeometry(0.3, 6, 24), paredeM, -8, 3, 0, gab); mesh(new THREE.BoxGeometry(0.3, 6, 24), paredeM, 8, 3, 0, gab);
  const ceuTex = canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5ab0f0'); gr.addColorStop(1, '#cfeaff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#7ab86a'; g.fillRect(0, h * 0.8, w, h * 0.2); });
  for (const sx of [-3.2, 3.2]) { mesh(new THREE.PlaneGeometry(2.6, 2.8), new THREE.MeshBasicMaterial({ map: ceuTex }), sx, 3, -4.84, gab); mesh(new THREE.BoxGeometry(2.8, 0.12, 0.1), std(0xffffff), sx, 1.6, -4.8, gab); mesh(new THREE.BoxGeometry(2.8, 0.12, 0.1), std(0xffffff), sx, 4.4, -4.8, gab); }
  mesh(new THREE.BoxGeometry(3.2, 0.12, 1.4), std(0x6a3a22, { roughness: 0.4 }), 0, 0.95, -2.3, gab); mesh(new THREE.BoxGeometry(3.0, 0.9, 1.2), std(0x5a3220), 0, 0.45, -2.3, gab);
  mesh(new THREE.BoxGeometry(0.5, 0.04, 0.35), std(0xf2f2f2), -0.6, 1.03, -2.2, gab); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 8), std(0x2a2a2a), 0.9, 1.07, -2.1, gab);
  const cadeira = new THREE.Group(); cadeira.position.set(0, 0, -3.3); gab.add(cadeira);
  const couro = std(0x2a1a12, { roughness: 0.5 });
  mesh(new THREE.BoxGeometry(0.8, 0.14, 0.7), couro, 0, 0.5, 0, cadeira); mesh(new THREE.BoxGeometry(0.8, 1.3, 0.14), couro, 0, 1.15, -0.32, cadeira); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 6), std(0x6a6a6a), 0, 0.22, 0, cadeira);
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.1, 0.1, 0.6), couro, sx * 0.42, 0.75, 0, cadeira);
  const gabIdols = idols(gab);
  // funcionários dançando (segunda-feira)
  const mesas = new THREE.Group(); gab.add(mesas);
  const func = [];
  for (let i = 0; i < 8; i++) { const x = -4.5 + (i % 4) * 3, z = 0.4 + Math.floor(i / 4) * 2.6; mesh(new THREE.BoxGeometry(1.4, 0.08, 0.8), std(0xd8d8d8), x, 0.78, z - 0.6, mesas); mesh(new THREE.BoxGeometry(0.5, 0.35, 0.04), std(0x2a2a34), x, 1.0, z - 0.8, mesas); const b = boneco({ cabelo: [0x2a1a12, 0x6a4a2a, 0x1a1a1a, 0xc89a5a][i % 4], terno: [0x4a6a9a, 0x8a8a8a, 0x2a4a6a, 0x6a5a8a][i % 4], camisa: 0xffffff, gravata: [0xd84a4a, 0x2a6ad8, 0xd8a82a, 0x8a4ad8][i % 4], calca: 0x2a2a34, pele: [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0][i % 4] }); b.root.position.set(x, 0, z); mesas.add(b.root); func.push(b); }
  const faCadeira = boneco({ cabelo: 0x3a2a1a, terno: 0x8a5ad8, camisa: 0xffffff, calca: 0x2a2a34 }); gab.add(faCadeira.root);
  const lsFa = lightstick(gab, 1.6);

  // ============================================================ SET: rua com a fila (x = 400)
  const rua = new THREE.Group(); rua.position.x = L.SETX.rua; scene.add(rua);
  mesh(new THREE.PlaneGeometry(140, 140), std(0x7aa85a), 0, -0.01, 0, rua).rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(9, 60), std(0x5a5a62), 0, 0, 0, rua).rotation.x = -Math.PI / 2;
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(2, 0.15, 60), std(0xc8c0b0), sx * 5.5, 0.07, 0, rua);
  const casaCores = [0xffd0a0, 0xa0d8ff, 0xffa8c8, 0xd0f0a0, 0xfff0a0, 0xe8c8ff];
  for (let i = 0; i < 16; i++) { const sx = i % 2 ? 1 : -1, z = -26 + Math.floor(i / 2) * 7, w = 5 + hash(i) * 1.5, h = 3 + hash(i + 2) * 3; const c = mesh(new THREE.BoxGeometry(5, h, w), std(casaCores[i % 6]), sx * 9.5, h / 2, z, rua); const tel = mesh(new THREE.ConeGeometry(4, 1.6, 4), std(0xc85a3a), sx * 9.5, h + 0.8, z, rua); tel.rotation.y = Math.PI / 4; mesh(new THREE.BoxGeometry(0.1, 1.4, 0.9), std(0x6a4a3a), sx * 6.95, 0.7, z, rua); }
  // seção de votação: escola com faixa
  const secao = new THREE.Group(); secao.position.set(0, 0, -13); rua.add(secao);
  mesh(new THREE.BoxGeometry(14, 4.5, 4), std(0xf0e8d8), 0, 2.25, -2, secao);
  const placaTex = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#1a4a9a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '900 56px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SEÇÃO DE VOTAÇÃO', w / 2, h / 2 + 2); });
  mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshBasicMaterial({ map: placaTex }), 0, 3.6, 0.02, secao);
  mesh(new THREE.BoxGeometry(2.2, 2.8, 0.1), std(0x4a3a2a), 0, 1.4, 0.03, secao);
  // cabine e urna
  const cabine = new THREE.Group(); cabine.position.set(0, 0, -10); rua.add(cabine);
  mesh(new THREE.BoxGeometry(1.0, 0.06, 0.6), std(0xd8d8d8), 0, 0.85, 0, cabine);
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.04, 0.85, 0.04), std(0x8a8a8a), sx * 0.45, 0.42, 0, cabine);
  mesh(new THREE.BoxGeometry(1.0, 0.7, 0.04), std(0x9aa0a8), 0, 1.25, -0.3, cabine); mesh(new THREE.BoxGeometry(0.04, 0.7, 0.6), std(0x9aa0a8), -0.5, 1.25, 0, cabine); mesh(new THREE.BoxGeometry(0.04, 0.7, 0.6), std(0x9aa0a8), 0.5, 1.25, 0, cabine);
  const urna = mesh(new THREE.BoxGeometry(0.42, 0.14, 0.3), std(0xb8b8b0), 0, 0.95, 0.02, cabine); urna.rotation.x = -0.25;
  const telaU = mesh(new THREE.PlaneGeometry(0.17, 0.11), new THREE.MeshBasicMaterial({ color: 0xd8f0d8 }), -0.08, 1.03, 0.03, cabine); telaU.rotation.x = -Math.PI / 2 + 0.2;
  const teclaVerde = mesh(new THREE.BoxGeometry(0.06, 0.02, 0.035), glow(0x2ad84a), 0.13, 1.03, 0.1, cabine);
  const eleitora = boneco({ cabelo: 0x2a1a12, terno: 0x8a5ad8, camisa: 0xffffff, calca: 0x2a3a6a, pele: 0xc8946a }); eleitora.root.position.set(-0.38, 0, 0.5); eleitora.root.rotation.y = Math.PI - 0.35; cabine.add(eleitora.root);
  // fila (curva) de fãs
  const NF = 160, filaPts = [];
  for (let i = 0; i < NF; i++) { const s = i * 0.75; let x, z; if (s < 18) { x = -1.4; z = -8.8 + s * 0.85; } else if (s < 21) { const a = (s - 18) / 3 * Math.PI; x = -1.4 + 1.4 * (1 - Math.cos(a)); z = 6.5 + Math.sin(a) * 1.4; } else if (s < 39) { x = 1.4; z = 6.5 - (s - 21) * 0.85; } else if (s < 42) { const a = (s - 39) / 3 * Math.PI; x = 1.4 + 1.4 * (1 - Math.cos(a)); z = -8.8 - Math.sin(a) * 1.4; } else { x = 4.2; z = -8.8 + (s - 42) * 0.85; } filaPts.push([x, z]); }
  const filaC = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.23, 1.1, 6), std(0xffffff), NF), filaH = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), std(0x2a2020), NF), filaL = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), glow(0xe0c8ff), NF);
  for (let i = 0; i < NF; i++) filaC.setColorAt(i, corC.set([0x8a5ad8, 0x2a2a34, 0xf2f2f6, 0xc8a8ff, 0x5a3aa8][i % 5]));
  rua.add(filaC, filaH, filaL);

  // ============================================================ SET: palácio genérico (x = 600)
  const pal = new THREE.Group(); pal.position.x = L.SETX.palacio; scene.add(pal);
  mesh(new THREE.PlaneGeometry(160, 160), std(0x6ab84a), 0, 0, 0, pal).rotation.x = -Math.PI / 2;
  const espelho = mesh(new THREE.PlaneGeometry(26, 5), std(0x5ab0e0, { roughness: 0.15, metalness: 0.3 }), 0, 0.03, -7.5, pal); espelho.rotation.x = -Math.PI / 2;
  const pedra = std(0xf4f4f0);
  mesh(new THREE.BoxGeometry(30, 1.2, 8), pedra, 0, 0.6, -15, pal);
  mesh(new THREE.BoxGeometry(24, 4.4, 5.6), new THREE.MeshStandardMaterial({ color: 0x9ac8e0, roughness: 0.15, metalness: 0.4, flatShading: true }), 0, 3.4, -15, pal);
  mesh(new THREE.BoxGeometry(30, 0.6, 8.5), pedra, 0, 5.9, -15, pal);
  for (let i = 0; i < 13; i++) { const col = mesh(new THREE.CylinderGeometry(0.12, 0.45, 5.4, 4), pedra, -13.5 + i * 2.25, 3.2, -10.9, pal); col.rotation.y = Math.PI / 4; }
  const rampa = mesh(new THREE.BoxGeometry(3, 0.25, 7), pedra, -9, 0.6, -6.5, pal); rampa.rotation.x = 0.17;
  const tapete = mesh(new THREE.PlaneGeometry(4, 9), std(0xb82a3a), 0, 0.02, 1.5, pal); tapete.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 6; i++) { for (const sx of [-1, 1]) { const x = sx * (12 + i * 4), z = 2 - hash(i + sx) * 6; mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.4, 5), std(0x6a4a2a), x, 0.7, z, pal); mesh(new THREE.IcosahedronGeometry(1.1, 0), std(0x3a8a3a), x, 2.0, z, pal); } }
  const palIdols = idols(pal);
  const confPal = mkConf(600, pal);
  // avião da turnê
  const aviao = new THREE.Group(); pal.add(aviao);
  const fus = mesh(new THREE.CylinderGeometry(0.7, 0.55, 9, 10), std(0xe8e8f0), 0, 0, 0, aviao);
  mesh(new THREE.BoxGeometry(8.6, 0.35, 1.36), std(0x6a4ab8), 0, -0.42, 0, aviao);
  for (let k = 0; k < 9; k++) mesh(new THREE.BoxGeometry(0.22, 0.2, 1.42), glow(0x2a3a5a), -3 + k * 0.75, 0.25, 0, aviao); fus.rotation.z = Math.PI / 2;
  const nariz = mesh(new THREE.SphereGeometry(0.7, 10, 6), std(0xf4f4f8), 4.5, 0, 0, aviao); nariz.scale.set(1.3, 1, 1);
  mesh(new THREE.BoxGeometry(2.4, 0.12, 9), std(0xd8d8e0), 0.3, -0.2, 0, aviao);
  mesh(new THREE.BoxGeometry(1.4, 2.0, 0.12), std(0x8a5ad8), -4.0, 1.1, 0, aviao);
  mesh(new THREE.BoxGeometry(1.0, 0.1, 3.4), std(0xd8d8e0), -4.0, 0.2, 0, aviao);
  mesh(new THREE.BoxGeometry(8.2, 0.25, 0.02), std(0x8a5ad8), 0, 0.1, 0.71, aviao);
  aviao.visible = false;

  // ============================================================ SET: escola (x = 800)
  const esc = new THREE.Group(); esc.position.x = L.SETX.escola; scene.add(esc);
  mesh(new THREE.PlaneGeometry(30, 30), std(0xc8b89a), 0, 0, 0, esc).rotation.x = -Math.PI / 2;
  mesh(new THREE.BoxGeometry(16, 5, 0.3), std(0xf0e0b8), 0, 2.5, -5, esc); mesh(new THREE.BoxGeometry(0.3, 5, 16), std(0xf0e0b8), -6, 2.5, 0, esc); mesh(new THREE.BoxGeometry(0.3, 5, 16), std(0xf0e0b8), 6, 2.5, 0, esc);
  const lousaTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#2a4a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a4a'; g.lineWidth = 14; g.strokeRect(0, 0, w, h); g.fillStyle = '#f4f4f0'; g.textAlign = 'center'; g.font = '900 76px Anton, Impact, sans-serif'; g.fillText('AN-NYEONG!', w / 2, 100); g.font = '700 40px monospace'; g.fillText('= OLÁ!', w / 2, 160); g.font = '700 28px monospace'; g.fillText('AULA 1 • COREANO', w / 2, 220); });
  mesh(new THREE.PlaneGeometry(5, 2.5), new THREE.MeshBasicMaterial({ map: lousaTex }), 0, 2.4, -4.83, esc);
  const prof = boneco({ cabelo: 0xff9ac8, terno: 0xf2f2f6, camisa: 0x2a2a34 }); prof.root.position.set(-1.6, 0, -3.8); esc.add(prof.root);
  const alunos = [];
  for (let i = 0; i < 12; i++) { const x = -3 + (i % 4) * 2, z = -1 + Math.floor(i / 4) * 1.8; mesh(new THREE.BoxGeometry(0.9, 0.06, 0.6), std(0xd8a86a), x, 0.62, z - 0.45, esc); mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), std(0x6a6a6a), x, 0.31, z - 0.45, esc); const b = boneco({ escala: 0.7, cabelo: [0x2a1a12, 0x6a4a2a, 0x1a1a1a, 0xc89a5a, 0x8a3a1a][i % 5], terno: 0xffffff, camisa: 0xffffff, calca: 0x2a4a8a, pele: [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0][i % 4] }); b.root.position.set(x, 0, z); b.root.rotation.y = Math.PI; esc.add(b.root); alunos.push(b); }

  // ============================================================ SET: praça com a estátua do lightstick (x = 1000)
  const pr = new THREE.Group(); pr.position.x = L.SETX.praca; scene.add(pr);
  const piso = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#e8e0d0' : '#2a2a2a'; g.fillRect(x * 32, y * 32, 32, 32); } }, [10, 10]);
  mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: piso, roughness: 0.8 }), 0, 0, 0, pr).rotation.x = -Math.PI / 2;
  mesh(new THREE.CylinderGeometry(1.8, 2.1, 1.0, 8), pedra, 0, 0.5, 0, pr);
  const placaE = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#c8a84a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1a0a'; g.font = '900 34px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MONUMENTO NACIONAL', w / 2, h / 2 + 2); });
  mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshBasicMaterial({ map: placaE }), 0, 0.55, 2.02, pr);
  const estatua = new THREE.Group(); estatua.position.y = 1.0; pr.add(estatua);
  mesh(new THREE.CylinderGeometry(0.32, 0.4, 3.2, 8), std(0x1a1a24, { metalness: 0.4, roughness: 0.4 }), 0, 1.6, 0, estatua);
  mesh(new THREE.TorusGeometry(0.42, 0.08, 6, 16), std(0xd8d8e0, { metalness: 0.6 }), 0, 3.2, 0, estatua).rotation.x = Math.PI / 2;
  const bola = mesh(new THREE.IcosahedronGeometry(1.15, 1), new THREE.MeshStandardMaterial({ color: 0xe8d8ff, emissive: 0x8a5ad8, emissiveIntensity: 0.8, roughness: 0.2, flatShading: true }), 0, 4.3, 0, estatua);
  const bolaLuz = new THREE.PointLight(0xb08aff, 0, 14, 1.4); bolaLuz.position.set(0, 5.3, 0); pr.add(bolaLuz);
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: 0xc8a8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); brilho.position.set(0, 5.3, 0); brilho.scale.setScalar(5); pr.add(brilho);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = 12 + hash(i) * 4; mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.4, 5), std(0x6a4a2a), Math.cos(a) * r, 0.7, Math.sin(a) * r, pr); mesh(new THREE.IcosahedronGeometry(1.3, 0), std(0x4a9a3a), Math.cos(a) * r, 2.2, Math.sin(a) * r, pr); }
  const turistas = Array.from({ length: 10 }, (_, i) => { const b = boneco({ cabelo: [0x2a1a12, 0xc89a5a, 0x1a1a1a][i % 3], terno: [0xff8a3a, 0x3aa8ff, 0x8a5ad8, 0x2aa84a, 0xffd23a][i % 5], camisa: 0xffffff, calca: 0x2a3a6a, pele: [0xe8c09a, 0xc8946a, 0x8a5a3a][i % 3] }); const a = (i / 10) * Math.PI * 2 + 0.3, r = 3.6 + hash(i + 4) * 1.4; b.root.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); b.root.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); pr.add(b.root); return b; });

  const ceu = (top, mid, bot) => canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const CEU = { show: ceu('#05030f', '#1a0f3a', '#3a1a5a'), gabinete: ceu('#e8e2d4', '#e8e2d4', '#e8e2d4'), rua: ceu('#3a8ae8', '#8ac8f8', '#f0e0c8'), palacio: ceu('#2a7ae0', '#7ac0f8', '#e8f0ff'), escola: ceu('#f0e0b8', '#f0e0b8', '#f0e0b8'), praca: ceu('#2a1a6a', '#8a5ad8', '#ffb8d8') };
  const haze = Array.from({ length: 10 }, (_, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: [0x8a5ad8, 0xff8ad8, 0x5a8aff][i % 3], transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(-8 + i * 1.8, 2 + hash(i) * 3, -4 + hash(i + 3) * 3); sp.scale.setScalar(6 + 4 * hash(i + 5)); show.add(sp); return sp; });
  const spot = new THREE.SpotLight(0xffffff, 0, 20, 0.22, 0.5, 1.2); spot.position.set(0, 9, -1); spot.castShadow = false; show.add(spot, spot.target);
  const numTex = (n) => canvasTex(128, 128, (g) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill(); g.lineWidth = 8; g.strokeStyle = '#8a5ad8'; g.stroke(); g.fillStyle = '#2a1a4a'; g.font = '900 82px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 70); });
  const ORD = L.FORM.map((f, i) => [f[0], i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);   // esquerda → direita
  const numeros = showIdols.map((_, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex(ORD.indexOf(i) + 1), transparent: true, depthTest: false })); sp.renderOrder = 10; sp.scale.setScalar(0.5); show.add(sp); return sp; });
  const sets = { show, gabinete: gab, rua, palacio: pal, escola: esc, praca: pr };
  const fundo = { show: [0x0a0a1e, 0.025], gabinete: [0xe8e2d4, 0], rua: [0x9ad0f0, 0.012], palacio: [0x8ac8f0, 0.008], escola: [0xf0e0b8, 0], praca: [0xb8a8e8, 0.02] };

  function renderFrame(t) {
    const { nome, cam } = L.shot(t), sname = L.SET_DE[nome], OX = L.SETX[sname];
    for (const [k, g] of Object.entries(sets)) g.visible = k === sname;
    const [bgc, fd] = fundo[sname]; scene.background = CEU[sname]; scene.fog = fd ? new THREE.FogExp2(bgc, fd) : null;
    const noite = sname === 'show' || (sname === 'praca' && false);
    hemi.intensity = noite ? 0.35 : 0.95; sun.intensity = noite ? 0.6 : (sname === 'praca' ? 1.6 : 2.2);
    hemi.color.setHex(noite ? 0x8a7ad8 : 0xcfe6ff);
    const b = L.beat(t);
    // ---- palco
    if (sname === 'show') {
      showIdols.forEach((p, i) => { const [fx, fz] = L.FORM[i]; p.root.position.set(fx * 1.3, 1.2, -3.2 - fz * 1.0); p.root.rotation.y = 0; p.pose(L.danca(t, i)); p.sash.visible = nome === 'final'; });
      feixes.forEach((f, i) => { f.rotation.z = 0.5 * Math.sin(t * 1.3 + i * 1.1); f.rotation.x = 0.3 + 0.25 * Math.sin(t * 0.9 + i); });
      const pulse = 0.5 + 0.5 * Math.abs(Math.sin(b * Math.PI));
      showLuzes.forEach((l, i) => { l.intensity = 30 * (0.4 + 0.6 * (Math.floor(b) % 3 === i ? 1 : 0.3)); });
      fas.forEach(([x, z, ph], i) => { const j = 0.12 * Math.abs(Math.sin(b * Math.PI + ph)); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.position.set(x, 0.55 + j, z); dm.updateMatrix(); corpos.setMatrixAt(i, dm.matrix); dm.position.set(x, 1.25 + j, z); dm.updateMatrix(); cabecas.setMatrixAt(i, dm.matrix); const sw = 0.35 * Math.sin(b * Math.PI * 0.5 + ph * 0.3); dm.position.set(x + 0.25 + sw * 0.4, 1.75 + j + 0.1 * pulse, z); dm.scale.setScalar(1 + 0.3 * pulse); dm.updateMatrix(); lsM.setMatrixAt(i, dm.matrix); });
      corpos.instanceMatrix.needsUpdate = cabecas.instanceMatrix.needsUpdate = lsM.instanceMatrix.needsUpdate = true;
      haze.forEach((h, i) => { h.material.opacity = 0.08 + 0.06 * Math.sin(t * 0.7 + i); h.position.x = -8 + i * 1.8 + 0.6 * Math.sin(t * 0.3 + i); });
      const fin = nome === 'final' && t > L.EV.enquete + 0.4, quem = ((Math.floor((t - L.EV.enquete - 0.4) / 0.55) % 7) + 7) % 7;
      spot.intensity = fin ? 120 : 0;
      showIdols.forEach((p, i) => { const sp = numeros[i]; sp.visible = fin && t > L.EV.enquete + 0.4 + i * 0.12; sp.position.set(p.root.position.x, p.root.position.y + 2.15 + 0.05 * Math.sin(t * 4 + i), p.root.position.z); sp.scale.setScalar(fin && ORD[quem] === i ? 0.62 : 0.46); });
      if (fin) { const al = showIdols[ORD[quem]].root.position; spot.target.position.set(al.x, 1.2, al.z); spot.position.set(al.x * 0.6, 9, al.z + 3); }
      confShow.p.visible = nome === 'show' || nome === 'final';
      moveConf(confShow, t, 0, [18, 10, -2], 9);
    }
    // ---- gabinete
    if (sname === 'gabinete') {
      gabIdols.forEach((p) => (p.root.visible = nome === 'cadeira'));
      mesas.visible = nome === 'segunda';
      faCadeira.root.visible = lsFa.visible = nome === 'quem';
      if (nome === 'cadeira') {
        const em = smooth(L.EV.empurra, L.EV.empurra + 0.5, t), cai = smooth(L.EV.cai, L.EV.cai + 0.3, t);
        gabIdols.forEach((p, i) => {
          if (i === 0) { p.root.position.set(0, 0.18, -3.3); p.root.rotation.y = 0; p.pose({ ...sentado, aLz: 0.4 * em, aRz: -0.4 * em, headY: 0.4 * Math.sin(t * 6) * em }); return; }
          const sx = i % 2 ? -1 : 1, row = Math.ceil(i / 2), x = sx * (0.35 + 0.35 * row) * (1 - 0.35 * em), z = -3.1 + 0.25 * row - 0.2 * em;
          p.root.position.set(x + 0.08 * Math.sin(t * 9 + i) * em, 0, z); p.root.rotation.y = -sx * (0.5 + 0.5 * em);
          p.pose({ aLx: -1.3 * em, aRx: -1.3 * em, torso: 0.25 * em, headY: 0.2 * Math.sin(t * 3 + i), lL: 0.3 * Math.sin(t * 9 + i) * em, lR: -0.3 * Math.sin(t * 9 + i) * em });
        });
        cadeira.rotation.z = 0.06 * Math.sin(t * 14) * em * (1 - cai); cadeira.position.y = 0;
        if (cai > 0) { gabIdols[0].root.position.y = 0.18 - 0.5 * cai; gabIdols[0].root.rotation.z = 0.5 * cai; }
      }
      if (nome === 'segunda') { const on = smooth(L.EV.segunda, L.EV.segunda + 0.4, t); func.forEach((f, i) => { f.root.rotation.y = Math.PI * 0.15 * Math.sin(i); f.pose(on > 0.5 ? L.danca(t, i % 3, 0.9) : { aLx: -0.9, aRx: -0.9, head: 0.2 }); }); }
      if (nome === 'quem') { faCadeira.root.position.set(0, 0.18, -3.3); faCadeira.pose({ ...sentado, aRx: -2.6 + 0.15 * Math.sin(t * 4), aRz: -0.2, head: -0.05 }); const mao = new THREE.Vector3(); faCadeira.armR.updateWorldMatrix(true, false); faCadeira.armR.localToWorld(mao.set(0, -0.56, 0)); lsFa.position.copy(gab.worldToLocal(mao)); lsFa.position.y -= 0.05; lsFa.rotation.z = 0.1 * Math.sin(t * 4); }
      cadeira.rotation.z = nome === 'cadeira' ? cadeira.rotation.z : 0;
    }
    // ---- rua / fila
    if (sname === 'rua') {
      const anda = (t - 17.9) * 0.35;
      for (let i = 0; i < NF; i++) { const u = clamp(i - anda * (i < 6 ? 0 : 1), 0, NF - 1), i0 = Math.floor(u), f = u - i0, a = filaPts[i0], c = filaPts[Math.min(NF - 1, i0 + 1)]; const x = lerp(a[0], c[0], f), z = lerp(a[1], c[1], f), j = 0.05 * Math.abs(Math.sin(t * 6 + i)); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.position.set(x, 0.55 + j, z); dm.updateMatrix(); filaC.setMatrixAt(i, dm.matrix); dm.position.set(x, 1.25 + j, z); dm.updateMatrix(); filaH.setMatrixAt(i, dm.matrix); dm.position.set(x + 0.26, 1.55 + 0.15 * Math.sin(t * 3 + i), z); dm.updateMatrix(); filaL.setMatrixAt(i, dm.matrix); }
      filaC.instanceMatrix.needsUpdate = filaH.instanceMatrix.needsUpdate = filaL.instanceMatrix.needsUpdate = true;
      const aperta = smooth(L.EV.voto - 0.4, L.EV.voto, t) * (1 - smooth(L.EV.voto + 0.3, L.EV.voto + 0.6, t));
      eleitora.pose({ aRx: -1.0 - 0.3 * aperta, aLx: -0.5, head: 0.35, torso: 0.15 });
      teclaVerde.material.color.setHex(aperta > 0.5 ? 0xffffff : 0x2ad84a);
      telaU.material.color.setHex(t > L.EV.voto ? 0xc8a8ff : 0xd8f0d8);
    }
    // ---- palácio
    if (sname === 'palacio') {
      const posse = nome === 'posse';
      palIdols.forEach((p, i) => { p.root.visible = posse; const [fx, fz] = L.FORM[i]; p.root.position.set(fx * 1.1, 0, 0.5 - fz * 0.9); p.root.rotation.y = 0; p.pose(t < L.EV.posse + 0.4 ? { aLz: 0.2, aRz: -0.2 } : L.danca(t, i)); p.sash.visible = true; });
      confPal.p.visible = posse && t > L.EV.confete; if (confPal.p.visible) moveConf(confPal, t, L.EV.confete, [14, 8], 8);
      aviao.visible = nome === 'turne';
      if (aviao.visible) { const p = L.aviaoPos(t); aviao.position.set(p[0], p[1], p[2]); aviao.rotation.set(0, -0.1, p[3]); }
    }
    // ---- escola
    if (sname === 'escola') {
      prof.root.rotation.y = 0.4 + 0.3 * Math.sin(t * 0.8); prof.pose({ aRx: -1.6, aRz: -0.3 + 0.2 * Math.sin(t * 3), headY: 0.3 * Math.sin(t * 1.2) });
      alunos.forEach((a, i) => { const lev = (Math.floor(t * 1.5) + i) % 5 === 0; a.pose({ ...sentado, aRz: lev ? -2.8 : -0.1, aRx: lev ? 0 : -0.4, head: 0.05 * Math.sin(t * 2 + i) }); a.root.position.y = 0.0; });
    }
    // ---- praça
    if (sname === 'praca') {
      const sobe = smooth(L.EV.estatua - 0.4, L.EV.estatua + 0.8, t);
      estatua.scale.setScalar(Math.max(0.001, 0.2 + 0.8 * sobe)); bola.material.emissiveIntensity = 0.8 + 0.5 * Math.abs(Math.sin(t * 3)); bolaLuz.intensity = 25 * sobe; brilho.material.opacity = 0.6 * sobe;
      let flash = 0; for (const f of L.EV.flash) if (t >= f && t < f + 0.12) flash = 1;
      turistas.forEach((tu, i) => tu.pose(i % 3 === 0 ? { aLx: -2.2, aRx: -2.2, head: -0.3 } : i % 3 === 1 ? { aRz: -2.6 + 0.3 * Math.sin(t * 6 + i), head: -0.3 } : L.danca(t, i, 0.7)));
      hemi.intensity = 0.95 + 0.8 * flash;
    }
    // câmera (coordenadas locais do set + offset)
    camera.position.set(cam[0][0] + OX, cam[0][1], cam[0][2]); camera.lookAt(cam[1][0] + OX, cam[1][1], cam[1][2]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    sun.position.set(cam[1][0] + OX + 8, 22, cam[1][2] + 12); sun.target.position.set(cam[1][0] + OX, 0, cam[1][2]);
    rim.position.set(cam[1][0] + OX - 6, 9, cam[1][2] - 14); rim.target.position.set(cam[1][0] + OX, 1, cam[1][2]); rim.intensity = sname === 'show' ? 1.4 : 0.7;
    renderer.render(scene, camera);
    return { canvas: glCanvas, info: { nome, set: sname } };
  }
  return { renderFrame };
}
