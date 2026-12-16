// ============================================================================
//  Cena 3D do Short "E se um raio caísse a 10 metros de você?" (Projeto E se? #031)
//  Estilo: low poly estilizado e polido — campo aberto à noite sob tempestade: céu em degradê azul-chumbo,
//  camada de nuvens fofas que acendem por dentro, chuva em traços, poças que refletem os clarões, capim
//  balançando, árvore solitária, cerca, casa de fazenda com janelas quentes e um carro (abrigo).
//  Raio procedural com galhos, clarão, faíscas e fumaça; onda de choque do trovão; anéis de corrente no
//  chão molhado; caminho da corrente pelas pernas do robô (tensão de passo). Luz suave (PMREM), sombras,
//  AO e profundidade de campo (pos.js).
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { criarRobo } from './robo.js';
import { criarPos } from './pos.js';

const { clamp, smooth, lerp, RAIO, RAIO2, ROBO, CASA, CARRO, EV } = L;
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

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = Math.round(width * quality), H = Math.round(height * quality);
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const pos = criarPos(THREE, renderer, W, H);
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 400);
  const scene = new THREE.Scene();
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };

  // ------------------------------------------------------------ céu de tempestade + ambiente
  const ceuM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { flash: { value: 0 }, flashDir: { value: new THREE.Vector3(-0.5, 0.5, -0.7).normalize() }, ganho: { value: 1 }, tt: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float flash; uniform vec3 flashDir; uniform float ganho; uniform float tt; varying vec3 vDir;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int k = 0; k < 5; k++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
      void main(){ vec3 dir = normalize(vDir); float y = clamp(dir.y, -0.2, 1.0);
        vec3 c = mix(vec3(0.22, 0.25, 0.34), vec3(0.12, 0.14, 0.22), smoothstep(0.0, 0.25, y)); c = mix(c, vec3(0.05, 0.06, 0.11), smoothstep(0.25, 0.9, y));
        vec2 uv = dir.xz / (dir.y + 0.12) * 1.6 + vec2(tt * 0.03, tt * 0.012); float n = fbm(uv); float n2 = fbm(uv * 2.3 + 4.0);
        float nuvem = smoothstep(0.35, 0.75, n) * smoothstep(0.0, 0.12, y);
        vec3 cn = mix(vec3(0.10, 0.12, 0.18), vec3(0.30, 0.34, 0.46), n2);
        c = mix(c, cn, nuvem * 0.9);
        float d = max(dot(dir, flashDir), 0.0); c += vec3(0.75, 0.8, 1.0) * flash * (0.25 + 1.2 * pow(d, 6.0)) * (0.4 + 0.9 * nuvem * n2);
        gl_FragColor = vec4(c * ganho, 1.0); }` });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), ceuM); scene.add(ceu);
  scene.fog = new THREE.FogExp2(0x1e2432, 0.016);
  { const envCena = new THREE.Scene(); envCena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), ceuM)); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8), new THREE.MeshBasicMaterial({ color: [0xa8b8e8, 0xffd8a8, 0x8898c8, 0xc8d4ff][k] })); m.position.set(Math.cos(k * 1.6) * 8, 3 + k, Math.sin(k * 1.6) * 8); envCena.add(m); }
    ceuM.uniforms.ganho.value = 1.6; const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.ganho.value = 1; }
  const hemi = new THREE.HemisphereLight(0x7a8ab8, 0x1a2218, 0.5); scene.add(hemi);
  const lua = new THREE.DirectionalLight(0x9aaad8, 0.55); lua.castShadow = true; lua.shadow.mapSize.set(4096, 4096); lua.shadow.bias = -0.0003; lua.shadow.normalBias = 0.03;
  Object.assign(lua.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 120 }); scene.add(lua, lua.target);
  const relampago = new THREE.DirectionalLight(0xdce4ff, 0); relampago.castShadow = true; relampago.shadow.mapSize.set(2048, 2048); relampago.shadow.bias = -0.0004;
  Object.assign(relampago.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 120 }); scene.add(relampago, relampago.target);
  const preench = new THREE.DirectionalLight(0xb8c4ff, 0.35); scene.add(preench, preench.target);
  const luzImpacto = new THREE.PointLight(0xd8e4ff, 0, 40, 1.3); luzImpacto.position.set(RAIO[0], 2.5, RAIO[2]); scene.add(luzImpacto);

  // ------------------------------------------------------------ chão molhado, poças, capim, morros
  const gramaTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#3e6a48'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = v < 0.4 ? 'rgba(20,40,28,0.16)' : v < 0.8 ? 'rgba(120,170,120,0.10)' : 'rgba(200,220,200,0.06)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 4); } }, [20, 20]);
  mesh(new THREE.CircleGeometry(160, 96), liso(0xffffff, { map: gramaTex, roughness: 0.48, metalness: 0.05 }), 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  const pocaM = new THREE.MeshPhysicalMaterial({ color: 0x46546e, roughness: 0.1, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.7 });
  for (const [x, z, s, r] of [[1.4, 1.6, 1.3, 0.3], [-2.4, -1.2, 1.7, 1.1], [-5.2, -4.0, 2.1, 0.5], [-8.6, -9.4, 1.6, 2.0], [2.6, -3.6, 1.2, 0.8], [-1.0, 3.4, 1.0, 0.2], [4.6, 2.6, 1.5, 1.4], [-10.5, -3.0, 2.2, 0.6], [-4.0, -10.6, 1.8, 0.9], [6.5, -7.5, 2.0, 1.2]]) {
    const m = mesh(new THREE.CircleGeometry(1, 40), pocaM, x, 0.012, z, scene, false); m.rotation.x = -Math.PI / 2; m.rotation.z = r; m.scale.set(s, s * 0.6, 1); }
  // capim instanciado (cones finos que balançam)
  const NC = 2600, capimI = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.42, 5).translate(0, 0.21, 0), liso(0xffffff, { roughness: 0.7 }), NC); capimI.castShadow = false; capimI.receiveShadow = true; scene.add(capimI);
  const capim = []; const cc = new THREE.Color();
  for (let i = 0; i < NC; i++) { const a = hash(i * 1.3) * Math.PI * 2, r = 1.2 + Math.pow(hash(i * 2.7), 0.7) * 26; const x = Math.cos(a) * r, z = Math.sin(a) * r * 1.2 - 2; if (Math.hypot(x - RAIO[0], z - RAIO[2]) < 1.6) continue; capim.push({ x, z, s: 0.6 + 0.9 * hash(i * 3.1), ph: hash(i) * 6.28, i }); capimI.setColorAt(capim.length - 1, cc.setHSL(0.3 + 0.06 * hash(i * 5), 0.35, 0.22 + 0.12 * hash(i * 7))); }
  capimI.count = capim.length;
  const morroM = [liso(0x2a3a3a, { roughness: 1 }), liso(0x2e4440, { roughness: 1 }), liso(0x24343a, { roughness: 1 })];
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + 0.2, r = 120 + 20 * hash(k); const m = mesh(new THREE.SphereGeometry(1, 24, 12), morroM[k % 3], Math.sin(a) * r, -4, Math.cos(a) * r, scene, false); m.scale.set(30 + 18 * hash(k + 1), 14 + 10 * hash(k + 2), 22); m.rotation.y = a; }
  // árvore solitária, cerca
  const arv = new THREE.Group(); arv.position.set(-17, 0, -19); scene.add(arv);
  mesh(new THREE.CylinderGeometry(0.22, 0.35, 3.4, 10), liso(0x3a2a22, { roughness: 0.9 }), 0, 1.7, 0, arv);
  for (let j = 0; j < 5; j++) { const m = mesh(new THREE.IcosahedronGeometry(1, 2), liso(0x24402e, { roughness: 0.8 }), (hash(j) - 0.5) * 2, 4.0 + j * 0.45, (hash(j + 3) - 0.5) * 2, arv); m.scale.setScalar(1.7 - j * 0.2); }
  const madeiraM = liso(0x4a3a30, { roughness: 0.9 });
  for (let k = 0; k < 26; k++) { const x = -30 + k * 2.4; mesh(caixaR(0.12, 1.2, 0.12, 0.03, 2), madeiraM, x, 0.6, -14 - 0.05 * x); }
  for (const y of [0.55, 0.95]) { const fio = mesh(new THREE.CylinderGeometry(0.008, 0.008, 62, 4), liso(0x8a8a90, { metalness: 0.7, roughness: 0.4 }), 0, y, -14, scene, false); fio.rotation.z = Math.PI / 2; fio.rotation.y = Math.atan(0.05); }
  // casa de fazenda e carro (abrigo)
  const casa = new THREE.Group(); casa.position.set(...CASA); casa.rotation.y = -0.4; scene.add(casa);
  mesh(caixaR(7, 3.2, 5, 0.12, 3), liso(0xe8e0d4, { roughness: 0.8 }), 0, 1.6, 0, casa);
  const telh = mesh(new THREE.CylinderGeometry(0.01, 4.4, 2.2, 4, 1), liso(0x8a3a32, { roughness: 0.7 }), 0, 4.3, 0, casa); telh.rotation.y = Math.PI / 4; telh.scale.set(1.15, 1, 0.82);
  const janelaM = new THREE.MeshBasicMaterial({ color: 0xffc880, toneMapped: false });
  for (const x of [-2.2, 2.2]) mesh(new THREE.PlaneGeometry(1.1, 1.1), janelaM, x, 1.9, 2.52, casa, false);
  mesh(new THREE.PlaneGeometry(1.0, 2.0), liso(0x5a3a2a), 0, 1.0, 2.52, casa, false);
  brilho(0xffb870, 3.5, CASA[0] - 0.4, 2.6, CASA[2] + 2.6, 0.5); const luzCasa = new THREE.PointLight(0xffb870, 20, 14, 1.5); luzCasa.position.set(CASA[0] - 0.8, 2.6, CASA[2] + 3.4); scene.add(luzCasa);
  const carro = new THREE.Group(); carro.position.set(...CARRO); carro.rotation.y = 0.9; scene.add(carro);
  const latM = new THREE.MeshPhysicalMaterial({ color: 0x3a6aa8, metalness: 0.5, roughness: 0.3, clearcoat: 1 });
  mesh(caixaR(1.8, 0.7, 4.0, 0.25, 4), latM, 0, 0.65, 0, carro); mesh(caixaR(1.6, 0.6, 2.2, 0.22, 4), latM, 0, 1.25, -0.2, carro);
  mesh(caixaR(1.62, 0.44, 2.0, 0.18, 3), new THREE.MeshPhysicalMaterial({ color: 0x1a2230, roughness: 0.05, metalness: 0.2, clearcoat: 1 }), 0, 1.27, -0.2, carro);
  for (const [x, z] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]]) mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20), liso(0x1a1a1e, { roughness: 0.8 }), x, 0.34, z, carro).rotation.z = Math.PI / 2;
  for (const x of [-0.6, 0.6]) { mesh(new THREE.CircleGeometry(0.12, 16), new THREE.MeshBasicMaterial({ color: 0xfff4d8, toneMapped: false }), x, 0.72, 2.01, carro, false); }
  brilho(0xfff0d0, 2.2, CARRO[0] + 1.4, 0.75, CARRO[2] + 1.0, 0.35);

  // ------------------------------------------------------------ nuvens (acendem por dentro no clarão)
  const NN = 90, nuvemI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), liso(0x4a5270, { roughness: 1, emissive: 0x8090c0, emissiveIntensity: 0.2 }), NN); nuvemI.castShadow = false; nuvemI.visible = false; scene.add(nuvemI);
  { const d = new THREE.Object3D(); for (let i = 0; i < NN; i++) { const a = hash(i * 3.7) * Math.PI * 2, r = 30 + hash(i * 1.9) * 85; d.position.set(Math.cos(a) * r, 30 + hash(i * 4.4) * 10, Math.sin(a) * r - 20); const s = 6 + hash(i * 6.1) * 9; d.scale.set(s * 1.4, s * 0.55, s); d.updateMatrix(); nuvemI.setMatrixAt(i, d.matrix); } }

  // ------------------------------------------------------------ raios procedurais
  function criaRaio(seed, topo, chao, espessura, galhos) {
    const g = new THREE.Group(); scene.add(g);
    const pts = [topo.clone(), chao.clone()];
    for (let it = 0; it < 7; it++) { const nv = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; const m = a.clone().lerp(b, 0.5); const len = a.distanceTo(b); m.x += (hash(seed + it * 31 + i * 7.1) - 0.5) * len * 0.34; m.z += (hash(seed + it * 17 + i * 3.3) - 0.5) * len * 0.34; nv.push(a, m); } nv.push(pts[pts.length - 1]); pts.splice(0, pts.length, ...nv); }
    const nucleo = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 1, toneMapped: false, fog: false, depthWrite: false });
    const halo = new THREE.MeshBasicMaterial({ color: 0x8aa8ff, transparent: true, opacity: 0.35, toneMapped: false, fog: false, blending: THREE.AdditiveBlending, depthWrite: false });
    const cil = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true); cil.translate(0, 0.5, 0); cil.rotateX(Math.PI / 2);
    const traco = (a, b, r) => { for (const [mat, k] of [[nucleo, 1], [halo, 5]]) { const m = new THREE.Mesh(cil, mat); m.position.copy(a); m.lookAt(b); m.scale.set(r * k, r * k, a.distanceTo(b)); g.add(m); } };
    for (let i = 0; i < pts.length - 1; i++) traco(pts[i], pts[i + 1], espessura * (0.7 + 0.5 * (i / pts.length)));
    for (let b = 0; b < galhos; b++) { const i0 = Math.floor(pts.length * (0.15 + 0.55 * hash(seed + b * 9.1))); let p = pts[i0].clone(); const dir = new THREE.Vector3((hash(seed + b) - 0.5) * 2, -0.9 - hash(seed + b * 2), (hash(seed + b * 3) - 0.5) * 2).normalize(); const n = 6 + Math.floor(hash(seed + b * 5) * 8);
      for (let s = 0; s < n; s++) { const q = p.clone().addScaledVector(dir, 1.2 + hash(seed + b * 13 + s) * 1.4); q.x += (hash(seed + b * 7 + s * 1.1) - 0.5) * 1.2; q.z += (hash(seed + b * 5 + s * 2.3) - 0.5) * 1.2; if (q.y < 0.5) break; traco(p, q, espessura * 0.45 * (1 - s / n)); p = q; } }
    const glows = []; for (let i = 0; i < pts.length; i += 12) glows.push(brilho(0xb8c8ff, 6, pts[i].x, pts[i].y, pts[i].z, 0.3, g));
    return { g, nucleo, halo, glows, pts };
  }
  const R1 = criaRaio(11, new THREE.Vector3(RAIO[0] - 4, 34, RAIO[2] - 8), new THREE.Vector3(RAIO[0], 0, RAIO[2]), 0.07, 7);
  const R2 = criaRaio(57, new THREE.Vector3(RAIO2[0] + 10, 60, RAIO2[2] - 10), new THREE.Vector3(RAIO2[0], 0, RAIO2[2]), 0.22, 6);
  // impacto: brilho no chão, marca queimada, faíscas, fumaça
  const impactoGlow = brilho(0xd8e4ff, 8, RAIO[0], 0.4, RAIO[2], 0);
  const marca = mesh(new THREE.CircleGeometry(1.4, 40), new THREE.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: 0, depthWrite: false }), RAIO[0], 0.02, RAIO[2], scene, false); marca.rotation.x = -Math.PI / 2;
  const NF = 140, fPos = new Float32Array(NF * 3), fGeo = new THREE.BufferGeometry(); fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({ map: DOT, color: 0xffe8b0, size: 0.16, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const faiscas = new THREE.Points(fGeo, fMat); faiscas.frustumCulled = false; scene.add(faiscas);
  const FUMACA = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const fumacas = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: FUMACA, color: 0x8a8e98, transparent: true, opacity: 0, depthWrite: false })); scene.add(s); return s; });
  // onda de choque do trovão
  const ondaM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { forca: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float forca; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * f * forca, f * forca); }' });
  const ondaS = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), ondaM); ondaS.position.set(RAIO[0], 0, RAIO[2]); scene.add(ondaS);
  const poeira = mesh(new THREE.RingGeometry(0.85, 1, 64), new THREE.MeshBasicMaterial({ color: 0xc8d0e0, transparent: true, opacity: 0, depthWrite: false }), RAIO[0], 0.05, RAIO[2], scene, false); poeira.rotation.x = -Math.PI / 2;
  // anéis de corrente no chão molhado
  const aneisM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { tt: { value: 0 }, forca: { value: 0 }, alcance: { value: 6 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float tt; uniform float forca; uniform float alcance; varying vec2 vP;
      void main(){ float r = length(vP); float onda = pow(0.5 + 0.5 * sin(r * 2.6 - tt * 5.0), 8.0); float fixo = pow(0.5 + 0.5 * cos(r * 3.14159 / 1.25), 30.0) * 0.5;
        float a = forca * exp(-r / alcance) * (onda + fixo + 0.15 * smoothstep(1.5, 0.0, r)); a *= smoothstep(16.0, 12.0, r);
        gl_FragColor = vec4(vec3(0.45, 0.85, 1.0) * a, a); }` });
  const aneis = new THREE.Mesh(new THREE.CircleGeometry(16, 128), aneisM); aneis.rotation.x = -Math.PI / 2; aneis.position.set(RAIO[0], 0.03, RAIO[2]); scene.add(aneis);
  // dois anéis destacados (um sob cada pé) na cena da tensão de passo
  const anelPe = [0xffd23f, 0xff7a3a].map((cor) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 160), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(RAIO[0], 0.035, RAIO[2]); scene.add(m); return m; });

  // ------------------------------------------------------------ robô com "cabelo" de fios + arcos elétricos
  const R = criarRobo(THREE, caixaR); scene.add(R.root);
  const fios = []; const fioM = liso(0x4a5260, { metalness: 0.6, roughness: 0.35 });
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = 0.05 + 0.06 * hash(k); const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0.27, Math.sin(a) * r * 0.9); R.head.add(g);
    const len = 0.09 + 0.06 * hash(k * 3); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.009, len, 6).translate(0, len / 2, 0), fioM); g.add(m); const ponta = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, toneMapped: false })); ponta.position.y = len; g.add(ponta); fios.push({ g, a, ponta }); }
  const arcoM = new THREE.LineBasicMaterial({ color: 0xb8e4ff, transparent: true, opacity: 0, toneMapped: false, fog: false });
  const arcos = Array.from({ length: 5 }, () => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3)); const l = new THREE.Line(geo, arcoM); l.frustumCulled = false; scene.add(l); return l; });
  const cabecaGlow = brilho(0x9ad8ff, 0.7, 0, 0, 0, 0);
  // caminho da corrente pelas pernas (tensão de passo)
  const caminhoM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { tt: { value: 0 }, forca: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float tt; uniform float forca; varying vec2 vUv; void main(){ float d = pow(0.5 + 0.5 * sin(vUv.x * 60.0 - tt * 22.0), 3.0); float a = forca * (0.35 + 0.65 * d); gl_FragColor = vec4(vec3(0.55, 0.9, 1.0) * a * 1.6, a); }' });
  let caminho = null;
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), vD = new THREE.Vector3(), vE = new THREE.Vector3();
  const pe = (perna, out) => perna.b.localToWorld(out.set(0, -0.36, 0.04));

  // ------------------------------------------------------------ chuva (traços) e respingos
  const NR = 2600, chuvaPos = new Float32Array(NR * 6), chuvaGeo = new THREE.BufferGeometry(); chuvaGeo.setAttribute('position', new THREE.BufferAttribute(chuvaPos, 3));
  const chuvaM = new THREE.LineBasicMaterial({ color: 0xa8b8d8, transparent: true, opacity: 0.34, depthWrite: false });
  const chuva = new THREE.LineSegments(chuvaGeo, chuvaM); chuva.frustumCulled = false; scene.add(chuva);
  const NS = 260, rPos = new Float32Array(NS * 3), rGeo = new THREE.BufferGeometry(); rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  const rMat = new THREE.PointsMaterial({ map: DOT, color: 0xc8d4ee, size: 0.09, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
  const respingos = new THREE.Points(rGeo, rMat); respingos.frustumCulled = false; scene.add(respingos);

  const dm = new THREE.Object3D();
  function renderFrame(t) {
    const S = L.shot(t), { nome, cam } = S;
    const f1 = L.raio1(t), f2 = L.raio2(t), fl = clamp(f1 + f2 * 0.35);
    // ---- raios
    const v1 = L.raio1Visivel(t), cint = 0.75 + 0.25 * Math.abs(Math.sin(t * 90));
    R1.g.visible = v1 > 0.01; R1.nucleo.opacity = v1 * cint; R1.halo.opacity = 0.35 * v1 * cint; R1.glows.forEach((s) => (s.material.opacity = 0.3 * v1));
    const v2 = L.raio2Visivel(t); R2.g.visible = v2 > 0.01; R2.nucleo.opacity = v2; R2.halo.opacity = 0.45 * v2; R2.glows.forEach((s) => (s.material.opacity = 0.35 * v2));
    ceuM.uniforms.flash.value = fl * 1.1 + 0.06 * Math.max(0, Math.sin(t * 2.3) * Math.sin(t * 7.1) - 0.85) * 8;
    if (f2 > f1) ceuM.uniforms.flashDir.value.set(RAIO2[0], 60, RAIO2[2]).normalize(); else ceuM.uniforms.flashDir.value.set(RAIO[0] - 4, 34, RAIO[2] - 8).sub(camera.position).normalize();
    nuvemI.material.emissiveIntensity = 0.2 + fl * 1.6; ceuM.uniforms.tt.value = t; hemi.intensity = 0.5 + 1.8 * fl;
    relampago.intensity = 7 * f1 + 2.5 * f2; const fonte = f2 > f1 ? RAIO2 : RAIO; relampago.position.set(fonte[0] - 2, 30, fonte[2] - 4); relampago.target.position.set(cam[1][0], 0, cam[1][2]);
    luzImpacto.intensity = 260 * f1; impactoGlow.material.opacity = clamp(f1 * 1.2); impactoGlow.scale.setScalar(6 + 6 * f1);
    // marca e fumaça depois do primeiro impacto
    const depois = t > EV.raio + 0.05 && t < 60.6 ? 1 : 0; marca.material.opacity = 0.65 * depois;
    fumacas.forEach((s, k) => { const per = 3.2, u = ((t - EV.raio) + k * per / fumacas.length) % per / per; const on = t > EV.raio ? 1 : 0; s.position.set(RAIO[0] + (hash(k) - 0.5) * 0.8 + u * 1.2, 0.3 + u * 3.5, RAIO[2] + (hash(k + 4) - 0.5) * 0.8 - u * 0.4); s.scale.setScalar(0.8 + u * 2.4); s.material.opacity = on * 0.32 * Math.sin(u * Math.PI); });
    // faíscas do impacto (no impacto, no replay e no fim)
    const tf = t >= EV.replay && t < 12.4 ? (t - EV.replay) * 0.45 : t >= EV.raio3 ? t - EV.raio3 : t - EV.raio;
    fMat.opacity = tf >= 0 && tf < 1.4 ? 1 - tf / 1.4 : 0;
    for (let i = 0; i < NF; i++) { const a = hash(i) * 6.28, v = 3 + 5 * hash(i + 1), up = 2 + 6 * hash(i + 2), u = Math.max(0, tf); fPos[i * 3] = RAIO[0] + Math.cos(a) * v * u; fPos[i * 3 + 1] = Math.max(0.03, up * u - 4.9 * u * u); fPos[i * 3 + 2] = RAIO[2] + Math.sin(a) * v * u; }
    fGeo.attributes.position.needsUpdate = true;
    // onda de choque
    const on = L.onda(t); ondaS.visible = on >= 0; if (on >= 0) { const r = 0.5 + on * 26; ondaS.scale.setScalar(r); ondaM.uniforms.forca.value = 0.9 * (1 - on); poeira.scale.setScalar(r * 0.9); poeira.material.opacity = 0.35 * (1 - on); } else poeira.material.opacity = 0;
    // anéis de corrente
    const cor = L.corrente(t); aneisM.uniforms.tt.value = t; aneisM.uniforms.forca.value = cor * (nome === 'passo' || nome === 'correr' ? 1.3 : 1.6); aneisM.uniforms.alcance.value = nome === 'corrente' ? 5 + 1.2 * (t - 20.2) : 9;
    // ---- capim balançando no vento
    for (let j = 0; j < capim.length; j++) { const c = capim[j], w = 0.25 + 0.12 * Math.sin(t * 2.2 + c.ph + c.x * 0.3); dm.position.set(c.x, 0, c.z); dm.rotation.set(w * 0.6, c.ph, -w); dm.scale.set(1, c.s, 1); dm.updateMatrix(); capimI.setMatrixAt(j, dm.matrix); }
    capimI.instanceMatrix.needsUpdate = true;
    // ---- robô
    R.root.position.set(...ROBO); R.root.rotation.set(0, 0.35, 0);
    const cab = L.cabelo(t), treme = 0.012 * Math.sin(t * 60) * cab;
    let corrida = false;
    if (nome === 'gancho' || nome === 'volta') { R.root.rotation.y = 0.5; const s = smooth(EV.raio, EV.raio + 0.25, t) * (nome === 'volta' ? 0 : 1); R.pose({ aLx: -0.4 - 0.9 * s, aRx: -0.3 - 1.2 * s, aLz: 0.3 + 0.4 * s, aRz: 0.3 + 0.4 * s, eL: 0.6 * s, eR: 0.6 * s, head: -0.1 - 0.15 * s, headY: -0.55, torso: -0.12 * s, y: -0.04 * s, hipZ: treme }); }
    else if (nome === 'apresenta') R.pose({ aLz: 0.25, aRz: 0.25, headY: 0.4 * Math.sin(t * 0.9), head: -0.25, hipZ: 0.01 * Math.sin(t * 2) });
    else if (nome === 'clarao') { R.root.rotation.y = 0.75; R.pose({ aRx: -1.2, aRz: 0.2, eR: 1.6, aLx: -0.7, eL: 1.2, head: -0.15, headY: -0.3, torso: -0.08 }); }
    else if (nome === 'trovao') { const k = smooth(EV.trovao + 0.15, EV.trovao + 0.5, t); R.root.rotation.y = 0.5; R.pose({ aLx: -2.7 * k, aRx: -2.7 * k, aLz: 0.55 * k + 0.1, aRz: 0.55 * k + 0.1, eL: 2.1 * k, eR: 2.1 * k, head: 0.15 * k, torso: 0.15 * k, y: -0.06 * k, kL: 0.2 * k, kR: 0.2 * k, lL: -0.1 * k, lR: -0.1 * k, hipZ: 0.02 * Math.sin(t * 40) * (1 - smooth(13.5, 14.5, t)) }); }
    else if (nome === 'cabelo') { R.pose({ aLz: 0.35, aRz: 0.35, aLx: -0.2, aRx: -0.2, head: -0.2 + 0.05 * Math.sin(t * 3), headY: 0.25 * Math.sin(t * 1.4), hipZ: treme }); }
    else if (nome === 'corrente') R.pose({ aLz: 0.3, aRz: 0.3, head: 0.45, headY: -0.5 });
    else if (nome === 'passo') { const ab = smooth(25.8, 26.6, t); R.root.rotation.y = 0.75; R.pose({ lLz: 0.34 * ab, lRz: 0.34 * ab, y: -0.05 * ab, aLz: 0.3 + 0.3 * ab, aRz: 0.3 + 0.3 * ab, head: 0.5, headY: -0.2 + 0.15 * Math.sin(t * 0.8), hipZ: t > EV.sobe ? 0.015 * Math.sin(t * 50) : 0 }); }
    else if (nome === 'correr') { corrida = true; const w = t * 7.5, s = Math.sin(w), c = Math.cos(w); R.root.position.x = L.corridaX(t); R.root.rotation.y = Math.PI / 2; R.pose({ lL: 0.95 * s, lR: -0.95 * s, kL: 0.25 + 1.0 * Math.max(0, -c), kR: 0.25 + 1.0 * Math.max(0, c), aLx: -0.8 * s, aRx: 0.8 * s, aLz: 0.2, aRz: 0.2, eL: 1.3, eR: 1.3, torso: 0.2, y: -0.06 + 0.06 * Math.abs(s) }); }
    else { const k = nome === 'agacha' ? smooth(40.2, 41.2, t) : 1; R.root.rotation.y = 0.35; R.pose({ y: -0.5 * k, lL: -1.55 * k, lR: -1.55 * k, kL: 2.35 * k, kR: 2.35 * k, torso: 0.55 * k, head: 0.45 * k, aLx: -2.3 * k, aRx: -2.3 * k, aLz: 0.75 * k, aRz: 0.75 * k, eL: 2.3 * k, eR: 2.3 * k, hipX: 0.1 * k }); }
    R.root.updateMatrixWorld(true);
    // fios em pé conforme a carga
    fios.forEach(({ g, a, ponta }, k) => { const deit = 1 - cab; g.rotation.set(Math.sin(a) * 1.5 * deit + 0.08 * Math.sin(t * 30 + k) * cab, 0, -Math.cos(a) * 1.5 * deit); g.scale.set(1, 0.35 + 0.65 * cab, 1); ponta.visible = cab > 0.3; ponta.material.color.setHSL(0.55, 0.9, 0.55 + 0.35 * cab); });
    R.olhoMat.color.setHex(cab > 0.5 ? 0xd8f4ff : 0x8fe8ff);
    // arcos elétricos perto da cabeça
    const arcF = cab > 0.4 ? cab : 0; arcoM.opacity = arcF * (0.6 + 0.4 * Math.sin(t * 47)); const hp = R.head.localToWorld(vA.set(0, 0.36, 0));
    cabecaGlow.position.copy(hp); cabecaGlow.material.opacity = 0.5 * arcF; cabecaGlow.scale.setScalar(0.6 + 0.2 * Math.sin(t * 31));
    const sem = Math.floor(t * 18);
    arcos.forEach((l, k) => { const p = l.geometry.attributes.position.array; const a0 = hash(sem * 3.1 + k) * 6.28, a1 = a0 + 0.8 + hash(sem + k * 7) * 1.4; for (let i = 0; i < 8; i++) { const u = i / 7, a = lerp(a0, a1, u), r = 0.13 + 0.05 * Math.sin(u * Math.PI) + (hash(sem * 1.7 + k * 9 + i) - 0.5) * 0.05; p[i * 3] = hp.x + Math.cos(a) * r; p[i * 3 + 1] = hp.y - 0.05 + Math.sin(u * Math.PI) * 0.12 + (hash(sem + i * 3 + k) - 0.5) * 0.04; p[i * 3 + 2] = hp.z + Math.sin(a) * r; } l.geometry.attributes.position.needsUpdate = true; l.visible = arcF > 0; });
    // caminho da corrente: pé → joelho → quadril → joelho → pé
    const forcaCam = nome === 'passo' ? smooth(EV.sobe, EV.sobe + 0.6, t) : corrida ? (Math.abs(Math.sin(t * 7.5)) < 0.35 ? 1 : 0.25) : 0;
    if (caminho) { scene.remove(caminho); caminho.geometry.dispose(); caminho = null; }
    if (forcaCam > 0) { pe(R.pernaL, vA); R.pernaL.b.getWorldPosition(vB); R.hips.getWorldPosition(vC); R.pernaR.b.getWorldPosition(vD); pe(R.pernaR, vE);
      const curva = new THREE.CatmullRomCurve3([vA.clone(), vB.clone(), vC.clone().setY(vC.y - 0.05), vD.clone(), vE.clone()]); caminho = new THREE.Mesh(new THREE.TubeGeometry(curva, 60, 0.03, 8), caminhoM); caminho.renderOrder = 5; scene.add(caminho); caminhoM.uniforms.tt.value = t; caminhoM.uniforms.forca.value = forcaCam; }
    // anéis sob cada pé (passo)
    const mostra = nome === 'passo' ? smooth(26.4, 27.2, t) : 0;
    [R.pernaL, R.pernaR].forEach((pn, k) => { pe(pn, vA); const r = Math.hypot(vA.x - RAIO[0], vA.z - RAIO[2]); anelPe[k].scale.set(r, r, 1); anelPe[k].material.opacity = 0.9 * mostra; });
    // ---- chuva em volta do alvo da câmera
    const cx = (cam[0][0] + cam[1][0] * 0.3) / 1.3, cz = (cam[0][2] + cam[1][2] * 0.3) / 1.3, vento = 0.25;
    for (let i = 0; i < NR; i++) { const x0 = cx + (hash(i * 1.1) - 0.5) * 26, z0 = cz + (hash(i * 2.3) - 0.5) * 26, h = 14; const y = h - ((t * 16 + hash(i * 3.7) * h) % h); const x = x0 + vento * (h - y) * 0.3;
      chuvaPos[i * 6] = x; chuvaPos[i * 6 + 1] = y; chuvaPos[i * 6 + 2] = z0; chuvaPos[i * 6 + 3] = x - vento * 0.35; chuvaPos[i * 6 + 4] = y + 0.55; chuvaPos[i * 6 + 5] = z0; }
    chuvaGeo.attributes.position.needsUpdate = true; chuvaM.opacity = 0.3 + 0.4 * fl;
    for (let i = 0; i < NS; i++) { const fase = (t * 3 + hash(i * 5.1)) % 1; rPos[i * 3] = cx + (hash(i * 7.3 + Math.floor(t * 3 + hash(i * 5.1))) - 0.5) * 16; rPos[i * 3 + 1] = 0.03 + 0.08 * Math.sin(fase * Math.PI); rPos[i * 3 + 2] = cz + (hash(i * 9.7 + Math.floor(t * 3 + hash(i * 5.1))) - 0.5) * 16; }
    rGeo.attributes.position.needsUpdate = true;
    // ---- câmera (tremor no trovão), luz e pós
    const tremor = (on >= 0 && on < 0.5 ? (0.5 - on) * 0.12 : 0) + f1 * 0.03;
    camera.position.set(cam[0][0] + tremor * Math.sin(t * 61), cam[0][1] + tremor * Math.sin(t * 47 + 1), cam[0][2]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const fx = clamp(cam[1][0], -14, 14), fz = clamp(cam[1][2], -14, 14);
    lua.target.position.set(fx * 0.5, 0, fz * 0.5); lua.position.set(fx * 0.5 - 12, 30, fz * 0.5 + 10);
    preench.target.position.copy(lua.target.position); preench.position.set(cam[0][0] + 4, cam[0][1] + 6, cam[0][2] + 6);
    ceu.position.copy(camera.position);
    renderer.toneMappingExposure = 1.0 + 0.5 * fl;
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    const fd = cam[3] || (cam[3] === 0 ? Math.hypot(cam[0][0] - R.root.position.x, cam[0][1] - 1, cam[0][2] - R.root.position.z) : dist);
    pos.render(scene, camera, { foco: fd, faixa: cam[4] || Math.max(4, fd * 1.2), maxBlur: 6 * (W / 1080) * (dist < 12 ? 1.0 : 0.6), aoRaio: 0.45, aoForca: 0.5 });
    return { canvas: glCanvas, info: { nome, noite: true, flash: clamp(f1 * 0.9 + f2 * 0.2) } };
  }
  return { renderFrame };
}
