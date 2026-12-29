/*
 * NUVENS: a passagem do primeiro para o segundo título da página Início.
 * O palco tem várias telas de altura, mas o conteúdo fica preso. A rolagem vira um número de 0 a 1,
 * que move um banco de nuvens desenhado na placa de vídeo (WebGL). Quando elas cobrem a tela inteira,
 * a cena 1 é trocada pela 2 sem ninguém ver.
 * Com "menos movimento" ou em navegador sem WebGL, as duas cenas viram blocos comuns.
 */
import { clamp, everyFrame, onFirstMove, prefersReducedMotion, smooth } from "./motion";

const COVERED = 0.47; // ponto em que as nuvens cobrem tudo: hora de trocar a cena

const VERTEX = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }";
const FRAGMENT = `
  precision highp float; uniform vec2 uRes; uniform float uP; uniform float uT;
  float grain(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  // Só números inteiros e pequenos: em alguns celulares, a conta com frações dava um resultado de cada
  // lado da mesma linha, e as nuvens apareciam com emendas
  float shuffle(float x){ x = mod(x, 289.0); return floor(mod((34.0*x + 1.0)*x, 289.0) + 0.5); }
  float hash(vec2 c){ c = floor(c + 0.5); return shuffle(shuffle(c.x) + mod(c.y, 289.0))/289.0; }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0);
    return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y); }
  mat2 spin = mat2(0.8, 0.6, -0.6, 0.8);
  float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<4;i++){ s += a*noise(p); p = spin*p*2.03; a *= 0.5; } return s/0.9375; }
  // "fofo": vales marcados e topos redondos, como uma nuvem cúmulo
  float puffy(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<5;i++){ s += a*abs(2.0*noise(p)-1.0); p = spin*p*2.07; a *= 0.5; } return s; }
  float star(vec2 p, float size, float cut){ vec2 g = p*size, c = floor(g), f = fract(g)-0.5; float h = hash(c); if(h < cut) return 0.0;
    vec2 o = (vec2(hash(c+7.0), hash(c+31.0))-0.5)*0.6; vec2 d = abs(f-o); float shine = 0.55+0.45*sin(uT*(1.0+h*3.0)+h*40.0);
    return shine*(smoothstep(0.11,0.0,length(d)) + 0.55*smoothstep(0.016,0.0,min(d.x,d.y))*smoothstep(0.42,0.0,max(d.x,d.y))); }
  void main(){
    vec2 uv = gl_FragCoord.xy/uRes; vec2 p = vec2(uv.x*uRes.x/uRes.y, uv.y);
    float center = mix(-1.6, 2.6, uP); float y = uv.y - center;
    vec2 q = vec2(p.x*1.05 + uT*0.012, y*1.25);
    vec2 twist = vec2(fbm(q*1.6), fbm(q*1.6+vec2(5.2,1.3)));
    vec2 r = q*1.7 + twist*0.30;
    float n = fbm(q*1.5 + twist*0.35 + 3.0);
    float h = puffy(r), hl = puffy(r + vec2(0.05, 0.11));
    float edge = 1.05 - abs(y) + (n-0.5)*0.95 + (h-0.28)*0.95;
    float alpha = smoothstep(0.0, 0.07, edge); if(alpha < 0.003){ gl_FragColor = vec4(0.0); return; }
    float light = clamp(0.48 + (h-hl)*1.7, 0.0, 1.0);  // lado virado para a Lua (alto à direita)
    float body = clamp(h*1.9, 0.0, 1.0);
    vec3 depth = vec3(0.045,0.040,0.145), indigo = vec3(0.190,0.140,0.400), plum = vec3(0.440,0.265,0.500), pink = vec3(0.930,0.620,0.640), cream = vec3(1.0,0.925,0.900);
    vec3 color = mix(indigo, plum, smoothstep(0.15,0.75,n));
    color = mix(color, pink, smoothstep(0.40,0.95,light)*smoothstep(0.25,0.9,body)*0.85);
    color = mix(color, cream, smoothstep(0.72,1.0,light)*smoothstep(0.45,1.0,body)*0.5);
    color *= (0.58 + 0.42*light)*(0.55 + 0.6*smoothstep(0.05,0.55,h));
    float gap = smoothstep(0.47, 0.35, n);  // brechas: dá para ver o espaço entre as nuvens
    vec3 space = depth + vec3(0.10,0.07,0.26)*fbm(q*2.4+9.0);
    color = mix(color, space, gap*0.9);
    float e = star(p + vec2(0.0,-center*0.55), 26.0, 0.80) + star(p + vec2(3.3,-center*0.7), 9.0, 0.86);
    color += vec3(1.0,0.95,0.9)*e*(gap*0.95 + 0.10*(1.0-light));
    float rim = smoothstep(0.0,0.10,edge)*(1.0-smoothstep(0.10,0.34,edge));
    color += vec3(0.96,0.65,0.63)*rim*(0.05+0.16*light);  // a borda acende com a luz da Lua
    color += (grain(gl_FragCoord.xy)-0.5)*0.025;
    gl_FragColor = vec4(clamp(color,0.0,1.0)*alpha, alpha);
  }
`;

type Painter = {
  canvas: HTMLCanvasElement;
  state: () => "waiting" | "ready" | "failed";
  draw: (p: number, time: number) => void;
  stop: () => void;
};

function createPainter(): Painter | null {
  const canvas = document.createElement("canvas");
  canvas.className = "clouds";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "low-power" });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);

  // A placa de vídeo prepara as nuvens por conta própria. Perguntar o resultado antes da hora
  // travaria a página até ela terminar, então primeiro perguntamos se já acabou
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  let state: "waiting" | "ready" | "failed" = "waiting";
  let [uRes, uP, uT]: (WebGLUniformLocation | null)[] = [];
  function check() {
    if (state !== "waiting") return state;
    if (parallel && !gl!.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return state;
    if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) {
      console.warn("Nuvens desligadas:", gl!.getProgramInfoLog(program));
      return (state = "failed");
    }
    gl!.useProgram(program);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, gl!.createBuffer());
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl!.STATIC_DRAW);
    const position = gl!.getAttribLocation(program, "a");
    gl!.enableVertexAttribArray(position);
    gl!.vertexAttribPointer(position, 2, gl!.FLOAT, false, 0, 0);
    [uRes, uP, uT] = ["uRes", "uP", "uT"].map((name) => gl!.getUniformLocation(program, name));
    return (state = "ready");
  }

  return {
    canvas,
    state: check,
    draw(p, time) {
      // As nuvens são macias: metade da resolução basta e deixa a rolagem leve
      const scale = innerWidth < 700 ? 0.6 : 0.5;
      const width = Math.round(innerWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      gl.uniform2f(uRes, width, height);
      gl.uniform1f(uP, p);
      gl.uniform1f(uT, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    stop() {
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

export function startClouds(root: HTMLElement): () => void {
  const stage = root.querySelector<HTMLElement>(".stage");
  const header = root.querySelector<HTMLElement>(".header");
  if (!stage || !header) return () => {};

  if (prefersReducedMotion() || typeof WebGLRenderingContext === "undefined") {
    stage.classList.add("stage--simple");
    return () => stage.classList.remove("stage--simple");
  }

  const find = (selector: string) => stage.querySelector<HTMLElement>(selector)!;
  const [first, second] = [find(".scene--1"), find(".scene--2")];
  const [firstText, secondText] = [find(".scene--1 .scene__text"), find(".scene--2 .scene__text")];
  const ridges = stage.querySelectorAll<SVGElement>(".ridges");

  // As nuvens só existem depois do primeiro movimento: na chegada, elas nem aparecem.
  // Se não der para desenhar, a página segue sem elas: uma cena só troca pela outra
  let painter: Painter | null = null;
  const cancel = onFirstMove(() => {
    painter = createPainter();
    if (painter) find(".stage__pin").append(painter.canvas);
  });

  let current: number | null = null;
  let before = performance.now();

  const stopFrames = everyFrame((now) => {
    const box = stage.getBoundingClientRect();
    const elapsed = Math.min(0.05, (now - before) / 1000);
    before = now;
    header.classList.toggle("header--stage", box.bottom > 90);

    const target = clamp(-box.top / Math.max(1, box.height - innerHeight));
    if (current === null || box.bottom < -innerHeight) current = target;
    current += (target - current) * (1 - Math.pow(0.02, elapsed)); // a cena desliza atrás da rolagem
    if (Math.abs(target - current) < 0.0005) current = target;
    if (box.bottom < 0) return;

    const isFirst = current < COVERED;
    first.style.visibility = isFirst ? "visible" : "hidden";
    second.style.visibility = isFirst ? "hidden" : "visible";
    const leaving = smooth(0.14, 0.36, current);
    const arriving = smooth(0.6, 0.8, current);
    firstText.style.opacity = String(1 - leaving);
    firstText.style.pointerEvents = leaving > 0.7 ? "none" : ""; // o botão que já sumiu não clica
    firstText.style.transform = `translateY(${-leaving * 40}px)`;
    secondText.style.opacity = String(arriving);
    secondText.style.transform = `translateY(${(1 - arriving) * 40}px)`;
    const down = 1 - smooth(0.5, 1, current);
    ridges.forEach((ridge, i) => {
      ridge.style.transform = `translateY(${down * (40 + i * 35)}px)`;
    });

    const p = (current - 0.02) / 0.9;
    const visible = p > 0.02 && p < 0.98;
    if (!painter) return;
    const ready = visible && painter.state() === "ready";
    painter.canvas.style.visibility = ready ? "visible" : "hidden";
    if (ready) painter.draw(p, now / 1000);
  });

  return () => {
    stopFrames();
    cancel();
    painter?.stop();
    for (const el of [first, second, firstText, secondText, ...ridges]) {
      el.style.visibility = el.style.opacity = el.style.transform = el.style.pointerEvents = "";
    }
  };
}
