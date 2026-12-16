// ============================================================================
//  Cena 3D do Short "E se você pulasse de 15 metros numa piscina?" (Projeto E se? #025)
//  Estilo: low poly estilizado e polido — formas arredondadas e chanfradas, sombreamento suave,
//  céu em degradê de fim de tarde, luz global suave (ambiente PMREM do céu), sombras macias,
//  névoa leve, partículas no ar, oclusão de ambiente e profundidade de campo (pos.js).
//  Clube com piscina de saltos: prédio de 5 andares (15 m), torre com trampolim de 3 m e
//  plataforma de 10 m, piscina com corte lateral (régua de profundidade 5 m ↔ 1,5 m).
//  Protagonista: robô cinza com placa laranja "?" (robo.js).
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { criarRobo } from './robo.js';
import { criarPos } from './pos.js';

const { clamp, smooth, lerp } = L;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw && draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  if (rep) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); } return tx;
}
function caixaR(w, h, d, r = 0.08, seg = 6) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -ix, ix), clamp(v.y, -iy, iy), clamp(v.z, -iz, iz)); v.sub(c).normalize().multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
const PX0 = -2.5, PX1 = 2.5, PZ0 = -4, PZ1 = 4, AGUA = -0.12;

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = Math.round(width * quality), H = Math.round(height * quality);
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  const pos = criarPos(THREE, renderer, W, H);
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 160);
  const scene = new THREE.Scene();
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const brilho = (cor, s, x, y, z, op = 0.5, par = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: cor, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.setScalar(s); par.add(sp); return sp; };

  // ------------------------------------------------------------ céu de fim de tarde + ambiente
  const ceuM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { ganho: { value: 1 }, sol: { value: new THREE.Vector3(-0.6, 0.22, 0.5).normalize() } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float ganho; uniform vec3 sol; varying vec3 vDir;
      void main(){ float y = clamp(vDir.y, -0.2, 1.0);
        vec3 c = mix(vec3(1.0, 0.86, 0.72), vec3(0.74, 0.84, 0.96), smoothstep(0.0, 0.28, y)); c = mix(c, vec3(0.44, 0.62, 0.92), smoothstep(0.28, 0.95, y));
        float s = max(dot(vDir, sol), 0.0); c += vec3(1.0, 0.82, 0.55) * pow(s, 28.0) * 0.8 + vec3(1.0, 0.75, 0.5) * pow(s, 5.0) * 0.2;
        gl_FragColor = vec4(c * ganho, 1.0); }` });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(140, 48, 24), ceuM); scene.add(ceu);
  scene.fog = new THREE.FogExp2(0xf2dccc, 0.006);
  const envCena = new THREE.Scene(); envCena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), ceuM));
  const chaoEnv = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xb8a088 })); chaoEnv.rotation.x = -Math.PI / 2; chaoEnv.position.y = -1; envCena.add(chaoEnv);
  ceuM.uniforms.ganho.value = 0.6; const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.ganho.value = 1;
  const hemi = new THREE.HemisphereLight(0xd8e4ff, 0xffd8b8, 0.3); scene.add(hemi);
  const sol = new THREE.DirectionalLight(0xffdcb0, 3.3); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.03;
  Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 90 }); scene.add(sol, sol.target);
  const preench = new THREE.DirectionalLight(0xc8d8ff, 0.45); scene.add(preench, preench.target);

  // ------------------------------------------------------------ chão em blocos (com o buraco da piscina e corte lateral)
  const pedra = (w, d) => canvasTex(512, 512, (g, W2, H2) => { g.fillStyle = '#e6d6c6'; g.fillRect(0, 0, W2, H2); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#f2e6d8', '#eddfd0', '#f5ebdf'][(x * 3 + y) % 3]; const r = 12, X = x * 128 + 4, Y = y * 128 + 4, S = 120; g.beginPath(); g.moveTo(X + r, Y); g.arcTo(X + S, Y, X + S, Y + S, r); g.arcTo(X + S, Y + S, X, Y + S, r); g.arcTo(X, Y + S, X, Y, r); g.arcTo(X, Y, X + S, Y, r); g.fill(); } }, [w / 4, d / 4]);
  const terraTex = canvasTex(256, 512, (g, w, h) => { const cs = ['#d8b890', '#c8a078', '#b88a64', '#a87a58', '#966a4c']; for (let i = 0; i < 5; i++) { g.fillStyle = cs[i]; g.fillRect(0, i * h / 5, w, h / 5 + 1); } g.globalAlpha = 0.25; for (let i = 0; i < 260; i++) { g.fillStyle = hash(i) > 0.5 ? '#fff4e0' : '#5a3a28'; g.beginPath(); g.arc(hash(i + 1) * w, hash(i + 2) * h, 2 + hash(i + 3) * 5, 0, 7); g.fill(); } }, [1, 1]);
  const terraM = liso(0xffffff, { map: terraTex, roughness: 0.95 });
  const bloco = (x0, x1, z0, z1) => { const w = x1 - x0, d = z1 - z0; const topo = liso(0xffffff, { map: pedra(w, d), roughness: 0.8 }); const m = new THREE.Mesh(new THREE.BoxGeometry(w, 6.3, d), [terraM, terraM, topo, terraM, terraM, terraM]); m.position.set((x0 + x1) / 2, -3.15, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m; };
  bloco(-16, PX0, -16, 16); const blocoR = bloco(PX1, 16, -16, 16); bloco(PX0, PX1, PZ1, 16); bloco(PX0, PX1, -16, PZ0);
  mesh(new THREE.RingGeometry(15, 140, 96), liso(0xa8d4a0, { roughness: 0.95 }), 0, -0.02, 0, scene, false).rotation.x = -Math.PI / 2;
  // borda arredondada da piscina
  const bordaM = liso(0xfaf6f0, { roughness: 0.45 });
  mesh(caixaR(5.7, 0.14, 0.36, 0.06), bordaM, 0, 0.03, PZ0 - 0.13); mesh(caixaR(5.7, 0.14, 0.36, 0.06), bordaM, 0, 0.03, PZ1 + 0.13);
  mesh(caixaR(0.36, 0.14, 8.3, 0.06), bordaM, PX0 - 0.13, 0.03, 0); const bordaR = mesh(caixaR(0.36, 0.14, 8.3, 0.06), bordaM, PX1 + 0.13, 0.03, 0);
  // azulejos da piscina + cáusticas animadas
  const azulejo = (rx, ry) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9fdcee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#dff6fc'; g.lineWidth = 6; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }, [rx, ry]);
  const caust = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.filter = 'blur(1.5px)'; for (let i = 0; i < 40; i++) { const x = hash(i) * w, y = hash(i + 7) * h, r = 14 + hash(i + 3) * 26; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.7, hash(i + 9) * 3, 0, 7); g.stroke(); } } }, [3, 5]);
  const caustM = (rx, ry) => liso(0xffffff, { map: azulejo(rx, ry), emissive: 0x9feaff, emissiveMap: caust, emissiveIntensity: 0.28, roughness: 0.3 });
  const paredes = [];
  const parede = (w, x, z, ry, rx) => { const m = mesh(new THREE.PlaneGeometry(w, 6), caustM(rx, 6), x, -3, z, scene, false); m.rotation.y = ry; paredes.push(m); return m; };
  parede(8, PX0 + 0.005, 0, Math.PI / 2, 8); parede(5, 0, PZ0 + 0.005, 0, 5); parede(5, 0, PZ1 - 0.005, Math.PI, 5);
  const faixa = mesh(new THREE.PlaneGeometry(8, 0.22), liso(0x2a6aa8, { roughness: 0.3 }), PX0 + 0.01, -0.22, 0, scene, false); faixa.rotation.y = Math.PI / 2;
  // fundo móvel (5 m ↔ 1,5 m) com raias e terra embaixo
  const fundoG = new THREE.Group(); scene.add(fundoG);
  const pisoTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9fdcee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#dff6fc'; g.lineWidth = 4; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } g.fillStyle = '#2a6aa8'; for (const x of [0.25, 0.75]) { g.fillRect(x * w - 10, 40, 20, h - 80); g.fillRect(x * w - 40, 40, 80, 14); g.fillRect(x * w - 40, h - 54, 80, 14); } });
  const piso = mesh(new THREE.PlaneGeometry(5, 8), liso(0xffffff, { map: pisoTex, emissive: 0x9feaff, emissiveMap: caust, emissiveIntensity: 0.3, roughness: 0.3 }), 0, 0, 0, fundoG, false); piso.rotation.x = -Math.PI / 2;
  const trinca = canvasTex(256, 256, (g, w, h) => { g.strokeStyle = 'rgba(40,30,30,0.95)'; g.lineWidth = 3; g.lineCap = 'round'; for (let k = 0; k < 9; k++) { let x = 128, y = 128, a = k * 0.7 + hash(k); g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { a += (hash(k * 9 + s) - 0.5) * 0.9; x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); } g.stroke(); } });
  const trincaFundo = mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: trinca, transparent: true, depthWrite: false }), L.XA, 0.01, L.ZA, fundoG, false); trincaFundo.rotation.x = -Math.PI / 2;
  const terraFundo = mesh(new THREE.BoxGeometry(5, 1, 8), terraM, 0, -0.5, 0, fundoG, false);
  // água: superfície com ondas + volume (só aparece no corte)
  const aguaGeo = new THREE.PlaneGeometry(5, 8, 50, 80); aguaGeo.rotateX(-Math.PI / 2);
  const aguaM = new THREE.MeshPhysicalMaterial({ color: 0x48bede, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.8, clearcoat: 1, side: THREE.DoubleSide });
  const agua = mesh(aguaGeo, aguaM, 0, AGUA, 0, scene, false);
  const concretoTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9a9ea4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${hash(i) > 0.5 ? '255,255,255' : '40,40,48'},0.12)`; g.fillRect(hash(i + 1) * w, hash(i + 2) * h, 3, 3); } });
  const trincaAgua = mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: trinca, transparent: true, depthWrite: false, opacity: 0 }), L.XA, AGUA + 0.02, L.ZA - 0.1, scene, false); trincaAgua.rotation.x = -Math.PI / 2;
  const volM = new THREE.MeshStandardMaterial({ color: 0x1f8ac0, transparent: true, opacity: 0.26, roughness: 0.1, depthWrite: false });
  const volume = mesh(new THREE.BoxGeometry(5, 1, 8), volM, 0, 0, 0, scene, false);
  const reguaTex = canvasTex(160, 1040, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.92)'; g.fillRect(40, 0, 18, h); g.font = '900 52px Anton, Impact, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; for (let m = 0; m <= 10; m++) { const y = 20 + m * 100; g.fillRect(20, y - 3, m % 2 ? 40 : 76, 6); if (m % 2 === 0 && m > 0) { g.lineWidth = 8; g.strokeStyle = '#123'; g.strokeText(`${m / 2} m`, 64, y); g.fillStyle = '#fff'; g.fillText(`${m / 2} m`, 64, y); g.fillStyle = 'rgba(255,255,255,0.92)'; } } });
  const regua = mesh(new THREE.PlaneGeometry(0.8, 5.2), new THREE.MeshBasicMaterial({ map: reguaTex, transparent: true, depthWrite: false, toneMapped: false }), PX1 + 0.02, AGUA - 2.48, L.ZA + 1.25, scene, false); regua.rotation.y = Math.PI / 2;

  // ------------------------------------------------------------ prédio de 5 andares (15 m)
  const fachada = (cols) => canvasTex(512, 1024, (g, w, h) => { g.fillStyle = '#f4cdb2'; g.fillRect(0, 0, w, h); for (let f = 0; f < 5; f++) { const y0 = f * h / 5; g.fillStyle = '#ecbea0'; g.fillRect(0, y0 + h / 5 - 14, w, 14); for (let c = 0; c < cols; c++) { const x = (c + 0.5) * w / cols, ww = w / cols * 0.56, hh = h / 5 * 0.5; g.fillStyle = '#fff4ea'; g.fillRect(x - ww / 2 - 8, y0 + 44 - 8, ww + 16, hh + 22); const gr = g.createLinearGradient(0, y0 + 44, 0, y0 + 44 + hh); gr.addColorStop(0, '#9cc8e8'); gr.addColorStop(1, '#d8ecf8'); g.fillStyle = gr; g.fillRect(x - ww / 2, y0 + 44, ww, hh); g.fillStyle = '#fff4ea'; g.fillRect(x - 3, y0 + 44, 6, hh); } } });
  const predio = new THREE.Group(); predio.position.set(0, 0, -9); scene.add(predio);
  mesh(caixaR(8, 15, 6, 0.3, 8), liso(0xf4cdb2, { roughness: 0.7 }), 0, 7.5, 0, predio);
  const fF = mesh(new THREE.PlaneGeometry(7.4, 14.6), liso(0xffffff, { map: fachada(4), roughness: 0.6 }), 0, 7.4, 3.005, predio, false);
  for (const s of [-1, 1]) { const f = mesh(new THREE.PlaneGeometry(5.4, 14.6), liso(0xffffff, { map: fachada(3), roughness: 0.6 }), s * 4.005, 7.4, 0, predio, false); f.rotation.y = s * Math.PI / 2; }
  mesh(caixaR(8.3, 0.3, 6.3, 0.12), liso(0xfaf2ea), 0, 15.0, 0, predio);
  for (const s of [-1, 1]) mesh(caixaR(0.2, 0.7, 6.0, 0.08), liso(0xfaf2ea), s * 4.0, 15.45, 0, predio);
  mesh(caixaR(8.0, 0.7, 0.2, 0.08), liso(0xfaf2ea), 0, 15.45, -3.0, predio);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 10), liso(0xd8dde4, { metalness: 0.7, roughness: 0.3 }), x, 15.6, 2.95, predio);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 10), liso(0xd8dde4, { metalness: 0.7, roughness: 0.3 }), -2.4, 16.05, 2.95, predio).rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 10), liso(0xd8dde4, { metalness: 0.7, roughness: 0.3 }), 2.4, 16.05, 2.95, predio).rotation.z = Math.PI / 2;
  // toldo listrado na entrada
  const toldoTex = canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff6ee' : '#7ec8e0'; g.fillRect(i * 32, 0, 32, h); } });
  const toldo = mesh(caixaR(2.6, 0.08, 1.3, 0.04), liso(0xffffff, { map: toldoTex }), -2.4, 3.2, 3.7, predio); toldo.rotation.x = 0.25;
  // faixas que acendem andar por andar (3 m cada)
  const andares = Array.from({ length: 5 }, (_, f) => mesh(new THREE.PlaneGeometry(7.6, 0.16), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0, toneMapped: false }), 0, (f + 1) * 3 - 0.08, 3.02, predio, false));

  // ------------------------------------------------------------ torre de saltos (3 m e 10 m)
  const torreM = liso(0xfaf6f0, { roughness: 0.5 }), azulM = liso(0x4a9ad0, { roughness: 0.4 });
  mesh(caixaR(1.3, 10, 1.7, 0.18), torreM, -5.0, 5.0, 0.2);
  mesh(caixaR(4.8, 0.32, 1.9, 0.12), torreM, -4.2, 9.86, 0.2); mesh(caixaR(4.82, 0.08, 1.92, 0.04), azulM, -4.2, 9.72, 0.2);
  for (const z of [-0.65, 1.05]) { mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 10), liso(0xd8dde4, { metalness: 0.7, roughness: 0.3 }), -4.6, 10.8, z).rotation.z = Math.PI / 2; for (const x of [-6.1, -4.6, -3.1]) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 10), liso(0xd8dde4, { metalness: 0.7, roughness: 0.3 }), x, 10.45, z); }
  mesh(caixaR(0.7, 3.0, 0.9, 0.12), torreM, -4.0, 1.5, 2.6);
  mesh(caixaR(2.8, 0.09, 0.55, 0.04), azulM, -2.85, 3.03, 2.6);
  for (let i = 0; i < 16; i++) mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 8), liso(0xd8dde4, { metalness: 0.7, roughness: 0.3 }), -5.75, 0.4 + i * 0.6, 0.2).rotation.x = Math.PI / 2;
  // placas de altura (sprites)
  const placa = (txt, cor) => { const tx = canvasTex(256, 112, (g, w, h) => { g.fillStyle = cor; const r = 50; g.beginPath(); g.moveTo(r, 4); g.arcTo(w - 4, 4, w - 4, h - 4, r); g.arcTo(w - 4, h - 4, 4, h - 4, r); g.arcTo(4, h - 4, 4, 4, r); g.arcTo(4, 4, w - 4, 4, r); g.fill(); g.fillStyle = '#fff'; g.font = '900 78px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 3); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); s.scale.set(1.5, 0.66, 1); scene.add(s); return s; };
  const p3 = placa('3 m', '#3cbf6a'), p10 = placa('10 m', '#f0a020'), p15 = placa('15 m', '#e83a3a');
  p3.position.set(-1.6, 3.55, 2.6); p10.position.set(-1.9, 10.6, 0.2); p15.position.set(-1.3, 15.9, -6.1);
  const andarTxt = Array.from({ length: 5 }, (_, f) => { const s = placa(`${(f + 1) * 3} m`, f === 4 ? '#e83a3a' : '#5a6a8a'); s.scale.set(1.1, 0.48, 1); s.position.set(-4.9, (f + 1) * 3 - 0.2, -5.6); return s; });

  // ------------------------------------------------------------ deck: espreguiçadeiras, guarda-sóis, árvores, colinas, nuvens
  const ladoR = new THREE.Group(); scene.add(ladoR);
  const espreg = (x, z, c, par) => { const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); mesh(caixaR(0.7, 0.12, 1.8, 0.05), liso(c, { roughness: 0.6 }), 0, 0.32, 0, g); const enc = mesh(caixaR(0.7, 0.1, 0.8, 0.05), liso(c, { roughness: 0.6 }), 0, 0.55, -0.75, g); enc.rotation.x = 0.7; for (const [dx, dz] of [[-0.3, -0.7], [0.3, -0.7], [-0.3, 0.75], [0.3, 0.75]]) mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 8), liso(0xe8e8ec), dx, 0.15, dz, g); return g; };
  const sombrinha = (x, z, c, par) => { const g = new THREE.Group(); g.position.set(x, 0, z); par.add(g); mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 10), liso(0xf0ece6), 0, 1.2, 0, g); const t = mesh(new THREE.ConeGeometry(1.25, 0.5, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, sheen: 0.6, side: THREE.DoubleSide }), 0, 2.35, 0, g); return g; };
  for (let i = 0; i < 3; i++) { espreg(4.2 + i * 1.0, 1.2, [0xf6b8d0, 0xa8d8f0, 0xffd8a8][i], ladoR); } sombrinha(5.2, 3.0, 0xf6b8d0, ladoR); sombrinha(6.8, -1.0, 0xa8d8f0, ladoR);
  espreg(-4.2, 4.6, 0xc9b6f2, scene); espreg(-3.2, 5.4, 0xbfe8c8, scene); sombrinha(-5.4, 5.8, 0xffd8a8, scene);
  const copaM = [liso(0x9fd8a8), liso(0xbfe8c8), liso(0xa8d0a0), liso(0xc8e4b0)], troncoM = liso(0xb08a70);
  const arvore = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); mesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 1.6 * s, 12), troncoM, 0, 0.8 * s, 0, g); const cm = copaM[Math.floor(hash(x * 7 + z) * 4)]; for (let k = 0; k < 4; k++) mesh(new THREE.IcosahedronGeometry((0.75 + 0.3 * hash(k + x)) * s, 3), cm, (hash(k + z) - 0.5) * 0.8 * s, (1.9 + 0.35 * (k % 2) + hash(k * 3 + x) * 0.4) * s, (hash(k + 9 + x) - 0.5) * 0.8 * s, g); return g; };
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + 0.15, r = 16 + hash(i) * 8; arvore(Math.cos(a) * r, Math.sin(a) * r, 1.2 + hash(i + 2) * 0.7); }
  const colinaM = [liso(0x9ccfa0), liso(0xb8d8a8), liso(0xc8c8e8), liso(0xa8c8b8)];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + hash(i) * 0.3, r = 48 + hash(i + 3) * 22; const c = mesh(new THREE.SphereGeometry(12 + hash(i + 5) * 10, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), colinaM[i % 4], Math.cos(a) * r, -1, Math.sin(a) * r, scene, false); c.scale.y = 0.5 + hash(i + 7) * 0.4; }
  const nuvemM = liso(0xfff6f0, { roughness: 0.9 });
  for (let n = 0; n < 12; n++) { const a = n / 12 * Math.PI * 2, g = new THREE.Group(); g.position.set(Math.cos(a) * 75, 26 + hash(n) * 14, Math.sin(a) * 75); g.lookAt(0, g.position.y, 0); scene.add(g); for (let k = 0; k < 6; k++) { const m = mesh(new THREE.SphereGeometry(3 + hash(k + n) * 2.5, 20, 14), nuvemM, (k - 3) * 2.8, hash(k * 2 + n) * 1.8, hash(k + 4) * 1.4, g, false); m.scale.y = 0.7; } }

  // ------------------------------------------------------------ robô, respingos, bolhas, partículas
  const R = criarRobo(THREE, caixaR); scene.add(R.root);
  const dor = brilho(0xff3030, 1.2, 0, 0, 0, 0);
  function respingo(N, seed) {
    const p = new Float32Array(N * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: DOT, color: 0xeaf8ff, size: 0.065, transparent: true, depthWrite: false, opacity: 0.9 })); pts.frustumCulled = false; scene.add(pts);
    return { pts, set(age, x, z, forca, estreito = false) {
      pts.visible = age > 0 && age < 2.2; if (!pts.visible) return; pts.material.opacity = 0.95 * (1 - smooth(1.2, 2.2, age));
      for (let i = 0; i < N; i++) { const a = hash(i + seed) * 6.283, vr = (estreito ? 0.9 : 1.8) * forca * (0.4 + hash(i + seed + 1)), vy = forca * (2 + 4.5 * hash(i + seed + 2)) * (estreito ? 1.2 : 1), d = age * (0.85 + 0.3 * hash(i + seed + 3));
        let y = AGUA + vy * d - 4.9 * d * d; const r = 0.35 + vr * d; p[i * 3] = x + Math.cos(a) * r; p[i * 3 + 1] = y < AGUA ? -50 : y; p[i * 3 + 2] = z + Math.sin(a) * r; }
      geo.attributes.position.needsUpdate = true; } };
  }
  const SP = [respingo(700, 1), respingo(400, 900), respingo(400, 1500), respingo(400, 2100)];
  const anelM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const anel = mesh(new THREE.TorusGeometry(1, 0.05, 8, 64), anelM, 0, AGUA + 0.03, 0, scene, false); anel.rotation.x = Math.PI / 2;
  const espuma = mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ map: DOT, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), 0, AGUA + 0.02, 0, scene, false); espuma.rotation.x = -Math.PI / 2;
  const NB = 160, bPos = new Float32Array(NB * 3), bGeo = new THREE.BufferGeometry(); bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  const bolhas = new THREE.Points(bGeo, new THREE.PointsMaterial({ map: DOT, color: 0xe8fbff, size: 0.1, transparent: true, depthWrite: false, opacity: 0.85 })); bolhas.frustumCulled = false; scene.add(bolhas);
  const NPa = 300, paPos = new Float32Array(NPa * 3), paGeo = new THREE.BufferGeometry(); paGeo.setAttribute('position', new THREE.BufferAttribute(paPos, 3));
  const particulas = new THREE.Points(paGeo, new THREE.PointsMaterial({ map: DOT, color: 0xffe4b8, size: 0.08, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); particulas.frustumCulled = false; scene.add(particulas);

  // ondas da superfície: ondulação leve + anéis de cada impacto (tempo em "segundos de simulação")
  const IMP = [[L.EV.impacto, 0.27, 1.0], [L.EV.pe, 0.3, 0.45], [L.EV.mergulho, 0.6, 0.5], [L.EV.mergulho2, 0.6, 0.5]];
  const aP = aguaGeo.attributes.position, base = Float32Array.from(aP.array);
  function ondas(t) {
    for (let i = 0; i < aP.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2]; let h = 0.012 * Math.sin(x * 2.1 + t * 1.3) + 0.01 * Math.sin(z * 1.7 - t * 1.1 + x);
      for (const [t0, k, A] of IMP) { const age = (t - t0) * k; if (age <= 0 || age > 4) continue; const r = Math.hypot(x - L.XA, z - L.ZA); if (r > 0.3 + 3.2 * age) continue; h += A * 0.16 * Math.exp(-age * 1.1) * Math.sin(9 * r - 16 * age) * Math.exp(-r * 0.35); }
      aP.array[i * 3 + 1] = h;
    }
    aP.needsUpdate = true; aguaGeo.computeVertexNormals();
  }

  // ------------------------------------------------------------ poses do robô
  const ROOF = 15.0;
  const parado = (t) => ({ y: -0.006 * Math.sin(t * 2), aLz: 0.12, aRz: 0.12, eL: 0.2, eR: 0.2, headY: 0.12 * Math.sin(t * 0.7) });
  const olhaBaixo = (t) => ({ ...parado(t), head: 0.62, torso: 0.18, aLz: 0.22, aRz: 0.22, aLx: -0.25, aRx: -0.25, eL: 0.4, eR: 0.4 });
  const queda = (t, u) => { const w = t * 7; return { aLx: -2.4 + 0.7 * Math.sin(w), aRx: -2.4 + 0.7 * Math.sin(w + 2.4), aLz: 0.6 + 0.3 * Math.sin(w * 0.7), aRz: 0.6 + 0.3 * Math.cos(w * 0.7), eL: 0.5, eR: 0.5, lL: -0.5 + 0.5 * Math.sin(w * 0.9), lR: -0.5 - 0.5 * Math.sin(w * 0.9), kL: 0.6, kR: 0.6, torso: 0.1, head: -0.2 }; };
  const reto = { aLz: 0.04, aRz: 0.04, eL: 0, eR: 0, lL: 0, lR: 0, kL: 0, kR: 0, head: 0 };
  const barrigaP = { aLz: 1.45, aRz: 1.45, aLx: -0.2, aRx: -0.2, eL: 0.2, eR: 0.2, lLz: 0.15, lRz: 0.15, head: -0.25 };
  const nado = (t) => ({ aLz: 1.0 + 0.6 * Math.sin(t * 3), aRz: 1.0 + 0.6 * Math.sin(t * 3 + 0.5), aLx: -0.4, aRx: -0.4, eL: 0.6, eR: 0.6, lL: -0.4 + 0.35 * Math.sin(t * 3.2), lR: -0.4 - 0.35 * Math.sin(t * 3.2), kL: 0.7, kR: 0.7 });
  const robo = (x, y, z, rx, p) => { R.root.visible = true; R.root.position.set(x, y, z); R.root.rotation.set(rx, 0, 0); R.pose(p); };

  let estConc = false;
  function renderFrame(t) {
    const { nome, cam } = L.shot(t), corte = nome === 'corte';
    let flash = 0;
    // ---- piscina: fundo, volume, corte
    const fy = L.fundo(t); fundoG.position.y = fy; terraFundo.scale.y = Math.max(0.01, 6.3 + fy); terraFundo.position.y = -0.005 - (6.3 + fy) / 2;
    volume.visible = corte; volume.scale.y = AGUA - fy; volume.position.y = (AGUA + fy) / 2;
    regua.visible = corte; blocoR.visible = !corte; bordaR.visible = !corte; ladoR.visible = !corte;
    trincaFundo.material.opacity = smooth(L.EV.fundo, L.EV.fundo + 0.15, t) * (1 - smooth(49.4, 49.8, t));
    // ---- água vira "concreto" na barriga
    const conc = nome === 'barriga' ? smooth(L.EV.barriga - 0.05, L.EV.barriga + 0.1, t) * (1 - smooth(36.2, 36.7, t)) : 0;
    const ehConc = conc > 0.5; if (ehConc !== estConc) { estConc = ehConc; aguaM.map = ehConc ? concretoTex : null; aguaM.color.setHex(ehConc ? 0xffffff : 0x48bede); aguaM.roughness = ehConc ? 0.85 : 0.06; aguaM.opacity = ehConc ? 1 : 0.8; aguaM.clearcoat = ehConc ? 0 : 1; aguaM.needsUpdate = true; }
    trincaAgua.material.opacity = conc;
    ondas(t);
    caust.offset.set(t * 0.05, t * 0.03);
    // ---- placas de altura e andares
    p3.visible = nome === 'trampolim'; p10.visible = nome === 'plataforma'; p15.visible = nome === 'topo';
    andares.forEach((m, f) => { m.material.opacity = nome === 'predio' ? smooth(3.7 + f * 0.6, 3.9 + f * 0.6, t) * 0.9 : 0; m.material.color.setHex(f === 4 ? 0xff4040 : 0xffa040); });
    andarTxt.forEach((s, f) => { s.visible = nome === 'predio' && t > 3.7 + f * 0.6; });
    // ---- robô
    dor.material.opacity = 0; R.olhoMat.color.setHex(0x8fe8ff);
    const s = L.tau(t);
    if (t < L.EV.pulo || nome === 'final') {
      let p = nome === 'gancho' || nome === 'final' || nome === 'topo' ? olhaBaixo(t) : parado(t);
      if (t > 19.7 && t < L.EV.pulo) { const u = smooth(19.7, 20.2, t); p = { ...p, y: -0.16 * u, kL: 0.6 * u, kR: 0.6 * u, lL: -0.3 * u, lR: -0.3 * u, aLx: 0.7 * u, aRx: 0.7 * u, torso: 0.35 * u, head: 0.2 }; }
      robo(0, ROOF, L.Z0, 0, p);
    } else if (t < L.EV.impacto) {
      const y = L.quedaY(s), u = smooth(L.TQ * 0.7, L.TQ, s);
      robo(0, y, L.quedaZ(s), 0.35 * Math.sin(s * 2) * (1 - u), u > 0.5 ? reto : queda(t, u));
    } else if (nome === 'queda2') {
      robo(0, AGUA - 4.5 * (t - L.EV.impacto), L.ZA, 0, reto);
    } else if (nome === 'barriga') {
      const d = t < L.EV.barriga ? lerp(1.7, 0.03, smooth(28.0, L.EV.barriga, t) ** 0.8) : 0.03 + 0.1 * Math.exp(-(t - L.EV.barriga) * 3) * Math.abs(Math.sin((t - L.EV.barriga) * 9));
      robo(0, d + 0.02, L.ZA - 0.95, Math.PI / 2, t > L.EV.barriga ? { ...barrigaP, head: -0.1 } : barrigaP);
      if (t > L.EV.barriga) { const dd = (t - L.EV.barriga); dor.position.set(0, d + 0.3, L.ZA + 0.35); dor.scale.setScalar(1.4); dor.material.opacity = t > 32.6 ? 0.45 + 0.35 * Math.abs(Math.sin(t * 4)) : 0.6 * Math.exp(-dd * 2); R.olhoMat.color.setHex(0xff6050); }
    } else if (nome === 'pe') {
      const y = t < L.EV.pe ? lerp(3.4, AGUA, (t - 36.8) / (L.EV.pe - 36.8)) : AGUA - 2.2 * (1 - Math.exp(-(t - L.EV.pe) * 1.1));
      robo(0, y, L.ZA, 0, { ...reto, aLz: 0.02, aRz: 0.02 });
    } else if (corte) {
      let y, p = reto, vis = true;
      if (t < L.EV.mergulho) y = lerp(2.7, AGUA, smooth(40.8, L.EV.mergulho, t) ** 1.3);
      else if (t < 44.6) { const u = t - L.EV.mergulho; y = AGUA - 3.25 * (1 - Math.exp(-u * 1.9)) + 0.25 * smooth(43.2, 44.6, t); p = u > 1.6 ? nado(t) : reto; }
      else if (t < 45.4) vis = false;
      else if (t < L.EV.mergulho2) y = lerp(2.7, AGUA, smooth(45.4, L.EV.mergulho2, t) ** 1.3);
      else if (t < L.EV.fundo) y = lerp(AGUA, fy, (t - L.EV.mergulho2) / (L.EV.fundo - L.EV.mergulho2));
      else if (t < 49.6) { y = fy; const k = Math.exp(-(t - L.EV.fundo) * 4); p = { ...reto, y: -0.3 * (1 - k * 0.2), kL: 1.1, kR: 1.1, lL: -0.6, lR: -0.6, torso: 0.4, aLz: 0.5, aRz: 0.5, head: 0.3 }; R.olhoMat.color.setHex(0xff6050); }
      else { y = lerp(fy, -1.45, smooth(49.6, 52.0, t)); p = nado(t); }
      if (vis) robo(0, y, L.ZA, 0, p); else R.root.visible = false;
    } else R.root.visible = false;
    // ---- respingos, anel, espuma, bolhas
    SP[0].set((t - L.EV.impacto) * 0.27, L.XA, L.ZA, 1.25);
    SP[1].set((t - L.EV.pe) * 0.3, L.XA, L.ZA, 0.8, true);
    SP[2].set((t - L.EV.mergulho) * 0.7, L.XA, L.ZA, 0.8, true);
    SP[3].set((t - L.EV.mergulho2) * 0.7, L.XA, L.ZA, 0.8, true);
    let ia = -1; for (const [t0, k] of IMP) if (t > t0 && (t - t0) * k < 2.5) ia = (t - t0) * k;
    anelM.opacity = ia > 0 && !conc ? 0.7 * (1 - smooth(0.3, 2.5, ia)) : 0; anel.scale.setScalar(0.3 + 1.8 * Math.max(0, ia)); anel.position.set(L.XA, AGUA + 0.03, L.ZA);
    espuma.material.opacity = ia > 0 && !conc ? 0.8 * (1 - smooth(0.2, 2.2, ia)) : 0; espuma.scale.setScalar(0.4 + 1.2 * Math.max(0, ia)); espuma.position.set(L.XA, AGUA + 0.025, L.ZA);
    const tb = corte ? (t < 45.4 ? t - L.EV.mergulho : t - L.EV.mergulho2) : nome === 'pe' ? t - L.EV.pe : -1;
    bolhas.visible = tb > 0;
    if (bolhas.visible) { for (let i = 0; i < NB; i++) { const t0 = hash(i) * 1.6, age = tb - t0; const y0 = AGUA - (0.4 + hash(i + 3) * (corte ? 3.0 : 1.8)); const y = age < 0 ? -50 : Math.min(AGUA - 0.02, y0 + age * (0.5 + 0.6 * hash(i + 5))); bPos[i * 3] = L.XA + (hash(i + 1) - 0.5) * 0.7 + 0.08 * Math.sin(t * 3 + i); bPos[i * 3 + 1] = y >= AGUA - 0.03 || y < fy ? -50 : y; bPos[i * 3 + 2] = L.ZA + (hash(i + 2) - 0.5) * 0.7; } bGeo.attributes.position.needsUpdate = true; }
    for (let i = 0; i < NPa; i++) { const ph = hash(i) * 6.28; paPos[i * 3] = (hash(i + 1) - 0.5) * 24 + 0.5 * Math.sin(t * 0.3 + ph); paPos[i * 3 + 1] = 0.3 + ((hash(i + 2) * 17 + t * (0.1 + 0.08 * hash(i + 4))) % 17); paPos[i * 3 + 2] = (hash(i + 3) - 0.5) * 22 + 0.5 * Math.cos(t * 0.25 + ph); }
    paGeo.attributes.position.needsUpdate = true; particulas.visible = !corte;
    // ---- flashes e tremida
    for (const [t0, f] of [[L.EV.impacto, 0.7], [L.EV.barriga, 1.0], [L.EV.fundo, 1.0]]) if (t >= t0 && t < t0 + 0.6) flash = Math.max(flash, f * Math.exp(-(t - t0) * 6));
    const tre = 0.12 * flash;
    // ---- câmera, sol e pós
    camera.position.set(cam[0][0] + tre * Math.sin(t * 90), cam[0][1] + tre * Math.cos(t * 77), cam[0][2]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const foco = new THREE.Vector3(cam[1][0], 0, clamp(cam[1][2], -6, 6));
    sol.target.position.copy(foco); sol.position.set(foco.x - 16, 13, foco.z + 9);
    preench.target.position.copy(foco); preench.position.set(cam[0][0] + 4, 8, cam[0][2] + 6);
    ceu.position.copy(camera.position);
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    pos.render(scene, camera, { foco: cam[3] || dist, faixa: cam[4] || Math.max(3, dist * 0.75), maxBlur: 7 * (W / 1080) * (dist < 7 ? 1.2 : 0.8), aoRaio: 0.45, aoForca: 0.5 });
    return { canvas: glCanvas, info: { nome, flash, noite: false, vel: t >= L.EV.pulo && t < L.EV.impacto + 0.6 ? L.velKmh(Math.min(s, L.TQ)) : null, alt: Math.max(0, L.quedaY(s)) } };
  }
  return { renderFrame };
}
