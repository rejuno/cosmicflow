/* O modelo 3D do telescópio, montado com formas simples: nenhum arquivo 3D para baixar. */
import * as T from "three";

// Placas de luz nas cores do site: cor, força, posição (x, y, z), largura e altura
const PANELS: [string, number, number, number, number, number, number][] = [
  ["#ffd9d2", 7, -4, 5, 4, 4, 3],
  ["#f4a6a0", 5, 6, 1, 2, 2, 5],
  ["#7a6be0", 4, -6, -1, -1, 3, 5],
  ["#fff4f0", 9, 2, 7, 0, 5, 1.2],
  ["#8a3f7a", 3, 0, -5, 3, 7, 2],
];

export function buildTelescope() {
  function metal(
    tint: string,
    rough: number,
    shine: number,
    extra?: T.MeshStandardMaterialParameters,
  ) {
    return new T.MeshStandardMaterial({
      color: tint,
      roughness: rough,
      metalness: shine,
      ...extra,
    });
  }
  const cream = metal("#eadbe6", 0.32, 0.15),
    copper = metal("#eea893", 0.24, 1),
    wood = metal("#6b3d63", 0.5, 0.1),
    dark = metal("#1c1636", 0.45, 0.35),
    inner = metal("#0a0718", 0.9, 0, { side: T.BackSide });
  const glass = new T.MeshPhysicalMaterial({
    color: "#3a2f8f",
    roughness: 0.04,
    metalness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    emissive: "#2a1a6a",
    emissiveIntensity: 0.5,
  });
  const model = new T.Group(),
    tube = new T.Group();

  function piece(
    geo: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    parent: T.Group = model,
  ) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  // cilindro deitado no eixo do tubo (rf = raio da frente, rt = raio de trás)
  function barrel(
    rf: number,
    rt: number,
    length: number,
    m: T.Material,
    x: number,
    y = 0,
    openEnded = false,
  ) {
    const o = piece(new T.CylinderGeometry(rf, rt, length, 56, 1, openEnded), m, x, y, 0, tube);
    o.rotation.z = -Math.PI / 2;
    return o;
  }
  function ring(r: number, thick: number, m: T.Material, x: number, y = 0) {
    const o = piece(new T.TorusGeometry(r, thick, 18, 64), m, x, y, 0, tube);
    o.rotation.y = Math.PI / 2;
    return o;
  }

  // tubo, para-sol e lente
  barrel(0.36, 0.36, 2.5, cream, 0.1);
  barrel(0.46, 0.46, 0.8, cream, 1.68, 0, true);
  barrel(0.445, 0.445, 0.8, inner, 1.68, 0, true);
  barrel(0.475, 0.475, 0.1, copper, 1.3);
  ring(0.452, 0.026, copper, 2.08);
  barrel(0.375, 0.375, 0.07, copper, 0.78);
  barrel(0.375, 0.375, 0.07, copper, -1.12);
  const lens = piece(new T.SphereGeometry(0.43, 48, 32), glass, 1.84, 0, 0, tube);
  lens.scale.set(0.24, 1, 1);
  // parte de trás: focalizador, botões e ocular
  barrel(0.36, 0.2, 0.32, dark, -1.3);
  barrel(0.2, 0.2, 0.42, dark, -1.64);
  barrel(0.13, 0.13, 0.42, copper, -2.02);
  [-1, 1].forEach((l) => {
    const b = piece(
      new T.CylinderGeometry(0.13, 0.13, 0.1, 28),
      copper,
      -1.66,
      -0.16,
      l * 0.27,
      tube,
    );
    b.rotation.x = Math.PI / 2;
  });
  const knobAxle = piece(
    new T.CylinderGeometry(0.04, 0.04, 0.5, 14),
    copper,
    -1.66,
    -0.16,
    0,
    tube,
  );
  knobAxle.rotation.x = Math.PI / 2;
  const prism = piece(new T.BoxGeometry(0.34, 0.34, 0.3), dark, -2.3, 0.03, 0, tube);
  prism.rotation.z = Math.PI / 4;
  piece(new T.CylinderGeometry(0.115, 0.115, 0.3, 32), copper, -2.3, 0.3, 0, tube);
  piece(new T.CylinderGeometry(0.16, 0.13, 0.26, 32), dark, -2.3, 0.54, 0, tube);
  // buscadora (a luneta pequena de cima)
  barrel(0.1, 0.1, 1.05, cream, -0.45, 0.6);
  barrel(0.13, 0.13, 0.2, copper, 0.12, 0.6);
  barrel(0.075, 0.075, 0.2, dark, -1.05, 0.6);
  [-0.2, -0.7].forEach((x) => {
    ring(0.125, 0.03, dark, x, 0.6);
    piece(new T.BoxGeometry(0.09, 0.2, 0.1), dark, x, 0.42, 0, tube);
  });
  // abraçadeiras
  [-0.42, 0.4].forEach((x) => {
    ring(0.385, 0.05, dark, x);
  });
  piece(new T.BoxGeometry(1.25, 0.1, 0.2), dark, 0, -0.45, 0, tube);
  tube.position.set(0, 3.3, 0);
  tube.rotation.z = 0.6;
  model.add(tube);

  // cabeça da montagem
  const disc = piece(new T.CylinderGeometry(0.27, 0.27, 0.13, 48), copper, 0, 3.24, 0.5);
  disc.rotation.x = Math.PI / 2;
  const hub = piece(new T.CylinderGeometry(0.1, 0.1, 0.17, 32), dark, 0, 3.24, 0.51);
  hub.rotation.x = Math.PI / 2;
  piece(new T.BoxGeometry(0.2, 0.72, 0.11), dark, 0, 2.92, 0.47);
  piece(new T.BoxGeometry(0.34, 0.14, 0.72), dark, 0, 2.6, 0.18);
  piece(new T.CylinderGeometry(0.2, 0.24, 0.2, 40), copper, 0, 2.48, 0);
  piece(new T.CylinderGeometry(0.34, 0.27, 0.24, 40), dark, 0, 2.3, 0);

  // tripé
  function between(a: T.Vector3, b: T.Vector3, r1: number, r2: number, m: T.Material) {
    const d = new T.Vector3().subVectors(b, a),
      o = new T.Mesh(new T.CylinderGeometry(r1, r2, d.length(), 24), m);
    o.position.copy(a).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
    model.add(o);
  }
  [20, 140, 260].forEach((g) => {
    const a = (g * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    const top = new T.Vector3(c * 0.22, 2.3, s * 0.22),
      foot = new T.Vector3(c * 1.15, 0.04, s * 1.15);
    const along = (k: number) => new T.Vector3().lerpVectors(top, foot, k);
    between(top, along(0.56), 0.095, 0.085, wood);
    between(along(0.53), along(0.6), 0.11, 0.11, copper);
    between(along(0.6), along(0.95), 0.06, 0.055, wood);
    between(along(0.94), foot, 0.08, 0.06, dark);
    between(new T.Vector3(0, 1.12, 0), along(0.52), 0.025, 0.025, copper);
  });
  piece(new T.CylinderGeometry(0.4, 0.4, 0.05, 48), wood, 0, 1.13, 0);
  piece(new T.TorusGeometry(0.4, 0.025, 12, 64), copper, 0, 1.13, 0).rotation.x = Math.PI / 2;
  piece(new T.CylinderGeometry(0.04, 0.04, 1.1, 16), copper, 0, 1.7, 0);

  // facho de luz saindo da lente e sombra no chão
  const beamLight = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { uF: { value: 0 } },
    vertexShader:
      "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader:
      "uniform float uF; varying vec2 vUv; void main(){ float a = pow(1.0 - vUv.y, 2.2) * 0.2 * uF; gl_FragColor = vec4(vec3(0.96, 0.74, 0.8) * a, a); }",
  });
  const beam = barrel(1.15, 0.42, 2.4, beamLight, 3.1, 0, true);
  beam.renderOrder = 5;
  const floor = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uF: { value: 0 } },
    vertexShader:
      "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader:
      "uniform float uF; varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d) * 0.6 * uF; gl_FragColor = vec4(vec3(0.04, 0.02, 0.1) * a, a); }",
  });
  const shadow = piece(new T.CircleGeometry(1.9, 64), floor, 0, 0, 0);
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = -1;
  beamLight.premultipliedAlpha = floor.premultipliedAlpha = true;
  return { model, beamLight, floor };
}

// luzes nas cores do site, para o metal ter o que refletir
export function studioLight(renderer: T.WebGLRenderer) {
  const studio = new T.Scene();
  studio.background = new T.Color("#140e2e");
  PANELS.forEach(([tint, power, x, y, z, w, h]) => {
    const o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: new T.Color(tint).multiplyScalar(power),
        side: T.DoubleSide,
      }),
    );
    o.position.set(x, y, z);
    o.lookAt(0, 0, 0);
    studio.add(o);
  });
  const p = new T.PMREMGenerator(renderer),
    target = p.fromScene(studio, 0.03);
  p.dispose();
  return target.texture;
}
