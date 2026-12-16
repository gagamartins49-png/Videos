// ============================================================================
//  Cena 3D do Short "E se você ficasse 7 dias sem dormir?" (Projeto E se? #029)
//  Estilo: low poly estilizado e polido — apartamento em corte (cozinha • sala • quarto) com móveis
//  arredondados e chanfrados, janela para a cidade, luz quente de abajur × luz azulada da madrugada,
//  sombras macias, partículas (vapor, poeira), oclusão de ambiente e profundidade de campo (pos.js).
//  Uma rua com faixa de pedestre e semáforo para a cena do trânsito. Robô cinza com placa laranja "?".
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { criarRobo } from './robo.js';
import { criarPos } from './pos.js';

const { clamp, smooth, lerp } = L;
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

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = Math.round(width * quality), H = Math.round(height * quality);
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  const pos = criarPos(THREE, renderer, W, H);
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.05, 200);
  const scene = new THREE.Scene();
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o });
  const pano = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 0.7, sheenRoughness: 0.6, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.4), ...o });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene, add = true) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };

  // ------------------------------------------------------------ céu (dia ↔ madrugada) + ambiente
  const ceuM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { dia: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float dia; varying vec3 vDir;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){ float y = clamp(vDir.y, -0.2, 1.0);
        vec3 hor = mix(vec3(0.36, 0.30, 0.55), vec3(1.0, 0.86, 0.74), dia), top = mix(vec3(0.06, 0.07, 0.20), vec3(0.55, 0.72, 0.96), dia);
        vec3 c = mix(hor, top, smoothstep(0.0, 0.7, y));
        vec3 q = floor(vDir * 200.0); c += (1.0 - dia) * vec3(0.9) * step(0.996, h(q)) * smoothstep(0.1, 0.4, y);
        gl_FragColor = vec4(c, 1.0); }` });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 24), ceuM); scene.add(ceu);
  scene.fog = new THREE.FogExp2(0x2a2848, 0.01);
  const envM = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { k: { value: 1 }, noite: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'uniform float k; uniform float noite; varying vec3 d; void main(){ vec3 c = mix(vec3(0.5,0.42,0.42), vec3(0.95,0.88,0.82), smoothstep(-0.4, 0.6, d.y)); c = mix(c, vec3(0.28,0.30,0.52) * smoothstep(-0.6, 0.8, d.y) + vec3(0.06), noite); gl_FragColor = vec4(c * k, 1.0); }' });
  const envCena = new THREE.Scene(); envCena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), envM));
  const pm = new THREE.PMREMGenerator(renderer); const envDia = pm.fromScene(envCena, 0.04).texture; envM.uniforms.k.value = 0.3; envM.uniforms.noite.value = 1; const envNoite = pm.fromScene(envCena, 0.04).texture; scene.environment = envDia;
  const hemi = new THREE.HemisphereLight(0xd8e0ff, 0x4a3a40, 0.35); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xffe2c0, 2.6); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 }); scene.add(sol, sol.target);
  const preench = new THREE.DirectionalLight(0xc8d8ff, 0.4); scene.add(preench, preench.target);

  // ------------------------------------------------------------ apartamento em corte
  const ap = new THREE.Group(); scene.add(ap);
  const piso = canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#d8b898', '#d0ae8c', '#dcc0a2', '#d4b494'][i % 4]; g.fillRect(0, i * 64, w, 62); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(((i * 197) % 400) + 40, i * 64, 3, 62); } }, [3, 1.5]);
  mesh(caixaR(12.4, 0.2, 5.8, 0.06, 3), liso(0xffffff, { map: piso, roughness: 0.55 }), 0, -0.1, -0.2, ap);
  const paredeTex = canvasTex(2048, 512, (g, w, h) => {
    const zonas = [['#cfe8dc', '#bfe0d0'], ['#e4dcf4', '#d8ccf0'], ['#d4e2f4', '#c4d6f0']];
    zonas.forEach(([a, b], k) => { const x0 = k * w / 3; g.fillStyle = a; g.fillRect(x0, 0, w / 3, h); g.fillStyle = b; for (let x = x0; x < x0 + w / 3; x += 40) g.fillRect(x, 0, 14, h); });
    g.fillStyle = '#ffffff'; g.fillRect(0, h - 26, w, 26); g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, h - 30, w, 4);
  });
  const fundoM = liso(0xffffff, { map: paredeTex, roughness: 0.85 });
  // parede do fundo com vão da janela do quarto (x 2.7..5.3, y 1.25..2.75)
  const WX0 = 2.7, WX1 = 5.3, WY0 = 1.25, WY1 = 2.75, HW = 3.2;
  const pedaco = (x0, x1, y0, y1) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setXY(i, ((uv.getX(i) * (x1 - x0) + x0) + 6) / 12, (uv.getY(i) * (y1 - y0) + y0) / HW); } return mesh(g, fundoM, (x0 + x1) / 2, (y0 + y1) / 2, -3.0, ap, false); };
  pedaco(-6, WX0, 0, HW); pedaco(WX1, 6, 0, HW); pedaco(WX0, WX1, 0, WY0); pedaco(WX0, WX1, WY1, HW);
  mesh(caixaR(12.4, 0.16, 0.3, 0.05, 2), liso(0xfaf6f0), 0, HW + 0.05, -3.0, ap);
  mesh(caixaR(0.25, HW + 0.1, 5.8, 0.06, 2), liso(0xdcece4, { roughness: 0.85 }), -6.1, HW / 2, -0.2, ap);
  // moldura da janela + cortinas + parapeito
  const molduraM = liso(0xfaf6f0, { roughness: 0.4 });
  mesh(caixaR(WX1 - WX0 + 0.2, 0.1, 0.2, 0.03, 2), molduraM, (WX0 + WX1) / 2, WY0, -2.95, ap); mesh(caixaR(WX1 - WX0 + 0.2, 0.1, 0.2, 0.03, 2), molduraM, (WX0 + WX1) / 2, WY1, -2.95, ap);
  for (const x of [WX0, WX1, (WX0 + WX1) / 2]) mesh(caixaR(0.08, WY1 - WY0, 0.12, 0.02, 2), molduraM, x, (WY0 + WY1) / 2, -2.97, ap);
  mesh(new THREE.PlaneGeometry(WX1 - WX0, WY1 - WY0), new THREE.MeshPhysicalMaterial({ color: 0xc8e0ff, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false }), (WX0 + WX1) / 2, (WY0 + WY1) / 2, -3.0, ap, false);
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(0.7, 2.2, 12, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 18)); g.computeVertexNormals(); mesh(g, pano(0xf4c8d0, { side: THREE.DoubleSide }), (s < 0 ? WX0 - 0.15 : WX1 + 0.15), 1.95, -2.85, ap); }
  mesh(new THREE.CylinderGeometry(0.02, 0.02, WX1 - WX0 + 1.4, 8), liso(0xc8a070, { metalness: 0.5 }), (WX0 + WX1) / 2, 3.0, -2.85, ap).rotation.z = Math.PI / 2;
  // cidade lá fora (dia/noite)
  const cidade = (noite) => canvasTex(1024, 512, (g, w, h) => { for (let k = 0; k < 14; k++) { const x = k * 76 - 20 + hash(k) * 20, bw = 60 + hash(k + 3) * 40, bh = 160 + hash(k + 5) * 260; g.fillStyle = noite ? ['#2a2a48', '#34305a', '#26283e'][k % 3] : ['#e8d4c8', '#d8d0e8', '#f0e0d0'][k % 3]; rr(g, x, h - bh, bw, bh + 20, 8); g.fill();
    for (let y = h - bh + 16; y < h - 10; y += 26) for (let xx = x + 10; xx < x + bw - 14; xx += 20) { g.fillStyle = noite ? (hash(xx * 0.3 + y) < 0.45 ? '#ffd890' : '#3a3858') : '#9ab4d8'; g.fillRect(xx, y, 10, 14); } }
    if (noite) { g.fillStyle = '#fff4d8'; g.beginPath(); g.arc(800, 80, 34, 0, 7); g.fill(); } });
  const cidN = cidade(true), cidD = cidade(false);
  const fora = mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: cidN, toneMapped: false, fog: false }), 4, 1.8, -8, ap, false);
  const luar = new THREE.SpotLight(0x9ab0ff, 25, 14, 0.5, 0.6, 1.4); luar.position.set(4, 3.6, -5); luar.target.position.set(3.6, 0.3, -0.6); ap.add(luar, luar.target);

  // ---- cozinha
  mesh(caixaR(3.8, 0.88, 0.66, 0.05, 3), liso(0xf4f0ea, { roughness: 0.5 }), -4.0, 0.44, -2.62, ap);
  const marm = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#f6f2f0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,140,150,0.25)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(Math.random() * w, 0); g.bezierCurveTo(Math.random() * w, h / 3, Math.random() * w, h / 2, Math.random() * w, h); g.stroke(); } });
  mesh(caixaR(3.9, 0.06, 0.72, 0.02, 2), liso(0xffffff, { map: marm, roughness: 0.25 }), -4.0, 0.91, -2.6, ap);
  for (let k = 0; k < 4; k++) { mesh(caixaR(0.86, 0.72, 0.03, 0.02, 2), liso(0xa8d8c4, { roughness: 0.45 }), -5.4 + k * 0.92, 0.46, -2.27, ap); mesh(caixaR(0.24, 0.03, 0.03, 0.01, 2), liso(0xc8a070, { metalness: 0.7, roughness: 0.3 }), -5.4 + k * 0.92, 0.72, -2.24, ap); }
  for (let k = 0; k < 3; k++) mesh(caixaR(0.9, 0.7, 0.36, 0.04, 3), liso(0xa8d8c4, { roughness: 0.45 }), -5.0 + k * 0.95, 2.25, -2.8, ap);
  const geladeira = new THREE.Group(); geladeira.position.set(-5.5, 0, -2.45); ap.add(geladeira);
  mesh(caixaR(0.85, 1.95, 0.75, 0.1, 4), liso(0xf8f4f6, { roughness: 0.3, metalness: 0.1 }), 0, 0.98, 0, geladeira);
  for (const y of [1.45, 0.65]) mesh(caixaR(0.05, 0.4, 0.05, 0.02, 2), liso(0xb8bcc4, { metalness: 0.7, roughness: 0.25 }), 0.32, y, 0.4, geladeira);
  mesh(new THREE.PlaneGeometry(0.2, 0.24), liso(0xffd8a0), -0.15, 1.5, 0.381, geladeira, false); mesh(new THREE.PlaneGeometry(0.16, 0.16), liso(0xa8c8ff), 0.05, 1.3, 0.381, geladeira, false);
  // cafeteira + jarra + vapor
  const cafeteira = new THREE.Group(); cafeteira.position.set(-2.75, 0.94, -2.65); ap.add(cafeteira);
  mesh(caixaR(0.38, 0.46, 0.32, 0.06, 3), liso(0x2a2a32, { roughness: 0.35, metalness: 0.3 }), 0, 0.23, 0, cafeteira);
  mesh(caixaR(0.36, 0.08, 0.34, 0.03, 2), liso(0x3a3a44), 0, 0.5, 0.02, cafeteira);
  const ledCafe = mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff4040, toneMapped: false }), 0.12, 0.42, 0.165, cafeteira, false);
  mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.18, 20), new THREE.MeshPhysicalMaterial({ color: 0x5a3a2a, transparent: true, opacity: 0.85, roughness: 0.1, clearcoat: 1 }), 0, 0.1, 0.12, cafeteira);
  const vapores = Array.from({ length: 10 }, () => brilho(0xffffff, 0.12, 0, -50, 0, 0.25, scene, false));
  // canecas que vão se acumulando
  const canecaGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.12, 20), alcaGeo = new THREE.TorusGeometry(0.035, 0.011, 8, 16, Math.PI);
  const mkCaneca = (cor, par = ap) => { const g = new THREE.Group(); par.add(g); mesh(canecaGeo, liso(cor, { roughness: 0.3, clearcoat: 0.5 }), 0, 0.06, 0, g); const a = mesh(alcaGeo, liso(cor, { roughness: 0.3 }), 0.055, 0.065, 0, g); a.rotation.z = -Math.PI / 2; mesh(new THREE.CircleGeometry(0.048, 20), liso(0x3a2418, { roughness: 0.2 }), 0, 0.11, 0, g, false).rotation.x = -Math.PI / 2; return g; };
  const CORES_C = [0xff8a8a, 0xffd06a, 0x8ac8ff, 0xa8e8a0, 0xd8b8ff, 0xffffff, 0xff9ad0, 0x6ad8c8, 0xffb070, 0xc8c8d0, 0xf4e08a, 0x9ab0ff];
  const canecas = CORES_C.map((c, i) => { const g = mkCaneca(c); g.position.set(-5.0 + (i % 6) * 0.3 + (hash(i) - 0.5) * 0.08, 0.94, -2.75 + Math.floor(i / 6) * 0.22 + (hash(i + 3) - 0.5) * 0.06); g.rotation.y = hash(i + 1) * 6; g.visible = false; return g; });
  const pendente = new THREE.PointLight(0xffe0b8, 6, 6, 1.5); pendente.position.set(-4, 2.6, -1.4); ap.add(pendente);
  mesh(new THREE.ConeGeometry(0.28, 0.22, 24, 1, true), liso(0xf4d8a8, { side: THREE.DoubleSide, emissive: 0xffd8a0, emissiveIntensity: 0.4 }), -4, 2.75, -1.4, ap, false);
  mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 6), liso(0x333333), -4, 3.1, -1.4, ap, false);

  // ---- sala
  mesh(new THREE.CircleGeometry(1.9, 48), pano(0xf4d8e4), 0, 0.005, -0.4, ap, false).rotation.x = -Math.PI / 2;
  const sofaM = pano(0x9ab8e8);
  const sofa = new THREE.Group(); sofa.position.set(-0.4, 0, -2.25); ap.add(sofa);
  mesh(caixaR(2.4, 0.42, 0.95, 0.12, 4), sofaM, 0, 0.3, 0, sofa); mesh(caixaR(2.4, 0.62, 0.28, 0.12, 4), sofaM, 0, 0.72, -0.36, sofa);
  for (const x of [-1.15, 1.15]) mesh(caixaR(0.28, 0.6, 0.95, 0.12, 4), sofaM, x, 0.42, 0, sofa);
  for (const x of [-0.5, 0.5]) mesh(caixaR(0.95, 0.16, 0.8, 0.08, 4), pano(0xb0c8f0), x, 0.58, 0.04, sofa);
  mesh(caixaR(0.42, 0.42, 0.14, 0.1, 4), pano(0xffc8a0), -0.75, 0.82, -0.12, sofa).rotation.z = 0.2;
  const mesinha = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 32), liso(0xd8b088, { roughness: 0.4 }), 0.1, 0.42, -0.9, ap); for (let k = 0; k < 3; k++) mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.4, 8), liso(0x8a6a4a), 0.1 + Math.cos(k * 2.1) * 0.35, 0.2, -0.9 + Math.sin(k * 2.1) * 0.35, ap);
  // abajur de pé
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 10), liso(0xc8a070, { metalness: 0.6, roughness: 0.3 }), -2.05, 0.8, -2.5, ap); mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 24), liso(0xc8a070, { metalness: 0.6 }), -2.05, 0.02, -2.5, ap);
  const cupula = mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.36, 24, 1, true), liso(0xfff0d8, { side: THREE.DoubleSide, emissive: 0xffd8a0, emissiveIntensity: 0.6 }), -2.05, 1.7, -2.5, ap, false);
  const abajur = new THREE.PointLight(0xffd8a8, 7, 7, 1.4); abajur.position.set(-2.05, 1.6, -2.3); ap.add(abajur);
  // relógio de parede
  const relogio = new THREE.Group(); relogio.position.set(-0.4, 2.45, -2.97); ap.add(relogio);
  mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 40), liso(0xffffff, { roughness: 0.4 }), 0, 0, 0, relogio).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.32, 0.025, 10, 40), liso(0xf4a8b8, { roughness: 0.4 }), 0, 0, 0.02, relogio);
  for (let k = 0; k < 12; k++) mesh(caixaR(0.012, 0.05, 0.01, 0.004, 1), liso(0x3a3a44), Math.sin(k / 12 * 6.283) * 0.26, Math.cos(k / 12 * 6.283) * 0.26, 0.035, relogio, false).rotation.z = -k / 12 * 6.283;
  const pH = new THREE.Group(), pM = new THREE.Group(); pH.position.z = 0.04; pM.position.z = 0.045; relogio.add(pH, pM);
  mesh(caixaR(0.022, 0.16, 0.01, 0.005, 1), liso(0x2a2a34), 0, 0.07, 0, pH, false); mesh(caixaR(0.014, 0.24, 0.01, 0.005, 1), liso(0x2a2a34), 0, 0.11, 0, pM, false);
  // cabideiro (de noite parece gente)
  const cabide = new THREE.Group(); cabide.position.set(1.25, 0, -2.45); ap.add(cabide);
  mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.8, 10), liso(0x8a6a4a), 0, 0.9, 0, cabide); mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.04, 20), liso(0x8a6a4a), 0, 0.02, 0, cabide);
  mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.95, 20, 1, true), pano(0x5a5a78, { side: THREE.DoubleSide }), 0, 1.2, 0.04, cabide);
  mesh(new THREE.SphereGeometry(0.16, 20, 14), pano(0x4a4a68), 0, 1.78, 0, cabide); mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 24), pano(0x3a3a58), 0, 1.86, 0, cabide); mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.14, 24), pano(0x3a3a58), 0, 1.94, 0, cabide);
  const olhosCabide = [-0.05, 0.05].map((x) => mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe070, toneMapped: false }), x, 1.8, 0.15, cabide, false));
  const brilhoCabide = brilho(0xffe070, 0.25, 0, 1.8, 0.16, 0, cabide);
  // planta
  mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 20), liso(0xf4b8a0), 2.3, 0.18, -2.6, ap); for (let k = 0; k < 7; k++) { const f = mesh(new THREE.SphereGeometry(0.16, 12, 8), liso(0x7ac890), 2.3 + Math.cos(k) * 0.12, 0.5 + k * 0.06, -2.6 + Math.sin(k) * 0.12, ap); f.scale.set(0.6, 1.4, 0.3); f.rotation.set(Math.cos(k) * 0.6, k, Math.sin(k) * 0.6); }

  // ---- quarto
  const cama = new THREE.Group(); cama.position.set(4.0, 0, -1.75); ap.add(cama);
  mesh(caixaR(1.8, 0.34, 2.3, 0.08, 3), liso(0xd8b088, { roughness: 0.45 }), 0, 0.2, 0, cama);
  mesh(caixaR(1.9, 1.0, 0.12, 0.08, 3), liso(0xd8b088, { roughness: 0.45 }), 0, 0.68, -1.18, cama);
  mesh(caixaR(1.7, 0.24, 2.2, 0.1, 4), pano(0xffffff), 0, 0.48, 0.02, cama);
  for (const x of [-0.42, 0.42]) mesh(caixaR(0.66, 0.16, 0.38, 0.08, 4), pano(0xfff4f8), x, 0.66, -0.82, cama);
  const cobTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b8c8f4'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.55)'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 0) { g.beginPath(); g.arc(x * 32 + 16, y * 32 + 16, 6, 0, 7); g.fill(); } }, [2, 2]);
  const cobertor = mesh(caixaR(1.78, 0.08, 1.5, 0.04, 3), pano(0xffffff, { map: cobTex }), 0, 0.63, 0.42, cama);
  const criado = new THREE.Group(); criado.position.set(2.75, 0, -2.55); ap.add(criado);
  mesh(caixaR(0.55, 0.55, 0.45, 0.06, 3), liso(0xd8b088, { roughness: 0.45 }), 0, 0.28, 0, criado);
  const relDig = canvasTex(256, 96, null); let relTxt = '';
  mesh(caixaR(0.3, 0.13, 0.1, 0.03, 2), liso(0x1a1a22), -0.08, 0.62, 0.05, criado); mesh(new THREE.PlaneGeometry(0.26, 0.1), new THREE.MeshBasicMaterial({ map: relDig, toneMapped: false }), -0.08, 0.62, 0.101, criado, false);
  mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.25, 16), liso(0xf4c8b0), 0.15, 0.68, -0.05, criado); const cupula2 = mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.16, 20, 1, true), liso(0xfff0d8, { side: THREE.DoubleSide, emissive: 0xffd8a0, emissiveIntensity: 0.5 }), 0.15, 0.88, -0.05, criado, false);
  const abajur2 = new THREE.PointLight(0xffd0a0, 4, 5, 1.5); abajur2.position.set(2.85, 0.95, -2.3); ap.add(abajur2);
  // sombras que andam na parede (alucinação)
  const silTex = canvasTex(256, 512, (g, w, h) => { g.filter = 'blur(10px)'; g.fillStyle = 'rgba(10,8,24,0.92)'; g.beginPath(); g.ellipse(128, 110, 52, 62, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(40, 500); g.bezierCurveTo(30, 260, 70, 190, 128, 180); g.bezierCurveTo(186, 190, 226, 260, 216, 500); g.fill(); g.beginPath(); g.moveTo(60, 230); g.bezierCurveTo(-10, 300, 10, 380, 20, 420); g.lineTo(50, 400); g.fill(); g.beginPath(); g.moveTo(196, 230); g.bezierCurveTo(266, 300, 246, 380, 236, 420); g.lineTo(206, 400); g.fill(); });
  const sombras = [0, 1, 2].map((k) => { const m = mesh(new THREE.PlaneGeometry(1.2, 2.4), new THREE.MeshBasicMaterial({ map: silTex, transparent: true, opacity: 0, depthWrite: false, fog: false }), 0, 1.25, -2.97 + 0.01 * k, ap, false); m.castShadow = false; return m; });

  // ------------------------------------------------------------ a rua (trânsito)
  const rua = new THREE.Group(); rua.position.set(L.RUA_X, 0, 0); scene.add(rua);
  const asfTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#4a4a58'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.07)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } g.fillStyle = '#e8dcb8'; for (let x = 0; x < w; x += 128) g.fillRect(x + 20, h / 2 - 4, 70, 8); }, [6, 1]);
  mesh(new THREE.PlaneGeometry(50, 6), liso(0xffffff, { map: asfTex, roughness: 0.75 }), 0, 0, 0, rua, false).rotation.x = -Math.PI / 2;
  for (let k = 0; k < 8; k++) mesh(new THREE.PlaneGeometry(0.45, 2.6), liso(0xf4f4f0, { roughness: 0.6 }), -1.6 + k * 0.46 - 0.0, 0.006, 1.5 * 0, rua, false).rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  for (const z of [-4.1, 4.1]) { mesh(caixaR(50, 0.16, 2.2, 0.05, 2), liso(0xd8d0c8, { roughness: 0.8 }), 0, 0.08, z, rua); }
  const fac = [[-9, 0xf6c8a8, 7], [-4.6, 0xc8b8f0, 5.5], [-0.4, 0xa8dcc8, 6.5], [3.8, 0xf4a8b8, 5], [8.2, 0xf6d88a, 7.5]];
  for (const [x, c, h] of fac) { const ft = canvasTex(256, 512, (g, w, hh) => { g.fillStyle = hex(c); g.fillRect(0, 0, w, hh); for (let y = 30; y < hh - 60; y += 80) for (const xx of [40, 150]) { g.fillStyle = '#fff'; g.fillRect(xx - 6, y - 6, 78, 62); g.fillStyle = hash(x + y + xx) < 0.6 ? '#ffd890' : '#3a4060'; g.fillRect(xx, y, 66, 50); } });
    mesh(caixaR(4.2, h, 3, 0.1, 3), [liso(c), liso(c), liso(c), liso(c), liso(0xffffff, { map: ft, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: 0.25 }), liso(c)], x, h / 2, -6.7, rua); }
  const semaforo = new THREE.Group(); semaforo.position.set(1.9, 0, -3.6); rua.add(semaforo);
  mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.4, 12), liso(0x3a3a44, { metalness: 0.5 }), 0, 1.7, 0, semaforo);
  mesh(caixaR(0.36, 0.95, 0.3, 0.06, 3), liso(0x2a2a30), 0, 3.0, 0.2, semaforo);
  const luzSem = [0xff3a3a, 0xffc83a, 0x5aff7a].map((c, k) => mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), 0, 3.3 - k * 0.3, 0.36, semaforo, false));
  mesh(caixaR(0.32, 0.5, 0.22, 0.05, 3), liso(0x2a2a30), 0.3, 2.0, 0.15, semaforo);
  const boneco = canvasTex(64, 128, (g) => { g.fillStyle = '#111'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#ff3a3a'; g.beginPath(); g.arc(32, 22, 10, 0, 7); g.fill(); g.fillRect(22, 36, 20, 50); g.fillRect(22, 84, 8, 30); g.fillRect(34, 84, 8, 30); });
  mesh(new THREE.PlaneGeometry(0.22, 0.42), new THREE.MeshBasicMaterial({ map: boneco, toneMapped: false }), 0.3, 2.0, 0.265, semaforo, false);
  const glowSem = brilho(0xff3a3a, 0.9, L.RUA_X + 1.9, 3.3, -3.24, 0.6);
  for (const x of [-6, 6]) { mesh(new THREE.CylinderGeometry(0.06, 0.08, 4, 10), liso(0x4a4a54, { metalness: 0.5 }), x, 2, -3.6, rua); mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false }), x, 4.05, -3.3, rua, false); brilho(0xffd8a0, 2.2, x, 4.05, -3.3, 0.5, rua); const pl = new THREE.PointLight(0xffd8a0, 18, 10, 1.4); pl.position.set(x, 3.8, -3.0); rua.add(pl); }
  // carro
  const carro = new THREE.Group(); rua.add(carro);
  const corpoM = new THREE.MeshPhysicalMaterial({ color: 0x6ab0e8, roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 });
  mesh(caixaR(3.5, 0.62, 1.7, 0.26, 5), corpoM, 0, 0.62, 0, carro); mesh(caixaR(1.9, 0.62, 1.5, 0.28, 5), corpoM, 0.15, 1.15, 0, carro);
  mesh(caixaR(1.95, 0.46, 1.54, 0.2, 4), new THREE.MeshPhysicalMaterial({ color: 0x223040, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.6, clearcoat: 1 }), 0.15, 1.13, 0, carro, false);
  for (const [wx, wz] of [[-1.1, 0.8], [1.1, 0.8], [-1.1, -0.8], [1.1, -0.8]]) { mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 24), liso(0x24242a, { roughness: 0.8 }), wx, 0.34, wz, carro).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 16), liso(0xd8dce4, { metalness: 0.7, roughness: 0.25 }), wx, 0.34, wz, carro).rotation.x = Math.PI / 2; }
  for (const s of [-0.55, 0.55]) { mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6e0, toneMapped: false }), -1.72, 0.72, s, carro, false).scale.x = 0.4; brilho(0xfff0c8, 1.2, -1.85, 0.72, s, 0.7, carro); }
  const farol = new THREE.SpotLight(0xfff0d8, 40, 14, 0.45, 0.5, 1.2); farol.position.set(-1.8, 0.75, 0); farol.target.position.set(-8, 0, 0); carro.add(farol, farol.target);
  const buzinaFx = brilho(0xffffff, 0, -1.9, 0.6, 0, 0, carro);

  // ------------------------------------------------------------ robô
  const R = criarRobo(THREE, caixaR); scene.add(R.root);
  const canecaMao = mkCaneca(0xffd06a, R.maoR); canecaMao.position.set(0, -0.33, 0.07);
  const placaOrig = R.placaMat.map, corPlaca = new THREE.Color(1, 1, 1);
  const olheiraM = new THREE.MeshStandardMaterial({ color: 0x6a3a8a, emissive: 0x5a2a7a, emissiveIntensity: 0.5, transparent: true, opacity: 0 });
  const olheiras = R.olhos.map((o) => { const m = mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 16, Math.PI), olheiraM, o.position.x, 0.135, 0.146, R.head, false); m.rotation.z = Math.PI; return m; });
  const celular = new THREE.Group(); R.maoR.add(celular); celular.position.set(0, -0.3, 0.06); celular.rotation.set(-1.1, 0, 0);
  mesh(caixaR(0.08, 0.15, 0.012, 0.012, 2), liso(0x1a1a22, { roughness: 0.3 }), 0, 0, 0, celular); const tela = mesh(new THREE.PlaneGeometry(0.07, 0.135), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, toneMapped: false }), 0, 0, 0.007, celular, false);
  const luzCel = new THREE.PointLight(0x9ad8ff, 1.2, 1.2, 1.5); celular.add(luzCel); luzCel.position.set(0, 0, 0.12);
  const lagrimas = Array.from({ length: 6 }, () => brilho(0x8ac8ff, 0.03, 0, -50, 0, 0.9));
  const zzz = Array.from({ length: 4 }, (_, k) => { const tx = canvasTex(64, 64, (g) => { g.fillStyle = '#e8f0ff'; g.font = `900 56px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Z', 32, 34); }); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, opacity: 0, depthWrite: false })); scene.add(sp); return sp; });
  const raivaFx = brilho(0xff3a3a, 0.6, 0, -50, 0, 0.5);

  // ------------------------------------------------------------ partículas (poeira no ar)
  const NPa = 160, paPos = new Float32Array(NPa * 3), paGeo = new THREE.BufferGeometry(); paGeo.setAttribute('position', new THREE.BufferAttribute(paPos, 3));
  const paMat = new THREE.PointsMaterial({ map: DOT, color: 0xffe8c8, size: 0.035, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const particulas = new THREE.Points(paGeo, paMat); particulas.frustumCulled = false; scene.add(particulas);

  const olhar = (estado, t) => {   // olhos: normal, arregalado, meio, fechado, ri, triste, raiva
    const s = { normal: [1, 1, 0], arregalado: [1.55, 1.55, 0], meio: [1.1, 0.4, 0], fechado: [1.2, 0.08, 0], ri: [1.2, 0.35, 0], triste: [1, 0.7, 0.35], raiva: [1.1, 0.6, -0.4] }[estado] || [1, 1, 0];
    R.olhos.forEach((o, i) => { o.scale.set(s[0], s[1], 1); o.rotation.z = (i ? -1 : 1) * s[2]; });
  };

  function renderFrame(t) {
    const { nome, cam } = L.shot(t), d = L.dia(t), ld = L.luzDia(t);
    const naRua = nome === 'transito';
    // ---- luz: manhã / fim de tarde / madrugada
    ceuM.uniforms.dia.value = ld; fora.material.map = ld > 0.5 ? cidD : cidN;
    scene.fog.color.setRGB(lerp(0.16, 0.95, ld), lerp(0.16, 0.88, ld), lerp(0.28, 0.82, ld)); scene.fog.density = naRua ? 0.007 : 0.003;
    sol.intensity = lerp(0.3, 2.6, ld); sol.color.setRGB(lerp(0.62, 1, ld), lerp(0.7, 0.9, ld), lerp(1, 0.76, ld)); hemi.intensity = lerp(0.1, 0.4, ld);
    preench.intensity = lerp(0.3, 0.4, ld); scene.environment = ld > 0.45 ? envDia : envNoite;
    const lampOn = ld < 0.7 && nome !== 'final';
    abajur.intensity = nome === 'desliga' ? 4.5 * (t > L.EV.apaga ? 0.4 : 1) : lampOn ? 7 : 0; cupula.material.emissiveIntensity = abajur.intensity > 0 ? 0.8 : 0.05;
    pendente.intensity = nome === 'cafe' ? 5 : nome === 'humor' ? 4 : 1.5; abajur2.intensity = nome === 'final' ? 0.6 : 3; cupula2.material.emissiveIntensity = nome === 'final' ? 0.1 : 0.5;
    luar.intensity = ld < 0.5 ? 30 : 4;
    // ---- relógio de parede (gira rápido nas viradas de dia) e relógio digital
    const hr = (L.horas(t) % 24) + (t * 0.5 % 1); pH.rotation.z = -hr / 12 * Math.PI * 2; pM.rotation.z = -(hr % 1) * Math.PI * 2 * (nome === 'sombras' || nome === 'desliga' ? 3 : 1);
    const hh = String(L.horas(t) % 24).padStart(2, '0'), s2 = `${hh}:${String(Math.floor((t * 37) % 60)).padStart(2, '0')}`;
    if (s2 !== relTxt) { relTxt = s2; const g = relDig.userData.g; g.fillStyle = '#0a0a10'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ff4a4a'; g.shadowColor = '#ff4a4a'; g.shadowBlur = 12; g.font = `900 72px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s2, 128, 50); g.shadowBlur = 0; relDig.needsUpdate = true; }
    // ---- canecas
    const nCan = nome === 'cafe' ? Math.floor(lerp(1, 9.99, smooth(8.6, 14.6, t))) : t >= 15.2 && nome !== 'gancho' && nome !== 'apresenta' ? 12 : 0;
    canecas.forEach((c, i) => (c.visible = i < nCan));
    vapores.forEach((s, i) => { const u = ((t * 0.5 + i / 10) % 1); s.position.set(-2.75 + 0.05 * Math.sin(t * 2 + i), 1.5 + u * 0.6, -2.55 + 0.03 * Math.cos(t * 3 + i)); s.scale.setScalar(0.06 + 0.22 * u); s.material.opacity = nome === 'cafe' ? 0.3 * (1 - u) : 0; });
    ledCafe.material.color.setHex(Math.floor(t * 2) % 2 ? 0xff4040 : 0x5aff7a);
    // ---- sombras na parede e o cabideiro
    const al = nome === 'sombras' ? smooth(L.EV.sombra - 0.6, L.EV.sombra + 0.4, t) : nome === 'desliga' ? 0.35 : 0;
    sombras.forEach((m, k) => { const u = ((t - 20) * (0.08 + 0.03 * k) + k * 0.33) % 1; m.position.x = lerp(-5.4, 2.4, u); m.position.y = 1.25 + 0.05 * Math.sin(t * 3 + k); m.scale.set(1 + 0.2 * Math.sin(t * 1.3 + k), 1 + 0.12 * Math.sin(t * 0.9 + k * 2), 1); m.material.opacity = al * (0.8 + 0.2 * Math.sin(t * 2 + k)) * Math.min(1, 2 * Math.sin(u * Math.PI)); });
    const vivo = nome === 'sombras' && t > L.EV.sombra + 1.8 ? 1 : 0;
    olhosCabide.forEach((o) => (o.visible = vivo > 0)); brilhoCabide.material.opacity = 0.6 * vivo; cabide.rotation.z = vivo * 0.04 * Math.sin(t * 2); cabide.rotation.y = vivo * 0.4 * Math.sin(t * 0.7);
    // ---- rua: o carro chega, freia e buzina
    if (naRua) { const p = smooth(15.2, L.EV.buzina, t), xs = 2.85; carro.position.set(xs + 18 * (1 - p) * (1 - p), 0, 1.5); carro.rotation.z = 0; carro.rotation.x = t > L.EV.buzina - 0.2 && t < L.EV.buzina + 0.4 ? 0.02 * Math.sin((t - L.EV.buzina) * 20) : 0; const bz = t > L.EV.buzina && t < L.EV.buzina + 1.3 ? 1 : 0; buzinaFx.material.opacity = 0.6 * bz * (0.5 + 0.5 * Math.sin(t * 40)); buzinaFx.scale.setScalar(0.6 + 0.3 * bz); }
    glowSem.material.opacity = naRua ? 0.6 : 0;
    // ---- robô
    R.root.visible = true; R.root.rotation.set(0, 0, 0); celular.visible = false; canecaMao.visible = false; lagrimas.forEach((s) => (s.position.y = -50)); raivaFx.position.y = -50;
    zzz.forEach((s) => (s.material.opacity = 0));
    const cans = clamp((d - 1) / 6); olheiraM.opacity = 0.2 + 0.8 * cans;
    R.olhoMat.color.setRGB(lerp(0.56, 1.0, cans * 0.8), lerp(0.91, 0.62, cans * 0.8), lerp(1.0, 0.66, cans * 0.8));
    let placaCor = 0xffffff, placaE = 0.12;
    const balanca = Math.sin(t * 1.3) * 0.03 * cans;
    if (nome === 'gancho') { R.root.position.set(0, 0, 0); olhar('arregalado'); celular.visible = true; R.pose({ aRx: -1.25, aRz: 0.15, eR: 1.7, aLz: 0.12, head: 0.08, headY: 0.04 * Math.sin(t * 3), y: 0.002 * Math.sin(t * 40) }); }
    else if (nome === 'apresenta') { R.root.position.set(1.7, 0, 0.3); R.root.rotation.y = -0.4; olhar('arregalado'); celular.visible = true; R.pose({ aRx: -1.25, aRz: 0.15, eR: 1.7, aLz: 0.6, eL: 0.3, head: 0.15, headY: 0.3 }); }
    else if (nome === 'cafe') { const u = (t - 8) % 2.4, boc = u > 1.6 && u < 2.3 ? Math.sin((u - 1.6) / 0.7 * Math.PI) : 0; R.root.position.set(-3.55, 0, -1.6); R.root.rotation.y = 0.35; canecaMao.visible = true; R.root.updateMatrixWorld(true);
      R.pose({ aRx: -0.9 - 0.6 * (u < 1.0 ? Math.sin(u / 1.0 * Math.PI) : 0), aRz: 0.15, eR: 1.6, aLz: 0.15, aLx: boc ? -2.6 * boc : 0, eL: 1.6 * boc, head: -0.45 * boc + 0.1, headY: 0.2 * Math.sin(t * 0.7) }); olhar(boc > 0.3 ? 'fechado' : 'meio');
    }
    else if (naRua) { const p = smooth(15.2, 16.8, t), z = lerp(-3.4, 1.3, p), reage = smooth(18.3, 18.7, t), pula = smooth(18.9, 19.4, t);
      R.root.position.set(L.RUA_X + 0.1, 0.0, z - 1.2 * pula); R.root.rotation.y = lerp(0, 1.2, reage) * (1 - pula * 0.3);
      const anda = t < 16.8 ? { lL: 0.3 * Math.sin(t * 5), lR: -0.3 * Math.sin(t * 5), kL: 0.2, kR: 0.2 } : {};
      R.pose({ ...anda, aLz: 0.15 + 1.4 * pula, aRz: 0.15 + 1.4 * pula, head: 0.3 * (1 - reage), torso: 0.1 * (1 - reage), y: 0.15 * Math.sin(pula * Math.PI) }); olhar(reage > 0.5 ? 'arregalado' : 'meio'); }
    else if (nome === 'sombras') { R.root.position.set(-0.1, 0, -0.3); R.root.rotation.y = 0.2 * Math.sin(t * 0.9); olhar('arregalado'); R.pose({ aLx: -0.8, aRx: -0.8, eL: 1.6, eR: 1.6, aLz: 0.3, aRz: 0.3, head: -0.05, headY: 0.7 * Math.sin(t * 1.1), torso: 0.08, y: 0.003 * Math.sin(t * 50) }); }
    else if (nome === 'humor') { const fase = t < L.EV.ri ? 'neutro' : t < L.EV.chora ? 'ri' : t < L.EV.briga ? 'chora' : 'briga'; R.root.position.set(-1.0, 0, -0.4);
      if (fase === 'neutro') { olhar('meio'); R.pose({ aLz: 0.2, aRz: 0.2, head: 0.2, headY: 0.2 * Math.sin(t) }); }
      else if (fase === 'ri') { olhar('ri'); placaCor = 0xfff0a0; placaE = 0.5; const b = Math.abs(Math.sin(t * 12)); R.pose({ aLx: -0.6, aRx: -0.6, eL: 1.5, eR: 1.5, aLz: 0.4, aRz: 0.4, torso: -0.15 - 0.1 * b, head: -0.35, y: 0.03 * b }); }
      else if (fase === 'chora') { olhar('triste'); placaCor = 0x8ab0ff; placaE = 0.25; R.pose({ aLx: -2.3, aRx: -2.3, eL: 2.2, eR: 2.2, aLz: 0.3, aRz: 0.3, head: 0.45, torso: 0.25, y: -0.03 });
        R.head.updateMatrixWorld(true); lagrimas.forEach((s, i) => { const u = ((t * 1.6 + i / 6) % 1); R.olhos[i % 2].getWorldPosition(s.position); s.position.y -= u * 0.9; s.position.z += 0.05 + u * 0.1; s.scale.setScalar(0.035); s.material.opacity = 0.9 * (1 - u); }); }
      else { olhar('raiva'); placaCor = 0xff7a6a; placaE = 0.6; R.root.rotation.y = -1.25; R.root.position.x = -3.9; R.root.position.z = -1.5; const sh = Math.sin(t * 14); R.pose({ aRx: -1.5 + 0.3 * sh, eR: 1.2, aRz: 0.3, aLz: 0.5, eL: 0.4, torso: 0.15, head: 0.05, headY: 0.06 * sh }); R.root.updateMatrixWorld(true); R.head.getWorldPosition(raivaFx.position); raivaFx.position.y += 0.35; raivaFx.material.opacity = 0.4 + 0.3 * Math.abs(sh); }
    }
    else if (nome === 'desliga') { R.root.position.set(0, 0, 0); const ciclo = (t - L.EV.cochilo) % 2.6, cochilo = t > L.EV.cochilo && ciclo < 1.1 ? Math.sin(Math.min(1, ciclo / 0.9) * Math.PI / 2) * (ciclo < 0.95 ? 1 : 0) : 0, apagou = smooth(L.EV.apaga, L.EV.apaga + 0.8, t);
      R.pose({ aLz: 0.06, aRz: 0.06, head: 0.15 + 0.65 * Math.max(cochilo, apagou), torso: 0.08 + 0.25 * apagou, hipZ: balanca * 2, y: -0.06 * apagou, kL: 0.15 * apagou, kR: 0.15 * apagou, eL: 0.1, eR: 0.1 });
      olhar(cochilo > 0.5 || apagou > 0.5 ? 'fechado' : 'meio');
      const fl = t > L.EV.dia7 ? (Math.sin(t * 23) > 0.3 ? 1 : 0.25) : 1; placaE = 0.12 * fl * (1 - apagou); placaCor = new THREE.Color(1, 1, 1).lerp(new THREE.Color(0.07, 0.07, 0.09), Math.max(t > L.EV.dia7 ? 0.4 * (1 - fl) : 0, apagou)).getHex();
      if (apagou > 0.5) R.olhoMat.color.setHex(0x14181f); }
    else { // final: dormindo na cama
      R.root.position.set(4.0, 0.74, -0.62); R.root.rotation.set(-Math.PI / 2, 0, 0); R.pose({ aLz: 0.12, aRz: 0.12, head: -0.1 }); olhar('fechado'); placaE = 0.03;
      zzz.forEach((s, k) => { const u = ((t * 0.35 + k / 4) % 1); s.position.set(4.0 + 0.3 * Math.sin(u * 6 + k), 1.2 + u * 1.2, -2.4 + 0.1 * k); s.scale.setScalar(0.12 + 0.2 * u); s.material.opacity = 0.9 * Math.sin(u * Math.PI); }); }
    corPlaca.setHex(placaCor); R.placaMat.color.copy(corPlaca); R.placaMat.emissiveIntensity = placaE;
    cobertor.position.set(0, nome === 'final' ? 0.8 : 0.63, nome === 'final' ? 0.72 : 0.42); cobertor.scale.set(1, nome === 'final' ? 1.6 : 1, nome === 'final' ? 0.55 : 1);
    // ---- partículas
    for (let i = 0; i < NPa; i++) { const ph = hash(i) * 6.28; paPos[i * 3] = cam[1][0] + (hash(i + 1) - 0.5) * 6 + 0.2 * Math.sin(t * 0.3 + ph); paPos[i * 3 + 1] = 0.2 + ((hash(i + 2) * 3 + t * (0.03 + 0.03 * hash(i + 4))) % 3); paPos[i * 3 + 2] = cam[1][2] + (hash(i + 3) - 0.5) * 5 + 0.2 * Math.cos(t * 0.25 + ph); }
    paGeo.attributes.position.needsUpdate = true; paMat.opacity = naRua ? 0.2 : 0.6;
    // ---- câmera, luz e pós
    camera.position.set(...cam[0]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const fx = cam[1][0], fz = clamp(cam[1][2], -3, 3);
    sol.target.position.set(fx, 0.5, fz); sol.position.set(fx - 6, 9, fz + 9);
    preench.target.position.copy(sol.target.position); preench.position.set(cam[0][0] + 3, cam[0][1] + 4, cam[0][2] + 5);
    ceu.position.copy(camera.position);
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    pos.render(scene, camera, { foco: cam[3] || dist, faixa: cam[4] || Math.max(2, dist * 0.6), maxBlur: 7 * (W / 1080) * (dist < 5 ? 1.2 : 0.9), aoRaio: 0.35, aoForca: 0.55 });
    return { canvas: glCanvas, info: { nome, noite: ld < 0.5, dia: d, horas: L.horas(t), flash: 0 } };
  }
  return { renderFrame };
}
