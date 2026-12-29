// ============================================================================
//  Pós-processamento cinematográfico próprio (sem addons): a cena é renderizada num alvo HDR com
//  textura de profundidade e um único passe de tela cheia aplica:
//    • oclusão de ambiente (AO) em espaço de tela, suave;
//    • profundidade de campo (DoF) com bokeh em espiral dourada, foco por distância;
//    • tone mapping ACES + espaço de cor sRGB (chunks do próprio three.js).
// ============================================================================
export function criarPos(THREE, renderer, w, h) {
  // (o supersampling do vídeo já suaviza as bordas; alvo único com textura de profundidade)
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
  rt.depthTexture = new THREE.DepthTexture(w, h); rt.depthTexture.type = THREE.UnsignedIntType;
  const mat = new THREE.ShaderMaterial({
    uniforms: { tCor: { value: rt.texture }, tZ: { value: rt.depthTexture }, near: { value: 0.1 }, far: { value: 100 }, foco: { value: 5 }, faixa: { value: 3 }, maxBlur: { value: 10 },
      res: { value: new THREE.Vector2(w, h) }, aoRaio: { value: 0.5 }, aoForca: { value: 0.55 }, projY: { value: 1.0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      #include <common>
      uniform sampler2D tCor; uniform sampler2D tZ; uniform float near; uniform float far; uniform float foco; uniform float faixa; uniform float maxBlur;
      uniform vec2 res; uniform float aoRaio; uniform float aoForca; uniform float projY; varying vec2 vUv;
      float vz(vec2 uv){ float d = texture2D(tZ, uv).x; float z = (near * far) / ((far - near) * d - far); return -z; }
      float coc(float z){ return clamp(abs(z - foco) / faixa, 0.0, 1.0); }
      void main(){
        float z0 = vz(vUv); float c0 = coc(z0);
        // ---- profundidade de campo: espiral dourada com pesos pelo CoC de cada amostra
        vec3 soma = texture2D(tCor, vUv).rgb; float peso = 1.0;
        float raio = c0 * maxBlur;
        if (raio > 0.6) {
          for (int i = 0; i < 40; i++) {
            float fi = float(i) + 0.5; float r = sqrt(fi / 40.0) * raio; float a = fi * 2.39996323;
            vec2 o = vec2(cos(a), sin(a)) * r / res; vec2 uv = vUv + o;
            float zs = vz(uv); float cs = coc(zs) * maxBlur;
            float w = smoothstep(r - 1.0, r + 1.0, max(cs, zs > z0 ? raio : 0.0) + 0.5);
            soma += texture2D(tCor, uv).rgb * w; peso += w;
          }
        }
        vec3 cor = soma / peso;
        // ---- oclusão de ambiente (16 amostras num disco proporcional à distância)
        float rpx = aoRaio * projY * res.y * 0.5 / max(z0, 0.1); float oc = 0.0;
        for (int i = 0; i < 16; i++) {
          float fi = float(i) + 0.5; float a = fi * 2.39996323; float r = sqrt(fi / 16.0) * rpx;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r / res; float dz = z0 - vz(uv);
          oc += smoothstep(0.02, 0.15, dz) * (1.0 - smoothstep(aoRaio * 1.5, aoRaio * 3.0, dz));
        }
        float ao = 1.0 - aoForca * oc / 16.0;
        if (z0 > far * 0.98) ao = 1.0;
        gl_FragColor = vec4(cor * ao, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  mat.toneMapped = true;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); const cenaQ = new THREE.Scene(); cenaQ.add(quad); const camQ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    render(scene, camera, { foco = 5, faixa = 3, maxBlur = 10, aoRaio = 0.5, aoForca = 0.55 } = {}) {
      renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
      const u = mat.uniforms; u.near.value = camera.near; u.far.value = camera.far; u.foco.value = foco; u.faixa.value = faixa; u.maxBlur.value = maxBlur; u.aoRaio.value = aoRaio; u.aoForca.value = aoForca; u.projY.value = camera.projectionMatrix.elements[5];
      renderer.render(cenaQ, camQ);
    },
  };
}
