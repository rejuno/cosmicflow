/*
 * Passagens: a animação entre uma seção e outra da página inicial, e entre uma página e outra.
 *  destinos -> guias:      a foto recua e as três colunas sobem em tempos diferentes
 *  guias   -> depoimentos: uma estrela cadente atravessa o céu e as fileiras entram pelos lados
 *  depoimentos -> galeria: a foto chega pequena e inclinada e cresce até o lugar
 * Tudo segue a rolagem. Com "menos movimento" ligado no sistema, nada disto roda.
 */
(function () {
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calmo) document.documentElement.classList.add("passagens");
  var vez = 0, ultimaRota = null, suave = {};

  function limite(x) { return Math.max(0, Math.min(1, x)); }
  function curva(x) { return 1 - Math.pow(1 - limite(x), 3); } // chega rápido e assenta devagar
  function $(s) { return document.querySelector(s); }

  function dividir(el) {
    if (!el || el.dataset.dividido) return;
    el.dataset.dividido = "1";
    var n = 0;
    (function andar(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (f) {
        if (f.nodeType === 1) return andar(f);
        if (f.nodeType !== 3 || !f.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        f.textContent.split(/(\s+)/).forEach(function (t) {
          if (!t.trim()) { frag.appendChild(document.createTextNode(t)); return; }
          var fora = document.createElement("span"), dentro = document.createElement("span");
          fora.className = "sobe"; dentro.textContent = t; dentro.style.setProperty("--i", n++);
          fora.appendChild(dentro); frag.appendChild(fora);
        });
        no.replaceChild(frag, f);
      });
    })(el);
    new IntersectionObserver(function (e, ob) {
      if (e[0].isIntersecting) { el.classList.add("chegou"); ob.disconnect(); }
    }, { threshold: 0.35 }).observe(el);
  }

  // ---------- troca de página: a tela atual some de leve e a nova sobe, com o céu sempre à vista ----------
  var pedidoTroca = 0;
  // Anima os filhos, nunca o #conteudo nem o .rodape: eles ficam na página o tempo todo, e o Chrome às vezes
  // deixava o elemento animado "congelado", sem receber clique, depois que uma janela (<dialog>) fechava.
  function mover(quadros, tempo, opcoes) {
    return Array.prototype.map.call(document.querySelectorAll("#conteudo > *, .rodape > *"), function (el) {
      return el.animate(quadros, Object.assign({ duration: tempo }, opcoes));
    });
  }
  // `desenhar` é o roteador: ele só troca o conteúdo quando a tela antiga já sumiu.
  function trocar(rota, desenhar) {
    if (calmo || ultimaRota === null || rota === ultimaRota || document.hidden) return desenhar();
    var minha = ++pedidoTroca;
    var interna = /^(cliente|painel)/.test(rota) && rota.split("/")[0] === ultimaRota.split("/")[0]; // dentro do sistema a troca é mais ágil
    var saida = mover([{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: "0 -14px" }], interna ? 90 : 200, { easing: "ease-in", fill: "forwards" });
    setTimeout(function () {
      if (minha === pedidoTroca) desenhar(); // clicou em outro link no meio do caminho? só o último vale
      saida.forEach(function (a) { a.cancel(); });
      if (minha === pedidoTroca) mover([{ opacity: 0, translate: "0 22px" }, { opacity: 1, translate: "0 0" }], interna ? 360 : 620, { easing: "cubic-bezier(.22, 1, .36, 1)" });
    }, interna ? 90 : 200);
  }

  function ativar(rota) {
    var minha = ++vez;
    ultimaRota = rota;
    if (calmo) return;
    var trilho = $("[data-portal]");
    if (!trilho) return;
    var destinos = trilho.querySelector(".destinos");
    var guias = $(".guias"), colunas = document.querySelectorAll(".guia");
    var depo = $(".depoimentos"), cometa = $(".cometa"), ida = $(".fila--ida"), volta = $(".fila--volta");
    var galeria = $(".galeria"), foto = $(".galeria__grande"), minis = document.querySelectorAll(".galeria__mini button");
    [".depoimentos .titulo-secao", ".galeria .titulo-secao"].forEach(function (s) { dividir($(s)); });
    // prepara as fotos antes da hora: decodificar no meio da rolagem causa engasgo
    setTimeout(function () {
      if (minha !== vez) return;
      document.querySelectorAll(".visita img, .galeria img").forEach(function (im) { im.loading = "eager"; if (im.decode) im.decode().catch(function () {}); });
    }, 1200);
    suave = {};
    var antes = performance.now(), yAntes = scrollY, vel = 0;

    function quadro(agora) {
      if (minha !== vez || !trilho.isConnected) return;
      requestAnimationFrame(quadro);
      var dt = Math.min(0.25, (agora - antes) / 1000), k = 1 - Math.pow(0.0015, dt), H = innerHeight;
      antes = agora;
      vel += ((scrollY - yAntes) - vel) * 0.15; yAntes = scrollY;
      function passo(nome, alvo) { // número que persegue o alvo: dá a sensação de peso
        var v = suave[nome]; v = v === undefined ? alvo : v + (alvo - v) * k;
        if (Math.abs(alvo - v) < 0.0004) v = alvo;
        return (suave[nome] = v);
      }

      // 1. destinos recua, colunas sobem
      var g = guias.getBoundingClientRect();
      var q = passo("guias", limite((H - g.top) / (H * 0.95)));
      if (destinos) destinos.style.transform = q > 0 && q < 1 ? "scale(" + (1 - 0.1 * q) + ")" : "";
      if (destinos) destinos.style.setProperty("--apaga", (q * 0.75).toFixed(3));
      for (var i = 0; i < colunas.length; i++) {
        var c = curva((q - i * 0.1) / (1 - i * 0.1));
        colunas[i].style.transform = c >= 0.999 ? "" : "translateY(" + ((1 - c) * (22 + i * 24)) + "vh)";
      }

      // 2. estrela cadente e fileiras
      var d = depo.getBoundingClientRect();
      var m = passo("depo", limite((H - d.top) / (H * 1.1)));
      cometa.style.opacity = m > 0.05 && m < 0.98 ? 1 : 0;
      cometa.style.transform = "translate(" + (115 - 150 * m) + "vw," + (-12 + 62 * m) + "vh) rotate(-24deg)";
      var chega = 1 - curva(m * 1.05), incl = Math.max(-7, Math.min(7, vel * 0.12));
      if (d.bottom > -100 && d.top < H + 100) {
        ida.style.transform = "translateX(" + (chega * 60) + "vw) skewX(" + (-incl).toFixed(2) + "deg)";
        volta.style.transform = "translateX(" + (-chega * 60) + "vw) skewX(" + incl.toFixed(2) + "deg)";
      }

      // 3. a foto cresce
      var ga = galeria.getBoundingClientRect();
      var f = passo("galeria", limite((H - ga.top) / (H * 0.9))), fc = curva(f);
      foto.style.transform = fc > 0.999 ? "" : "translateY(" + ((1 - fc) * 18) + "vh) scale(" + (0.5 + 0.5 * fc) + ") rotate(" + ((1 - fc) * -9) + "deg)";
      for (var j = 0; j < minis.length; j++) {
        var mj = curva((f - 0.5 - Math.min(j, 5) * 0.05) / 0.25);
        minis[j].style.transform = mj > 0.999 ? "" : "translateY(" + ((1 - mj) * 60) + "px) scale(" + (0.6 + 0.4 * mj) + ")";
        minis[j].style.opacity = mj;
      }
    }
    requestAnimationFrame(quadro);
  }

  window.Passagens = { ativar: ativar, trocar: trocar };
})();
