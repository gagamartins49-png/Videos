// ============================================================================
//  Cena 3D do Short "Como eles começaram: BTS — parte 2" (Projeto E se? #035)
//  Da estreia na TV à primeira vitória: palco de programa de música (telão que muda, câmeras de TV,
//  plateia pequena que cresce, lightsticks roxos, confete e troféu genérico), dormitório (convivência,
//  briga, reconciliação, vídeo para os fãs) e sala de treino com espelho. Sete jovens estilizados e
//  genéricos (sem rosto real, sem logo). Luz suave (PMREM), sombras, AO e profundidade de campo (pos.js).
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
  }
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
  for (let i = 0; i < 120; i++) { pubDados.push({ x: -6 + (i % 15) * 0.85 + (hash(i * 7.1) - 0.5) * 0.35, z: 7.6 + Math.floor(i / 15) * 0.85 + (hash(i * 3.9) - 0.5) * 0.3, est: 2 }); }
  const NPUB = pubDados.length;
  const corpoI = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.8, 4, 10).translate(0, 0.6, 0), liso(0xffffff, { roughness: 0.75 }), NPUB), cabI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 14, 10).translate(0, 1.36, 0), liso(0xffffff, { roughness: 0.6 }), NPUB);
  [corpoI, cabI].forEach((m) => { m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; show.add(m); });
  { const c = new THREE.Color(); pubDados.forEach((p, i) => { corpoI.setColorAt(i, c.setHex([0x3a3a4a, 0x6a5a8a, 0xe8e0f0, 0x8a6ad8, 0x2a2a34, 0xd8a8c8][Math.floor(hash(i * 7.7) * 6)])); cabI.setColorAt(i, c.setHex([0x1a1410, 0x2a1a14, 0x3a2418, 0xd8c8b0][Math.floor(hash(i * 5.1) * 4)])); }); }
  const pubLS = criarPart(1500);


  // telão do fundo do palco: texto muda por cena
  const telaTx = canvasTex(512, 220, null); let telaTxt = '';
  mesh(new THREE.PlaneGeometry(6, 2.6), new THREE.MeshBasicMaterial({ map: telaTx, toneMapped: false }), 0, 3.2, -3.04, salaP, false);
  function setTela(txt, c1, c2, sub) { const chave = txt + c1 + (sub || ''); if (telaTxt === chave) return; telaTxt = chave; const g = telaTx.userData.g, w = 512, h = 220;
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 3; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(0, 30 + k * 26); g.lineTo(w, 10 + k * 30); g.stroke(); }
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${txt.length > 6 ? 84 : 120}px Anton, Impact, sans-serif`; g.fillText(txt, w / 2, sub ? h / 2 - 18 : h / 2);
    if (sub) { g.font = '800 30px "Roboto Mono", monospace'; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillText(sub, w / 2, h - 34); } telaTx.needsUpdate = true; }
  setTela('2013', '#2a1a3a', '#1a1a2a');
  // câmeras de TV (genéricas) em tripés + luz vermelha "no ar"
  const luzAr = [];
  for (const [x, z, ry] of [[-3.7, 2.4, -0.55], [3.9, 2.8, 0.6], [-1.2, 8.4, -0.1]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; show.add(g); const met = liso(0x2a2a32, { metalness: 0.5, roughness: 0.35 });
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const l = mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.45, 6), met, Math.cos(a) * 0.28, 0.68, Math.sin(a) * 0.28, g); l.rotation.z = -Math.cos(a) * 0.38; l.rotation.x = Math.sin(a) * 0.38; }
    mesh(caixaR(0.32, 0.3, 0.62, 0.04, 2), liso(0x1c1c22, { roughness: 0.4 }), 0, 1.5, 0, g); mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 16), liso(0x111114, { roughness: 0.2, metalness: 0.4 }), 0, 1.5, -0.42, g).rotation.x = Math.PI / 2;
    mesh(caixaR(0.24, 0.18, 0.04, 0.02, 2), liso(0x3a3a48), 0, 1.72, 0.33, g); luzAr.push(brilho(0xff2a2a, 0.22, 0, 1.7, 0.18, 0.9, g)); }
  // troféu genérico (dourado) e celular (posicionados pela mão a cada quadro)
  const ouro = liso(0xe8b84a, { metalness: 0.85, roughness: 0.22 });
  const trofeu = new THREE.Group(); scene.add(trofeu);
  { mesh(caixaR(0.16, 0.07, 0.16, 0.015, 2), liso(0x2a2230, { roughness: 0.4 }), 0, -0.1, 0, trofeu); mesh(new THREE.CylinderGeometry(0.018, 0.03, 0.16, 12), ouro, 0, 0.0, 0, trofeu);
    const perfil = [[0.0, 0], [0.03, 0.01], [0.075, 0.06], [0.1, 0.15], [0.105, 0.2], [0.0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)); mesh(new THREE.LatheGeometry(perfil, 24), ouro, 0, 0.08, 0, trofeu);
    const est = new THREE.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.035 : 0.08, a = k / 10 * Math.PI * 2 + Math.PI / 2; k ? est.lineTo(Math.cos(a) * r, Math.sin(a) * r) : est.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    mesh(new THREE.ExtrudeGeometry(est, { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 }), ouro, 0, 0.37, -0.01, trofeu); }
  const celular = new THREE.Group(); scene.add(celular);
  { mesh(caixaR(0.075, 0.15, 0.012, 0.008, 2), liso(0x1a1a22, { roughness: 0.3 }), 0, 0, 0, celular); mesh(new THREE.PlaneGeometry(0.066, 0.135), new THREE.MeshBasicMaterial({ color: 0xffb8d8, toneMapped: false }), 0, 0, 0.0065, celular, false); brilho(0xff4a6a, 0.03, 0.025, 0.06, -0.01, 0.9, celular); }
  // plateia extra para a vitória (mais fãs) — usa a mesma instância do público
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

  // ---- poses extras
  const aceno = (t, ph = 0) => ({ aRz: -2.35, aRx: -0.25, eR: 0.75 + 0.35 * Math.sin(t * 9 + ph), headY: 0, head: -0.05 });
  const palma = (t, ph = 0) => { const c = 0.5 + 0.5 * Math.sin(t * 13 + ph); return { aLx: -1.0, aRx: -1.0, aLz: 0.3, aRz: -0.3, eL: 1.25 + 0.35 * c, eR: 1.25 + 0.35 * c, torso: 0.04 }; };
  const choro = (t, ph = 0) => ({ aLx: -1.55, aRx: -1.55, aLz: 0.36, aRz: -0.36, eL: 2.15, eR: 2.15, head: 0.32 + 0.03 * Math.sin(t * 5 + ph), torso: 0.28 + 0.03 * Math.sin(t * 5 + ph) });
  const reverencia = (k) => ({ torso: 0.55 * k, head: 0.25 * k, hipX: 0.12 * k, aLx: 0.05, aRx: 0.05, aLz: 0.3, aRz: -0.3, eL: 0.25, eR: 0.25 });
  const pula = (t, i) => { const j = Math.max(0, Math.sin(t * 7.5 + i * 1.3)); return { y: 0.2 * j, kL: 0.5 * (1 - j), kR: 0.5 * (1 - j), lL: -0.25 * (1 - j), lR: -0.25 * (1 - j), aLz: 2.5 + 0.2 * j, aRz: -2.5 - 0.2 * j, eL: 0.3, eR: 0.3, head: -0.15 }; };
  const discute = (t, ph, ativo) => { const s1 = Math.sin(t * 6.5 + ph), s2 = Math.sin(t * 4.3 + ph * 2); return mix({ ...respira(t, ph), aLx: -0.2, aRx: -0.2 }, { aRx: -0.85 - 0.35 * s1, eR: 1.1 + 0.4 * s1, aRz: -0.45, aLx: -0.6 - 0.25 * s2, eL: 1.0 + 0.3 * s2, aLz: 0.45, torso: 0.1 + 0.04 * s1, head: -0.08 + 0.05 * s2, headY: 0.1 * s2 }, ativo); };
  const FP = [[0, -0.45], [-1.0, -0.95], [1.0, -0.95], [-2.0, -1.45], [2.0, -1.45], [-0.5, -1.75], [0.5, -1.75]];   // formação no palco
  const LINHA = [0, -1.4, -0.7, -2.1, 0.7, 2.1, 1.4];   // fila de frente (premiação / vitória): RM no centro
  const vB = new THREE.Vector3();
  function noPalco(a, i, x, z, ry = 0) { a.root.position.set(300 + x, PALCO_Y, z); a.root.rotation.set(0, ry, 0); }

  function renderFrame(t) {
    const sh = L.shot(t), nome = sh.nome, cam = (typeof window !== 'undefined' && window.__camOv) || sh.cam;
    const noDorm = ['convive', 'briga', 'paz', 'fas', 'espera'].includes(nome), noTreino = nome === 'cacula' || nome === 'treino2', noShow = ['gancho', 'volta', 'estreia', 'publico', 'premio', 'vitoria', 'final'].includes(nome), naRua = false;
    const escuro = nome === 'gancho' || nome === 'volta';
    dorm.visible = noDorm; cidJan.visible = noDorm; ruasJan.visible = noDorm; rua.visible = false; cidRua.visible = false; treino.visible = noTreino; show.visible = noShow;
    estadio.visible = false; arq.visible = false; feixes.forEach((m) => (m.visible = false));
    for (const r of R) r.c.visible = noTreino;
    ladoM.color.setHex(0x3e3a58); ladoM.emissiveIntensity = 1.3;
    // ---- céu e luz por cenário
    ceuM.uniforms.tt.value = t; ceuM.uniforms.noite.value = 1; ceuM.uniforms.roxo.value = noShow ? 0.6 : 0;
    scene.fog.density = noDorm ? 0.004 : 0.0; scene.fog.color.setHex(0x2e2648);
    hemi.intensity = noDorm ? 0.32 : noTreino ? 0.5 : escuro ? 0.12 : 0.32; hemi.color.setHex(0xc8c0ff);
    sol.color.setHex(noDorm ? 0x9ab0ff : noTreino ? 0xf4f8ff : 0xe8d8ff); sol.intensity = noDorm ? 0.55 : noTreino ? 1.1 : escuro ? 0.15 : 0.5;
    const fx = noTreino ? 200 : noShow ? 300 : 0;
    if (noDorm) { sol.position.set(1.2, 4.5, -6); sol.target.position.set(0.3, 0, 0.6); }
    else if (noShow) { sol.position.set(fx + 2, 9, 7); sol.target.position.set(fx, 0.9, -1); }
    else { sol.position.set(fx + 1.5, 9, 2.5); sol.target.position.set(fx, 0, -0.5); }
    preench.position.set(cam[0][0] + 3, cam[0][1] + 4, cam[0][2] + 4); preench.target.position.set(...cam[1]); preench.intensity = 0.3;
    luzes.forEach((l) => (l.intensity = 0)); spots.forEach((s) => (s.intensity = 0));
    if (noDorm) { const pisc = 0.9 + 0.1 * Math.sin(t * 3); luzes[0].position.set(2.3, 1.0, -1.5); luzes[0].intensity = 9 * pisc; luzes[0].color.setHex(0xffc070); luzes[1].position.set(0, 2.3, -1.5); luzes[1].intensity = 2.5; luzes[1].color.setHex(0xffb8d0);
      luzes[3].position.set(1.4, 1.6, 1.4); luzes[3].intensity = 2.0; luzes[3].color.setHex(0xffe0c0);
      if (nome === 'espera') { luzes[2].position.set(0.15, 1.6, 0.35); luzes[2].intensity = 4; luzes[2].color.setHex(0x9ab0ff); }
      if (nome === 'fas') { luzes[2].position.set(0.3, 1.5, 1.2); luzes[2].intensity = 3; luzes[2].color.setHex(0xffd8e8); } }
    if (noTreino) { luzes[0].position.set(200, 2.9, 0.5); luzes[0].intensity = 6; luzes[0].color.setHex(0xf0f4ff); }
    if (noShow) {
      const festa = nome === 'vitoria' ? smooth(61.0, 61.5, t) : nome === 'final' ? 1 : 0;
      const corS = nome === 'premio' ? 0xffd8a0 : festa > 0.5 ? 0xffc8f0 : 0xd8c8ff;
      const forca = escuro ? [26, 0, 0] : [30, 22, 22];
      [[0, 7, 4.5], [-4, 6, 3], [4, 6, 3]].forEach(([x, y, z], k) => { const s = spots[k]; s.position.set(300 + x, y, z); s.target.position.set(300 + (k ? x * 0.3 : 0), PALCO_Y, -1.1); s.angle = escuro ? 0.22 : 0.42; s.penumbra = 0.7; s.color.setHex(k === 0 ? 0xffffff : corS); s.intensity = forca[k] * (1 + 0.3 * festa); });
      luzes[0].position.set(300, 4.2, 1.5); luzes[0].intensity = escuro ? 0 : 6; luzes[0].color.setHex(nome === 'premio' ? 0xffc890 : 0xb890ff);
      luzes[1].position.set(300, 2.0, 6.5); luzes[1].intensity = escuro ? 0 : 3; luzes[1].color.setHex(0x8a6aff);
      if (festa > 0) { luzes[2].position.set(300 + 2.5 * Math.sin(t * 2), 3.5, 0.5); luzes[2].intensity = 8 * festa; luzes[2].color.setHSL((0.8 + 0.1 * Math.sin(t)) % 1, 0.8, 0.6); }
      if (nome === 'premio' || nome === 'gancho' || nome === 'volta' || nome === 'estreia' || nome === 'publico') setTela('2013', '#2a1a3a', '#1a1a2a', nome === 'premio' ? null : null);
      if (nome === 'premio') setTela('REVELAÇÃO', '#5a3a10', '#2a1a08', 'ARTISTA DO ANO • 2013');
      if (nome === 'vitoria') t < 61.0 ? setTela('1º LUGAR?', '#2a1a3a', '#120a24', 'MAIO • 2015') : setTela('1º LUGAR', '#a03ad8', '#3a0a6a', 'MAIO • 2015');
      if (nome === 'final') setTela('OBRIGADO!', '#7a3ad8', '#2a0a5a');
      luzAr.forEach((b, k) => (b.material.opacity = 0.5 + 0.45 * (Math.sin(t * 4 + k) > 0 ? 1 : 0.2)));
    }
    // ---- personagens
    M.forEach((a, i) => { a.root.visible = true; a.blob.visible = true; a.root.scale.setScalar(1); a.mats.camisa.color.copy(a.cor0[0]); a.mats.camisaLisa.color.copy(a.cor0[1]); });
    trofeu.visible = false; celular.visible = false;
    if (noShow && (nome === 'gancho' || nome === 'volta')) {
      const ergue = nome === 'gancho' ? smooth(1.6, 2.6, t) : 0;
      M.forEach((a, i) => { noPalco(a, i, FP[i][0], FP[i][1]); a.pose({ ...respira(t, i), head: 0.4 * (1 - ergue), aLz: 0.35, aRz: -0.35, kL: 0.12, kR: 0.12, lL: -0.06, lR: -0.06 }); }); }
    else if (nome === 'estreia' || nome === 'publico') { M.forEach((a, i) => { noPalco(a, i, FP[i][0], FP[i][1]); a.pose(coreo(t, i)); }); }
    else if (nome === 'premio') {
      M.forEach((a, i) => { noPalco(a, i, LINHA[i], -0.05);
        if (i === 0) { const ergue = smooth(44.4, 44.9, t) * (1 - smooth(46.3, 46.7, t)); const rv = smooth(46.4, 47.0, t);
          a.pose(mix(mix({ ...respira(t, 0), aRx: -1.05, aRz: -0.32, eR: 1.35 }, { ...respira(t, 0), aRz: -2.5, aRx: -0.3, eR: 0.35, head: -0.1 }, ergue), { ...reverencia(1), aRx: -1.05, aRz: -0.32, eR: 1.35 }, rv)); }
        else { const rv = smooth(46.4 + 0.05 * i, 47.0 + 0.05 * i, t); a.pose(mix({ ...respira(t, i), ...palma(t, i), headY: clamp(-LINHA[i] * 0.25, -0.5, 0.5) }, reverencia(1), rv)); } });
      trofeu.visible = true; }
    else if (nome === 'vitoria') {
      M.forEach((a, i) => { noPalco(a, i, LINHA[i], -0.05);
        const espera = { ...respira(t, i), aLx: -0.45, aRx: -0.45, aLz: 0.32, aRz: -0.32, eL: 1.15, eR: 1.15, head: 0.08 + 0.04 * Math.sin(t * 2 + i), dx: 0.015 * Math.sin(t * 2.2 + i) };
        if (t < 61.0) { a.pose(espera); return; }
        const fe = smooth(61.0, 61.3, t), em = smooth(63.1, 63.8, t);
        let emo;
        if (i === 0) emo = { ...respira(t, 0), aRz: -2.45, aRx: -0.35, eR: 0.35, aLx: -1.5, aLz: 0.36, eL: 2.1, head: 0.12 };   // ergue o troféu e enxuga o rosto
        else if (i === 1 || i === 5) emo = choro(t, i);
        else if (i === 2 || i === 6) emo = mix(reverencia(1), reverencia(0.4), 0.5 + 0.5 * Math.sin(t * 1.5 + i));
        else emo = { ...respira(t, i), ...palma(t, i), head: 0.15 };
        a.pose(em > 0 ? mix(pula(t, i), emo, em) : mix(espera, pula(t, i), fe)); });
      trofeu.visible = t > 61.6; }
    else if (nome === 'final') { M.forEach((a, i) => { noPalco(a, i, LINHA[i] * 1.05, -0.05, Math.PI * 0 + (LINHA[i] * -0.05)); a.pose(mix(respira(t, i), aceno(t, i), smooth(68.2 + 0.1 * i, 68.7 + 0.1 * i, t))); }); }
    else if (nome === 'convive') {
      const [x1, y1, z1, r1] = DEITA[1]; deitado(M[1], x1, y1 + 0.24, z1, r1, t, 1, { aRx: -2.0, aRz: -0.4, eR: 1.3, head: -0.35, headY: 0.15 });
      const [x5, y5, z5, r5] = DEITA[5]; deitado(M[5], x5, y5 + 0.24, z5, r5, t, 5, { aLx: -1.8, aRx: -1.8, aLz: 0.4, aRz: -0.4, eL: 1.2, eR: 1.2, head: -0.3 });
      sentado(M[0], 1.55, 1.0, Math.PI / 2 + 0.25, 0.48, { aLx: -0.95, aRx: -0.95, aLz: 0.36, aRz: -0.36, eL: 1.05, eR: 1.05, head: 0.3, headY: 0.06 * Math.sin(t * 5) });
      const fala = Math.abs(Math.sin(t * 2.6));
      sentado(M[2], -1.6, 0.9, Math.PI / 2, 0.44, { aRx: -0.55 - 0.35 * fala, aRz: -0.55, eR: 1.1 + 0.2 * fala, headY: 0.35, head: -0.05 });
      sentado(M[3], -1.6, 0.0, Math.PI / 2 - 0.3, 0.44, { aLx: -0.4, eL: 0.9, headY: -0.3, head: 0.05 + 0.05 * Math.sin(t * 3) });
      sentado(M[4], 0.1, 0.9, -0.3 + Math.PI, 0.0, { aLx: -0.85, aRx: -0.85, aLz: 0.38, aRz: -0.38, eL: 1.25, eR: 1.25, head: 0.35, torso: 0.22 });
      const al = 0.5 + 0.5 * Math.sin(t * 1.6);
      sentado(M[6], 0.55, 0.15, -2.2, 0.0, { aLz: 2.4 + 0.15 * al, aRz: -2.4 - 0.15 * al, aLx: 0, aRx: 0, eL: 0.3, eR: 0.3, torsoZ: 0.18 * Math.sin(t * 0.8), torso: 0.05 }); }
    else if (nome === 'briga' || nome === 'paz') {
      // dois discutem por bobeira; um chora de cansaço na beirada do beliche; depois "toca aqui" e todo mundo se acalma
      const w = Math.sin(t * 1.7), paz = nome === 'paz', toca = paz ? smooth(26.6, 27.0, t) * (1 - smooth(27.35, 27.8, t)) : 0, calma = paz ? smooth(27.3, 28.2, t) : 0;
      M[0].root.position.set(-0.76, 0, 0.51); M[0].root.rotation.set(0, 1.84, 0);
      M[4].root.position.set(-0.14, 0, 0.09); M[4].root.rotation.set(0, -0.61, 0);
      const ri = 0.5 + 0.5 * Math.sin(t * 9);
      const ok = (i) => ({ ...respira(t, i), torso: 0.05 + 0.03 * ri * calma, head: -0.08, headY: 0 });
      const highL = { aLz: 0.5, aLx: -1.95, eL: 0.25, torso: -0.04, headY: 0 };
      if (!paz) { M[0].pose(discute(t, 0, smooth(-0.2, 0.3, w))); M[4].pose(discute(t, 2.0, smooth(-0.2, 0.3, -w))); }
      else { M[0].pose(mix(mix(discute(t, 0, 0.3), { ...respira(t, 0), aRz: -0.5, aRx: -1.95, eR: 0.25, headY: 0 }, toca), ok(0), calma));
        M[4].pose(mix(mix(discute(t, 2.0, 0.2), { ...respira(t, 4), ...highL }, toca), ok(4), calma)); }
      const levanta = paz ? smooth(27.6, 28.6, t) : 0;
      sentado(M[3], -1.55, 1.15, Math.PI / 2 + 0.2, 0.44, mix(choro(t, 3), { aLx: -0.4, aRx: -0.4, eL: 0.7, eR: 0.7, head: -0.05, headY: -0.2, torso: 0.1 }, levanta));
      sentado(M[6], -1.55, 1.75, Math.PI / 2 - 0.2, 0.44, { aRx: -0.9 * (paz ? 1 : 0.3), aRz: -0.32, eR: 0.5, headY: 0.45, head: 0.05, torso: 0.12 + 0.08 * (paz ? 1 : 0) });
      sentado(M[1], 1.55, 1.0, Math.PI / 2 + 0.25 + Math.PI * 0.6, 0.48, { headY: -0.4 + 0.3 * calma, head: 0.05, aLx: -0.4, aRx: -0.4 });
      sentado(M[2], 0.55, -0.85, -0.3 + Math.PI, 0.0, { headY: 0.4, head: -0.05, aLx: -0.4, aRx: -0.4, eL: 0.8, eR: 0.8 });
      sentado(M[5], -0.45, -0.95, Math.PI * 0.1, 0.0, { headY: 0.35 * (1 - calma) + 0.1, head: 0.05, aLx: -0.6, aRx: -0.6, eL: 1.0, eR: 1.0, torso: 0.15 }); }
    else if (nome === 'cacula') {
      // o caçula aprende a coreografia ao lado de um dos mais velhos (no começo com atraso, depois junto)
      const atraso = 0.35 * (1 - smooth(32.5, 34.5, t));
      M[2].root.position.set(200 + 0.45, 0, 0.45); M[2].root.rotation.set(0, Math.PI, 0); M[2].pose(coreo(t, 0));
      M[5].root.position.set(200 - 0.45, 0, 0.45); M[5].root.rotation.set(0, Math.PI, 0); M[5].pose(coreo(t - atraso, 0));
      const enc = [[1, -3.4, 1.7, -2.3], [3, -3.3, 2.3, -2.0], [0, 2.9, 1.9, 2.4], [4, 3.3, 2.5, 2.1], [6, -2.5, 2.6, -2.7]];
      enc.forEach(([i, x, z, ry]) => sentado(M[i], 200 + x, z, ry, 0.0, { aLx: -0.4, aRx: -0.4, eL: 0.8, eR: 0.8, headY: 0.2 * Math.sin(t * 0.6 + i), head: 0.05, torso: 0.1 })); }
    else if (nome === 'fas') {
      // vídeo selfie para os fãs: um segura o celular, os outros se espremem no quadro e acenam
      const cx = 0.6, cz = 2.3; const P_ = [[0, -0.1, 0.2], [2, -0.55, -0.05], [6, 0.35, -0.05], [4, -0.95, -0.45], [3, -0.2, -0.5], [5, 0.25, -0.6], [1, 0.8, -0.4]];
      P_.forEach(([i, x, z], k) => { const a = M[i]; a.root.position.set(x, 0, z); a.root.rotation.set(0, Math.atan2(cx - x, cz - z) * 0.8, 0);
        if (i === 0) a.pose({ ...respira(t, 0), aRz: -1.15, aRx: -1.25, eR: 0.25, headY: -0.25, head: -0.05, torsoY: -0.1 });
        else { const ac = smooth(EV.post + 0.1 * k, EV.post + 0.4 + 0.1 * k, t); a.pose(mix({ ...respira(t, i), headY: 0.1 * Math.sin(t + i) }, { ...aceno(t, k), torsoZ: 0.08 * Math.sin(k), dy: 0 }, ac)); } });
      celular.visible = true; }
    else if (nome === 'espera') { M.forEach((a, i) => { const ang = i / 7 * Math.PI * 2 + 0.2, r = 0.95; const x = 0.15 + Math.cos(ang) * r, z = 0.35 + Math.sin(ang) * r; const ry = Math.atan2(0.15 - x, 0.35 - z);
      const desce = smooth(48.6 + 0.12 * i, 49.6 + 0.12 * i, t); sentado(a, x, z, ry, 0.0, { aLx: -0.55, aRx: -0.55, eL: 0.9, eR: 0.9, torso: 0.12 + 0.18 * desce, head: -0.05 + 0.35 * desce, headY: 0.2 * Math.sin(t * 0.5 + i * 1.7) * (1 - desce) }); });
      celular.visible = true; celular.position.set(0.15, 0.03, 0.35); celular.rotation.set(-Math.PI / 2, 0, 0.4); }
    else if (nome === 'treino2') { const FORM = [[0, -0.1], [-1.1, 0.6], [1.1, 0.6], [-2.1, 1.3], [2.1, 1.3], [-0.55, 1.6], [0.55, 1.6]];
      M.forEach((a, i) => { a.root.position.set(200 + FORM[i][0], 0, FORM[i][1]); a.root.rotation.set(0, Math.PI, 0); a.pose(coreo(t, i)); }); }
    M.forEach((a) => a.root.updateMatrixWorld(true));
    // ---- objetos na mão: troféu (RM) e celular (selfie)
    if (trofeu.visible) { M[0].maoR.getWorldPosition(vB); trofeu.position.copy(vB).add(new THREE.Vector3(0, 0.02, 0.02)); trofeu.rotation.set(0, 0, 0); }
    if (celular.visible && nome === 'fas') { M[0].maoR.getWorldPosition(vB); celular.position.copy(vB); M[0].head.getWorldPosition(vA); celular.lookAt(vA); }
    // ---- reflexo no espelho: copia as transformações
    if (noTreino) for (const r of R) { for (let k = 0; k < r.src.length; k++) { const s = r.src[k], d = r.dst[k]; d.position.copy(s.position); d.quaternion.copy(s.quaternion); d.scale.copy(s.scale); d.visible = s.visible; } r.c.position.x -= 200; }
    // ---- dormitório
    BEL.forEach((b, k) => b.cobs.forEach((c, n) => { c.visible = nome === 'convive' && ((k === 0 && n === 1) || (k === 2 && n === 1)); }));
    colch.visible = noDorm && nome !== 'espera'; colchCob.visible = false; mesinha.visible = false;
    luzinhas.forEach((m, k) => m.material.color.setHSL([0.12, 0.92, 0.6][k % 3], 0.8, 0.6 + 0.2 * Math.sin(t * 3 + k)));
    // ---- plateia: pequena e parada na estreia; cresce e acende lightsticks na vitória
    if (noShow) {
      const maior = nome === 'vitoria' || nome === 'final', festa = nome === 'vitoria' ? smooth(61.0, 61.5, t) : nome === 'final' ? 1 : 0;
      const vis = pubDados.map((p) => p.est === 0 || (p.est === 2 && maior));
      pubDados.forEach((p, i) => { let y = 0; if (festa > 0) y = 0.12 * festa * Math.abs(Math.sin(t * 5 + i));
        else if (nome === 'publico' || nome === 'estreia') y = (i % 9 === 0) ? 0.05 * Math.abs(Math.sin(t * 6 + i)) : 0;
        else if (nome === 'premio') y = 0.03 * Math.abs(Math.sin(t * 6 + i));
        dm.position.set(p.x, y, p.z); dm.rotation.set(0, Math.PI + (hash(i) - 0.5) * 0.4, 0); dm.scale.setScalar(vis[i] ? 1 : 0); dm.updateMatrix(); corpoI.setMatrixAt(i, dm.matrix); cabI.setMatrixAt(i, dm.matrix); });
      corpoI.instanceMatrix.needsUpdate = cabI.instanceMatrix.needsUpdate = true;
      pubLS.reset(); const temLS = nome === 'premio' || maior;
      if (temLS) pubDados.forEach((p, i) => { if (!vis[i]) return; if (nome === 'premio' && i % 3) return; if (nome === 'vitoria' && t < 61 && i % 2) return;
        const ond = Math.sin(t * (festa > 0 ? 5 : 2.5) + i * 0.7); pubLS.add(300 + p.x + 0.22 + 0.06 * ond, 1.75 + 0.12 * ond + 0.3 * festa * (i % 2), p.z, 0.62, 0.38, 1.0, 0.9, 0.3); }); pubLS.fim();
      confete.reset(); if (festa > 0) for (let i = 0; i < 600; i++) { const fase = ((t - 61.0) * 0.22 + hash(i * 1.3)) % 1; if (nome === 'vitoria' && (t - 61.0) * 0.22 < hash(i * 1.3) - 0.0 && fase > 0.98) continue;
        confete.add(300 + (hash(i * 2.1) - 0.5) * 12, 6.2 - fase * 6.2, -2.5 + hash(i * 3.7) * 9, ...([[0.8, 0.6, 1], [1, 1, 1], [0.6, 0.4, 1], [1, 0.8, 0.95]][i % 4]), 0.85 * Math.min(1, (1 - fase) * 4), 0.06); } confete.fim(); }
    else { pubLS.reset(); pubLS.fim(); confete.reset(); confete.fim(); }
    // ---- poeira dourada no dormitório / suor no treino
    poeira.reset(); if (noDorm || noShow) for (let i = 0; i < 150; i++) { const fx_ = (hash(i * 1.1) - 0.5) * 4.6, fz = (hash(i * 2.3) - 0.5) * 3.4, fy = 0.3 + ((hash(i * 3.3) * 2.3 + t * 0.05) % 2.3); poeira.add((noShow ? 300 : 0) + fx_ + 0.1 * Math.sin(t * 0.3 + i), fy + (noShow ? 0.9 : 0), fz - (noShow ? 1 : 0), 1, 0.85, 0.6, noShow ? 0.25 : 0.35, 0.025); } poeira.fim();
    suor.reset(); if (noTreino) M.forEach((a, i) => { if (nome === 'cacula' && i !== 2 && i !== 5) return; a.head.getWorldPosition(vA); for (let q = 0; q < 6; q++) { const f = (t * 1.8 + hash(i * 9 + q)) % 1; suor.add(vA.x + (hash(q + i) - 0.5) * 0.3, vA.y + 0.1 - f * 0.6, vA.z + (hash(q * 3 + i) - 0.5) * 0.2, 0.8, 0.9, 1, 0.5 * (1 - f), 0.03); } }); suor.fim();
    // ---- câmera e pós
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const esc = H * 0.5 / Math.tan(THREE.MathUtils.degToRad(cam[2]) / 2); for (const P_ of [poeira, confete, suor, pubLS, feixesP]) P_.mat.uniforms.esc.value = esc;
    ceu.position.copy(camera.position);
    renderer.toneMappingExposure = noDorm ? (nome === 'espera' ? 0.85 : 0.95) : noTreino ? 0.88 : escuro ? 0.9 : 1.0;
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    const fd = cam[3] || dist;
    pos.render(scene, camera, { foco: fd, faixa: cam[4] || Math.max(6, fd * 1.5), maxBlur: 4.5 * (W / 1080) * (cam[3] ? 1 : 0.3), aoRaio: noDorm ? 0.3 : 0.45, aoForca: 0.5 });
    return { canvas: glCanvas, info: { nome } };
  }
  return { renderFrame };
}
