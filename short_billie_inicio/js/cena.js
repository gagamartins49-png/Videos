// ============================================================================
//  Cena 3D do Short "Como eles começaram: Billie Eilish — parte 1" (Projeto E se? #034)
//  Estilo low poly polido e aconchegante: quarto pequeno do irmão virado estúdio caseiro (computador com
//  tela viva, microfone simples, teclado, espuma nas paredes), rua de Los Angeles ao pôr do sol com a
//  casinha e palmeiras, sala da aula de dança com espelho (reflexo real), e palco enorme diante de uma
//  multidão. Personagens estilizados e genéricos (sem rosto real, sem logo, plataforma de música genérica).
//  Luz suave (PMREM), sombras, AO e profundidade de campo (pos.js).
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { criarPos } from './pos.js';
import { fabricaAtleta, parado, andar, danca, comemora } from './atleta.js';

const { clamp, smooth, lerp, EV, CHEGA0, CHEGA_DT } = L;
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
// personagens genéricos: ela, o irmão mais velho e colegas da aula de dança
const ELA = { camisa: 0x7cc8b8, calcao: 0x2a2a34, estilo: 'longo', cabelo: 0x3a2618, pele: 0xf6dcc6 };
const IRMAO = { camisa: 0x4a4a5a, calcao: 0x2a3a5a, estilo: 'curto', cabelo: 0x5a3a24, pele: 0xf2d2b8 };
const COLEGAS = [
  { camisa: 0xf2b0c0, calcao: 0x2a2a34, estilo: 'longo', cabelo: 0x1a1410, pele: 0xe8c09a },
  { camisa: 0xe8e0f0, calcao: 0x3a3a4a, estilo: 'franja', cabelo: 0x6a4024, pele: 0xf4d8bc },
  { camisa: 0xa8c8f0, calcao: 0x2a2a30, estilo: 'longo', cabelo: 0x2a1a10, pele: 0xc89a78 },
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

  // ============================================================ 1) QUARTO DO IRMÃO = ESTÚDIO CASEIRO (x = 0)
  const quarto = new THREE.Group(); scene.add(quarto);
  const madeira = liso(0x8a6a4e, { roughness: 0.55 });
  // tela do computador (desenhada a cada quadro)
  const telaTx = canvasTex(640, 384); const tg = telaTx.userData.g;
  // celular (notificações)
  const celTx = canvasTex(160, 300); const cg = celTx.userData.g;
  {
    const pisoT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7a6a8a'; g.fillRect(0, 0, w, h); for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${hash(k) < 0.5 ? '255,255,255' : '0,0,0'},0.06)`; g.fillRect(hash(k * 3.1) * w, hash(k * 7.3) * h, 2, 2); } }, [3, 3]);
    const piso = mesh(new THREE.PlaneGeometry(4.6, 3.8), liso(0xffffff, { map: pisoT, roughness: 0.95 }), 0, 0, -0.1, quarto, false); piso.rotation.x = -Math.PI / 2;
    const tapete = mesh(new THREE.CircleGeometry(0.9, 40), pano(0xe8c8d8), -0.3, 0.005, 0.2, quarto, false); tapete.rotation.x = -Math.PI / 2;
    const pm = liso(0xd8d4e4, { roughness: 0.9 });
    // parede do fundo com janela à esquerda (x -1.7..-0.7, y 1.0..2.0)
    mesh(new THREE.BoxGeometry(3.2, 2.8, 0.15), pm, 0.7, 1.4, -2.05, quarto); mesh(new THREE.BoxGeometry(0.6, 2.8, 0.15), pm, -2.0, 1.4, -2.05, quarto);
    mesh(new THREE.BoxGeometry(1.0, 1.0, 0.15), pm, -1.2, 0.5, -2.05, quarto); mesh(new THREE.BoxGeometry(1.0, 0.8, 0.15), pm, -1.2, 2.4, -2.05, quarto);
    for (const [w, h, x, y] of [[1.1, 0.07, -1.2, 1.0], [1.1, 0.07, -1.2, 2.0], [0.07, 1.05, -1.72, 1.5], [0.07, 1.05, -0.68, 1.5], [0.04, 1.0, -1.2, 1.5]]) mesh(caixaR(w, h, 0.12, 0.02, 2), liso(0xf4f0ea), x, y, -1.98, quarto);
    mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshPhysicalMaterial({ color: 0xb8c8ff, transparent: true, opacity: 0.1, roughness: 0.05 }), -1.2, 1.5, -2.0, quarto, false);
    for (const s of [-1, 1]) mesh(caixaR(0.24, 1.3, 0.07, 0.03, 3), pano(0x5a6a8a), -1.2 + s * 0.68, 1.55, -1.92, quarto);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.15, 2.8, 3.8), pm, s * 2.3, 1.4, -0.1, quarto);
    // espuma acústica (pirâmides low poly) atrás do computador e na parede direita
    const espuma = liso(0x3a3a4a, { roughness: 1, flatShading: true }); const pir = new THREE.ConeGeometry(0.07, 0.07, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4);
    const nEsp = 6 * 5 + 5 * 6, imE = new THREE.InstancedMesh(pir, espuma, nEsp); imE.castShadow = false; imE.receiveShadow = true; quarto.add(imE); let ie = 0;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { dm.position.set(0.0 + i * 0.22, 1.35 + j * 0.22, -1.96); dm.rotation.set(0, 0, 0); dm.scale.set(1.5, 1.5, 1); dm.updateMatrix(); imE.setMatrixAt(ie++, dm.matrix); }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { dm.position.set(2.21, 1.0 + j * 0.22, -1.6 + i * 0.22); dm.rotation.set(0, -Math.PI / 2, 0); dm.scale.set(1.5, 1.5, 1); dm.updateMatrix(); imE.setMatrixAt(ie++, dm.matrix); }
    for (const [x, y, z, w, h, ry] of [[0.55, 1.79, -1.975, 1.36, 1.14, 0], [2.215, 1.55, -1.05, 1.14, 1.36, -Math.PI / 2]]) { const b = mesh(new THREE.PlaneGeometry(w, h), liso(0x2a2a36), x, y, z, quarto, false); b.rotation.y = ry; }
    // escrivaninha + computador + caixas de som + teclado de computador + celular
    const mesaE = new THREE.Group(); mesaE.position.set(0.55, 0, -1.68); quarto.add(mesaE);
    mesh(caixaR(1.5, 0.05, 0.62, 0.02, 2), madeira, 0, 0.74, 0, mesaE); for (const sx of [-0.7, 0.7]) mesh(caixaR(0.05, 0.74, 0.56, 0.02, 2), madeira, sx, 0.37, 0, mesaE);
    mesh(caixaR(0.76, 0.46, 0.04, 0.02, 2), liso(0x16161c, { roughness: 0.3 }), 0, 1.12, -0.12, mesaE); mesh(caixaR(0.06, 0.25, 0.04, 0.01, 2), liso(0x2a2a30), 0, 0.88, -0.15, mesaE); mesh(caixaR(0.24, 0.02, 0.16, 0.01, 2), liso(0x2a2a30), 0, 0.77, -0.15, mesaE);
    var telaPC = mesh(new THREE.PlaneGeometry(0.72, 0.42), new THREE.MeshBasicMaterial({ map: telaTx, toneMapped: false }), 0, 1.12, -0.097, mesaE, false);
    for (const sx of [-0.55, 0.55]) { mesh(caixaR(0.16, 0.26, 0.16, 0.02, 2), liso(0x1a1a20), sx, 0.9, -0.1, mesaE); mesh(new THREE.CircleGeometry(0.05, 20), liso(0x3a3a44, { metalness: 0.5 }), sx, 0.86, -0.019, mesaE, false); }
    mesh(caixaR(0.44, 0.025, 0.14, 0.01, 2), liso(0xe8e8ee), -0.05, 0.775, 0.12, mesaE); mesh(caixaR(0.07, 0.025, 0.1, 0.03, 2), liso(0xe8e8ee), 0.28, 0.775, 0.13, mesaE);
    mesh(caixaR(0.46, 0.05, 0.16, 0.01, 2), liso(0x2a2a30), 0.0, 0.79, -0.02, mesaE).visible = false;
    var celular = new THREE.Group(); celular.position.set(0.5, 0.772, 0.12); celular.rotation.y = -0.3; mesaE.add(celular); mesh(caixaR(0.08, 0.012, 0.15, 0.01, 2), liso(0x1a1a1e), 0, 0, 0, celular);
    var celTela = mesh(new THREE.PlaneGeometry(0.07, 0.135), new THREE.MeshBasicMaterial({ map: celTx, toneMapped: false }), 0, 0.007, 0, celular, false); celTela.rotation.x = -Math.PI / 2;
    // cadeira do irmão
    const cad = new THREE.Group(); cad.position.set(0.55, 0, -1.0); quarto.add(cad); mesh(caixaR(0.5, 0.08, 0.48, 0.04, 3), pano(0x2a2a34), 0, 0.48, 0, cad); mesh(caixaR(0.48, 0.55, 0.07, 0.05, 3), pano(0x2a2a34), 0, 0.82, 0.24, cad); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), liso(0x8a8a92, { metalness: 0.6 }), 0, 0.24, 0, cad);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; mesh(caixaR(0.3, 0.03, 0.04, 0.01, 2), liso(0x3a3a40), Math.cos(a) * 0.15, 0.04, Math.sin(a) * 0.15, cad).rotation.y = -a; }
    // microfone simples num pedestal com filtro anti-pop + fone pendurado
    var mic = new THREE.Group(); mic.position.set(-0.55, 0, -0.2); mic.rotation.y = Math.PI; quarto.add(mic);
    mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 20), liso(0x1a1a20, { metalness: 0.5 }), 0, 0.015, 0, mic); mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.45, 8), liso(0x2a2a30, { metalness: 0.7, roughness: 0.3 }), 0, 0.73, 0, mic);
    const braco = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 8), liso(0x2a2a30, { metalness: 0.7 }), 0, 1.45, 0.18, mic); braco.rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.14, 16), liso(0x8a8a96, { metalness: 0.8, roughness: 0.25 }), 0, 1.5, 0.36, mic); mesh(new THREE.SphereGeometry(0.036, 16, 10), liso(0x9a9aa8, { metalness: 0.7, roughness: 0.4 }), 0, 1.58, 0.36, mic);
    const pop = mesh(new THREE.TorusGeometry(0.09, 0.008, 6, 24), liso(0x1a1a20), 0, 1.55, 0.52, mic, false); mesh(new THREE.CircleGeometry(0.088, 24), new THREE.MeshStandardMaterial({ color: 0x1a1a24, transparent: true, opacity: 0.45, side: THREE.DoubleSide }), 0, 1.55, 0.52, mic, false);
    // cama encostada na parede esquerda + edredom + almofadas
    const cama = new THREE.Group(); cama.position.set(-1.75, 0, 0.45); quarto.add(cama);
    mesh(caixaR(1.0, 0.28, 2.0, 0.04, 2), madeira, 0, 0.14, 0, cama); mesh(caixaR(0.94, 0.16, 1.94, 0.07, 3), pano(0xf0ece4), 0, 0.36, 0, cama); mesh(caixaR(0.98, 0.12, 1.3, 0.06, 4), pano(0x8aa8d8), 0, 0.46, 0.3, cama);
    mesh(caixaR(1.0, 0.7, 0.08, 0.04, 2), madeira, 0, 0.5, -1.0, cama); mesh(caixaR(0.5, 0.12, 0.3, 0.06, 3), pano(0xfaf8f4), 0, 0.5, -0.72, cama); mesh(caixaR(0.36, 0.3, 0.12, 0.06, 3), pano(0xe8a0b8), 0.15, 0.6, -0.5, cama);
    // teclado (sintetizador) num suporte à direita
    const tec = new THREE.Group(); tec.position.set(1.75, 0, -0.55); tec.rotation.y = -Math.PI / 2; quarto.add(tec);
    for (const s of [-1, 1]) { const p_ = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.95, 6), liso(0x2a2a30, { metalness: 0.6 }), s * 0.3, 0.42, 0, tec); p_.rotation.z = s * 0.5; }
    mesh(caixaR(1.0, 0.07, 0.3, 0.02, 2), liso(0x2a2a32), 0, 0.82, 0, tec);
    const teclas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.026, 0.02, 0.15), liso(0xf8f8f4), 34); quarto.add(teclas); { const m4 = new THREE.Matrix4(); tec.updateMatrixWorld(true); for (let k = 0; k < 34; k++) { dm.position.set(-0.45 + k * 0.0275, 0.86, 0.05); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); m4.multiplyMatrices(tec.matrixWorld, dm.matrix); teclas.setMatrixAt(k, m4); } }
    // violão encostado, pôsteres, luzinhas, abajur, plantinha, prateleira
    const vio = new THREE.Group(); vio.position.set(2.05, 0, 0.6); vio.rotation.set(0, -Math.PI / 2, 0.18); quarto.add(vio); { const c = mesh(new THREE.SphereGeometry(0.2, 20, 14), liso(0xc89060, { roughness: 0.35 }), 0, 0.32, 0, vio); c.scale.set(1, 1.15, 0.35); const c2 = mesh(new THREE.SphereGeometry(0.15, 18, 12), liso(0xc89060, { roughness: 0.35 }), 0, 0.62, 0, vio); c2.scale.set(1, 1.1, 0.35); mesh(caixaR(0.05, 0.6, 0.03, 0.01, 2), liso(0x3a2418), 0, 1.0, 0, vio); mesh(new THREE.CircleGeometry(0.05, 16), liso(0x1a1410), 0, 0.5, 0.072, vio, false); }
    for (let k = 0; k < 3; k++) { const p_ = mesh(new THREE.PlaneGeometry(0.4, 0.55), new THREE.MeshStandardMaterial({ map: canvasTex(64, 96, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, ['#9aff6a', '#6ac8ff', '#ff8ab0'][k]); gr.addColorStop(1, ['#1a3a2a', '#2a1a5a', '#3a1a2a'][k]); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(w / 2, h * 0.42, 6 + q * 7, 0, 7); g.stroke(); } }), roughness: 0.6 }), -2.21, 1.55 + (k % 2) * 0.12, -1.3 + k * 0.6, quarto, false); p_.rotation.y = Math.PI / 2; }
    var luzinhas = []; for (let k = 0; k < 20; k++) { const x = -2.1 + k * 0.22, y = 2.5 - 0.12 * Math.sin((k / 19) * Math.PI); luzinhas.push(mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd890, toneMapped: false }), x, y, -1.94, quarto, false)); }
    const prat = mesh(caixaR(0.9, 0.04, 0.22, 0.01, 2), madeira, -1.2, 2.18, -1.9, quarto); for (let k = 0; k < 6; k++) mesh(caixaR(0.06, 0.22 + hash(k) * 0.06, 0.16, 0.01, 2), liso([0xd85a5a, 0x5a8ad8, 0xe8d090, 0x6ab86a][k % 4]), -1.55 + k * 0.08, 2.32, -1.9, quarto);
    const pl = new THREE.Group(); pl.position.set(1.15, 0.77, -1.78); quarto.add(pl); mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 12), liso(0xe8e0d8), 0, 0.05, 0, pl); for (let k = 0; k < 6; k++) { const f = mesh(new THREE.SphereGeometry(0.05, 8, 6), liso(0x5aa86a, { flatShading: true }), Math.cos(k) * 0.04, 0.14 + (k % 3) * 0.03, Math.sin(k) * 0.04, pl); f.scale.set(1, 1.6, 0.5); f.rotation.z = Math.cos(k) * 0.6; }
    var abajur = new THREE.Group(); abajur.position.set(-1.15, 0, -0.3); quarto.add(abajur); mesh(caixaR(0.4, 0.5, 0.4, 0.03, 2), madeira, 0, 0.25, 0, abajur); mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.3, 10), liso(0x3a3a44), 0, 0.65, 0, abajur); mesh(new THREE.ConeGeometry(0.15, 0.17, 20, 1, true), liso(0xfff0d8, { emissive: 0xffc070, emissiveIntensity: 1.2, side: THREE.DoubleSide }), 0, 0.86, 0, abajur, false);
  }
  // cidade / colinas vistas pela janela
  const cidJan = cidade(0, 0, lote(110, 3, (a, b, c) => { const x = -30 + (a - 0.5) * 80, z = -14 - b * 90; return [x, z, 4 + c * 5, 3 + Math.pow(hash(a * 9 + b), 2) * 16, 4 + hash(c * 7) * 5]; }));
  { const ch = mesh(new THREE.PlaneGeometry(260, 260), liso(0x2a2a38), 0, -0.02, -100, scene, false); ch.rotation.x = -Math.PI / 2; for (let k = 0; k < 6; k++) { const m = mesh(new THREE.IcosahedronGeometry(1, 2), liso(0x2a2a44, { flatShading: true }), -60 + k * 26, -3, -110 - hash(k) * 30, scene, false); m.scale.set(20 + hash(k * 3) * 10, 10 + hash(k * 5) * 8, 12); } }
  const ruasJan = (() => { const pp = []; for (let z = -14; z > -110; z -= 3) for (const x of [-50, -36, -22, -8]) pp.push(x + hash(z) * 0.5, 0.4, z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, color: 0xffc880, size: 1.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(p); return p; })();

  // ============================================================ 2) RUA DE LOS ANGELES (x = 100)
  const rua = new THREE.Group(); rua.position.set(100, 0, 0); scene.add(rua);
  const palmeira = (x, z, h, par) => { const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); const n = 9; for (let k = 0; k < n; k++) { const s = mesh(new THREE.CylinderGeometry(0.16 - k * 0.008, 0.18 - k * 0.008, h / n, 8), liso(k % 2 ? 0x8a6a4a : 0x7a5a3e, { flatShading: true }), 0.05 * Math.sin(k * 0.5) * k * 0.3, h / n * (k + 0.5), 0, g); }
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; const f = new THREE.Group(); f.position.set(0.1, h, 0); f.rotation.set(0, a, 0); g.add(f); const fo = mesh(new THREE.ConeGeometry(0.35, 2.4, 4, 1), liso(k % 2 ? 0x4a8a4a : 0x5a9a50, { flatShading: true }), 0, 0, 1.1, f); fo.rotation.set(Math.PI / 2 + 0.5, 0, 0); fo.scale.set(1, 1, 0.15); } return g; };
  {
    const asf = mesh(new THREE.PlaneGeometry(90, 50), liso(0x5a5660, { roughness: 0.85 }), 0, 0, 10, rua, false); asf.rotation.x = -Math.PI / 2;
    const grama = mesh(new THREE.PlaneGeometry(40, 7), liso(0x7aa860, { roughness: 0.95 }), 0, 0.01, -2.5, rua, false); grama.rotation.x = -Math.PI / 2;
    mesh(caixaR(40, 0.12, 2.0, 0.04, 2), liso(0xd8ccc0, { roughness: 0.75 }), 0, 0.06, 1.8, rua);
    // a casinha: um andar, telhado inclinado, varanda
    const casa = new THREE.Group(); casa.position.set(0, 0, -3.2); rua.add(casa);
    const sid = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#e8dcc8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,90,60,0.18)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2); }, [4, 2]);
    mesh(caixaR(7, 3, 5, 0.05, 2), liso(0xffffff, { map: sid, roughness: 0.85 }), 0, 1.5 + 0.3, 0, casa);
    mesh(caixaR(7.4, 0.3, 5.4, 0.05, 2), liso(0xb8aca0), 0, 0.15, 0, casa);
    const tel = new THREE.Shape(); tel.moveTo(-4, 0); tel.lineTo(0, 1.8); tel.lineTo(4, 0); tel.lineTo(-4, 0); const tg_ = new THREE.ExtrudeGeometry(tel, { depth: 5.8, bevelEnabled: false }); tg_.translate(0, 0, -2.9); mesh(tg_, liso(0x8a5a4a, { roughness: 0.7, flatShading: true }), 0, 3.3, 0, casa);
    for (const x of [-2.2, 2.2]) { mesh(caixaR(1.3, 1.1, 0.08, 0.03, 2), new THREE.MeshStandardMaterial({ color: 0x2a2a3a, emissive: 0xffc070, emissiveIntensity: 0.9, roughness: 0.2 }), x, 1.95, 2.52, casa, false); mesh(caixaR(1.45, 0.08, 0.14, 0.02, 2), liso(0xf4f0ea), x, 1.38, 2.56, casa); for (const s of [-1, 1]) mesh(caixaR(0.3, 1.2, 0.06, 0.02, 2), liso(0x4a6a7a), x + s * 0.82, 1.95, 2.55, casa); }
    mesh(caixaR(1.0, 2.1, 0.08, 0.03, 2), liso(0x6a3a3a, { roughness: 0.5 }), 0, 1.35, 2.52, casa); mesh(new THREE.SphereGeometry(0.04, 8, 6), liso(0xd8b060, { metalness: 0.8 }), 0.35, 1.3, 2.58, casa);
    mesh(caixaR(3.2, 0.12, 1.4, 0.03, 2), liso(0xc8b8a8), 0, 0.36, 3.2, casa); for (const x of [-1.45, 1.45]) mesh(caixaR(0.12, 2.6, 0.12, 0.03, 2), liso(0xf4f0ea), x, 1.6, 3.8, casa); mesh(caixaR(3.4, 0.14, 1.6, 0.03, 2), liso(0x8a5a4a), 0, 2.95, 3.2, casa);
    mesh(caixaR(0.5, 0.06, 0.4, 0.01, 2), pano(0xc87a5a), 0, 0.43, 3.6, casa);
    // cerca baixa, caixa de correio, carro estacionado, arbustos
    for (let k = -9; k <= 9; k++) if (Math.abs(k) > 1) mesh(caixaR(0.08, 0.7, 0.06, 0.02, 2), liso(0xf8f4ee), k * 0.45, 0.35, 0.65, rua); for (const s of [-1, 1]) mesh(caixaR(3.6, 0.06, 0.05, 0.01, 2), liso(0xf8f4ee), s * 2.45, 0.55, 0.65, rua);
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), liso(0x3a3a40), 1.3, 0.5, 1.0, rua); mesh(caixaR(0.25, 0.22, 0.4, 0.08, 3), liso(0x4a6a9a), 1.3, 1.05, 1.0, rua);
    const carro = new THREE.Group(); carro.position.set(-4.5, 0, 3.4); rua.add(carro); mesh(caixaR(4.0, 0.7, 1.7, 0.25, 4), liso(0xd8a070, { metalness: 0.3, roughness: 0.35 }), 0, 0.65, 0, carro); mesh(caixaR(2.2, 0.6, 1.5, 0.25, 4), new THREE.MeshPhysicalMaterial({ color: 0x3a4a5a, roughness: 0.1, metalness: 0.3 }), -0.2, 1.2, 0, carro); for (const x of [-1.3, 1.3]) for (const z of [-0.85, 0.85]) mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18), liso(0x1a1a1e), x, 0.33, z, carro).rotation.x = Math.PI / 2;
    for (const [x, z, s] of [[-3.0, 0.1, 0.6], [3.0, 0.0, 0.7], [-3.6, 0.2, 0.45], [3.7, 0.15, 0.5]]) mesh(new THREE.IcosahedronGeometry(s, 1), liso(0x5a8a4a, { flatShading: true }), x, s * 0.7, z, rua);
    for (const [x, z, h] of [[-6.5, 0.8, 8.5], [5.8, 0.9, 10], [9.5, -1.5, 7.5], [-10, -1, 9.5], [14, -3, 11], [-15, -2, 8]]) palmeira(x, z, h, rua);
    // casas vizinhas
    for (const [x, cor] of [[-12, 0xe8d0b8], [12, 0xc8d8e0], [-22, 0xf0e0c8], [21, 0xe0c8d0]]) { mesh(caixaR(7, 3, 5, 0.05, 2), liso(cor, { roughness: 0.85 }), x, 1.6, -3.4, rua); const t2 = new THREE.ExtrudeGeometry(tel, { depth: 5.6, bevelEnabled: false }); t2.translate(0, 0, -2.8); mesh(t2, liso(0x7a5a50, { flatShading: true }), x, 3.1, -3.4, rua); mesh(caixaR(1.2, 1.0, 0.08, 0.03, 2), new THREE.MeshStandardMaterial({ color: 0x2a2a3a, emissive: 0xffc070, emissiveIntensity: 0.6 }), x - 1.5, 1.9, -0.86, rua, false); }
    // postes e fios
    for (const x of [-8.5, 8.5]) { mesh(new THREE.CylinderGeometry(0.1, 0.13, 8, 10), liso(0x6a5a4a), x, 4, 2.6, rua); mesh(caixaR(1.4, 0.1, 0.1, 0.02, 2), liso(0x5a4a3a), x, 7.4, 2.6, rua); }
    for (let k = 0; k < 3; k++) { const cur = new THREE.CatmullRomCurve3([new THREE.Vector3(-8.5, 7.3 - k * 0.12, 2.6), new THREE.Vector3(0, 6.5 - k * 0.15, 2.6), new THREE.Vector3(8.5, 7.3 - k * 0.12, 2.6)]); mesh(new THREE.TubeGeometry(cur, 30, 0.012, 4), liso(0x1a1a20), 0, 0, 0, rua, false); }
    // colinas ao fundo
    for (let k = 0; k < 7; k++) { const m = mesh(new THREE.IcosahedronGeometry(1, 2), liso(0x8a7a6a, { flatShading: true }), -60 + k * 20, -4, -60 - hash(k) * 20, rua, false); m.scale.set(18 + hash(k * 3) * 10, 12 + hash(k * 5) * 8, 10); }
  }

  // ============================================================ 3) SALA DA AULA DE DANÇA (x = 200) com espelho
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


  // ============================================================ 4) PALCO ENORME (x = 300)
  const show = new THREE.Group(); show.position.set(300, 0, 0); scene.add(show);
  const PALCO_Y = 1.4;
  const verdeN = new THREE.MeshBasicMaterial({ color: 0xa8ff5a, toneMapped: false });
  const N_ARQ = 15000, arqPos = [], arqFase = [];
  {
    mesh(caixaR(18, PALCO_Y, 8, 0.08, 2), liso(0x16141c, { roughness: 0.35 }), 0, PALCO_Y / 2, -2.6, show); mesh(new THREE.BoxGeometry(18, 0.05, 0.05), verdeN, 0, PALCO_Y + 0.01, 1.41, show, false);
    mesh(caixaR(3, PALCO_Y, 18, 0.08, 2), liso(0x16141c, { roughness: 0.35 }), 0, PALCO_Y / 2, 10, show); mesh(new THREE.BoxGeometry(0.05, 0.05, 18), verdeN, 1.52, PALCO_Y + 0.01, 10, show, false); mesh(new THREE.BoxGeometry(0.05, 0.05, 18), verdeN, -1.52, PALCO_Y + 0.01, 10, show, false);
    mesh(caixaR(30, 18, 1, 0.2, 2), liso(0x0e0c14), 0, 9, -7.5, show);
    for (const s of [-1, 1]) { mesh(caixaR(0.5, 16, 0.5, 0.05, 2), liso(0x3a3a44, { metalness: 0.6, roughness: 0.3 }), s * 10, 8, -5, show); for (let k = 0; k < 8; k++) mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.4, 12), liso(0x1a1a20), s * 10 - s * 0.5, 3 + k * 1.6, -4.6, show); }
    mesh(caixaR(20.5, 0.5, 0.5, 0.05, 2), liso(0x3a3a44, { metalness: 0.6, roughness: 0.3 }), 0, 16, -5, show);
    const tribuna = liso(0x22202c, { roughness: 0.85 });
    for (let anel = 0; anel < 3; anel++) { const r0 = 36 + anel * 16, r1 = r0 + 14, h0 = 2 + anel * 9, h1 = h0 + 8; const pf = [new THREE.Vector2(r0, h0), new THREE.Vector2(r1, h1), new THREE.Vector2(r1 + 0.5, h1 + 1.2), new THREE.Vector2(r1 + 2, h1 + 1.2)];
      mesh(new THREE.LatheGeometry(pf, 96, Math.PI * 0.62, Math.PI * 1.76), tribuna, 0, 0, 6, show, false);
      for (let i = 0; i < 5000; i++) { const a = Math.PI * 0.62 + hash(i * 1.7 + anel * 31) * Math.PI * 1.76, u = hash(i * 2.9 + anel * 17), r = lerp(r0, r1, u), y = lerp(h0, h1, u) + 1.1; arqPos.push(Math.sin(a) * r, y, 6 + Math.cos(a) * r); arqFase.push(hash(i * 5.3 + anel)); } }
    const cam_ = mesh(new THREE.PlaneGeometry(90, 90), liso(0x2a2834, { roughness: 0.8 }), 0, 0.01, 10, show, false); cam_.rotation.x = -Math.PI / 2;
  }
  const telaFundoTx = canvasTex(512, 300); const tfg = telaFundoTx.userData.g;
  const telaFundo = mesh(new THREE.PlaneGeometry(19, 11), new THREE.MeshBasicMaterial({ map: telaFundoTx, toneMapped: false }), 0, 8.4, -6.95, show, false);
  const telaLado = [-1, 1].map((s) => mesh(new THREE.PlaneGeometry(5, 8.5), new THREE.MeshBasicMaterial({ color: 0x5ad890, toneMapped: false }), s * 14.5, 8, -6.9, show, false));
  const arqGeo = new THREE.BufferGeometry(); arqGeo.setAttribute('position', new THREE.Float32BufferAttribute(arqPos, 3)); const arqCor = new Float32Array(arqPos.length); arqGeo.setAttribute('color', new THREE.BufferAttribute(arqCor, 3));
  const arq = new THREE.Points(arqGeo, new THREE.PointsMaterial({ map: DOT, size: 0.9, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); arq.frustumCulled = false; show.add(arq);
  const pubDados = []; for (let i = 0; i < 2600; i++) { const x = (hash(i * 1.9) - 0.5) * 56, z = 2.2 + hash(i * 2.3) * 36; if (Math.abs(x) < 2.3 && z < 19.5) continue; pubDados.push({ x, z }); }
  const NPUB = pubDados.length;
  const corpoI = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.8, 4, 10).translate(0, 0.6, 0), liso(0xffffff, { roughness: 0.75 }), NPUB), cabI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 14, 10).translate(0, 1.36, 0), liso(0xffffff, { roughness: 0.6 }), NPUB);
  [corpoI, cabI].forEach((m) => { m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; show.add(m); });
  { const c = new THREE.Color(); pubDados.forEach((p, i) => { corpoI.setColorAt(i, c.setHex([0x2a2a34, 0x4a5a4a, 0xe8e8e0, 0x9ad86a, 0x1a1a20, 0x5a7a9a][Math.floor(hash(i * 7.7) * 6)])); cabI.setColorAt(i, c.setHex([0x1a1410, 0x2a1a14, 0x3a2418, 0xd8c8b0][Math.floor(hash(i * 5.1) * 4)])); }); }
  const pubLS = criarPart(2700), confete = criarPart(700), poeira = criarPart(200), notif = criarPart(60);
  const feixes = [0, 1, 2, 3, 4, 5, 6].map((k) => { const m = new THREE.Mesh(new THREE.ConeGeometry(2.4, 28, 24, 1, true).translate(0, -14, 0), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xd8ffb0 : 0x8aff5a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.set(-12 + k * 4, 16, -5); show.add(m); return m; });

  // ============================================================ personagens + reflexos
  const A = fabricaAtleta(THREE);
  const mk = (v, esc) => { const a = A({ casual: true, moletom: true, camisa: v.camisa, camisa2: 0xffffff, calcao: v.calcao, meiao: 0xffffff, meiaBaixa: true, chuteira: 0xf4f2ee, num: '', estilo: v.estilo, cabelo: v.cabelo, pele: v.pele, estampa: null });
    scene.add(a.root); a.root.rotation.order = 'YXZ'; a.esc = esc; a.blob = a.root.children.find((m) => m.geometry && m.geometry.type === 'CircleGeometry'); a.cor0 = [a.mats.camisa.color.clone(), a.mats.camisaLisa.color.clone()]; return a; };
  const E = mk(ELA, 0.93), I = mk(IRMAO, 1.0), C = COLEGAS.map((v) => mk(v, 0.93)), M = [E, I, ...C];
  // fones de ouvido (ela e o irmão)
  const fones = [E, I].map((a) => { const g = new THREE.Group(); a.head.add(g); const arco = mesh(new THREE.TorusGeometry(0.13, 0.014, 8, 24, Math.PI), liso(0x1a1a20, { roughness: 0.4 }), 0, 0.03, -0.01, g); arco.rotation.y = Math.PI / 2;
    for (const s of [-1, 1]) { const c = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 18), liso(0x2a2a30, { roughness: 0.4 }), s * 0.13, 0.0, -0.01, g); c.rotation.z = Math.PI / 2; } return g; });
  const micMao = new THREE.Group(); E.maoR.add(micMao); micMao.position.set(0, -0.06, 0.02); mesh(new THREE.CylinderGeometry(0.02, 0.014, 0.17, 12), liso(0x1a1a20, { roughness: 0.4 }), 0, 0, 0, micMao); mesh(new THREE.SphereGeometry(0.032, 14, 10), liso(0x9a9aa8, { metalness: 0.7, roughness: 0.35 }), 0, -0.1, 0, micMao);
  const micPalco = mic.clone(true); micPalco.position.set(0, PALCO_Y + 0.13, 0.82); show.add(micPalco);
  const nodos = (o) => { const out = []; o.traverse((n) => out.push(n)); return out; };
  const DAN = [E, ...C];
  const R = DAN.map((a) => { const c = a.root.clone(true); espelho.add(c); return { c, src: nodos(a.root), dst: nodos(c) }; });
  const sentado = (a, x, z, ry, alt, extra = {}) => { a.root.position.set(x, 0, z); a.root.rotation.set(0, ry, 0); a.blob.visible = alt < 0.1; a.pose(Object.assign({ y: -0.95 + alt + 0.1, lL: -1.5, lR: -1.5, kL: 1.5, kR: 1.5, lLz: 0.08, lRz: -0.08, aLz: 0.2, aRz: -0.2, eL: 0.5, eR: 0.5, torso: 0.1 }, extra)); };

  // ---- tela do computador: estúdio (ondas), envio, e página de música genérica com o contador
  const fmt = (n) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  function desenhaTela(t, nome) {
    const g = tg, w = 640, h = 384;
    if (nome === 'gancho' || nome === 'quarto' || nome === 'volta' || nome === 'reacao' && false) {
      g.fillStyle = '#1c1b26'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2938'; g.fillRect(0, 0, w, 34); g.fillStyle = '#9a98b0'; g.font = '700 18px monospace'; g.fillText('● REC   faixa_nova_v3', 14, 23);
      const cores = ['#7ad8c8', '#ff9ab8', '#b8a8ff', '#ffd27a']; const ph = (t * 0.12) % 1;
      for (let k = 0; k < 4; k++) { const y0 = 50 + k * 80; g.fillStyle = '#24232f'; g.fillRect(0, y0, w, 72); g.fillStyle = cores[k]; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(90, y0 + 36);
        for (let x = 90; x < w; x += 3) { const a_ = (0.2 + 0.8 * Math.abs(Math.sin(x * 0.013 + k * 2) * Math.sin(x * 0.051 + k))) * 30 * (k === 1 && x / w > ph ? 0.05 : 1); g.lineTo(x, y0 + 36 - a_); } for (let x = w - 1; x >= 90; x -= 3) { const a_ = (0.2 + 0.8 * Math.abs(Math.sin(x * 0.013 + k * 2) * Math.sin(x * 0.051 + k))) * 30 * (k === 1 && x / w > ph ? 0.05 : 1); g.lineTo(x, y0 + 36 + a_); } g.fill(); g.globalAlpha = 1;
        g.fillStyle = '#3a394a'; g.fillRect(0, y0, 84, 72); g.fillStyle = cores[k]; g.font = '700 16px monospace'; g.fillText(['VOZ', 'VOZ 2', 'PIANO', 'BAIXO'][k], 10, y0 + 40); }
      g.fillStyle = '#ffffff'; g.fillRect(90 + ph * (w - 90), 40, 2, h - 40);
    } else {
      g.fillStyle = '#121218'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e1e28'; g.fillRect(0, 0, w, 40); g.fillStyle = '#e8e8f0'; g.font = '800 20px sans-serif'; g.fillText('♪  sua música', 16, 27);
      const gr = g.createLinearGradient(0, 50, 0, 190); gr.addColorStop(0, '#2a5a5a'); gr.addColorStop(1, '#1a2a3a'); g.fillStyle = gr; g.fillRect(14, 52, 150, 150); g.fillStyle = 'rgba(255,255,255,0.8)'; for (let q = 0; q < 3; q++) { g.beginPath(); g.ellipse(89, 127, 22 + q * 14, 12 + q * 7, 0, 0, 7); g.lineWidth = 2; g.strokeStyle = 'rgba(200,255,240,0.7)'; g.stroke(); }
      g.fillStyle = '#ffffff'; g.font = '800 30px sans-serif'; g.fillText('ocean eyes', 180, 90); g.fillStyle = '#a8a8b8'; g.font = '600 20px sans-serif'; g.fillText('billie eilish', 180, 120);
      const env_ = nome === 'upload' ? clamp((t - 25.6) / 3.4) : 1;
      if (env_ < 1) { g.fillStyle = '#2a2a36'; g.fillRect(180, 150, 420, 22); g.fillStyle = '#7ad8c8'; g.fillRect(180, 150, 420 * env_, 22); g.fillStyle = '#e8e8f0'; g.font = '700 18px monospace'; g.fillText(`ENVIANDO... ${Math.floor(env_ * 100)}%`, 180, 200); }
      else { g.fillStyle = '#7ad8c8'; g.font = '800 20px monospace'; g.fillText('✓ PUBLICADA', 180, 168); }
      // forma de onda
      for (let x = 14; x < w - 14; x += 6) { const a_ = 6 + 40 * Math.abs(Math.sin(x * 0.03) * Math.sin(x * 0.011 + 1)); g.fillStyle = x / w < ((t * 0.05) % 1) ? '#7ad8c8' : '#4a4a5a'; g.fillRect(x, 290 - a_, 4, a_ * 2 * 0.6); }
      const p = L.plays(t), cur = Math.floor(L.plays(t) * 0.08), com = Math.floor(L.plays(t) * 0.006);
      g.fillStyle = '#ffffff'; g.font = '800 26px monospace'; g.fillText(`▶ ${fmt(p)}`, 16, 368); g.fillStyle = '#ff8ab0'; g.fillText(`♥ ${fmt(cur)}`, 280, 368); g.fillStyle = '#b8a8ff'; g.fillText(`💬 ${fmt(com)}`, 470, 368);
    }
    telaTx.needsUpdate = true;
    // celular
    const c = cg; c.fillStyle = '#0e0e14'; c.fillRect(0, 0, 160, 300); const n = nome === 'plays' || nome === 'reacao' ? Math.min(6, Math.floor((t - 32) / 1.4)) : -1;
    for (let k = 0; k <= n; k++) { c.fillStyle = ['#2a3a4a', '#3a2a40', '#2a4038'][k % 3]; c.fillRect(8, 10 + k * 46, 144, 40); c.fillStyle = ['#7ad8ff', '#ff8ab0', '#a8ff7a'][k % 3]; c.fillRect(14, 18 + k * 46, 24, 24); }
    celTx.needsUpdate = true;
  }
  let ultimaTelaFundo = -1;
  function desenhaFundo(t) { const f = Math.floor(t * 15); if (f === ultimaTelaFundo) return; ultimaTelaFundo = f; const g = tfg, w = 512, h = 300;
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); gr.addColorStop(0, '#d8ffb0'); gr.addColorStop(0.45, '#3aa86a'); gr.addColorStop(1, '#0a1a14'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; for (let q = 0; q < 7; q++) { const r = ((t * 30 + q * 40) % 280); g.globalAlpha = 1 - r / 280; g.beginPath(); g.ellipse(w / 2, h / 2, r * 1.4, r * 0.7, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; telaFundoTx.needsUpdate = true; }

  function renderFrame(t) {
    const sh = L.shot(t), nome = sh.nome, cam = (typeof window !== 'undefined' && window.__camOv) || sh.cam;
    const noQuarto = ['gancho', 'volta', 'quarto', 'upload', 'plays', 'reacao'].includes(nome), naRua = nome === 'casa', naAula = nome === 'aula', noShow = nome === 'palco' || nome === 'final';
    quarto.visible = noQuarto; cidJan.visible = noQuarto; ruasJan.visible = noQuarto; rua.visible = naRua; treino.visible = naAula; show.visible = noShow;
    for (const r of R) r.c.visible = naAula;
    ladoM.color.setHex(0x3e3a58); ladoM.emissiveIntensity = 1.3;
    // ---- céu e luz por cenário
    ceuM.uniforms.tt.value = t; ceuM.uniforms.noite.value = naRua ? 0.05 + 0.25 * smooth(3.8, 8.6, t) : naAula ? 0.0 : 1; ceuM.uniforms.roxo.value = 0;
    scene.fog.density = naRua ? 0.004 : noQuarto ? 0.004 : noShow ? 0.006 : 0.0;
    scene.fog.color.setHex(naRua ? 0xf0b8a0 : noShow ? 0x0e1a16 : 0x2e2648);
    hemi.intensity = naRua ? 0.8 : noQuarto ? 0.3 : naAula ? 0.75 : 0.22; hemi.color.setHex(naRua ? 0xffe0c8 : 0xc8c0ff);
    sol.color.setHex(naRua ? 0xffb880 : noQuarto ? 0x9ab0ff : naAula ? 0xfff4e8 : 0xc8ffd8); sol.intensity = naRua ? 1.8 : noQuarto ? 0.45 : naAula ? 1.2 : 0.4;
    const fx = naRua ? 100 : naAula ? 200 : noShow ? 300 : 0;
    if (naRua) { sol.position.set(fx - 16, 7, 10); sol.target.position.set(fx, 0, 0); }
    else if (noQuarto) { sol.position.set(-1.4, 4.0, -6); sol.target.position.set(-0.3, 0, 0); }
    else if (naAula) { sol.position.set(fx + 1.5, 9, 2.5); sol.target.position.set(fx, 0, -0.5); }
    else { sol.position.set(fx + 3, 14, 10); sol.target.position.set(fx, 0, -1); }
    preench.position.set(cam[0][0] + 3, cam[0][1] + 4, cam[0][2] + 4); preench.target.position.set(...cam[1]); preench.intensity = noShow ? 0.12 : 0.3;
    luzes.forEach((l) => (l.intensity = 0));
    if (noQuarto) { luzes[0].position.set(-1.15, 1.0, -0.3); luzes[0].intensity = 7 * (0.95 + 0.05 * Math.sin(t * 3)); luzes[0].color.setHex(0xffc070); luzes[1].position.set(0.55, 1.2, -1.3); luzes[1].intensity = 3.2; luzes[1].color.setHex(nome === 'plays' || nome === 'upload' ? 0x9ae8ff : 0xa8b0ff);
      luzes[2].position.set(0, 2.4, -1.4); luzes[2].intensity = 1.6; luzes[2].color.setHex(0xffd890); }
    if (naAula) { luzes[0].position.set(200, 2.9, 0.5); luzes[0].intensity = 5; luzes[0].color.setHex(0xfff4e8); }
    spots.forEach((s) => (s.intensity = 0));
    if (noShow) { spots.forEach((s, k) => { s.position.set(300 + (k - 1) * 4, 15, 8); s.target.position.set(300 + (k - 1) * 0.6, PALCO_Y, -0.6); s.color.setHex([0xd8ffc0, 0xffffff, 0xa8ff7a][k]); s.intensity = 150; s.angle = 0.18 + 0.04 * k; }); }
    // ---- personagens
    M.forEach((a) => { a.root.visible = false; a.blob.visible = true; a.root.scale.setScalar(a.esc); a.mats.camisa.color.copy(a.cor0[0]); a.mats.camisaLisa.color.copy(a.cor0[1]); });
    fones.forEach((f) => (f.visible = noQuarto));
    micMao.visible = false;
    const bate = Math.sin(t * Math.PI * 2 * 82 / 60);
    if (nome === 'gancho' || nome === 'quarto' || nome === 'volta') {
      E.root.visible = true; E.root.position.set(-0.55, 0, -1.08); E.root.rotation.set(0, 0.12, 0);
      const canta = nome === 'quarto' && t > L.EV.grava ? 1 : nome === 'quarto' ? 0.3 : 0.6;
      E.pose({ ...{ y: -0.004 * Math.sin(t * 2), aLz: 0.18, eL: 0.25 }, aRx: -0.35 - 0.6 * canta, aRz: -0.35, eR: 1.9, headY: 0.06 * Math.sin(t * 0.9), head: -0.05 + 0.04 * Math.sin(t * 1.6) * canta, torso: 0.03, headZ: 0.05 * Math.sin(t * 0.7) });
      I.root.visible = true; sentado(I, 0.55, -0.98, Math.PI, 0.48, { aLx: -1.1, aRx: -1.0, eL: 1.25, eR: 1.15, head: 0.12 + 0.05 * Math.max(0, bate), headY: -0.25 + 0.05 * Math.sin(t * 0.5), torso: 0.18 });
    } else if (nome === 'upload' || nome === 'plays') {
      I.root.visible = true; sentado(I, 0.55, -0.98, Math.PI, 0.48, { aLx: -1.1, aRx: -1.0, eL: 1.25, eR: 1.15, head: 0.1, torso: 0.2 });
      E.root.visible = true; E.root.position.set(1.05, 0, -1.02); E.root.rotation.set(0, Math.PI + 0.5, 0); const sp = nome === 'plays' ? smooth(36, 37, t) : 0;
      E.pose({ torso: 0.35, head: 0.15, aLx: -0.6, eL: 0.8, aRx: -0.6 - 1.6 * sp, aRz: -0.3, eR: 0.8 + 1.0 * sp, aLz: 0.2 + 0.0 * sp });
    } else if (nome === 'reacao') {
      E.root.visible = true; I.root.visible = true; E.root.position.set(-0.3, 0, -0.45); E.root.rotation.set(0, 0.25, 0); E.pose(comemora(t, 0));
      I.root.position.set(0.65, 0, -0.5); I.root.rotation.set(0, -0.35, 0); const u_ = smooth(44.2, 45, t); I.pose({ aLz: 2.4 * u_, aRz: -2.4 * u_, eL: 1.9 * u_, eR: 1.9 * u_, head: -0.25 * u_, y: 0.06 * Math.abs(Math.sin(t * 5)) * u_ });
    } else if (naAula) { const FORM = [[0, -0.5], [-1.3, 0.4], [1.3, 0.4], [0, 1.3]];
      DAN.forEach((a, i) => { a.root.visible = true; a.root.position.set(200 + FORM[i][0], 0, FORM[i][1]); a.root.rotation.set(0, Math.PI, 0); const p = danca(t * 0.9 + 0.03 * i, 0, 1); p.torso = (p.torso || 0) + 0.04; a.pose(p); }); }
    else if (noShow) {
      E.root.visible = true; E.root.position.set(300, PALCO_Y, 0.05); E.root.rotation.set(0, 0.08 * Math.sin(t * 0.6), 0); E.mats.camisa.color.setHex(0xb8f05a); E.mats.camisaLisa.color.setHex(0xa8e04a); E.root.scale.setScalar(1.0);
      E.pose({ y: -0.02 * Math.abs(bate), aRx: -0.75, aRz: -0.1, eR: 1.1, aLz: 0.4 + 0.9 * Math.max(0, Math.sin(t * 1.1)), aLx: -0.3, eL: 0.4, head: -0.1, headY: 0.15 * Math.sin(t * 0.8), torso: -0.05, kL: 0.1 * Math.abs(bate), kR: 0.1 * Math.abs(bate) });
      I.root.visible = true; I.root.position.set(303.2, PALCO_Y, -2.2); I.root.rotation.set(0, -0.5, 0); I.mats.camisa.color.setHex(0x1a1a20); I.mats.camisaLisa.color.setHex(0x1a1a20); I.pose({ aLx: -1.1, aRx: -1.0, eL: 1.2, eR: 1.2, head: 0.15 + 0.06 * Math.max(0, bate), torso: 0.12 });
    }
    M.forEach((a) => a.root.updateMatrixWorld(true));
    if (naAula) for (const r of R) { for (let k = 0; k < r.src.length; k++) { const s = r.src[k], d = r.dst[k]; d.position.copy(s.position); d.quaternion.copy(s.quaternion); d.scale.copy(s.scale); d.visible = s.visible; } r.c.position.x -= 200; }
    luzinhas.forEach((m, k) => m.material.color.setHSL(0.11, 0.8, 0.55 + 0.2 * Math.sin(t * 2 + k)));
    if (noQuarto) desenhaTela(t, nome);
    // ---- palco
    if (noShow) { desenhaFundo(t); const multi = smooth(51.2, 54, t);
      pubDados.forEach((p, i) => { const pula = 0.1 * Math.abs(Math.sin(t * 4.2 + i)) * multi; dm.position.set(p.x, pula, p.z); dm.rotation.set(0, Math.PI + (hash(i) - 0.5) * 0.4, 0); dm.scale.setScalar(1); dm.updateMatrix(); corpoI.setMatrixAt(i, dm.matrix); cabI.setMatrixAt(i, dm.matrix); });
      corpoI.instanceMatrix.needsUpdate = cabI.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < arqFase.length; i++) { const xx = arqPos[i * 3], zz = arqPos[i * 3 + 2]; const ond = 0.6 + 0.4 * Math.sin(t * 2.5 - Math.atan2(xx, zz - 6) * 3 + arqFase[i] * 2); const ver = arqFase[i] < 0.35; const cc = ond * multi;
        arqCor[i * 3] = cc * (ver ? 0.6 : 0.95); arqCor[i * 3 + 1] = cc * (ver ? 1.0 : 0.95); arqCor[i * 3 + 2] = cc * (ver ? 0.4 : 0.9); } arqGeo.attributes.color.needsUpdate = true;
      pubLS.reset(); pubDados.forEach((p, i) => { if (hash(i * 9.1) > 0.55) return; const ver = hash(i * 3.3) < 0.3; pubLS.add(300 + p.x + 0.25, 1.95 + 0.25 * Math.sin(t * 2 + i), p.z, ver ? 0.6 : 1, 1, ver ? 0.4 : 0.95, 0.9 * multi, 0.28); }); pubLS.fim();
      telaLado.forEach((m, k) => m.material.color.setHSL(0.36 + 0.04 * Math.sin(t + k), 0.7, 0.35 + 0.1 * Math.sin(t * 3 + k)));
      feixes.forEach((m, k) => { m.material.opacity = 0.1 * multi; m.rotation.z = 0.35 * Math.sin(t * 0.8 + k * 1.3); m.rotation.x = 0.25 + 0.15 * Math.sin(t * 0.6 + k); });
      confete.reset(); for (let i = 0; i < 400; i++) { const fase = (t * 0.2 + hash(i * 1.3)) % 1; confete.add(300 + (hash(i * 2.1) - 0.5) * 34, 18 - fase * 18, (hash(i * 3.7) - 0.2) * 26, 0.85, 1, 0.75, 0.6 * Math.min(1, (1 - fase) * 4) * multi, 0.18); } confete.fim(); }
    else { pubLS.reset(); pubLS.fim(); confete.reset(); confete.fim(); }
    // ---- poeira dourada no quarto
    poeira.reset(); if (noQuarto) for (let i = 0; i < 150; i++) { const fx_ = (hash(i * 1.1) - 0.5) * 4.2, fz = (hash(i * 2.3) - 0.5) * 3.4 - 0.2, fy = 0.3 + ((hash(i * 3.3) * 2.3 + t * 0.05) % 2.3); poeira.add(fx_ + 0.1 * Math.sin(t * 0.3 + i), fy, fz, 1, 0.85, 0.6, 0.3, 0.022); } poeira.fim();
    notif.reset(); notif.fim();
    // ---- câmera e pós
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const esc = H * 0.5 / Math.tan(THREE.MathUtils.degToRad(cam[2]) / 2); for (const P_ of [poeira, confete, pubLS, notif]) P_.mat.uniforms.esc.value = esc;
    ceu.position.copy(camera.position);
    renderer.toneMappingExposure = noQuarto ? 0.85 : noShow ? 0.95 : naRua ? 0.95 : 1.0;
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    const fd = cam[3] || dist;
    pos.render(scene, camera, { foco: fd, faixa: cam[4] || Math.max(6, fd * 1.5), maxBlur: 4.0 * (W / 1080) * (cam[3] ? 1 : 0.3), aoRaio: noQuarto ? 0.3 : 0.45, aoForca: 0.5 });
    return { canvas: glCanvas, info: { nome } };
  }
  return { renderFrame };
}
