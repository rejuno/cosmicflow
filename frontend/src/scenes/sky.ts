/*
 * CÉU 3D: estrelas piscando e a Via Láctea, atrás de toda a página.
 * "A noite passando": cada seção tem um momento da noite, do entardecer ao amanhecer. Ao rolar,
 * as cores mudam aos poucos e a câmera viaja entre as estrelas.
 * Sem WebGL, a página fica com o fundo escuro do CSS. Com "menos movimento", só as cores mudam.
 */
import * as T from "three";
import { clamp, everyFrame, prefersReducedMotion } from "./motion";

// top/base: cores do céu. stars e milky: intensidade. glow: luz rosada no horizonte.
// As cores da base mantêm o texto lilás com contraste de pelo menos 4,5:1
const MOMENTS = [
  { top: "#3a1d55", base: "#6a3352", stars: 0.5, milky: 0.1, glow: 0.9 }, // entardecer
  { top: "#24206a", base: "#4a2a6a", stars: 0.8, milky: 0.35, glow: 0.25 }, // começo da noite
  { top: "#070520", base: "#16124a", stars: 1, milky: 0.85, glow: 0 }, // noite funda
  { top: "#0b1640", base: "#16306a", stars: 1, milky: 1, glow: 0.05 }, // madrugada
  { top: "#2a1a5c", base: "#6a3352", stars: 0.35, milky: 0.1, glow: 1 }, // amanhecer
].map((m) => ({
  ...m,
  top: new T.Color().setStyle(m.top, T.LinearSRGBColorSpace),
  base: new T.Color().setStyle(m.base, T.LinearSRGBColorSpace),
}));

const BACKGROUND_FRAGMENT = `
  uniform vec3 uTop; uniform vec3 uBase; uniform vec3 uPink; uniform float uGlow; varying vec2 vUv;
  void main(){
    vec3 color = mix(uBase, uTop, smoothstep(0.0, 1.0, vUv.y));
    color += uPink * uGlow * 0.22 * pow(1.0 - vUv.y, 5.0);  // horizonte rosado, fraco para manter o contraste
    gl_FragColor = vec4(color, 1.0);
  }
`;
const STAR_VERTEX = `
  uniform float uTime; uniform float uPixel; uniform float uStrength;
  attribute float aSize; attribute float aPhase; attribute vec3 aColor;
  varying vec3 vColor; varying float vAlpha;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float blink = 0.6 + 0.4 * sin(uTime * (0.6 + aPhase * 1.8) + aPhase * 6.2831);
    gl_PointSize = clamp(aSize * uPixel * (320.0 / -mv.z), 0.0, 7.0 * uPixel);
    vColor = aColor;
    vAlpha = blink * uStrength * smoothstep(2.0, 40.0, -mv.z);  // some ao chegar muito perto da câmera
  }
`;
const STAR_FRAGMENT = `
  varying vec3 vColor; varying float vAlpha;
  void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vColor, a * a * vAlpha); }
`;

const between = (a: number, b: number) => a + Math.random() * (b - a);
// Perto do zero é mais comum: é o que concentra os pontos no meio da faixa
const bell = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2;

type Point = [x: number, y: number, z: number, size: number];

function createPoints(count: number, place: () => Point, pixel: number) {
  const palette = ["#f6eef3", "#b9aecb", "#cfe3ff", "#f4a6a0"].map((c) => new T.Color(c));
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const [x, y, z, size] = place();
    positions.set([x, y, z], i * 3);
    sizes[i] = size;
    phases[i] = Math.random();
    const pick = Math.random();
    palette[pick < 0.68 ? 0 : pick < 0.86 ? 1 : pick < 0.94 ? 2 : 3].toArray(colors, i * 3);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new T.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new T.BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new T.BufferAttribute(phases, 1));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixel: { value: pixel }, uStrength: { value: 1 } },
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  return { points, material };
}

export function startSky(root: HTMLElement): () => void {
  T.ColorManagement.enabled = false; // as cores já estão como no CSS
  const calm = prefersReducedMotion();
  const light = innerWidth <= 640 || (navigator.hardwareConcurrency || 8) <= 4;
  const pixel = Math.min(devicePixelRatio || 1, light ? 1.25 : 1.75);

  const canvas = document.createElement("canvas");
  canvas.className = "sky-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power" });
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.setPixelRatio(pixel);
  root.prepend(canvas);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 2500);
  const now = {
    top: MOMENTS[0].top.clone(),
    base: MOMENTS[0].base.clone(),
    stars: 0.5,
    milky: 0.1,
    glow: 0.5,
    travel: 0,
  };

  const background = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTop: { value: now.top },
      uBase: { value: now.base },
      uGlow: { value: 0 },
      uPink: { value: new T.Color("#f4a6a0") },
    },
    vertexShader:
      "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }",
    fragmentShader: BACKGROUND_FRAGMENT,
  });
  const backdrop = new T.Mesh(new T.PlaneGeometry(2, 2), background);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -1;

  const stars = createPoints(
    light ? 1800 : 4500,
    () => {
      const size = Math.random() < 0.04 ? between(2.8, 4.2) : between(0.9, 2);
      return [between(-520, 520), between(-320, 320), between(-1700, 60), size];
    },
    pixel,
  );
  // Via Láctea: muitos pontos pequenos numa faixa inclinada, bem ao fundo
  const milkyWay = createPoints(
    light ? 2600 : 7000,
    () => {
      const x = between(-1100, 1100);
      return [x, x * 0.42 + bell() * 70, between(-1900, -1150), between(0.6, 1.4)];
    },
    pixel,
  );
  scene.add(backdrop, stars.points, milkyWay.points);

  // Em que seção está o meio da tela: de 0 (a primeira) a 1 (o fim da página)
  let progress = 0;
  let scrolled = 0;
  function readPosition() {
    const sections = root.querySelectorAll("main > section");
    const middle = innerHeight * 0.55;
    let place = 0;
    sections.forEach((section, i) => {
      const box = section.getBoundingClientRect();
      if (box.top <= middle) place = i + Math.min(1, (middle - box.top) / Math.max(1, box.height));
    });
    const total = document.documentElement.scrollHeight - innerHeight;
    progress = scrollY >= total - 4 ? 1 : Math.min(1, place / Math.max(1, sections.length));
    scrolled = total > 0 ? scrollY / total : 0;
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  }
  const pointer = { x: 0, y: 0, atX: 0, atY: 0 };
  function followPointer(event: PointerEvent) {
    pointer.x = event.clientX / innerWidth - 0.5;
    pointer.y = event.clientY / innerHeight - 0.5;
  }
  const events = new AbortController();
  addEventListener("resize", resize, events);
  addEventListener("scroll", readPosition, { passive: true, signal: events.signal });
  addEventListener("pointermove", followPointer, { passive: true, signal: events.signal });
  resize();
  readPosition();

  const started = performance.now();
  let before = started;
  const stopFrames = everyFrame((time) => {
    const elapsed = Math.min(0.05, (time - before) / 1000);
    const seconds = Math.max(0, time - started) / 1000;
    before = time;
    const k = 1 - Math.pow(0.04, elapsed); // a mesma suavidade em telas de 60 ou 120 Hz

    // Mistura os dois momentos vizinhos da noite
    const at = clamp(progress) * (MOMENTS.length - 1);
    const i = Math.min(MOMENTS.length - 2, Math.floor(at));
    const [a, b, mix] = [MOMENTS[i], MOMENTS[i + 1], at - i];
    now.top.lerp(a.top.clone().lerp(b.top, mix), k);
    now.base.lerp(a.base.clone().lerp(b.base, mix), k);
    for (const key of ["stars", "milky", "glow"] as const) {
      now[key] += (a[key] + (b[key] - a[key]) * mix - now[key]) * k;
    }
    background.uniforms.uGlow.value = now.glow;
    stars.material.uniforms.uStrength.value = now.stars;
    milkyWay.material.uniforms.uStrength.value = now.milky * 0.55;

    if (!calm) {
      stars.material.uniforms.uTime.value = seconds;
      milkyWay.material.uniforms.uTime.value = seconds * 0.5;
      now.travel += (scrolled - now.travel) * k;
      pointer.atX += (pointer.x - pointer.atX) * k;
      pointer.atY += (pointer.y - pointer.atY) * k;
      camera.position.set(
        Math.sin(seconds * 0.07) * 6,
        Math.cos(seconds * 0.05) * 4,
        -now.travel * 950,
      );
      camera.rotation.set(-pointer.atY * 0.08, -pointer.atX * 0.12, 0);
    }
    renderer.render(scene, camera);
  });
  root.classList.add("has-sky");

  return () => {
    stopFrames();
    events.abort();
    root.classList.remove("has-sky");
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
