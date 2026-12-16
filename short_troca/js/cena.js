// ============================================================================
//  Cena 3D do Short "E se ARMY e BLINK trocassem de lugar por 1 dia?" (Projeto E se? #030)
//  Estilo: low poly estilizado e polido — parque com morros suaves, árvores arredondadas, céu em degradê
//  que vai da meia-noite estrelada ao nascer do sol pastel e à tarde clara, luz suave (PMREM), sombras
//  macias, neblina, partículas (vaga-lumes, pólen), AO e profundidade de campo (pos.js).
//  Dois acampamentos (barracas roxas e rosas) separados por um portal; palco com telão vertical ao fundo.
//  As torcidas atravessam o portal e o bastão de luz muda de cor. Só nomes e cores, sem rostos de ídolo.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { criarRobo } from './robo.js';
import { criarPos } from './pos.js';
import { fabricaAtleta, parado, comemora, danca } from './atleta.js';

const { clamp, smooth, lerp, FANDOMS, PALCO_Z, ROBO, FA_A, FA_B } = L;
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
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const F = 'Anton, Impact, sans-serif';
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const PELES = [0xe8c09a, 0xc8946a, 0x8a5a3a, 0xf0d0b0, 0xd8a878, 0x6a4028];
const CABELOS = [0x2a1a14, 0x3a2418, 0xd8c8ff, 0x1a1410, 0xf4b8c8, 0x4a2a18, 0x16141a, 0xffd8a0];
// barracas do acampamento de BLINK (z>0); as de ARMY são o espelho em z
const TENDAS = [[-5.2, 6.8, 0.3], [-1.2, 11.8, -0.2], [4.6, 10.0, 0.5], [6.8, 5.8, -0.4], [-7.2, 11.4, 0.2], [1.8, 13.6, 0.1]];
const PERIODO = (t) => (t >= 8.0 && t < 25.0 ? 'manha' : t >= 25.0 && t < 45.0 ? 'tarde' : 'noite');

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = Math.round(width * quality), H = Math.round(height * quality);
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const pos = criarPos(THREE, renderer, W, H);
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 260);
  const scene = new THREE.Scene();
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };

  // ------------------------------------------------------------ céu (noite / manhã / tarde) + ambiente
  const PAL = {
    noite: { hor: [0.44, 0.31, 0.56], mid: [0.21, 0.17, 0.42], top: [0.06, 0.07, 0.2], est: 1, sol: [0, 0, 0], fog: 0x2e2648, dens: 0.006 },
    manha: { hor: [1.0, 0.8, 0.66], mid: [0.97, 0.7, 0.74], top: [0.52, 0.6, 0.86], est: 0, sol: [1.0, 0.78, 0.55], fog: 0xf2c4b4, dens: 0.0075 },
    tarde: { hor: [0.98, 0.9, 0.82], mid: [0.68, 0.82, 0.96], top: [0.38, 0.6, 0.93], est: 0, sol: [1.0, 0.95, 0.85], fog: 0xcfe0f0, dens: 0.0055 },
  };
  const ceuM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { hor: { value: new THREE.Vector3() }, mid: { value: new THREE.Vector3() }, top: { value: new THREE.Vector3() }, est: { value: 0 }, solDir: { value: new THREE.Vector3(0.6, 0.3, -0.7).normalize() }, solCor: { value: new THREE.Vector3() }, ganho: { value: 1 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 hor; uniform vec3 mid; uniform vec3 top; uniform float est; uniform vec3 solDir; uniform vec3 solCor; uniform float ganho; varying vec3 vDir;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){ float y = clamp(vDir.y, -0.2, 1.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.28, y)); c = mix(c, top, smoothstep(0.28, 0.95, y));
        vec3 q = floor(vDir * 220.0); float s = h(q); c += vec3(0.9, 0.9, 1.0) * step(0.9965, s) * smoothstep(0.08, 0.4, y) * (0.6 + 0.4 * h(q + 3.0)) * est;
        float d = max(dot(normalize(vDir), solDir), 0.0); c += solCor * (pow(d, 900.0) * 3.0 + pow(d, 24.0) * 0.35 + pow(d, 4.0) * 0.12);
        gl_FragColor = vec4(c * ganho, 1.0); }` });
  const setCeu = (p) => { const P = PAL[p]; ceuM.uniforms.hor.value.set(...P.hor); ceuM.uniforms.mid.value.set(...P.mid); ceuM.uniforms.top.value.set(...P.top); ceuM.uniforms.est.value = P.est; ceuM.uniforms.solCor.value.set(...P.sol); };
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(240, 48, 24), ceuM); scene.add(ceu);
  scene.fog = new THREE.FogExp2(0x2e2648, 0.006);
  const pm = new THREE.PMREMGenerator(renderer), envs = {};
  for (const p of ['noite', 'manha', 'tarde']) {
    setCeu(p); const envCena = new THREE.Scene(); envCena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), ceuM));
    const ch = new THREE.Mesh(new THREE.CircleGeometry(10, 32), new THREE.MeshBasicMaterial({ color: p === 'noite' ? 0x1a1a24 : 0x5a7a4a, side: THREE.DoubleSide })); ch.rotation.x = -Math.PI / 2; ch.position.y = -1; envCena.add(ch);
    ceuM.uniforms.ganho.value = p === 'noite' ? 0.8 : 0.75; envs[p] = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.ganho.value = 1;
  }
  const hemi = new THREE.HemisphereLight(0xb8b0ff, 0x3a2a4a, 0.35); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xfff0e0, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 120 }); scene.add(sol, sol.target);
  const preench = new THREE.DirectionalLight(0xd8c8ff, 0.5); scene.add(preench, preench.target);

  // ------------------------------------------------------------ chão, praça do portal, morros, árvores
  const gramaTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6cb87a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = v < 0.33 ? 'rgba(40,90,50,0.10)' : v < 0.66 ? 'rgba(160,220,140,0.10)' : 'rgba(255,240,200,0.06)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 4); } }, [14, 14]);
  mesh(new THREE.CircleGeometry(70, 96), liso(0xffffff, { map: gramaTex, roughness: 0.95 }), 0, 0, 0, scene, false).rotation.x = -Math.PI / 2;
  const pedraTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e8ddd0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,90,0.25)'; g.lineWidth = 3; for (let r = 40; r < 256; r += 44) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); for (let k = 0; k < r / 14; k++) { const a = k / (r / 14) * Math.PI * 2 + r; g.beginPath(); g.moveTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); g.lineTo(256 + Math.cos(a) * (r + 44), 256 + Math.sin(a) * (r + 44)); g.stroke(); } } });
  mesh(new THREE.CircleGeometry(4.6, 64), liso(0xffffff, { map: pedraTex, roughness: 0.8 }), 0, 0.01, 0, scene, false).rotation.x = -Math.PI / 2;
  mesh(new THREE.RingGeometry(4.6, 4.85, 64), liso(0xc8b8a8, { roughness: 0.8 }), 0, 0.015, 0, scene, false).rotation.x = -Math.PI / 2;
  // caminhos de terra batida do portal até cada acampamento
  for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(2.6, 10), liso(0xd8c4a0, { roughness: 0.95, transparent: true, opacity: 0.55 }), 0, 0.008, s * 9.6, scene, false).rotation.x = -Math.PI / 2;
  // morros ao longe
  const morroM = [liso(0x7ab894, { roughness: 1 }), liso(0x8ac4a0, { roughness: 1 }), liso(0x6aa888, { roughness: 1 })];
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + 0.2, r = 62 + 10 * hash(k); const m = mesh(new THREE.SphereGeometry(1, 24, 12), morroM[k % 3], Math.sin(a) * r, -2, Math.cos(a) * r, scene, false); m.scale.set(16 + 10 * hash(k + 1), 7 + 6 * hash(k + 2), 12); m.rotation.y = a; }
  // árvores arredondadas no contorno do parque
  const troncoM = liso(0x8a6248, { roughness: 0.85 }), copaM = [liso(0x6ab07a, { roughness: 0.8 }), liso(0x82c08a, { roughness: 0.8 }), liso(0x5aa070, { roughness: 0.8 }), liso(0xe8a8c0, { roughness: 0.8 })];
  const arvore = (x, z, s, k) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g); mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.0, 10), troncoM, 0, 1.0, 0, g); const cm = copaM[k % 7 === 3 ? 3 : k % 3];
    for (let j = 0; j < 4; j++) { const m = mesh(new THREE.IcosahedronGeometry(1, 2), cm, (hash(k * 5 + j) - 0.5) * 1.2, 2.5 + j * 0.35 + hash(k + j) * 0.3, (hash(k * 7 + j) - 0.5) * 1.2, g); m.scale.setScalar(1.05 - j * 0.15); } };
  for (let k = 0; k < 34; k++) { const a = k / 34 * Math.PI * 2 + hash(k) * 0.12, r = 19 + 9 * hash(k + 3); const x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 9 && z < -17) continue; arvore(x, z, 0.9 + 0.5 * hash(k + 1), k); }

  // ------------------------------------------------------------ barracas, faixas, varais de luz
  const lonaM = { ARMY: [liso(0xa07ae0, { roughness: 0.7 }), liso(0xd8c8ff, { roughness: 0.7 })], BLINK: [liso(0xff8ac0, { roughness: 0.7 }), liso(0x2e2c36, { roughness: 0.7 })] };
  const portaM = liso(0x2a2236, { roughness: 0.8 });
  const barraca = (x, z, rot, mats, k) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    const dom = mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mats[k % 2], 0, 0, 0, g); dom.scale.set(1.35, 1.15, 1.7);
    const porta = mesh(new THREE.CircleGeometry(0.55, 24, 0, Math.PI), portaM, 0, 0.0, 1.62, g, false); porta.scale.set(1, 1.3, 1);
    for (const s of [-1, 1]) { const arco = mesh(new THREE.TorusGeometry(1.55, 0.025, 8, 32, Math.PI), liso(0xf4f0f8, { roughness: 0.4 }), 0, 0, 0, g); arco.rotation.y = s * 0.62; arco.scale.set(0.95, 0.74, 1); }
    return g; };
  TENDAS.forEach(([x, z, r], k) => { barraca(x, z, Math.PI + r + Math.atan2(-x, -z) * 0 + (x > 0 ? 0.3 : -0.3), lonaM.BLINK, k); barraca(x, -z, r + (x > 0 ? -0.3 : 0.3), lonaM.ARMY, k + 1); });
  // faixas com o nome do fandom (só o nome, nas cores) atrás de cada acampamento
  FANDOMS.forEach((f) => {
    const z = f.lado * 15.5; const ft = canvasTex(1024, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, hex(f.cor)); gr.addColorStop(1, hex(f.lado < 0 ? 0x6a4ab8 : 0x3a3844)); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = hex(f.lado < 0 ? 0xffffff : f.cor2); c.font = `900 180px ${F}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(f.nome, w / 2, h / 2 + 8); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); });
    for (const lado of [1, -1]) { const m = mesh(new THREE.PlaneGeometry(7, 1.75), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.7, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: 0.12 }), 0, 2.15, z + lado * 0.01, scene, false); m.rotation.y = lado * f.lado < 0 ? 0 : Math.PI; }
    for (const x of [-3.6, 3.6]) mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.3, 12), liso(0xf0ece4, { roughness: 0.5 }), x, 1.55, z).scale.y = 0.72;
  });
  // varais de lâmpadas (acendem à noite)
  const NB = 0, bulbos = [];
  const bulboG = new THREE.SphereGeometry(0.07, 10, 8), cores = [0xffd8a0, 0xffb8d8, 0xd8c8ff, 0xfff0c0];
  const varal = (a, b, n, sag) => { for (let i = 0; i <= n; i++) { const u = i / n; const p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u)]; const m = new THREE.Mesh(bulboG, new THREE.MeshBasicMaterial({ color: cores[i % 4], toneMapped: false })); m.position.set(...p); scene.add(m); const gl = brilho(cores[i % 4], 0.5, p[0], p[1], p[2], 0.5); bulbos.push({ m, gl, c: new THREE.Color(cores[i % 4]) }); } };
  for (const s of [-1, 1]) { const zz = s * 14.6; for (const x of [-9, -4.2, 4.2, 9]) mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), liso(0x8a7a6a), x, 2.1, zz); varal([-9, 4.1, zz], [-4.2, 4.1, zz], 8, 0.5); varal([-4.2, 4.1, zz], [4.2, 4.1, zz], 14, 0.9); varal([4.2, 4.1, zz], [9, 4.1, zz], 8, 0.5);
    for (const x of [-9.6, 9.6]) { mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), liso(0x8a7a6a), x, 2.1, s * 4.6); varal([x, 4.1, s * 4.6], [x * 0.94, 4.1, zz], 12, 0.6); } }
  const luzCamp = FANDOMS.map((f) => { const pl = new THREE.PointLight(f.ls, 0, 26, 1.3); pl.position.set(0, 5, f.lado * 9); scene.add(pl); return pl; });

  // ------------------------------------------------------------ portal
  const [PXo, PYo, PZo] = L.PORTAL;
  const portal = new THREE.Group(); portal.position.set(PXo, PYo, PZo); scene.add(portal);
  const anelM = new THREE.MeshPhysicalMaterial({ color: 0xe8e0f4, metalness: 0.5, roughness: 0.25, clearcoat: 0.8, emissive: 0xc070ff, emissiveIntensity: 0.6 });
  mesh(new THREE.TorusGeometry(2.2, 0.2, 24, 120), anelM, 0, 0, 0, portal);
  const anel2 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.06, 10, 120), new THREE.MeshBasicMaterial({ color: 0xffa8e0, toneMapped: false })); anel2.position.z = 0.16; portal.add(anel2);
  const anel3 = anel2.clone(); anel3.position.z = -0.16; portal.add(anel3);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const m = mesh(caixaR(0.32, 0.18, 0.5, 0.06, 2), liso(0xf4f0fa, { metalness: 0.4, roughness: 0.3 }), Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0, portal); m.rotation.z = a; }
  mesh(caixaR(2.2, 0.36, 1.3, 0.1, 3), liso(0xd8d0e4, { roughness: 0.5 }), 0, -PYo + 0.18, 0, portal);
  const discoM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { tt: { value: 0 }, forca: { value: 1 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy / 2.1; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float tt; uniform float forca; varying vec2 vP;
      void main(){ float r = length(vP); if (r > 1.0) discard; float a = atan(vP.y, vP.x) + 3.2 * r - tt * 2.4;
        float s = 0.5 + 0.5 * sin(a * 4.0); float s2 = 0.5 + 0.5 * sin(a * 9.0 + r * 12.0 - tt * 3.0);
        vec3 c = mix(vec3(0.62, 0.38, 1.0), vec3(1.0, 0.38, 0.72), s); c = mix(c, vec3(1.0, 0.95, 1.0), pow(s2, 6.0) * 0.6);
        float al = forca * (0.35 + 0.5 * s) * smoothstep(1.0, 0.75, r) * (0.55 + 0.45 * smoothstep(0.0, 0.5, r)) + forca * 0.8 * smoothstep(0.35, 0.0, r);
        gl_FragColor = vec4(c * al, al); }` });
  const disco = new THREE.Mesh(new THREE.CircleGeometry(2.1, 64), discoM); portal.add(disco);
  const portalLuz = new THREE.PointLight(0xd080ff, 40, 18, 1.4); portalLuz.position.set(0, PYo, 0); scene.add(portalLuz);
  const portalGlow = brilho(0xd890ff, 9, 0, PYo, 0, 0.3);
  const NFa = 90, faPos = new Float32Array(NFa * 3), faGeo = new THREE.BufferGeometry(); faGeo.setAttribute('position', new THREE.BufferAttribute(faPos, 3));
  const faiscaM = new THREE.PointsMaterial({ map: DOT, color: 0xffd8ff, size: 0.2, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const faiscas = new THREE.Points(faGeo, faiscaM); faiscas.frustumCulled = false; scene.add(faiscas);

  // ------------------------------------------------------------ palco com telão vertical
  const palco = new THREE.Group(); palco.position.set(0, 0, PALCO_Z); scene.add(palco);
  mesh(caixaR(13, 1.2, 6.5, 0.12, 3), liso(0x3a3450, { roughness: 0.45, metalness: 0.2 }), 0, 0.6, 0, palco);
  const ledFrente = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.08, 0.05), new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false })); ledFrente.position.set(0, 1.15, 3.27); palco.add(ledFrente);
  const TELA = canvasTex(512, 580, null);
  mesh(caixaR(8.4, 9.4, 0.5, 0.2, 4), liso(0x1a1826, { metalness: 0.4, roughness: 0.4 }), 0, 7.4, -2.2, palco);
  const tela = mesh(new THREE.PlaneGeometry(7.6, 8.6), new THREE.MeshBasicMaterial({ map: TELA, toneMapped: false }), 0, 7.4, -1.93, palco, false);
  const trel = liso(0x9a96b0, { metalness: 0.6, roughness: 0.35 });
  for (const x of [-6.2, 6.2]) { mesh(caixaR(0.35, 12.6, 0.35, 0.06, 2), trel, x, 6.3, 0.5, palco); for (let k = 0; k < 3; k++) mesh(caixaR(1.4, 1.8, 1.1, 0.1, 2), liso(0x24222e, { roughness: 0.5 }), x * 0.88, 2.1 + k * 1.85, 1.6, palco); }
  mesh(caixaR(12.8, 0.4, 0.4, 0.06, 2), trel, 0, 12.5, 0.5, palco);
  const coneG = new THREE.ConeGeometry(1.6, 9, 32, 1, true); coneG.translate(0, -4.5, 0);
  const feixes = []; for (let k = 0; k < 6; k++) { const x = -5 + k * 2; const m = new THREE.Mesh(coneG, new THREE.MeshBasicMaterial({ color: k % 2 ? 0xff7ab4 : 0xb07aff, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, 12.3, 0.8); palco.add(m); feixes.push(m); brilho(k % 2 ? 0xff7ab4 : 0xb07aff, 0.8, x, 12.25, 0.8, 0.8, palco); }
  const telaLuz = new THREE.PointLight(0xc8a8ff, 18, 26, 1.5); telaLuz.position.set(0, 7.4, PALCO_Z + 3); scene.add(telaLuz);

  // ------------------------------------------------------------ nuvens fofas (tingidas pelo período)
  const nuvemM = liso(0xffffff, { roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.15 });
  const nuvens = []; for (let k = 0; k < 9; k++) { const g = new THREE.Group(); const a = -Math.PI * 0.55 + k / 8 * Math.PI * 1.1; g.position.set(Math.sin(a) * 85, 22 + 8 * hash(k), -Math.cos(a) * 85); scene.add(g); for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), nuvemM); m.position.set((j - 2) * 2.4, (j % 2) * 1.2 - Math.abs(j - 2) * 0.6, hash(k * 5 + j) * 1.5); m.scale.setScalar(2.6 - Math.abs(j - 2) * 0.5); g.add(m); } g.scale.set(1.4, 1, 1); nuvens.push(g); }

  // ------------------------------------------------------------ torcidas instanciadas
  const pessoas = [];
  const longe = (x, z) => { for (const [tx, tz] of TENDAS) if (Math.hypot(x - tx, z - tz) < 2.0) return false;
    if (Math.hypot(x - FA_A[0], z - FA_A[2]) < 1.1 || Math.hypot(x - FA_B[0], z + FA_B[2]) < 1.1) return false;
    if (x > 1.4 && x < 4.2 && z > 6.9 && z < 11) return false; if (x > -3.2 && x < -0.6 && z > 4.6 && z < 8.1) return false; return true; };
  FANDOMS.forEach((f, fi) => { let n = 0; for (let iz = 0; iz < 12; iz++) for (let ix = 0; ix < 22; ix++) { const x = -9 + ix * 0.86 + (hash(ix * 13 + iz * 7 + fi) - 0.5) * 0.4, zz = 4.8 + iz * 0.84 + (hash(ix * 5 + iz * 11 + fi * 3) - 0.5) * 0.4;
    if (!longe(x, zz) || Math.abs(x) > 9.2 - (zz > 12 ? 1.5 : 0)) continue; const z = f.lado * zz; const id = pessoas.length;
    const lx = (fi === 0 ? 1 : -1) * (0.15 + 1.35 * hash(id * 3.3));
    pessoas.push({ x, z, fi, lado: f.lado, ph: hash(id * 1.7) * 6.28, atraso: 1.15 * (zz - 4.8) / 9.2 + 0.18 * hash(id * 2.9), lx, alt: 0.94 + 0.12 * hash(id * 4.1), n: n++ }); } });
  const NP = pessoas.length;
  const corpoG = new THREE.CapsuleGeometry(0.2, 0.86, 4, 14); corpoG.translate(0, 0.63, 0);
  const cabecaG = new THREE.SphereGeometry(0.15, 16, 12); cabecaG.translate(0, 1.42, 0);
  const cabeloG = new THREE.SphereGeometry(0.162, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55); cabeloG.translate(0, 1.44, -0.012);
  const bracoG = new THREE.CapsuleGeometry(0.052, 0.46, 3, 8); bracoG.translate(0, -0.27, 0);
  const corpoI = new THREE.InstancedMesh(corpoG, liso(0xffffff, { roughness: 0.75 }), NP), cabecaI = new THREE.InstancedMesh(cabecaG, liso(0xffffff, { roughness: 0.6 }), NP);
  const cabeloI = new THREE.InstancedMesh(cabeloG, liso(0xffffff, { roughness: 0.55 }), NP), bracoI = new THREE.InstancedMesh(bracoG, liso(0xffffff, { roughness: 0.6 }), NP * 2);
  [corpoI, cabecaI, cabeloI, bracoI].forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  const c = new THREE.Color();
  pessoas.forEach((p, i) => { const f = FANDOMS[p.fi]; const r = hash(i + 0.3); corpoI.setColorAt(i, c.setHex(r < 0.55 ? f.cor : r < 0.85 ? f.cor2 : 0xf4f0ec).lerp(new THREE.Color(0xffffff), 0.06)); const pele = PELES[Math.floor(hash(i * 1.7) * PELES.length)];
    cabecaI.setColorAt(i, c.setHex(pele)); cabeloI.setColorAt(i, c.setHex(CABELOS[Math.floor(hash(i * 2.3) * CABELOS.length)])); bracoI.setColorAt(i * 2, c.setHex(pele)); bracoI.setColorAt(i * 2 + 1, c.setHex(pele)); });
  const lsPos = new Float32Array(NP * 3), lsCor = new Float32Array(NP * 3), lsGeo = new THREE.BufferGeometry();
  lsGeo.setAttribute('position', new THREE.BufferAttribute(lsPos, 3)); lsGeo.setAttribute('color', new THREE.BufferAttribute(lsCor, 3));
  const lsMat = new THREE.PointsMaterial({ map: DOT, size: 0.42, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const lsPts = new THREE.Points(lsGeo, lsMat); lsPts.frustumCulled = false; scene.add(lsPts);
  const lsCab = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NP); lsCab.frustumCulled = false; scene.add(lsCab);
  const foPos = new Float32Array(NP * 3), foGeo = new THREE.BufferGeometry(); foGeo.setAttribute('position', new THREE.BufferAttribute(foPos, 3));
  const foMat = new THREE.PointsMaterial({ map: DOT, color: 0xbfe4ff, size: 0.22, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const foPts = new THREE.Points(foGeo, foMat); foPts.frustumCulled = false; scene.add(foPts);
  const dm = new THREE.Object3D(); dm.rotation.order = 'YXZ';
  const corLS = [new THREE.Color(FANDOMS[0].ls), new THREE.Color(FANDOMS[1].ls)];

  // ------------------------------------------------------------ robô, fãs em destaque, bastões e celulares
  const R = criarRobo(THREE, caixaR); scene.add(R.root);
  const A = fabricaAtleta(THREE);
  const faA = A({ casual: true, camisa: FANDOMS[0].cor, camisa2: 0xffffff, estampa: 'ARMY', calcao: 0x4a5a8a, meiao: 0xffffff, meiaBaixa: true, chuteira: 0xfaf6f2, num: '', estilo: 'franja', cabelo: 0x2a1a14, pele: PELES[3] });
  const faB = A({ casual: true, camisa: 0x24222a, camisa2: 0xff7ab4, estampa: 'BLINK', calcao: 0xf4eef8, meiao: 0xffffff, meiaBaixa: true, chuteira: 0xfaf6f2, num: '', estilo: 'longo', cabelo: 0x16141a, pele: PELES[4] });
  scene.add(faA.root, faB.root);
  const bastaoRoxo = () => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.26, 14), liso(0x2e2c36, { roughness: 0.4 }), 0, 0.11, 0, g); mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 18), liso(0xe8e4f0, { metalness: 0.5 }), 0, 0.245, 0, g).rotation.x = Math.PI / 2;
    const b = mesh(new THREE.SphereGeometry(0.085, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xb890ff, emissive: FANDOMS[0].ls, emissiveIntensity: 1.6, roughness: 0.15, transmission: 0, clearcoat: 1 }), 0, 0.33, 0, g, false); const gl = brilho(FANDOMS[0].ls, 0.6, 0, 0.33, 0, 0.6, g); scene.add(g); return { g, gl, b }; };
  const bastaoRosa = () => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.28, 14), liso(0x2a2830, { roughness: 0.4 }), 0, 0.12, 0, g);
    const cab = mesh(caixaR(0.2, 0.12, 0.12, 0.05, 3), new THREE.MeshPhysicalMaterial({ color: 0xff8cc4, emissive: FANDOMS[1].ls, emissiveIntensity: 1.6, roughness: 0.15, clearcoat: 1 }), 0, 0.32, 0, g, false);
    for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 20), liso(0x2a2830), s * 0.105, 0.32, 0, g).rotation.z = Math.PI / 2;
    const gl = brilho(FANDOMS[1].ls, 0.6, 0, 0.32, 0, 0.6, g); scene.add(g); return { g, gl, b: cab }; };
  const lsA = bastaoRosa(), lsB = bastaoRoxo();   // cada um com o bastão do OUTRO fandom
  const celular = () => { const g = new THREE.Group(); mesh(caixaR(0.075, 0.15, 0.012, 0.012, 2), liso(0x1a1a20, { roughness: 0.3 }), 0, 0, 0, g); const tl = mesh(new THREE.PlaneGeometry(0.066, 0.135), new THREE.MeshBasicMaterial({ color: 0xbfe4ff, toneMapped: false }), 0, 0, 0.007, g, false); scene.add(g); return { g, tl }; };
  const celA = celular(), celB = celular(), celR = celular();
  const UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3();

  // ------------------------------------------------------------ símbolos flutuantes (? ♪ ♡) e partículas
  const simTex = {}; for (const [k, ch, cor] of [['q', '?', '#ffd23f'], ['n', '♪', '#ffffff'], ['h', '♥', '#ff7ab4'], ['hv', '♥', '#b07aff']]) simTex[k] = canvasTex(128, 128, (g) => { g.font = `900 110px ${k === 'q' ? F : 'DejaVu Sans, sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = 'rgba(20,10,30,0.85)'; g.strokeText(ch, 64, 70); g.fillStyle = cor; g.fillText(ch, 64, 70); });
  const simbolos = Array.from({ length: 48 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: simTex.q, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return s; });
  const NPa = 220, paPos = new Float32Array(NPa * 3), paGeo = new THREE.BufferGeometry(); paGeo.setAttribute('position', new THREE.BufferAttribute(paPos, 3));
  const paMat = new THREE.PointsMaterial({ map: DOT, color: 0xfff0a0, size: 0.12, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const particulas = new THREE.Points(paGeo, paMat); particulas.frustumCulled = false; scene.add(particulas);

  // ------------------------------------------------------------ telão
  let telaKey = '';
  function desenhaTela(t, nome) {
    const fase = t < 25 ? 'troca' : t < 45 ? 'voto' : 'noite'; const [va, vb] = L.votos(t);
    const key = `${fase}|${Math.round(va * 10)}|${Math.round(vb * 10)}|${Math.floor(t * 4) % 2}|${t > L.EV.empate}|${t > L.EV.pane}`; if (key === telaKey) return; telaKey = key;
    const g = TELA.userData.g, w = 512, h = 580;
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2a1a48'); bg.addColorStop(1, '#120c22'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; for (let x = 0; x < w; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (fase === 'troca') {
      g.fillStyle = '#ffd23f'; g.font = `900 52px ${F}`; g.fillText('TROCA DE FANDOM', w / 2, 70); g.fillStyle = '#fff'; g.font = `900 40px ${F}`; g.fillText('24 HORAS', w / 2, 122);
      g.fillStyle = hex(FANDOMS[0].ls); g.font = `900 90px ${F}`; g.fillText('ARMY', w / 2, 250); g.fillStyle = '#fff'; g.font = `900 80px DejaVu Sans, sans-serif`; g.fillText('⇅', w / 2, 340); g.fillStyle = hex(FANDOMS[1].ls); g.font = `900 90px ${F}`; g.fillText('BLINK', w / 2, 430);
    } else if (fase === 'voto') {
      g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(80, 52, 11, 0, 7); g.globalAlpha = Math.floor(t * 4) % 2 ? 1 : 0.35; g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = `900 46px ${F}`; g.fillText('VOTAÇÃO AO VIVO', w / 2 + 16, 54);
      [[va, 0, 150], [vb, 1, 362]].forEach(([v, k, x]) => { const f = FANDOMS[k], bh = 330, y0 = 500; g.fillStyle = 'rgba(255,255,255,0.08)'; rr(g, x - 70, y0 - bh, 140, bh, 14); g.fill(); const hh = bh * v / 60; if (hh > 4) { const gr = g.createLinearGradient(0, y0 - hh, 0, y0); gr.addColorStop(0, hex(f.ls)); gr.addColorStop(1, hex(f.cor)); g.fillStyle = gr; rr(g, x - 70, y0 - hh, 140, hh, 14); g.fill(); }
        g.fillStyle = '#fff'; g.font = `900 54px ${F}`; g.fillText(`${v.toFixed(1).replace('.', ',')}%`, x, y0 - hh - 40); g.fillStyle = hex(f.ls); g.font = `900 46px ${F}`; g.fillText(f.nome, x, 545); });
      if (t > L.EV.empate && Math.floor(t * 4) % 2) { g.fillStyle = 'rgba(10,6,20,0.7)'; g.fillRect(0, 210, w, 120); g.fillStyle = '#ffd23f'; g.font = `900 110px ${F}`; g.fillText('EMPATE!', w / 2, 272); }
      if (t > L.EV.pane) { g.fillStyle = 'rgba(10,6,20,0.85)'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.font = `900 260px ${F}`; g.fillText('???', w / 2, 290); }
    } else {
      g.fillStyle = hex(FANDOMS[0].ls); g.font = `900 100px ${F}`; g.fillText('ARMY', w / 2, 150); g.fillStyle = '#ff7ab4'; g.font = `900 150px DejaVu Sans, sans-serif`; g.fillText('♥', w / 2, 300 + 8 * Math.sin(t * 6)); g.fillStyle = hex(FANDOMS[1].ls); g.font = `900 100px ${F}`; g.fillText('BLINK', w / 2, 450);
    }
    TELA.needsUpdate = true;
  }

  // posição de cada pessoa ao longo do dia
  function lugar(p, t, out) {
    const u = L.trocaU(t, p.atraso);
    if (u <= 0) { out.x = p.x; out.z = p.z; out.anda = 0; out.cruzou = false; }
    else if (u >= 1) { out.x = p.x; out.z = -p.z; out.anda = 0; out.cruzou = true; }
    else { const zIn = p.lado * 0.3; if (u < 0.5) { const q = u * 2; out.x = lerp(p.x, p.lx, q); out.z = lerp(p.z, zIn, q); out.cruzou = false; } else { const q = (u - 0.5) * 2; out.x = lerp(p.lx, p.x, q); out.z = lerp(-zIn, -p.z, q); out.cruzou = true; } out.anda = 1; }
    const j = L.junta(t) * (t > 30 ? 1 : 0); if (j > 0) { const az = Math.abs(out.z), s = Math.sign(out.z); out.z = lerp(out.z, s * (2.6 + (az - 4.8) * 0.55), j); const ax = Math.abs(out.x); out.x = lerp(out.x, Math.sign(out.x || 1) * (ax < 2.2 ? 1.7 + ax * 0.6 : ax * 0.9), j); }
    return out;
  }
  const tmp = { x: 0, z: 0, anda: 0, cruzou: false };
  const braco = (i, sx, sy, sz, ang, th, ph, side) => { dm.position.set(sx, sy, sz); dm.rotation.set(ph, ang, side * th); dm.scale.set(1, 1, 1); dm.updateMatrix(); bracoI.setMatrixAt(i, dm.matrix);
    const lx = side * Math.sin(th) * 0.6, ly0 = -Math.cos(th) * 0.6; const ly = ly0 * Math.cos(ph), lz = ly0 * Math.sin(ph); return [sx + lx * Math.cos(ang) + lz * Math.sin(ang), sy + ly, sz - lx * Math.sin(ang) + lz * Math.cos(ang)]; };

  function renderFrame(t) {
    const S = L.shot(t), { nome, cam } = S, per = PERIODO(t);
    desenhaTela(t, nome);
    // ---- período do dia: céu, luzes, neblina, ambiente
    setCeu(per); const P = PAL[per]; scene.environment = envs[per]; scene.fog.color.setHex(P.fog); scene.fog.density = P.dens * (nome === 'gancho' || nome === 'volta' || nome === 'enquete' || nome === 'danca' ? 0.6 : 1);
    const noite = per === 'noite';
    if (per === 'manha') { sol.color.setHex(0xffc890); sol.intensity = 2.7; hemi.color.setHex(0xffe0d4); hemi.groundColor.setHex(0x5a7a50); hemi.intensity = 0.55; preench.color.setHex(0xffd8e8); preench.intensity = 0.35; ceuM.uniforms.solDir.value.set(0.75, 0.22, -0.62).normalize(); }
    else if (per === 'tarde') { sol.color.setHex(0xfff2e2); sol.intensity = 2.9; hemi.color.setHex(0xd8ecff); hemi.groundColor.setHex(0x6a8a50); hemi.intensity = 0.6; preench.color.setHex(0xd8e8ff); preench.intensity = 0.35; ceuM.uniforms.solDir.value.set(0.45, 0.62, -0.64).normalize(); }
    else { sol.color.setHex(0xa8b8ff); sol.intensity = 0.75; hemi.color.setHex(0x9a90ff); hemi.groundColor.setHex(0x2a2040); hemi.intensity = 0.4; preench.color.setHex(0xd8c8ff); preench.intensity = 0.4; ceuM.uniforms.solDir.value.set(-0.5, 0.6, -0.6).normalize(); }
    nuvemM.color.setHex(noite ? 0x5a5280 : per === 'manha' ? 0xffe4dc : 0xffffff); nuvemM.emissive.setHex(noite ? 0x2a2448 : per === 'manha' ? 0xffb8a0 : 0xffffff); nuvemM.emissiveIntensity = noite ? 0.25 : 0.18;
    nuvens.forEach((g, k) => (g.position.x += 0 * k));
    bulbos.forEach(({ m, gl, c: cc }) => { m.material.color.copy(cc).multiplyScalar(noite ? 1.6 : 0.55); gl.material.opacity = noite ? 0.55 : 0; });
    luzCamp.forEach((pl, k) => (pl.intensity = noite ? 22 : 0));
    // ---- portal
    const forca = Math.max(1 - 0.85 * smooth(4.5, 7.8, t), 0.15 + 0.85 * smooth(56.5, 60.8, t)) * (per === 'noite' ? 1 : 0.6);
    discoM.uniforms.tt.value = t; discoM.uniforms.forca.value = forca; anelM.emissiveIntensity = 0.25 + 1.4 * forca; anelM.emissive.setHSL(0.8 + 0.08 * Math.sin(t * 2), 0.9, 0.55);
    anel2.material.color.setHSL(0.86 + 0.06 * Math.sin(t * 3), 1, 0.7 * forca + 0.2); anel3.material.color.copy(anel2.material.color);
    portalLuz.intensity = 55 * forca; portalLuz.color.setHSL(0.82 + 0.06 * Math.sin(t * 2.2), 0.8, 0.6); portalGlow.material.opacity = 0.35 * forca; portal.rotation.z = 0;
    for (let i = 0; i < NFa; i++) { const a = hash(i) * 6.28 + t * (0.8 + hash(i + 2)) * (i % 2 ? 1 : -1), r = 2.2 + 0.5 * Math.sin(t * 2 + i) * hash(i + 4); faPos[i * 3] = Math.cos(a) * r; faPos[i * 3 + 1] = PYo + Math.sin(a) * r; faPos[i * 3 + 2] = (hash(i + 7) - 0.5) * 1.4 * (1 + forca); }
    faGeo.attributes.position.needsUpdate = true; faiscaM.opacity = 0.9 * forca;
    feixes.forEach((m, k) => { m.rotation.z = 0.35 * Math.sin(t * 0.9 + k * 1.3); m.rotation.x = 0.25 * Math.sin(t * 0.7 + k); m.material.opacity = (noite ? 0.07 : 0.025) + 0.03 * Math.sin(t * 3 + k); });
    telaLuz.intensity = noite ? 22 : 6; ledFrente.material.color.setHSL((t * 0.08) % 1, 0.7, 0.65);
    // ---- torcidas
    const fase = nome;
    for (let i = 0; i < NP; i++) {
      const p = pessoas[i]; lugar(p, t, tmp); const x = tmp.x, z = tmp.z, ph = p.ph;
      let ang = Math.atan2(-x, -z), y = 0, thL = 0.14, thR = 0.14, phL = 0, phR = 0, sw = 0, lsUp = 0;
      if (tmp.anda) { const u = L.trocaU(t, p.atraso); const dz = u < 0.5 ? -p.lado : -p.lado, dx = 0; ang = Math.atan2(dx, dz); y = 0.12 * Math.abs(Math.sin(t * 13 + ph)); phL = 0.7 * Math.sin(t * 13 + ph); phR = -phL; thR = 0.3; }
      else if (t < 8) { y = 0.02 * Math.sin(t * 2 + ph); thR = 0.25; phR = -1.9 - 0.25 * Math.sin(t * 3 + ph); lsUp = 1; if (t < L.EV.troca + p.atraso) { phR = -2.3; } }
      else if (t < 16.8) { const acorda = smooth(8.2 + 3.5 * hash(i * 1.3), 9.4 + 3.5 * hash(i * 1.3), t); thL = thR = 0.14 + 2.5 * acorda * (1 - smooth(10.5 + 3 * hash(i), 12 + 3 * hash(i), t)); y = 0.02 * acorda; if (acorda > 0.99 && t > 12) { thR = 0.25; phR = -1.2; lsUp = 1; } }
      else if (t < 25) { const pulo = Math.abs(Math.sin(t * 6.5 + ph)); y = 0.16 * pulo; thR = 2.2 + 0.5 * Math.sin(t * 6.5 + ph); thL = hash(i) < 0.5 ? 0.4 + 1.6 * Math.abs(Math.sin(t * 3.3 + ph)) : 0.2; lsUp = 1; }
      else if (t < 45) { ang = Math.atan2(0 - x, PALCO_Z - z); y = 0.015 * Math.sin(t * 2 + ph);
        if (t >= L.EV.votos && t < L.EV.empate + 1) { thR = 0.22; phR = -1.45; } else if (t >= L.EV.empate + 1 && t < 39) { thL = thR = 2.9; phL = phR = -0.35; y = 0.05 * Math.abs(Math.sin(t * 5 + ph)); } else { thR = 0.4 + 2.0 * (hash(i + 3) < 0.4 ? Math.abs(Math.sin(t * 2.5 + ph)) : 0); } }
      else { const bate = t * 2 * Math.PI * 1.0 + (p.fi ? Math.PI : 0) + p.x * 0.15; const pulo = Math.abs(Math.sin(bate)); y = 0.14 * pulo; thL = thR = 2.3 + 0.45 * Math.sin(bate); ang = Math.atan2(-x, -z) + 0.25 * Math.sin(bate * 0.5); lsUp = 1; }
      const s = p.alt; dm.position.set(x, y, z); dm.rotation.set(0, ang, 0.03 * Math.sin(t * 2 + ph)); dm.scale.set(s, s, s * 0.9); dm.updateMatrix(); corpoI.setMatrixAt(i, dm.matrix); cabecaI.setMatrixAt(i, dm.matrix); cabeloI.setMatrixAt(i, dm.matrix);
      const ca = Math.cos(ang), sa = Math.sin(ang), shY = y + 1.18 * s;
      braco(i * 2, x - 0.25 * s * ca, shY, z + 0.25 * s * sa, ang, thL, phL, -1);
      const mao = braco(i * 2 + 1, x + 0.25 * s * ca, shY, z - 0.25 * s * sa, ang, thR, phR, 1);
      const cor = corLS[(p.fi + (tmp.cruzou ? 1 : 0)) % 2];
      lsCor[i * 3] = cor.r; lsCor[i * 3 + 1] = cor.g; lsCor[i * 3 + 2] = cor.b;
      lsPos[i * 3] = mao[0]; lsPos[i * 3 + 1] = mao[1] + 0.16; lsPos[i * 3 + 2] = mao[2];
      dm.position.set(mao[0], mao[1] + 0.16, mao[2]); dm.rotation.set(0, 0, 0); dm.scale.setScalar(noite || lsUp ? 1 : 0.8); dm.updateMatrix(); lsCab.setMatrixAt(i, dm.matrix); lsCab.setColorAt(i, cor);
      foPos[i * 3] = mao[0]; foPos[i * 3 + 1] = mao[1] + 0.08; foPos[i * 3 + 2] = mao[2];
    }
    [corpoI, cabecaI, cabeloI, bracoI, lsCab].forEach((m) => (m.instanceMatrix.needsUpdate = true)); lsCab.instanceColor.needsUpdate = true;
    lsGeo.attributes.position.needsUpdate = true; lsGeo.attributes.color.needsUpdate = true; foGeo.attributes.position.needsUpdate = true;
    lsMat.size = noite ? 0.55 : 0.22; lsMat.opacity = noite ? 0.95 : 0.35; foMat.opacity = t >= L.EV.votos && t < L.EV.empate + 1 ? 0.9 : 0;
    // ---- robô
    R.root.position.set(...ROBO); R.root.rotation.set(0, -0.45, 0); R.placa.rotation.set(0, 0, 0); R.olhoMat.color.setHex(0x8fe8ff);
    celR.g.visible = false;
    if (nome === 'gancho' || nome === 'volta' || nome === 'enquete') { R.root.rotation.y = -0.9; R.pose({ aLz: 1.5, aLx: -0.4, eL: 0.2, aRz: 0.3, headY: -0.5, head: -0.1 }); }
    else if (nome === 'apresenta') R.pose({ aLz: 1.3 + 0.2 * Math.sin(t * 3), aLx: -0.5, eL: 0.3, aRx: -1.0, aRz: 0.25, eR: 1.2, headY: 0.15 * Math.sin(t * 1.5), y: -0.01 * Math.abs(Math.sin(t * 5)) });
    else if (nome === 'confusao') { const q = Math.sin(t * 2.2); R.pose({ aLx: -2.7, aRx: -2.7, aLz: 0.55, aRz: 0.55, eL: 2.1, eR: 2.1, head: 0.1, headZ: 0.25 * q, torsoY: 0.2 * q }); R.root.rotation.y = -0.2; }
    else if (t >= 25 && t < 39) { R.root.rotation.y = Math.PI - 0.3; R.pose({ aRx: -1.3, eR: 1.4, aRz: 0.2, head: 0.25, headY: 0.3 * Math.sin(t * 1.2) }); celR.g.visible = true; }
    else if (nome === 'placa') { const pn = L.pane(t); R.root.rotation.y = -0.2 + 0.05 * Math.sin(t * 9) * pn; R.pose({ aLx: -2.6, aRx: -2.6, aLz: 0.6, aRz: 0.6, eL: 2.0, eR: 2.0, head: -0.1 + 0.08 * Math.sin(t * 7), headZ: 0.18 * Math.sin(t * 5) * pn, y: -0.02 * pn });
      R.placa.rotation.y = pn * (t - L.EV.pane) * (14 - 4 * smooth(42, 44.5, t)); R.olhoMat.color.setHSL((t * 1.5) % 1, 0.9, 0.65); }
    else if (t >= 45) { const b = t * 2 * Math.PI; R.root.position.set(ROBO[0] + 0.6, 0, ROBO[2] + 0.8); R.root.rotation.y = -0.3; R.pose({ aLz: 2.3 + 0.4 * Math.sin(b), aRz: 2.3 + 0.4 * Math.sin(b + Math.PI), eL: 0.3, eR: 0.3, y: -0.04 * Math.abs(Math.sin(b)), headZ: 0.12 * Math.sin(b * 0.5), torsoY: 0.2 * Math.sin(b * 0.5) }); }
    else R.pose({ aLz: 0.2, aRz: 0.2, headY: 0.3 * Math.sin(t * 0.8) });
    if (celR.g.visible) { R.root.updateMatrixWorld(true); R.maoR.getWorldPosition(celR.g.position); celR.g.position.y -= 0.24; celR.g.rotation.set(-0.6, R.root.rotation.y, 0); }
    // ---- fãs em destaque
    const vis = t >= 3.6; faA.root.visible = faB.root.visible = vis; lsA.g.visible = lsB.g.visible = vis; celA.g.visible = celB.g.visible = false;
    if (vis) {
      const noiteF = t >= 45; const bA = noiteF ? [0.5, 0, 3.6] : FA_A, bB = noiteF ? [-0.5, 0, 3.6] : FA_B;
      faA.root.position.set(...bA); faB.root.position.set(...bB); faA.root.rotation.set(0, noiteF ? 0.25 : 0.3, 0); faB.root.rotation.set(0, noiteF ? -0.25 : -0.3, 0);
      const olhaBastao = (k, ph) => ({ aRx: -1.0, aRz: 0.15, eR: 1.15, aLz: 0.16, head: 0.28, headZ: 0.2 * Math.sin(t * 1.3 + ph), headY: 0.12 * Math.sin(t * 0.9 + ph), torso: 0.05 });
      let pA, pB;
      if (t < 8) { pA = { ...parado(t, 1), aRz: -2.4 }; pB = { ...parado(t, 2), aRz: -2.4 }; }
      else if (t < 12.4) { const q = smooth(9.0, 10.5, t) * (1 - smooth(11.2, 12.2, t)); pA = { ...parado(t, 1), aLz: 0.16 + 2.6 * q, aRz: -0.16 - 2.6 * q, head: -0.3 * q, torso: -0.08 * q }; pB = pA; }
      else if (t < 16.8) { pA = olhaBastao(0, 0); pB = olhaBastao(1, 2); }
      else if (t < 25) { pA = { ...comemora(t * 1.1, 1), aRz: -2.5 + 0.3 * Math.sin(t * 6.5), headZ: 0.2 * Math.sin(t * 2) }; pB = { ...comemora(t * 1.1, 3), aRz: -2.5 }; }
      else if (t < 34) { const q = Math.sin(t * 1.6); pA = { aRx: -0.85, eR: 1.45, aRz: 0.32, aLx: -0.85, eL: 1.45, aLz: -0.32, head: 0.4, headY: 0.18 * q, headZ: 0.1 * q, torso: 0.06 }; pB = { ...pA, headY: -0.18 * q }; celA.g.visible = celB.g.visible = true; }
      else if (t < 45) { pA = { ...parado(t, 1), aLz: 2.9, aRz: -2.9, aLx: -0.3, aRx: -0.3, eL: 2.0, eR: 2.0 }; pB = pA; }
      else { pA = danca(t, 0); pB = danca(t + 0.5, 3); }
      faA.pose(pA); faB.pose(pB); faA.root.updateMatrixWorld(true); faB.root.updateMatrixWorld(true);
      for (const [fa, ls, cel] of [[faA, lsA, celA], [faB, lsB, celB]]) {
        const naMao = !cel.g.visible; ls.g.visible = naMao; if (naMao) { fa.maoR.getWorldPosition(ls.g.position); ls.g.position.y -= 0.03; const dx = ls.g.position.x - fa.root.position.x, dz = ls.g.position.z - fa.root.position.z, dl = Math.hypot(dx, dz) || 1; ls.g.quaternion.setFromUnitVectors(UP, V.set(dx / dl * 0.5, 1, dz / dl * 0.5).normalize()); }
        else { fa.maoR.getWorldPosition(cel.g.position); const ml = new THREE.Vector3(); fa.maoL.getWorldPosition(ml); cel.g.position.lerp(ml, 0.5); cel.g.position.y += 0.04; cel.g.rotation.set(-0.95, fa.root.rotation.y + Math.PI, 0); cel.g.position.z += 0.03; }
        ls.gl.material.opacity = noite ? 0.75 : 0.3; ls.b.material.emissiveIntensity = noite ? 1.6 : 0.45;
      }
    }
    celA.tl.material.color.setHSL(0.58, 0.6, 0.75 + 0.1 * Math.sin(t * 4));
    // ---- símbolos ? ♪ ♡
    let si = 0; const sim = (tipo, x, y, z, s, op = 1) => { if (si >= simbolos.length) return; const sp = simbolos[si++]; sp.visible = true; sp.material.map = simTex[tipo]; sp.material.opacity = op; sp.position.set(x, y, z); sp.scale.setScalar(s); };
    simbolos.forEach((s) => (s.visible = false));
    if (nome === 'armyLS') sim('q', FA_A[0] + 0.05, 2.15 + 0.05 * Math.sin(t * 5), FA_A[2], 0.38 * smooth(12.5, 12.8, t));
    if (nome === 'blinkLS') sim('q', FA_B[0] - 0.05, 2.15 + 0.05 * Math.sin(t * 5), FA_B[2], 0.38 * smooth(14.7, 15.0, t));
    if (nome === 'acorda' && t > 11) sim('q', FA_A[0], 2.1, FA_A[2], 0.4);
    if (nome === 'canto' || nome === 'confusao') for (let k = 0; k < 22; k++) { const p = pessoas[Math.floor(hash(k * 7.7 + Math.floor((t + hash(k) * 1.5) / 1.5) * 3.1) * NP)]; lugar(p, t, tmp); const v = ((t + hash(k) * 1.5) % 1.5) / 1.5; sim(k % 3 ? 'n' : 'q', tmp.x, 2.0 + v * 1.2, tmp.z, 0.42 * Math.sin(v * Math.PI), 1); }
    if (nome === 'confusao') for (let k = 0; k < 3; k++) { const a = t * 2.2 + k * 2.09; sim('q', ROBO[0] + Math.cos(a) * 0.45, 2.15 + 0.08 * Math.sin(t * 4 + k), ROBO[2] + Math.sin(a) * 0.45, 0.3); }
    if (nome === 'placa') for (let k = 0; k < 4; k++) { const a = t * 3.2 + k * 1.57; sim('q', ROBO[0] + Math.cos(a) * 0.5, 2.2 + 0.1 * Math.sin(t * 5 + k), ROBO[2] + Math.sin(a) * 0.5, 0.26 * L.pane(t)); }
    if (t >= 45 && t < 60.6) for (let k = 0; k < (nome === 'respeito' ? 18 : 26); k++) { const v = ((t * 0.5 + hash(k * 3.3)) % 1); const x = nome === 'respeito' ? (hash(k) - 0.5) * 3.2 : (hash(k) - 0.5) * 14, z = nome === 'respeito' ? 3.4 + (hash(k + 5) - 0.5) * 1.5 : (hash(k + 5) - 0.5) * 16; sim(k % 4 === 3 ? 'n' : k % 2 ? 'h' : 'hv', x + 0.2 * Math.sin(t * 2 + k), 1.9 + v * 2.2, z, (nome === 'respeito' ? 0.32 : 0.6) * Math.sin(v * Math.PI)); }
    // ---- partículas: vaga-lumes (noite) / pólen (dia)
    for (let i = 0; i < NPa; i++) { const ph = hash(i) * 6.28; paPos[i * 3] = cam[1][0] + (hash(i + 1) - 0.5) * 22 + 0.6 * Math.sin(t * 0.4 + ph); paPos[i * 3 + 1] = 0.3 + ((hash(i + 2) * 6 + t * (0.08 + 0.06 * hash(i + 4))) % 6) + 0.3 * Math.sin(t * 1.3 + ph); paPos[i * 3 + 2] = cam[1][2] + (hash(i + 3) - 0.5) * 22 + 0.6 * Math.cos(t * 0.35 + ph); }
    paGeo.attributes.position.needsUpdate = true; paMat.color.setHex(noite ? 0xe8ff90 : 0xffffff); paMat.opacity = noite ? 0.6 + 0.3 * Math.sin(t * 3) : 0.45; paMat.size = noite ? 0.13 : 0.07;
    // ---- câmera, luz e pós
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const fx = clamp(cam[1][0], -14, 14), fz = clamp(cam[1][2], -18, 14), sd = ceuM.uniforms.solDir.value;
    sol.target.position.set(fx * 0.6, 0, fz * 0.6); sol.position.set(fx * 0.6 + sd.x * 40, sd.y * 40 + 4, fz * 0.6 + sd.z * 40);
    preench.target.position.copy(sol.target.position); preench.position.set(cam[0][0] + 4, cam[0][1] + 6, cam[0][2] + 6);
    ceu.position.copy(camera.position);
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    const fd = cam[3] || dist;
    pos.render(scene, camera, { foco: fd, faixa: cam[4] || Math.max(3, fd * 0.7), maxBlur: (cam[3] === 0 ? 0.01 : 7) * (W / 1080) * (dist < 12 ? 1.1 : 0.7), aoRaio: 0.45, aoForca: 0.5 });
    return { canvas: glCanvas, info: { nome, noite, per, flash: 0 } };
  }
  return { renderFrame };
}
