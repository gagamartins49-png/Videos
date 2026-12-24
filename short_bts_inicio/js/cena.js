// ============================================================================
//  Cena 3D do Short "Como eles começaram: BTS — parte 1" (Projeto E se? #033)
//  Estilo low poly polido e aconchegante: dormitório apertado com beliches e luz quente de abajur, rua de
//  Seul ao entardecer com prédio pequeno da empresa, sala de treino com espelho (reflexo real dos
//  dançarinos), mesinha baixa com lámen, janela com a cidade à noite e a véspera da estreia (calendário de
//  junho de 2013). Sete jovens estilizados e genéricos (sem rosto real, sem logo). Luz suave
//  (PMREM), sombras, AO e profundidade de campo (pos.js).
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { criarPos } from './pos.js';
import { fabricaAtleta, parado, andar } from './atleta.js';

const { clamp, smooth, lerp, EV, CHEGA } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw && draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.userData = { g: c.getContext('2d'), c };
  if (rep) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); } return tx;
}
function caixaR(w, h, d, r = 0.08, seg = 6) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -ix, ix), clamp(v.y, -iy, iy), clamp(v.z, -iz, iz)); v.sub(c).normalize().multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
// sete jovens genéricos (cores de moletom e cortes de cabelo variados)
const VISUAL = [
  { camisa: 0x34466e, calcao: 0x26262e, estilo: 'curto', cabelo: 0x16141a, pele: 0xf0cca8 },
  { camisa: 0x9aa0ac, calcao: 0x1e1e24, estilo: 'franja', cabelo: 0x1a1410, pele: 0xf4d6b8 },
  { camisa: 0xf0904a, calcao: 0x3a3a4a, estilo: 'volume', cabelo: 0x3a2418, pele: 0xe8c09a },
  { camisa: 0xf2b0c0, calcao: 0xd8c8a8, estilo: 'franja', cabelo: 0x2a1a14, pele: 0xf4d8bc },
  { camisa: 0x5e9070, calcao: 0x2a2a30, estilo: 'curto', cabelo: 0x3a2a20, pele: 0xe8c4a0 },
  { camisa: 0x24242c, calcao: 0x4a5a8a, estilo: 'franja', cabelo: 0x121014, pele: 0xf0d0b0 },
  { camisa: 0xbaa4e4, calcao: 0xeeeae4, estilo: 'volume', cabelo: 0x4a3020, pele: 0xf4d8bc },
];

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = Math.round(width * quality), H = Math.round(height * quality);
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const pos = criarPos(THREE, renderer, W, H);
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.05, 420);
  const scene = new THREE.Scene();
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o });
  const pano = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.4), ...o });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };
  const dm = new THREE.Object3D(), vA = new THREE.Vector3();

  function criarPart(n, { aditivo = true, tex = DOT } = {}) {
    const geo = new THREE.BufferGeometry(); const p = new Float32Array(n * 3), c = new Float32Array(n * 4), s = new Float32Array(n);
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('cor', new THREE.BufferAttribute(c, 4)); geo.setAttribute('tam', new THREE.BufferAttribute(s, 1));
    const mat = new THREE.ShaderMaterial({ uniforms: { mapa: { value: tex }, esc: { value: H } }, transparent: true, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec4 cor; attribute float tam; uniform float esc; varying vec4 vC; void main(){ vC = cor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(400.0, tam * esc / max(0.1, -mv.z)); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D mapa; varying vec4 vC; void main(){ vec4 t = texture2D(mapa, vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y)); if (vC.a * t.a < 0.003) discard; gl_FragColor = vec4(vC.rgb, vC.a * t.a); }' });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
    const P = { mat, n, k: 0, reset() { P.k = 0; }, add(x, y, z, r, g, b, a, tam) { if (P.k >= n) return; const i = P.k++; p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; c[i * 4] = r; c[i * 4 + 1] = g; c[i * 4 + 2] = b; c[i * 4 + 3] = a; s[i] = tam; },
      fim() { for (let i = P.k; i < n; i++) { c[i * 4 + 3] = 0; s[i] = 0; } geo.attributes.position.needsUpdate = geo.attributes.cor.needsUpdate = geo.attributes.tam.needsUpdate = true; } };
    return P;
  }

  // ------------------------------------------------------------ céu (entardecer / noite) + ambiente
  const ceuM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { noite: { value: 1 }, ganho: { value: 1 }, tt: { value: 0 }, roxo: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float noite; uniform float ganho; uniform float tt; uniform float roxo; varying vec3 vDir;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec3 d = normalize(vDir); float y = d.y;
        vec3 horT = vec3(1.0, 0.68, 0.52), midT = vec3(0.92, 0.6, 0.72), topT = vec3(0.45, 0.48, 0.82);
        vec3 horN = vec3(0.34, 0.22, 0.42), midN = vec3(0.12, 0.11, 0.3), topN = vec3(0.03, 0.04, 0.13);
        vec3 hor = mix(horT, horN, noite), mid = mix(midT, midN, noite), top = mix(topT, topN, noite);
        hor = mix(hor, vec3(0.45, 0.2, 0.6), roxo);
        vec3 c = mix(hor, mid, smoothstep(-0.02, 0.28, y)); c = mix(c, top, smoothstep(0.28, 0.95, y)); c = mix(c, hor * 0.5, smoothstep(0.0, -0.4, y));
        vec2 sp = vec2(atan(d.z, d.x) * 70.0, asin(clamp(y, -1.0, 1.0)) * 70.0); vec2 ci = floor(sp); vec2 f = fract(sp) - 0.5; float hh = h2(ci);
        c += vec3(0.85, 0.9, 1.0) * step(0.94, hh) * smoothstep(0.15, 0.0, length(f)) * (0.6 + 0.4 * sin(tt * 2.0 + hh * 70.0)) * smoothstep(0.05, 0.3, y) * noite;
        float sol = max(dot(d, normalize(vec3(-0.6, 0.12, -0.8))), 0.0); c += vec3(1.0, 0.75, 0.45) * (0.25 * pow(sol, 8.0) + 0.8 * pow(sol, 300.0)) * (1.0 - noite);
        gl_FragColor = vec4(c * ganho, 1.0); }` });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(330, 48, 24), ceuM); ceu.renderOrder = -1; scene.add(ceu);
  scene.fog = new THREE.FogExp2(0x2e2648, 0.008);
  { const envCena = new THREE.Scene(); envCena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), ceuM)); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 8), new THREE.MeshBasicMaterial({ color: [0xffd8b0, 0xb8c4ff, 0xffc0d8, 0xc8b0ff, 0xfff0d8][k] })); m.position.set(Math.cos(k * 1.3) * 8, 2 + k * 0.8, Math.sin(k * 1.3) * 8); envCena.add(m); }
    ceuM.uniforms.noite.value = 0.5; ceuM.uniforms.ganho.value = 2.2; const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.ganho.value = 1; }
  const hemi = new THREE.HemisphereLight(0xc8c0ff, 0x3a2c38, 0.5); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xfff0e0, 1.2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 60 }); scene.add(sol, sol.target);
  const preench = new THREE.DirectionalLight(0xb8c4ff, 0.3); scene.add(preench, preench.target);
  const luzes = [0, 1, 2, 3, 4].map(() => { const l = new THREE.PointLight(0xffc890, 0, 10, 1.5); scene.add(l); return l; });
  const spots = [0, 1, 2].map(() => { const s = new THREE.SpotLight(0xffffff, 0, 40, 0.5, 0.6, 1.2); s.castShadow = false; scene.add(s, s.target); return s; });

  // ------------------------------------------------------------ cidade (prédios com janelas acesas)
  const janTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 6; y < h - 6; y += 12) for (let x = 5; x < w - 5; x += 11) { if (hash(x * 3.1 + y * 7.7) < 0.55) { const v = hash(x + y * 1.3); g.fillStyle = v < 0.6 ? '#ffd890' : v < 0.8 ? '#fff0d0' : '#a8d8ff'; g.fillRect(x, y, 7, 7); } } });
  const parTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#dcd6d0'; g.fillRect(0, 0, w, h); for (let y = 6; y < h - 6; y += 12) for (let x = 5; x < w - 5; x += 11) { g.fillStyle = '#5a5a6a'; g.fillRect(x, y, 7, 7); } });
  const ladoM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: parTex, emissiveMap: janTex, emissive: 0xffffff, emissiveIntensity: 1.0, roughness: 0.7 });
  function cidade(cx, cz, lista) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); const im = new THREE.InstancedMesh(geo, [ladoM, ladoM, liso(0x4a4458), liso(0x4a4458), ladoM, ladoM], lista.length); im.receiveShadow = true; g.add(im);
    const cc = new THREE.Color(); lista.forEach(([x, z, sx, h, sz], k) => { dm.position.set(x, 0, z); dm.rotation.set(0, 0, 0); dm.scale.set(sx, h, sz); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix); im.setColorAt(k, cc.setHex([0xd8d0e0, 0xc8c8d8, 0xe8dcd0, 0xb8c0d0, 0xf0e4e0][k % 5])); });
    return g;
  }
  const lote = (n, seed, f) => { const out = []; for (let i = 0; i < n; i++) { const r = f(hash(i * 1.3 + seed), hash(i * 2.7 + seed), hash(i * 4.1 + seed)); if (r) out.push(r); } return out; };
  // torre num morro (genérica) — vista da janela e da rua
  function torreMorro(par, x, z, s) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); par.add(g); const m = mesh(new THREE.IcosahedronGeometry(1, 2), liso(0x2a4a3a, { flatShading: true }), 0, -2, 0, g, false); m.scale.set(18, 9, 12);
    mesh(new THREE.CylinderGeometry(0.5, 0.8, 9, 12), liso(0xe8e4f0), 0, 11, 0, g, false); mesh(new THREE.CylinderGeometry(2.2, 1.6, 1.6, 20), liso(0xd8d4e8, { emissive: 0xffd0a0, emissiveIntensity: 0.4 }), 0, 15.8, 0, g, false); mesh(new THREE.CylinderGeometry(0.12, 0.25, 6, 8), liso(0xe8e4f0), 0, 19.5, 0, g, false);
    brilho(0xff5a7a, 2.5, 0, 22.6, 0, 0.9, g); return g; }

  // ============================================================ 1) DORMITÓRIO (x = 0)
  const dorm = new THREE.Group(); scene.add(dorm);
  const pisoT = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) { g.fillStyle = y % 2 ? '#a8784e' : '#b8865a'; g.fillRect(0, y * 32, w, 32); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, y * 32, w, 2); for (let k = 0; k < 3; k++) g.fillRect((y * 97 + k * 85) % 256, y * 32, 2, 32); } }, [3, 3]);
  const papelT = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e8dcc8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(150,120,90,0.12)'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h); }, [5, 2]);
  { const piso = mesh(new THREE.PlaneGeometry(5.4, 4.2), liso(0xffffff, { map: pisoT, roughness: 0.5 }), 0, 0, 0, dorm, false); piso.rotation.x = -Math.PI / 2;
    const pm = liso(0xffffff, { map: papelT, roughness: 0.85 });
    // parede do fundo com vão da janela (x 0.6..1.8, y 0.95..2.15)
    mesh(new THREE.BoxGeometry(3.3, 2.8, 0.15), pm, -1.05, 1.4, -2.05, dorm); mesh(new THREE.BoxGeometry(0.9, 2.8, 0.15), pm, 2.25, 1.4, -2.05, dorm);
    mesh(new THREE.BoxGeometry(1.2, 0.95, 0.15), pm, 1.2, 0.475, -2.05, dorm); mesh(new THREE.BoxGeometry(1.2, 0.65, 0.15), pm, 1.2, 2.475, -2.05, dorm);
    for (const [w, h, x, y] of [[1.3, 0.08, 1.2, 0.95], [1.3, 0.08, 1.2, 2.15], [0.08, 1.25, 0.58, 1.55], [0.08, 1.25, 1.82, 1.55], [0.05, 1.2, 1.2, 1.55]]) mesh(caixaR(w, h, 0.12, 0.02, 2), liso(0xf4f0ea), x, y, -1.98, dorm);
    const vid = mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshPhysicalMaterial({ color: 0xb8c8ff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1 }), 1.2, 1.55, -2.0, dorm, false);
    mesh(new THREE.BoxGeometry(0.15, 2.8, 4.2), pm, -2.7, 1.4, 0, dorm); mesh(new THREE.BoxGeometry(0.15, 2.8, 4.2), pm, 2.7, 1.4, 0, dorm);
    mesh(new THREE.BoxGeometry(5.4, 0.12, 0.05), liso(0xc8b8a0), 0, 0.06, -1.96, dorm);
    // cortina
    for (const s of [-1, 1]) { const c = mesh(caixaR(0.28, 1.5, 0.08, 0.04, 3), pano(0x8aa0c8), 1.2 + s * 0.78, 1.5, -1.9, dorm); }
    // beliches
    const madeira = liso(0x8a6a4e, { roughness: 0.55 }), colchao = pano(0xf0ece4), lencois = [0x9ab0d8, 0xf0b8a8, 0xa8d0b0, 0xe8d090, 0xc8b0e8, 0x90c8d8];
    const beliche = (x, z, ry, k) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; dorm.add(g);
      for (const sx of [-0.47, 0.47]) for (const sz of [-1.02, 1.02]) mesh(caixaR(0.07, 2.05, 0.07, 0.02, 2), madeira, sx, 1.02, sz, g);
      for (const y of [0.3, 1.38]) { mesh(caixaR(0.98, 0.07, 2.1, 0.02, 2), madeira, 0, y, 0, g); mesh(caixaR(0.9, 0.14, 1.98, 0.05, 3), colchao, 0, y + 0.1, 0, g); mesh(caixaR(0.5, 0.1, 0.32, 0.05, 3), pano(0xfaf8f4), 0, y + 0.22, -0.78, g); }
      for (const sx of [-0.47, 0.47]) mesh(caixaR(0.05, 0.05, 2.05, 0.015, 2), madeira, sx, 1.68, 0, g);
      for (let r = 0; r < 5; r++) mesh(caixaR(0.05, 0.04, 0.35, 0.01, 2), madeira, 0.47, 0.5 + r * 0.25, 0.85, g).rotation.y = Math.PI / 2;
      const cobs = [0, 1].map((n) => { const c = mesh(caixaR(0.94, 0.12, 1.3, 0.06, 4), pano(lencois[(k * 2 + n) % 6]), 0, (n ? 1.38 : 0.3) + 0.46, 0.3, g); return c; });
      return { g, cobs }; };
    var BEL = [beliche(-2.12, 0.55, 0, 0), beliche(-1.0, -1.45, Math.PI / 2, 1), beliche(2.12, 0.35, Math.PI, 2)];
    // colchonete no chão (7º)
    var colch = mesh(caixaR(0.85, 0.12, 1.9, 0.05, 3), colchao, 0.55, 0.06, 0.85, dorm); colch.rotation.y = Math.PI / 2 + 0.08;
    var colchCob = mesh(caixaR(0.9, 0.1, 1.2, 0.05, 3), pano(0xe8a0b8), 0.25, 0.17, 0.85, dorm); colchCob.rotation.y = Math.PI / 2 + 0.08;
    // escrivaninha com computador (produção)
    const mesaE = new THREE.Group(); mesaE.position.set(1.6, 0, 1.45); mesaE.rotation.y = -Math.PI / 2; dorm.add(mesaE);
    mesh(caixaR(1.1, 0.05, 0.55, 0.02, 2), madeira, 0, 0.74, 0, mesaE); for (const sx of [-0.5, 0.5]) mesh(caixaR(0.05, 0.74, 0.5, 0.02, 2), madeira, sx, 0.37, 0, mesaE);
    mesh(caixaR(0.6, 0.36, 0.04, 0.02, 2), liso(0x1a1a22), 0, 1.0, -0.15, mesaE); var telaPC = mesh(new THREE.PlaneGeometry(0.56, 0.32), new THREE.MeshBasicMaterial({ map: canvasTex(256, 144, (g, w, h) => { g.fillStyle = '#1a1830'; g.fillRect(0, 0, w, h); for (let k = 0; k < 9; k++) { g.fillStyle = ['#7a6aff', '#ff7ab8', '#5ad8ff'][k % 3]; g.fillRect(10, 10 + k * 14, 40 + hash(k) * 180, 9); } }), toneMapped: false }), 0, 1.0, -0.125, mesaE, false);
    mesh(caixaR(0.42, 0.03, 0.14, 0.01, 2), liso(0xe8e8ee), 0, 0.78, 0.08, mesaE); for (const sx of [-0.42, 0.42]) mesh(caixaR(0.12, 0.2, 0.12, 0.02, 2), liso(0x2a2a30), sx, 0.87, -0.1, mesaE);
    // tralha: mochilas, tênis, roupas, pôsteres, varal de luzinhas
    for (let k = 0; k < 7; k++) { const t = mesh(caixaR(0.12, 0.1, 0.28, 0.04, 2), liso([0xf4f4f4, 0x2a2a30, 0xe85a5a, 0x5a8ae8][k % 4]), -0.3 + k * 0.17, 0.05, -1.75, dorm); t.rotation.y = 0.2 * hash(k); }
    for (let k = 0; k < 3; k++) mesh(caixaR(0.32, 0.4, 0.2, 0.08, 3), pano([0x4a5a7a, 0x8a4a5a, 0x5a7a5a][k]), 2.35 - 0 * k, 0.2, -1.2 + k * 0.42, dorm);
    for (let k = 0; k < 4; k++) { const p = mesh(new THREE.PlaneGeometry(0.42, 0.58), new THREE.MeshStandardMaterial({ map: canvasTex(64, 96, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, ['#ff9ab8', '#8ab0ff', '#ffd27a', '#b88aff'][k]); gr.addColorStop(1, ['#6a5aff', '#ff8a6a', '#5ad8c8', '#ff7ad8'][k]); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(w / 2, h * 0.42, 14, 0, 7); g.fill(); g.fillRect(10, h - 22, w - 20, 6); }), roughness: 0.6 }), -0.3 + k * 0.5 - 1.6, 2.0, -1.97, dorm, false); p.rotation.z = (hash(k) - 0.5) * 0.08; }
    var luzinhas = []; for (let k = 0; k < 22; k++) { const x = -2.5 + k * 0.23, y = 2.45 - 0.12 * Math.sin((k / 21) * Math.PI); luzinhas.push(mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: [0xffd890, 0xffb8d8, 0xb8d8ff][k % 3], toneMapped: false }), x, y, -1.94, dorm, false)); }
    var abajur = new THREE.Group(); abajur.position.set(2.35, 0, -1.6); dorm.add(abajur); mesh(new THREE.CylinderGeometry(0.03, 0.12, 0.9, 10), liso(0x3a3a44), 0, 0.45, 0, abajur); mesh(new THREE.ConeGeometry(0.22, 0.25, 20, 1, true), liso(0xfff0d8, { emissive: 0xffc070, emissiveIntensity: 1.2, side: THREE.DoubleSide }), 0, 1.0, 0, abajur, false);
    // mesinha baixa redonda com lámen (cena "mesa")
    var mesinha = new THREE.Group(); mesinha.position.set(0.15, 0, 0.35); dorm.add(mesinha);
    mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 40), madeira, 0, 0.34, 0, mesinha); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; mesh(caixaR(0.05, 0.32, 0.05, 0.015, 2), madeira, Math.cos(a) * 0.45, 0.16, Math.sin(a) * 0.45, mesinha); }
    mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.14, 24), liso(0xe8b040, { metalness: 0.5, roughness: 0.3 }), 0, 0.44, 0, mesinha); var caldo = mesh(new THREE.CircleGeometry(0.18, 24), liso(0xe86a3a, { roughness: 0.3 }), 0, 0.5, 0, mesinha, false); caldo.rotation.x = -Math.PI / 2;
    for (let k = 0; k < 12; k++) { const a = k * 0.52; const m = mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 14), liso(0xf8e8a0), Math.cos(a) * 0.08, 0.505, Math.sin(a) * 0.08, mesinha, false); m.rotation.x = -Math.PI / 2; }
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.06, 18), liso(0xf4f0ea), Math.cos(a) * 0.42, 0.4, Math.sin(a) * 0.42, mesinha); const ch = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 4), liso(0xc8a070), Math.cos(a) * 0.5, 0.38, Math.sin(a) * 0.5, mesinha, false); ch.rotation.z = Math.PI / 2; ch.rotation.y = -a; }
    for (const [x, z, c] of [[0.25, -0.22, 0xd84a3a], [-0.26, 0.2, 0x6ab86a], [0.2, 0.26, 0xf4f0ea]]) mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.04, 14), liso(c), x, 0.39, z, mesinha); }
  // calendário de junho de 2013 com o dia 13 circulado (véspera da estreia)
  const calTx = canvasTex(256, 300, (g, w, h) => { g.fillStyle = '#fbf8f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#d84a5a'; g.fillRect(0, 0, w, 62); g.fillStyle = '#fff'; g.font = '800 34px "Roboto Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('JUNHO 2013', w / 2, 33);
    g.fillStyle = '#8a8a96'; g.font = '700 16px "Roboto Mono", monospace'; ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach((d, i) => g.fillText(d, 22 + i * 35, 80));
    for (let d = 1; d <= 30; d++) { const c = (d + 5) % 7, r = Math.floor((d + 5) / 7); const x = 22 + c * 35, y = 112 + r * 36; g.fillStyle = d < 13 ? '#b8b8c0' : '#2a2a34'; g.font = '700 20px "Roboto Mono", monospace'; g.fillText(String(d), x, y);
      if (d < 13) { g.strokeStyle = 'rgba(216,74,90,0.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 10, y - 10); g.lineTo(x + 10, y + 10); g.stroke(); }
      if (d === 13) { g.strokeStyle = '#d84a5a'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 19, 16, 0.1, 0, 7); g.stroke(); g.fillStyle = '#d84a5a'; g.font = '800 11px "Roboto Mono", monospace'; g.fillText('ESTREIA', x, y + 25); } } });
  { const quadro = mesh(caixaR(0.64, 0.74, 0.02, 0.008, 2), liso(0x7a5a40, { roughness: 0.8 }), 2.62, 1.63, -1.25, dorm, false); quadro.rotation.y = -Math.PI / 2; const cal = mesh(caixaR(0.48, 0.56, 0.012, 0.004, 2), liso(0xc4c0ba, { map: calTx, roughness: 0.85 }), 2.6, 1.62, -1.25, dorm, false); cal.rotation.y = -Math.PI / 2; mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8), liso(0x8a8a92, { metalness: 0.6 }), 2.595, 1.93, -1.25, dorm, false).rotation.z = Math.PI / 2; }
  // cidade vista pela janela (atrás da parede do fundo)
  const cidJan = cidade(0, 0, lote(140, 3, (a, b, c) => { const x = (a - 0.5) * 120, z = -12 - b * 110; if (Math.abs(x) < 3 && z > -20) return null; return [x, z, 4 + c * 6, 6 + Math.pow(hash(a * 9 + b), 1.5) * 38, 4 + hash(c * 7) * 6]; }));
  { const ch = mesh(new THREE.PlaneGeometry(260, 260), liso(0x2a2a38), 0, -0.02, -100, scene, false); ch.rotation.x = -Math.PI / 2; }
  torreMorro(scene, -18, -95, 1.4);
  const ruasJan = (() => { const pp = []; for (let z = -14; z > -120; z -= 3) for (const x of [-30, -16, -4, 10, 24]) pp.push(x + hash(z) * 0.5, 0.4, z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, color: 0xffc880, size: 1.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(p); return p; })();

  // ============================================================ 2) RUA DE SEUL (x = 100)
  const rua = new THREE.Group(); rua.position.set(100, 0, 0); scene.add(rua);
  { const asf = mesh(new THREE.PlaneGeometry(80, 40), liso(0x4a4654, { roughness: 0.8 }), 0, 0, 10, rua, false); asf.rotation.x = -Math.PI / 2;
    const calc = mesh(caixaR(40, 0.14, 3.4, 0.04, 2), liso(0xc8bcb4, { roughness: 0.75 }), 0, 0.07, 1.6, rua);
    for (let k = -10; k < 10; k++) mesh(new THREE.BoxGeometry(0.02, 0.005, 3.3), liso(0x9a8e88), k * 1.0, 0.142, 1.6, rua, false);
    const tijolo = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c89a80'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,50,40,0.25)'; for (let y = 0; y < h; y += 8) { g.fillRect(0, y, w, 1); for (let x = (y / 8) % 2 ? 0 : 8; x < w; x += 16) g.fillRect(x, y, 1, 8); } }, [3, 6]);
    const pred = new THREE.Group(); rua.add(pred);
    mesh(caixaR(4.2, 11, 6, 0.06, 2), liso(0xffffff, { map: tijolo, roughness: 0.8 }), 0, 5.5, -3, pred);
    for (let f = 0; f < 3; f++) for (const x of [-1.2, 1.2]) { mesh(caixaR(1.2, 1.3, 0.1, 0.03, 2), new THREE.MeshStandardMaterial({ color: 0x2a2a3a, emissive: 0xffc880, emissiveIntensity: f === 1 ? 1.1 : 0.5, roughness: 0.3 }), x, 4.2 + f * 2.6, 0.02, pred, false); mesh(caixaR(1.35, 0.08, 0.18, 0.02, 2), liso(0xf0ece4), x, 3.52 + f * 2.6, 0.08, pred); }
    mesh(caixaR(1.4, 2.3, 0.1, 0.04, 2), new THREE.MeshPhysicalMaterial({ color: 0x3a4a5a, roughness: 0.1, transmission: 0, metalness: 0.3, emissive: 0xffd8a0, emissiveIntensity: 0.25 }), 0, 1.3, 0.02, pred, false);
    mesh(caixaR(1.7, 0.12, 0.12, 0.03, 2), liso(0x3a3a44), 0, 2.55, 0.1, pred); mesh(caixaR(5, 0.15, 1.4, 0.05, 2), liso(0x6a5a6a), 0, 2.85, 0.5, pred);
    mesh(caixaR(2.8, 0.16, 1.3, 0.05, 2), liso(0xb8aca4), 0, 0.22, 0.75, pred);   // degrau da entrada
    const placa = mesh(caixaR(2.4, 0.5, 0.1, 0.06, 2), new THREE.MeshStandardMaterial({ map: canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a34'; g.font = '700 30px "Roboto Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ESTÚDIO • 3º ANDAR', w / 2, h / 2); }), emissive: 0xffffff, emissiveIntensity: 0.15 }), 0, 3.3, 0.1, pred);
    // vizinhos com placas coloridas
    for (const [x, w, h, cor, pc] of [[-5.0, 5.6, 8, 0xd8d0c8, 0xff7a9a], [-10.4, 5, 14, 0xb8c0cc, 0x7ab8ff], [5.2, 6, 9, 0xe0d4c0, 0xffd27a], [11.2, 5.6, 16, 0xc8c0d8, 0x8affc8], [-16, 6, 10, 0xd8c8b8, 0xb88aff], [16.8, 5.4, 7, 0xe8dcd0, 0xff9a6a]]) {
      mesh(new THREE.BoxGeometry(w, h, 6), [ladoM, ladoM, liso(0x5a5468), liso(0x5a5468), ladoM, ladoM][0] === ladoM ? new THREE.MeshStandardMaterial({ color: cor, map: parTex, emissiveMap: janTex, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.7 }) : null, x, h / 2, -3.2, rua);
      for (let k = 0; k < 2; k++) mesh(caixaR(0.5, 2.2, 0.15, 0.05, 2), new THREE.MeshBasicMaterial({ color: k ? pc : 0xffffff, toneMapped: false }), x + w / 2 - 0.5 - k * 0.65, 3.8 + k * 0.4, 0.35, rua, false);
      mesh(caixaR(w - 0.4, 2.4, 0.1, 0.03, 2), new THREE.MeshStandardMaterial({ color: 0x2a2a34, emissive: pc, emissiveIntensity: 0.35, roughness: 0.2 }), x, 1.4, 0.02, rua, false); mesh(caixaR(w, 0.35, 0.3, 0.04, 2), new THREE.MeshBasicMaterial({ color: pc, toneMapped: false }), x, 2.8, 0.2, rua, false); }
    // postes com fios, poste de luz, árvore de rua, scooter
    for (const x of [-7.5, 7.5]) { mesh(new THREE.CylinderGeometry(0.1, 0.13, 8, 10), liso(0x8a8a92), x, 4, 2.9, rua); mesh(caixaR(1.4, 0.1, 0.1, 0.02, 2), liso(0x6a6a72), x, 7.4, 2.9, rua); }
    for (let k = 0; k < 3; k++) { const cur = new THREE.CatmullRomCurve3([new THREE.Vector3(-7.5, 7.3 - k * 0.12, 2.9), new THREE.Vector3(0, 6.6 - k * 0.15, 2.9), new THREE.Vector3(7.5, 7.3 - k * 0.12, 2.9)]); mesh(new THREE.TubeGeometry(cur, 30, 0.012, 4), liso(0x1a1a20), 0, 0, 0, rua, false); }
    mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.5, 8), liso(0x3a3a44), 3.4, 2.25, 3.0, rua); mesh(caixaR(0.5, 0.15, 0.3, 0.05, 2), liso(0xfff4d8, { emissive: 0xffd8a0, emissiveIntensity: 2 }), 3.2, 4.5, 3.0, rua, false);
    const arv = new THREE.Group(); arv.position.set(-3.2, 0, 2.9); rua.add(arv); mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.4, 8), liso(0x6a4a34), 0, 1.2, 0, arv); for (const [x, y, s] of [[0, 3.0, 1.0], [0.4, 2.6, 0.7], [-0.4, 2.7, 0.75]]) mesh(new THREE.IcosahedronGeometry(s, 1), liso(0xf0a8c0, { flatShading: true }), x, y, 0, arv);
    const sc = new THREE.Group(); sc.position.set(-6.2, 0, 2.2); sc.rotation.y = 0.3; rua.add(sc); for (const z of [-0.5, 0.5]) mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 20), liso(0x1a1a1e), 0, 0.22, z, sc).rotation.y = Math.PI / 2; mesh(caixaR(0.36, 0.4, 1.0, 0.12, 3), liso(0x6ac8c0, { roughness: 0.3 }), 0, 0.48, 0, sc); mesh(caixaR(0.3, 0.12, 0.5, 0.05, 2), liso(0x2a2a30), 0, 0.75, 0.15, sc);
  }
  const cidRua = cidade(100, 0, lote(110, 7, (a, b, c) => { const ang = -Math.PI * (0.1 + 0.8 * a), r = 22 + b * 70; const x = Math.cos(ang) * r, z = Math.sin(ang) * r - 6; return [x, z, 5 + c * 6, 8 + Math.pow(hash(a * 3 + b), 1.4) * 34, 5 + hash(c * 7) * 5]; }));
  torreMorro(rua, 30, -80, 1.3);

  // ============================================================ 3) SALA DE TREINO (x = 200) com espelho
  const treino = new THREE.Group(); treino.position.set(200, 0, 0); scene.add(treino);
  const ZM = -2.6;   // plano do espelho
  { const pT = canvasTex(256, 256, (g, w, h) => { for (let x = 0; x < 8; x++) { g.fillStyle = x % 2 ? '#c8a07a' : '#d0aa84'; g.fillRect(x * 32, 0, 32, h); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x * 32, 0, 2, h); } }, [3, 4]);
    const piso = mesh(new THREE.PlaneGeometry(9, 18), liso(0xffffff, { map: pT, roughness: 0.25, metalness: 0.05 }), 0, 0, ZM, treino, false); piso.rotation.x = -Math.PI / 2;
    const pm = liso(0xe8e4ec, { roughness: 0.85 });
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.15, 3.2, 18), pm, s * 4.4, 1.6, ZM, treino);
    mesh(new THREE.BoxGeometry(9, 3.2, 0.15), pm, 0, 1.6, ZM * 2 - 0.1 - 0.0, treino).position.z = ZM - 8.9;
    mesh(new THREE.BoxGeometry(9, 3.2, 0.15), pm, 0, 1.6, 6.2, treino);
    // vidro do espelho (levemente azulado) e moldura
    mesh(new THREE.PlaneGeometry(8.6, 2.6), new THREE.MeshPhysicalMaterial({ color: 0xd8e4ff, transparent: true, opacity: 0.1, roughness: 0.02, metalness: 0.2, clearcoat: 1, depthWrite: false }), 0, 1.45, ZM, treino, false);
    mesh(caixaR(8.8, 0.08, 0.08, 0.02, 2), liso(0xb8b8c4, { metalness: 0.7, roughness: 0.25 }), 0, 2.78, ZM, treino); mesh(caixaR(8.8, 0.08, 0.08, 0.02, 2), liso(0xb8b8c4, { metalness: 0.7, roughness: 0.25 }), 0, 0.12, ZM, treino);
    mesh(new THREE.BoxGeometry(9, 0.6, 0.06), pm, 0, 2.95, ZM, treino); mesh(new THREE.BoxGeometry(9, 0.1, 0.06), pm, 0, 0.05, ZM, treino);
    // painéis de luz no teto
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) mesh(caixaR(1.6, 0.05, 0.5, 0.02, 2), new THREE.MeshBasicMaterial({ color: 0xf4f8ff, toneMapped: false }), s * 1.6, 3.15, -1 + k * 2.4, treino, false);
    // relógio de parede (3h da manhã) na parede lateral esquerda
    const rel = mesh(new THREE.CircleGeometry(0.32, 40), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#fbf8f2'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#2a2a34'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.stroke();
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.fillStyle = '#2a2a34'; g.fillRect(64 + Math.sin(a) * 48 - 2, 64 - Math.cos(a) * 48 - 2, 4, 4); } g.lineCap = 'round'; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 30, 64); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 18); g.stroke(); }), roughness: 0.4 }), -4.3, 2.3, 0.8, treino, false); rel.rotation.y = Math.PI / 2;
    // janela escura, garrafas, mochilas, caixa de som
    mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ color: 0x1a1a40 }), 4.3, 2.0, 1.5, treino, false).rotation.y = -Math.PI / 2;
    for (let k = 0; k < 6; k++) mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10), new THREE.MeshPhysicalMaterial({ color: 0xa8d8ff, roughness: 0.05, transparent: true, opacity: 0.6 }), -3.9 + k * 0.14, 0.12, 2.8, treino);
    for (let k = 0; k < 4; k++) mesh(caixaR(0.36, 0.3, 0.22, 0.08, 3), pano([0x3a3a4a, 0xd85a6a, 0x5a7aa8, 0xe8e0d0][k]), 3.2 + (k % 2) * 0.45, 0.15, 2.4 + Math.floor(k / 2) * 0.4, treino);
    mesh(caixaR(0.5, 0.8, 0.4, 0.05, 2), liso(0x1a1a20), -3.6, 0.4, 1.0, treino); mesh(new THREE.CircleGeometry(0.16, 24), liso(0x3a3a44, { metalness: 0.5 }), -3.6, 0.5, 1.21, treino, false); }
  const espelho = new THREE.Group(); espelho.scale.z = -1; espelho.position.set(0, 0, 2 * ZM); treino.add(espelho);

  // ============================================================ 4) PALCO / ESTÁDIO (x = 300)
  const show = new THREE.Group(); show.position.set(300, 0, 0); scene.add(show);
  const roxoN = new THREE.MeshBasicMaterial({ color: 0xa86aff, toneMapped: false });
  // casa pequena da estreia
  const salaP = new THREE.Group(); show.add(salaP);
  { const ch = mesh(new THREE.PlaneGeometry(16, 20), liso(0x2a2630, { roughness: 0.7 }), 0, 0, 4, salaP, false); ch.rotation.x = -Math.PI / 2;
    const pm = liso(0x3a3446, { roughness: 0.9 }); mesh(new THREE.BoxGeometry(16, 6, 0.2), pm, 0, 3, -3.2, salaP); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.2, 6, 16), pm, s * 7.2, 3, 4, salaP);
    mesh(new THREE.PlaneGeometry(6, 2.6), new THREE.MeshBasicMaterial({ map: canvasTex(512, 220, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2a1a3a'); gr.addColorStop(1, '#1a1a2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(0, 30 + k * 26); g.lineTo(w, 10 + k * 30); g.stroke(); } g.fillStyle = '#ffffff'; g.font = '900 120px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2013', w / 2, h / 2); }), toneMapped: false, transparent: true, opacity: 0.9 }), 0, 3.2, -3.05, salaP, false); }
  const palco = new THREE.Group(); show.add(palco);
  const PALCO_Y = 0.9;
  { mesh(caixaR(7, PALCO_Y, 3.6, 0.06, 2), liso(0x1e1c26, { roughness: 0.4 }), 0, PALCO_Y / 2, -1.2, palco); mesh(new THREE.BoxGeometry(7, 0.04, 0.04), roxoN, 0, PALCO_Y + 0.01, 0.6, palco, false);
    for (const x of [-3.3, 3.3]) mesh(caixaR(0.18, 4.6, 0.18, 0.04, 2), liso(0x5a5a64, { metalness: 0.6, roughness: 0.3 }), x, 2.3, -2.8, palco); mesh(caixaR(6.8, 0.18, 0.18, 0.04, 2), liso(0x5a5a64, { metalness: 0.6, roughness: 0.3 }), 0, 4.6, -2.8, palco);
    for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.3, 12), liso(0x1a1a20), -2.4 + k * 1.6, 4.4, -2.8, palco); }
  // estádio (cresce na transformação)
  const estadio = new THREE.Group(); show.add(estadio);
  const N_ARQ = 15000, arqPos = [], arqFase = [];
  { const tribuna = liso(0x2a2638, { roughness: 0.85 });
    for (let anel = 0; anel < 3; anel++) { const r0 = 34 + anel * 16, r1 = r0 + 14, h0 = 2 + anel * 9, h1 = h0 + 8; const pf = [new THREE.Vector2(r0, h0), new THREE.Vector2(r1, h1), new THREE.Vector2(r1 + 0.5, h1 + 1.2), new THREE.Vector2(r1 + 2, h1 + 1.2)];
      const g = new THREE.LatheGeometry(pf, 96, Math.PI * 0.62, Math.PI * 1.76); const m = mesh(g, tribuna, 0, 0, 6, estadio, false); m.rotation.y = 0; m.userData.anel = anel;
      for (let i = 0; i < 5000; i++) { const a = Math.PI * 0.62 + hash(i * 1.7 + anel * 31) * Math.PI * 1.76, u = hash(i * 2.9 + anel * 17), r = lerp(r0, r1, u), y = lerp(h0, h1, u) + 1.1; arqPos.push(Math.sin(a) * r, y, 6 + Math.cos(a) * r); arqFase.push(hash(i * 5.3 + anel)); } }
    const cam = mesh(new THREE.PlaneGeometry(70, 70), liso(0x3a3448, { roughness: 0.8 }), 0, 0.01, 8, estadio, false); cam.rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) { mesh(caixaR(7, 12, 0.6, 0.1, 2), liso(0x1a1824), s * 13, 7, -4, estadio); }
    mesh(caixaR(22, 1.4, 8, 0.1, 2), liso(0x1e1c26, { roughness: 0.4 }), 0, 0.7, -2.2, estadio); mesh(caixaR(3, 1.4, 22, 0.1, 2), liso(0x1e1c26, { roughness: 0.4 }), 0, 0.7, 12, estadio);
    mesh(caixaR(26, 16, 1, 0.2, 2), liso(0x16141e), 0, 8, -7, estadio); }
  const telaG = [-1, 1].map((s) => mesh(new THREE.PlaneGeometry(6.4, 11.2), new THREE.MeshBasicMaterial({ color: 0x9a6aff, toneMapped: false }), s * 13, 7, -3.65, estadio, false));
  const telaC = mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshBasicMaterial({ map: canvasTex(512, 330, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); gr.addColorStop(0, '#d8b0ff'); gr.addColorStop(0.5, '#7a3ad8'); gr.addColorStop(1, '#2a0a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.15)'; for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(hash(k) * w, hash(k + 9) * h, 3 + hash(k + 3) * 8, 0, 7); g.fill(); } }), toneMapped: false }), 0, 9, -6.45, estadio, false);
  const arqGeo = new THREE.BufferGeometry(); arqGeo.setAttribute('position', new THREE.Float32BufferAttribute(arqPos, 3)); const arqCor = new Float32Array(arqPos.length); arqGeo.setAttribute('color', new THREE.BufferAttribute(arqCor, 3));
  const arqM = new THREE.PointsMaterial({ map: DOT, size: 0.9, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const arq = new THREE.Points(arqGeo, arqM); arq.frustumCulled = false; show.add(arq);
  // público (instanciado): poucos na estreia, multidão no estádio
  const pubDados = [];
  for (let i = 0; i < 46; i++) { pubDados.push({ x: -5.5 + (i % 12) * 1.0 + (hash(i) - 0.5) * 0.4, z: 3.2 + Math.floor(i / 12) * 1.1 + (hash(i * 3) - 0.5) * 0.3, est: 0 }); }
  for (let i = 0; i < 1400; i++) { const x = (hash(i * 1.9) - 0.5) * 50, z = 3 + hash(i * 2.3) * 34; if (Math.abs(x) < 2.2 && z < 23) continue; pubDados.push({ x, z, est: 1 }); }
  const NPUB = pubDados.length;
  const corpoI = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.8, 4, 10).translate(0, 0.6, 0), liso(0xffffff, { roughness: 0.75 }), NPUB), cabI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 14, 10).translate(0, 1.36, 0), liso(0xffffff, { roughness: 0.6 }), NPUB);
  [corpoI, cabI].forEach((m) => { m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; show.add(m); });
  { const c = new THREE.Color(); pubDados.forEach((p, i) => { corpoI.setColorAt(i, c.setHex([0x3a3a4a, 0x6a5a8a, 0xe8e0f0, 0x8a6ad8, 0x2a2a34, 0xd8a8c8][Math.floor(hash(i * 7.7) * 6)])); cabI.setColorAt(i, c.setHex([0x1a1410, 0x2a1a14, 0x3a2418, 0xd8c8b0][Math.floor(hash(i * 5.1) * 4)])); }); }
  const pubLS = criarPart(1500);

  // ============================================================ personagens + reflexos
  const A = fabricaAtleta(THREE);
  const M = VISUAL.map((v, i) => { const a = A({ casual: true, moletom: true, camisa: v.camisa, camisa2: 0xffffff, calcao: v.calcao, meiao: 0xffffff, meiaBaixa: true, chuteira: 0xf4f2ee, num: '', estilo: v.estilo, cabelo: v.cabelo, pele: v.pele, estampa: null });
    scene.add(a.root); a.root.rotation.order = 'YXZ'; a.blob = a.root.children.find((m) => m.geometry && m.geometry.type === 'CircleGeometry'); a.cor0 = [a.mats.camisa.color.clone(), a.mats.camisaLisa.color.clone()]; return a; });
  const nodos = (o) => { const out = []; o.traverse((n) => out.push(n)); return out; };
  const R = M.map((a) => { const c = a.root.clone(true); espelho.add(c); return { c, src: nodos(a.root), dst: nodos(c) }; });
  const poeira = criarPart(200), confete = criarPart(700), suor = criarPart(80), feixesP = criarPart(10);
  const feixes = [0, 1, 2, 3, 4, 5].map((k) => { const m = new THREE.Mesh(new THREE.ConeGeometry(2.2, 26, 24, 1, true).translate(0, -13, 0), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xc89aff : 0x8a5aff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.set(-11 + k * 4.4, 15, -5); show.add(m); return m; });

  // ---- poses (com braços sempre afastados do corpo: nada atravessa o moletom)
  const seguro = (p) => { const q = { ...p }; const lz = q.aLz ?? 0.12, rz = q.aRz ?? -0.12; q.aLz = lz < 1.0 ? Math.max(lz, 0.3) : lz; q.aRz = rz > -1.0 ? Math.min(rz, -0.3) : rz; return q; };
  M.forEach((a) => { const P0 = a.pose; a.pose = (p) => P0(seguro(p || {})); });
  const mix = (p1, p2, k) => { const o = {}; for (const key of new Set([...Object.keys(p1), ...Object.keys(p2)])) { const d = key === 'aLz' ? 0.12 : key === 'aRz' ? -0.12 : key === 'eL' || key === 'eR' ? 0.15 : 0; o[key] = lerp(p1[key] ?? d, p2[key] ?? d, k); } return o; };
  const respira = (t, ph) => ({ y: -0.006 * Math.sin(t * 1.9 + ph), torso: 0.02 + 0.012 * Math.sin(t * 1.9 + ph), aLz: 0.32, aRz: -0.32, eL: 0.22, eR: 0.22, headY: 0.08 * Math.sin(t * 0.6 + ph), head: 0.02 * Math.sin(t * 0.9 + ph) });
  // caminhada sem escorregar: a fase do passo segue a distância percorrida (passo de 0,7 m)
  const passo = (dist, ph) => { const w = dist * Math.PI / 0.7 + ph, s = Math.sin(w), c = Math.cos(w);
    return { lL: 0.45 * s, lR: -0.45 * s, kL: 0.1 + 0.55 * Math.max(0, -c), kR: 0.1 + 0.55 * Math.max(0, c), fL: 0.15 * Math.max(0, s), fR: 0.15 * Math.max(0, -s), aLx: -0.32 * s, aRx: 0.32 * s, aLz: 0.33, aRz: -0.33, eL: 0.35 + 0.15 * Math.max(0, s), eR: 0.35 + 0.15 * Math.max(0, -s), y: -0.018 * Math.abs(c), torsoY: -0.07 * s, torso: 0.04, head: -0.02 * Math.abs(c) }; };
  // coreografia original (8 tempos por passo, transições suaves): socos no ar, passo lateral, peito, aponta-e-inclina
  function coreo(t, i) {
    const b = t * 100 / 60 + 0.02 * i, frase = b / 8, m = Math.floor(frase) % 4, f = (frase % 1) * 8, ph = b * Math.PI, s = Math.sin(ph), up = Math.abs(s);
    const mov = (m, s, up) => {
      const pernas = { kL: 0.18 + 0.22 * up, kR: 0.18 + 0.22 * up, lL: -0.1 - 0.1 * up, lR: -0.1 - 0.1 * up, y: -0.04 - 0.05 * up };
      if (m === 0) return { ...pernas, aRx: -0.5 - 1.5 * Math.max(0, s), eR: 1.5 - 1.2 * Math.max(0, s), aRz: -0.4, aLx: -0.5 - 1.5 * Math.max(0, -s), eL: 1.5 - 1.2 * Math.max(0, -s), aLz: 0.4, head: -0.1 * up, torsoY: 0.12 * s };
      if (m === 1) return { ...pernas, dx: 0.16 * s, lLz: 0.12 + 0.1 * Math.max(0, -s), lRz: -0.12 - 0.1 * Math.max(0, s), aLz: 1.15 + 0.35 * s, aRz: -1.15 + 0.35 * s, eL: 0.35, eR: 0.35, rotY: 0.12 * s, headY: 0.25 * s, hipZ: 0.05 * s };
      if (m === 2) { const c = Math.cos(ph * 0.5); return { ...pernas, torso: 0.12 * c, head: -0.14 * c, hipX: -0.05 * c, aLz: 2.3 + 0.2 * s, aRz: -2.3 + 0.2 * s, aLx: -0.15, aRx: -0.15, eL: 0.5 + 0.3 * up, eR: 0.5 + 0.3 * up, torsoZ: 0.08 * s, dx: 0.06 * s }; }
      return { ...pernas, aRz: -1.85 - 0.2 * up, aRx: -0.55, eR: 0.15, aLz: 0.5, aLx: 0.1, eL: 0.6, torsoZ: -0.1 - 0.05 * up, hipZ: 0.05, headZ: -0.06, headY: -0.15, torsoY: 0.12, rotY: 0.1 * s, lRz: -0.18, lLz: 0.08 };
    };
    const p = mov(m, s, up), k = smooth(7.2, 8, f);
    return k > 0 ? mix(p, mov((m + 1) % 4, s, up), k) : p;
  }
  const deitado = (a, x, y, z, ry, t, i, extra = {}) => { a.root.position.set(x, y, z); a.root.rotation.set(-Math.PI / 2, ry, 0); a.blob.visible = false; a.pose({ aLz: 0.32, aRz: -0.32, eL: 0.3, eR: 0.3, head: -0.1 + 0.02 * Math.sin(t * 1.2 + i), headY: 0.3 * Math.sin(i * 2.1), lLz: 0.05, lRz: -0.05, torso: 0.01 * Math.sin(t * 1.6 + i), ...extra }); };
  const sentado = (a, x, z, ry, alt, extra = {}) => { a.root.position.set(x, 0, z); a.root.rotation.set(0, ry, 0); a.blob.visible = alt < 0.1; a.pose(Object.assign({ y: -0.95 + alt + 0.1, lL: -1.5, lR: -1.5, kL: alt < 0.1 ? 2.3 : 1.5, kR: alt < 0.1 ? 2.3 : 1.5, lLz: alt < 0.1 ? 0.55 : 0.08, lRz: alt < 0.1 ? -0.55 : -0.08, aLz: 0.34, aRz: -0.34, eL: 0.6, eR: 0.6, aLx: -0.35, aRx: -0.35, torso: 0.1 }, extra)); };
  const DEITA = [[-2.12, 0.42, 1.48, 0], [-2.12, 1.5, 1.48, 0], [-0.15, 0.42, -1.45, Math.PI / 2], [-0.15, 1.5, -1.45, Math.PI / 2], [2.12, 0.42, -0.6, Math.PI], [2.12, 1.5, -0.6, Math.PI], [-0.3, 0.01, 0.85, -Math.PI / 2 + 0.08]];
  const SLOT = [[-0.95, 0.8], [-0.32, 0.8], [0.32, 0.8], [0.95, 0.8], [-0.62, 1.65], [0.0, 1.7], [0.62, 1.65]];
  const X0 = 100 - 3.9, VEL = 1.25;

  function renderFrame(t) {
    const sh = L.shot(t), nome = sh.nome, cam = (typeof window !== 'undefined' && window.__camOv) || sh.cam;
    const noDorm = ['gancho', 'volta', 'dorm', 'mesa', 'janela', 'vespera', 'final'].includes(nome), naRua = nome === 'empresa' || nome === 'chegada', noTreino = nome === 'treino', noShow = false;
    const dormir = nome === 'gancho' || nome === 'volta';
    dorm.visible = noDorm; cidJan.visible = noDorm; ruasJan.visible = noDorm; rua.visible = naRua; cidRua.visible = naRua; treino.visible = noTreino; show.visible = noShow;
    for (const r of R) r.c.visible = noTreino;
    ladoM.color.setHex(naRua ? 0xffffff : 0x3e3a58); ladoM.emissiveIntensity = naRua ? 0.8 : 1.3;
    // ---- céu e luz por cenário
    const vira = 0;
    ceuM.uniforms.tt.value = t; ceuM.uniforms.noite.value = naRua ? 0.15 + 0.3 * smooth(4.2, 31, t) : 1; ceuM.uniforms.roxo.value = 0;
    scene.fog.density = naRua ? 0.006 : noDorm ? 0.004 : 0.0;
    scene.fog.color.setHex(naRua ? 0xd8a8b0 : 0x2e2648);
    hemi.intensity = naRua ? 0.75 : noDorm ? 0.32 : noTreino ? 0.5 : 0.25; hemi.color.setHex(naRua ? 0xffd8d0 : 0xc8c0ff);
    sol.color.setHex(naRua ? 0xffc8a0 : noDorm ? 0x9ab0ff : 0xf4f8ff); sol.intensity = naRua ? 1.6 : noDorm ? 0.55 : 1.1;
    const fx = naRua ? 100 : noTreino ? 200 : 0;
    if (naRua) { sol.position.set(fx - 14, 9, 12); sol.target.position.set(fx, 0, 0.5); }
    else if (noDorm) { sol.position.set(1.2, 4.5, -6); sol.target.position.set(0.3, 0, 0.6); }
    else { sol.position.set(fx + 1.5, 9, 2.5); sol.target.position.set(fx, 0, -0.5); }
    preench.position.set(cam[0][0] + 3, cam[0][1] + 4, cam[0][2] + 4); preench.target.position.set(...cam[1]); preench.intensity = 0.3;
    luzes.forEach((l) => (l.intensity = 0));
    if (noDorm) { const pisc = 0.9 + 0.1 * Math.sin(t * 3); luzes[0].position.set(2.3, 1.0, -1.5); luzes[0].intensity = 9 * pisc; luzes[0].color.setHex(0xffc070); luzes[1].position.set(0, 2.3, -1.5); luzes[1].intensity = 2.5; luzes[1].color.setHex(0xffb8d0);
      if (nome === 'mesa' || nome === 'vespera' || nome === 'final') { luzes[2].position.set(0.15, 1.6, 0.35); luzes[2].intensity = 5; luzes[2].color.setHex(0xffd8a0); }
      if (nome === 'vespera') { luzes[4].position.set(1.9, 1.7, -1.2); luzes[4].intensity = 2.5 * smooth(64, 67, t); luzes[4].color.setHex(0xfff0d8); }
      if (nome === 'dorm') { luzes[3].position.set(1.4, 1.1, 1.1); luzes[3].intensity = 1.5; luzes[3].color.setHex(0x9a8aff); } }
    if (naRua) { luzes[0].position.set(103.2, 4.3, 3); luzes[0].intensity = 8 * smooth(12, 24, t); luzes[0].color.setHex(0xffd8a0); luzes[1].position.set(100, 1.6, 1.4); luzes[1].intensity = 3; luzes[1].color.setHex(0xffc890); }
    if (noTreino) { luzes[0].position.set(200, 2.9, 0.5); luzes[0].intensity = 6; luzes[0].color.setHex(0xf0f4ff); }
    spots.forEach((s) => (s.intensity = 0));
    // ---- personagens
    M.forEach((a, i) => { a.root.visible = true; a.blob.visible = true; a.root.scale.setScalar(1); a.mats.camisa.color.copy(a.cor0[0]); a.mats.camisaLisa.color.copy(a.cor0[1]); });
    if (dormir) { M.forEach((a, i) => { const [x, y, z, ry] = DEITA[i]; deitado(a, x, y + 0.24, z, ry, t, i); }); }
    else if (nome === 'dorm') {
      const [x1, y1, z1, r1] = DEITA[1]; deitado(M[1], x1, y1 + 0.24, z1, r1, t, 1, { aRx: -2.0, aRz: -0.4, eR: 1.3, head: -0.35, headY: 0.15 });   // no celular, beliche de cima
      const [x5, y5, z5, r5] = DEITA[5]; deitado(M[5], x5, y5 + 0.24, z5, r5, t, 5, { aLx: -1.8, aRx: -1.8, aLz: 0.4, aRz: -0.4, eL: 1.2, eR: 1.2, head: -0.3 });
      sentado(M[0], 1.55, 1.0, Math.PI / 2 + 0.25, 0.48, { aLx: -0.95, aRx: -0.95, aLz: 0.36, aRz: -0.36, eL: 1.05, eR: 1.05, head: 0.3, headY: 0.06 * Math.sin(t * 5) }); // na escrivaninha
      const fala = Math.abs(Math.sin(t * 2.6));
      sentado(M[2], -1.6, 0.9, Math.PI / 2, 0.44, { aRx: -0.55 - 0.35 * fala, aRz: -0.55, eR: 1.1 + 0.2 * fala, headY: 0.35, head: -0.05 }); // conversando na beirada do beliche
      sentado(M[3], -1.6, 0.0, Math.PI / 2 - 0.3, 0.44, { aLx: -0.4, eL: 0.9, headY: -0.3, head: 0.05 + 0.05 * Math.sin(t * 3) });
      sentado(M[4], 0.1, 0.9, -0.3 + Math.PI, 0.0, { aLx: -0.85, aRx: -0.85, aLz: 0.38, aRz: -0.38, eL: 1.25, eR: 1.25, head: 0.35, torso: 0.22 });     // jogando no celular, no chão
      const al = 0.5 + 0.5 * Math.sin(t * 1.6);
      sentado(M[6], 0.55, 0.15, -2.2, 0.0, { aLz: 2.4 + 0.15 * al, aRz: -2.4 - 0.15 * al, aLx: 0, aRx: 0, eL: 0.3, eR: 0.3, torsoZ: 0.18 * Math.sin(t * 0.8), torso: 0.05 }); // alongando
    }
    else if (nome === 'mesa' || nome === 'vespera' || nome === 'final') { M.forEach((a, i) => { const ang = i / 7 * Math.PI * 2 + 0.2, r = 0.95; const x = 0.15 + Math.cos(ang) * r, z = 0.35 + Math.sin(ang) * r; const ry = Math.atan2(0.15 - x, 0.35 - z);
      if (nome === 'mesa') { const come = smooth(0.35, 1, Math.max(0, Math.sin(t * 1.7 + i * 1.3))); sentado(a, x, z, ry, 0.0, { aRx: -0.75 - 0.55 * come, aRz: -0.38, eR: 1.25 + 0.65 * come, aLx: -0.6, aLz: 0.4, eL: 1.1, torso: 0.22 - 0.06 * come, head: 0.18 - 0.14 * come, headY: 0.15 * Math.sin(t * 0.9 + i) }); }
      else { const olha = nome === 'vespera' ? smooth(64.5, 66, t) : 0; sentado(a, x, z, ry, 0.0, { aLx: -0.55, aRx: -0.55, eL: 0.9, eR: 0.9, torso: 0.12, head: -0.05 + 0.03 * Math.sin(t * 1.1 + i) - 0.15 * olha, headY: 0.25 * Math.sin(t * 0.5 + i * 1.7) * (1 - olha) }); } }); }
    else if (nome === 'janela') { const pos_ = [[0.42, -1.35, 0.45], [1.98, -1.35, -0.45]]; [0, 6].forEach((idx, k) => { const a = M[idx]; a.root.position.set(pos_[k][0], 0, pos_[k][1]); a.root.rotation.set(0, Math.PI + pos_[k][2], 0); a.pose({ ...respira(t, idx), head: -0.12, headY: 0.1 * Math.sin(t * 0.5 + k), aLx: k === 0 ? -0.6 : 0, eL: k === 0 ? 1.3 : 0.22 }); });
      sentado(M[4], 1.2, -1.45, Math.PI, 0.0, { head: -0.35, aLx: -0.55, aRx: -0.55, eL: 1.1, eR: 1.1 }); sentado(M[1], -0.4, -0.95, Math.PI + 0.1, 0.44, { head: -0.15 }); sentado(M[3], -1.3, -0.95, Math.PI - 0.1, 0.44, { head: -0.15 }); sentado(M[2], -1.6, 0.7, Math.PI / 2 + 0.8, 0.44, { head: -0.1 }); sentado(M[5], 0.25, 0.2, Math.PI, 0.0, { head: -0.2 }); }
    else if (naRua) {
      // chegadas um a um: caminha (velocidade constante, sem escorregar), sobe no degrau, vira e acena; quem já chegou olha para o novato
      let novatoX = null;
      M.forEach((a, i) => { const sx = 100 + SLOT[i][0], sz = SLOT[i][1], y0 = sz < 1.3 ? 0.3 : 0.14; const dist = sx - X0, tc = CHEGA[i], ts = tc - dist / VEL;
        if (nome === 'empresa' || t < ts) { a.root.visible = false; return; }
        const d = Math.min(dist, (t - ts) * VEL), u = d / dist, x = X0 + d, z = lerp(2.45, sz, smooth(0.62, 1, u)), alt = lerp(0.14, y0, smooth(0.8, 0.97, u));
        a.root.position.set(x, alt, z);
        const frente = 0.12 * (i - 3) * (sz < 1.3 ? 1 : 0.6), dirAnda = Math.PI / 2 - 0.55 * smooth(0.6, 0.95, u);
        if (t < tc) { novatoX = x; a.root.rotation.set(0, dirAnda, 0); const pa = passo(d, i * 0.7); a.pose(u > 0.93 ? mix(pa, respira(t, i), smooth(0.93, 1, u)) : pa); }
        else { const vir = smooth(tc, tc + 0.55, t); a.root.rotation.set(0, lerp(dirAnda, frente, vir), 0);
          const ac = smooth(tc + 0.35, tc + 0.75, t) * (1 - smooth(tc + 1.9, tc + 2.4, t)), ab = Math.sin(t * 9) * ac;
          const base = respira(t, i), aceno = { aRz: -2.35, aRx: -0.25, eR: 0.75 + 0.35 * ab, headY: 0, head: -0.05 };
          a.pose(mix(base, aceno, ac)); a._x = x; } });
      if (novatoX !== null) M.forEach((a, i) => { if (a.root.visible && t >= CHEGA[i] + 2.4) { const hy = clamp((novatoX - a.root.position.x) * 0.35, -0.7, 0.7); a.pose({ ...respira(t, i), headY: hy, torsoY: hy * 0.25 }); } }); }
    else if (noTreino) { const FORM = [[0, -0.1], [-1.1, 0.6], [1.1, 0.6], [-2.1, 1.3], [2.1, 1.3], [-0.55, 1.6], [0.55, 1.6]];
      M.forEach((a, i) => { a.root.position.set(200 + FORM[i][0], 0, FORM[i][1]); a.root.rotation.set(0, Math.PI, 0); a.pose(coreo(t, i)); }); }
    M.forEach((a) => a.root.updateMatrixWorld(true));
    // ---- reflexo no espelho: copia as transformações
    if (noTreino) for (const r of R) { for (let k = 0; k < r.src.length; k++) { const s = r.src[k], d = r.dst[k]; d.position.copy(s.position); d.quaternion.copy(s.quaternion); d.scale.copy(s.scale); d.visible = s.visible; } r.c.position.x -= 200; }
    // ---- cobertores (só quando dormem)
    BEL.forEach((b, k) => b.cobs.forEach((c, n) => { c.visible = dormir || (nome === 'dorm' && ((k === 0 && n === 1) || (k === 2 && n === 1))); }));
    colch.visible = dormir || nome === 'dorm'; colchCob.visible = dormir; mesinha.visible = nome === 'mesa';
    luzinhas.forEach((m, k) => m.material.color.setHSL([0.12, 0.92, 0.6][k % 3], 0.8, 0.6 + 0.2 * Math.sin(t * 3 + k)));
    // ---- palco → estádio
    if (noShow) { salaP.visible = vira < 0.5; estadio.visible = vira > 0.01; estadio.children.forEach((m) => { if (m.userData.anel !== undefined) m.position.y = -26 * (1 - smooth(m.userData.anel * 0.2, m.userData.anel * 0.2 + 0.5, vira)); });
      const vis = []; for (const p of pubDados) vis.push(p.est === 0 ? vira < 0.5 : smooth(0, 1, (vira * 1.4 - p.z / 40)) > 0.5);
      pubDados.forEach((p, i) => { const pula = (nome === 'final' || (vira > 0.8)) ? 0.12 * Math.abs(Math.sin(t * 5 + i)) : nome === 'estreia' && t > EV.palmas ? 0.05 * Math.abs(Math.sin(t * 6 + i)) : 0; dm.position.set(p.x, pula, p.z); dm.rotation.set(0, Math.PI + (hash(i) - 0.5) * 0.4, 0); dm.scale.setScalar(vis[i] ? 1 : 0); dm.updateMatrix(); corpoI.setMatrixAt(i, dm.matrix); cabI.setMatrixAt(i, dm.matrix); });
      corpoI.instanceMatrix.needsUpdate = cabI.instanceMatrix.needsUpdate = true;
      // bastões de luz na arquibancada (onda roxa)
      for (let i = 0; i < arqFase.length; i++) { const zz = arqPos[i * 3 + 2], xx = arqPos[i * 3], d = Math.hypot(xx, zz - 6) / 80; const on = smooth(d - 0.05, d + 0.05, vira * 1.1); const ond = 0.75 + 0.25 * Math.sin(t * 4 - Math.atan2(xx, zz - 6) * 3 + arqFase[i] * 2); const cc = on * ond;
        arqCor[i * 3] = cc * 0.62; arqCor[i * 3 + 1] = cc * 0.38; arqCor[i * 3 + 2] = cc * 1.0; } arqGeo.attributes.color.needsUpdate = true;
      pubLS.reset(); pubDados.forEach((p, i) => { if (!vis[i] || p.est === 0) return; pubLS.add(300 + p.x + 0.25, 1.9 + 0.15 * Math.sin(t * 5 + i), p.z, 0.65, 0.4, 1.0, 0.9, 0.35); }); pubLS.fim();
      telaG.forEach((m, k) => m.material.color.setHSL(0.76, 0.8, 0.45 + 0.15 * Math.sin(t * 3 + k)));
      feixes.forEach((m, k) => { m.material.opacity = 0.12 * vira; m.rotation.z = 0.35 * Math.sin(t * 0.9 + k * 1.3); m.rotation.x = 0.25 + 0.15 * Math.sin(t * 0.7 + k); });
      confete.reset(); if (vira > 0.5) for (let i = 0; i < 600; i++) { const fase = (t * 0.25 + hash(i * 1.3)) % 1; confete.add(300 + (hash(i * 2.1) - 0.5) * 30, 18 - fase * 18, (hash(i * 3.7) - 0.2) * 24, ...([[0.8, 0.6, 1], [1, 1, 1], [0.6, 0.4, 1], [1, 0.8, 0.95]][i % 4]), 0.8 * Math.min(1, (1 - fase) * 4), 0.2); } confete.fim(); }
    else { pubLS.reset(); pubLS.fim(); confete.reset(); confete.fim(); }
    // ---- poeira dourada no dormitório / suor no treino
    poeira.reset(); if (noDorm) for (let i = 0; i < 150; i++) { const fx_ = (hash(i * 1.1) - 0.5) * 4.6, fz = (hash(i * 2.3) - 0.5) * 3.4, fy = 0.3 + ((hash(i * 3.3) * 2.3 + t * 0.05) % 2.3); poeira.add(fx_ + 0.1 * Math.sin(t * 0.3 + i), fy, fz, 1, 0.85, 0.6, 0.35, 0.025); } poeira.fim();
    suor.reset(); if (noTreino) M.forEach((a, i) => { a.head.getWorldPosition(vA); for (let q = 0; q < 6; q++) { const f = (t * 1.8 + hash(i * 9 + q)) % 1; suor.add(vA.x + (hash(q + i) - 0.5) * 0.3, vA.y + 0.1 - f * 0.6, vA.z + (hash(q * 3 + i) - 0.5) * 0.2, 0.8, 0.9, 1, 0.5 * (1 - f), 0.03); } }); suor.fim();
    // ---- câmera e pós
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const esc = H * 0.5 / Math.tan(THREE.MathUtils.degToRad(cam[2]) / 2); for (const P_ of [poeira, confete, suor, pubLS, feixesP]) P_.mat.uniforms.esc.value = esc;
    ceu.position.copy(camera.position);
    renderer.toneMappingExposure = noDorm ? (dormir ? 0.8 : nome === 'janela' ? 0.82 : 0.95) : noTreino ? 0.88 : 1.0;
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    const fd = cam[3] || dist;
    pos.render(scene, camera, { foco: fd, faixa: cam[4] || Math.max(6, fd * 1.5), maxBlur: 4.5 * (W / 1080) * (cam[3] ? 1 : 0.3), aoRaio: noDorm ? 0.3 : 0.45, aoForca: 0.5 });
    return { canvas: glCanvas, info: { nome, vira } };
  }
  return { renderFrame };
}
