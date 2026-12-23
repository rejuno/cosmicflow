/*
 * Luneta: o telescópio que sai da serra ("Acima das nuvens"), vira 3D e fica parado ao lado dos passeios.
 * - Uma tela transparente e fixa por cima da página. Um número p (0 a 1) diz em que ponto da passagem estamos:
 *   0 = silhueta pequena na serra, 1 = telescópio grande e iluminado no lugar dele (.visita__palco).
 * - Só redesenha quando algo muda: parado, não gasta placa de vídeo.
 * - Sem WebGL ou sem internet, os passeios aparecem sem o telescópio. Com "menos movimento", ele já aparece pronto.
 */
(function () {
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FOV = 24, ALTURA = 4.75; // altura do modelo, nas unidades dele
  var vez = 0, motor = null, pedido = null;

  function limite(x) { return Math.max(0, Math.min(1, x)); }
  function macio(a, b, x) { x = limite((x - a) / (b - a)); return x * x * (3 - 2 * x); }

  // ---------- o modelo ----------
  function montar(T) {
    function mat(cor, aspero, metal, mais) { return new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: aspero, metalness: metal }, mais)); }
    var creme = mat("#eadbe6", 0.32, 0.15), cobre = mat("#eea893", 0.24, 1), madeira = mat("#6b3d63", 0.5, 0.1), escuro = mat("#1c1636", 0.45, 0.35), dentro = mat("#0a0718", 0.9, 0, { side: T.BackSide });
    var vidro = new T.MeshPhysicalMaterial({ color: "#3a2f8f", roughness: 0.04, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, emissive: "#2a1a6a", emissiveIntensity: 0.5 });
    var tudo = new T.Group(), tubo = new T.Group();

    function peca(geo, m, x, y, z, pai) { var o = new T.Mesh(geo, m); o.position.set(x, y, z); (pai || tudo).add(o); return o; }
    // cilindro deitado no eixo do tubo (rf = raio da frente, rt = raio de trás)
    function cano(rf, rt, comp, m, x, y, aberto) { var o = peca(new T.CylinderGeometry(rf, rt, comp, 56, 1, !!aberto), m, x, y || 0, 0, tubo); o.rotation.z = -Math.PI / 2; return o; }
    function aro(r, grosso, m, x, y) { var o = peca(new T.TorusGeometry(r, grosso, 18, 64), m, x, y || 0, 0, tubo); o.rotation.y = Math.PI / 2; return o; }

    // tubo, para-sol e lente
    cano(0.36, 0.36, 2.5, creme, 0.1);
    cano(0.46, 0.46, 0.8, creme, 1.68, 0, true); cano(0.445, 0.445, 0.8, dentro, 1.68, 0, true);
    cano(0.475, 0.475, 0.1, cobre, 1.3); aro(0.452, 0.026, cobre, 2.08);
    cano(0.375, 0.375, 0.07, cobre, 0.78); cano(0.375, 0.375, 0.07, cobre, -1.12);
    var lente = peca(new T.SphereGeometry(0.43, 48, 32), vidro, 1.84, 0, 0, tubo); lente.scale.set(0.24, 1, 1);
    // parte de trás: focalizador, botões e ocular
    cano(0.36, 0.2, 0.32, escuro, -1.3); cano(0.2, 0.2, 0.42, escuro, -1.64); cano(0.13, 0.13, 0.42, cobre, -2.02);
    [-1, 1].forEach(function (l) { var b = peca(new T.CylinderGeometry(0.13, 0.13, 0.1, 28), cobre, -1.66, -0.16, l * 0.27, tubo); b.rotation.x = Math.PI / 2; });
    var eixoBotao = peca(new T.CylinderGeometry(0.04, 0.04, 0.5, 14), cobre, -1.66, -0.16, 0, tubo); eixoBotao.rotation.x = Math.PI / 2;
    var prisma = peca(new T.BoxGeometry(0.34, 0.34, 0.3), escuro, -2.3, 0.03, 0, tubo); prisma.rotation.z = Math.PI / 4;
    peca(new T.CylinderGeometry(0.115, 0.115, 0.3, 32), cobre, -2.3, 0.3, 0, tubo); peca(new T.CylinderGeometry(0.16, 0.13, 0.26, 32), escuro, -2.3, 0.54, 0, tubo);
    // buscadora (a luneta pequena de cima)
    cano(0.1, 0.1, 1.05, creme, -0.45, 0.6); cano(0.13, 0.13, 0.2, cobre, 0.12, 0.6); cano(0.075, 0.075, 0.2, escuro, -1.05, 0.6);
    [-0.2, -0.7].forEach(function (x) { aro(0.125, 0.03, escuro, x, 0.6); peca(new T.BoxGeometry(0.09, 0.2, 0.1), escuro, x, 0.42, 0, tubo); });
    // abraçadeiras
    [-0.42, 0.4].forEach(function (x) { aro(0.385, 0.05, escuro, x); });
    peca(new T.BoxGeometry(1.25, 0.1, 0.2), escuro, 0, -0.45, 0, tubo);
    tubo.position.set(0, 3.3, 0); tubo.rotation.z = 0.6;
    tudo.add(tubo);

    // cabeça da montagem
    var disco = peca(new T.CylinderGeometry(0.27, 0.27, 0.13, 48), cobre, 0, 3.24, 0.5); disco.rotation.x = Math.PI / 2;
    var miolo = peca(new T.CylinderGeometry(0.1, 0.1, 0.17, 32), escuro, 0, 3.24, 0.51); miolo.rotation.x = Math.PI / 2;
    peca(new T.BoxGeometry(0.2, 0.72, 0.11), escuro, 0, 2.92, 0.47);
    peca(new T.BoxGeometry(0.34, 0.14, 0.72), escuro, 0, 2.6, 0.18);
    peca(new T.CylinderGeometry(0.2, 0.24, 0.2, 40), cobre, 0, 2.48, 0);
    peca(new T.CylinderGeometry(0.34, 0.27, 0.24, 40), escuro, 0, 2.3, 0);

    // tripé
    function entre(a, b, r1, r2, m) { var d = new T.Vector3().subVectors(b, a), o = new T.Mesh(new T.CylinderGeometry(r1, r2, d.length(), 24), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); tudo.add(o); }
    [20, 140, 260].forEach(function (g) {
      var a = g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      var cima = new T.Vector3(c * 0.22, 2.3, s * 0.22), pe = new T.Vector3(c * 1.15, 0.04, s * 1.15);
      var em = function (k) { return new T.Vector3().lerpVectors(cima, pe, k); };
      entre(cima, em(0.56), 0.095, 0.085, madeira); entre(em(0.53), em(0.6), 0.11, 0.11, cobre);
      entre(em(0.6), em(0.95), 0.06, 0.055, madeira); entre(em(0.94), pe, 0.08, 0.06, escuro);
      entre(new T.Vector3(0, 1.12, 0), em(0.52), 0.025, 0.025, cobre);
    });
    peca(new T.CylinderGeometry(0.4, 0.4, 0.05, 48), madeira, 0, 1.13, 0); peca(new T.TorusGeometry(0.4, 0.025, 12, 64), cobre, 0, 1.13, 0).rotation.x = Math.PI / 2;
    peca(new T.CylinderGeometry(0.04, 0.04, 1.1, 16), cobre, 0, 1.7, 0);

    // facho de luz saindo da lente e sombra no chão
    var luz = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uF: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform float uF; varying vec2 vUv; void main(){ float a = pow(1.0 - vUv.y, 2.2) * 0.2 * uF; gl_FragColor = vec4(vec3(0.96, 0.74, 0.8) * a, a); }" });
    var facho = cano(1.15, 0.42, 2.4, luz, 3.1, 0, true); facho.renderOrder = 5;
    var chao = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uF: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform float uF; varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d) * 0.6 * uF; gl_FragColor = vec4(vec3(0.04, 0.02, 0.1) * a, a); }" });
    var sombra = peca(new T.CircleGeometry(1.9, 64), chao, 0, 0, 0); sombra.rotation.x = -Math.PI / 2; sombra.renderOrder = -1;
    luz.premultipliedAlpha = chao.premultipliedAlpha = true;
    return { tudo: tudo, luz: luz, chao: chao };
  }

  // luzes nas cores do site, para o metal ter o que refletir
  function ambiente(T, renderer) {
    var estudio = new T.Scene();
    estudio.background = new T.Color("#140e2e");
    [["#ffd9d2", 7, -4, 5, 4, 4, 3], ["#f4a6a0", 5, 6, 1, 2, 2, 5], ["#7a6be0", 4, -6, -1, -1, 3, 5], ["#fff4f0", 9, 2, 7, 0, 5, 1.2], ["#8a3f7a", 3, 0, -5, 3, 7, 2]].forEach(function (l) {
      var o = new T.Mesh(new T.PlaneGeometry(l[5], l[6]), new T.MeshBasicMaterial({ color: new T.Color(l[0]).multiplyScalar(l[1]), side: T.DoubleSide }));
      o.position.set(l[2], l[3], l[4]); o.lookAt(0, 0, 0); estudio.add(o);
    });
    var p = new T.PMREMGenerator(renderer), alvo = p.fromScene(estudio, 0.03);
    p.dispose();
    return alvo.texture;
  }

  function ligar(T) {
    var tela = document.createElement("canvas");
    tela.className = "luneta"; tela.setAttribute("aria-hidden", "true");
    var renderer = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.outputColorSpace = T.LinearSRGBColorSpace; // cores em sRGB, igual ao céu 3D
    renderer.setClearColor(0x000000, 0);
    var cena = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, 10, 20000);
    cena.environment = ambiente(T, renderer);
    var chave = new T.DirectionalLight("#ffd2c8", 1), contra = new T.DirectionalLight("#7f6cff", 1);
    chave.position.set(-3, 5, 6); contra.position.set(5, 2, -5); cena.add(chave, contra);
    var m = montar(T); cena.add(m.tudo);
    document.body.appendChild(tela);
    var L = 0, A = 0;
    function medir() {
      if (L === innerWidth && A === innerHeight) return;
      L = innerWidth; A = innerHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(L, A, false);
      camera.aspect = L / A; camera.position.set(0, 0, A / 2 / Math.tan(FOV * Math.PI / 360)); // 1 unidade = 1 pixel da tela
      camera.updateProjectionMatrix();
    }
    return {
      tela: tela,
      // x, y = onde o tripé pisa (em pixels da tela); alt = altura em pixels; luz 0..1; giro em radianos
      desenhar: function (x, y, alt, luz, giro) {
        medir();
        m.tudo.position.set(x - L / 2, A / 2 - y, 0); m.tudo.scale.setScalar(alt / ALTURA); m.tudo.rotation.set(0.1 * luz, giro, 0);
        cena.environmentIntensity = 0.75 * luz; chave.intensity = 1.5 * luz; contra.intensity = 1.6 * luz;
        m.luz.uniforms.uF.value = m.chao.uniforms.uF.value = macio(0.6, 1, luz);
        renderer.render(cena, camera);
      }
    };
  }

  // ---------- a passagem ----------
  function ativar() {
    var minha = ++vez, visita = document.querySelector("[data-visita]");
    if (motor) motor.tela.style.visibility = "hidden";
    if (!visita) return;
    if (!pedido) pedido = import("three").then(function (T) { T.ColorManagement.enabled = false; motor = ligar(T); motor.desenhar(innerWidth / 2, innerHeight, innerHeight * 0.6, 1, -0.5); }).catch(function (e) { pedido = null; console.warn("Telescópio 3D desligado:", e && e.message); document.documentElement.classList.add("sem-luneta"); });
    pedido && pedido.then(function () { if (motor && minha === vez && visita.isConnected) rodar(minha, visita); });
    if (!calmo) abrirFotos(minha, visita);
  }

  function rodar(minha, visita) {
    var palco = visita.querySelector(".visita__palco"), desenho = document.querySelector("[data-luneta-2d]");
    var p = null, antes = performance.now(), ultimo = "";
    document.documentElement.classList.remove("sem-luneta");
    (function quadro(agora) {
      if (minha !== vez || !visita.isConnected) { if (minha === vez) motor.tela.style.visibility = "hidden"; return; }
      requestAnimationFrame(quadro);
      var H = innerHeight, v = visita.getBoundingClientRect(), r = palco.getBoundingClientRect();
      var dt = Math.min(0.05, ((agora || antes) - antes) / 1000); antes = agora || antes;
      var alvo = calmo ? (v.top < H ? 1 : 0) : limite(1 - v.top / (H * 1.25));
      if (p === null || calmo) p = alvo;
      p += (alvo - p) * (1 - Math.pow(0.0008, dt));
      if (Math.abs(alvo - p) < 0.0008) p = alvo;
      var mostra = p > 0.004 && r.bottom > 0;
      motor.tela.style.visibility = mostra ? "visible" : "hidden";
      if (desenho) desenho.style.opacity = p > 0.004 ? 0 : 1;
      if (!mostra) return;

      var e = calmo ? 1 : macio(0, 1, p), preso = parseFloat(getComputedStyle(palco).top) || 0;
      var estreito = innerWidth < 900;
      var alt1 = calmo || !estreito ? Math.min(H * 0.66, r.width * 0.98) : r.height * 0.86;
      var x1 = r.left + r.width * (estreito ? 0.5 : 0.48), y1 = (calmo ? r.top : Math.min(r.top, preso)) + r.height * (estreito ? 0.97 : 0.88);
      var s = desenho ? desenho.getBoundingClientRect() : null;
      var x0 = s && s.width ? s.left + s.width / 2 : innerWidth / 2, y0 = s && s.width ? s.bottom : H * 0.8, alt0 = s && s.height ? s.height * 1.35 : 50;
      var x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e, alt = alt0 * Math.pow(alt1 / alt0, e);
      var luz = macio(0.1, 0.75, p), giro = -(Math.PI * 2 + 0.5) * e;
      var chaveQ = [x.toFixed(1), y.toFixed(1), alt.toFixed(1), luz.toFixed(3), innerWidth, H].join();
      if (chaveQ === ultimo) return; // nada mudou: não redesenha
      ultimo = chaveQ;
      motor.desenhar(x, y, alt, luz, giro);
    })();
  }

  // As fotos aparecem em círculo, como na ocular, e se abrem até o tamanho todo.
  function abrirFotos(minha, visita) {
    var itens = Array.prototype.map.call(visita.querySelectorAll(".visita__item"), function (a) { return { a: a, f: a.querySelector(".visita__foto"), v: 0 }; });
    var palco = visita.querySelector(".visita__palco"), titulo = visita.querySelector(".visita__titulo");
    (function quadro() {
      if (minha !== vez || !visita.isConnected) return;
      requestAnimationFrame(quadro);
      var H = innerHeight, estreito = innerWidth < 900, corte = estreito ? palco.getBoundingClientRect().bottom : 0;
      titulo.style.setProperty("--corte", estreito ? Math.round(corte - titulo.getBoundingClientRect().top) + "px" : "-200px");
      itens.forEach(function (i) {
        var r = i.f.getBoundingClientRect();
        if (r.top > H * 1.2 || r.bottom < -H) return;
        var t = macio(0, 1, (H * 0.98 - r.top) / (H * 0.62));
        i.v += (t - i.v) * 0.16;
        i.f.style.setProperty("--abre", i.v.toFixed(3));
        // no celular, o passeio some ao passar por baixo do telescópio
        i.a.style.setProperty("--corte", estreito ? Math.round(corte - i.a.getBoundingClientRect().top) + "px" : "-200px");
      });
    })();
  }

  window.Luneta = { ativar: ativar };
})();
