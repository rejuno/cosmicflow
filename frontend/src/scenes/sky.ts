/*
 * CÉU 3D: estrelas piscando e a Via Láctea, atrás de toda a página.
 * "A noite passando": cada seção tem um momento da noite, do entardecer ao amanhecer. Ao rolar,
 * as cores mudam aos poucos e a câmera viaja entre as estrelas.
 * Escrito direto em WebGL: assim o celular não baixa a biblioteca 3D, que só o telescópio usa.
 * Sem WebGL, fica o degradê parado do CSS. Com "menos movimento", só as cores mudam.
 */
import { clamp, everyFrame, prefersReducedMotion } from "./motion";

type Color = [number, number, number];
const toColor = (hex: string): Color => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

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
  top: toColor(m.top),
  base: toColor(m.base),
}));

const BACKGROUND_VERTEX = `
  attribute vec2 aPlace; varying vec2 vUv;
  void main(){ vUv = aPlace * 0.5 + 0.5; gl_Position = vec4(aPlace, 0.0, 1.0); }
`;
const BACKGROUND_FRAGMENT = `
  precision mediump float;
  uniform vec3 uTop; uniform vec3 uBase; uniform float uGlow; varying vec2 vUv;
  void main(){
    vec3 color = mix(uBase, uTop, smoothstep(0.0, 1.0, vUv.y));
    color += vec3(0.957, 0.651, 0.627) * uGlow * 0.22 * pow(1.0 - vUv.y, 5.0);  // horizonte rosado, fraco para manter o contraste
    gl_FragColor = vec4(color, 1.0);
  }
`;
const STAR_VERTEX = `
  precision highp float;
  uniform float uTime; uniform float uPixel; uniform float uStrength;
  uniform vec3 uCamera; uniform vec2 uTurn; uniform vec2 uLens;  // uLens: quanto a lente aproxima, em x e y
  attribute vec3 aPlace; attribute float aSize; attribute float aPhase; attribute vec3 aColor;
  varying vec3 vColor; varying float vAlpha;
  void main(){
    vec3 p = aPlace - uCamera;
    float sx = sin(uTurn.x), cx = cos(uTurn.x), sy = sin(uTurn.y), cy = cos(uTurn.y);
    p = vec3(p.x, p.y * cx + p.z * sx, p.z * cx - p.y * sx);  // olhar para cima e para baixo
    p = vec3(p.x * cy - p.z * sy, p.y, p.x * sy + p.z * cy);  // e para os lados
    gl_Position = vec4(p.xy * uLens, -p.z * 0.999, -p.z);
    float blink = 0.6 + 0.4 * sin(uTime * (0.6 + aPhase * 1.8) + aPhase * 6.2831);
    gl_PointSize = clamp(aSize * uPixel * (320.0 / max(0.1, -p.z)), 0.0, 7.0 * uPixel);
    vColor = aColor;
    vAlpha = blink * uStrength * smoothstep(2.0, 40.0, -p.z);  // some ao chegar muito perto da câmera
  }
`;
const STAR_FRAGMENT = `
  precision mediump float;
  varying vec3 vColor; varying float vAlpha;
  void main(){ float d = length(gl_PointCoord - 0.5); float a = 1.0 - smoothstep(0.0, 0.5, d); gl_FragColor = vec4(vColor, a * a * vAlpha); }
`;

const between = (a: number, b: number) => a + Math.random() * (b - a);
// Perto do zero é mais comum: é o que concentra os pontos no meio da faixa
const bell = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2;

type Point = [x: number, y: number, z: number, size: number];

const LENS = 1 / Math.tan((60 * Math.PI) / 360); // 60 graus de visão
const PALETTE = ["#f6eef3", "#b9aecb", "#cfe3ff", "#f4a6a0"].map(toColor);
const STAR_PARTS = [
  ["aPlace", 3],
  ["aSize", 1],
  ["aPhase", 1],
  ["aColor", 3],
] as const;
const FLOATS = 8; // quantos números descrevem uma estrela

function createPoints(count: number, place: () => Point) {
  const data = new Float32Array(count * FLOATS);
  for (let i = 0; i < count; i++) {
    const pick = Math.random();
    const color = PALETTE[pick < 0.68 ? 0 : pick < 0.86 ? 1 : pick < 0.94 ? 2 : 3];
    data.set([...place(), Math.random(), ...color], i * FLOATS);
  }
  return data;
}

function createProgram(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    uniform(name: string) {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
      return places.get(name)!;
    },
  };
}

function createBuffer(gl: WebGLRenderingContext, data: Float32Array) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return buffer;
}

export function startSky(root: HTMLElement): () => void {
  const calm = prefersReducedMotion();
  const light = innerWidth <= 640 || (navigator.hardwareConcurrency || 8) <= 4;
  const pixel = Math.min(devicePixelRatio || 1, light ? 1.25 : 1.75);

  const canvas = document.createElement("canvas");
  canvas.className = "sky-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return () => {};

  const background = createProgram(gl, BACKGROUND_VERTEX, BACKGROUND_FRAGMENT);
  const star = createProgram(gl, STAR_VERTEX, STAR_FRAGMENT);
  for (const { program } of [background, star]) {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("Céu 3D desligado:", gl.getProgramInfoLog(program));
      return () => {};
    }
  }
  root.prepend(canvas);

  const now = {
    top: [...MOMENTS[0].top] as Color,
    base: [...MOMENTS[0].base] as Color,
    stars: 0,
    milky: 0,
    glow: 0.5,
    travel: 0,
  };
  const corners = createBuffer(gl, new Float32Array([-1, -1, 3, -1, -1, 3]));
  const stars = createPoints(light ? 1800 : 4500, () => {
    const size = Math.random() < 0.04 ? between(2.8, 4.2) : between(0.9, 2);
    return [between(-520, 520), between(-320, 320), between(-1700, 60), size];
  });
  // Via Láctea: muitos pontos pequenos numa faixa inclinada, bem ao fundo
  const milkyWay = createPoints(light ? 2600 : 7000, () => {
    const x = between(-1100, 1100);
    return [x, x * 0.42 + bell() * 70, between(-1900, -1150), between(0.6, 1.4)];
  });
  const groups = [stars, milkyWay].map((data) => ({
    buffer: createBuffer(gl, data),
    count: data.length / FLOATS,
  }));
  const corner = gl.getAttribLocation(background.program, "aPlace");
  const parts = STAR_PARTS.map(([name, size]) => ({
    at: gl.getAttribLocation(star.program, name),
    size,
  }));
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE); // a luz das estrelas se soma ao fundo

  const camera = { x: 0, y: 0, z: 0, turnX: 0, turnY: 0 };
  function draw(seconds: number) {
    if (!gl) return;
    gl.disable(gl.BLEND);
    gl.useProgram(background.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(background.uniform("uTop"), now.top);
    gl.uniform3fv(background.uniform("uBase"), now.base);
    gl.uniform1f(background.uniform("uGlow"), now.glow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.useProgram(star.program);
    gl.uniform1f(star.uniform("uPixel"), pixel);
    gl.uniform3f(star.uniform("uCamera"), camera.x, camera.y, camera.z);
    gl.uniform2f(star.uniform("uTurn"), camera.turnX, camera.turnY);
    gl.uniform2f(star.uniform("uLens"), LENS / (innerWidth / innerHeight), LENS);
    groups.forEach(({ buffer, count }, i) => {
      gl.uniform1f(star.uniform("uTime"), seconds * (i ? 0.5 : 1));
      gl.uniform1f(star.uniform("uStrength"), i ? now.milky * 0.55 : now.stars);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      let offset = 0;
      for (const { at, size } of parts) {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, FLOATS * 4, offset * 4);
        offset += size;
      }
      gl.drawArrays(gl.POINTS, 0, count);
    });
  }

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
    canvas.width = Math.round(innerWidth * pixel);
    canvas.height = Math.round(innerHeight * pixel);
    gl?.viewport(0, 0, canvas.width, canvas.height);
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
    for (const key of ["top", "base"] as const) {
      for (const c of [0, 1, 2]) {
        now[key][c] += (a[key][c] + (b[key][c] - a[key][c]) * mix - now[key][c]) * k;
      }
    }
    for (const key of ["stars", "milky", "glow"] as const) {
      now[key] += (a[key] + (b[key] - a[key]) * mix - now[key]) * k;
    }
    if (!calm) {
      now.travel += (scrolled - now.travel) * k;
      pointer.atX += (pointer.x - pointer.atX) * k;
      pointer.atY += (pointer.y - pointer.atY) * k;
      camera.x = Math.sin(seconds * 0.07) * 6;
      camera.y = Math.cos(seconds * 0.05) * 4;
      camera.z = -now.travel * 950;
      camera.turnX = -pointer.atY * 0.08;
      camera.turnY = -pointer.atX * 0.12;
    }
    draw(calm ? 0 : seconds);
  });
  root.classList.add("has-sky");

  function stop() {
    stopFrames();
    events.abort();
    root.classList.remove("has-sky");
    canvas.remove();
  }
  // Com pouca memória, o celular pode desligar o desenho: volta o degradê do CSS
  canvas.addEventListener("webglcontextlost", stop, events);
  return () => {
    stop();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
