/*
 * Céu 3D com Three.js: estrelas piscando e a Via Láctea.
 *
 * - "A noite passando": cada seção da página tem um momento da noite (entardecer, começo da noite,
 *   noite funda, madrugada com a Via Láctea, amanhecer no rodapé). Ao rolar, as cores do céu
 *   mudam suavemente e a câmera "viaja" entre as estrelas.
 * - Melhoria progressiva: sem WebGL, sem internet ou com "reduzir movimento", o site continua
 *   funcionando com o fundo em CSS (e, com "reduzir movimento", o céu fica parado e só muda de cor).
 * - O Three.js vem do CDN com versão fixa e "integrity" no importmap do index.html.
 */
(function () {
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var leve = matchMedia("(max-width: 640px)").matches || (navigator.hardwareConcurrency || 8) <= 4;
  window.Ceu3D = { ativo: false };

  function temWebGL() {
    try { var c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
  }
  if (!temWebGL()) return;

  import("three").then(iniciar).catch(function (e) { console.warn("Céu 3D desligado:", e && e.message); });

  // Momentos da noite. topo/base = cores do céu; estrelas e via = intensidade; brilho = luz rosada no horizonte.
  // As cores da base foram escolhidas para o texto lilás manter contraste de pelo menos 4,5:1.
  var MOMENTOS = [
    { nome: "entardecer", topo: "#3a1d55", base: "#6a3352", estrelas: 0.5, via: 0.1, brilho: 0.9 },
    { nome: "comeco da noite", topo: "#24206a", base: "#4a2a6a", estrelas: 0.8, via: 0.35, brilho: 0.25 },
    { nome: "noite funda", topo: "#070520", base: "#16124a", estrelas: 1, via: 0.85, brilho: 0 },
    { nome: "madrugada", topo: "#0b1640", base: "#16306a", estrelas: 1, via: 1, brilho: 0.05 },
    { nome: "amanhecer", topo: "#2a1a5c", base: "#6a3352", estrelas: 0.35, via: 0.1, brilho: 1 }
  ];
  var TELAS_DE_TRABALHO = /^#\/painel/; // céu calmo e fixo na "noite funda"

  function iniciar(THREE) {
    // As cores do céu são escolhidas em sRGB (como no CSS) e os shaders escrevem direto na tela,
    // então desligamos a conversão automática de cores do Three.js para não escurecer tudo.
    THREE.ColorManagement.enabled = false;
    var canvas = document.createElement("canvas");
    canvas.id = "ceu3d";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: "low-power" });
    var pixel = Math.min(window.devicePixelRatio || 1, leve ? 1.25 : 1.75);
    renderer.setPixelRatio(pixel);
    var cena = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 2500);

    // ---------- fundo em degradê (um retângulo que cobre a tela, desenhado antes de tudo) ----------
    var fundoMat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { uTopo: { value: new THREE.Color() }, uBase: { value: new THREE.Color() }, uBrilho: { value: 0 }, uRosa: { value: new THREE.Color("#f4a6a0") } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }",
      fragmentShader: [
        "uniform vec3 uTopo; uniform vec3 uBase; uniform vec3 uRosa; uniform float uBrilho; varying vec2 vUv;",
        "void main(){",
        "  vec3 cor = mix(uBase, uTopo, smoothstep(0.0, 1.0, vUv.y));",
        "  cor += uRosa * uBrilho * 0.22 * pow(1.0 - vUv.y, 5.0);", // horizonte rosado, fraco para manter o contraste
        "  gl_FragColor = vec4(cor, 1.0);",
        "}"
      ].join("\n")
    });
    var fundo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fundoMat);
    fundo.frustumCulled = false; fundo.renderOrder = -1;
    cena.add(fundo);

    // ---------- estrelas (um "shader" faz cada uma piscar no seu ritmo) ----------
    function nuvemDePontos(qtd, gerar, intensidadeBase) {
      var pos = new Float32Array(qtd * 3), tam = new Float32Array(qtd), fase = new Float32Array(qtd), cor = new Float32Array(qtd * 3);
      var paleta = [new THREE.Color("#f6eef3"), new THREE.Color("#b9aecb"), new THREE.Color("#f4a6a0"), new THREE.Color("#cfe3ff")];
      for (var i = 0; i < qtd; i++) {
        var p = gerar(i);
        pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2];
        tam[i] = p[3]; fase[i] = Math.random();
        var r = Math.random(), c = paleta[r < 0.68 ? 0 : r < 0.86 ? 1 : r < 0.94 ? 3 : 2];
        cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b;
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("aTam", new THREE.BufferAttribute(tam, 1));
      g.setAttribute("aFase", new THREE.BufferAttribute(fase, 1));
      g.setAttribute("aCor", new THREE.BufferAttribute(cor, 3));
      var m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTempo: { value: 0 }, uPixel: { value: pixel }, uIntensidade: { value: intensidadeBase } },
        vertexShader: [
          "uniform float uTempo; uniform float uPixel; uniform float uIntensidade;",
          "attribute float aTam; attribute float aFase; attribute vec3 aCor;",
          "varying vec3 vCor; varying float vAlfa;",
          "void main(){",
          "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
          "  gl_Position = projectionMatrix * mv;",
          "  float pisca = 0.6 + 0.4 * sin(uTempo * (0.6 + aFase * 1.8) + aFase * 6.2831);",
          "  gl_PointSize = clamp(aTam * uPixel * (320.0 / -mv.z), 0.0, 7.0 * uPixel);",
          "  vCor = aCor;",
          "  vAlfa = pisca * uIntensidade * smoothstep(2.0, 40.0, -mv.z);", // some ao chegar muito perto da câmera
          "}"
        ].join("\n"),
        fragmentShader: [
          "varying vec3 vCor; varying float vAlfa;",
          "void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vCor, a * a * vAlfa); }"
        ].join("\n")
      });
      var pts = new THREE.Points(g, m);
      pts.frustumCulled = false;
      cena.add(pts);
      return m;
    }
    var aleat = function (a, b) { return a + Math.random() * (b - a); };
    var gauss = function () { return (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2; };

    var estrelasMat = nuvemDePontos(leve ? 1800 : 4500, function () {
      var grande = Math.random() < 0.04;
      return [aleat(-520, 520), aleat(-320, 320), aleat(-1700, 60), grande ? aleat(2.8, 4.2) : aleat(0.9, 2.0)];
    }, 1);
    // Via Láctea: muitos pontos pequenos numa faixa inclinada, bem ao fundo.
    var viaMat = nuvemDePontos(leve ? 2600 : 7000, function () {
      var x = aleat(-1100, 1100);
      return [x, x * 0.42 + gauss() * 70, aleat(-1900, -1150), aleat(0.6, 1.4)];
    }, 0.5);

    // ---------- estado, rolagem e mouse ----------
    var alvo = { t: 0, topo: new THREE.Color(), base: new THREE.Color(), estrelas: 1, via: 1, brilho: 0 };
    var atual = { t: 0, topo: new THREE.Color(MOMENTOS[0].topo), base: new THREE.Color(MOMENTOS[0].base), estrelas: 0.5, via: 0.1, brilho: 0.5, viagem: 0 };
    var mouse = { x: 0, y: 0, ax: 0, ay: 0 };
    var cA = new THREE.Color(), cB = new THREE.Color();

    function momento(t) { // mistura os dois momentos vizinhos
      var f = Math.max(0, Math.min(1, t)) * (MOMENTOS.length - 1), i = Math.min(MOMENTOS.length - 2, Math.floor(f)), k = f - i;
      var a = MOMENTOS[i], b = MOMENTOS[i + 1];
      alvo.topo.copy(cA.set(a.topo)).lerp(cB.set(b.topo), k);
      alvo.base.copy(cA.set(a.base)).lerp(cB.set(b.base), k);
      alvo.estrelas = a.estrelas + (b.estrelas - a.estrelas) * k;
      alvo.via = a.via + (b.via - a.via) * k;
      alvo.brilho = a.brilho + (b.brilho - a.brilho) * k;
    }

    // Em que seção está o meio da tela? Vira um número de 0 (primeira) a 1 (rodapé).
    function lerPosicao() {
      if (TELAS_DE_TRABALHO.test(location.hash)) { alvo.t = 0.5; alvo.viagem = 0.3; return; }
      if (/^#\/(cliente|entrar|reservar)/.test(location.hash)) { alvo.t = 0; alvo.viagem = 0.1; return; } // área do cliente: entardecer parado
      var secoes = Array.prototype.slice.call(document.querySelectorAll("#conteudo > section"));
      var rodape = document.querySelector(".rodape"); if (rodape && rodape.offsetHeight) secoes.push(rodape);
      var meio = innerHeight * 0.55, f = 0;
      secoes.forEach(function (sec, i) {
        var r = sec.getBoundingClientRect();
        if (r.top <= meio) f = i + Math.min(1, (meio - r.top) / Math.max(1, r.height));
      });
      // Ao chegar no fim da página, é amanhecer (mesmo se o rodapé for baixo).
      var fim = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      alvo.t = fim ? 1 : Math.min(1, f / Math.max(1, secoes.length)); // durante a troca de página pode não haver seção nenhuma
      var total = document.documentElement.scrollHeight - innerHeight;
      alvo.viagem = total > 0 ? scrollY / total : 0;
    }
    alvo.viagem = 0;

    function redimensionar() {
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight, false);
    }
    addEventListener("resize", redimensionar);
    addEventListener("scroll", lerPosicao, { passive: true });
    addEventListener("hashchange", function () { setTimeout(lerPosicao, 50); });
    addEventListener("pointermove", function (e) { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });
    redimensionar(); lerPosicao();

    var relogio = new THREE.Clock();
    function quadro() {
      var dt = Math.min(0.05, relogio.getDelta()), tempo = relogio.elapsedTime;
      momento(alvo.t);
      var k = 1 - Math.pow(0.04, dt); // suavização independente do FPS
      atual.topo.lerp(alvo.topo, k); atual.base.lerp(alvo.base, k);
      atual.estrelas += (alvo.estrelas - atual.estrelas) * k;
      atual.via += (alvo.via - atual.via) * k;
      atual.brilho += (alvo.brilho - atual.brilho) * k;
      atual.t += (alvo.t - atual.t) * k;
      fundoMat.uniforms.uTopo.value.copy(atual.topo);
      fundoMat.uniforms.uBase.value.copy(atual.base);
      fundoMat.uniforms.uBrilho.value = atual.brilho;
      estrelasMat.uniforms.uIntensidade.value = atual.estrelas;
      viaMat.uniforms.uIntensidade.value = atual.via * 0.55;

      if (!calmo) {
        estrelasMat.uniforms.uTempo.value = tempo; viaMat.uniforms.uTempo.value = tempo * 0.5;
        atual.viagem += (alvo.viagem - atual.viagem) * k;
        mouse.ax += (mouse.x - mouse.ax) * k; mouse.ay += (mouse.y - mouse.ay) * k;
      }
      // A câmera "viaja" para dentro do céu conforme a página desce, balança de leve e segue o mouse.
      camera.position.set(Math.sin(tempo * 0.07) * (calmo ? 0 : 6), Math.cos(tempo * 0.05) * (calmo ? 0 : 4), -atual.viagem * 950);
      camera.rotation.set(-mouse.ay * 0.08, -mouse.ax * 0.12, 0);

      renderer.render(cena, camera);
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);

    document.documentElement.classList.add("ceu-3d");
    window.Ceu3D = {
      ativo: true,
      // Para os testes: em que momento da noite o céu está agora.
      estado: function () { return { t: Math.round(atual.t * 100) / 100, alvo: Math.round(alvo.t * 100) / 100, topo: "#" + atual.topo.getHexString(), base: "#" + atual.base.getHexString() }; }
    };
  }
})();
