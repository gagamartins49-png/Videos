// ============================================================================
//  Personagem chibi 3D (cabeça grande, rosto simples e expressivo, corpo pequeno, acabamento de boneco).
//  Genérico: identificado só por cabelo, roupa e cores. Rosto para +z. Altura ≈ 2.05 (escala 1).
//  pose({ y, aRz, aRx, aLz, aLx, lL, lR, head, headY, headZ, torso, boca, pisca })
//    aRz < 0 / aLz > 0 abrem os braços para fora (±2.4 = acima da cabeça); aRx/aLx < 0 levam o braço à frente.
//    Trava de segurança: braço abaixado fica sempre afastado do tronco (nunca atravessa o corpo).
// ============================================================================
export function fabricaChibi(THREE) {
  const mat = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5, sheen: 0.3, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.5), ...o });
  const S = (r, a = 32, b = 24) => new THREE.SphereGeometry(r, a, b);
  const CAP = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);
  const sombraTx = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.9)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  function add(par, geo, m, x, y, z, sx = 1, sy = 1, sz = 1) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = !m.isMeshBasicMaterial; o.receiveShadow = true; par.add(o); return o; }

  return function chibi(sp) {
    const root = new THREE.Group(); root.rotation.order = 'YXZ';
    const pele = mat(sp.pele, { sheen: 0.5, clearcoat: 0.1 }), roupa = mat(sp.roupa, { roughness: 0.75, clearcoat: 0 }), roupa2 = mat(sp.roupa2, { roughness: 0.7 }), calca = mat(sp.calca, { roughness: 0.8, clearcoat: 0 });
    const cabA = mat(sp.cabA, { roughness: 0.4, clearcoat: 0.6 }), cabB = mat(sp.cabB, { roughness: 0.4, clearcoat: 0.6 });
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshBasicMaterial({ map: sombraTx, transparent: true, opacity: 0.45, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; blob.renderOrder = 2; root.add(blob);
    const corpo = new THREE.Group(); root.add(corpo);
    // pernas (pivô no quadril) + tênis
    const pernas = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.13, 0.44, 0); corpo.add(p);
      add(p, CAP(0.105, 0.2), calca, 0, -0.16, 0, sp.largo ? 1.25 : 1, 1, sp.largo ? 1.25 : 1);
      add(p, new THREE.CapsuleGeometry(0.11, 0.12, 6, 16).rotateX(Math.PI / 2), mat(sp.tenis, { roughness: 0.5 }), 0, -0.34, 0.05, 1.15, 0.85, 1.25);
      add(p, new THREE.CapsuleGeometry(0.112, 0.12, 6, 16).rotateX(Math.PI / 2), mat(sp.sola), 0, -0.39, 0.05, 1.18, 0.4, 1.28); return p; });
    if (sp.vestido) { add(corpo, new THREE.CylinderGeometry(0.2, 0.43, 0.4, 40, 1), roupa, 0, 0.26, 0); add(corpo, new THREE.TorusGeometry(0.43, 0.025, 8, 40), roupa2, 0, 0.065, 0).rotation.x = Math.PI / 2; }
    // parte de cima (pivô no quadril)
    const sup = new THREE.Group(); sup.position.y = 0.45; corpo.add(sup);
    add(sup, CAP(0.26, 0.22), roupa, 0, 0.27, 0, sp.largo ? 1.18 : 1, 1, 0.9);
    add(sup, new THREE.TorusGeometry(0.12, 0.035, 10, 28), roupa2, 0, 0.52, 0.06, 1, 1, 0.6).rotation.x = Math.PI / 2 - 0.3;
    if (sp.capuz) add(sup, S(0.24, 24, 16), roupa, 0, 0.55, -0.18, 1.2, 0.7, 0.8);
    add(sup, new THREE.BoxGeometry(0.5, 0.06, 0.02), roupa2, 0, 0.27, 0.215, sp.largo ? 1.15 : 1, 1, 1);
    if (sp.bolso) add(sup, new THREE.BoxGeometry(0.3, 0.12, 0.03), roupa2, 0, 0.13, 0.215, 1, 1, 1);
    const ox = sp.largo ? 0.33 : 0.29, rb = sp.largo ? 0.095 : 0.08;
    const braco = (s) => { const p = new THREE.Group(); p.position.set(s * ox, 0.43, 0); sup.add(p); add(p, CAP(rb, 0.26), roupa, 0, -0.16, 0); const m = add(p, S(rb * 1.35, 24, 18), pele, 0, -0.37, 0); return [p, m]; };
    const [bR, maoR] = braco(-1), [bL, maoL] = braco(1);
    // cabeça
    const cab = new THREE.Group(); cab.position.set(0, 0.97, 0); sup.add(cab);
    add(cab, S(0.5, 48, 36), pele, 0, 0, 0, 1.0, 0.93, 0.95);
    for (const s of [-1, 1]) add(cab, S(0.07, 16, 12), pele, s * 0.49, -0.04, 0, 0.5, 1, 1);
    const preto = new THREE.MeshPhysicalMaterial({ color: sp.olho, roughness: 0.15, clearcoat: 1 }), branco = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const olhos = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.17, -0.06, 0.43); cab.add(g);
      add(g, S(0.085, 32, 24), preto, 0, 0, 0, 0.85, 1.15, 0.45); add(g, S(0.03, 16, 12), branco, 0.03, 0.05, 0.045, 1, 1, 0.4); add(g, S(0.014, 12, 8), branco, -0.025, -0.04, 0.04, 1, 1, 0.4);
      const bo = add(cab, new THREE.CircleGeometry(0.06, 24), new THREE.MeshBasicMaterial({ color: 0xff9aa8, transparent: true, opacity: 0.45 }), s * 0.28, -0.16, 0.385); bo.rotation.y = s * 0.55; return g; });
    const sorriso = add(cab, new THREE.TorusGeometry(0.045, 0.012, 8, 24, Math.PI), new THREE.MeshBasicMaterial({ color: 0x8a3a3a }), 0, -0.2, 0.452); sorriso.rotation.z = Math.PI;
    const bocaA = add(cab, S(0.05, 20, 14), new THREE.MeshBasicMaterial({ color: 0x7a2a34 }), 0, -0.215, 0.44, 0.9, 1, 0.35);
    const bocaR = add(cab, new THREE.CapsuleGeometry(0.012, 0.06, 4, 8).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a3a3a }), 0, -0.21, 0.452);
    // cabelo
    const raiz = sp.estilo === 'longo';   // Billie: cabelo preto com RAIZ verde (não é touca)
    add(cab, new THREE.SphereGeometry(0.535, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.46), raiz ? cabB : cabA, 0, 0.02, -0.02, 1.0, 0.95, 0.97);
    if (raiz) { // raiz verde: calota com borda irregular (mechas de tinta descendo), colada no cabelo preto
      const rg = new THREE.SphereGeometry(0.539, 64, 24, 0, Math.PI * 2, 0, Math.PI * 0.36), pa = rg.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); const r = v.length(), th = Math.acos(v.y / r), ph = Math.atan2(v.x, v.z);
        const f = 0.82 + 0.14 * Math.sin(ph * 7 + 0.5) + 0.07 * Math.sin(ph * 13 + 1.7), th2 = th * f; v.set(Math.sin(th2) * Math.sin(ph) * r, Math.cos(th2) * r, Math.sin(th2) * Math.cos(ph) * r); pa.setXYZ(i, v.x, v.y, v.z); }
      rg.computeVertexNormals(); add(cab, rg, cabA, 0, 0.02, -0.02, 1.0, 0.95, 0.97);
    }    // franja ondulada sobre a testa (sem linha reta de capacete)
    for (let k = 0; k < 7; k++) { const u = k / 6 - 0.5, x = u * 0.78; const f = add(cab, S(0.12, 24, 16), raiz ? cabB : cabA, x, 0.15 - Math.abs(u) * 0.12 + (k % 2) * 0.03, 0.4 - Math.abs(u) * 0.3, 1.05, 1.0, 0.5); f.rotation.set(-0.35, 0, -u * 0.9); }
    if (sp.estilo === 'longo') {
      add(cab, S(0.46, 32, 24), cabB, 0, -0.3, -0.2, 1.0, 1.0, 0.6);
      for (const s of [-1, 1]) { add(cab, CAP(0.1, 0.55), cabB, s * 0.42, -0.42, 0.06, 1, 1, 0.8).rotation.z = s * 0.08; add(cab, S(0.13, 20, 14), cabB, s * 0.4, 0.05, 0.12, 1, 1.3, 0.8); }
      
    } else {
      
      for (const s of [-1, 1]) add(cab, S(0.14, 20, 14), cabA, s * 0.43, 0.06, 0.02, 0.7, 1.3, 1);
      add(cab, S(0.48, 32, 20), cabA, 0, 0.0, -0.1, 1.05, 0.9, 0.9);
      if (sp.mecha === 'topete') { add(cab, S(0.2, 24, 16), cabA, 0.05, 0.42, 0.2, 1.3, 0.8, 1.0).rotation.x = -0.4; add(cab, S(0.14, 20, 14), cabB, -0.18, 0.38, 0.24, 1.1, 0.8, 1.0); }
      if (sp.mecha === 'lado') { const f = add(cab, S(0.22, 24, 16), cabA, -0.18, 0.2, 0.33, 1.6, 0.75, 0.6); f.rotation.set(-0.35, 0, 0.45); }
      if (sp.mecha === 'cachos') for (let k = 0; k < 9; k++) { const a = -Math.PI * 0.85 + k / 8 * Math.PI * 1.7; add(cab, S(0.12, 18, 12), k % 2 ? cabA : cabB, Math.sin(a) * 0.5, 0.28 + Math.cos(a) * 0.14, Math.cos(a) * 0.18, 1, 1, 1); }
      if (sp.mecha === 'franja') for (let k = 0; k < 5; k++) { const u = k / 4 - 0.5; add(cab, CAP(0.06, 0.14), k % 2 ? cabB : cabA, u * 0.6, 0.12 - Math.abs(u) * 0.1, 0.44 - Math.abs(u) * 0.2, 1, 1, 0.6).rotation.z = -u * 0.6; }
      if (sp.oculos) { const arm = new THREE.MeshPhysicalMaterial({ color: 0x1a1a20, roughness: 0.3 }); for (const s of [-1, 1]) { const o = add(cab, new THREE.TorusGeometry(0.105, 0.014, 8, 28), arm, s * 0.17, -0.06, 0.465); o.scale.set(1, 1.05, 1); } add(cab, new THREE.BoxGeometry(0.1, 0.018, 0.018), arm, 0, -0.04, 0.47); }
    }
    root.userData.base = { sup, cab, pernas, bR, bL };
    const ch = { root, maoR, maoL, head: cab, blob, mats: { camisa: roupa, camisaLisa: roupa2 } };
    ch.pose = (p = {}) => {
      let aRz = p.aRz ?? -0.4, aLz = p.aLz ?? 0.4; const aRx = p.aRx || 0, aLx = p.aLx || 0;
      if (Math.abs(aRx) < 0.9) aRz = Math.min(aRz, -0.32); if (Math.abs(aLx) < 0.9) aLz = Math.max(aLz, 0.32);
      bR.rotation.set(aRx, 0, aRz); bL.rotation.set(aLx, 0, aLz);
      pernas[0].rotation.x = p.lR || 0; pernas[1].rotation.x = p.lL || 0;
      corpo.position.y = p.y || 0; sup.rotation.set(p.torso || 0, p.torsoY || 0, p.torsoZ || 0);
      cab.rotation.set(p.head || 0, p.headY || 0, p.headZ || 0);
      const b = p.boca || 0, sr = (p.serio || 0) > 0.5 && b < 0.15; sorriso.visible = b < 0.15 && !sr; bocaR.visible = sr; bocaA.visible = b >= 0.15; bocaA.scale.set(0.9, 0.35 + 1.1 * b, 0.35);
      const pi = 1 - 0.9 * (p.pisca || 0); olhos.forEach((o) => (o.scale.y = pi));
    };
    ch.pose({});
    return ch;
  };
}
// poses prontas
export const piscar = (t, ph = 0) => { const c = (t + ph * 1.7) % 3.6; return c < 0.12 ? Math.sin((c / 0.12) * Math.PI) : 0; };
export const respira = (t, ph = 0) => ({ y: 0.008 * Math.sin(t * 2 + ph), headY: 0.08 * Math.sin(t * 0.7 + ph), headZ: 0.04 * Math.sin(t * 0.5 + ph) });
export const anda = (t, ph = 0, v = 1) => { const w = t * 7 * v + ph, s = Math.sin(w); return { lL: 0.5 * s, lR: -0.5 * s, aLx: -0.45 * s, aRx: 0.45 * s, aLz: 0.4, aRz: -0.4, y: 0.03 * Math.abs(Math.cos(w)), head: 0.03 * Math.sin(w * 2) }; };
export const aceno = (t, ph = 0) => ({ aRz: -2.2 - 0.25 * Math.sin(t * 7 + ph), aRx: -0.15, aLz: 0.45, headZ: 0.08 * Math.sin(t * 1.4 + ph) });
export const comemora = (t, ph = 0) => { const s = Math.abs(Math.sin(t * 5.5 + ph)); return { y: 0.14 * s, aLz: 2.05, aRz: -2.05, aLx: -0.4, aRx: -0.4, lL: -0.15 * (1 - s), lR: -0.15 * (1 - s), head: -0.12, boca: 0.7 }; };
export const canta = (t, ph = 0) => ({ aRz: -0.55, aRx: -0.75, aLz: 0.5 + 0.35 * Math.max(0, Math.sin(t * 1.1 + ph)), aLx: -0.2, head: -0.06 + 0.03 * Math.sin(t * 2.2), headZ: 0.07 * Math.sin(t * 1.3 + ph), boca: 0.3 + 0.45 * Math.abs(Math.sin(t * 6.3 + ph) * Math.sin(t * 2.1)) });
export const danca = (t, ph = 0) => { const w = t * 6.4 + ph, s = Math.sin(w), c = Math.cos(w); const lado = Math.sin(w * 0.5);
  return { y: 0.06 * Math.abs(s), lL: 0.35 * Math.max(0, s), lR: 0.35 * Math.max(0, -s), aRz: -1.0 - 0.9 * Math.max(0, lado), aRx: -0.3 * c, aLz: 1.0 + 0.9 * Math.max(0, -lado), aLx: 0.3 * c, torsoZ: 0.08 * lado, torsoY: 0.2 * lado, head: -0.05, headZ: -0.1 * lado, boca: 0.2 }; };
export const triste = (t, ph = 0) => ({ y: 0.005 * Math.sin(t * 1.5 + ph), head: 0.32, headZ: 0.04 * Math.sin(t * 0.6), aRz: -0.36, aLz: 0.36, torso: 0.08 });
export const ergue = (t, ph = 0) => ({ aRz: -2.35, aRx: -0.1, aLz: 0.5, headZ: 0.06 * Math.sin(t * 1.5 + ph), y: 0.03 * Math.abs(Math.sin(t * 4 + ph)), boca: 0.55 });
export const ombros = (t) => { const e = 0.5 + 0.5 * Math.sin(t * 2.2); return { aRz: -0.7 - 0.25 * e, aRx: -0.5, aLz: 0.7 + 0.25 * e, aLx: -0.5, y: 0.01 * e, head: -0.04, headZ: 0.08 * Math.sin(t * 1.1), boca: 0 }; };
export const confiante = (t, ph = 0) => ({ y: 0.008 * Math.sin(t * 2 + ph), aRz: -0.6, aRx: -0.1, aLz: 0.6, aLx: -0.1, head: -0.14, headZ: 0.04 * Math.sin(t * 0.8 + ph), torso: -0.04 });
export const aponta = (t, ph = 0) => ({ aLz: 1.45, aLx: -0.35, aRz: -0.4, headY: 0.35, head: 0.05, headZ: 0.04 * Math.sin(t * 1.2 + ph), boca: 0.25 * Math.max(0, Math.sin(t * 5 + ph)) });
export const segura2 = (t, ph = 0) => ({ aRz: -0.5, aRx: -0.95, aLz: 0.5, aLx: -0.95, y: 0.008 * Math.sin(t * 2 + ph), head: -0.06, headZ: 0.05 * Math.sin(t * 0.9 + ph), boca: 0 });
