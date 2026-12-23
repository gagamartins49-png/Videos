// ============================================================================
//  Cena 3D do Short "E se o Papai Noel tivesse só 1 hora para entregar todos os presentes do mundo?"
//  (Projeto E se? #032). Estilo low poly polido: céu noturno em degradê lilás com estrelas, lua e aurora,
//  trenó envernizado com renas e Papai Noel de veludo; o mundo passa por baixo (Polo Norte, Tóquio, Cairo,
//  Paris, Londres, Rio, Nova York, Cidade do México e a última casa). Rastro de luz, linhas de velocidade,
//  estrondos sônicos, chuva de presentes com brilhos, atrito com o ar (trenó em brasa, chamas, onda de
//  choque), fumaça, neve, interior aconchegante com lareira, árvore e relógio. Luz suave (PMREM), sombras,
//  AO e profundidade de campo (pos.js).
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import * as L from './linha.js';
import { criarNoel, criarRena, criarTreno } from './noel.js';
import { criarPos } from './pos.js';

const { clamp, smooth, lerp, EV } = L;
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
const LANCA = ['toquio', 'cairo', 'paris', 'londres', 'rio', 'novayork', 'mexico'];
const VEL_CIDADE = { toquio: 34, cairo: 34, paris: 30, londres: 14, rio: 34, novayork: 34, mexico: 30 };

export async function createScene({ width = 1080, height = 1920, quality = 1 }) {
  const W = Math.round(width * quality), H = Math.round(height * quality);
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const pos = criarPos(THREE, renderer, W, H);
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 420);
  const scene = new THREE.Scene();
  const liso = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o });
  const mesh = (geo, mat, x, y, z, par = scene, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; par.add(m); return m; };
  const pmesh = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const DOT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const FUMO = canvasTex(64, 64, (g) => { for (let k = 0; k < 6; k++) { const x = 20 + hash(k) * 24, y = 20 + hash(k + 9) * 24, r = 12 + hash(k + 3) * 10; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } });
  const FLAMA = canvasTex(64, 64, (g) => { g.save(); g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(40, 22, 54, 34, 52, 46); g.bezierCurveTo(50, 60, 14, 60, 12, 46); g.bezierCurveTo(10, 34, 24, 22, 32, 2); g.closePath(); g.clip();
    const gr = g.createRadialGradient(32, 46, 2, 32, 40, 34); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.restore(); });
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();

  // ------------------------------------------------------------ partículas genéricas (tamanho e cor por ponto)
  function criarPart(n, { aditivo = true, tex = DOT } = {}) {
    const geo = new THREE.BufferGeometry(); const p = new Float32Array(n * 3), c = new Float32Array(n * 4), s = new Float32Array(n);
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('cor', new THREE.BufferAttribute(c, 4)); geo.setAttribute('tam', new THREE.BufferAttribute(s, 1));
    const mat = new THREE.ShaderMaterial({ uniforms: { mapa: { value: tex }, esc: { value: H } }, transparent: true, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec4 cor; attribute float tam; uniform float esc; varying vec4 vC; void main(){ vC = cor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(600.0, tam * esc / max(0.1, -mv.z)); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D mapa; varying vec4 vC; void main(){ vec4 t = texture2D(mapa, vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y)); if (vC.a * t.a < 0.003) discard; gl_FragColor = vec4(vC.rgb, vC.a * t.a); }' });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
    const P = { pts, mat, p, c, s, n, k: 0,
      reset() { P.k = 0; }, add(x, y, z, r, g, b, a, tam) { if (P.k >= n) return; const i = P.k++; p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; c[i * 4] = r; c[i * 4 + 1] = g; c[i * 4 + 2] = b; c[i * 4 + 3] = a; s[i] = tam; },
      fim() { for (let i = P.k; i < n; i++) { c[i * 4 + 3] = 0; s[i] = 0; } geo.attributes.position.needsUpdate = geo.attributes.cor.needsUpdate = geo.attributes.tam.needsUpdate = true; } };
    return P;
  }

  // ------------------------------------------------------------ céu noturno (degradê, estrelas, aurora, brilho da lua)
  const LUA_DIR = new THREE.Vector3(-0.55, 0.42, -0.72).normalize();
  const ceuM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { aurora: { value: 1 }, ganho: { value: 1 }, tt: { value: 0 }, luaDir: { value: LUA_DIR }, quente: { value: 0 }, brasa: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float aurora; uniform float ganho; uniform float tt; uniform vec3 luaDir; uniform float quente; uniform float brasa; varying vec3 vDir;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 d = normalize(vDir); float y = d.y;
        vec3 hor = mix(vec3(0.27, 0.18, 0.36), vec3(0.42, 0.24, 0.26), quente);
        vec3 c = mix(hor, vec3(0.13, 0.12, 0.32), smoothstep(-0.02, 0.32, y)); c = mix(c, vec3(0.035, 0.045, 0.15), smoothstep(0.3, 0.95, y));
        c = mix(c, vec3(0.08, 0.07, 0.16), smoothstep(0.0, -0.4, y));
        // estrelas
        vec2 sp = vec2(atan(d.z, d.x) * 70.0, asin(clamp(y, -1.0, 1.0)) * 70.0); vec2 ci = floor(sp); vec2 f = fract(sp) - 0.5;
        float hh = h2(ci); vec2 off = (vec2(h2(ci + 3.1), h2(ci + 7.7)) - 0.5) * 0.6;
        float st = step(0.93, hh) * smoothstep(0.16, 0.0, length(f - off)) * (0.55 + 0.45 * sin(tt * 2.5 + hh * 80.0)) * smoothstep(0.02, 0.25, y);
        c += vec3(0.85, 0.9, 1.0) * st * (0.6 + 1.4 * step(0.985, hh));
        // aurora (cortinas verdes/ciano com franja rosa)
        float az = atan(d.x, -d.z);
        float yb = 0.2 + 0.07 * sin(az * 2.3 + tt * 0.25) + 0.03 * sin(az * 5.1 - tt * 0.4);
        float banda = exp(-pow((y - yb) / 0.09, 2.0)) + 0.6 * exp(-pow((y - yb - 0.12) / 0.06, 2.0));
        float cort = 0.45 + 0.55 * vn(vec2(az * 14.0 + tt * 0.3, tt * 0.2)); cort *= 0.6 + 0.4 * sin(az * 37.0 + sin(az * 6.0 + tt * 0.5) * 3.0);
        vec3 ca = mix(vec3(0.25, 1.0, 0.65), vec3(0.4, 0.75, 1.0), smoothstep(0.1, 0.35, y)); ca = mix(ca, vec3(1.0, 0.45, 0.8), smoothstep(0.3, 0.45, y));
        c += ca * banda * cort * aurora * 0.55 * smoothstep(0.0, 0.08, y);
        // brilho da lua
        float dl = max(dot(d, luaDir), 0.0); c += vec3(0.65, 0.7, 0.95) * (0.10 * pow(dl, 8.0) + 0.35 * pow(dl, 120.0));
        c += vec3(1.0, 0.45, 0.12) * brasa * (0.15 + 0.3 * smoothstep(0.2, -0.2, y));
        gl_FragColor = vec4(c * ganho, 1.0); }` });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(320, 48, 24), ceuM); ceu.renderOrder = -1; scene.add(ceu);
  const luaM = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff6e0, fog: false })); luaM.position.copy(LUA_DIR).multiplyScalar(290); ceu.add(luaM);
  for (const [x, y, r] of [[2.5, 3, 2.2], [-3, -2, 1.6], [3.5, -4, 1.2]]) { const cr = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: 0xe8dcc4, fog: false })); cr.position.copy(luaM.position).addScaledVector(LUA_DIR, -9.6); cr.lookAt(0, 0, 0); cr.translateX(x); cr.translateY(y); ceu.add(cr); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: 0xbfc8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.position.copy(luaM.position); halo.scale.setScalar(70); ceu.add(halo);
  scene.fog = new THREE.FogExp2(0x3a2c55, 0.006);
  { const envCena = new THREE.Scene(); envCena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), ceuM));
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 8), new THREE.MeshBasicMaterial({ color: [0xb8c4ff, 0xffc890, 0x9a8ad8, 0xffd8e8, 0x8adcc8][k] })); m.position.set(Math.cos(k * 1.3) * 8, 2 + k * 0.8, Math.sin(k * 1.3) * 8); envCena.add(m); }
    ceuM.uniforms.ganho.value = 2.4; const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envCena, 0.04).texture; ceuM.uniforms.ganho.value = 1; }
  const hemi = new THREE.HemisphereLight(0x7a7ad0, 0x221c30, 0.42); scene.add(hemi);
  const lua = new THREE.DirectionalLight(0xc4ccff, 1.25); lua.castShadow = true; lua.shadow.mapSize.set(2048, 2048); lua.shadow.bias = -0.0004; lua.shadow.normalBias = 0.03;
  Object.assign(lua.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 80 }); scene.add(lua, lua.target);
  const quenteL = new THREE.DirectionalLight(0xffb070, 0.45); scene.add(quenteL, quenteL.target);
  const luzFogo = new THREE.PointLight(0xff7a2a, 0, 14, 1.4); luzFogo.position.set(0, 1.0, -2.0); scene.add(luzFogo);
  const luzRastro = new THREE.PointLight(0xffd890, 0, 9, 1.6); luzRastro.position.set(0, 0.6, 2.2); scene.add(luzRastro);
  const luzLareira = new THREE.PointLight(0xff9a4a, 0, 9, 1.4); scene.add(luzLareira);
  const luzArvore = new THREE.PointLight(0xffd8a0, 0, 6, 1.5); scene.add(luzArvore);
  const luzCasa = new THREE.PointLight(0xffb060, 0, 14, 1.5); scene.add(luzCasa);

  // ------------------------------------------------------------ trenó, renas, Papai Noel
  const voo = new THREE.Group(); scene.add(voo);
  const T = criarTreno(THREE, caixaR); voo.add(T.root);
  const N = criarNoel(THREE, caixaR); N.root.scale.setScalar(0.9); voo.add(N.root);
  const SENTA = [0, 1.11 - 0.86 * 0.9, 0.36];
  const renas = []; for (const [x, z, f] of [[-0.42, -2.8, 0], [0.42, -2.8, 1.7], [-0.42, -4.4, 0.9], [0.42, -4.4, 2.6]]) { const r = criarRena(THREE); r.root.position.set(x, 0, z); r.base = [x, z]; r.fase = f; voo.add(r.root); renas.push(r); }
  const arreioM = new THREE.MeshPhysicalMaterial({ color: 0x9a1a28, roughness: 0.5, clearcoat: 0.5 });
  let tubos = [];
  // rastro de luz (fitas) + brilho
  const RS = 70;
  const fitaM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { forca: { value: 0 }, quente: { value: 0 }, tt: { value: 0 }, ganho: { value: 1 } },
    vertexShader: 'attribute vec2 uv2x; varying vec2 vU; void main(){ vU = uv2x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float forca; uniform float quente; uniform float tt; uniform float ganho; varying vec2 vU;
      void main(){ float u = vU.x, v = abs(vU.y * 2.0 - 1.0); float a = pow(1.0 - u, 1.3) * (1.0 - v * v) * forca * ganho; a *= 0.75 + 0.25 * sin(u * 60.0 - tt * 30.0);
        vec3 c = mix(vec3(1.0, 0.78, 0.3), vec3(1.0, 0.38, 0.62), smoothstep(0.08, 0.5, u)); c = mix(c, vec3(0.35, 0.65, 1.0), smoothstep(0.45, 0.95, u));
        c = mix(c, vec3(1.0, 0.45, 0.12), quente); c += vec3(1.0, 0.95, 0.8) * pow(1.0 - v, 8.0) * pow(1.0 - u, 3.0) * 0.6;
        gl_FragColor = vec4(c * a * 1.6, a); }` });
  const fitaG = fitaM.clone(); fitaG.uniforms = THREE.UniformsUtils.clone(fitaM.uniforms); fitaG.uniforms.ganho.value = 0.4;
  const fitas = [0, 1, 2, 3].map((f) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RS * 2 * 3), 3)); const uv = new Float32Array(RS * 2 * 2); for (let i = 0; i < RS; i++) { uv[i * 4] = uv[i * 4 + 2] = i / (RS - 1); uv[i * 4 + 1] = 0; uv[i * 4 + 3] = 1; } g.setAttribute('uv2x', new THREE.BufferAttribute(uv, 2));
    const idx = []; for (let i = 0; i < RS - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx); const m = new THREE.Mesh(g, f === 3 ? fitaG : fitaM); m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return m; });
  // linhas de velocidade
  const NL = 160, linG = new THREE.BufferGeometry(), linP = new Float32Array(NL * 6); linG.setAttribute('position', new THREE.BufferAttribute(linP, 3));
  const linM = new THREE.LineBasicMaterial({ color: 0xd8e4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const linhas = new THREE.LineSegments(linG, linM); linhas.frustumCulled = false; scene.add(linhas);
  // estrondo sônico: anel + cone de vapor
  const anelM = new THREE.MeshBasicMaterial({ color: 0xeaf2ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const aneis = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 8, 64), anelM.clone()); scene.add(m); return m; });
  const vaporM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { forca: { value: 0 }, tt: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float forca; uniform float tt; varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ float fr = 1.0 - abs(dot(vN, vV)); float a = pow(fr, 1.5) * forca * smoothstep(0.0, 0.35, vUv.y) * (0.75 + 0.25 * sin(vUv.x * 50.0 + tt * 9.0)); gl_FragColor = vec4(vec3(0.92, 0.95, 1.0), a * 0.65); }' });
  const vapor = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6.5, 48, 1, true), vaporM); vapor.rotation.x = -Math.PI / 2; vapor.position.set(0, 1.0, -0.6); vapor.renderOrder = 6; scene.add(vapor);
  // onda de choque do atrito (escudo de plasma à frente das renas)
  const choqueM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { forca: { value: 0 }, tt: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float forca; uniform float tt; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float fr = 1.0 - abs(dot(vN, vV)); float n = vn(vec2(vUv.x * 18.0, vUv.y * 6.0 - tt * 7.0)) * 0.6 + vn(vec2(vUv.x * 40.0, vUv.y * 14.0 - tt * 12.0)) * 0.4;
        float a = (0.25 + 0.9 * pow(fr, 1.2)) * (0.5 + 0.7 * n) * forca * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        vec3 c = mix(vec3(1.0, 0.95, 0.75), vec3(1.0, 0.45, 0.12), smoothstep(0.0, 0.6, vUv.y)); gl_FragColor = vec4(c * a * 3.0, a); }` });
  const pf = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pf.push(new THREE.Vector2(0.05 + 2.3 * Math.sqrt(u), u * 4.2)); }
  const choque = new THREE.Mesh(new THREE.LatheGeometry(pf, 48), choqueM); choque.rotation.x = Math.PI / 2; choque.position.set(0, 1.0, -5.6); choque.renderOrder = 6; scene.add(choque);
  // presentes (instanciados) com fitas
  const NPR = 48, PRC = [0xe8344a, 0xf2c040, 0x3ab8a0, 0xf088b0, 0x5a8ae8, 0x9ae0a8, 0xf4f0ea, 0xb070e0];
  const presI = new THREE.InstancedMesh(caixaR(0.42, 0.36, 0.42, 0.05, 3), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.38, clearcoat: 0.7 }), NPR);
  const fitaI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.39, 0.09), new THREE.MeshStandardMaterial({ color: 0xfff2c8, metalness: 0.5, roughness: 0.3 }), NPR);
  const fitaI2 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.39, 0.45), fitaI.material, NPR);
  for (const m of [presI, fitaI, fitaI2]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }
  { const cc = new THREE.Color(); for (let i = 0; i < NPR; i++) { presI.setColorAt(i, cc.setHex(PRC[i % PRC.length])); } presI.instanceColor.needsUpdate = true; }
  const dm = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  // partículas
  const brilhos = criarPart(900), chamasP = criarPart(700, { tex: FLAMA }), fumoP = criarPart(260, { aditivo: false, tex: FUMO }), neve = criarPart(900), rastroP = criarPart(220);

  // ------------------------------------------------------------ texturas de cidade
  const janTex = (quente) => canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 6; y < h - 6; y += 12) for (let x = 5; x < w - 5; x += 11) { if (hash(x * 3.1 + y * 7.7 + (quente ? 1 : 5)) < 0.55) { const v = hash(x + y * 1.3); g.fillStyle = quente ? (v < 0.7 ? '#ffd890' : '#ffeec8') : (v < 0.4 ? '#9ae8ff' : v < 0.7 ? '#ff9ad8' : '#fff0c8'); g.fillRect(x, y, 7, 7); } } });
  const paredeTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#d8d4d0'; g.fillRect(0, 0, w, h); for (let y = 6; y < h - 6; y += 12) for (let x = 5; x < w - 5; x += 11) { g.fillStyle = '#5a5868'; g.fillRect(x, y, 7, 7); } });
  const JQ = janTex(true), JN = janTex(false);
  const ruaTex = (cor, borda) => canvasTex(64, 64, (g, w, h) => { g.fillStyle = borda; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.fillRect(7, 7, 50, 50); g.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 80; i++) g.fillRect(7 + hash(i) * 48, 7 + hash(i + 50) * 48, 2, 2); }, [14, 34]);

  // cidade genérica: chão com ruas, prédios instanciados (laterais com janelas acesas, telhado liso), postes
  function cidade({ chao, borda, paredes, hmin, hmax, dens = 0.8, telhado = 0x4a4858, neon = false, livre = () => false, fx = 1 }) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const solo = mesh(new THREE.PlaneGeometry(140, 340), liso(0xffffff, { map: ruaTex(chao, borda), roughness: 0.85 }), 0, 0, -10, g, false); solo.rotation.x = -Math.PI / 2;
    const lots = [];
    for (let i = 0; i < 14; i++) for (let j = 0; j < 34; j++) { const cx = -65 + i * 10, cz = -175 + j * 10; const nb = hash(i * 31 + j * 7.3) < 0.35 ? 4 : 1;
      for (let b = 0; b < nb; b++) { const ox = nb > 1 ? (b % 2 - 0.5) * 4.2 : 0, oz = nb > 1 ? (Math.floor(b / 2) - 0.5) * 4.2 : 0; const x = cx + ox, z = cz + oz; if (livre(x, z) || hash(i * 13.7 + j * 3.1 + b * 5.9) > dens) continue;
        const s = nb > 1 ? 2.8 + hash(x + z) * 0.8 : 4.5 + hash(x * 2.1 + z) * 3; const hgt = lerp(hmin, hmax, Math.pow(hash(x * 1.7 + z * 2.9), 1.6)) * (nb > 1 ? 0.55 : 1); lots.push([x, z, s * (0.8 + 0.3 * hash(z)), hgt, s * (0.8 + 0.3 * hash(x)), hash(x * 5 + z)]); } }
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const lado = new THREE.MeshStandardMaterial({ color: 0xffffff, map: paredeTex, emissiveMap: neon ? JN : JQ, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: 0.7 });
    const topo = new THREE.MeshStandardMaterial({ color: telhado, roughness: 0.8 });
    const im = new THREE.InstancedMesh(geo, [lado, lado, topo, topo, lado, lado], lots.length); im.receiveShadow = true; g.add(im);
    const cc = new THREE.Color(); lots.forEach(([x, z, sx, h, sz, c], k) => { dm.position.set(x, 0, z); dm.rotation.set(0, 0, 0); dm.scale.set(sx, h, sz); dm.updateMatrix(); im.setMatrixAt(k, dm.matrix); im.setColorAt(k, cc.setHex(paredes[Math.floor(c * paredes.length)])); });
    // postes de luz nas ruas (pontos)
    const pp = []; for (let i = 0; i <= 14; i++) for (let z = -180; z < 160; z += 5) if (!livre(-70 + i * 10, z)) pp.push(-70 + i * 10, 0.6, z);
    for (let j = 0; j <= 34; j++) for (let x = -70; x < 70; x += 5) if (!livre(x, -180 + j * 10)) pp.push(x, 0.6, -180 + j * 10);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
    const lp = new THREE.Points(pg, new THREE.PointsMaterial({ map: DOT, color: neon ? 0xffc8f0 : 0xffc880, size: 2.4 * fx, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 })); g.add(lp);
    g.userData.lots = lots; return g;
  }
  const M = { pedra: liso(0xd8c8a8), areia: liso(0xe0c088, { roughness: 0.9 }), verm: new THREE.MeshPhysicalMaterial({ color: 0xd83a3a, roughness: 0.45, clearcoat: 0.4 }), telhaE: liso(0x3a4a48),
    ouroE: new THREE.MeshStandardMaterial({ color: 0xffd070, emissive: 0xffb040, emissiveIntensity: 1.1, metalness: 0.6, roughness: 0.3 }), agua: new THREE.MeshPhysicalMaterial({ color: 0x2a3a6a, roughness: 0.12, metalness: 0.3, clearcoat: 1 }),
    verde: liso(0x2f6a4a), grama: liso(0x2a5040, { roughness: 0.9 }), branco: liso(0xf0eee8), luzB: new THREE.MeshBasicMaterial({ color: 0xfff4d8 }) };
  const rio_ = (g, x, w, z0 = -180, z1 = 160, curva = 0) => { const sh = new THREE.Shape(); const n = 40; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n); sh.lineTo === undefined; const xx = x + curva * Math.sin(z * 0.02); if (i === 0) sh.moveTo(xx - w / 2, z); else sh.lineTo(xx - w / 2, z); } for (let i = n; i >= 0; i--) { const z = lerp(z0, z1, i / n); sh.lineTo(x + curva * Math.sin(z * 0.02) + w / 2, z); }
    const m = mesh(new THREE.ShapeGeometry(sh), M.agua, 0, 0.05, 0, g, false); m.rotation.x = Math.PI / 2; m.scale.y = 1; return m; };
  const marcoZ = (nome) => { const [, t0, t1] = L.CENAS.find((c) => c[0] === nome); const v = VEL_CIDADE[nome]; return -(-60 + (t1 - t0) * 0.55 * v); };

  // ---- Tóquio: torres com neon, pagode e portal torii
  const zT = marcoZ('toquio') - 40;
  const toquio = cidade({ chao: '#2a2a3a', borda: '#4a4a5c', paredes: [0xc8c8d8, 0xa8b0c8, 0xe0d8e8, 0x9aa0b8], hmin: 4, hmax: 22, dens: 0.85, telhado: 0x3a3a4a, neon: true, livre: (x, z) => Math.hypot(x + 6, z - zT) < 16 });
  { const g = toquio, px = -6, pz = zT; mesh(new THREE.CylinderGeometry(15, 15, 0.3, 40), M.grama, px, 0.15, pz, g, false);
    for (let k = 0; k < 5; k++) { const s = 1 - k * 0.15, y = k * 2.6; mesh(caixaR(4 * s, 2.2, 4 * s, 0.1, 2), M.verm, px, y + 1.1, pz, g); const r = mesh(new THREE.ConeGeometry(4.2 * s, 1.0, 4), M.telhaE, px, y + 2.55, pz, g); r.rotation.y = Math.PI / 4; r.scale.set(1.25, 1, 1.25); }
    mesh(new THREE.CylinderGeometry(0.08, 0.15, 3, 8), M.ouroE, px, 14.4, pz, g);
    for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.35, 0.4, 6, 12), M.verm, px + 9 + s * 2.6, 3, pz + 6, g);
    mesh(caixaR(7.6, 0.6, 0.8, 0.2, 2), M.verm, px + 9, 6.2, pz + 6, g); mesh(caixaR(6.4, 0.4, 0.6, 0.15, 2), M.verm, px + 9, 5.0, pz + 6, g);
    const lots = g.userData.lots; for (let k = 0; k < lots.length; k += 9) { const [x, z, sx, h] = lots[k]; const cor = [0xff4ab8, 0x4ae8ff, 0xffe04a, 0x8a6aff][k % 4]; mesh(new THREE.BoxGeometry(sx * 0.7, 0.8, 0.1), new THREE.MeshBasicMaterial({ color: cor }), x, h - 1.4, z + 0.55 * sx * 0.9 + 0.1, g, false); } }
  // ---- Cairo: pirâmides, Nilo, palmeiras, cúpulas
  const zC = marcoZ('cairo') - 45;
  const cairo = cidade({ chao: '#a88a5a', borda: '#8a7048', paredes: [0xe8d4b0, 0xf0e0c0, 0xd8c098, 0xe0c8a8], hmin: 2.5, hmax: 9, dens: 0.75, telhado: 0xd8c4a0, livre: (x, z) => x > 2 || Math.abs(x + 28) < 7 });
  { const g = cairo; const sol = mesh(new THREE.PlaneGeometry(70, 340), M.areia, 37, 0.02, -10, g, false); sol.rotation.x = -Math.PI / 2;
    for (const [x, z, s] of [[8, zC, 13], [21, zC - 14, 10], [4, zC - 24, 7]]) { const p = mesh(new THREE.ConeGeometry(s * 0.72, s * 0.95, 4), liso(0xe8c890, { roughness: 0.75, flatShading: true }), x, s * 0.475, z, g); p.rotation.y = Math.PI / 4; mesh(new THREE.ConeGeometry(s * 0.09, s * 0.12, 4), M.ouroE, x, s * 0.9, z, g).rotation.y = Math.PI / 4; }
    rio_(g, -28, 9, -180, 160, 3);
    for (let k = 0; k < 18; k++) { const x = -21 - hash(k) * 2 + (k % 2) * -16, z = -170 + k * 18; mesh(new THREE.CylinderGeometry(0.15, 0.22, 4, 6), liso(0x8a6a48), x, 2, z, g); for (let f = 0; f < 5; f++) { const fo = mesh(new THREE.ConeGeometry(0.5, 2.6, 4), M.verde, x, 4, z, g); fo.rotation.set(1.1, f * 1.256, 0); fo.translateY(1.1); } }
    for (let k = 0; k < 6; k++) { const x = -12 + (k % 3) * 4, z = zC + 30 - k * 24; mesh(new THREE.SphereGeometry(2.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), liso(0xe8dcc0), x, 6, z, g); mesh(new THREE.CylinderGeometry(2.4, 2.4, 6, 20), liso(0xe0d0b0), x, 3, z, g); mesh(new THREE.CylinderGeometry(0.4, 0.5, 11, 10), liso(0xf0e4c8), x + 3.4, 5.5, z, g); mesh(new THREE.ConeGeometry(0.55, 1.6, 10), M.ouroE, x + 3.4, 11.8, z, g); } }
  // ---- Paris: torre treliçada iluminada, rio, prédios creme com telhado azul-ardósia
  const zP = marcoZ('paris') - 45;
  const paris = cidade({ chao: '#4a4a52', borda: '#6a6a72', paredes: [0xf0e4cc, 0xe8dcc4, 0xf4ecd8], hmin: 6, hmax: 9, dens: 0.9, telhado: 0x5a6478, livre: (x, z) => Math.abs(x + 18 - 6 * Math.sin(z * 0.02)) < 7 || (Math.abs(x - 7) < 12 && Math.abs(z - zP) < 30) });
  { const g = paris; rio_(g, -18, 10, -180, 160, 6); const px = 7, pz = zP; const gr = mesh(new THREE.PlaneGeometry(20, 56), M.grama, px, 0.04, pz + 10, g, false); gr.rotation.x = -Math.PI / 2;
    const tor = new THREE.Group(); tor.position.set(px, 0, pz); g.add(tor); const tm = new THREE.MeshStandardMaterial({ color: 0xc8905a, emissive: 0xffa040, emissiveIntensity: 0.75, metalness: 0.4, roughness: 0.4 });
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); const cur = new THREE.CatmullRomCurve3([new THREE.Vector3(ca * 6.5, 0, sa * 6.5), new THREE.Vector3(ca * 4.2, 6, sa * 4.2), new THREE.Vector3(ca * 2.2, 12, sa * 2.2), new THREE.Vector3(ca * 1.0, 18, sa * 1.0), new THREE.Vector3(ca * 0.25, 26, sa * 0.25)]);
      tor.add(new THREE.Mesh(new THREE.TubeGeometry(cur, 40, 0.55, 6), tm)); for (let r = 0; r < 12; r++) { const p1 = cur.getPoint(r / 12), p2 = cur.getPoint((r + 1) / 12); const lat = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 4), tm); lat.position.copy(p1).add(p2).multiplyScalar(0.5); lat.lookAt(p2.x * -1, p2.y, p2.z * -1); lat.scale.y = p1.distanceTo(p2) * 1.6; tor.add(lat); } }
    for (const [y, s] of [[5.5, 9.5], [12, 5], [20, 2.4]]) tor.add(pmesh(new THREE.Mesh(caixaR(s, 0.5, s, 0.1, 2), tm), 0, y, 0));
    tor.add(pmesh(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.3, 4, 8), M.ouroE), 0, 28, 0));
    const arco = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.35, 8, 24, Math.PI), tm); arco.position.set(0, 2.2, 4.6); tor.add(arco); const a2 = arco.clone(); a2.position.set(4.6, 2.2, 0); a2.rotation.y = Math.PI / 2; tor.add(a2);
    tor.traverse((o) => { o.castShadow = true; }); }
  // ---- Londres: torre do relógio, parlamento, Tâmisa
  const zL = 26;
  const londres = cidade({ chao: '#3a3a44', borda: '#5a5a66', paredes: [0xd8c8a8, 0xc8a888, 0xb8988a, 0xe0d4c0], hmin: 5, hmax: 12, dens: 0.85, telhado: 0x4a4a58, livre: (x, z) => Math.abs(x + 22) < 8 || (x < -4 && x > -16 && Math.abs(z - zL) < 30) });
  { const g = londres; rio_(g, -22, 12, -180, 160, 0); const px = -9, pz = zL; const tm = liso(0xd8c08a, { roughness: 0.55 });
    mesh(caixaR(3.4, 26, 3.4, 0.08, 2), tm, px, 13, pz, g); mesh(caixaR(4.0, 4.6, 4.0, 0.08, 2), tm, px, 28.2, pz, g);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const rel = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffe8b0, emissiveIntensity: 1.5 })); rel.position.set(px + Math.sin(a) * 2.03, 28.4, pz + Math.cos(a) * 2.03); rel.rotation.y = a; g.add(rel);
      for (const [l, ang] of [[1.1, 0.3], [0.8, 2.2]]) { const pt = new THREE.Mesh(new THREE.BoxGeometry(0.1, l, 0.05), new THREE.MeshBasicMaterial({ color: 0x1a1a22 })); pt.position.set(Math.sin(ang) * l / 2, Math.cos(ang) * l / 2, 0.02); pt.rotation.z = -ang; rel.add(pt); } }
    mesh(caixaR(3.4, 3, 3.4, 0.08, 2), tm, px, 32, pz, g); const sp = mesh(new THREE.ConeGeometry(2.6, 6.5, 4), liso(0x4a6a68, { roughness: 0.5 }), px, 36.8, pz, g); sp.rotation.y = Math.PI / 4; mesh(new THREE.CylinderGeometry(0.06, 0.12, 2, 6), M.ouroE, px, 40.8, pz, g);
    for (let k = 0; k < 7; k++) { mesh(caixaR(5, 7, 9, 0.1, 2), tm, px - 2, 3.5, pz + 8 + k * 9, g); for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.5, 2.6, 4), tm, px - 2 + s * 2.2, 8.2, pz + 8 + k * 9 + 4, g); } }
  // ---- Rio: morros verdes, pão de açúcar, praia e mar
  const zR = marcoZ('rio') - 40;
  const rio = cidade({ chao: '#3a4448', borda: '#5a666a', paredes: [0xf4f0e8, 0xe8e0d0, 0xf0d8c8, 0xd8e8e8], hmin: 5, hmax: 18, dens: 0.8, telhado: 0x6a6a72, livre: (x, z) => x > 18 || (x < -20 && Math.abs(z - zR) < 60) });
  { const g = rio; const ar = mesh(new THREE.PlaneGeometry(10, 340), M.areia, 24, 0.03, -10, g, false); ar.rotation.x = -Math.PI / 2; const mar = mesh(new THREE.PlaneGeometry(60, 340), new THREE.MeshPhysicalMaterial({ color: 0x1e4a6a, roughness: 0.15, clearcoat: 1, metalness: 0.2 }), 59, 0.02, -10, g, false); mar.rotation.x = -Math.PI / 2;
    const morroM = liso(0x3a7a4a, { flatShading: true, roughness: 0.8 });
    for (const [x, z, s, h] of [[-38, zR, 16, 22], [-52, zR - 30, 20, 30], [-34, zR + 34, 12, 14], [-58, zR + 40, 18, 18]]) { const m = mesh(new THREE.IcosahedronGeometry(1, 2), morroM, x, 0, z, g); m.scale.set(s, h, s); }
    const pao = mesh(new THREE.SphereGeometry(1, 24, 16), liso(0x6a6a5a, { flatShading: true }), 46, 0, zR, g); pao.scale.set(7, 20, 8); mesh(new THREE.SphereGeometry(1, 16, 10), morroM, 46, 8, zR, g).scale.set(7.3, 10, 8.3);
    const pp = []; for (let z = -180; z < 160; z += 3) pp.push(19, 0.6, z); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: DOT, color: 0xffd890, size: 3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); }
  // ---- Nova York: arranha-céus, torre escalonada, parque com árvore de Natal
  const zN = marcoZ('novayork') - 38;
  const ny = cidade({ chao: '#33343c', borda: '#55566a', paredes: [0xb8b8c4, 0xd0c8c0, 0x9aa0ac, 0xc8ccd8], hmin: 8, hmax: 24, dens: 0.92, telhado: 0x3a3c48, livre: (x, z) => (Math.abs(x + 14) < 12 && Math.abs(z - zN - 10) < 34) || (Math.abs(x - 14) < 6 && Math.abs(z - zN) < 6) });
  { const g = ny; const pq = mesh(new THREE.PlaneGeometry(22, 66), M.grama, -14, 0.05, zN + 10, g, false); pq.rotation.x = -Math.PI / 2;
    const pin = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 2.6, 7).translate(0, 1.3, 0), liso(0x2a5a40), 90); g.add(pin); for (let k = 0; k < 90; k++) { dm.position.set(-24 + hash(k) * 20, 0, zN - 22 + hash(k + 40) * 64); const s = 0.7 + hash(k + 9) * 0.6; dm.scale.set(s, s, s); dm.updateMatrix(); pin.setMatrixAt(k, dm.matrix); }
    const rink = mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshPhysicalMaterial({ color: 0xd8e8ff, roughness: 0.05, clearcoat: 1 }), -10, 0.08, zN + 30, g, false); rink.rotation.x = -Math.PI / 2; rink.scale.set(1.4, 1, 1);
    const arv = new THREE.Group(); arv.position.set(-10, 0, zN + 22); g.add(arv); for (let k = 0; k < 4; k++) arv.add(pmesh(new THREE.Mesh(new THREE.ConeGeometry(3.2 - k * 0.7, 3.2, 10), liso(0x2a6a4a)), 0, 2 + k * 2.1, 0));
    arv.add(pmesh(new THREE.Mesh(new THREE.OctahedronGeometry(0.7), M.ouroE), 0, 10.4, 0));
    const tm = new THREE.MeshStandardMaterial({ color: 0xd8d0c4, map: paredeTex, emissiveMap: JQ, emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.5 });
    for (const [h, s, y0] of [[16, 6, 0], [6, 4.4, 16], [4, 3, 22], [3, 2, 26]]) mesh(new THREE.BoxGeometry(s, h, s), tm, 14, y0 + h / 2, zN, g);
    mesh(new THREE.CylinderGeometry(0.06, 0.35, 6, 8), liso(0xe0e0e8, { metalness: 0.8, roughness: 0.2 }), 14, 32, zN, g); mesh(new THREE.SphereGeometry(0.5, 12, 8), M.luzB, 14, 29, zN, g); }
  // ---- Cidade do México: catedral com cúpula e torres, praça, casas coloridas
  const zM = marcoZ('mexico') - 22;
  const mexico = cidade({ chao: '#4a4448', borda: '#6a6268', paredes: [0xf08aa8, 0xf2c860, 0x5ac8c0, 0xf09a5a, 0xa88ae0, 0xf4ece0], hmin: 3, hmax: 8, dens: 0.85, telhado: 0xb86a4a, livre: (x, z) => Math.abs(x - 6) < 14 && Math.abs(z - zM) < 22 });
  { const g = mexico, px = 6, pz = zM; const pr = mesh(new THREE.PlaneGeometry(26, 42), liso(0x8a8288, { roughness: 0.85 }), px, 0.04, pz, g, false); pr.rotation.x = -Math.PI / 2;
    const cm = liso(0xd8b898, { roughness: 0.6 }); mesh(caixaR(9, 9, 18, 0.1, 2), cm, px - 4, 4.5, pz - 12, g);
    for (const s of [-1, 1]) { mesh(caixaR(3.6, 16, 3.6, 0.1, 2), cm, px - 4 + s * 4.6, 8, pz - 3.6, g); mesh(new THREE.SphereGeometry(1.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.ouroE, px - 4 + s * 4.6, 16, pz - 3.6, g); }
    mesh(new THREE.CylinderGeometry(3, 3, 3, 20), cm, px - 4, 10.5, pz - 14, g); mesh(new THREE.SphereGeometry(3.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), liso(0x5a8aa8, { roughness: 0.4 }), px - 4, 12, pz - 14, g); mesh(new THREE.ConeGeometry(0.5, 2, 8), M.ouroE, px - 4, 15.6, pz - 14, g);
    const pp = []; for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2; pp.push(px + Math.cos(a) * 11, 0.6, pz + Math.sin(a) * 18); } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: DOT, color: 0xffd0a0, size: 3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); }
  const CID = { toquio, cairo, paris, londres, rio, novayork: ny, mexico };

  // ------------------------------------------------------------ Polo Norte e vila final (neve, pinheiros, casas)
  const neveM = new THREE.MeshStandardMaterial({ color: 0xd4dcf4, roughness: 0.85 });
  const pinheiroGeo = (() => { const gs = []; return null; })();
  function pinheiro(par, x, z, s = 1, luzes = false) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); par.add(g); mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.8, 8), liso(0x6a4a34), 0, 0.4, 0, g);
    for (let k = 0; k < 3; k++) { mesh(new THREE.ConeGeometry(1.3 - k * 0.32, 1.5, 9), liso(0x2a6248, { roughness: 0.7 }), 0, 1.2 + k * 0.85, 0, g); mesh(new THREE.ConeGeometry(1.0 - k * 0.3, 0.6, 9), neveM, 0, 1.75 + k * 0.85, 0, g); }
    if (luzes) for (let k = 0; k < 14; k++) { const a = k * 2.2, y = 0.8 + (k / 14) * 2.6, r = 1.15 - (k / 14) * 0.85; mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: [0xff5a5a, 0xffd04a, 0x5ad8ff, 0x7aff9a][k % 4] }), Math.cos(a) * r, y, Math.sin(a) * r, g, false); }
    return g; }
  function casinha(par, x, z, ry, s, cor, chamine = false) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); par.add(g);
    mesh(caixaR(4, 2.8, 3.4, 0.08, 3), liso(cor, { roughness: 0.7 }), 0, 1.4, 0, g);
    const tel = new THREE.Shape(); tel.moveTo(-2.4, 0); tel.lineTo(0, 1.9); tel.lineTo(2.4, 0); tel.lineTo(-2.4, 0);
    const tg = new THREE.ExtrudeGeometry(tel, { depth: 3.9, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }); tg.translate(0, 0, -1.95); mesh(tg, liso(0x8a3a3a), 0, 2.8, 0, g);
    const nv = new THREE.ExtrudeGeometry(tel, { depth: 4.0, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3 }); nv.translate(0, 0, -2.0); const n = mesh(nv, neveM, 0, 2.95, 0, g); n.scale.set(1.0, 0.95, 1);
    const jm = new THREE.MeshStandardMaterial({ color: 0xffd890, emissive: 0xffb050, emissiveIntensity: 1.6 });
    for (const xx of [-1.1, 1.1]) { mesh(caixaR(0.75, 0.8, 0.08, 0.03, 2), jm, xx, 1.6, 1.72, g, false); mesh(caixaR(0.95, 0.1, 0.12, 0.03, 2), neveM, xx, 1.15, 1.76, g, false); }
    mesh(caixaR(0.8, 1.5, 0.1, 0.04, 2), liso(0x5a2a1e), 0, 0.75, 1.72, g, false); const gl = mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 20), liso(0x2a6a3a), 0, 1.15, 1.8, g, false);
    if (chamine) { mesh(caixaR(0.6, 1.6, 0.6, 0.05, 2), liso(0x8a5a4a), 1.2, 4.2, -0.4, g); mesh(caixaR(0.75, 0.15, 0.75, 0.05, 2), neveM, 1.2, 5.05, -0.4, g); }
    return g; }
  const polo = new THREE.Group(); scene.add(polo);
  { const sol = mesh(new THREE.PlaneGeometry(400, 400, 60, 60), neveM, 0, 0, 0, polo, false); sol.rotation.x = -Math.PI / 2; const pa = sol.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); const d = Math.hypot(x, y); pa.setZ(i, d < 18 ? 0 : (Math.sin(x * 0.05) + Math.cos(y * 0.04)) * 2.2 * smooth(18, 60, d)); } sol.geometry.computeVertexNormals();
    casinha(polo, -11, -15, 0.5, 1.6, 0xb83a3a, true); casinha(polo, 8, -14, -0.4, 1.3, 0x3a7a5a); casinha(polo, -14, -26, 0.2, 1.4, 0xd8b070, true);
    for (let k = 0; k < 40; k++) { const a = hash(k) * Math.PI * 2, r = 12 + hash(k + 7) * 50; const x = Math.cos(a) * r, z = Math.sin(a) * r - 10; if (Math.abs(x) < 4 && z > -60) continue; pinheiro(polo, x, z, 1.2 + hash(k + 3) * 1.4, k % 3 === 0); }
    const poste = new THREE.Group(); poste.position.set(4.2, 0, -3.5); polo.add(poste); const pt = canvasTex(64, 256, (g) => { for (let y = -64; y < 320; y += 32) { g.fillStyle = '#e83a3a'; g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 32); g.lineTo(64, y + 48); g.lineTo(0, y + 16); g.fill(); } }); const pb = mesh(new THREE.CylinderGeometry(0.14, 0.14, 3, 16), new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: pt, roughness: 0.3, clearcoat: 1 }), 0, 1.5, 0, poste); mesh(new THREE.SphereGeometry(0.25, 16, 12), M.ouroE, 0, 3.1, 0, poste); }
  const vila = new THREE.Group(); vila.visible = false; scene.add(vila);
  const CASA_F = [-6.2, 0, -6.5];
  { const sol = mesh(new THREE.PlaneGeometry(300, 300, 40, 40), neveM, 0, 0, 0, vila, false); sol.rotation.x = -Math.PI / 2;
    casinha(vila, CASA_F[0], CASA_F[2], 0.45, 1.5, 0xc89a6a, true);
    for (const [x, z, r, c] of [[12, -18, -0.3, 0x8ab0c8], [-22, -30, 0.4, 0xd88a8a], [18, -44, -0.2, 0xe8d0a0], [-30, -60, 0.6, 0x9ac89a], [26, -80, 0.1, 0xc8a8d8], [-14, -96, 0.3, 0xe8c070], [8, -120, -0.5, 0xb8c8e8], [-26, -140, 0.2, 0xd8a890]]) casinha(vila, x, z, r, 1.3, c, true);
    for (let k = 0; k < 46; k++) { const x = (hash(k * 3.3) - 0.5) * 90, z = -hash(k * 5.1) * 170 + 10; if (Math.abs(x) < 4.5 || Math.hypot(x - CASA_F[0], z - CASA_F[2]) < 5) continue; pinheiro(vila, x, z, 1 + hash(k) * 1.2, k % 2 === 0); }
    for (let k = 0; k < 9; k++) { const x = CASA_F[0] + 3.5 + k * 0.9; mesh(caixaR(0.12, 0.8, 0.12, 0.03, 2), liso(0x8a6a4a), x, 0.4, -2.2, vila); }
    mesh(caixaR(8, 0.08, 0.06, 0.02, 2), liso(0x8a6a4a), CASA_F[0] + 7.1, 0.6, -2.2, vila); }
  const oceano = mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshPhysicalMaterial({ color: 0x18204a, roughness: 0.2, metalness: 0.3, clearcoat: 1 }), 0, 0, 0, scene, false); oceano.rotation.x = -Math.PI / 2;
  // camada de nuvens (acelera / fogo)
  const NN = 120, nuvI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0xd8dcf4, roughness: 0.95, flatShading: true }), NN); nuvI.frustumCulled = false; scene.add(nuvI);
  const nuvD = Array.from({ length: NN }, (_, i) => [(hash(i * 1.3) - 0.5) * 140, (hash(i * 2.7) - 0.5) * 3, hash(i * 3.9) * 300, 2.5 + hash(i * 4.4) * 5]);

  // ------------------------------------------------------------ interior da última casa (x = 200)
  const IX = 200, interior = new THREE.Group(); interior.visible = false; scene.add(interior);
  const relCanvas = canvasTex(256, 256); const relCtx = relCanvas.userData.g;
  { const pisoT = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) { g.fillStyle = y % 2 ? '#8a5a3a' : '#9a6844'; g.fillRect(0, y * 32, w, 32); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y * 32, w, 2); for (let k = 0; k < 3; k++) g.fillRect(((y * 97 + k * 85) % 256), y * 32, 2, 32); } }, [3, 3]);
    const piso = mesh(new THREE.PlaneGeometry(9, 9), liso(0xffffff, { map: pisoT, roughness: 0.45 }), IX, 0, 0, interior, false); piso.rotation.x = -Math.PI / 2;
    const papel = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7a2e3a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,220,180,0.14)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 10, h); for (let y = 16; y < h; y += 32) for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } }, [4, 2]);
    const pm = liso(0xffffff, { map: papel, roughness: 0.8 });
    mesh(new THREE.BoxGeometry(9, 4, 0.2), pm, IX, 2, -2.7, interior); const pe = mesh(new THREE.BoxGeometry(0.2, 4, 6), pm, IX - 3.2, 2, 0.3, interior);
    mesh(new THREE.BoxGeometry(9, 0.25, 0.1), liso(0xe8dcc8), IX, 0.12, -2.58, interior);
    // janela com neve lá fora
    const jan = mesh(new THREE.PlaneGeometry(1.4, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a2050'); gr.addColorStop(1, '#5a5a9a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#e8ecff'; g.fillRect(0, h * 0.8, w, h * 0.2); for (let i = 0; i < 60; i++) { g.globalAlpha = 0.8; g.beginPath(); g.arc(hash(i) * w, hash(i + 9) * h * 0.8, 1 + hash(i + 3) * 2, 0, 7); g.fill(); } }) }), IX - 3.08, 1.8, 0.6, interior, false); jan.rotation.y = Math.PI / 2;
    for (const [w, h, y, z] of [[0.1, 1.8, 1.8, 0.6 - 0.75], [0.1, 1.8, 1.8, 0.6 + 0.75], [0.1, 0.1, 2.65, 0.6], [0.1, 0.12, 0.95, 0.6], [0.1, 1.6, 1.8, 0.6]]) mesh(new THREE.BoxGeometry(0.12, h, z === 0.6 && h < 1 ? 1.6 : 0.08), liso(0xf0e8dc), IX - 3.04, y, z, interior);
    // lareira
    const pedra = liso(0xa89888, { roughness: 0.85 }); mesh(caixaR(2.4, 1.5, 0.6, 0.06, 2), pedra, IX - 0.9, 0.75, -2.35, interior); mesh(caixaR(2.7, 0.14, 0.75, 0.04, 2), liso(0x6a4a34), IX - 0.9, 1.55, -2.3, interior);
    mesh(caixaR(1.2, 0.9, 0.3, 0.05, 2), liso(0x3a1a10, { emissive: 0xff5a10, emissiveIntensity: 0.25 }), IX - 0.9, 0.5, -2.1, interior, false);
    const brasaG = mesh(new THREE.PlaneGeometry(1.1, 0.8), new THREE.MeshBasicMaterial({ map: DOT, color: 0xff7a20, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), IX - 0.9, 0.42, -1.94, interior, false);
    for (let k = 0; k < 3; k++) { const l = mesh(new THREE.CapsuleGeometry(0.06, 0.5, 4, 8), liso(0x5a3420), IX - 1.1 + k * 0.2, 0.12 + (k % 2) * 0.06, -2.02, interior); l.rotation.z = Math.PI / 2 + (k - 1) * 0.3; }
    const fogoL = mesh(new THREE.ConeGeometry(0.22, 0.5, 10), new THREE.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), IX - 0.9, 0.38, -1.98, interior, false); fogoL.userData.fogo = true;
    for (let k = 0; k < 3; k++) { const m = mesh(new THREE.CapsuleGeometry(0.1, 0.24, 4, 8), new THREE.MeshPhysicalMaterial({ color: [0xd83a3a, 0x3a8a5a, 0xf4f0ea][k], roughness: 0.8, sheen: 0.6 }), IX - 1.6 + k * 0.7, 1.22, -1.94, interior); }
    const rel = mesh(new THREE.CircleGeometry(0.34, 40), new THREE.MeshStandardMaterial({ map: relCanvas, emissive: 0xffffff, emissiveMap: relCanvas, emissiveIntensity: 0.35, roughness: 0.4 }), IX - 0.9, 2.05, -2.58, interior, false);
    mesh(new THREE.TorusGeometry(0.36, 0.04, 10, 40), new THREE.MeshStandardMaterial({ color: 0xd8a84a, metalness: 0.8, roughness: 0.3 }), IX - 0.9, 2.05, -2.57, interior, false);
    // árvore de Natal com luzes e estrela
    const arv = pinheiro(interior, IX + 1.5, -1.5, 0.82, true); arv.children.forEach((m) => { if (m.material === neveM) m.visible = false; });
    mesh(new THREE.OctahedronGeometry(0.16), M.ouroE, IX + 1.5, 3.15, -1.5, interior);
    for (let k = 0; k < 5; k++) { const p = mesh(caixaR(0.38, 0.3, 0.38, 0.04, 2), new THREE.MeshPhysicalMaterial({ color: PRC[(k + 2) % 8], roughness: 0.4, clearcoat: 0.6 }), IX + 1.0 + (k % 3) * 0.55, 0.15, -1.0 - Math.floor(k / 3) * 0.6 - (k % 2) * 0.1, interior); p.rotation.y = k * 0.6; }
    // poltrona e tapete
    const tap = mesh(new THREE.CircleGeometry(1.6, 40), liso(0x2a5a4a, { roughness: 0.95 }), IX + 0.2, 0.01, -0.1, interior, false); tap.rotation.x = -Math.PI / 2; tap.scale.set(1.3, 1, 1);
    const pol = new THREE.Group(); pol.position.set(IX - 1.6, 0, -0.9); pol.rotation.y = 0.5; interior.add(pol); const vel = new THREE.MeshPhysicalMaterial({ color: 0x3a5a8a, roughness: 0.8, sheen: 0.7, sheenColor: new THREE.Color(0x9ab8ff) });
    mesh(caixaR(1.1, 0.45, 0.95, 0.12, 3), vel, 0, 0.35, 0, pol); mesh(caixaR(1.1, 0.95, 0.25, 0.12, 3), vel, 0, 0.8, -0.4, pol); for (const s of [-1, 1]) mesh(caixaR(0.22, 0.65, 0.95, 0.1, 3), vel, s * 0.55, 0.5, 0, pol);
    // biscoitos e leite
    mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.14, 12), M.branco, IX - 0.35, 1.69, -2.25, interior); mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16), M.branco, IX - 0.1, 1.63, -2.25, interior); }
  const presFinal = new THREE.Group(); interior.add(presFinal);
  { mesh(caixaR(0.42, 0.36, 0.42, 0.05, 3), new THREE.MeshPhysicalMaterial({ color: 0xe8344a, roughness: 0.38, clearcoat: 0.7 }), 0, 0, 0, presFinal); mesh(new THREE.BoxGeometry(0.45, 0.39, 0.09), fitaI.material, 0, 0, 0, presFinal); mesh(new THREE.BoxGeometry(0.09, 0.39, 0.45), fitaI.material, 0, 0, 0, presFinal);
    for (const s of [-1, 1]) { const l = mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 16), fitaI.material, s * 0.06, 0.22, 0, presFinal); l.rotation.y = Math.PI / 2; l.rotation.x = s * 0.6; } }
  function desenhaRelogio(t) { const g = relCtx, s = 256; g.clearRect(0, 0, s, s); g.fillStyle = '#f8f0dc'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#3a2a20'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 30px serif';
    for (let k = 1; k <= 12; k++) { const a = k / 12 * Math.PI * 2; g.fillText(String(k), 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); }
    const seg = t >= EV.presente + 1 ? 60 : 59, mn = 59 + (seg >= 60 ? 1 : 0) * 0;
    const mao = (a, l, w, c) => { g.save(); g.translate(128, 128); g.rotate(a); g.fillStyle = c; g.fillRect(-w / 2, -l, w, l + 14); g.restore(); };
    mao((11 + 59.98 / 60) / 12 * Math.PI * 2, 58, 9, '#2a1e18'); mao((seg >= 60 ? 60 : 59.9) / 60 * Math.PI * 2, 86, 6, '#2a1e18'); mao(seg / 60 * Math.PI * 2, 96, 3, '#d83a3a');
    g.fillStyle = '#d83a3a'; g.beginPath(); g.arc(128, 128, 8, 0, 7); g.fill(); relCanvas.needsUpdate = true; }

  // ------------------------------------------------------------ poses do Papai Noel
  const poseSentado = (o) => Object.assign({ y: 0, lL: -1.45, lR: -1.45, kL: 1.35, kR: 1.35, lLz: 0.12, lRz: 0.12, aLx: -1.0, aRx: -1.0, aLz: 0.3, aRz: 0.3, eL: 0.7, eR: 0.7, torso: 0.05 }, o);
  let ultimoNome = '';

  function renderFrame(t) {
    const sh = L.shot(t), nome = sh.nome, cam = (typeof window !== 'undefined' && window.__camOv) || sh.cam;
    const cid = L.CIDADE[nome] || (nome === 'enquete' ? 'vila' : null);
    const dentro = nome === 'entrega' || nome === 'exausto';
    const alt = L.alt(t), chaoY = -alt, kc = L.cansaco(t), cal = L.calor(t), chm = L.chamas(t), fum = L.fumaca(t);
    const voando = !dentro && !(nome === 'pousa' || nome === 'enquete') && !((nome === 'gancho' || nome === 'volta') && t < EV.decola) && nome !== 'volta';
    // velocidade visual (0..1) para rastro / linhas
    const vv = nome === 'gancho' ? smooth(EV.decola, 3.2, t) * 0.5 : nome === 'apresenta' ? 0.55 : nome === 'acelera' ? 0.5 + 0.5 * smooth(8.5, 13, t) : nome === 'fogo' ? 1 : LANCA.includes(nome) ? 0.85 : nome === 'chega' ? 0.8 * (1 - smooth(41.5, 44.2, t)) : 0;
    // ---- visibilidade dos cenários
    polo.visible = cid === 'polo'; vila.visible = cid === 'vila'; interior.visible = dentro;
    for (const k in CID) CID[k].visible = cid === k;
    oceano.visible = nome === 'acelera' || nome === 'fogo'; nuvI.visible = oceano.visible;
    voo.visible = !dentro;
    // ---- posição dos chãos (o mundo passa por baixo do trenó)
    if (polo.visible) { const d = t < 60.6 && t > EV.decola ? 6 * Math.pow(t - EV.decola, 1.6) : 0; polo.position.set(0, chaoY, d); }
    if (cid && CID[cid]) { const v = VEL_CIDADE[cid]; CID[cid].position.set(0, chaoY, -60 + (t - sh.t0) * v); }
    if (vila.visible) { const p = nome === 'chega' ? 1 - Math.pow(1 - clamp((t - 41) / 3.2), 2.2) : 1; vila.position.set(0, chaoY, -110 * (1 - p)); }
    oceano.position.y = chaoY;
    if (nuvI.visible) { const v = nome === 'fogo' ? 120 : 30 + 90 * smooth(8, 13, t); for (let i = 0; i < NN; i++) { const d = nuvD[i]; const z = ((d[2] + t * v) % 300) - 220; dm.position.set(d[0], -14 + d[1], z); dm.rotation.set(0, i, 0); dm.scale.set(d[3] * 1.8, d[3] * 0.6, d[3]); dm.updateMatrix(); nuvI.setMatrixAt(i, dm.matrix); } nuvI.instanceMatrix.needsUpdate = true; }
    // ---- céu, névoa, luz
    ceuM.uniforms.tt.value = t; ceuM.uniforms.aurora.value = cid === 'polo' ? 1 : cid === 'vila' ? 0.6 : nome === 'acelera' ? 0.5 : 0.25;
    ceuM.uniforms.quente.value = LANCA.includes(nome) ? 0.6 : 0; ceuM.uniforms.brasa.value = nome === 'fogo' ? chm * 0.3 : 0;
    scene.fog.density = dentro ? 0.0 : cid === 'polo' || cid === 'vila' ? 0.012 : LANCA.includes(nome) ? 0.007 : nome === 'fogo' ? 0.0015 : 0.004;
    scene.fog.color.setHex(LANCA.includes(nome) ? 0x3a2a48 : 0x2c2650);
    lua.intensity = dentro ? 0.15 : nome === 'fogo' ? 0.8 : 1.25; hemi.intensity = dentro ? 0.18 : nome === 'fogo' ? 0.22 : 0.42; nuvI.material.color.setHex(nome === 'fogo' ? 0x6a6a98 : 0xd8dcf4); quenteL.intensity = dentro ? 0.0 : LANCA.includes(nome) ? 0.7 : 0.35;
    luzLareira.intensity = dentro ? 9 + 2.5 * Math.sin(t * 13) * Math.sin(t * 7.3) : 0; luzLareira.position.set(IX - 0.9, 0.6, -1.4);
    luzArvore.intensity = dentro ? 4 : 0; luzArvore.position.set(IX + 1.5, 1.6, -0.9);
    luzCasa.intensity = cid === 'vila' ? 18 : 0; luzCasa.position.set(CASA_F[0] + 1.5, 1.5, CASA_F[2] + 3.5 + vila.position.z);
    // ---- grupo do voo (balanço, inclinação)
    const bob = voando ? 0.12 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 3.3 + 1) : 0;
    const tremeFogo = nome === 'fogo' ? 0.02 * chm : 0;
    voo.position.set(tremeFogo * Math.sin(t * 53), bob + tremeFogo * Math.sin(t * 61), 0);
    voo.rotation.set(nome === 'gancho' ? -0.12 * smooth(EV.decola, 2.2, t) * (1 - smooth(2.6, 3.8, t)) : nome === 'chega' ? 0.05 - 0.12 * smooth(43, 44, t) : 0, 0, voando ? 0.05 * Math.sin(t * 0.9) : 0);
    // renas
    renas.forEach((r, i) => { const ff = voando ? 1 - 0.3 * kc : (nome === 'pousa' || nome === 'enquete') ? 0 : t < EV.decola ? 0.15 * smooth(0.6, EV.decola, t) : 0; r.anda(t * (voando ? 1.15 - 0.3 * kc : 1), r.fase, ff);
      r.root.position.set(r.base[0], voando ? 0.25 + 0.12 * (i >> 1) + 0.06 * Math.sin(t * 2 + i) : 0, r.base[1]);
      if (!voando && (nome === 'pousa' || nome === 'enquete')) { r.pescoco.rotation.x = 0.35 + 0.05 * Math.sin(t * 4 + i); r.corpo.position.y = 0.95 + 0.015 * Math.sin(t * 6 + i); } });
    // ---- Papai Noel
    if (dentro) { interior.add(N.root); } else { voo.add(N.root); N.root.position.set(...SENTA); N.root.rotation.set(0, Math.PI, 0); }
    const vento = voando ? clamp(vv * 1.2) : 0;
    let P;
    if (nome === 'gancho' || nome === 'volta') { const d = nome === 'volta' ? 0 : smooth(EV.decola - 0.4, EV.decola, t); P = poseSentado({ aRx: -1.0 - 1.9 * d * (t < 3.2 ? 1 : 1 - smooth(3.2, 3.8, t)), aRz: 0.3 + 0.3 * d, eR: 0.7 - 0.5 * d, head: -0.08, headY: 0.15 * Math.sin(t * 1.5), torso: 0.08 * d }); }
    else if (nome === 'apresenta') P = poseSentado({ headY: -0.4 + 0.4 * smooth(5, 6, t), head: 0.1, aLx: -1.1, aRx: -1.1 });
    else if (nome === 'acelera') { const g = smooth(8.4, 10, t); P = poseSentado({ torso: -0.35 * g, head: -0.25 * g, aLx: -1.2 - 0.3 * g, aRx: -1.2 - 0.3 * g, eL: 0.3, eR: 0.3, hipX: -0.05 * g, olhos: 1 - 0.5 * g }); }
    else if (LANCA.includes(nome)) { const per = 0.42 + 0.25 * kc, ph = ((t - sh.t0) % per) / per, joga = ph < 0.6 ? smooth(0, 0.6, ph) : 1 - smooth(0.6, 1, ph);
      P = poseSentado({ torsoY: -0.35 + 0.5 * joga, torso: 0.1 + 0.15 * kc, aRx: -2.7 + 1.8 * joga, aRz: 0.5, eR: 0.3 + 0.5 * (1 - joga), aLx: -1.0, aLz: 0.25, head: 0.25 + 0.15 * kc, headY: 0.3, olhos: 1 - 0.45 * kc }); }
    else if (nome === 'fogo') { const a = smooth(28.0, 29.8, t); P = poseSentado({ torso: 0.2 - 0.35 * a, head: 0.15 - 0.25 * a, headY: 0.25 * Math.sin(t * 2.5) * a, aLx: -1.4 - 0.6 * a, aRx: -1.4 - 0.6 * a, aLz: 0.3 + 0.35 * a, aRz: 0.3 + 0.35 * a, eL: 0.8 + 0.6 * a, eR: 0.8 + 0.6 * a, olhos: 1 + 0.25 * a, boca: 0.9 * a }); }
    else if (nome === 'chega') { const f = smooth(41.4, 42.2, t); P = poseSentado({ torso: -0.4 * f, head: -0.1 * f, aLx: -0.7 - 0.2 * f, aRx: -0.7 - 0.2 * f, eL: 1.4 * f + 0.5, eR: 1.4 * f + 0.5, olhos: 0.6 }); }
    else if (nome === 'pousa' || nome === 'enquete') { const r = Math.sin(t * 3.2); P = poseSentado({ torso: -0.1 + 0.04 * r, head: 0.28, headY: 0.2, headZ: 0.22, aLx: -0.1, aRx: -0.1, aLz: 0.55, aRz: 0.55, eL: 0.15, eR: 0.15, olhos: 0.3, boca: 0.6 + 0.4 * Math.abs(r), hipX: -0.18 + 0.02 * r, lLz: 0.3, lRz: 0.3 }); }
    else if (nome === 'entrega') { N.root.position.set(IX + 0.45, 0, -1.15); N.root.rotation.set(0, 1.0, 0); N.root.scale.setScalar(0.9);
      const st = smooth(48.2, 49.0, t), solta = smooth(EV.presente - 0.4, EV.presente + 0.1, t), volta_ = smooth(EV.presente + 0.4, EV.presente + 1.2, t);
      P = { y: -0.52, lL: -1.45, kL: 1.5, lR: 0.25, kR: 1.75, torso: 0.5 * st + 0.15 * solta - 0.35 * volta_, head: 0.45 - 0.5 * volta_, headY: -0.1, aLx: -1.0 - 0.3 * solta + 0.7 * volta_, aRx: -1.0 - 0.3 * solta + 0.7 * volta_, aLz: 0.08, aRz: 0.08, eL: 0.7 - 0.3 * solta, eR: 0.7 - 0.3 * solta, olhos: 0.55 + 0.35 * volta_, lLz: 0.1, lRz: 0.05 }; }
    else if (nome === 'exausto') { N.root.position.set(IX - 0.75, 0, -0.35); N.root.rotation.set(0, 0.75, 0); const r = Math.sin(t * 2.6), pis = smooth(53.8, 54.0, t) * (1 - smooth(54.15, 54.35, t));
      P = { y: -0.73, lL: -1.4, lR: -1.32, kL: 0.15, kR: 0.35, lLz: 0.25, lRz: 0.2, torso: -0.42 + 0.03 * r, hipX: -0.05, head: 0.35 + 0.05 * r, headZ: 0.12, aLx: 0.15, aRx: 0.15, aLz: 0.55, aRz: 0.55, eL: 0.4, eR: 0.4, olhos: 0.28 * (1 - pis) + 0.05, boca: 0.5 + 0.3 * Math.abs(r) }; }
    else P = poseSentado({});
    P.t = t; P.vento = vento; N.pose(P); N.root.updateMatrixWorld(true);
    // ---- trenó (brasa) e fumaça
    T.corpoMat.emissiveIntensity = 1.0 * cal * (0.85 + 0.15 * Math.sin(t * 23)) + 0.5 * fum * (nome === 'chega' ? 1 : 0.3); T.ouro.emissiveIntensity = 2.2 * cal;
    luzFogo.intensity = 26 * chm + 6 * cal; luzRastro.intensity = 10 * vv;
    voo.updateMatrixWorld(true);
    // arreios e rédeas
    for (const tb of tubos) { voo.remove(tb); tb.geometry.dispose(); } tubos = [];
    if (voo.visible) { const inv = new THREE.Matrix4().copy(voo.matrixWorld).invert();
      const coleira = (r) => r.pescoco.localToWorld(vA.set(0, 0.14, -0.04)).applyMatrix4(inv).clone();
      const tubo = (pts, rr) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, rr, 6), arreioM); m.castShadow = true; voo.add(m); tubos.push(m); };
      for (const k of [0, 1]) { const c0 = coleira(renas[k]), c1 = coleira(renas[k + 2]); const fr = new THREE.Vector3(k ? 0.36 : -0.36, 0.72, -1.42);
        tubo([fr, fr.clone().lerp(c0, 0.5).add(new THREE.Vector3(0, -0.08, 0)), c0], 0.022); tubo([c0, c0.clone().lerp(c1, 0.5).add(new THREE.Vector3(0, -0.06, 0)), c1], 0.02);
        const mao = (k ? N.maoR : N.maoL).localToWorld(vB.set(0, -0.25, 0)).applyMatrix4(inv).clone(); if (!LANCA.includes(nome) || k === 0) tubo([mao, mao.clone().lerp(c1, 0.5).add(new THREE.Vector3(0, -0.25 + 0.2 * vv, 0)), c1], 0.012); } }
    // ---- rastro de luz (3 fitas: duas dos esquis + uma vertical central)
    const forcaR = vv; for (const fm of [fitaM, fitaG]) { fm.uniforms.forca.value = forcaR; fm.uniforms.quente.value = nome === 'fogo' ? 0.75 * chm : 0; fm.uniforms.tt.value = t; }
    const Vh = nome === 'acelera' || nome === 'fogo' ? 26 : 16;
    fitas.forEach((m, f) => { m.visible = forcaR > 0.01; if (!m.visible) return; const pa = m.geometry.attributes.position.array;
      for (let i = 0; i < RS; i++) { const d = (i / (RS - 1)) * 55, tb = t - d / Vh; const by = voando ? 0.12 * Math.sin(tb * 1.7) + 0.05 * Math.sin(tb * 3.3 + 1) : 0, bx = 0.6 * Math.sin(tb * 0.9) * (d / 55);
        const zz = 1.0 + d, w = 0.16 + d * 0.025; let x0, y0, x1, y1; if (f < 2) { const xr = f ? 0.5 : -0.5; x0 = xr - w + bx; x1 = xr + w + bx; y0 = y1 = 0.03 + by + d * 0.01; } else if (f === 2) { const hh = 0.3 + d * 0.045; x0 = x1 = bx; y0 = 0.6 + by - hh; y1 = 0.6 + by + hh; } else { const ww = 0.9 + d * 0.1; x0 = bx - ww; x1 = bx + ww; y0 = y1 = 0.3 + by + d * 0.01; }
        pa[i * 6] = x0; pa[i * 6 + 1] = y0; pa[i * 6 + 2] = zz; pa[i * 6 + 3] = x1; pa[i * 6 + 4] = y1; pa[i * 6 + 5] = zz; }
      m.geometry.attributes.position.needsUpdate = true; m.geometry.computeBoundingSphere(); });
    // ---- linhas de velocidade
    const lv = nome === 'acelera' ? smooth(9, 12.5, t) : nome === 'fogo' ? 1 : LANCA.includes(nome) ? 0.55 : nome === 'chega' ? 0.5 * (1 - smooth(41.5, 43.5, t)) : nome === 'apresenta' ? 0.25 : 0;
    linM.opacity = 0.55 * lv; linhas.visible = lv > 0.01;
    if (linhas.visible) { const vl = 70 + 120 * lv, comp = 1.5 + 9 * lv; for (let i = 0; i < NL; i++) { const a = hash(i * 1.7) * Math.PI * 2, r = 2.2 + hash(i * 3.1) * 9; const z = ((hash(i * 5.3) * 80 + t * vl) % 80) - 50;
      linP[i * 6] = Math.cos(a) * r; linP[i * 6 + 1] = 1 + Math.sin(a) * r * 0.7; linP[i * 6 + 2] = z; linP[i * 6 + 3] = linP[i * 6]; linP[i * 6 + 4] = linP[i * 6 + 1]; linP[i * 6 + 5] = z + comp; } linG.attributes.position.needsUpdate = true; }
    // ---- estrondos sônicos
    [EV.boom1, EV.boom2, EV.boom3].forEach((tb, k) => { const d = t - tb, m = aneis[k]; const on = nome === 'acelera' && d >= 0 && d < 1.4; m.visible = on; if (!on) return; const e = d / 1.4; m.position.set(0, 1, 0.5 + d * 22); m.scale.setScalar(1.6 + e * 9); m.material.opacity = 0.9 * (1 - e) * (1 - e); });
    { let vf = 0; for (const tb of [EV.boom1, EV.boom2, EV.boom3]) { const d = t - tb; if (d > -0.15 && d < 0.9) vf = Math.max(vf, d < 0 ? (d + 0.15) / 0.15 : 1 - d / 0.9); } vaporM.uniforms.forca.value = nome === 'acelera' ? vf : 0; vaporM.uniforms.tt.value = t; vapor.visible = vaporM.uniforms.forca.value > 0.01; vapor.scale.set(1, 1 + 0.25 * vf, 1); }
    // ---- choque de plasma
    choqueM.uniforms.forca.value = nome === 'fogo' ? clamp(cal * 1.2) * (0.7 + 0.3 * chm) * (sh.u < 0.45 ? 1 : 0) : 0; choqueM.uniforms.tt.value = t; choque.visible = choqueM.uniforms.forca.value > 0.01;
    choque.position.set(voo.position.x, 1.1 + voo.position.y, -5.7);
    // ---- partículas
    brilhos.reset(); chamasP.reset(); fumoP.reset(); neve.reset(); rastroP.reset();
    // chamas e brasas saindo do trenó
    const cf = nome === 'fogo' ? chm : nome === 'chega' ? chm * 0.6 : 0;
    if (cf > 0.01) { for (let i = 0; i < 520; i++) { const vida = 0.5 + hash(i * 1.9) * 0.5, fase = ((t * (1.6 + hash(i) * 0.8) + hash(i * 2.3)) % 1); const ld = Math.floor(hash(i * 7.1) * 5);
        const sx = ld === 0 ? (hash(i * 3.3) - 0.5) * 1.1 : ld === 1 ? -0.55 : ld === 2 ? 0.55 : (hash(i * 3.3) - 0.5) * 1.0, sy = ld === 0 ? 0.55 + hash(i * 4.4) * 0.8 : ld <= 2 ? 0.4 + hash(i * 4.4) * 0.6 : 0.05 + hash(i * 4.4) * 0.15, sz = ld === 0 ? -1.45 : ld <= 2 ? -1.2 + hash(i * 5.5) * 1.4 : -1.4 + hash(i * 5.5) * 0.6;
        const x = sx + voo.position.x + Math.sin(fase * 9 + i) * 0.12 * fase + (ld === 1 ? -0.3 : ld === 2 ? 0.3 : 0) * fase, y = sy + voo.position.y + fase * (0.6 + hash(i * 8.1) * 0.6), z = sz + fase * (2.5 + 4 * hash(i * 6.6));
        const kk = 1 - fase; chamasP.add(x, y, z, 0.9, 0.16 + 0.42 * kk * kk, 0.02 + 0.1 * kk * kk * kk, cf * Math.min(1, kk * 2.2) * vida * 0.55, (0.22 + 0.3 * kk) * (ld === 0 ? 1.15 : 0.9)); }
      for (let i = 0; i < 120; i++) { const fase = (t * 1.3 + hash(i * 9.1)) % 1; chamasP.add((hash(i * 2.2) - 0.5) * 1.3 + voo.position.x, 0.4 + hash(i * 3.6) * 1.0 + fase * 1.2, -1.2 + fase * 9, 1.0, 0.75, 0.3, cf * (1 - fase), 0.07); } }
    // fumaça
    const ff = nome === 'fogo' ? chm : (nome === 'chega' || nome === 'pousa' || nome === 'enquete') ? fum : 0;
    if (ff > 0.01) { for (let i = 0; i < 200; i++) { const fase = (t * (nome === 'fogo' ? 0.9 : 0.25) + hash(i * 4.7)) % 1; const voa = nome === 'fogo' || nome === 'chega';
        const x = (hash(i * 1.1) - 0.5) * 1.2 + voo.position.x + (voa ? 0 : Math.sin(fase * 4 + i) * 0.4 * fase + fase * 1.2), y = 0.5 + hash(i * 2.1) * 0.5 + fase * (voa ? 1.2 : 3.6), z = -0.6 + hash(i * 3.1) * 1.6 + fase * (voa ? 14 : 2.2);
        const c = voa ? 0.07 + 0.1 * fase : 0.16 + 0.2 * fase; if (voa && z < 0.8) continue; fumoP.add(x, y + voo.position.y, z, c, c * 0.95, c * 1.05, ff * (voa ? 0.55 : 0.38) * Math.sin(fase * Math.PI), 0.5 + fase * (voa ? 3 : 2.2)); } }
    if (cid === 'vila') { const cz = CASA_F[2] + vila.position.z; for (let i = 0; i < 40; i++) { const fase = (t * 0.18 + hash(i * 3.9)) % 1; const ang = 0.45; const lx = 1.2 * 1.5, lz = -0.4 * 1.5; fumoP.add(CASA_F[0] + Math.cos(ang) * lx + Math.sin(ang) * lz + fase * 1.5 + Math.sin(fase * 5 + i) * 0.3, chaoY + 7.6 + fase * 5, cz - Math.sin(ang) * lx + Math.cos(ang) * lz - fase * 0.5, 0.75, 0.75, 0.85, 0.35 * Math.sin(fase * Math.PI), 0.8 + fase * 2.5); } }
    // presentes em sequência
    let ip = 0; const g = 22;
    if (LANCA.includes(nome)) { const iv = 0.1, v = VEL_CIDADE[nome], kmax = Math.floor((t - sh.t0) / iv); const yAlvo = chaoY + 3.5;
      for (let j = kmax; j >= 0 && ip < NPR; j--) { const tj = sh.t0 + j * iv, tau = t - tj, sd = j * 7.31 + L.CENAS.findIndex((c) => c[0] === nome) * 101;
        const vx = (hash(sd) - 0.5) * 9, vy = 2 + hash(sd + 1) * 2.5, vz = -1.5 + hash(sd + 2) * 2.5;
        const y0 = 1.85 + voo.position.y, tl = (vy + Math.sqrt(vy * vy + 2 * g * (y0 - yAlvo))) / g;
        if (tau > tl + 0.9) break;
        if (tau <= tl) { const x = 0.35 + vx * tau, y = y0 + vy * tau - 0.5 * g * tau * tau, z = 0.55 + vz * tau + 4 * tau * tau; dm.position.set(x, y, z); dm.rotation.set(tau * 5 + sd, tau * 3, tau * 4); dm.scale.setScalar(smooth(0, 0.08, tau)); dm.updateMatrix();
          presI.setMatrixAt(ip, dm.matrix); fitaI.setMatrixAt(ip, dm.matrix); fitaI2.setMatrixAt(ip, dm.matrix); presI.setColorAt(ip, new THREE.Color(PRC[Math.floor(hash(sd + 5) * 8)])); ip++;
          brilhos.add(x, y, z, 1, 0.85, 0.5, 0.55, 0.9); for (let q = 1; q <= 3; q++) { const tq = Math.max(0, tau - q * 0.05); brilhos.add(0.35 + vx * tq, y0 + vy * tq - 0.5 * g * tq * tq, 0.55 + vz * tq + 4 * tq * tq + q * 0.1, 1, 0.8, 0.4, 0.3 / q, 0.5); } }
        else { const d = tau - tl, xl = 0.35 + vx * tl, zl = 0.55 + vz * tl + 4 * tl * tl + d * v; for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2 + sd, r = d * (3 + 3 * hash(sd + q)); brilhos.add(xl + Math.cos(a) * r, yAlvo + d * 2 * hash(q + sd) + Math.sin(a) * r * 0.4, zl + Math.sin(a) * r * 0.5, 1, 0.75 + 0.25 * hash(q), 0.45, (1 - d / 0.9) * 0.9, 0.9 + 0.8 * (1 - d)); } brilhos.add(xl, yAlvo + 0.3, zl, 1, 0.9, 0.6, (1 - d / 0.9) * 1.2, 4); } } }
    for (let i = ip; i < NPR; i++) { presI.setMatrixAt(i, zero); fitaI.setMatrixAt(i, zero); fitaI2.setMatrixAt(i, zero); }
    presI.instanceMatrix.needsUpdate = fitaI.instanceMatrix.needsUpdate = fitaI2.instanceMatrix.needsUpdate = true; if (presI.instanceColor) presI.instanceColor.needsUpdate = true;
    // brilhos ao longo do rastro
    if (vv > 0.01) for (let i = 0; i < 200; i++) { const fase = (t * 0.9 + hash(i * 1.3)) % 1, d = fase * 50, tb = t - d / Vh; const by = 0.12 * Math.sin(tb * 1.7); rastroP.add((hash(i * 2.9) - 0.5) * (0.4 + d * 0.05) + 0.6 * Math.sin(tb * 0.9) * d / 55, 0.4 + by + (hash(i * 4.1) - 0.5) * (0.3 + d * 0.04), 1 + d, 1, 0.85 - 0.2 * fase, 0.55 + 0.3 * fase, vv * (1 - fase) * 0.8, 0.12 + 0.1 * hash(i)); }
    // neve
    if (cid === 'polo' || cid === 'vila') { const cx = cam[1][0], cz = cam[1][2]; for (let i = 0; i < 800; i++) { const hgt = 12; const y = hgt - ((t * (0.8 + hash(i * 3.3) * 0.5) + hash(i * 1.7) * hgt) % hgt) - 2; neve.add(cx + (hash(i * 4.1) - 0.5) * 24 + Math.sin(t * 0.7 + i) * 0.3, y + (voando ? 0 : 0), cz + (hash(i * 5.7) - 0.5) * 24 + (voando ? ((t * 8) % 24) - 12 : 0), 1, 1, 1, 0.8, 0.07); } }
    // estrelinhas mágicas na entrega do último presente
    if (dentro) { const tp = EV.presente; if (t < tp) { const pr = smooth(48.2, 48.6, t); N.maoL.localToWorld(vA.set(0, -0.26, 0)); N.maoR.localToWorld(vB.set(0, -0.26, 0)); presFinal.position.copy(vA).add(vB).multiplyScalar(0.5); presFinal.position.y -= 0.05; presFinal.rotation.set(0, 0.3, 0); }
      else { presFinal.position.set(IX + 0.98, 0.18, -0.82); presFinal.rotation.set(0, 0.4, 0); }
      presFinal.visible = true; const d = t - tp; if (d > -0.2 && d < 2.2) for (let q = 0; q < 70; q++) { const a = hash(q * 3.1) * 6.28, r = Math.max(0, d) * (0.6 + hash(q) * 0.9); brilhos.add(IX + 0.98 + Math.cos(a) * r, 0.25 + Math.max(0, d) * (0.4 + hash(q + 4) * 0.8), -0.82 + Math.sin(a) * r, 1, 0.85, 0.5, (1 - clamp(d / 2.2)) * 0.9, 0.06 + 0.06 * hash(q + 2)); }
      interior.children.forEach((m) => { if (m.userData && m.userData.fogo) { m.scale.set(1 + 0.1 * Math.sin(t * 17), 1 + 0.25 * Math.sin(t * 11) * Math.sin(t * 4.3), 1); } });
      for (let i = 0; i < 40; i++) { const fase = (t * 1.5 + hash(i * 2.7)) % 1; chamasP.add(IX - 0.9 + (hash(i) - 0.5) * 0.6, 0.15 + fase * 0.55, -2.0 + (hash(i + 3) - 0.5) * 0.15, 1, 0.55 + 0.4 * (1 - fase), 0.15, 0.6 * (1 - fase), 0.18 * (1 - fase) + 0.05); }
      desenhaRelogio(t); } else presFinal.visible = false;
    brilhos.fim(); chamasP.fim(); fumoP.fim(); neve.fim(); rastroP.fim();
    // ---- câmera
    const sk = (nome === 'fogo' ? 0.035 * chm : 0) + (nome === 'acelera' ? 0.03 * smooth(9, 12, t) : 0);
    camera.position.set(cam[0][0] + sk * Math.sin(t * 57), cam[0][1] + sk * Math.sin(t * 43 + 1), cam[0][2]); camera.lookAt(...cam[1]); camera.fov = cam[2]; camera.updateProjectionMatrix();
    const esc = H * 0.5 / Math.tan(THREE.MathUtils.degToRad(cam[2]) / 2); for (const P_ of [brilhos, chamasP, fumoP, neve, rastroP]) P_.mat.uniforms.esc.value = esc;
    // sombras seguem o foco
    const fx = dentro ? IX : 0, fz = dentro ? -0.5 : -1.5; lua.target.position.set(fx, 0, fz); lua.position.set(fx - 14, 20, fz - 12); quenteL.target.position.set(fx, 0, fz); quenteL.position.set(fx + 10, 6, fz + 8);
    ceu.position.copy(camera.position);
    renderer.toneMappingExposure = nome === 'fogo' ? 0.78 : 0.9;
    const dist = Math.hypot(cam[0][0] - cam[1][0], cam[0][1] - cam[1][1], cam[0][2] - cam[1][2]);
    const fd = cam[3] || Math.hypot(cam[0][0], cam[0][1] - 1, cam[0][2] + 1);
    pos.render(scene, camera, { foco: fd, faixa: cam[4] || Math.max(4, fd * 1.4), maxBlur: 5 * (W / 1080) * (nome === 'fogo' ? 0.15 : dist < 12 ? 1.0 : 0.6), aoRaio: 0.45, aoForca: 0.5 });
    ultimoNome = nome;
    return { canvas: glCanvas, info: { nome, flash: 0, calor: cal, chamas: chm, dentro } };
  }
  return { renderFrame };
}
