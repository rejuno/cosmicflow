/*
 * Planeta em 3D do topo de "Explorar o céu", feito só com WebGL (sem biblioteca e sem baixar imagem).
 *
 * Funciona em dois tempos, para ficar leve:
 *  1. "Pintura": uma única vez por planeta, a placa de vídeo desenha o mapa da superfície
 *     (cores num quadro, relevo em outro) usando ruído matemático: crateras, faixas, nuvens.
 *  2. "Cena": a cada quadro, só enrola esse mapa numa esfera, gira devagar e aplica a luz do Sol.
 * No Windows, traduzir os programas da placa de vídeo é demorado. Por isso cada planeta tem o seu, só com a
 * própria receita (#if TIPO), e a tradução acontece em segundo plano: a página nunca espera por ela.
 * O planeta não reage à rolagem. Com "menos movimento" no sistema, ele fica parado.
 */
(function () {
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TIPO = { mercurio: 1, venus: 2, marte: 3, jupiter: 4, saturno: 5 };
  var tela, gl, paralelo, progCena, mapas = {}, quadroFbo, atual = "jupiter", proximo = null, vis = 0, tempo = 0, antes = 0, rodando = false, visivel = true;

  var VERT = "attribute vec2 p; varying vec2 v; void main(){ v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
  var RUIDO = [
    "precision highp float; varying vec2 v;",
    "float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }",
    "vec3 h33(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }",
    "float n3(vec3 p){ p += 91.7; vec3 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0);",
    "  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),",
    "             mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }",
    "float fbm(vec3 p){ float s = 0.0, a = 0.5; for(int i=0;i<7;i++){ s += a * n3(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }",
    "float crista(vec3 p){ float s = 0.0, a = 0.5; for(int i=0;i<6;i++){ s += a * (1.0 - abs(2.0 * n3(p) - 1.0)); p = p * 2.1 + 3.7; a *= 0.5; } return s; }",
    // crateras: em cada casinha de uma grade 3D pode existir uma; fundo baixo, borda alta
    "float crateras(vec3 p, float chance){ p += 40.0; vec3 i = floor(p), f = fract(p); float s = 0.0;",
    "  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g = vec3(float(x),float(y),float(z)); vec3 r = h33(i+g);",
    "    if(h31(i+g+17.0) > chance) continue; float raio = 0.18 + 0.32 * r.x * r.y; float d = length(g + 0.2 + 0.6 * r - f) / raio;",
    "    s += (smoothstep(0.55, 1.0, d) - 1.0) * step(d, 1.0) * 0.9 + 0.45 * exp(-pow((d - 1.0) * 5.0, 2.0)); } return s; }",
    "float altura(vec3 d){",
    "\n#if TIPO == 1\n  return fbm(d*3.0)*0.9 + crateras(d*2.6,0.55)*0.34 + crateras(d*6.0,0.6)*0.2 + crateras(d*14.0,0.6)*0.1 + crateras(d*30.0,0.5)*0.05;",
    "#elif TIPO == 2\n  return fbm(d*2.0 + fbm(d*3.0))*0.25;",
    "#elif TIPO == 3\n  return fbm(d*2.2)*1.1 + crista(d*3.4 + fbm(d*2.0))*0.5 + crateras(d*5.0,0.4)*0.14 + crateras(d*13.0,0.45)*0.07 + fbm(d*26.0)*0.12;",
    "#else\n  return 0.0;\n#endif\n}",
    "vec3 direcao(vec2 uv){ float lon = uv.x * 6.2831853, lat = (uv.y - 0.5) * 3.14159265; return vec3(cos(lat)*cos(lon), sin(lat), cos(lat)*sin(lon)); }"
  ].join("\n");
  var COR = RUIDO + "\n" + [
    "vec3 faixas(vec3 d, float forca){",
    "  vec3 e = d * vec3(2.6, 11.0, 2.6); float t1 = fbm(e + fbm(d*vec3(5.0,16.0,5.0))*1.6), t2 = fbm(d*vec3(9.0,34.0,9.0) + t1*2.2);",
    "  float y = d.y + (t1 - 0.5) * 0.085 * forca + (t2 - 0.5) * 0.035 * forca;",
    "  float b = 0.5 + 0.5 * sin(y * 17.0 + 0.6) * 0.62 + (n3(vec3(y * 13.0, 3.0, 1.0)) - 0.5) * 0.75;",
    "  return vec3(clamp(b, 0.0, 1.0), t1, t2); }",
    "void main(){ vec3 d = direcao(v), c; float lat = abs(d.y);",
    "#if TIPO == 1\n { float h = altura(d), m = fbm(d*2.0+9.0); c = mix(vec3(0.27,0.25,0.24), vec3(0.72,0.67,0.61), smoothstep(0.15,0.85,h)); c = mix(c, vec3(0.50,0.43,0.37), smoothstep(0.45,0.7,m)*0.5); c *= 0.8 + 0.4*fbm(d*18.0); }",
    "#elif TIPO == 2\n { vec3 q = d*vec3(1.4,3.4,1.4); float a = fbm(q + vec3(0.0, lat*1.5, 0.0)), b = fbm(q*1.5 + a*3.0), e = fbm(q*3.0 + b*3.4);",
    "    c = mix(vec3(0.62,0.36,0.16), vec3(0.97,0.86,0.63), smoothstep(0.25,0.72,b*0.6+e*0.45)); c = mix(c, vec3(0.80,0.52,0.25), smoothstep(0.5,0.8,a)*0.45); }",
    "#elif TIPO == 3\n { float h = altura(d), m = fbm(d*1.7+4.0+fbm(d*4.0)*0.6); c = mix(vec3(0.44,0.23,0.16), vec3(0.83,0.58,0.42), smoothstep(0.35,1.2,h)); c = mix(c, vec3(0.21,0.14,0.12), smoothstep(0.46,0.60,m)*0.78); c *= 0.82 + 0.36*fbm(d*22.0);",
    "    float gelo = smoothstep(0.90, 0.945, lat + (fbm(d*9.0)-0.5)*0.09 + (d.y < 0.0 ? 0.015 : 0.0)); c = mix(c, vec3(0.95,0.93,0.92), gelo); }",
    "#elif TIPO == 4\n { vec3 f = faixas(d, 1.0); c = mix(vec3(0.55,0.31,0.18), vec3(0.95,0.88,0.77), smoothstep(0.18,0.78,f.x)); c = mix(c, vec3(0.80,0.56,0.38), smoothstep(0.45,0.7,f.y)*0.35); c *= 0.86 + 0.28*f.z;",
    "    c = mix(c, vec3(0.46,0.40,0.38)*(0.7+0.6*f.y), smoothstep(0.62,0.95,lat)*0.75);",
    "    float lon = atan(d.z, d.x); vec2 q = vec2((lon - 1.1)*0.93, d.y + 0.37) / vec2(0.23, 0.105); float r = length(q + (f.yz-0.5)*0.35);",
    "    float giro = fbm(vec3(q*1.4, 2.0) + r*1.5); c = mix(c, vec3(0.94,0.86,0.76), smoothstep(1.5,1.05,r)*0.65); c = mix(c, mix(vec3(0.68,0.26,0.14), vec3(0.85,0.47,0.30), giro), smoothstep(1.05,0.78,r)); }",
    "#else\n { vec3 f = faixas(d, 0.3); c = mix(vec3(0.72,0.57,0.36), vec3(0.96,0.88,0.69), smoothstep(0.1,0.85,f.x)); c = mix(c, vec3(0.62,0.58,0.46), smoothstep(0.75,1.0,lat)*0.6); c *= 0.94 + 0.12*f.z; }\n#endif",
    "  gl_FragColor = vec4(c, 1.0); }"
  ].join("\n");
  // relevo: quanto a superfície sobe para o lado (r) e para cima (g)
  var RELEVO = RUIDO + "\n" + "void main(){ vec3 d = direcao(v); float e = 0.0032; vec3 l = normalize(vec3(-d.z, 0.0001, d.x)), c = cross(l, d); float h = altura(d); vec2 g = vec2(altura(normalize(d + l*e)) - h, altura(normalize(d + c*e)) - h) / e; gl_FragColor = vec4(clamp(g * 0.045 + 0.5, 0.0, 1.0), 0.0, 1.0); }";
  var CENA = [
    "precision highp float; varying vec2 v; uniform vec2 uTela, uCentro; uniform float uRaio, uTempo, uTipo, uVis; uniform sampler2D uCor, uRelevo;",
    "float h11(float x){ return fract(sin(x * 127.1) * 43758.5453); } float n1(float x){ float i = floor(x), f = fract(x); return mix(h11(i), h11(i+1.0), f*f*(3.0-2.0*f)); }",
    "float anel(float r){ float a = smoothstep(1.24,1.30,r) * smoothstep(2.28,2.22,r); a *= mix(0.35, 1.0, smoothstep(1.48,1.56,r)); a *= 1.0 - 0.93 * smoothstep(1.93,1.96,r) * smoothstep(2.05,2.02,r); return a * (0.55 + 0.45 * n1(r*70.0)) * (0.8 + 0.2 * n1(r*260.0)); }",
    "void main(){",
    "  vec2 p = (v * uTela - uCentro) / uRaio; float r = length(p), px = 1.6 / uRaio; bool temAnel = uTipo > 4.5;",
    "  if(r > (temAnel ? 2.4 : 1.9)){ gl_FragColor = vec4(0.0); return; }",
    "  vec3 L = normalize(vec3(-0.62, 0.50, 0.52));",
    "  vec3 N = temAnel ? normalize(vec3(0.30, 0.86, 0.36)) : normalize(vec3(0.24, 0.96, 0.10));", // eixo de rotação
    "  vec3 X = normalize(cross(N, vec3(0.0,0.0,1.0))), Z = cross(X, N);",
    "  vec3 luzAr = uTipo < 1.5 ? vec3(0.55,0.60,0.75) : uTipo < 2.5 ? vec3(1.0,0.80,0.50) : uTipo < 3.5 ? vec3(0.95,0.60,0.45) : vec3(0.95,0.82,0.70);",
    "  vec3 cor = vec3(0.0); float alfa = 0.0; float z = -9.0;",
    "  if(r < 1.0){ z = sqrt(1.0 - r*r); vec3 n = vec3(p, z); vec3 d = vec3(dot(n,X), dot(n,N), dot(n,Z));",
    "    vec2 uv = vec2(fract(atan(d.z, d.x)/6.2831853 + uTempo), asin(clamp(d.y,-1.0,1.0))/3.14159265 + 0.5);",
    "    vec3 base = texture2D(uCor, uv).rgb; vec2 g = (texture2D(uRelevo, uv).rg - 0.502) / 0.045;",
    "    vec3 lado = normalize(cross(N, n) + 1e-4), cima = cross(n, lado); float f = uTipo < 1.5 ? 0.20 : 0.13; vec3 nb = normalize(n - (lado * -g.x + cima * g.y) * f * smoothstep(0.0,0.35,z));",
    "    float geral = dot(n, L), luz = smoothstep(-0.06, 0.16, geral) * max(0.0, mix(geral, dot(nb, L), uTipo > 3.5 ? 0.0 : 1.0));",
    "    cor = base * base * (luz * (uTipo < 1.5 ? 2.1 : uTipo < 2.5 ? 1.15 : uTipo < 3.5 ? 1.6 : 1.2) + 0.006); cor *= mix(0.55, 1.0, pow(z, 0.45));",
    "    cor += luzAr * pow(1.0 - z, 3.0) * smoothstep(-0.1, 0.6, geral) * (uTipo < 1.5 ? 0.10 : 0.28);",
    "    if(temAnel){ float t = -dot(n, N) / dot(L, N); if(t > 0.0) cor *= 1.0 - 0.75 * anel(length(n + L*t)); }",
    "    alfa = smoothstep(1.0, 1.0 - px, r); cor = (sqrt(cor) + vec3(0.15,0.09,0.25) * (1.0 - smoothstep(-0.15, 0.55, geral))) * alfa; }", // a sombra pega o roxo do céu,
    "  float fora = max(r - 1.0, 0.0), lado2 = smoothstep(-0.35, 1.0, dot(normalize(p + 1e-4), normalize(L.xy)));", // brilho em volta, só do lado do Sol
    "  float halo = (exp(-fora*30.0)*0.42 + exp(-fora*6.0)*0.13) * lado2 * smoothstep(temAnel ? 2.3 : 1.85, 1.2, r) * (1.0 - alfa); cor += luzAr * halo; alfa = max(alfa, halo * 0.6);",
    "  if(temAnel){ float za = -(N.x*p.x + N.y*p.y)/N.z; vec3 P = vec3(p, za); float ra = length(P), a = anel(ra); if(za > z || r > 1.0){ vec3 ca = mix(vec3(0.66,0.54,0.40), vec3(0.95,0.87,0.72), n1(ra*24.0)); float t = dot(P, L); if(t < 0.0) ca *= mix(0.06, 1.0, smoothstep(0.96, 1.04, length(P - L*t))); a *= 0.92; cor = mix(cor, ca, a); alfa = mix(alfa, 1.0, a); } }",
    "  gl_FragColor = vec4(cor, alfa) * uVis; }"
  ].join("\n");

  // Só pede a tradução; quem pergunta se terminou é o pronto(), sem travar a página.
  function programa(fs) {
    var p = gl.createProgram(), u = {};
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s);
    });
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
    return { p: p, ok: false, u: function (n) { return n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)); } };
  }
  function pronto(prog) {
    if (prog.ok) return true;
    if (paralelo && !gl.getProgramParameter(prog.p, paralelo.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(prog.p, gl.LINK_STATUS) && !gl.isContextLost()) {
      console.warn("Planeta 3D desligado:", gl.getProgramInfoLog(prog.p));
      if (tela.parentElement) tela.parentElement.classList.add("sem-3d");
      gl = null; return false;
    }
    return (prog.ok = true);
  }
  function textura(w, h) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function preparar() {
    tela = document.createElement("canvas"); tela.className = "ex-planeta"; tela.setAttribute("aria-hidden", "true");
    gl = tela.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return false;
    paralelo = gl.getExtension("KHR_parallel_shader_compile"); progCena = programa(CENA);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    quadroFbo = gl.createFramebuffer();
    tela.addEventListener("webglcontextlost", function () { gl = null; tela = null; mapas = {}; }); // na próxima visita recomeça do zero
    return true;
  }
  function pedir(nome) {
    var tipo = "#define TIPO " + TIPO[nome] + "\n";
    return mapas[nome] || (mapas[nome] = { progs: [programa(tipo + COR), programa(tipo + RELEVO)] });
  }
  // Com o planeta da vez na tela, adianta os outros, um por vez, para o clique já encontrar tudo pronto.
  function adiantar() {
    if (!paralelo) return;
    var nomes = Object.keys(TIPO);
    for (var i = 0; i < nomes.length; i++) {
      var m = mapas[nomes[i]];
      if (!m) { pedir(nomes[i]); return; }
      if (!m.cor && !(pronto(m.progs[0]) && pronto(m.progs[1]))) return;
    }
  }
  function pintar(nome) { // passo 1: só na primeira vez que cada planeta aparece; devolve null enquanto prepara
    var m = pedir(nome);
    if (m.cor) return m;
    if (!pronto(m.progs[0]) || !pronto(m.progs[1])) return null;
    var pequena = innerWidth < 700, w = pequena ? 1024 : 2048, h = w / 2, cor = textura(w, h), relevo = textura(w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, quadroFbo); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND);
    [cor, relevo].forEach(function (t, i) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.useProgram(m.progs[i].p); gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    m.cor = cor; m.relevo = relevo;
    return m;
  }
  function desenhar() { // passo 2: todo quadro
    var caixa = tela.parentElement, W = caixa.clientWidth, H = caixa.clientHeight, esc = Math.min(devicePixelRatio || 1, 1.5);
    var w = Math.round(W * esc), h = Math.round(H * esc);
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
    var m = pintar(atual), u = progCena.u, estreita = W < 900;
    // No computador ele nasce atrás da faixa, à direita; no celular fica inteiro acima do título.
    var anel = atual === "saturno", raio = (estreita ? Math.min(W * 0.44, 175) : Math.min(H * 0.80, W * 0.315)) * (anel ? (estreita ? 0.62 : 0.55) : 1);
    var cx = W * (estreita ? 0.6 : anel ? 0.8 : 0.755), cy = estreita ? H - 180 : H * (anel ? 0.46 : 0.16);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(progCena.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.cor); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, m.relevo); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u("uCor"), 0); gl.uniform1i(u("uRelevo"), 1);
    gl.uniform2f(u("uTela"), w, h); gl.uniform2f(u("uCentro"), cx * esc, cy * esc);
    gl.uniform1f(u("uRaio"), raio * esc * (0.94 + 0.06 * vis)); gl.uniform1f(u("uTempo"), tempo); gl.uniform1f(u("uTipo"), TIPO[atual]); gl.uniform1f(u("uVis"), vis);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function quadro(t) {
    if (!gl || !tela.isConnected) { rodando = false; return; }
    var preparado = pronto(progCena) && !!pintar(proximo || atual); // o planeta antigo fica na tela até o novo estar pronto
    if (!gl) { rodando = false; return; }
    if (calmo && preparado) { if (proximo) { atual = proximo; proximo = null; } vis = 1; desenhar(); rodando = false; return; }
    requestAnimationFrame(quadro);
    var dt = Math.min(0.05, (t - antes) / 1000); antes = t;
    if (!visivel || document.hidden || (!preparado && !(proximo && mapas[atual] && mapas[atual].cor))) return;
    tempo = (tempo + dt * 0.0075) % 1;
    if (proximo && preparado) { vis = Math.max(0, vis - dt * 3.2); if (vis === 0) { atual = proximo; proximo = null; } }
    else { vis = Math.min(1, vis + dt * 1.8); if (vis === 1) adiantar(); if (!gl) return; }
    desenhar();
  }
  function ligar() { if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } }

  window.Planeta3D = {
    // caixa: o elemento do topo da página, que recebe o desenho
    montar: function (caixa, nome) {
      if (!gl && !preparar()) { caixa.classList.add("sem-3d"); return; }
      atual = nome; proximo = null; vis = 0;
      caixa.insertBefore(tela, caixa.firstChild);
      new IntersectionObserver(function (e) { visivel = e[e.length - 1].isIntersecting; }).observe(tela);
      ligar();
    },
    trocar: function (nome) { if (gl && nome !== (proximo || atual)) { proximo = nome; ligar(); } }
  };
  if (calmo) addEventListener("resize", function () { if (gl && tela.isConnected) ligar(); });
})();
