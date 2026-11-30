// ============================================================================
//  Cena 3D low-poly do Short "E se as ARMYs fundassem um país?" (Projeto E se? #026)
//  Sets: oceano com a ilha roxa subindo e barcos chegando, gráfico de população com bonecos,
//  praça com bandeira, hino, "borahae" e fogos, cidade roxa sendo construída com telões de
//  recorde, campo de plantio (campanhas), aeroporto com a visita dos sete.
//  Tudo genérico e desenhado do zero — sem logos oficiais.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { fabrica, andar, sentado, pular, danca, FORM, IDOLS } from './boneco.js';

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
const ROXOS = [0x8a5ad8, 0xb08aff, 0x6a3ab8, 0xd8c8ff, 0xffffff, 0x2a2a34, 0xff8ad8];
const PELES = [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0];

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = width, H = height;
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(Math.round(W * quality), Math.round(H * quality), false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 800);
  const scene = new THREE.Scene();
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, flatShading: true, ...extra });
  const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  const mesh = (geo, mat, x, y, z, par = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  const boneco = fabrica(THREE, std);
  const DOT = dotTex();
  const dm = new THREE.Object3D(), corC = new THREE.Color();

  const hemi = new THREE.HemisphereLight(0xe8e0ff, 0x4a3a5a, 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0e0, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 }); scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0xc8a8ff, 0.9); scene.add(rim, rim.target);

  const fa = (i, extra = {}) => boneco({ cabelo: [0x2a1a12, 0x1a1a1a, 0x6a3a2a, 0xc89a5a, 0xff9ac8, 0xb08aff][i % 6], terno: 0xffffff, camisa: ROXOS[i % ROXOS.length], calca: [0x2a3a6a, 0x1a1a24, 0x8a8aa8, 0xd8c8ff][i % 4], estilo: 'camiseta', longo: i % 3 !== 2, pele: PELES[i % 4], ...extra });
  const idols = (par) => IDOLS.map(([c, t, s], i) => { const b = boneco({ cabelo: c, terno: t, camisa: s, franja: i !== 1, estilo: i % 2 ? 'terno' : 'camiseta', calca: i % 2 ? null : 0x2a2a34 }); par.add(b.root); return b; });
  function palmeira(par, x, z, h = 5, inc = 0.2) { const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); for (let k = 0; k < 6; k++) { const s = mesh(new THREE.CylinderGeometry(0.12, 0.16, h / 6 + 0.02, 6), std(0x9a7a5a), k * inc * 0.15, h / 12 + k * h / 6, 0, g); s.rotation.z = -inc * k / 6; } const topo = new THREE.Group(); topo.position.set(inc * 0.9, h, 0); g.add(topo); for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const f = mesh(new THREE.ConeGeometry(0.32, 2.2, 4), std(k % 2 ? 0x2a9a4a : 0x3ab05a), Math.sin(a) * 0.9, -0.3, Math.cos(a) * 0.9, topo); f.scale.set(1, 1, 0.25); f.rotation.set(Math.PI / 2 - 0.5, a, 0); } return g; }
  function multidao(par, n, area, alturaLS = 1.75, cores = ROXOS) {
    const corpos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.23, 1.1, 6), std(0xffffff), n), cab = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 1), std(0xffffff), n), ls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), glow(0xe0c8ff), n);
    const pts = []; for (let i = 0; i < n; i++) { pts.push([area[0] + hash(i) * area[1], area[2] + hash(i + 5) * area[3], hash(i + 9) * 6]); corpos.setColorAt(i, corC.set(cores[i % cores.length])); cab.setColorAt(i, corC.set(PELES[i % 4])); ls.setColorAt(i, corC.set(hash(i + 3) > 0.25 ? 0xe0c8ff : 0xff9ad8)); }
    par.add(corpos, cab, ls);
    return { corpos, cab, ls, pts, update(t, pulo = 0.12, lsOn = true, frac = 1) { const b = L.beat(t), pulse = 0.5 + 0.5 * Math.abs(Math.sin(b * Math.PI)); ls.visible = lsOn; pts.forEach(([x, z, ph], i) => { const on = hash(i + 13) < frac; const j = pulo * Math.abs(Math.sin(b * Math.PI + ph)); dm.rotation.set(0, 0, 0); dm.scale.setScalar(on ? 1 : 0.0001); dm.position.set(x, 0.55 + j, z); dm.updateMatrix(); corpos.setMatrixAt(i, dm.matrix); dm.position.set(x, 1.25 + j, z); dm.updateMatrix(); cab.setMatrixAt(i, dm.matrix); const sw = 0.35 * Math.sin(b * Math.PI * 0.5 + ph * 0.3); dm.position.set(x + 0.25 + sw * 0.4, alturaLS + j + 0.1 * pulse, z); dm.scale.setScalar(on ? 1 + 0.3 * pulse : 0.0001); dm.updateMatrix(); ls.setMatrixAt(i, dm.matrix); }); corpos.instanceMatrix.needsUpdate = cab.instanceMatrix.needsUpdate = ls.instanceMatrix.needsUpdate = true; } };
  }
  const bandeiraTex = canvasTex(512, 340, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#6a3ab8'); gr.addColorStop(1, '#a87aff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.translate(w / 2, h / 2 + 6); g.beginPath(); const r = 70; g.moveTo(0, r * 0.7); g.bezierCurveTo(-r * 1.6, -r * 0.4, -r * 0.7, -r * 1.5, 0, -r * 0.6); g.bezierCurveTo(r * 0.7, -r * 1.5, r * 1.6, -r * 0.4, 0, r * 0.7); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0); for (let k = 0; k < 7; k++) { const a = Math.PI + (k / 6) * Math.PI; const x = w / 2 + Math.cos(a) * 150, y = h / 2 + 10 + Math.sin(a) * 120; g.beginPath(); for (let p = 0; p < 10; p++) { const rr = p % 2 ? 7 : 16, aa = (p / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } g.fill(); } });
  function bandeira(par, x, z, h, w = 3.6) { const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); mesh(new THREE.CylinderGeometry(0.06, 0.08, h, 8), std(0xd8d8e0, { metalness: 0.7, roughness: 0.3 }), 0, h / 2, 0, g); mesh(new THREE.IcosahedronGeometry(0.12, 1), std(0xffd23a, { metalness: 0.7, roughness: 0.3 }), 0, h + 0.1, 0, g); const geo = new THREE.PlaneGeometry(w, w * 0.66, 14, 5); const pano = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bandeiraTex, side: THREE.DoubleSide, roughness: 0.8 })); pano.castShadow = true; g.add(pano); return { g, pano, base: Float32Array.from(geo.attributes.position.array), h, w }; }
  const ondula = (bd, t, y) => { const p = bd.pano.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 2] = bd.base[i + 2] + 0.22 * Math.sin(p[i] * 1.6 - t * 5) * ((p[i] + bd.w / 2) / bd.w); bd.pano.geometry.attributes.position.needsUpdate = true; bd.pano.geometry.computeVertexNormals(); bd.pano.position.set(bd.w / 2 + 0.06, y, 0); };
  const confM = new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });

  // ============================================================ SET: oceano e ilha (x = 0)
  const oce = new THREE.Group(); oce.position.x = L.SETX.oceano; scene.add(oce);
  const marGeo = new THREE.PlaneGeometry(300, 300, 70, 70); marGeo.rotateX(-Math.PI / 2);
  const mar = mesh(marGeo, std(0x2a7ac8, { roughness: 0.2, metalness: 0.25 }), 0, 0, 0, oce); mar.castShadow = false;
  const marBase = Float32Array.from(marGeo.attributes.position.array);
  const ilha = new THREE.Group(); oce.add(ilha);
  const ilhaGeo = new THREE.CylinderGeometry(9, 12, 4, 14, 3); { const p = ilhaGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); const n = 0.8 + 0.4 * hash(Math.round(x * 3) * 7 + Math.round(z * 3)); p.setX(i, x * n); p.setZ(i, z * (0.85 + 0.3 * hash(Math.round(x * 5) + 3))); if (y > 1.9) p.setY(i, y + 0.6 * hash(i)); } ilhaGeo.computeVertexNormals(); }
  mesh(ilhaGeo, std(0xe8d0a0), 0, -1.2, 0, ilha);
  const grama = mesh(new THREE.CylinderGeometry(7, 8.5, 1.2, 12), std(0x6ac85a), 0, 1.3, -0.5, ilha);
  const morro = mesh(new THREE.ConeGeometry(4.5, 5, 7), std(0x8a5ad8), -2.5, 4.2, -3, ilha); mesh(new THREE.ConeGeometry(1.4, 1.2, 7), std(0xffffff), -2.5, 6.2, -3, ilha);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3; palmeira(ilha, Math.cos(a) * 7.2, Math.sin(a) * 6.4, 3.5 + hash(i) * 1.5, 0.25).position.y = 1.9; }
  const bdIlha = bandeira(ilha, 3, 1.5, 4.2, 2.4); bdIlha.g.position.y = 1.9;
  const barcos = Array.from({ length: 10 }, (_, i) => { const g = new THREE.Group(); oce.add(g); mesh(new THREE.BoxGeometry(2.6, 0.5, 1.1), std([0xffffff, 0xd8c8ff, 0xff8ad8][i % 3]), 0, 0.25, 0, g); mesh(new THREE.ConeGeometry(0.55, 1, 4), std([0xffffff, 0xd8c8ff, 0xff8ad8][i % 3]), 1.6, 0.25, 0, g).rotation.z = -Math.PI / 2; mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 5), std(0x8a6a4a), -0.2, 1.4, 0, g); const vela = mesh(new THREE.ConeGeometry(0.9, 1.8, 3), std(0x8a5ad8), 0.2, 1.5, 0, g); vela.scale.set(0.3, 1, 1); for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.5, 6), std(ROXOS[(i + k) % 7]), -0.9 + k * 0.5, 0.75, 0, g); return g; });
  const sol = new THREE.Mesh(new THREE.CircleGeometry(10, 32), glow(0xffe0b0)); sol.position.set(-60, 30, -200); sol.lookAt(0, 30, 0); oce.add(sol);

  // ============================================================ SET: gráfico de população (x = 200)
  const gra = new THREE.Group(); gra.position.x = L.SETX.grafico; scene.add(gra);
  mesh(new THREE.PlaneGeometry(80, 80), std(0x1a1630), 0, 0, 0, gra).rotation.x = -Math.PI / 2;
  const grade = new THREE.GridHelper(80, 40, 0x5a4a8a, 0x2a2450); grade.position.y = 0.01; gra.add(grade);
  const barras = L.BARRAS.map(([nome, v, rot], i) => {
    const g = new THREE.Group(); g.position.set(-5.6 + i * 3.4, 0, 0); gra.add(g);
    const cor = i === 2 ? 0xb08aff : [0x5ab0ff, 0x5ad88a][i];
    const bar = mesh(new THREE.BoxGeometry(2.4, 1, 2.4), std(cor, { roughness: 0.3, metalness: 0.2, emissive: i === 2 ? 0x2a0a5a : 0x000000 }), 0, 0.5, 0, g);
    const lbl = canvasTex(512, 160, (c, w, h) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 78px Anton, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nome, w / 2, 52); c.font = '700 46px monospace'; c.fillStyle = i === 2 ? '#d8c8ff' : '#cfe0ff'; c.fillText(rot, w / 2, 122); });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.15), new THREE.MeshBasicMaterial({ map: lbl, transparent: true })); pl.position.set(0, 0.7, 1.6); g.add(pl);
    const topo = Array.from({ length: 5 }, (_, k) => { const b = i === 2 ? fa(k) : boneco({ cabelo: [0x2a1a12, 0x6a4a2a, 0x1a1a1a][k % 3], terno: 0xffffff, camisa: [0x5ab0ff, 0x5ad88a][i], calca: 0x2a3a6a, estilo: 'camiseta', pele: PELES[k % 4] }); b.root.scale.setScalar(0.55); g.add(b.root); return b; });
    return { g, bar, v, topo, pl };
  });
  const confGra = (() => { const n = 400, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { corC.set(ROXOS[i % 7]); col.set([corC.r, corC.g, corC.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, confM); p.frustumCulled = false; gra.add(p); return { p, pos, n }; })();

  // ============================================================ SET: praça (x = 400)
  const pr = new THREE.Group(); pr.position.x = L.SETX.praca; scene.add(pr);
  const piso = canvasTex(256, 256, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#ece6f4' : '#cfc4e4'; g.fillRect(x * 32, y * 32, 32, 32); } }, [14, 14]);
  mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ map: piso, roughness: 0.7 }), 0, 0, 0, pr).rotation.x = -Math.PI / 2;
  mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.6, 10), std(0xf4f0fa), 0, 0.3, -2, pr);
  const bdPr = bandeira(pr, 0, -2, 11, 4.2); bdPr.g.position.y = 0.6;
  for (let i = 0; i < 6; i++) { const sx = i % 2 ? 1 : -1, z = -10 - Math.floor(i / 2) * 7; const h = 8 + hash(i) * 8; mesh(new THREE.BoxGeometry(7, h, 6), std([0xf4f0fa, 0xd8c8ff, 0xb08aff][i % 3]), sx * 12, h / 2, z, pr); }
  mesh(new THREE.BoxGeometry(18, 7, 4), std(0xf4f0fa), 0, 3.5, -16, pr); for (let k = 0; k < 8; k++) mesh(new THREE.CylinderGeometry(0.3, 0.35, 7, 8), std(0xffffff), -7 + k * 2, 3.5, -13.8, pr);
  const multPr = multidao(pr, 1400, [-22, 44, -9, 30]);
  const duas = [fa(1, { longo: true }), fa(4, { longo: true, cabelo: 0x1a1a1a })]; duas.forEach((d) => pr.add(d.root));
  const fogos = (() => { const n = 6 * 90, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { corC.set([0xb08aff, 0xffd23a, 0xff8ad8, 0x8ad8ff, 0xffffff, 0xd8c8ff][Math.floor(i / 90)]); col.set([corC.r, corC.g, corC.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; pr.add(p); return { p, pos }; })();
  const fogoLuz = new THREE.PointLight(0xd8b8ff, 0, 60, 1.2); fogoLuz.position.set(0, 18, -10); pr.add(fogoLuz);
  const prIdols = idols(pr);

  // ============================================================ SET: cidade roxa (x = 600)
  const cid = new THREE.Group(); cid.position.x = L.SETX.cidade; scene.add(cid);
  mesh(new THREE.PlaneGeometry(140, 140), std(0x8ac86a), 0, 0, 0, cid).rotation.x = -Math.PI / 2;
  for (const [w, h, x, z] of [[80, 3, 0, 4], [3, 80, 0, 0]]) mesh(new THREE.PlaneGeometry(w, h), std(0x4a4a58), x, 0.01, z, cid).rotation.x = -Math.PI / 2;
  const predios = [];
  for (let i = 0; i < 46; i++) { const gx = (i % 8) - 3.5, gz = Math.floor(i / 8) - 3.5; const x = gx * 6.5 + (gx > 0 ? 1 : -1) * 1.5, z = gz * 6.5 + (gz > 0 ? 1 : -1) * 1.5 - 4; if (Math.abs(x) < 6 && z > -14) continue; const h = 4 + hash(i) * 16; const pd = mesh(new THREE.BoxGeometry(4.6, h, 4.6), new THREE.MeshStandardMaterial({ color: [0xf4f0fa, 0xd8c8ff, 0xb08aff, 0x8a5ad8, 0xffffff][i % 5], roughness: 0.5, metalness: 0.1, flatShading: true, emissive: 0x2a1050, emissiveIntensity: 0 }), x, h / 2, z, cid); pd.userData = { h, t0: L.EV.predios[0] + hash(i + 3) * (L.EV.predios[1] - L.EV.predios[0] - 0.8) }; mesh(new THREE.BoxGeometry(4.8, 0.3, 4.8), std(0xffffff), 0, h / 2 + 0.15, 0, pd).castShadow = false; predios.push(pd); }
  const guindastes = Array.from({ length: 4 }, (_, i) => { const g = new THREE.Group(); g.position.set([-10, 12, -14, 8][i], 0, [-12, -16, 6, 8][i]); cid.add(g); mesh(new THREE.BoxGeometry(0.4, 18, 0.4), std(0xffd23a), 0, 9, 0, g); const br = new THREE.Group(); br.position.y = 18; g.add(br); mesh(new THREE.BoxGeometry(12, 0.4, 0.4), std(0xffd23a), 3, 0, 0, br); return br; });
  const telaTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#120a24'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '900 72px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.fillText('PARADA MUSICAL', w / 2, 90); const hs = [120, 170, 150, 230, 300, 360]; hs.forEach((v, k) => { g.fillStyle = k === 5 ? '#b08aff' : '#5a4a8a'; g.fillRect(40 + k * 74, 460 - v, 56, v); }); g.fillStyle = '#ffd23a'; g.font = '900 88px Anton, Impact, sans-serif'; g.fillText('Nº 1', w - 120, 200); });
  const telao = mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: telaTex }), 0, 9, -9.9, cid); telao.castShadow = false;
  mesh(new THREE.BoxGeometry(10, 18, 2), std(0x2a2a34), 0, 9, -11, cid);
  const multCid = multidao(cid, 220, [-6, 12, -6, 12]);

  // ============================================================ SET: campo (plantio) (x = 800)
  const cam2 = new THREE.Group(); cam2.position.x = L.SETX.campo; scene.add(cam2);
  mesh(new THREE.PlaneGeometry(140, 140), std(0x7ab85a), 0, 0, 0, cam2).rotation.x = -Math.PI / 2;
  for (let r = 0; r < 6; r++) mesh(new THREE.PlaneGeometry(30, 0.8), std(0x6a4a2a), 0, 0.01, -6 + r * 2.4, cam2).rotation.x = -Math.PI / 2;
  const mudas = Array.from({ length: 30 }, (_, i) => { const g = new THREE.Group(); g.position.set(-9 + (i % 10) * 2, 0, -6 + Math.floor(i / 10) * 4.8); cam2.add(g); mesh(new THREE.CylinderGeometry(0.06, 0.1, 1, 5), std(0x6a4a2a), 0, 0.5, 0, g); mesh(new THREE.IcosahedronGeometry(0.6, 0), std(i % 2 ? 0x3a9a3a : 0x4ab04a), 0, 1.2, 0, g); return g; });
  const voluntarias = Array.from({ length: 8 }, (_, i) => { const b = fa(i); cam2.add(b.root); return b; });
  const caixa = new THREE.Group(); caixa.position.set(3, 0, 2.5); cam2.add(caixa); mesh(new THREE.BoxGeometry(1.2, 1.0, 0.8), std(0xb08aff), 0, 0.5, 0, caixa);
  const cxTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#fff'; g.font = '900 54px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DOAÇÕES', w / 2, h / 2); });
  const cxp = mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshBasicMaterial({ map: cxTex, transparent: true }), 0, 0.55, 0.41, caixa); cxp.castShadow = false;
  const coracoes = Array.from({ length: 14 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (g) => { g.fillStyle = '#ff6aa8'; g.translate(32, 36); g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-30, -6, -14, -30, 0, -12); g.bezierCurveTo(14, -30, 30, -6, 0, 14); g.fill(); }), transparent: true, depthWrite: false })); cam2.add(s); return s; });

  // ============================================================ SET: aeroporto (x = 1000)
  const aer = new THREE.Group(); aer.position.x = L.SETX.aeroporto; scene.add(aer);
  mesh(new THREE.PlaneGeometry(200, 200), std(0x7ab85a), 0, 0, 0, aer).rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(200, 10), std(0x3a3a44, { roughness: 0.6 }), 0, 0.01, -2, aer).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 30; i++) mesh(new THREE.PlaneGeometry(3, 0.3), glow(0xffffff), -90 + i * 6, 0.02, -2, aer).rotation.x = -Math.PI / 2;
  mesh(new THREE.BoxGeometry(60, 1.4, 0.1), new THREE.MeshStandardMaterial({ color: 0xd8d8e0, transparent: true, opacity: 0.5, metalness: 0.6, roughness: 0.4 }), 0, 0.7, 4.5, aer);
  const multAer = multidao(aer, 900, [-30, 60, 5, 20]);
  const aviao = new THREE.Group(); aer.add(aviao);
  const fus = mesh(new THREE.CylinderGeometry(1.0, 0.8, 13, 12), std(0xf4f4f8), 0, 0, 0, aviao); fus.rotation.z = Math.PI / 2;
  mesh(new THREE.SphereGeometry(1.0, 12, 8), std(0xf4f4f8), 6.5, 0, 0, aviao).scale.set(1.3, 1, 1);
  mesh(new THREE.BoxGeometry(12.6, 0.4, 2.0), std(0x8a5ad8), 0, -0.6, 0, aviao).scale.set(1, 1, 1.0);
  for (let k = 0; k < 12; k++) mesh(new THREE.BoxGeometry(0.3, 0.28, 2.04), glow(0x2a3a5a), -4.4 + k * 0.8, 0.35, 0, aviao);
  mesh(new THREE.BoxGeometry(3.4, 0.16, 13), std(0xd8d8e0), 0.4, -0.3, 0, aviao);
  mesh(new THREE.BoxGeometry(2, 2.8, 0.16), std(0x8a5ad8), -5.8, 1.6, 0, aviao); mesh(new THREE.BoxGeometry(1.4, 0.14, 4.6), std(0xd8d8e0), -5.8, 0.3, 0, aviao);
  for (const sz of [-2.4, 2.4]) { const tb = mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 10), std(0x9a9aa8, { metalness: 0.6 }), 0.8, -0.8, sz, aviao); tb.rotation.z = Math.PI / 2; }
  for (const [x, z] of [[3.5, 0], [-0.5, -1.5], [-0.5, 1.5]]) mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.25, 10), std(0x15151a), x, -1.35, z, aviao).rotation.x = Math.PI / 2;
  const escada = new THREE.Group(); aer.add(escada); for (let k = 0; k < 8; k++) mesh(new THREE.BoxGeometry(1.2, 0.12, 0.35), std(0xd8d8e0), 0, 0.16 + k * 0.16, -k * 0.32, escada);
  mesh(new THREE.BoxGeometry(1.4, 0.1, 2.6), std(0x8a5ad8), 0, 0.05, 1.8, aer).name = 'tapete';
  const aerIdols = idols(aer);

  const sets = { oceano: oce, grafico: gra, praca: pr, cidade: cid, campo: cam2, aeroporto: aer };
  const CEU = {
    oceano: ceu([[0, '#2a3a8a'], [0.45, '#8a7ad8'], [0.8, '#ffb8c8'], [1, '#ffe0c0']]), grafico: ceu([[0, '#0a0818'], [1, '#2a1a4a']]),
    praca: ceu([[0, '#3a7ae0'], [0.6, '#a8c8f8'], [1, '#f0e0ff']]), pracaNoite: ceu([[0, '#03020c'], [0.6, '#1a0f3a'], [1, '#4a1a6a']]),
    cidade: ceu([[0, '#3a7ae0'], [0.6, '#a8c8f8'], [1, '#ffe8f0']]), campo: ceu([[0, '#4a9ae8'], [0.7, '#b8e0f8'], [1, '#fff4d8']]), aeroporto: ceu([[0, '#5a8ae8'], [0.6, '#c8b8f0'], [1, '#ffd8c8']]),
  };
  const fundo = { oceano: [0xd8b8d8, 0.006], grafico: [0x120a24, 0.02], praca: [0xd8d8f0, 0.01], cidade: [0xd8e0f0, 0.008], campo: [0xd8e8f0, 0.008], aeroporto: [0xe0d0e8, 0.006] };

  function renderFrame(t) {
    const { nome, cam } = L.shot(t), sname = L.SET_DE[nome], OX = L.SETX[sname], nt = L.noite(nome), b = L.beat(t);
    for (const [k, g] of Object.entries(sets)) g.visible = k === sname;
    const [bgc, fd] = fundo[sname]; scene.background = sname === 'praca' && nt ? CEU.pracaNoite : CEU[sname];
    scene.fog = fd ? new THREE.FogExp2(nt ? 0x1a0f3a : bgc, fd) : null;
    hemi.intensity = nt ? 0.35 : (sname === 'grafico' ? 0.6 : 0.95); hemi.color.setHex(nt ? 0x8a7ad8 : 0xe8e0ff);
    sun.intensity = nt ? 0.3 : (sname === 'grafico' ? 1.4 : 2.3); sun.color.setHex(sname === 'oceano' ? 0xffc8a8 : 0xfff0e0);
    // ---- oceano
    if (sname === 'oceano') {
      const p = marGeo.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 1] = marBase[i + 1] + 0.25 * Math.sin(p[i] * 0.25 + t * 1.4) + 0.18 * Math.sin(p[i + 2] * 0.3 + t * 1.1); marGeo.attributes.position.needsUpdate = true; marGeo.computeVertexNormals();
      const s = L.ilhaSobe(t); ilha.position.y = lerp(-7.5, 0, s) + 0.15 * Math.sin(t * 9) * (s > 0.02 && s < 0.98 ? 1 : 0);
      ondula(bdIlha, t, 4.2 - 0.8);
      barcos.forEach((bc, i) => { bc.visible = nome === 'povo'; const a = (i / 10) * Math.PI * 2 + 0.4, u = smooth(L.EV.barcos + i * 0.12, 13.2, t), r = lerp(40, 12.5, u); bc.position.set(Math.cos(a) * r, 0.1 * Math.sin(t * 2 + i), Math.sin(a) * r); bc.rotation.y = -a + Math.PI; });
    }
    // ---- gráfico
    if (sname === 'grafico') {
      barras.forEach((br, i) => { const u = smooth(L.EV.barras[0] + i * 0.5, L.EV.barras[1] + i * 0.3, t), h = Math.max(0.05, br.v * 0.22 * u); br.bar.scale.y = h; br.bar.position.y = h / 2; br.pl.position.set(0, Math.max(0.7, h - 0.8), 1.25); br.pl.visible = u > 0.3; br.topo.forEach((bo, k) => { bo.root.position.set(-0.9 + k * 0.45, h, 0.2 * (k % 2)); bo.pose(i === 2 && t > L.EV.ultrapassa ? pular(t, k) : { aLz: 0.2, aRz: -0.2 }); }); });
      confGra.p.visible = t > L.EV.ultrapassa; if (confGra.p.visible) for (let i = 0; i < confGra.n; i++) { const fall = ((t - L.EV.ultrapassa) * (0.8 + 0.6 * hash(i + 2)) + hash(i + 5) * 14) % 14; confGra.pos[i * 3] = 1.2 + (hash(i) - 0.5) * 6; confGra.pos[i * 3 + 1] = 14 - fall; confGra.pos[i * 3 + 2] = (hash(i + 7) - 0.5) * 4; } confGra.p.geometry.attributes.position.needsUpdate = true;
    }
    // ---- praça
    if (sname === 'praca') {
      const sobe = smooth(L.EV.bandeira[0], L.EV.bandeira[1], t); ondula(bdPr, t, nome === 'bandeira' ? lerp(1.6, 11 - 1.4, sobe) : 11 - 1.4);
      const frac = nome === 'bandeira' ? 0.5 : 1;
      multPr.update(t, nome === 'hino' || nt ? 0.15 : 0.03, nome !== 'bandeira' && nome !== 'borahae', frac);
      multPr.corpos.visible = multPr.cab.visible = nome !== 'borahae';
      duas.forEach((d, i) => { d.root.visible = nome === 'borahae'; d.root.position.set(i ? 0.45 : -0.45, 0, 3.6); d.root.rotation.y = i ? -Math.PI / 2 + 0.6 : Math.PI / 2 - 0.6; const oi = t > L.EV.oi; d.pose(oi ? { aRz: -2.5 + 0.35 * Math.sin(t * 9 + i), eR: 0.3, aLx: -0.2, head: -0.05, headY: (i ? 1 : -1) * 0.25, torso: -0.05 } : { ...andar(t, 0.5, i), headY: (i ? 1 : -1) * 0.3 }); });
      prIdols.forEach((p) => (p.root.visible = false));
      fogos.p.visible = nt; let fl = 0;
      if (nt) { L.EV.fogos.forEach((f0, j) => { const f = nome === 'final' ? f0 + 4.8 * Math.floor((t - 55) / 4.8 + 1) - 4.8 + 0 : f0; const u = (t - f) / 1.6, cx = (hash(j + 1) - 0.5) * 24, cy = 14 + hash(j + 2) * 6, cz = -12; for (let i = 0; i < 90; i++) { const k = j * 90 + i; if (u < 0 || u > 1) { fogos.pos[k * 3 + 1] = -99; continue; } const a = hash(i + j * 7) * Math.PI * 2, e = Math.acos(2 * hash(i + 3 + j) - 1), r = 6 * Math.sqrt(u); fogos.pos[k * 3] = cx + Math.sin(e) * Math.cos(a) * r; fogos.pos[k * 3 + 1] = cy + Math.cos(e) * r - 3 * u * u; fogos.pos[k * 3 + 2] = cz + Math.sin(e) * Math.sin(a) * r; } if (u > 0 && u < 0.3) fl = Math.max(fl, 1 - u / 0.3); }); fogos.p.geometry.attributes.position.needsUpdate = true; fogos.p.material.opacity = 1; }
      fogoLuz.intensity = 400 * fl;
    }
    // ---- cidade
    if (sname === 'cidade') {
      predios.forEach((pd) => { const u = nome === 'recordes' ? 1 : smooth(pd.userData.t0, pd.userData.t0 + 0.8, t); pd.scale.y = Math.max(0.001, u); pd.position.y = pd.userData.h * u / 2; pd.material.emissiveIntensity = nome === 'recordes' ? 0.3 : 0; });
      guindastes.forEach((g, i) => (g.rotation.y = t * 0.4 + i));
      telao.visible = true; multCid.update(t, nome === 'recordes' ? 0.18 : 0.02, nome === 'recordes', nome === 'recordes' ? 1 : 0.4);
    }
    // ---- campo
    if (sname === 'campo') {
      mudas.forEach((m, i) => { const u = smooth(L.EV.planta + (i % 10) * 0.25 + Math.floor(i / 10) * 0.4, L.EV.planta + 0.9 + (i % 10) * 0.25 + Math.floor(i / 10) * 0.4, t); m.scale.setScalar(Math.max(0.001, u)); });
      voluntarias.forEach((v, i) => { v.root.position.set(-7 + i * 2, 0, -3.6 + (i % 2) * 2.4); v.root.rotation.y = 0.3; const cava = Math.sin(t * 5 + i) * 0.5 + 0.5; v.pose({ torso: 0.4 + 0.2 * cava, aLx: -1.2 - 0.4 * cava, aRx: -1.2 - 0.4 * cava, eL: 0.6, eR: 0.6, kL: 0.3, kR: 0.3, lL: -0.2, lR: -0.2, y: -0.05 }); });
      coracoes.forEach((c, i) => { const ph = (t * 0.5 + i / 14) % 1; c.position.set(3 + 0.6 * Math.sin(i * 2 + t), 1.1 + ph * 3, 2.5 + 0.4 * Math.cos(i)); c.scale.setScalar(0.4 + 0.2 * Math.sin(t * 4 + i)); c.material.opacity = 1 - ph; });
    }
    // ---- aeroporto
    if (sname === 'aeroporto') {
      const pa = L.aviaoPos(t); aviao.position.set(pa[0] - 2.5, 1.75 + pa[1], pa[2]); aviao.rotation.set(0, 0, 0.12 * clamp(pa[1] / 9));
      const desce = t > L.EV.porta; escada.visible = desce; escada.position.set(1.2, 0, 0.6 + 2.2); escada.rotation.y = 0;
      multAer.update(t, t > L.EV.grito ? 0.3 : 0.06, true);
      aerIdols.forEach((p, i) => { const sai = clamp((t - L.EV.porta - i * 0.2) / 1.2); p.root.visible = t > L.EV.porta + i * 0.2; p.root.position.set(1.2 + (i - 3) * 0.55 * sai, lerp(1.4, 0, sai), lerp(-0.6, 2.6 + (i % 2) * 0.4, sai)); p.root.rotation.y = 0; p.pose(sai < 1 ? andar(t, 0.7, i) : { aRz: -2.4 + 0.3 * Math.sin(t * 6 + i), eR: 0.3, aLz: 0.15 }); });
    }
    // câmera
    camera.position.set(cam[0][0] + OX, cam[0][1], cam[0][2]); camera.lookAt(cam[1][0] + OX, cam[1][1], cam[1][2]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    sun.position.set(cam[1][0] + OX + 10, 26, cam[1][2] + 14); sun.target.position.set(cam[1][0] + OX, 0, cam[1][2]);
    rim.position.set(cam[1][0] + OX - 6, 9, cam[1][2] - 14); rim.target.position.set(cam[1][0] + OX, 1, cam[1][2]); rim.intensity = nt ? 1.4 : 0.8;
    renderer.render(scene, camera);
    return { canvas: glCanvas, info: { nome, set: sname, noite: nt } };
  }
  return { renderFrame };
}
