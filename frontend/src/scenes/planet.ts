/*
 * O PLANETA EM 3D do topo de "Explorar o céu", só com WebGL: sem biblioteca e sem baixar imagem.
 * Primeiro pinta o mapa da superfície, uma vez por planeta. Depois, a cada quadro, só gira a esfera.
 * No Windows, preparar os programas da placa de vídeo demora: acontece em segundo plano, e a página
 * nunca espera por eles. Fora da tela ou com a aba escondida, para de desenhar.
 */
import type { VisiblePlanet } from "../lib/planets";
import { prefersReducedMotion } from "./motion";
import { COLOR, RELIEF, SCENE, VERTEX } from "./planetShaders";

const TYPES: Record<VisiblePlanet, number> = {
  mercury: 1,
  venus: 2,
  mars: 3,
  jupiter: 4,
  saturn: 5,
};
const NAMES = Object.keys(TYPES) as VisiblePlanet[];

type Program = {
  program: WebGLProgram;
  ready: boolean;
  uniforms: Map<string, WebGLUniformLocation>;
};
type Surface = { programs: [Program, Program]; maps?: [WebGLTexture, WebGLTexture] };

export type PlanetScene = { show: (planet: VisiblePlanet) => void; stop: () => void };

export function startPlanet(host: HTMLElement, first: VisiblePlanet): PlanetScene {
  const canvas = document.createElement("canvas");
  canvas.className = "explore-planet";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!context) throw new Error("sem WebGL");
  const gl = context;
  const background = gl.getExtension("KHR_parallel_shader_compile");
  const still = prefersReducedMotion();

  // Só pede a preparação. Quem pergunta se terminou é isReady, sem travar a página
  function compile(fragment: string): Program {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    return { program, ready: false, uniforms: new Map() };
  }
  function isReady(item: Program): boolean {
    if (item.ready) return true;
    if (background && !gl.getProgramParameter(item.program, background.COMPLETION_STATUS_KHR))
      return false;
    if (!gl.getProgramParameter(item.program, gl.LINK_STATUS)) {
      if (!gl.isContextLost())
        console.warn("Planeta 3D desligado:", gl.getProgramInfoLog(item.program));
      stop();
      return false;
    }
    return (item.ready = true);
  }

  const scene = compile(SCENE);
  const surfaces = new Map<VisiblePlanet, Surface>();
  const frameBuffer = gl.createFramebuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function surfaceOf(planet: VisiblePlanet): Surface {
    let surface = surfaces.get(planet);
    if (!surface) {
      const type = `#define TIPO ${TYPES[planet]}\n`;
      surface = { programs: [compile(type + COLOR), compile(type + RELIEF)] };
      surfaces.set(planet, surface);
    }
    return surface;
  }

  function texture(width: number, height: number): WebGLTexture {
    const result = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, result);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return result;
  }

  // Só na primeira vez que cada planeta aparece. Sem resposta, ainda está preparando
  function paint(planet: VisiblePlanet) {
    const surface = surfaceOf(planet);
    if (surface.maps) return surface.maps;
    if (!surface.programs.every(isReady)) return undefined;
    const width = innerWidth < 700 ? 1024 : 2048;
    const height = width / 2;
    const maps: Surface["maps"] = [texture(width, height), texture(width, height)];
    gl.bindFramebuffer(gl.FRAMEBUFFER, frameBuffer);
    gl.viewport(0, 0, width, height);
    maps.forEach((map, i) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
      gl.useProgram(surface.programs[i].program);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return (surface.maps = maps);
  }

  // Com o planeta da vez na tela, adianta os outros, um por vez: o clique já encontra tudo pronto
  function prepareNext() {
    if (!background) return;
    for (const planet of NAMES) {
      const known = surfaces.has(planet);
      const { programs, maps } = surfaceOf(planet);
      if (!known || (!maps && !programs.every(isReady))) return;
    }
  }

  let current = first;
  let next: VisiblePlanet | undefined;
  let opacity = 0;
  let turn = 0;

  function uniform(name: string): WebGLUniformLocation | null {
    const known = scene.uniforms.get(name);
    if (known) return known;
    const location = gl.getUniformLocation(scene.program, name);
    if (location) scene.uniforms.set(name, location);
    return location;
  }

  function draw() {
    const maps = paint(current);
    if (!maps) return;
    const { clientWidth: W, clientHeight: H } = host;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    const [width, height] = [Math.round(W * scale), Math.round(H * scale)];
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    // No computador ele nasce atrás da faixa, à direita. No celular fica inteiro, acima do título
    const narrow = W < 900;
    const rings = current === "saturn";
    const size = narrow ? Math.min(W * 0.44, 175) : Math.min(H * 0.8, W * 0.315);
    const radius = size * (rings ? (narrow ? 0.62 : 0.55) : 1);
    const x = W * (narrow ? 0.6 : rings ? 0.8 : 0.755);
    const y = narrow ? H - 180 : H * (rings ? 0.46 : 0.16);

    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(scene.program);
    maps.forEach((map, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, map);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(uniform("uCor"), 0);
    gl.uniform1i(uniform("uRelevo"), 1);
    gl.uniform2f(uniform("uTela"), width, height);
    gl.uniform2f(uniform("uCentro"), x * scale, y * scale);
    gl.uniform1f(uniform("uRaio"), radius * scale * (0.94 + 0.06 * opacity));
    gl.uniform1f(uniform("uTempo"), turn);
    gl.uniform1f(uniform("uTipo"), TYPES[current]);
    gl.uniform1f(uniform("uVis"), opacity);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let frame = 0;
  let before = 0;
  let onScreen = true;
  let stopped = false;

  function step(now: number) {
    frame = 0;
    if (stopped) return;
    const ready = isReady(scene) && !!paint(next ?? current);
    if (stopped) return;
    if (still && ready) {
      // Menos movimento: um quadro só, sem girar
      current = next ?? current;
      next = undefined;
      opacity = 1;
      draw();
      return;
    }
    frame = requestAnimationFrame(step);
    const seconds = Math.min(0.05, (now - before) / 1000);
    before = now;
    // O planeta antigo fica na tela até o novo estar pronto
    const oldOne = next !== undefined && surfaces.get(current)?.maps;
    if (!onScreen || document.hidden || (!ready && !oldOne)) return;
    turn = (turn + seconds * 0.0075) % 1;
    if (next && ready) {
      opacity = Math.max(0, opacity - seconds * 3.2);
      if (opacity === 0) {
        current = next;
        next = undefined;
      }
    } else {
      opacity = Math.min(1, opacity + seconds * 1.8);
      if (opacity === 1) prepareNext();
      if (stopped) return;
    }
    draw();
  }
  function wake() {
    if (frame || stopped) return;
    before = performance.now();
    frame = requestAnimationFrame(step);
  }

  const sight = new IntersectionObserver((entries) => {
    onScreen = entries.at(-1)!.isIntersecting;
  });
  const onLost = () => stop();
  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    sight.disconnect();
    removeEventListener("resize", wake);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.remove();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  host.prepend(canvas);
  sight.observe(canvas);
  addEventListener("resize", wake); // parado, precisa de um quadro novo
  canvas.addEventListener("webglcontextlost", onLost);
  wake();

  return {
    show(planet) {
      if (planet === (next ?? current)) return;
      next = planet;
      wake();
    },
    stop,
  };
}
