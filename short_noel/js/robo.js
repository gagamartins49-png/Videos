// ============================================================================
//  Robô de testes do Projeto E se? — cinza, arredondado, placa laranja "?" no peito.
//  Altura ~1,75 m (escala humana, para a física bater). Formas suaves (cápsulas e caixas
//  chanfradas), metal acetinado com verniz, visor escuro com olhos de LED.
//  API: robo(THREE) → { root, pose(p), torso, placaMat, olhoMat }
//  pose: { y, rotX, aLx, aLz, aRx, aRz, eL, eR, lL, lR, lLz, lRz, kL, kR, torso, head, headY }
// ============================================================================
export function criarRobo(THREE, caixaR) {
  const metal = new THREE.MeshPhysicalMaterial({ color: 0x9aa2ae, metalness: 0.55, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const escuro = new THREE.MeshPhysicalMaterial({ color: 0x3a404a, metalness: 0.4, roughness: 0.45 });
  const junta = new THREE.MeshStandardMaterial({ color: 0x5a616c, metalness: 0.6, roughness: 0.35 });
  const visor = new THREE.MeshPhysicalMaterial({ color: 0x10141c, metalness: 0.2, roughness: 0.08, clearcoat: 1 });
  const olhoMat = new THREE.MeshBasicMaterial({ color: 0x8fe8ff, toneMapped: false });
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffa040'); gr.addColorStop(1, '#ff7a1a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#fff'; g.font = '900 200px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#7a3000'; g.strokeText('?', 128, 138); g.fillText('?', 128, 138);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const placaMat = new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.35, clearcoat: 0.8, emissive: 0xff6a00, emissiveIntensity: 0.12 });
  const M = (geo, mat, par, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);

  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 0.92; root.add(hips);
  M(caixaR(0.34, 0.16, 0.22, 0.07, 5), escuro, hips, 0, 0, 0);
  const torso = new THREE.Group(); torso.position.y = 0.08; hips.add(torso);
  M(cap(0.075, 0.08), junta, torso, 0, 0.06, 0).rotation.z = Math.PI / 2;
  M(caixaR(0.44, 0.48, 0.27, 0.11, 6), metal, torso, 0, 0.36, 0);
  const placa = new THREE.Group(); placa.position.set(0, 0.38, 0.137); torso.add(placa);
  M(caixaR(0.24, 0.22, 0.03, 0.03, 4), placaMat, placa, 0, 0, 0);
  M(caixaR(0.27, 0.25, 0.02, 0.04, 4), escuro, placa, 0, 0, -0.009);
  M(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 20), junta, torso, 0, 0.64, 0);
  const head = new THREE.Group(); head.position.y = 0.68; torso.add(head);
  M(caixaR(0.3, 0.26, 0.27, 0.1, 6), metal, head, 0, 0.14, 0);
  M(caixaR(0.25, 0.12, 0.04, 0.045, 5), visor, head, 0, 0.15, 0.125);
  for (const x of [-0.055, 0.055]) { const o = M(new THREE.SphereGeometry(0.022, 16, 12), olhoMat, head, x, 0.155, 0.148); o.castShadow = false; }
  for (const x of [-0.16, 0.16]) M(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 20), junta, head, x, 0.14, 0).rotation.z = Math.PI / 2;
  M(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8), junta, head, 0.07, 0.32, 0);
  M(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff6a00, emissiveIntensity: 0.6 }), head, 0.07, 0.39, 0);
  const membro = (par, x, y, r1, l1, r2, l2, mat, pe) => {
    const a = new THREE.Group(); a.position.set(x, y, 0); par.add(a);
    M(new THREE.SphereGeometry(r1 * 1.15, 18, 14), junta, a);
    M(cap(r1, l1), mat, a, 0, -l1 / 2 - r1 * 0.3, 0);
    const b = new THREE.Group(); b.position.y = -l1 - r1 * 0.5; a.add(b);
    M(new THREE.SphereGeometry(r2 * 1.12, 16, 12), junta, b);
    M(cap(r2, l2), mat, b, 0, -l2 / 2 - r2 * 0.3, 0);
    if (pe) M(caixaR(0.13, 0.07, 0.24, 0.035, 4), escuro, b, 0, -l2 - r2 - 0.02, 0.04);
    else M(new THREE.SphereGeometry(r2 * 1.25, 16, 12), escuro, b, 0, -l2 - r2 * 0.6, 0);
    return { a, b };
  };
  const bL = membro(torso, -0.29, 0.53, 0.055, 0.2, 0.048, 0.2, metal, false), bR = membro(torso, 0.29, 0.53, 0.055, 0.2, 0.048, 0.2, metal, false);
  const pL = membro(hips, -0.1, -0.06, 0.07, 0.3, 0.06, 0.3, metal, true), pR = membro(hips, 0.1, -0.06, 0.07, 0.3, 0.06, 0.3, metal, true);
  const pose = (p = {}) => {
    hips.position.y = 0.92 + (p.y || 0); hips.rotation.set(p.hipX || 0, p.hipY || 0, p.hipZ || 0);
    torso.rotation.set(p.torso || 0, p.torsoY || 0, 0); head.rotation.set(p.head || 0, p.headY || 0, p.headZ || 0);
    bL.a.rotation.set(p.aLx || 0, 0, -(p.aLz || 0.1)); bR.a.rotation.set(p.aRx || 0, 0, (p.aRz || 0.1));
    bL.b.rotation.x = -(p.eL || 0.15); bR.b.rotation.x = -(p.eR || 0.15);
    pL.a.rotation.set(p.lL || 0, 0, -(p.lLz || 0)); pR.a.rotation.set(p.lR || 0, 0, p.lRz || 0);
    pL.b.rotation.x = p.kL || 0; pR.b.rotation.x = p.kR || 0;
  };
  pose();
  return { root, pose, torso, placaMat, olhoMat, metal, head, placa, maoR: bR.b, maoL: bL.b, pernaL: pL, pernaR: pR, hips };
}
