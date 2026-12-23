// ============================================================================
//  Papai Noel, renas e trenó em low poly polido (formas arredondadas, veludo com "sheen", verniz).
//  Papai Noel genérico (personagem do folclore): roupa vermelha com pelúcia branca, cinto com fivela,
//  barba volumosa, gorro com pompom. Renas genéricas (sem nariz vermelho). Nenhum logo, nenhuma marca.
//  API: criarNoel(THREE, caixaR) → { root, pose(p), head, maoR, maoL, gorro, barba, mats }
//       pose: { y, hipX, hipY, hipZ, torso, torsoY, torsoZ, head, headY, headZ, aLx, aLz, aRx, aRz, eL, eR, lL, lR, lLz, lRz, kL, kR, olhos }
//       criarRena(THREE) → { root, anda(t, fase, forca) }      criarTreno(THREE, caixaR) → { root, corpoMat, saco, assento }
// ============================================================================
export function criarNoel(THREE, caixaR) {
  const veludo = new THREE.MeshPhysicalMaterial({ color: 0xc8202c, roughness: 0.75, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xff8a8a) });
  const pelucia = new THREE.MeshPhysicalMaterial({ color: 0xf8f4f0, roughness: 0.95, sheen: 1, sheenRoughness: 0.8, sheenColor: new THREE.Color(0xffffff) });
  const pele = new THREE.MeshStandardMaterial({ color: 0xf0c0a0, roughness: 0.55 });
  const bochecha = new THREE.MeshStandardMaterial({ color: 0xf09a90, roughness: 0.5 });
  const preto = new THREE.MeshPhysicalMaterial({ color: 0x1a1618, roughness: 0.3, clearcoat: 0.8 });
  const ouro = new THREE.MeshStandardMaterial({ color: 0xf0c040, metalness: 0.85, roughness: 0.25 });
  const barbaM = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.9 });
  const luva = new THREE.MeshStandardMaterial({ color: 0xf4f0ea, roughness: 0.8 });
  const M = (geo, mat, par, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  const esf = (r, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);

  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 0.86; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const barriga = M(esf(1, 32, 24), veludo, torso, 0, 0.28, 0.02); barriga.scale.set(0.36, 0.4, 0.34);
  M(cap(0.26, 0.18), veludo, torso, 0, 0.52, -0.02).scale.set(1.1, 1, 0.85);
  M(new THREE.CylinderGeometry(0.335, 0.3, 0.2, 32), veludo, torso, 0, 0.06, 0.02);
  const barra = M(new THREE.TorusGeometry(0.3, 0.055, 12, 40), pelucia, torso, 0, -0.04, 0.02); barra.rotation.x = Math.PI / 2; barra.scale.set(1, 0.95, 1);
  M(caixaR(0.1, 0.62, 0.05, 0.025, 3), pelucia, torso, 0, 0.3, 0.34).rotation.x = -0.12;
  const cinto = M(new THREE.TorusGeometry(0.342, 0.026, 10, 40), preto, torso, 0, 0.2, 0.02); cinto.rotation.x = Math.PI / 2; cinto.scale.set(1, 0.95, 1);
  M(caixaR(0.13, 0.1, 0.03, 0.015, 2), ouro, torso, 0, 0.2, 0.365);
  M(caixaR(0.07, 0.05, 0.035, 0.01, 2), preto, torso, 0, 0.2, 0.37);
  M(new THREE.TorusGeometry(0.17, 0.05, 10, 32), pelucia, torso, 0, 0.7, 0).rotation.x = Math.PI / 2;
  // cabeça
  const head = new THREE.Group(); head.position.y = 0.8; head.scale.setScalar(1.3); torso.add(head);
  M(esf(0.15), pele, head, 0, 0.14, 0);
  M(esf(0.04), bochecha, head, 0, 0.13, 0.15);   // nariz
  for (const s of [-1, 1]) { M(esf(0.038), bochecha, head, s * 0.075, 0.11, 0.12); }
  const olhoM = new THREE.MeshPhysicalMaterial({ color: 0x1a1210, roughness: 0.2, clearcoat: 1 });
  const olhos = []; for (const s of [-1, 1]) { const o = M(esf(0.019, 14, 10), olhoM, head, s * 0.052, 0.18, 0.135); olhos.push(o); const b = M(esf(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), o, 0.006, 0.007, 0.016); b.castShadow = false; }
  const boca = M(esf(0.03, 14, 10), new THREE.MeshStandardMaterial({ color: 0x5a1a20, roughness: 0.6 }), head, 0, 0.062, 0.142); boca.scale.set(1.3, 0.2, 0.6);
  const sobr = []; for (const s of [-1, 1]) { const m = M(cap(0.014, 0.05), barbaM, head, s * 0.058, 0.215, 0.125); m.rotation.z = Math.PI / 2 + s * 0.18; sobr.push(m); }
  const barba = new THREE.Group(); head.add(barba);
  for (const [x, y, z, s] of [[0, 0.0, 0.08, 0.13], [-0.08, 0.04, 0.07, 0.1], [0.08, 0.04, 0.07, 0.1], [0, -0.1, 0.09, 0.12], [-0.06, -0.06, 0.08, 0.1], [0.06, -0.06, 0.08, 0.1], [0, -0.19, 0.1, 0.085], [-0.12, 0.1, 0.03, 0.07], [0.12, 0.1, 0.03, 0.07]]) { const m = M(esf(1, 18, 12), barbaM, barba, x, y, z); m.scale.set(s, s * 1.05, s * 0.8); }
  for (const s of [-1, 1]) { const m = M(cap(0.03, 0.09), barbaM, head, s * 0.06, 0.085, 0.15); m.rotation.z = s * 1.2; m.rotation.y = -s * 0.3; }
  for (const s of [-1, 1]) M(esf(0.075, 14, 10), barbaM, head, s * 0.13, 0.2, -0.02);
  // gorro (dobra para trás e balança no vento)
  const gorro = new THREE.Group(); gorro.position.set(0, 0.25, -0.01); head.add(gorro);
  M(new THREE.TorusGeometry(0.15, 0.045, 12, 36), pelucia, gorro, 0, 0, 0).rotation.x = Math.PI / 2;
  const g1 = new THREE.Group(); gorro.add(g1);
  M(new THREE.CylinderGeometry(0.06, 0.15, 0.18, 24), veludo, g1, 0, 0.09, 0);
  const g2 = new THREE.Group(); g2.position.y = 0.17; g1.add(g2);
  M(new THREE.CylinderGeometry(0.02, 0.06, 0.2, 20), veludo, g2, 0, 0.1, 0);
  M(esf(0.05), pelucia, g2, 0, 0.21, 0);
  // braços e pernas
  const membro = (par, x, y, r1, l1, r2, l2, mat, fim) => {
    const a = new THREE.Group(); a.position.set(x, y, 0); par.add(a);
    M(esf(r1 * 1.12), mat, a); M(cap(r1, l1), mat, a, 0, -l1 / 2 - r1 * 0.3, 0);
    const b = new THREE.Group(); b.position.y = -l1 - r1 * 0.5; a.add(b);
    M(esf(r2 * 1.1), mat, b); M(cap(r2, l2), mat, b, 0, -l2 / 2 - r2 * 0.3, 0);
    fim(b, -l2 - r2 * 0.6);
    return { a, b };
  };
  const bL = membro(torso, -0.32, 0.6, 0.075, 0.2, 0.068, 0.18, veludo, (b, y) => { M(new THREE.TorusGeometry(0.07, 0.03, 10, 24), pelucia, b, 0, y + 0.06, 0).rotation.x = Math.PI / 2; M(esf(0.07), luva, b, 0, y - 0.03, 0).scale.set(1, 1.1, 0.9); });
  const bR = membro(torso, 0.32, 0.6, 0.075, 0.2, 0.068, 0.18, veludo, (b, y) => { M(new THREE.TorusGeometry(0.07, 0.03, 10, 24), pelucia, b, 0, y + 0.06, 0).rotation.x = Math.PI / 2; M(esf(0.07), luva, b, 0, y - 0.03, 0).scale.set(1, 1.1, 0.9); });
  const pL = membro(hips, -0.14, -0.02, 0.1, 0.24, 0.085, 0.22, veludo, (b, y) => { M(cap(0.085, 0.12), preto, b, 0, y + 0.06, 0); M(caixaR(0.16, 0.1, 0.26, 0.045, 4), preto, b, 0, y - 0.03, 0.05); M(new THREE.TorusGeometry(0.09, 0.03, 10, 24), pelucia, b, 0, y + 0.15, 0).rotation.x = Math.PI / 2; });
  const pR = membro(hips, 0.14, -0.02, 0.1, 0.24, 0.085, 0.22, veludo, (b, y) => { M(cap(0.085, 0.12), preto, b, 0, y + 0.06, 0); M(caixaR(0.16, 0.1, 0.26, 0.045, 4), preto, b, 0, y - 0.03, 0.05); M(new THREE.TorusGeometry(0.09, 0.03, 10, 24), pelucia, b, 0, y + 0.15, 0).rotation.x = Math.PI / 2; });
  const pose = (p = {}) => {
    hips.position.y = 0.86 + (p.y || 0); hips.rotation.set(p.hipX || 0, p.hipY || 0, p.hipZ || 0);
    torso.rotation.set(p.torso || 0, p.torsoY || 0, p.torsoZ || 0); head.rotation.set(p.head || 0, p.headY || 0, p.headZ || 0);
    bL.a.rotation.set(p.aLx || 0, 0, -(p.aLz ?? 0.15)); bR.a.rotation.set(p.aRx || 0, 0, p.aRz ?? 0.15);
    bL.b.rotation.x = -(p.eL ?? 0.2); bR.b.rotation.x = -(p.eR ?? 0.2);
    pL.a.rotation.set(p.lL || 0, 0, -(p.lLz || 0)); pR.a.rotation.set(p.lR || 0, 0, p.lRz || 0);
    pL.b.rotation.x = p.kL || 0; pR.b.rotation.x = p.kR || 0;
    const v = p.vento || 0; g1.rotation.x = -0.35 - 0.6 * v; g2.rotation.x = -0.5 - 0.7 * v + 0.15 * Math.sin((p.t || 0) * 18) * v;
    barba.rotation.x = -0.12 * v; barba.scale.set(1, 1, 1 - 0.15 * v);
    boca.scale.y = 0.2 + 0.9 * (p.boca || 0); const ol = p.olhos ?? 1; olhos.forEach((o) => o.scale.set(1, Math.max(0.12, ol), 1)); sobr.forEach((m, i) => (m.position.y = 0.215 - 0.012 * (1 - ol)));
  };
  pose();
  return { root, pose, head, hips, torso, maoR: bR.b, maoL: bL.b, gorro, barba, mats: { veludo, pelucia } };
}

export function criarRena(THREE) {
  const pelo = new THREE.MeshPhysicalMaterial({ color: 0x8a5a3a, roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color(0xd8a878) });
  const claro = new THREE.MeshStandardMaterial({ color: 0xe8d4b8, roughness: 0.85 });
  const chifre = new THREE.MeshStandardMaterial({ color: 0xd8c4a0, roughness: 0.6 });
  const escuro = new THREE.MeshPhysicalMaterial({ color: 0x2a1e18, roughness: 0.3, clearcoat: 0.8 });
  const arreio = new THREE.MeshPhysicalMaterial({ color: 0xb02030, roughness: 0.45, clearcoat: 0.6 });
  const ouro = new THREE.MeshStandardMaterial({ color: 0xf0c040, metalness: 0.85, roughness: 0.25 });
  const M = (geo, mat, par, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  const root = new THREE.Group(); const corpo = new THREE.Group(); corpo.position.y = 0.95; root.add(corpo);
  const tronco = M(new THREE.SphereGeometry(1, 28, 18), pelo, corpo, 0, 0, 0); tronco.scale.set(0.27, 0.3, 0.62);
  const barr = M(new THREE.SphereGeometry(1, 20, 14), claro, corpo, 0, -0.1, 0.05); barr.scale.set(0.22, 0.2, 0.5);
  M(new THREE.SphereGeometry(0.1, 12, 10), claro, corpo, 0, 0.08, 0.6);   // rabo
  const pescoco = new THREE.Group(); pescoco.position.set(0, 0.12, -0.5); corpo.add(pescoco);
  const pc = M(new THREE.CapsuleGeometry(0.12, 0.3, 6, 14), pelo, pescoco, 0, 0.18, -0.08); pc.rotation.x = -0.6;
  M(new THREE.TorusGeometry(0.14, 0.035, 8, 24), arreio, pescoco, 0, 0.12, -0.04).rotation.x = Math.PI / 2 - 0.5;
  for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; M(new THREE.SphereGeometry(0.03, 10, 8), ouro, pescoco, Math.sin(a) * 0.16, 0.07 + 0.02 * Math.cos(a), -0.04 + Math.cos(a) * 0.12); }
  const cabeca = new THREE.Group(); cabeca.position.set(0, 0.38, -0.26); pescoco.add(cabeca);
  const cb = M(new THREE.SphereGeometry(1, 22, 16), pelo, cabeca, 0, 0, 0); cb.scale.set(0.13, 0.13, 0.17);
  const foc = M(new THREE.SphereGeometry(1, 18, 12), claro, cabeca, 0, -0.04, -0.15); foc.scale.set(0.085, 0.075, 0.1);
  M(new THREE.SphereGeometry(0.03, 10, 8), escuro, cabeca, 0, -0.02, -0.245);
  for (const s of [-1, 1]) { M(new THREE.SphereGeometry(0.022, 10, 8), escuro, cabeca, s * 0.075, 0.04, -0.09); const o = M(new THREE.SphereGeometry(1, 12, 8), pelo, cabeca, s * 0.12, 0.08, 0.02); o.scale.set(0.07, 0.03, 0.04); o.rotation.z = s * 0.4;
    const ch = new THREE.Group(); ch.position.set(s * 0.06, 0.11, 0.0); ch.rotation.z = -s * 0.5; cabeca.add(ch);
    const seg = (par, comp, r, rx, rz) => { const g = new THREE.Group(); g.rotation.set(rx, 0, rz); par.add(g); M(new THREE.CylinderGeometry(r * 0.7, r, comp, 8).translate(0, comp / 2, 0), chifre, g); const f = new THREE.Group(); f.position.y = comp; g.add(f); return f; };
    const a1 = seg(ch, 0.2, 0.022, -0.3, 0); const a2 = seg(a1, 0.16, 0.017, -0.4, -s * 0.2); seg(a2, 0.1, 0.012, -0.2, s * 0.6); seg(a1, 0.1, 0.012, 0.6, -s * 0.5); seg(a2, 0.09, 0.01, 0.5, -s * 0.3); }
  const pernas = [];
  for (const [x, z] of [[-0.14, -0.4], [0.14, -0.4], [-0.14, 0.42], [0.14, 0.42]]) { const a = new THREE.Group(); a.position.set(x, -0.12, z); corpo.add(a); M(new THREE.CapsuleGeometry(0.06, 0.3, 4, 10), pelo, a, 0, -0.2, 0); const b = new THREE.Group(); b.position.y = -0.4; a.add(b); M(new THREE.CapsuleGeometry(0.04, 0.32, 4, 10), pelo, b, 0, -0.18, 0); M(new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), escuro, b, 0, -0.38, 0); pernas.push({ a, b, tras: z > 0 }); }
  const anda = (t, fase = 0, forca = 1) => { const w = t * 9 + fase; pernas.forEach(({ a, b, tras }, i) => { const s = Math.sin(w + (tras ? Math.PI * 0.6 : 0) + (i % 2) * 0.35); a.rotation.x = (tras ? -0.2 : 0.3) + 0.75 * s * forca + (tras ? 0.5 : -0.5) * (1 - forca) * 0; b.rotation.x = (tras ? 0.5 : -0.4) * forca + 0.6 * Math.max(0, -s) * forca * (tras ? 1 : -1); });
    corpo.position.y = 0.95 + 0.06 * Math.sin(w * 2) * forca; corpo.rotation.x = 0.06 * Math.sin(w) * forca; pescoco.rotation.x = -0.1 + 0.08 * Math.sin(w + 1) * forca; };
  anda(0, 0, 0);
  return { root, anda, cabeca, pescoco, corpo };
}

export function criarTreno(THREE, caixaR) {
  const corpoMat = new THREE.MeshPhysicalMaterial({ color: 0xc8182a, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15, emissive: 0xff3a08, emissiveIntensity: 0 });
  const ouro = new THREE.MeshPhysicalMaterial({ color: 0xf0c040, metalness: 0.9, roughness: 0.2, clearcoat: 0.6, emissive: 0xff7a20, emissiveIntensity: 0 });
  const verde = new THREE.MeshPhysicalMaterial({ color: 0x1f5a3a, roughness: 0.75, sheen: 0.6, sheenColor: new THREE.Color(0x6ac08a) });
  const sacoM = new THREE.MeshPhysicalMaterial({ color: 0x8a5a36, roughness: 0.9, sheen: 0.4, sheenColor: new THREE.Color(0xd8b888) });
  const M = (geo, mat, par, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  const root = new THREE.Group();
  // perfil lateral (x = frente/trás, frente negativa; y = altura)
  const s = new THREE.Shape();
  s.moveTo(0.95, 0.32); s.quadraticCurveTo(1.12, 0.8, 1.02, 1.28); s.quadraticCurveTo(0.95, 1.5, 0.74, 1.42); s.quadraticCurveTo(0.62, 1.3, 0.7, 1.18);
  s.quadraticCurveTo(0.6, 0.9, 0.42, 0.78); s.lineTo(-0.55, 0.74); s.quadraticCurveTo(-0.95, 0.76, -1.08, 1.02); s.quadraticCurveTo(-1.18, 1.26, -0.98, 1.3);
  s.quadraticCurveTo(-0.86, 1.28, -0.9, 1.16); s.quadraticCurveTo(-1.0, 0.7, -0.7, 0.4); s.quadraticCurveTo(-0.4, 0.28, 0.0, 0.28); s.lineTo(0.95, 0.32);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 5, curveSegments: 24 });
  geo.rotateY(-Math.PI / 2); geo.translate(0.55, 0, 0); geo.computeVertexNormals();
  const corpo = M(geo, corpoMat, root);
  // faixa dourada na borda e no interior
  M(caixaR(1.16, 0.06, 1.3, 0.03, 2), ouro, root, 0, 0.8, -0.05);
  M(caixaR(1.0, 0.1, 1.25, 0.04, 2), new THREE.MeshStandardMaterial({ color: 0x5a0e16, roughness: 0.8 }), root, 0, 0.78, -0.05);
  const assento = M(caixaR(1.0, 0.18, 0.55, 0.08, 4), verde, root, 0, 0.92, 0.38);
  M(caixaR(1.0, 0.5, 0.14, 0.07, 4), verde, root, 0, 1.18, 0.66).rotation.x = -0.15;
  // esquis
  for (const x of [-0.5, 0.5]) {
    const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.02, 1.05), new THREE.Vector3(x, 0.0, 0.2), new THREE.Vector3(x, 0.0, -0.9), new THREE.Vector3(x, 0.12, -1.45), new THREE.Vector3(x, 0.5, -1.62), new THREE.Vector3(x, 0.7, -1.42), new THREE.Vector3(x, 0.58, -1.3)]);
    M(new THREE.TubeGeometry(curva, 80, 0.035, 10), ouro, root);
    for (const z of [-0.7, 0.0, 0.7]) M(new THREE.CylinderGeometry(0.022, 0.022, 0.32, 8), ouro, root, x, 0.16, z);
  }
  // saco de presentes atrás
  const saco = new THREE.Group(); saco.position.set(0.3, 0.95, 0.82); saco.scale.setScalar(0.72); root.add(saco);
  const sc = M(new THREE.SphereGeometry(1, 28, 18), sacoM, saco, 0, 0.2, 0.18); sc.scale.set(0.42, 0.45, 0.38);
  M(new THREE.TorusGeometry(0.12, 0.03, 8, 20), new THREE.MeshStandardMaterial({ color: 0xc8a040, roughness: 0.6 }), saco, 0, 0.58, 0.18).rotation.x = Math.PI / 2;
  const cores = [0x3a8ad8, 0xf0c040, 0x2aa86a, 0xe84a7a, 0xffffff];
  for (let k = 0; k < 5; k++) { const p = M(caixaR(0.18, 0.16, 0.18, 0.03, 2), new THREE.MeshPhysicalMaterial({ color: cores[k], roughness: 0.4, clearcoat: 0.6 }), saco, -0.22 + k * 0.11, 0.62 + (k % 2) * 0.08, 0.1 + (k % 3) * 0.06); p.rotation.set(k * 0.4, k * 0.7, k * 0.2); }
  return { root, corpoMat, ouro, saco, assento };
}
