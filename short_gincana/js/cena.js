// ============================================================================
//  Cena 3D do Short "E se os fãs de K-pop competissem com os fãs da Billie Eilish?" (Projeto E se? #030)
//  Estilo: low poly estilizado e polido — formas arredondadas e chanfradas, sombreamento suave,
//  paleta pastel harmoniosa, céu em degradê na hora dourada, luz global suave (ambiente PMREM do
//  próprio céu), sombras macias, névoa leve, partículas douradas flutuando, oclusão de ambiente e
//  profundidade de campo (pos.js). Game show ao ar livre numa praça: palco, pódios, telão em arco,
//  varal de luzinhas, bandeirinhas, balões, árvores e colinas. Personagens: atleta v2.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { fabricaAtleta, parado, andar, comemora, danca } from './atleta.js';
import { criarPos } from './pos.js';

const { clamp, smooth, lerp } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw && draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.userData = { g: c.getContext('2d') };
  if (rep) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); } return tx;
}
// caixa com cantos arredondados (chanfro suave) a partir de uma BoxGeometry subdividida
function caixaR(w, h, d, r = 0.08, seg = 6) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -ix, ix), clamp(v.y, -iy, iy), clamp(v.z, -iz, iz)); v.sub(c).normalize().multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
const LILAS = 0xc9b6f2, ROSA = 0xf6b8d0, CEU = 0xa8d8f0, MENTA = 0xbfe8c8, CREME = 0xf6ece0, PESSEGO = 0xffcfb0, LIMA = 0xc8f59a, CARVAO = 0x3a3a46;
const PELES = [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0, 0xd8a878, 0x6a4028];

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = Math.round(width * quality), H = Math.round(height * quality);
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  const pos = criarPos(THREE, renderer, W, H);
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 160);
  const scene = new THREE.Scene();
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o });
  const brilhoM = (c, i = 1.4) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };
  const dm = new THREE.Object3D(), corC = new THREE.Color();

  // ------------------------------------------------------------ céu em degradê (hora dourada → anoitecer)
  const ceuM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { ganho: { value: 1 }, noite: { value: 0 }, sol: { value: new THREE.Vector3(-0.55, 0.08, -0.83).normalize() } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float ganho; uniform float noite; uniform vec3 sol; varying vec3 vDir;
      void main(){ float y = clamp(vDir.y, -0.2, 1.0);
        vec3 hor = mix(vec3(1.0, 0.80, 0.66), vec3(0.42, 0.36, 0.62), noite), meio = mix(vec3(0.86, 0.74, 0.93), vec3(0.20, 0.20, 0.45), noite), top = mix(vec3(0.55, 0.68, 0.92), vec3(0.08, 0.09, 0.24), noite);
        vec3 c = mix(hor, meio, smoothstep(0.0, 0.25, y)); c = mix(c, top, smoothstep(0.25, 0.9, y));
        float s = max(dot(vDir, sol), 0.0); c += (1.0 - noite) * (vec3(1.0, 0.78, 0.5) * pow(s, 24.0) * 0.9 + vec3(1.0, 0.7, 0.45) * pow(s, 4.0) * 0.25);
        gl_FragColor = vec4(c * ganho, 1.0); }` });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(140, 48, 24), ceuM); scene.add(ceu);
  scene.fog = new THREE.FogExp2(0xf0c4b0, 0.0065);
  // ambiente (luz global suave) = o próprio céu, via PMREM
  const envCena = new THREE.Scene(); const ceuEnv = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), ceuM); envCena.add(ceuEnv);
  const chaoEnv = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xc89a80 })); chaoEnv.rotation.x = -Math.PI / 2; chaoEnv.position.y = -1; envCena.add(chaoEnv);
  ceuM.uniforms.ganho.value = 0.6; const pm = new THREE.PMREMGenerator(renderer); let envDia = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.noite.value = 1; const envNoite = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.noite.value = 0; ceuM.uniforms.ganho.value = 1;
  scene.environment = envDia;

  const hemi = new THREE.HemisphereLight(0xd8c8ff, 0xffd2b0, 0.45); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xffd2a0, 3.0); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 70 }); scene.add(sol, sol.target);
  const preench = new THREE.DirectionalLight(0xc8d8ff, 0.7); scene.add(preench, preench.target);

  // ------------------------------------------------------------ chão: praça com ladrilhos + gramado + colinas
  const ladrilho = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e8d2c0'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const c = ['#f2e0d0', '#ecd6c4', '#f4e4d6'][(x * 3 + y) % 3]; g.fillStyle = c; const r = 14, X = x * 128 + 5, Y = y * 128 + 5, S = 118; g.beginPath(); g.moveTo(X + r, Y); g.arcTo(X + S, Y, X + S, Y + S, r); g.arcTo(X + S, Y + S, X, Y + S, r); g.arcTo(X, Y + S, X, Y, r); g.arcTo(X, Y, X + S, Y, r); g.fill(); } }, [9, 9]);
  mesh(new THREE.CircleGeometry(15, 96), new THREE.MeshStandardMaterial({ map: ladrilho, roughness: 0.75 }), 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  mesh(new THREE.RingGeometry(15, 140, 96), liso(0xa8d8a0, { roughness: 0.95 }), 0, -0.01, 0, scene, false).rotation.x = -Math.PI / 2;
  const colinaM = [liso(0x9ccfa0), liso(0xb8d8a8), liso(0xc8c0e8), liso(0xa8c8b8)];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + hash(i) * 0.3, r = 42 + hash(i + 3) * 20; const c = mesh(new THREE.SphereGeometry(10 + hash(i + 5) * 9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), colinaM[i % 4], Math.cos(a) * r, -1, Math.sin(a) * r, scene, false); c.scale.y = 0.45 + hash(i + 7) * 0.35; }
  // árvores arredondadas em tons pastel
  const copaM = [liso(0xf6b8d0), liso(0xbfe8c8), liso(0xffd8b0), liso(0xd8c8f4)], troncoM = liso(0xb08a70);
  const arvore = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); mesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 1.6 * s, 12), troncoM, 0, 0.8 * s, 0, g); const cm = copaM[Math.floor(hash(x * 7 + z) * 4)]; for (let k = 0; k < 4; k++) mesh(new THREE.IcosahedronGeometry((0.75 + 0.3 * hash(k + x)) * s, 3), cm, (hash(k + z) - 0.5) * 0.8 * s, (1.9 + 0.35 * k % 2 + hash(k * 3 + x) * 0.4) * s, (hash(k + 9 + x) - 0.5) * 0.8 * s, g); return g; };
  for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2 + 0.2, r = 15.5 + hash(i) * 7; if (Math.abs(Math.sin(a)) > 0.7 && Math.cos(a) * 0 === 0 && Math.sin(a) > 0) continue; arvore(Math.cos(a) * r, Math.sin(a) * r - 3, 1.1 + hash(i + 2) * 0.6); }
  // nuvens fofas
  const nuvemM = liso(0xfff4ee, { roughness: 0.9 });
  for (let n = 0; n < 9; n++) { const g = new THREE.Group(); g.position.set(-55 + n * 14, 22 + hash(n) * 10, -70 - hash(n + 1) * 20); scene.add(g); for (let k = 0; k < 6; k++) { const m = mesh(new THREE.SphereGeometry(2.5 + hash(k + n) * 2, 20, 14), nuvemM, (k - 3) * 2.4, hash(k * 2 + n) * 1.5, hash(k + 4) * 1.2, g, false); m.scale.y = 0.7; } }

  // ------------------------------------------------------------ palco, pódios, telão em arco
  const palco = mesh(caixaR(12, 0.45, 6.5, 0.18), liso(CREME, { roughness: 0.5 }), 0, 0.225, -0.5); palco.castShadow = false;
  mesh(caixaR(12.4, 0.12, 6.9, 0.05), liso(0xe8c8a8), 0, 0.06, -0.5, scene, false);
  const podio = (x, cor, aro) => { const g = new THREE.Group(); g.position.set(x, 0.45, 0); scene.add(g); mesh(new THREE.CylinderGeometry(1.45, 1.5, 0.3, 64), liso(cor, { roughness: 0.45 }), 0, 0.15, 0, g); const b = mesh(new THREE.TorusGeometry(1.47, 0.06, 16, 96), liso(aro, { roughness: 0.25, metalness: 0.6 }), 0, 0.3, 0, g, false); b.rotation.x = Math.PI / 2; return g; };
  podio(L.KX, LILAS, 0xf4d8a0); podio(L.BX, MENTA, 0xf4d8a0);
  mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.16, 48), liso(PESSEGO, { roughness: 0.45 }), 0, 0.53, 1.6);
  // arco do telão
  const arco = new THREE.Group(); arco.position.set(0, 0.45, -3.4); scene.add(arco);
  mesh(new THREE.TorusGeometry(4.6, 0.32, 24, 80, Math.PI), liso(ROSA, { roughness: 0.45 }), 0, 0, 0, arco);
  mesh(new THREE.TorusGeometry(4.15, 0.1, 16, 80, Math.PI), liso(0xf4d8a0, { roughness: 0.25, metalness: 0.6 }), 0, 0, 0.05, arco);
  const telaTex = canvasTex(1280, 640); const tg = telaTex.userData.g;
  mesh(caixaR(6.8, 3.6, 0.3, 0.14), liso(0xfaf4ee, { roughness: 0.4 }), 0, 2.4, 0, arco);
  mesh(new THREE.PlaneGeometry(6.3, 3.15), new THREE.MeshBasicMaterial({ map: telaTex, toneMapped: false }), 0, 2.4, 0.16, arco, false);
  const telaLuz = brilho(0xfff0e0, 9, 0, 2.85, -3.1, 0.12);
  // varal de luzinhas e bandeirinhas
  const bulbos = [];
  const varal = (x0, x1, y, z, flechas) => { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3(lerp(x0, x1, u), y - flechas * 4 * u * (1 - u), z)); } const curva = new THREE.CatmullRomCurve3(pts); mesh(new THREE.TubeGeometry(curva, 48, 0.012, 6), liso(0x6a5a5a), 0, 0, 0, scene, false); for (let i = 1; i < 24; i += 1.5) { const p = curva.getPoint(i / 24); const m = mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffc878, emissiveIntensity: 1.2 }), p.x, p.y - 0.06, p.z, scene, false); bulbos.push({ m, s: brilho(0xffd8a0, 0.55, p.x, p.y - 0.06, p.z, 0.5) }); } return curva; };
  for (const [x, z] of [[-6.4, -3.6], [6.4, -3.6], [-6.4, 3.2], [6.4, 3.2]]) mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.4, 12), liso(0xe8d8c8), x, 2.7, z);
  varal(-6.4, 6.4, 5.3, -3.6, 0.9); varal(-6.4, 6.4, 5.3, 3.2, 0.9);
  const bandeira = (curvaY, z) => { for (let i = 0; i < 16; i++) { const u = (i + 0.5) / 16, x = lerp(-6.2, 6.2, u), y = curvaY - 0.8 * 4 * u * (1 - u) - 0.05; const tri = new THREE.Shape(); tri.moveTo(-0.22, 0); tri.lineTo(0.22, 0); tri.lineTo(0, -0.42); tri.closePath(); const m = mesh(new THREE.ShapeGeometry(tri), new THREE.MeshStandardMaterial({ color: [LILAS, MENTA, ROSA, PESSEGO, CEU][i % 5], side: THREE.DoubleSide, roughness: 0.8 }), x, y, z, scene, false); } };
  bandeira(4.9, -3.58); bandeira(4.9, 3.22);
  // balões
  const baloes = Array.from({ length: 10 }, (_, i) => { const g = new THREE.Group(); const sx = i < 5 ? -1 : 1; g.position.set(sx * (5.4 + (i % 5) * 0.28), 0.45, -3.3 + (i % 5) * 0.15); scene.add(g); const alt = 2.6 + (i % 5) * 0.35; mesh(new THREE.CylinderGeometry(0.005, 0.005, alt, 4), liso(0xffffff), 0, alt / 2, 0, g, false); const b = mesh(new THREE.SphereGeometry(0.32, 24, 18), new THREE.MeshPhysicalMaterial({ color: [LILAS, MENTA, ROSA, PESSEGO, CEU][i % 5], roughness: 0.25, clearcoat: 0.8 }), 0, alt + 0.3, 0, g); b.scale.y = 1.18; return { g, b, alt }; });

  // ------------------------------------------------------------ arquibancadas pastel + plateia
  const lugares = [];
  for (const sx of [-1, 1]) for (let r = 0; r < 5; r++) { const x = sx * (8.6 + r * 0.95), y = 0.28 + r * 0.5; mesh(caixaR(0.95, 0.5 + r * 0.02, 10, 0.08), liso([CREME, sx < 0 ? 0xe8dcf8 : 0xdcf4e0][r % 2], { roughness: 0.55 }), x, y - 0.25 + 0.25, -0.5, scene, false); for (let i = 0; i < 13; i++) lugares.push([x, y + 0.25, -5.2 + i * 0.74 + (r % 2) * 0.3, sx]); }
  const NP = lugares.length;
  const pC = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.36, 6, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), NP);
  const pH = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 18, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }), NP);
  const pL = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NP);
  pC.castShadow = true;
  lugares.forEach(([x, y, z, sx], k) => { pC.setColorAt(k, corC.set(sx < 0 ? [LILAS, ROSA, CEU, 0xffffff][k % 4] : [CARVAO, 0x5a6a60, 0x4a4a56, 0x7a8a7a][k % 4])); pH.setColorAt(k, corC.set(PELES[k % 6])); pL.setColorAt(k, corC.set(sx < 0 ? (k % 2 ? 0xe0ccff : 0xffc8e0) : 0xf0ffe8)); });
  scene.add(pC, pH, pL);
  function plateia(t, pulo) { const b = L.beat(t), pulse = 0.5 + 0.5 * Math.abs(Math.sin(b * Math.PI)); lugares.forEach(([x, y, z, sx], k) => { const j = (sx < 0 ? 1 : 0.35) * pulo * Math.abs(Math.sin(b * Math.PI + hash(k) * 6)); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.position.set(x, y + 0.38 + j, z); dm.updateMatrix(); pC.setMatrixAt(k, dm.matrix); dm.position.set(x, y + 0.92 + j, z); dm.updateMatrix(); pH.setMatrixAt(k, dm.matrix); dm.position.set(x - sx * 0.2, y + 1.38 + j + (sx < 0 ? 0.06 * pulse : 0), z); dm.scale.setScalar(sx < 0 ? 1 + 0.25 * pulse : 0.6); dm.updateMatrix(); pL.setMatrixAt(k, dm.matrix); }); pC.instanceMatrix.needsUpdate = pH.instanceMatrix.needsUpdate = pL.instanceMatrix.needsUpdate = true; }

  // ------------------------------------------------------------ partículas douradas flutuando
  const NPa = 500, paPos = new Float32Array(NPa * 3);
  const paGeo = new THREE.BufferGeometry(); paGeo.setAttribute('position', new THREE.BufferAttribute(paPos, 3));
  const particulas = new THREE.Points(paGeo, new THREE.PointsMaterial({ map: DOT, color: 0xffdca8, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false }));
  particulas.frustumCulled = false; scene.add(particulas);

  // ------------------------------------------------------------ props das provas (arredondados, pastel)
  const medidores = [L.KX, L.BX].map((x) => { const segs = Array.from({ length: 16 }, (_, s) => { const c = s < 9 ? 0x9ae8b0 : s < 13 ? 0xffd88a : 0xff9aa8; const m = new THREE.MeshStandardMaterial({ color: 0xf4eee8, emissive: c, emissiveIntensity: 0, roughness: 0.4 }); mesh(caixaR(1.3, 0.2, 0.2, 0.06, 4), m, x, 0.95 + s * 0.26, -2.0, scene, false); return m; }); const base = mesh(caixaR(1.55, 4.5, 0.16, 0.07), liso(0xfaf4ee), x, 2.9, -2.13, scene, false); return { segs, base }; });
  const tiles = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const m = new THREE.MeshStandardMaterial({ color: 0xf6eee8, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.35 }); const tl = mesh(caixaR(0.95, 0.06, 0.95, 0.03, 3), m, -3.6 + i * 1.03, 0.48, 1.0 + j * 1.03 - 1.0 + 1.0, scene, false); tiles.push({ m, i, j, tl }); }
  // fila do show: barracas-iglu arredondadas, colchonetes e placa
  const placaTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#fff6ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a5ac8'; g.font = `900 88px ${'Anton, Impact, sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FILA DO SHOW', w / 2, 100); g.fillStyle = '#c87a5a'; g.font = '700 54px sans-serif'; g.fillText('← ENTRADA', w / 2, 192); });
  const barracas = [-2.2, -1.2, -0.2].map((x, i) => { const g = new THREE.Group(); g.position.set(x, 0, 3.7); scene.add(g); const d = mesh(new THREE.SphereGeometry(0.62, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: [0x8a92a8, 0x9aa894, 0xa898b0][i], roughness: 0.6, sheen: 0.7, sheenColor: 0xffffff }), 0, 0, 0, g); d.scale.set(1, 0.95, 1.1); const porta = mesh(new THREE.CircleGeometry(0.32, 32, 0, Math.PI), liso(0x3a3a46), 0, 0.0, 0.66, g, false); mesh(caixaR(0.72, 0.06, 1.15, 0.03), liso([ROSA, CEU, LILAS][i], { roughness: 0.8 }), 0, 0.03, 0.85, g); return g; });
  const placa = new THREE.Group(); placa.position.set(-3.2, 0, 4.2); placa.rotation.y = 0.5; scene.add(placa); mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.4, 12), liso(0xb08a70), 0, 0.7, 0, placa); mesh(caixaR(1.1, 0.58, 0.06, 0.04), liso(0xfaf4ee), 0, 1.45, 0, placa); mesh(new THREE.PlaneGeometry(1.0, 0.5), new THREE.MeshStandardMaterial({ map: placaTex, roughness: 0.7 }), 0, 1.45, 0.032, placa, false); barracas.push(placa);
  const malas = [0, 1].map((k) => mesh(caixaR(0.35, 0.5, 0.2, 0.05), liso([ROSA, CEU][k], { roughness: 0.35 }), 0, 0, 0));
  const NC = 1200, cPos = new Float32Array(NC * 3), cCol = new Float32Array(NC * 3);
  for (let i = 0; i < NC; i++) { corC.set([LILAS, MENTA, ROSA, 0xffffff, 0xffe0a0][i % 5]); cCol.set([corC.r, corC.g, corC.b], i * 3); }
  const cGeo = new THREE.BufferGeometry(); cGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3)); cGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  const confete = new THREE.Points(cGeo, new THREE.PointsMaterial({ size: 0.08, vertexColors: true, transparent: true, depthWrite: false })); confete.frustumCulled = false; scene.add(confete);
  const lagrimas = Array.from({ length: 12 }, () => brilho(0xbfe4ff, 0.055, 0, -9, 0, 0.9));

  // ------------------------------------------------------------ personagens (paleta pastel)
  const A = fabricaAtleta(THREE);
  const kCfg = [[LILAS, 0xffffff, 'franja', 0xd8c8ff], [ROSA, 0xffffff, 'longo', 0x3a2418], [CEU, 0x4a4a5a, 'volume', 0x1a1410]];
  const bCfg = [['longo', 0x16141a, LIMA], ['curto', 0x4a2a18, null], ['longo', 0x6a4a30, null]];
  const fansK = kCfg.map(([c, c2, est, cab], i) => A({ casual: true, camisa: c, camisa2: c2, estampa: '♡', calcao: [0x8a9ad8, 0xf4eef8, 0x5a6a9a][i], meiao: 0xffffff, meiaBaixa: true, chuteira: 0xfaf6f2, num: '', estilo: est, cabelo: cab, pele: PELES[i], olhos: 0x3a2418 }));
  const fansB = bCfg.map(([est, cab, raiz], i) => A({ moletom: true, camisa: [CARVAO, 0x4a5248, 0x46424e][i], camisa2: LIMA, calcao: 0x3a3a44, meiao: 0x3a3a44, meiaBaixa: true, chuteira: 0x2a2a30, num: '', estampa: i === 1 ? 'pingo' : null, estilo: est, cabelo: cab, raiz, pele: PELES[(i + 3) % 6], olhos: 0x4a7a9a }));
  const fansKm = kCfg.map(([c, c2, est, cab], i) => A({ moletom: true, camisa: CARVAO, camisa2: LIMA, calcao: 0x3a3a44, meiao: 0x3a3a44, meiaBaixa: true, chuteira: 0xfaf6f2, num: '', estampa: 'pingo', estilo: est, cabelo: cab, pele: PELES[i], olhos: 0x3a2418 }));
  const host = A({ casual: true, camisa: 0x7a8ad0, camisa2: 0xffe0a0, calcao: 0x4a4a6a, meiao: 0x4a4a6a, meiaBaixa: true, chuteira: 0x2a2a30, num: '', estilo: 'curto', cabelo: 0x3a2418, pele: 0xd8a878, barba: true });
  [...fansK, ...fansB, ...fansKm, host].forEach((a) => scene.add(a.root));
  const mkLS = () => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 12), liso(0x3a3a44), 0, 0.1, 0, g); const bulb = mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe8d8ff, toneMapped: false }), 0, 0.27, 0, g, false); g.userData.bulb = bulb; g.userData.glow = brilho(0xd8c0ff, 0.5, 0, 0.27, 0, 0.6, g); scene.add(g); return g; };
  const lsK = fansK.map(() => mkLS()), lsB = fansB.map(() => mkLS());
  const mic = mesh(new THREE.CylinderGeometry(0.02, 0.014, 0.2, 12), liso(0x3a3a44, { metalness: 0.6, roughness: 0.3 }), 0, 0, 0); mesh(new THREE.SphereGeometry(0.035, 14, 10), liso(0xc8c8d0, { metalness: 0.8, roughness: 0.3 }), 0, 0.1, 0, mic);
  const por = (a, x, y, z, rot, p) => { a.root.visible = true; a.root.position.set(x, y, z); a.root.rotation.set(0, rot, 0); a.pose(p); };
  const naMao = (obj, a, dy = 0) => { a.root.updateMatrixWorld(true); a.maoR.getWorldPosition(obj.position); obj.position.y += dy; };
  const OFF = [-0.72, 0, 0.72];

  // ------------------------------------------------------------ telão (estilo pastel)
  let telaChave = '';
  const F = 'Anton, Impact, sans-serif';
  const PROVAS = { grito: 'PROVA 1 • QUEM GRITA MAIS', silencio: 'PROVA 2 • SILÊNCIO TOTAL', coreo: 'PROVA 3 • COREOGRAFIA', choro: 'PROVA 4 • MÚSICA TRISTE', luz: 'PROVA 5 • APAGARAM AS LUZES', fila: 'PROVA 6 • FILA DO SHOW' };
  function desenhaTela(nome, t) {
    const [k, b] = L.placar(t); const chave = nome + k + b + (nome === 'silencio' ? Math.floor(t * 4) : nome === 'grito' ? Math.floor(t * 8) : '');
    if (chave === telaChave) return; telaChave = chave;
    const g = tg, w = 1280, h = 640; const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#e6dbff'); gr.addColorStop(0.5, '#fff6ee'); gr.addColorStop(1, '#dcf6e2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#5a4a7a'; g.font = `900 56px ${F}`; g.fillText(PROVAS[nome] || (nome === 'placar' || nome === 'desempate' ? 'EMPATE! • DESEMPATE' : 'GINCANA DOS FANDOMS'), w / 2, 70);
    g.font = `900 66px ${F}`; g.fillStyle = '#7a5ac8'; g.fillText('FÃS DE K-POP', w * 0.25, 200); g.fillStyle = '#4a8a5a'; g.fillText('FÃS DA BILLIE', w * 0.75, 200);
    g.font = `900 240px ${F}`; g.fillStyle = '#7a5ac8'; g.fillText(String(k), w * 0.25, 410); g.fillStyle = '#4a8a5a'; g.fillText(String(b), w * 0.75, 410); g.fillStyle = '#c8a8a0'; g.font = `900 120px ${F}`; g.fillText('×', w / 2, 400);
    if (nome === 'silencio') { const s = Math.max(0, 15 - Math.floor((t - 13.6) * 3)); g.font = `700 48px monospace`; g.fillStyle = '#c87a5a'; g.fillText(`⏱ 00:${String(s).padStart(2, '0')}`, w / 2, 570); }
    if (nome === 'grito') { g.font = `700 48px monospace`; g.fillStyle = '#c87a5a'; g.fillText(t < L.EV.sussurro ? 'K-POP: 120 dB' : 'BILLIE: 20 dB', w / 2, 570); }
    telaTex.needsUpdate = true;
  }

  function renderFrame(t) {
    const { nome, cam } = L.shot(t), b = L.beat(t);
    // ---- clima: hora dourada; anoitece na prova 5; tom mais frio na música triste
    const noite = nome === 'luz' ? smooth(27.2, 27.8, t) * (1 - smooth(31.2, 31.8, t)) : 0, frio = nome === 'choro' ? 1 : 0;
    ceuM.uniforms.noite.value = noite; scene.environment = noite > 0.5 ? envNoite : envDia;
    scene.fog.color.setRGB(lerp(0.94, 0.3, noite), lerp(0.77, 0.28, noite), lerp(0.69, 0.48, noite));
    sol.intensity = lerp(3.4, 0.15, noite) * (frio ? 0.75 : 1); sol.color.setHex(frio ? 0xd8e0ff : 0xffd2a0);
    hemi.intensity = lerp(0.3, 0.12, noite); preench.intensity = lerp(0.45, 0.1, noite) + (frio ? 0.4 : 0);
    bulbos.forEach(({ m, s }, i) => { m.material.emissiveIntensity = 1.0 + 2.5 * noite; s.material.opacity = 0.35 + 0.55 * noite + 0.1 * Math.sin(t * 3 + i); });
    desenhaTela(nome, t); telaLuz.material.opacity = 0.12 + 0.2 * noite;
    plateia(t, ['grito', 'coreo', 'luz', 'placar', 'festa', 'final', 'gancho'].includes(nome) ? 0.16 : 0.04);
    baloes.forEach(({ g, b: bl, alt }, i) => { g.rotation.z = 0.05 * Math.sin(t * 0.9 + i); bl.position.y = alt + 0.3 + 0.06 * Math.sin(t * 1.3 + i * 2); });
    for (let i = 0; i < NPa; i++) { const ph = hash(i) * 6.28; paPos[i * 3] = (hash(i + 1) - 0.5) * 22 + 0.6 * Math.sin(t * 0.3 + ph); paPos[i * 3 + 1] = 0.3 + ((hash(i + 2) * 7 + t * (0.08 + 0.06 * hash(i + 4))) % 7); paPos[i * 3 + 2] = (hash(i + 3) - 0.5) * 18 + 0.6 * Math.cos(t * 0.25 + ph); }
    paGeo.attributes.position.needsUpdate = true; particulas.material.opacity = 0.75 - 0.3 * noite;
    // ---- props
    medidores.forEach((md, i) => { const vis = nome === 'grito'; md.base.visible = vis; const nivel = i === 0 ? Math.round(16 * smooth(L.EV.gritoK, L.EV.gritoK + 0.9, t) * (0.93 + 0.07 * Math.sin(t * 25))) : Math.round(3 * smooth(L.EV.sussurro, L.EV.sussurro + 0.8, t)); md.segs.forEach((m, s) => { m.emissiveIntensity = vis && s < nivel ? 1.4 : 0; }); md.segs.forEach((m) => (m.visible = vis)); });
    tiles.forEach(({ m, i, j, tl }) => { tl.visible = nome === 'coreo' || nome === 'festa'; const on = (i + j + Math.floor(b)) % 3 === 0; m.emissive.setHex([LILAS, ROSA, CEU, MENTA][(i + Math.floor(b)) % 4]); m.emissiveIntensity = on ? 1.1 : 0.12; });
    barracas.forEach((g) => (g.visible = nome === 'fila'));
    // ---- personagens
    const trocou = (t >= L.EV.troca && t < 55.0) || nome === 'final';
    fansKm.forEach((a) => (a.root.visible = false));
    const K = fansK.map((a, i) => (trocou ? fansKm[i] : a));
    fansK.forEach((a) => (a.root.visible = !trocou));
    lsK.forEach((l) => (l.visible = false)); lsB.forEach((l) => (l.visible = false)); malas.forEach((m) => (m.visible = false)); mic.visible = false;
    const Y = 0.75;   // topo dos pódios
    const comLS = (arr, lsArr, cor) => arr.forEach((a, i) => { lsArr[i].visible = true; naMao(lsArr[i], a, -0.02); lsArr[i].userData.bulb.material.color.setHex(cor); lsArr[i].userData.glow.material.color.setHex(cor); lsArr[i].userData.glow.material.opacity = 0.35 + 0.6 * noite; lsArr[i].userData.bulb.scale.setScalar(1); });
    let posK = (i) => [L.KX + OFF[i], Y, 0.2 * (i % 2)], posB = (i) => [L.BX + OFF[i], Y, 0.2 * (i % 2)];
    if (nome === 'festa' || nome === 'final') { posK = (i) => [-2.6 + i * 0.85, 0.45, 1.0 + 0.3 * (i % 2)]; posB = (i) => [0.9 + i * 0.85, 0.45, 1.0 + 0.3 * ((i + 1) % 2)]; }
    if (nome === 'fila') { posK = (i) => [0.6 + i * 0.7 + lerp(3.5, 0, smooth(31.8, 33.6, t)), 0, 4.6 + 0.1 * (i % 2)]; posB = (i) => [[-2.2, -1.2, -0.2][i], 0, 4.5]; }
    K.forEach((a, i) => {
      const [x, y, z] = posK(i); let p;
      switch (nome) {
        case 'grito': p = t > L.EV.gritoK && t < L.EV.sussurro + 0.4 ? { ...comemora(t, i), aRz: -2.8, head: -0.35 } : parado(t, i); break;
        case 'silencio': p = t > L.EV.mexe && i === 1 ? { ...danca(t, 0, 0.6), aRz: -2.6 } : { aLz: 0.08, aRz: -0.08, eL: 0.1, eR: 0.1, head: 0 }; break;
        case 'coreo': p = danca(t, 0); break;
        case 'choro': p = { ...parado(t, i), aLx: -2.2, aRx: -2.2, eL: 2.0, eR: 2.0, aLz: 0.4, aRz: -0.4, head: 0.25 }; break;
        case 'luz': p = { ...danca(t, 0, 0.5), aRz: -2.6, aRx: 0, eR: 0.2 }; break;
        case 'fila': p = t < 33.6 ? andar(t, i) : { ...parado(t, i), head: -0.1, headY: 0.5 }; break;
        case 'placar': p = { aLx: -2.9, aRx: -2.9, eL: 1.9, eR: 1.9, aLz: 0.5, aRz: -0.5 }; break;
        case 'troca': p = trocou ? { ...parado(t, i), torso: 0.12, head: 0.1 } : parado(t, i); break;
        case 'festa': case 'final': p = danca(t, 0); break;
        default: p = { ...parado(t, i), aRz: -0.9, eR: 1.2 };
      }
      por(a, x, y, z, nome === 'fila' ? -Math.PI / 2 : 0.25, p);
    });
    if (['gancho', 'apresenta', 'grito', 'coreo', 'luz', 'festa', 'final'].includes(nome) && !trocou) comLS(K, lsK, 0xe0ccff);
    if (nome === 'fila') K.forEach((a, i) => { if (i < 2) { malas[i].visible = true; naMao(malas[i], a, -0.3); } });
    fansB.forEach((a, i) => {
      const [x, y, z] = posB(i); let p, rot = -0.25;
      switch (nome) {
        case 'grito': p = t > L.EV.sussurro ? { ...parado(t, i), aRx: -1.0, eR: 1.6, aRz: -0.3, head: 0.05 } : { ...parado(t, i), torso: 0.12, head: 0.1 }; break;
        case 'silencio': p = { aLz: 0.05, aRz: -0.05, eL: 0.6, eR: 0.6, aLx: -0.15, aRx: -0.15, torso: 0.1, head: 0.35 + 0.05 * Math.sin(t * 1.3 + i) }; break;
        case 'coreo': p = { ...parado(t, i), dx: 0.05 * Math.sin(b * Math.PI * 0.5), head: 0.08 * Math.sin(b * Math.PI * 0.5), torso: 0.12 }; break;
        case 'choro': p = { ...parado(t, i), aLx: -0.9, eL: 1.8, aLz: 0.7, head: 0.28, torso: 0.1 }; break;
        case 'luz': p = { ...parado(t, i), aRx: -1.6, eR: 0.3, aRz: -0.1, head: -0.2 }; break;
        case 'fila': p = { y: -0.8, lL: -1.52, lR: -1.48, kL: 0.04, kR: 0.08, aLx: -0.55, aRx: -0.5, aLz: 0.15, aRz: -0.15, eL: 0.5, eR: 0.5, torso: 0.05, head: 0.12 + 0.04 * Math.sin(t * 1.2 + i), headY: -0.2 }; rot = 0.35; break;
        case 'placar': p = { ...parado(t, i), torso: 0.15, aLx: -0.2, aRx: -0.2, eL: 0.8, eR: 0.8 }; break;
        case 'troca': p = trocou ? { ...danca(t, 0, 0.7), aRz: -2.5, eR: 0.2 } : parado(t, i); break;
        case 'festa': case 'final': p = danca(t, 0); break;
        default: p = { ...parado(t, i), torso: 0.12, head: 0.1, aLx: -0.1, aRx: -0.1, eL: 0.7, eR: 0.7 };
      }
      por(a, x, y, z, rot, p);
    });
    if (nome === 'luz') fansB.forEach((a, i) => { lsB[i].visible = true; naMao(lsB[i], a, -0.02); lsB[i].userData.bulb.material.color.setHex(0xf8fff4); lsB[i].userData.glow.material.color.setHex(0xf0ffe8); lsB[i].userData.bulb.scale.setScalar(0.6); lsB[i].userData.glow.material.opacity = 0.3 + 0.6 * noite; });
    if (trocou || nome === 'festa' || nome === 'final') comLS(fansB, lsB, 0xe0ccff);
    lagrimas.forEach((l, i) => { if (!frio) { l.position.y = -9; return; } const a = fansB[i % 3]; a.root.updateMatrixWorld(true); const p = new THREE.Vector3(); a.head.getWorldPosition(p); const u = ((t - 22.8) * 0.9 + i * 0.29) % 1; l.position.set(p.x + (i % 2 ? 0.037 : -0.037), p.y + 0.12 - u * 0.13, p.z + 0.1); l.material.opacity = 0.9 * (1 - u); });
    const hostVis = ['gancho', 'apresenta', 'placar', 'desempate', 'troca', 'final'].includes(nome);
    host.root.visible = hostVis; mic.visible = hostVis;
    if (hostVis) { por(host, 0, 0.61, 1.6, 0, nome === 'desempate' ? { ...parado(t), aRx: -1.4, eR: 1.6, aLz: 0.9 + 0.3 * Math.sin(t * 3), eL: 0.6, headY: 0.3 * Math.sin(t * 1.3) } : nome === 'final' ? danca(t, 0, 0.6) : { ...parado(t), aRx: -1.4, eR: 1.6 }); naMao(mic, host, 0.04); mic.rotation.set(0.5, 0, 0.2); }
    confete.visible = nome === 'festa' || nome === 'final' || (t > L.EV.troca && nome === 'troca');
    if (confete.visible) { for (let i = 0; i < NC; i++) { const alt = 8, fall = ((t - L.EV.troca) * (0.9 + 0.6 * hash(i + 2)) + hash(i + 5) * alt) % alt; cPos[i * 3] = (hash(i) - 0.5) * 14 + 0.3 * Math.sin(t * 2 + i); cPos[i * 3 + 1] = alt - fall; cPos[i * 3 + 2] = (hash(i + 7) - 0.5) * 10 + 0.5; } cGeo.attributes.position.needsUpdate = true; }
    // ---- câmera, sol baixo de lado (contraluz dourado) e pós (AO + profundidade de campo)
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const foco = new THREE.Vector3(cam[1][0], 0, clamp(cam[1][2], -4, 4));
    sol.target.position.copy(foco); sol.position.set(foco.x - 13, 7.5, foco.z + 5);
    preench.target.position.copy(foco); preench.position.set(cam[0][0] + 4, 8, cam[0][2] + 6);
    ceu.position.copy(camera.position);
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    pos.render(scene, camera, { foco: dist, faixa: Math.max(3, dist * 0.75), maxBlur: 7 * (W / 1080) * (dist < 7 ? 1.2 : 0.8), aoRaio: 0.45, aoForca: 0.55 });
    return { canvas: glCanvas, info: { nome, noite: noite > 0.5 } };
  }
  return { renderFrame };
}
