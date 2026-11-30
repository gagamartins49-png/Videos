// ============================================================================
//  Cena 3D low-poly do Short "E se o BTS estivesse no GTA 6?" (Projeto E se? #025)
//  Sets: estrada litorânea ao pôr do sol (conversível), cidade praiana com neon (fuga dos fãs,
//  NPCs dançando, polícia pedindo autógrafo, cidade cantando à noite), loja de roupas,
//  palco na praia à noite, mansão com piscina e helicóptero, pântano com o jacaré dançarino.
//  Tudo genérico e desenhado do zero — sem logos, mapas ou personagens oficiais.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { fabrica, andar, correr, sentado, pular, danca, FORM, IDOLS } from './boneco.js';

const { clamp, smooth, lerp } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  if (repeat) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(repeat[0], repeat[1]); }
  return tx;
}
const dotTex = () => canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const ceu = (stops) => canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = width, H = height;
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(Math.round(W * quality), Math.round(H * quality), false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 700);
  const scene = new THREE.Scene();
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, flatShading: true, ...extra });
  const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  const mesh = (geo, mat, x, y, z, par = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  const boneco = fabrica(THREE, std);
  const DOT = dotTex();
  const dm = new THREE.Object3D(), corC = new THREE.Color();

  const hemi = new THREE.HemisphereLight(0xffd8e8, 0x4a3a5a, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc89a, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 100 }); scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0x8ad8ff, 0.9); scene.add(rim, rim.target);

  // ------------------------------------------------------------ peças reutilizáveis
  const idols = (par, faixa = false) => IDOLS.map(([c, t, s], i) => { const b = boneco({ cabelo: c, terno: t, camisa: s, franja: i !== 1, estilo: i % 2 ? 'terno' : 'camiseta', calca: i % 2 ? null : 0x2a2a34 }); par.add(b.root); return b; });
  function palmeira(par, x, z, h = 6, inc = 0.25) {
    const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g);
    for (let k = 0; k < 7; k++) { const s = mesh(new THREE.CylinderGeometry(0.13 - k * 0.008, 0.17 - k * 0.008, h / 7 + 0.02, 6), std(0x9a7a5a), Math.sin(k / 7 * inc * 3) * k * 0.15, h / 14 + k * h / 7, 0, g); s.rotation.z = -inc * k / 7; }
    const topo = new THREE.Group(); topo.position.set(Math.sin(inc * 3) * 1.05, h, 0); g.add(topo);
    for (let k = 0; k < 8; k++) { const f = mesh(new THREE.ConeGeometry(0.35, 2.4, 4), std(k % 2 ? 0x2a9a4a : 0x3ab05a), 0, 0, 0, topo); f.rotation.set(Math.PI / 2 - 0.5, (k / 8) * Math.PI * 2, 0); f.position.set(Math.sin((k / 8) * Math.PI * 2) * 1.0, -0.3, Math.cos((k / 8) * Math.PI * 2) * 1.0); f.scale.set(1, 1, 0.25); f.lookAt(topo.position.x + Math.sin((k / 8) * Math.PI * 2) * 3 + x, h - 1.2, Math.cos((k / 8) * Math.PI * 2) * 3 + z); }
    return g;
  }
  function carro(par, cor = 0xff5aa8, conv = true) {
    const g = new THREE.Group(); par.add(g);
    const lat = std(cor, { roughness: 0.25, metalness: 0.4 });
    mesh(new THREE.BoxGeometry(4.2, 0.55, 1.9), lat, 0, 0.6, 0, g);
    mesh(new THREE.BoxGeometry(1.4, 0.18, 1.86), lat, 1.5, 0.95, 0, g).rotation.z = -0.12;
    mesh(new THREE.BoxGeometry(1.1, 0.2, 1.86), lat, -1.6, 0.95, 0, g);
    if (conv) { const vid = mesh(new THREE.BoxGeometry(0.06, 0.45, 1.7), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.45, roughness: 0.05 }), 0.75, 1.15, 0, g); vid.rotation.z = 0.5; }
    else { mesh(new THREE.BoxGeometry(2.0, 0.6, 1.7), new THREE.MeshStandardMaterial({ color: 0x1a2a3a, roughness: 0.1, metalness: 0.5, flatShading: true }), -0.2, 1.15, 0, g); }
    mesh(new THREE.BoxGeometry(2.2, 0.1, 1.6), std(0xf0e0d0), -0.3, 0.9, 0, g);
    for (const sx of [-1.35, 1.35]) for (const sz of [-0.95, 0.95]) { const r = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12), std(0x15151a), sx, 0.36, sz, g); r.rotation.x = Math.PI / 2; const cal = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8), std(0xd8d8e0, { metalness: 0.8, roughness: 0.2 }), sx, 0.36, sz, g); cal.rotation.x = Math.PI / 2; }
    for (const sz of [-0.6, 0.6]) { mesh(new THREE.BoxGeometry(0.05, 0.14, 0.32), glow(0xfff8d0), 2.11, 0.68, sz, g); mesh(new THREE.BoxGeometry(0.05, 0.12, 0.3), glow(0xff2a3a), -2.11, 0.7, sz, g); }
    return g;
  }
  // multidão instanciada (com lightsticks)
  function multidao(par, n, area, cores, alturaLS = 1.75) {
    const corpos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.23, 1.1, 6), std(0xffffff), n), cab = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 1), std(0xe0b090), n), ls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), glow(0xe0c8ff), n);
    const pts = []; for (let i = 0; i < n; i++) { const x = area[0] + hash(i) * area[1], z = area[2] + hash(i + 5) * area[3]; pts.push([x, z, hash(i + 9) * 6]); corpos.setColorAt(i, corC.set(cores[i % cores.length])); cab.setColorAt(i, corC.set([0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0][i % 4])); ls.setColorAt(i, corC.set(hash(i + 3) > 0.25 ? 0xe0c8ff : 0xff9ad8)); }
    par.add(corpos, cab, ls);
    return { pts, corpos, cab, ls, update(t, pulo = 0.12, lsOn = true) { const b = L.beat(t), pulse = 0.5 + 0.5 * Math.abs(Math.sin(b * Math.PI)); ls.visible = lsOn; pts.forEach(([x, z, ph], i) => { const j = pulo * Math.abs(Math.sin(b * Math.PI + ph)); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.position.set(x, 0.55 + j, z); dm.updateMatrix(); corpos.setMatrixAt(i, dm.matrix); dm.position.set(x, 1.25 + j, z); dm.updateMatrix(); cab.setMatrixAt(i, dm.matrix); const sw = 0.35 * Math.sin(b * Math.PI * 0.5 + ph * 0.3); dm.position.set(x + 0.25 + sw * 0.4, alturaLS + j + 0.1 * pulse, z); dm.scale.setScalar(1 + 0.3 * pulse); dm.updateMatrix(); ls.setMatrixAt(i, dm.matrix); }); corpos.instanceMatrix.needsUpdate = cab.instanceMatrix.needsUpdate = ls.instanceMatrix.needsUpdate = true; } };
  }
  const brilho = (par, cor, s, x, y, z, op = 0.5) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };

  // ============================================================ SET: estrada litorânea (x = 0)
  const estr = new THREE.Group(); estr.position.x = L.SETX.estrada; scene.add(estr);
  mesh(new THREE.PlaneGeometry(200, 40), std(0xe8cfa0), 0, 0, -14, estr).rotation.x = -Math.PI / 2;
  const marGeo = new THREE.PlaneGeometry(200, 80, 60, 20); marGeo.rotateX(-Math.PI / 2);
  const mar = mesh(marGeo, std(0x2a8ab8, { roughness: 0.15, metalness: 0.3 }), 0, -0.15, 44, estr); mar.castShadow = false;
  const marBase = Float32Array.from(marGeo.attributes.position.array);
  mesh(new THREE.PlaneGeometry(200, 5), std(0x3a3a44, { roughness: 0.6 }), 0, 0.01, 0, estr).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 40; i++) mesh(new THREE.PlaneGeometry(1.4, 0.12), glow(0xffe08a), -98 + i * 5, 0.02, 0, estr).rotation.x = -Math.PI / 2;
  mesh(new THREE.BoxGeometry(200, 0.25, 0.3), std(0xf0f0f0), 0, 0.3, 2.7, estr);
  for (let i = 0; i < 18; i++) palmeira(estr, -80 + i * 9.5 + hash(i) * 3, -4.5 - hash(i + 2) * 3, 5 + hash(i + 4) * 3, 0.2 + 0.2 * hash(i + 6));
  for (let i = 0; i < 12; i++) { const h = 6 + hash(i + 30) * 12; mesh(new THREE.BoxGeometry(5, h, 5), std([0xffb8c8, 0xa8e8ff, 0xfff0b8, 0xd8b8ff][i % 4]), -70 + i * 13, h / 2, -16 - hash(i) * 6, estr); }
  const sol = new THREE.Mesh(new THREE.CircleGeometry(9, 32), glow(0xffd080)); sol.position.set(0, 9, 120); sol.rotation.y = Math.PI; estr.add(sol);
  brilho(estr, 0xff9a5a, 60, 0, 10, 118, 0.7);
  const estrIdols = idols(estr);
  const conv = carro(estr, 0xff5aa8, true);
  const convIdols = idols(conv);

  // ============================================================ SET: cidade praiana com neon (x = 200)
  const cid = new THREE.Group(); cid.position.x = L.SETX.cidade; scene.add(cid);
  mesh(new THREE.PlaneGeometry(80, 120), std(0x5a5a66, { roughness: 0.55 }), 0, 0, -20, cid).rotation.x = -Math.PI / 2;
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(4, 0.18, 120), std(0xd8ccc0), sx * 6, 0.09, -20, cid);
  for (let i = 0; i < 24; i++) mesh(new THREE.PlaneGeometry(0.2, 1.6), glow(0xf0f0f0), 0, 0.02, 10 - i * 4, cid).rotation.x = -Math.PI / 2;
  const predCores = [0xffb8d0, 0x9ae8e0, 0xfff0b0, 0xd0b8ff, 0xffd0a0, 0xb8e0ff];
  const neonCores = [0xff3aa8, 0x3ae8ff, 0xffd23a, 0xa86aff];
  const janelas = []; const neons = [];
  for (let i = 0; i < 20; i++) {
    const sx = i % 2 ? 1 : -1, z = 8 - Math.floor(i / 2) * 7.5, h = 5 + hash(i) * 9, w = 6.5;
    const pr = mesh(new THREE.BoxGeometry(6, h, w), std(predCores[i % 6]), sx * 11.2, h / 2, z, cid);
    for (let f = 1; f < h - 1; f += 1.6) { const jm = mesh(new THREE.PlaneGeometry(4.6, 0.7), new THREE.MeshStandardMaterial({ color: 0x2a3a5a, emissive: 0xffd08a, emissiveIntensity: 0, roughness: 0.2, metalness: 0.4 }), sx * 8.18, f + 0.5, z, cid); jm.rotation.y = -sx * Math.PI / 2; janelas.push(jm); }
    const ne = mesh(new THREE.BoxGeometry(0.15, 0.25, 4.5), new THREE.MeshStandardMaterial({ color: neonCores[i % 4], emissive: neonCores[i % 4], emissiveIntensity: 1.2 }), sx * 8.15, Math.min(h - 0.6, 3.6), z, cid); neons.push(ne);
    mesh(new THREE.BoxGeometry(0.8, 0.08, 6), std(neonCores[(i + 1) % 4]), sx * 7.8, 2.6, z, cid);
  }
  for (let i = 0; i < 12; i++) palmeira(cid, (i % 2 ? 1 : -1) * 6.6, 10 - Math.floor(i / 2) * 11, 5.5 + hash(i + 50) * 1.5, 0.15);
  const cidIdols = idols(cid);
  // fãs que perseguem (articulados)
  const fas = Array.from({ length: 16 }, (_, i) => { const b = boneco({ cabelo: [0x2a1a12, 0x1a1a1a, 0x6a3a2a, 0xc89a5a, 0xff9ac8][i % 5], terno: 0xffffff, camisa: [0x8a5ad8, 0xc8a8ff, 0x2a2a34, 0xff8ad8][i % 4], calca: [0x2a3a6a, 0x1a1a24, 0x8a8aa8][i % 3], estilo: 'camiseta', longo: i % 3 !== 2, pele: [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0][i % 4] }); cid.add(b.root); return b; });
  // NPCs genéricos na calçada
  const npcs = Array.from({ length: 8 }, (_, i) => { const b = boneco({ cabelo: [0x1a1a1a, 0x6a4a2a, 0xc8c8c8, 0x2a1a12][i % 4], terno: 0xffffff, camisa: [0xffd23a, 0x3ab0ff, 0xff6a5a, 0x5ad88a, 0xffffff][i % 5], calca: [0x3a4a6a, 0xd8c8a0, 0x2a2a2a][i % 3], estilo: 'camiseta', bone: i % 3 === 0 ? [0xd84a4a, 0x2a6ad8][i % 2] : null, pele: [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0][i % 4] }); cid.add(b.root); return b; });
  const convCid = carro(cid, 0xff5aa8, true);
  const viatura = carro(cid, 0xf4f4f8, false);
  mesh(new THREE.BoxGeometry(4.24, 0.2, 1.94), std(0x1a2a6a), 0, 0.62, 0, viatura);
  const giroA = mesh(new THREE.BoxGeometry(0.3, 0.16, 0.5), glow(0xff2a3a), -0.2, 1.53, -0.35, viatura), giroB = mesh(new THREE.BoxGeometry(0.3, 0.16, 0.5), glow(0x2a6aff), -0.2, 1.53, 0.35, viatura);
  const luzA = new THREE.PointLight(0xff2a3a, 0, 10, 1.5), luzB = new THREE.PointLight(0x2a6aff, 0, 10, 1.5); luzA.position.set(-0.2, 2, -0.6); luzB.position.set(-0.2, 2, 0.6); viatura.add(luzA, luzB);
  const guarda = boneco({ cabelo: 0x2a1a12, terno: 0x1a2a5a, camisa: 0x1a2a5a, calca: 0x1a2a5a, estilo: 'policial', bone: 0x1a2a5a, pele: 0xc8946a }); cid.add(guarda.root);
  const papel = mesh(new THREE.BoxGeometry(0.22, 0.3, 0.01), std(0xffffff), 0, 0, 0, cid);
  const multCid = multidao(cid, 500, [-9, 18, -40, 52], [0x8a5ad8, 0xffffff, 0xff8ad8, 0x3ab0ff, 0xffd23a]);
  const feixes = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 30, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xd8c8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.y = 15; cid.add(m); return m; });

  // ============================================================ SET: loja de roupas (x = 400)
  const loja = new THREE.Group(); loja.position.x = L.SETX.loja; scene.add(loja);
  const pisoL = canvasTex(256, 256, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#f4eef4' : '#e0d4ec'; g.fillRect(x * 32, y * 32, 32, 32); } }, [8, 8]);
  mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: pisoL, roughness: 0.3, metalness: 0.1 }), 0, 0, 0, loja).rotation.x = -Math.PI / 2;
  mesh(new THREE.BoxGeometry(20, 6, 0.3), std(0xffe8f4), 0, 3, -3.5, loja); mesh(new THREE.BoxGeometry(0.3, 6, 20), std(0xffe8f4), -7, 3, 0, loja); mesh(new THREE.BoxGeometry(0.3, 6, 20), std(0xffe8f4), 7, 3, 0, loja);
  const placaL = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#1a1a24'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff8ad8'; g.font = '900 64px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LOJA DE ROUPAS', w / 2, h / 2 + 2); });
  mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshBasicMaterial({ map: placaL }), 0, 4.6, -3.33, loja);
  for (let k = 0; k < 2; k++) { const arara = new THREE.Group(); arara.position.set(k ? 4.6 : -4.6, 0, -2.2); loja.add(arara); mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), std(0xd8d8e0, { metalness: 0.8 }), 0, 1.7, 0, arara).rotation.z = Math.PI / 2; for (let j = 0; j < 9; j++) mesh(new THREE.BoxGeometry(0.06, 0.8, 0.5), std([0xff8ad8, 0x8ad8ff, 0xffd23a, 0x8a5ad8, 0xffffff, 0x2a2a34][j % 6]), -1.0 + j * 0.25, 1.25, 0, arara); }
  for (const sx of [-1, 1]) { mesh(new THREE.PlaneGeometry(1.4, 3.0), new THREE.MeshStandardMaterial({ color: 0xd8f0ff, roughness: 0.02, metalness: 0.9 }), sx * 6.8, 1.8, 0, loja).rotation.y = -sx * Math.PI / 2; }
  const lojaIdols = idols(loja);
  const lojaLuz = new THREE.PointLight(0xffffff, 0, 12, 1.4); lojaLuz.position.set(0, 4, 2); loja.add(lojaLuz);
  const ROUPAS = [[0xff8ad8, 0xffffff], [0x3ae8ff, 0x1a1a24], [0xffd23a, 0x2a2a34], [0x8a5ad8, 0xf2f2f6], [0xf2f2f6, 0xff3aa8]];

  // ============================================================ SET: palco na praia à noite (x = 600)
  const praia = new THREE.Group(); praia.position.x = L.SETX.praia; scene.add(praia);
  mesh(new THREE.PlaneGeometry(120, 120), std(0xc8b088), 0, 0, 10, praia).rotation.x = -Math.PI / 2;
  const mar2 = mesh(new THREE.PlaneGeometry(200, 80), std(0x1a3a6a, { roughness: 0.1, metalness: 0.5 }), 0, -0.05, -50, praia); mar2.rotation.x = -Math.PI / 2;
  mesh(new THREE.BoxGeometry(16, 1.2, 7), std(0x1a1a28, { metalness: 0.6, roughness: 0.22 }), 0, 0.6, -4, praia);
  mesh(new THREE.BoxGeometry(16.2, 0.06, 0.2), glow(0xff8ad8), 0, 1.2, -0.45, praia);
  const arcoTex = canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ff3aa8'); gr.addColorStop(0.5, '#8a5ad8'); gr.addColorStop(1, '#3ae8ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.95)'; g.font = '900 92px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SHOW SURPRESA', w / 2, h / 2 - 16); g.font = '700 34px monospace'; g.fillText('PRAIA • HOJE • GRÁTIS', w / 2, h / 2 + 58); });
  mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: arcoTex }), 0, 5.2, -7.4, praia).castShadow = false;
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.5, 9, 0.5), std(0x3a3a4a, { metalness: 0.5 }), sx * 7.6, 4.5, -7.2, praia);
  for (let i = 0; i < 10; i++) palmeira(praia, (i % 2 ? 1 : -1) * (11 + Math.floor(i / 2) * 4), -6 + hash(i) * 10, 6 + hash(i + 3) * 2, 0.25);
  const praiaIdols = idols(praia);
  const multPraia = multidao(praia, 1300, [-20, 40, 1.5, 34], [0x2a2a34, 0x8a5ad8, 0xf2f2f6, 0x5a3aa8, 0xff8ad8]);
  const feixeM = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const feixesP = [0xff8ad8, 0x8ad8ff, 0xc89aff, 0xff8ad8, 0x8ad8ff, 0xc89aff].map((c, i) => { const g = new THREE.Group(); g.position.set(-6.5 + i * 2.6, 8.6, -6.4); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 9, 16, 1, true), feixeM(c)); cone.position.y = -4.5; g.add(cone); praia.add(g); return g; });
  const praiaLuzes = [0xff70c0, 0xb070ff, 0x70c0ff].map((c, i) => { const l = new THREE.PointLight(c, 0, 18, 1.4); l.position.set(-4 + i * 4, 4, -1); praia.add(l); return l; });
  const lua = new THREE.Mesh(new THREE.CircleGeometry(4, 24), glow(0xfff4e0)); lua.position.set(-25, 30, -90); praia.add(lua); brilho(praia, 0xc8d8ff, 30, -25, 30, -89, 0.5);
  const spot = new THREE.SpotLight(0xffffff, 0, 20, 0.22, 0.5, 1.2); spot.position.set(0, 9, -1); praia.add(spot, spot.target);
  const numTex = (n) => canvasTex(128, 128, (g) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ff3aa8'; g.stroke(); g.fillStyle = '#2a1a4a'; g.font = '900 82px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 70); });
  const ORD = FORM.map((f, i) => [f[0], i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  const numeros = praiaIdols.map((_, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex(ORD.indexOf(i) + 1), transparent: true, depthTest: false })); sp.renderOrder = 10; praia.add(sp); return sp; });
  const confM = new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
  const mkConf = (n, par, cores) => { const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { corC.set(cores[i % cores.length]); col.set([corC.r, corC.g, corC.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, confM); p.frustumCulled = false; par.add(p); return { p, pos, n }; };
  const moveConf = (c, t, t0, area, alt) => { for (let i = 0; i < c.n; i++) { const fall = ((t - t0) * (0.8 + 0.6 * hash(i + 2)) + hash(i + 5) * alt) % alt; c.pos[i * 3] = (hash(i) - 0.5) * area[0] + 0.3 * Math.sin(t * 2 + i); c.pos[i * 3 + 1] = alt - fall; c.pos[i * 3 + 2] = (area[2] || 0) + (hash(i + 7) - 0.5) * area[1]; } c.p.geometry.attributes.position.needsUpdate = true; };
  const confPraia = mkConf(700, praia, [0xff8ad8, 0xffd23a, 0x8ad8ff, 0xffffff, 0xc89aff]);

  // ============================================================ SET: mansão (x = 800)
  const man = new THREE.Group(); man.position.x = L.SETX.mansao; scene.add(man);
  mesh(new THREE.PlaneGeometry(160, 160), std(0x5ab84a), 0, 0, 0, man).rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(14, 10), std(0xe8e0d0), 0, 0.02, -1, man).rotation.x = -Math.PI / 2;
  const piscina = mesh(new THREE.PlaneGeometry(7, 3.6), new THREE.MeshStandardMaterial({ color: 0x3ad8ff, roughness: 0.05, metalness: 0.2, emissive: 0x0a4a6a, flatShading: true }), 0, 0.04, -2.6, man); piscina.rotation.x = -Math.PI / 2;
  const vidroM = new THREE.MeshStandardMaterial({ color: 0x9ad0e8, roughness: 0.05, metalness: 0.6, emissive: 0x000000, flatShading: true });
  mesh(new THREE.BoxGeometry(16, 3.2, 7), std(0xf8f8f4), 0, 1.6, -11, man); mesh(new THREE.BoxGeometry(14.5, 2.4, 0.1), vidroM, 0, 1.6, -7.45, man);
  mesh(new THREE.BoxGeometry(11, 3.0, 6), std(0xf8f8f4), -2, 4.7, -11.5, man); mesh(new THREE.BoxGeometry(9.5, 2.2, 0.1), vidroM, -2, 4.7, -8.45, man);
  mesh(new THREE.BoxGeometry(17, 0.25, 8), std(0x2a2a34), 0, 3.3, -11, man);
  const heliporto = mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.1, 24), std(0x3a3a44), 3.5, 6.25, -11.5, man);
  const hTex = canvasTex(128, 128, (g) => { g.fillStyle = '#ffffff'; g.font = '900 100px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 64, 70); g.lineWidth = 6; g.strokeStyle = '#ffd23a'; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.stroke(); });
  const hP = mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: hTex, transparent: true }), 3.5, 6.31, -11.5, man); hP.rotation.x = -Math.PI / 2;
  mesh(new THREE.BoxGeometry(3, 2.6, 6), std(0xf8f8f4), 3.5, 4.6, -11.5, man);
  for (let i = 0; i < 8; i++) palmeira(man, (i % 2 ? 1 : -1) * (9 + Math.floor(i / 2) * 2.5), -4 + Math.floor(i / 2) * -2.5, 5.5, 0.2);
  const manIdols = idols(man);
  const heli = new THREE.Group(); man.add(heli);
  mesh(new THREE.SphereGeometry(1.0, 10, 8), std(0x1a1a24, { roughness: 0.3, metalness: 0.4 }), 0, 0, 0, heli).scale.set(1.5, 0.9, 0.9);
  mesh(new THREE.BoxGeometry(3, 0.25, 0.25), std(0x1a1a24), -2.2, 0.25, 0, heli);
  mesh(new THREE.SphereGeometry(0.62, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8ad8ff, roughness: 0.05, metalness: 0.5, flatShading: true }), 0.75, 0.15, 0, heli).scale.set(1, 0.8, 1.1);
  for (const sz of [-0.6, 0.6]) mesh(new THREE.BoxGeometry(2.2, 0.06, 0.06), std(0x8a8a8a), 0, -0.95, sz, heli);
  mesh(new THREE.BoxGeometry(1.0, 0.06, 0.4), std(0xff3aa8), -0.2, 0.5, 0.9, heli);
  const rotor = new THREE.Group(); rotor.position.y = 1.05; heli.add(rotor);
  for (let k = 0; k < 2; k++) mesh(new THREE.BoxGeometry(6, 0.04, 0.22), std(0x2a2a2a), 0, 0, 0, rotor).rotation.y = k * Math.PI / 2;
  const NOTAS = 500, notas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.01, 0.13), std(0x5ac85a), NOTAS); notas.castShadow = false; man.add(notas);

  // ============================================================ SET: pântano com o jacaré (x = 1000)
  const pan = new THREE.Group(); pan.position.x = L.SETX.pantano; scene.add(pan);
  const agua = mesh(new THREE.PlaneGeometry(120, 120), std(0x3a6a4a, { roughness: 0.45, metalness: 0.1 }), 0, -0.1, 0, pan); agua.rotation.x = -Math.PI / 2; agua.castShadow = false;
  for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(1.0, 0.1, 3.6), std(0x9a6a42), 0, 0.3, 0 - i * 0, pan).position.set(-4 + i * 1.02, 0.3, -1.2);
  for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 6), std(0x6a4a2a), -4 + i * 1.6, -0.2, i % 2 ? 0.6 : -3.0, pan);
  for (let i = 0; i < 22; i++) { const a = hash(i + 70) * Math.PI * 2, r = 10 + hash(i + 71) * 20, x = Math.cos(a) * r, z = Math.sin(a) * r - 8; mesh(new THREE.CylinderGeometry(0.2, 0.35, 4, 5), std(0x5a4a3a), x, 1.8, z, pan); mesh(new THREE.IcosahedronGeometry(2.2 + hash(i) * 1.2, 0), std(i % 2 ? 0x3a7a3a : 0x2a6a3a), x, 4.6, z, pan); }
  for (let i = 0; i < 12; i++) mesh(new THREE.CircleGeometry(0.45, 7), std(0x4a9a3a), (hash(i) - 0.5) * 16, -0.07, 2 + hash(i + 1) * 6, pan).rotation.x = -Math.PI / 2;
  const panIdols = idols(pan);
  const jac = new THREE.Group(); jac.scale.setScalar(1.3); pan.add(jac);
  const verde = std(0x4a7a3a), verdeC = std(0x8aa85a), dente = std(0xffffff);
  const corpoJ = mesh(new THREE.BoxGeometry(1.8, 0.45, 0.7), verde, 0, 0, 0, jac);
  for (let k = 0; k < 6; k++) mesh(new THREE.ConeGeometry(0.08, 0.16, 4), verde, -0.7 + k * 0.3, 0.28, 0, jac);
  mesh(new THREE.BoxGeometry(1.7, 0.1, 0.62), verdeC, 0, -0.24, 0, jac);
  const cabJ = new THREE.Group(); cabJ.position.set(0.9, 0.05, 0); jac.add(cabJ);
  mesh(new THREE.BoxGeometry(0.4, 0.38, 0.55), verde, 0.15, 0, 0, cabJ);
  const focinho = mesh(new THREE.BoxGeometry(0.8, 0.16, 0.42), verde, 0.7, 0.06, 0, cabJ);
  const mand = new THREE.Group(); mand.position.set(0.3, -0.06, 0); cabJ.add(mand); mesh(new THREE.BoxGeometry(0.85, 0.1, 0.4), verdeC, 0.42, -0.04, 0, mand);
  for (let k = 0; k < 5; k++) for (const sz of [-0.17, 0.17]) mesh(new THREE.ConeGeometry(0.025, 0.07, 4), dente, 0.4 + k * 0.14, -0.04, sz, cabJ).rotation.x = Math.PI;
  for (const sz of [-0.18, 0.18]) { mesh(new THREE.IcosahedronGeometry(0.08, 0), std(0xffe04a), 0.2, 0.24, sz, cabJ); mesh(new THREE.BoxGeometry(0.02, 0.09, 0.03), std(0x111111), 0.27, 0.24, sz * 1.15, cabJ); }
  const caudaJ = []; let pai = jac;
  for (let k = 0; k < 4; k++) { const s = new THREE.Group(); s.position.set(k ? -0.45 : -0.9, 0, 0); pai.add(s); mesh(new THREE.BoxGeometry(0.5, 0.36 - k * 0.07, 0.55 - k * 0.1), verde, -0.22, 0, 0, s); caudaJ.push(s); pai = s; }
  const patas = [[0.6, 0.38], [0.6, -0.38], [-0.6, 0.38], [-0.6, -0.38]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, -0.15, z); jac.add(p); mesh(new THREE.BoxGeometry(0.16, 0.38, 0.16), verde, 0, -0.18, 0, p); return p; });
  const oculosJ = mesh(new THREE.BoxGeometry(0.06, 0.1, 0.5), std(0x111111, { metalness: 0.6, roughness: 0.2 }), 0.3, 0.25, 0, cabJ);

  const sets = { estrada: estr, cidade: cid, loja, praia, mansao: man, pantano: pan };
  const CEU = {
    estrada: ceu([[0, '#3a2a7a'], [0.4, '#ff6a8a'], [0.75, '#ffb070'], [1, '#ffe0a0']]), cidade: ceu([[0, '#3a8ae8'], [0.6, '#9ad0f8'], [1, '#ffd8c0']]),
    cidadeNoite: ceu([[0, '#05030f'], [0.5, '#2a0f4a'], [1, '#8a2a7a']]), loja: ceu([[0, '#ffe8f4'], [1, '#ffe8f4']]), praia: ceu([[0, '#03030c'], [0.6, '#1a0f3a'], [1, '#4a1a5a']]),
    mansao: ceu([[0, '#2a7ae0'], [0.6, '#8ac8f8'], [1, '#fff0d8']]), pantano: ceu([[0, '#8a9ac8'], [0.6, '#e8b8a0'], [1, '#ffd8a0']]),
  };
  const fundo = { estrada: [0xffb090, 0.006], cidade: [0xb8d8f0, 0.012], loja: [0xffe8f4, 0], praia: [0x1a0f3a, 0.02], mansao: [0xb8d8f0, 0.006], pantano: [0xd8b8a0, 0.03] };

  function renderFrame(t) {
    const { nome, cam } = L.shot(t), sname = L.SET_DE[nome], OX = L.SETX[sname], nt = L.noite(nome), b = L.beat(t);
    for (const [k, g] of Object.entries(sets)) g.visible = k === sname;
    const [bgc, fd] = fundo[sname]; scene.background = sname === 'cidade' && nt ? CEU.cidadeNoite : CEU[sname];
    scene.fog = fd ? new THREE.FogExp2(nt && sname === 'cidade' ? 0x1a0f3a : bgc, fd) : null;
    const por = sname === 'estrada' || sname === 'pantano';
    hemi.intensity = nt ? 0.35 : 0.95; hemi.color.setHex(nt ? 0x8a7ad8 : (por ? 0xffc8d8 : 0xdfeeff)); hemi.groundColor.setHex(por ? 0x6a3a4a : 0x4a4a3a);
    sun.intensity = nt ? 0.4 : (por ? 2.0 : 2.4); sun.color.setHex(por ? 0xffa870 : 0xfff1d8);
    rim.color.setHex(por ? 0xff8ac8 : 0x8ad8ff);
    // ---- estrada (gancho + conversível)
    if (sname === 'estrada') {
      const p = marGeo.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 1] = marBase[i + 1] + 0.18 * Math.sin(p[i] * 0.3 + t * 1.6) + 0.12 * Math.sin(p[i + 2] * 0.5 + t * 1.1); marGeo.attributes.position.needsUpdate = true; marGeo.computeVertexNormals();
      const g = nome === 'gancho';
      estrIdols.forEach((p2, i) => { p2.root.visible = g; const [fx, fz] = FORM[i]; p2.root.position.set(fx * 1.1, 0, fz * -0.8 + 0.2); p2.root.rotation.y = 0; p2.pose(danca(t, i)); });
      conv.visible = nome === 'carro';
      if (conv.visible) {
        const x = L.carroX(t); conv.position.set(x, 0.02 * Math.sin(t * 20), 0.9); conv.rotation.y = 0;
        const lugares = [[0.3, 0.45], [0.3, -0.45], [-0.6, 0.6], [-0.6, 0], [-0.6, -0.6], [-1.65, 0.45], [-1.65, -0.45]];
        convIdols.forEach((p2, i) => { const [lx, lz] = lugares[i]; p2.root.position.set(lx, i >= 5 ? 1.05 : 0.55, lz); p2.root.rotation.y = Math.PI / 2; p2.pose(i === 0 ? { ...sentado, aLx: -1.1, aRx: -1.1, eL: 0.4, eR: 0.4 } : { ...sentado, aLz: 2.4 + 0.3 * Math.sin(t * 6 + i), aRz: -2.4 - 0.3 * Math.sin(t * 6 + i), eL: 0.3, eR: 0.3, headY: 0.3 * Math.sin(t * 2 + i) }); });
      }
    }
    // ---- cidade
    if (sname === 'cidade') {
      janelas.forEach((j, i) => (j.material.emissiveIntensity = nt ? (hash(i) > 0.3 ? 0.9 : 0.1) : 0));
      neons.forEach((n, i) => (n.material.emissiveIntensity = nt ? 2.4 : 1.0 + 0.3 * Math.sin(t * 4 + i)));
      const vis = (arr, v) => arr.forEach((o) => (o.root.visible = v));
      vis(cidIdols, ['chegada', 'fas', 'npcs', 'policia', 'fim'].includes(nome)); vis(fas, nome === 'fas'); vis(npcs, nome === 'npcs' || nome === 'fim');
      convCid.visible = nome === 'policia'; viatura.visible = nome === 'policia'; guarda.root.visible = nome === 'policia'; papel.visible = nome === 'policia' && t > L.EV.autografo;
      multCid.corpos.visible = multCid.cab.visible = nome === 'fim'; feixes.forEach((f) => (f.visible = nome === 'chegada'));
      if (nome === 'chegada') {
        cidIdols.forEach((p, i) => { const [fx, fz] = FORM[i]; const t0 = L.EV.spawn[i], u = clamp((t - t0) / 0.5); p.root.visible = t > t0 - 0.4; p.root.position.set(fx * 1.1, 6 * (1 - u) * (1 - u), -fz * 0.9); p.root.rotation.y = 0; p.pose(u < 1 ? { aLz: 0.6, aRz: -0.6, lL: -0.3, kL: 0.6, kR: 0.3 } : t < t0 + 0.4 ? { y: -0.25, kL: 0.9, kR: 0.9, lL: -0.5, lR: -0.5, torso: 0.3, eL: 0.5, eR: 0.5 } : { aLz: 0.15, aRz: -0.15, eL: 0.2, eR: 0.2, headY: 0.4 * Math.sin(t + i) }); });
        feixes.forEach((f, i) => { const [fx, fz] = FORM[i]; const t0 = L.EV.spawn[i]; f.position.set(fx * 1.1, 15, -fz * 0.9); f.material.opacity = 0.45 * clamp(1 - Math.abs(t - t0) / 0.6); });
      }
      if (nome === 'fas') {
        const z = L.fugaZ(t);
        cidIdols.forEach((p, i) => { const [fx, fz] = FORM[i]; p.root.position.set(fx * 0.9, 0, z - fz * 0.8 + 0.2 * Math.sin(t * 3 + i)); p.root.rotation.y = 0; p.pose({ ...correr(t, i * 0.7), headY: i % 3 === 0 ? 2.6 : 0 }); });
        fas.forEach((f, i) => { const row = Math.floor(i / 4), col = i % 4; f.root.position.set(-2.4 + col * 1.6 + 0.3 * hash(i), 0, z - 5.5 - row * 1.3 + 0.4 * Math.sin(t * 2 + i)); f.root.rotation.y = 0; f.pose({ ...correr(t, i * 1.3), aRz: i % 2 ? -2.6 : 0, aRx: i % 2 ? 0 : 0.9 * Math.sin(t * 11 + i * 1.3), eR: i % 2 ? 0.2 : 1.4 }); });
      }
      if (nome === 'npcs') {
        const zI = lerp(4, -8, smooth(22.6, 27.2, t));
        cidIdols.forEach((p, i) => { const [fx, fz] = FORM[i]; p.root.position.set(fx * 0.6, 0, zI - fz * 0.7); p.root.rotation.y = Math.PI; p.pose(andar(t, 0.8, i)); });
        npcs.forEach((n, i) => { const sx = i % 2 ? 1 : -1, z = 4 - Math.floor(i / 2) * 3.2; n.root.position.set(sx * 5.4, 0.18, z); n.root.rotation.y = -sx * Math.PI / 2; const viu = zI < z + 1.5; n.pose(viu ? danca(t, i % 3) : { aLz: 0.1, aRz: -0.1, headY: sx * 0.4 }); });
      }
      if (nome === 'policia') {
        convCid.position.set(-1.6, 0, 3.4); convCid.rotation.y = Math.PI / 2;
        viatura.position.set(1.8, 0, 1.2); viatura.rotation.y = Math.PI / 2 + 0.15;
        const pisca = Math.sin(t * 14) > 0; giroA.material.color.setHex(pisca ? 0xff2a3a : 0x3a0a0a); giroB.material.color.setHex(pisca ? 0x0a1a3a : 0x2a6aff); luzA.intensity = pisca ? 18 : 0; luzB.intensity = pisca ? 0 : 18;
        const anda = smooth(28.0, 29.2, t);
        guarda.root.position.set(lerp(2.6, 0.2, anda), 0, lerp(3.0, 4.6, anda)); guarda.root.rotation.y = lerp(-0.8, -Math.PI / 2 - 0.3, anda);
        const pede = t > L.EV.autografo; guarda.pose(anda < 1 ? andar(t, 0.7) : { aRx: pede ? -1.3 : 0, eR: 0.3, aLx: pede ? -0.9 : 0, eL: 1.2, head: 0.1, headY: 0 });
        guarda.root.updateMatrixWorld(true); const mao = new THREE.Vector3(); guarda.maoR.getWorldPosition(mao); papel.position.copy(cid.worldToLocal(mao)); papel.rotation.set(0, guarda.root.rotation.y, 0);
        cidIdols.forEach((p, i) => { const lugares = [[0.3, 0.45], [0.3, -0.45], [-0.6, 0.6], [-0.6, 0], [-0.6, -0.6], [-1.65, 0.45], [-1.65, -0.45]]; const [lx, lz] = lugares[i]; p.root.position.set(-1.6 - lz, i >= 5 ? 1.05 : 0.55, 3.4 + lx); p.root.rotation.y = Math.PI; p.pose({ ...sentado, aRx: i === 0 && pede ? -1.4 : -0.5, eR: 0.4, headY: i ? 0.8 : 1.2 }); });
      }
      if (nome === 'fim') {
        multCid.update(t, 0.15);
        cidIdols.forEach((p, i) => { const [fx, fz] = FORM[i]; p.root.position.set(fx * 1.0, 0.0, -2 - fz * 0.8); p.root.rotation.y = 0; p.pose(danca(t, i)); });
        npcs.forEach((n, i) => { const sx = i % 2 ? 1 : -1; n.root.position.set(sx * (3.2 + (i >> 1) * 0.7), 0, 1 - (i >> 1)); n.root.rotation.y = -sx * 0.3; n.pose(pular(t, i)); });
      }
    }
    // ---- loja
    if (sname === 'loja') {
      let k = 0; for (const r of L.EV.roupa) if (t >= r) k++;
      lojaIdols.forEach((p, i) => { const [fx, fz] = FORM[i]; p.root.position.set(fx * 0.95, 0, -fz * 0.6); p.root.rotation.y = 0; const [a, c] = ROUPAS[(k + (k ? 0 : i)) % ROUPAS.length]; p.mats.T.color.setHex(k ? a : IDOLS[i][1]); p.mats.C.color.setHex(k ? c : IDOLS[i][2]); p.pose(k ? { aLz: 0.2, aRz: -1.9, eR: 1.9, aLx: -0.2, eL: 0.6, headY: 0.2 * Math.sin(t * 2 + i), torsoZ: 0.06, dx: 0.06 } : { aLz: 0.15, aRz: -0.15, eL: 0.2, eR: 0.2 }); });
      const fl = L.EV.roupa.some((r) => t >= r && t < r + 0.12); lojaLuz.intensity = fl ? 60 : 6;
    }
    // ---- praia (show e final)
    if (sname === 'praia') {
      multPraia.update(t);
      praiaIdols.forEach((p, i) => { const [fx, fz] = FORM[i]; p.root.position.set(fx * 1.3, 1.2, -3.2 - fz); p.root.rotation.y = 0; p.pose(danca(t, i)); });
      feixesP.forEach((f, i) => { f.rotation.z = 0.5 * Math.sin(t * 1.3 + i * 1.1); f.rotation.x = 0.3 + 0.25 * Math.sin(t * 0.9 + i); });
      praiaLuzes.forEach((l, i) => { l.intensity = 30 * (0.4 + 0.6 * (Math.floor(b) % 3 === i ? 1 : 0.3)); });
      confPraia.p.visible = true; moveConf(confPraia, t, 31.8, [18, 10, -2], 9);
      const fin = nome === 'final' && t > L.EV.enquete + 0.4, quem = ((Math.floor((t - L.EV.enquete - 0.4) / 0.55) % 7) + 7) % 7;
      spot.intensity = fin ? 120 : 0;
      praiaIdols.forEach((p, i) => { const sp = numeros[i]; sp.visible = fin && t > L.EV.enquete + 0.4 + ORD.indexOf(i) * 0.12; sp.position.set(p.root.position.x, p.root.position.y + 2.15 + 0.05 * Math.sin(t * 4 + i), p.root.position.z); sp.scale.setScalar(fin && ORD[quem] === i ? 0.62 : 0.46); });
      if (fin) { const al = praiaIdols[ORD[quem]].root.position; spot.target.position.set(al.x, 1.2, al.z); spot.position.set(al.x * 0.6, 9, al.z + 3); }
    }
    // ---- mansão
    if (sname === 'mansao') {
      const p = L.heliPos(t); heli.position.set(p[0], p[1] + (nome === 'dinheiro' ? 20 : 0), p[2]); heli.rotation.set(0, -0.6 + 0.4 * smooth(L.EV.heli, 45.6, t), -0.08); rotor.rotation.y = t * 25;
      if (nome === 'mansao') { const u = smooth(L.EV.heli - 0.4, 45.0, t); heli.position.set(lerp(-6, 3.5, u), lerp(11, 7.4, u) + 0.1 * Math.sin(t * 3), lerp(-6, -11.5, u)); heli.rotation.set(0, -0.5 + 0.5 * u, 0.1 * (1 - u)); }
      manIdols.forEach((pp, i) => { const [fx, fz] = FORM[i]; pp.root.position.set(fx * 1.0, 0.02, 1.2 - fz * 0.6); pp.root.rotation.y = nome === 'mansao' ? Math.PI * 0.85 : 0; pp.pose(nome === 'dinheiro' ? pular(t, i) : { ...andar(t, 0.3, i), aRz: -2.4 + 0.4 * Math.sin(t * 5 + i), eR: 0.3 }); });
      notas.visible = nome === 'dinheiro';
      if (notas.visible) { for (let i = 0; i < NOTAS; i++) { const alt = 9, fall = ((t - L.EV.grana) * (0.9 + 0.5 * hash(i + 2)) + hash(i + 5) * alt) % alt, yy = t < L.EV.grana ? 99 : alt - fall; dm.position.set((hash(i) - 0.5) * 12 + 0.4 * Math.sin(t * 2 + i), yy, (hash(i + 7) - 0.5) * 8); dm.rotation.set(t * (1 + hash(i)) + i, t * 0.7 + i, 0.3 * Math.sin(t * 3 + i)); dm.scale.setScalar(1.6); dm.updateMatrix(); notas.setMatrixAt(i, dm.matrix); } notas.instanceMatrix.needsUpdate = true; }
    }
    // ---- pântano
    if (sname === 'pantano') {
      const ent = smooth(L.EV.jacare - 0.6, L.EV.jacare + 0.6, t), dan = t > L.EV.jacare + 0.8 ? 1 : 0;
      jac.position.set(lerp(-5.5, -2.7, ent), dan ? 0.75 + 0.06 * Math.sin(t * 6) : lerp(-0.2, 0.42, ent), lerp(2.6, -0.2, ent)); jac.rotation.set(0, lerp(-0.6, -Math.PI / 2 + 0.35, ent) + 0.25 * Math.sin(b * Math.PI) * dan, dan ? 1.0 + 0.1 * Math.sin(b * Math.PI * 2) : 0);
      cabJ.rotation.z = dan ? -0.8 + 0.2 * Math.sin(b * Math.PI) : 0.1 * Math.sin(t * 2); mand.rotation.z = -0.35 * Math.abs(Math.sin(t * 4)) * (dan ? 1 : 0.4);
      caudaJ.forEach((s, k) => (s.rotation.y = 0.35 * Math.sin(t * 5 - k * 0.8) * (dan ? 1.5 : 0.6)));
      patas.forEach((pt, k) => (pt.rotation.z = dan ? (k < 2 ? 1.2 + 0.4 * Math.sin(b * Math.PI + k) : -0.3) : 0.3 * Math.sin(t * 6 + k * 1.6)));
      oculosJ.visible = dan > 0;
      panIdols.forEach((p, i) => { const [fx, fz] = FORM[i]; p.root.position.set(0.1 + fx * 0.65, 0.35, -1.2 - fz * 0.45); p.root.rotation.y = -0.15; p.pose(dan ? danca(t, i) : { aLx: -0.4, aRx: -0.4, eL: 1.0, eR: 1.0, torso: -0.1, headY: 0.6 }); });
    }
    // câmera
    camera.position.set(cam[0][0] + OX, cam[0][1], cam[0][2]); camera.lookAt(cam[1][0] + OX, cam[1][1], cam[1][2]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    sun.position.set(cam[1][0] + OX + (por ? -4 : 8), por ? 10 : 22, cam[1][2] + (por ? 26 : 12)); sun.target.position.set(cam[1][0] + OX, 0, cam[1][2]);
    rim.position.set(cam[1][0] + OX - 6, 9, cam[1][2] - 14); rim.target.position.set(cam[1][0] + OX, 1, cam[1][2]); rim.intensity = nt ? 1.4 : 0.8;
    renderer.render(scene, camera);
    return { canvas: glCanvas, info: { nome, set: sname, noite: nt } };
  }
  return { renderFrame };
}
