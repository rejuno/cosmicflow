/*
 * Movimento: animações com a biblioteca Motion (versão para JS puro, carregada pelo CDN).
 * Regra de ouro: animação é "melhoria progressiva". Se o Motion não carregar (sem internet)
 * ou se a pessoa pediu menos movimento no sistema, o site funciona igual, só que parado.
 */
(function () {
  var M = window.Motion;
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ligado = !!M && !calmo;
  if (ligado) document.documentElement.classList.add("movimento");
  var primeiraTela = true;
  var MOLA = { type: "spring", stiffness: 260, damping: 26 };
  var SUAVE = [0.22, 1, 0.36, 1]; // curva "ease-out" longa, entra rápido e assenta devagar
  var desligar = []; // observadores da tela anterior, desligados a cada troca de tela

  function $$(sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); }

  // Blocos que "entram" ao rolar: os filhos de cada .wrap; se o filho for uma grade, entram os itens dela.
  function blocos() {
    var lista = [];
    $$("#conteudo section > .wrap, #conteudo section.heroi .heroi__texto").forEach(function (w) {
      Array.prototype.forEach.call(w.children, function (f) {
        if (/\b(grade|grade-2|grade-3|numeros|noites|lista)\b/.test(f.className) && f.children.length > 1) lista.push.apply(lista, f.children);
        else lista.push(f);
      });
    });
    return lista.filter(function (el, i, a) { return a.indexOf(el) === i && el.offsetParent !== null; });
  }

  function entradaAoRolar() {
    var porGrupo = new Map();
    blocos().forEach(function (el) {
      el.style.opacity = "0";
      el.style.transform = "translateY(28px)";
      porGrupo.set(el.parentElement, (porGrupo.get(el.parentElement) || []).concat(el));
    });
    porGrupo.forEach(function (itens) {
      itens.forEach(function (el, i) {
        var parar = M.inView(el, function () {
          M.animate(el, { opacity: 1, transform: "translateY(0px)" }, { duration: 0.7, ease: SUAVE, delay: Math.min(i, 6) * 0.07 });
        }, { amount: 0.15 });
        desligar.push(parar);
      });
    });
  }

  // A nota do céu "conta" do valor anterior até o novo.
  var ultimaNota = 0;
  function contarNota(mesmaTela) {
    var b = document.querySelector(".ceu__nota b");
    if (!b) return;
    var alvo = parseFloat(b.textContent.replace(",", "."));
    var de = mesmaTela ? ultimaNota : 0;
    ultimaNota = alvo;
    if (de === alvo) return;
    b.textContent = de.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    M.animate(de, alvo, {
      duration: 1.1, ease: SUAVE,
      onUpdate: function (v) { b.textContent = v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
    });
  }

  // Barras das noites e do gráfico de nuvens crescem de baixo para cima, uma depois da outra.
  function crescerBarras() {
    [".noite__b", ".grafico span"].forEach(function (sel) {
      var barras = $$(sel);
      if (!barras.length) return;
      barras.forEach(function (b) { b.style.transformOrigin = "bottom"; });
      M.animate(barras, { transform: ["scaleY(0)", "scaleY(1)"] }, { duration: 0.6, ease: SUAVE, delay: M.stagger(0.05, { startDelay: 0.15 }) });
    });
  }

  // A Lua aparece girando de leve, como se "chegasse" no céu.
  function lua() {
    M.animate(".lua", { opacity: [0, 1], transform: ["rotate(-25deg) scale(.7)", "rotate(0deg) scale(1)"] }, { duration: 0.9, ease: SUAVE, delay: M.stagger(0.03) });
  }

  // Estrelas piscando no topo da página inicial, com um leve efeito de profundidade ao rolar.
  function estrelas() {
    var heroi = document.querySelector(".heroi");
    if (!heroi || heroi.querySelector(".estrelas")) return;
    var camada = document.createElement("div");
    camada.className = "estrelas";
    camada.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 46; i++) {
      var s = document.createElement("i");
      var t = 1 + Math.random() * 2.2;
      s.style.cssText = "left:" + (Math.random() * 100) + "%;top:" + (Math.random() * 78) + "%;width:" + t + "px;height:" + t + "px";
      camada.appendChild(s);
      M.animate(s, { opacity: [0.15, 0.95, 0.15] }, { duration: 2 + Math.random() * 3.5, repeat: Infinity, delay: Math.random() * 3, ease: "easeInOut" });
    }
    heroi.prepend(camada);
    desligar.push(M.scroll(M.animate(camada, { transform: ["translateY(0px)", "translateY(90px)"] }, { ease: "linear" }), { target: heroi, offset: ["start start", "end start"] }));
    estrelaCadente(camada);
  }
  function estrelaCadente(camada) {
    var vivo = true;
    desligar.push(function () { vivo = false; });
    (function proxima() {
      setTimeout(function () {
        if (!vivo || !camada.isConnected) return;
        var r = document.createElement("b");
        r.style.cssText = "left:" + (20 + Math.random() * 60) + "%;top:" + (Math.random() * 30) + "%";
        camada.appendChild(r);
        M.animate(r, { opacity: [0, 1, 0], transform: ["translate(0,0) rotate(-30deg)", "translate(-220px,120px) rotate(-30deg)"] }, { duration: 1.1, ease: "easeOut" })
          .then(function () { r.remove(); });
        proxima();
      }, 5000 + Math.random() * 6000);
    })();
  }

  // Botões e cartões reagem ao mouse e ao toque (efeito "mola").
  function toque() {
    desligar.push(M.press(".btn, .noite, .chip", function (el) {
      M.animate(el, { scale: 0.95 }, MOLA);
      return function () { M.animate(el, { scale: 1 }, MOLA); };
    }));
    desligar.push(M.hover(".cartao--link, .foto", function (el) {
      M.animate(el, { y: -6 }, MOLA);
      return function () { M.animate(el, { y: 0 }, MOLA); };
    }));
  }

  // Avisos de céu ruim no painel chamam atenção uma vez.
  function avisos() {
    M.animate(".aviso--ruim", { transform: ["translateX(0px)", "translateX(-6px)", "translateX(6px)", "translateX(-3px)", "translateX(0px)"] }, { duration: 0.5, delay: 0.4 });
  }


  // Título gigante: cada palavra sobe de dentro de uma "janela" (como nos sites de revista).
  function tituloGigante() {
    var h1 = document.querySelector(".titulo-gigante");
    if (!h1 || h1.dataset.dividido) return;
    h1.dataset.dividido = "1";
    (function dividir(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (filho) {
        if (filho.nodeType === 1) return dividir(filho);
        if (filho.nodeType !== 3 || !filho.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        filho.textContent.split(/(\s+)/).forEach(function (parte) {
          if (!parte) return;
          if (/^\s+$/.test(parte)) { frag.appendChild(document.createTextNode(parte)); return; }
          var janela = document.createElement("span"), p = document.createElement("span");
          janela.className = "palavra"; p.textContent = parte; janela.appendChild(p); frag.appendChild(janela);
        });
        no.replaceChild(frag, filho);
      });
    })(h1);
    M.animate(h1.querySelectorAll(".palavra > span"), { transform: ["translateY(110%)", "translateY(0%)"] }, { duration: 0.9, ease: SUAVE, delay: M.stagger(0.07, { startDelay: 0.15 }) });
  }

  // O cartão da nota flutua devagar e inclina em 3D seguindo o mouse.
  function cartaoFlutuante() {
    var heroi = document.querySelector(".heroi"), c = heroi && heroi.querySelector(".ceu");
    if (!c) return;
    M.animate(c, { y: [0, -10, 0] }, { duration: 6, repeat: Infinity, ease: "easeInOut" });
    heroi.addEventListener("pointermove", function (e) {
      var r = heroi.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
      M.animate(c, { rotateY: dx * 14, rotateX: -dy * 10 }, { duration: 0.8, ease: SUAVE });
    });
    heroi.addEventListener("pointerleave", function () { M.animate(c, { rotateY: 0, rotateX: 0 }, MOLA); });
  }

  // O horizonte do planeta sobe e cresce um pouco enquanto a página desce.
  function horizonte() {
    var h = document.querySelector(".horizonte"), heroi = document.querySelector(".heroi");
    if (!h || !heroi) return;
    desligar.push(M.scroll(M.animate(h, { transform: ["translateX(-50%) translateY(0px) scale(1)", "translateX(-50%) translateY(-140px) scale(1.06)"] }, { ease: "linear" }), { target: heroi, offset: ["start start", "end start"] }));
  }

  // Abertura: só na primeira visita. O símbolo aparece girando, o nome sobe letra por letra e a tela se abre para o céu.
  function abertura() {
    try { if (localStorage.getItem("tc-abertura")) return; localStorage.setItem("tc-abertura", "1"); } catch (e) { return; }
    var a = document.createElement("div");
    a.className = "abertura"; a.setAttribute("aria-hidden", "true");
    a.innerHTML = '<div class="abertura__marca"><svg viewBox="0 0 64 64"><use href="#simbolo"/></svg><div class="abertura__nome">' +
      "Trilha Celeste".split("").map(function (l) { return "<span>" + (l === " " ? "&nbsp;" : l) + "</span>"; }).join("") + "</div></div>";
    document.body.appendChild(a);
    M.animate(a.querySelector("svg"), { opacity: [0, 1], transform: ["scale(.5) rotate(-40deg)", "scale(1) rotate(0deg)"] }, { duration: 0.9, ease: SUAVE });
    M.animate(a.querySelectorAll(".abertura__nome span"), { transform: ["translateY(110%)", "translateY(0%)"] }, { duration: 0.6, ease: SUAVE, delay: M.stagger(0.03, { startDelay: 0.35 }) });
    M.animate(a, { opacity: [1, 0], transform: ["scale(1)", "scale(1.08)"] }, { duration: 0.7, delay: 1.5, ease: "easeIn" }).then(function () { a.remove(); });
  }

  // O Motion é carregado em paralelo (async) para não atrasar a primeira tela.
  // Se ele chegar depois que a tela já apareceu, anima o que dá sem esconder nada que a pessoa já está vendo.
  function ligarDepois() {
    if (ligado || calmo || !window.Motion) return;
    M = window.Motion; ligado = true; primeiraTela = false;
    document.documentElement.classList.add("movimento");
    window.Movimento.ligado = true;
    estrelas(); tituloGigante(); contarNota(false); crescerBarras(); toque(); cartaoFlutuante(); horizonte();
  }
  var tagMotion = document.getElementById("motion-cdn");
  if (tagMotion && !M) tagMotion.addEventListener("load", function () { setTimeout(ligarDepois, 0); });

  window.Movimento = {
    ligado: ligado,
    // Chamado pelo roteador depois de desenhar a tela.
    tela: function (mesmaTela) {
      if (!ligado) return;
      if (primeiraTela) { primeiraTela = false; abertura(); }
      if (mesmaTela) { contarNota(true); toque(); cartaoFlutuante(); return; }
      desligar.forEach(function (f) { try { f(); } catch (e) {} });
      desligar = [];
      estrelas(); entradaAoRolar(); tituloGigante(); contarNota(false); crescerBarras(); lua(); toque(); avisos(); cartaoFlutuante(); horizonte();
    },
    entrarAviso: function (el) {
      if (!ligado) return;
      M.animate(el, { opacity: [0, 1], transform: ["translateY(24px) scale(.96)", "translateY(0px) scale(1)"] }, MOLA);
    },
    sairAviso: function (el) {
      if (!ligado) return el.remove();
      M.animate(el, { opacity: 0, transform: "translateX(40px)" }, { duration: 0.3 }).then(function () { el.remove(); });
    },
    abrirJanela: function (el) {
      if (!ligado) return;
      M.animate(el, { opacity: [0, 1], transform: ["translateY(20px) scale(.94)", "translateY(0px) scale(1)"] }, MOLA);
    }
  };
})();
