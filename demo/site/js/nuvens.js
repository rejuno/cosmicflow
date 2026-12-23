/*
 * Nuvens: a transição do primeiro para o segundo bloco da página inicial.
 * O "palco" tem várias telas de altura, mas o conteúdo fica preso (position: sticky). A rolagem vira um
 * número de 0 a 1 (progresso) que move um banco de nuvens desenhado na placa de vídeo (WebGL, sem biblioteca).
 * Quando as nuvens cobrem a tela inteira, a cena 1 é trocada pela cena 2 sem ninguém ver.
 * Sem WebGL ou com "reduzir movimento": as duas cenas viram blocos normais, um embaixo do outro.
 */
(function () {
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MEIO = 0.47; // progresso em que tudo está coberto: hora de trocar a cena

  var VERTICE = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }";
  var PINTURA = [
    "precision highp float; uniform vec2 uRes; uniform float uP; uniform float uT;",
    "float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }",
    "float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0);",
    "  return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y); }",
    "mat2 giro = mat2(0.8, 0.6, -0.6, 0.8);",
    "float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<4;i++){ s += a*ruido(p); p = giro*p*2.03; a *= 0.5; } return s/0.9375; }",
    // "fofo": vales marcados e topos redondos, como uma nuvem cúmulo
    "float fofo(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<5;i++){ s += a*abs(2.0*ruido(p)-1.0); p = giro*p*2.07; a *= 0.5; } return s; }",
    "float estrela(vec2 p, float escala, float corte){ vec2 g = p*escala, c = floor(g), f = fract(g)-0.5; float h = hash(c); if(h < corte) return 0.0;",
    "  vec2 o = (vec2(hash(c+7.1), hash(c+3.7))-0.5)*0.6; vec2 d = abs(f-o); float brilho = 0.55+0.45*sin(uT*(1.0+h*3.0)+h*40.0);",
    "  return brilho*(smoothstep(0.11,0.0,length(d)) + 0.55*smoothstep(0.016,0.0,min(d.x,d.y))*smoothstep(0.42,0.0,max(d.x,d.y))); }",
    "void main(){",
    "  vec2 uv = gl_FragCoord.xy/uRes; vec2 p = vec2(uv.x*uRes.x/uRes.y, uv.y);",
    "  float centro = mix(-1.6, 2.6, uP); float y = uv.y - centro;",
    "  vec2 q = vec2(p.x*1.05 + uT*0.012, y*1.25);",
    "  vec2 torce = vec2(fbm(q*1.6), fbm(q*1.6+vec2(5.2,1.3)));",
    "  vec2 r = q*1.7 + torce*0.30;",
    "  float n = fbm(q*1.5 + torce*0.35 + 3.0);",
    "  float h = fofo(r), hl = fofo(r + vec2(0.05, 0.11));",
    "  float borda = 1.05 - abs(y) + (n-0.5)*0.95 + (h-0.28)*0.95;",
    "  float alfa = smoothstep(0.0, 0.07, borda); if(alfa < 0.003){ gl_FragColor = vec4(0.0); return; }",
    "  float luz = clamp(0.48 + (h-hl)*1.7, 0.0, 1.0);",        // lado virado para a Lua (alto à direita)
    "  float corpo = clamp(h*1.9, 0.0, 1.0);",
    "  vec3 fundo = vec3(0.045,0.040,0.145), indigo = vec3(0.190,0.140,0.400), ameixa = vec3(0.440,0.265,0.500), rosa = vec3(0.930,0.620,0.640), creme = vec3(1.0,0.925,0.900);",
    "  vec3 cor = mix(indigo, ameixa, smoothstep(0.15,0.75,n));",
    "  cor = mix(cor, rosa, smoothstep(0.40,0.95,luz)*smoothstep(0.25,0.9,corpo)*0.85);",
    "  cor = mix(cor, creme, smoothstep(0.72,1.0,luz)*smoothstep(0.45,1.0,corpo)*0.5);",
    "  cor *= (0.58 + 0.42*luz)*(0.55 + 0.6*smoothstep(0.05,0.55,h));",
    "  float abertura = smoothstep(0.47, 0.35, n);",           // brechas: dá para ver o espaço entre as nuvens
    "  vec3 espaco = fundo + vec3(0.10,0.07,0.26)*fbm(q*2.4+9.0);",
    "  cor = mix(cor, espaco, abertura*0.9);",
    "  float e = estrela(p + vec2(0.0,-centro*0.55), 26.0, 0.80) + estrela(p + vec2(3.3,-centro*0.7), 9.0, 0.86);",
    "  cor += vec3(1.0,0.95,0.9)*e*(abertura*0.95 + 0.10*(1.0-luz));",
    "  float contorno = smoothstep(0.0,0.10,borda)*(1.0-smoothstep(0.10,0.34,borda));",
    "  cor += vec3(0.96,0.65,0.63)*contorno*(0.05+0.16*luz);",  // a borda acende com a luz da Lua
    "  cor += (hash(gl_FragCoord.xy)-0.5)*0.025;",
    "  gl_FragColor = vec4(clamp(cor,0.0,1.0)*alfa, alfa);",
    "}"
  ].join("\n");

  var tela = null, gl = null, uni = {};
  function preparar() {
    if (tela) return !!gl;
    tela = document.createElement("canvas"); tela.className = "nuvens"; tela.setAttribute("aria-hidden", "true");
    gl = tela.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return false;
    function parte(tipo, fonte) { var s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    try {
      var prog = gl.createProgram();
      gl.attachShader(prog, parte(gl.VERTEX_SHADER, VERTICE)); gl.attachShader(prog, parte(gl.FRAGMENT_SHADER, PINTURA));
      gl.linkProgram(prog); gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var a = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ["uRes", "uP", "uT"].forEach(function (n) { uni[n] = gl.getUniformLocation(prog, n); });
      return true;
    } catch (e) { console.warn("Nuvens desligadas:", e.message); gl = null; return false; }
  }
  function desenhar(p, tempo) {
    // as nuvens são macias: metade da resolução basta e deixa a rolagem leve
    var k = innerWidth < 700 ? 0.6 : 0.5, w = Math.round(innerWidth * k), h = Math.round(tela.clientHeight * k);
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uni.uRes, w, h); gl.uniform1f(uni.uP, p); gl.uniform1f(uni.uT, tempo);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function faixa(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  var vez = 0;

  function ativar() {
    var minha = ++vez; // invalida o laço da tela anterior
    Nuvens.p = null;
    var palco = document.querySelector("[data-palco]"), topo = document.getElementById("topo");
    topo.classList.remove("topo--palco");
    if (!palco) return;
    document.documentElement.style.setProperty("--topo", topo.offsetHeight + "px");
    var simples = calmo || !preparar();
    palco.classList.toggle("palco--simples", simples);
    if (simples) { topo.classList.add("topo--palco"); return; }
    palco.querySelector(".palco__fixo").appendChild(tela);
    var c1 = palco.querySelector(".cena--1"), c2 = palco.querySelector(".cena--2");
    var t1 = c1.querySelector(".cena__texto"), t2 = c2.querySelector(".cena__texto");
    var horizonte = c1.querySelector(".horizonte"), serras = c2.querySelectorAll("[data-serra]");
    var atual = null, antes = performance.now();

    function quadro(agora) {
      if (minha !== vez || !palco.isConnected) return;
      requestAnimationFrame(quadro);
      var r = palco.getBoundingClientRect(), dt = Math.min(0.05, (agora - antes) / 1000); antes = agora;
      topo.classList.toggle("topo--palco", r.bottom > 90);
      var alvo = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)));
      if (atual === null || r.bottom < -innerHeight) atual = alvo;
      atual += (alvo - atual) * (1 - Math.pow(0.002, dt)); // inércia: a cena "desliza" atrás da rolagem
      if (Math.abs(alvo - atual) < 0.0005) atual = alvo;
      Nuvens.p = r.bottom > 0 ? atual : null;
      if (r.bottom < 0) return;

      var primeira = atual < MEIO;
      c1.style.visibility = primeira ? "visible" : "hidden";
      c2.style.visibility = primeira ? "hidden" : "visible";
      var sai = faixa(0.14, 0.36, atual), entra = faixa(0.60, 0.80, atual);
      t1.style.opacity = 1 - sai; t1.style.transform = "translateY(" + (-sai * 70) + "px) scale(" + (1 - sai * 0.04) + ")";
      t2.style.opacity = entra; t2.style.transform = "translateY(" + ((1 - entra) * 70) + "px)";
      horizonte.style.transform = "translateX(-50%) translateY(" + (atual * 260) + "px)";
      for (var i = 0; i < serras.length; i++) serras[i].style.transform = "translateY(" + ((1 - faixa(0.5, 1, atual)) * (70 + i * 60)) + "px)";

      var pn = (atual - 0.02) / 0.9, mostra = pn > 0.02 && pn < 0.98;
      tela.style.visibility = mostra ? "visible" : "hidden";
      if (mostra) desenhar(pn, agora / 1000);
    }
    requestAnimationFrame(quadro);
  }

  var Nuvens = window.Nuvens = { ativar: ativar, p: null };
})();
