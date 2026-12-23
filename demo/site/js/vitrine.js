/*
 * Vitrine: os destinos em tela cheia, um por vez, com nome gigante.
 * O HTML é gerado aqui e os cliques usam data-vit (separado do data-acao do app.js).
 * Tudo funciona sem o Motion; com ele, as trocas ficam animadas.
 */
(function () {
  var M = window.Motion;
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var anima = !!M && !calmo;
  var tagMotion = document.getElementById("motion-cdn"); // o Motion chega em paralelo; quando chegar, as trocas passam a animar
  if (tagMotion && !M) tagMotion.addEventListener("load", function () { M = window.Motion; anima = !!M && !calmo; });
  var SUAVE = [0.22, 1, 0.36, 1];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $$(sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); }

  var estado = { destino: 0 };

  // ---------- destinos em tela cheia ----------
  var DESTINOS = [
    { id: "alto-paraiso", nome: "Alto Paraíso", lugar: "Alto Paraíso de Goiás", foto: "img/via-lactea.webp", alt: "A Via Láctea atravessando o céu sobre um morro da Chapada dos Veadeiros", credito: "Renata Rocha, CC BY-SA 4.0, via Wikimedia Commons",
      texto: "A cidade que é referência em observação de estrelas na Chapada dos Veadeiros.", passeio: "observacao", dados: [["Altitude", "1.230 m"], ["De Brasília", "230 km"], ["Passeio", "Observação guiada"]] },
    { id: "parque-nacional", nome: "Parque Nacional", lugar: "Parque Nacional da Chapada dos Veadeiros", foto: "img/ceu-parque.webp", alt: "A Via Láctea e muitas estrelas atrás de uma árvore no Parque Nacional da Chapada dos Veadeiros", credito: "Junio Antunes, CC BY-SA 4.0, via Wikimedia Commons",
      texto: "Longe das luzes da cidade, é o cenário da nossa noite de astrofotografia.", passeio: "astrofoto", dados: [["Área", "240 mil ha"], ["De Alto Paraíso", "37 km"], ["Passeio", "Astrofotografia"]] },
    { id: "sao-jorge", nome: "São Jorge", lugar: "Vila de São Jorge", foto: "img/ceu-sao-jorge.webp", alt: "A Via Láctea acima das árvores na Vila de São Jorge", credito: "Wmrocha, CC BY-SA 4.0, via Wikimedia Commons",
      texto: "A vila na porta do Parque Nacional: fogueira, rua de terra e o céu inteiro por cima.", passeio: "familia", dados: [["Altitude", "1.000 m"], ["De Alto Paraíso", "37 km"], ["Passeio", "Noite em família"]] }
  ];
  function letras(t) { return t.split("").map(function (c) { return '<span class="letra">' + (c === " " ? "&nbsp;" : esc(c)) + "</span>"; }).join(""); }
  function destinos(notaDe) {
    var d = DESTINOS[estado.destino];
    var nota = notaDe ? notaDe(d.id) : null;
    return '<section class="destinos" data-destinos aria-label="Nossos destinos">' +
      '<div class="destinos__fundos" aria-hidden="true">' + DESTINOS.map(function (x, i) { return '<img class="destinos__foto' + (i === estado.destino ? " ativo" : "") + '" src="' + x.foto + '" alt="" loading="lazy" width="960" height="640">'; }).join("") + "</div>" +
      '<div class="destinos__veu" aria-hidden="true"></div>' +
      '<div class="wrap destinos__grade"><h2 class="sr">Nossos destinos</h2>' +
      '<ol class="destinos__lista">' + DESTINOS.map(function (x, i) {
        var eu = i === estado.destino;
        return '<li><button type="button" data-vit="destino" data-i="' + i + '"' + (eu ? ' aria-current="true"' : "") + ">" + (eu ? '<span class="destinos__nome" role="text" aria-label="' + esc(x.nome) + '">' + letras(x.nome) + "</span>" : "<span>" + esc(x.nome) + "</span>") + "</button></li>";
      }).join("") + "</ol>" +
      '<div class="destinos__centro"><p class="destinos__texto">' + esc(d.texto) + "</p>" +
      '<dl class="destinos__dados">' + d.dados.slice(0, 2).map(function (x) { return "<div><dt>" + x[0] + " (aprox.)</dt><dd>" + x[1] + "</dd></div>"; }).join("") +
      (nota != null ? "<div><dt>Nota do céu hoje</dt><dd>" + nota + "</dd></div>" : "") + "</dl>" +
      '<div class="acoes"><a class="btn btn--pri" href="#/passeio/' + d.passeio + '">Marcar uma data</a><a class="btn" href="#/explorar/local">Previsão do céu</a></div></div>' +
      '<div class="destinos__lado"><div class="destinos__setas"><button class="btn btn--sm" type="button" data-vit="destino-passo" data-d="-1" aria-label="Destino anterior">←</button><button class="btn btn--sm" type="button" data-vit="destino-passo" data-d="1" aria-label="Próximo destino">→</button></div>' +
      '<div class="destinos__cartoes">' + DESTINOS.map(function (x, i) { return '<button type="button" class="destinos__cartao' + (i === estado.destino ? " ativo" : "") + '" data-vit="destino" data-i="' + i + '" aria-label="Ver ' + esc(x.nome) + '"><img src="' + x.foto + '" alt="" loading="lazy" width="200" height="240"><span>' + esc(x.nome) + "</span></button>"; }).join("") + "</div></div></div></section>";
  }
  var notaDestino = null;
  function trocarDestino(i) {
    var sec = document.querySelector("[data-destinos]");
    if (!sec) return;
    var antes = estado.destino;
    estado.destino = (i + DESTINOS.length) % DESTINOS.length;
    if (antes === estado.destino) return;
    var novo = document.createElement("div");
    novo.innerHTML = destinos(notaDestino);
    var nova = novo.firstChild;
    // troca só o conteúdo; as fotos ficam e cruzam (uma some, outra aparece com zoom)
    sec.querySelector(".destinos__grade").replaceWith(nova.querySelector(".destinos__grade"));
    var fotos = $$(".destinos__foto", sec);
    fotos.forEach(function (f, k) { f.classList.toggle("ativo", k === estado.destino); });
    if (anima) {
      M.animate(fotos[antes], { opacity: 0 }, { duration: 0.8 });
      M.animate(fotos[estado.destino], { opacity: [0, 1], transform: ["scale(1.14)", "scale(1)"] }, { duration: 1.4, ease: SUAVE });
      M.animate(sec.querySelectorAll(".destinos__nome .letra"), { transform: ["translateY(105%)", "translateY(0%)"], opacity: [0, 1] }, { duration: 0.7, ease: SUAVE, delay: M.stagger(0.035) });
      M.animate(sec.querySelectorAll(".destinos__texto, .destinos__dados > div"), { opacity: [0, 1], transform: ["translateY(16px)", "translateY(0px)"] }, { duration: 0.6, ease: SUAVE, delay: M.stagger(0.06, { startDelay: 0.25 }) });
    } else {
      fotos.forEach(function (f, k) { f.style.opacity = k === estado.destino ? 1 : 0; });
    }
    var foco = sec.querySelector('[data-vit="destino"][data-i="' + estado.destino + '"]');
    if (document.activeElement && document.activeElement.closest && document.activeElement.closest("[data-destinos]") && foco) foco.focus();
  }

  // ---------- eventos ----------
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-vit]");
    if (b) {
      var v = b.dataset.vit;
      if (v === "destino") trocarDestino(Number(b.dataset.i));
      else if (v === "destino-passo") trocarDestino(estado.destino + Number(b.dataset.d));
      return;
    }
  });

  window.Vitrine = {
    lugares: DESTINOS,
    destinos: function (notaDe) { notaDestino = notaDe; return destinos(notaDe); },
    // chamado pelo roteador depois de desenhar a tela
    ativar: function () {
      $$(".destinos__foto").forEach(function (f, k) { f.style.opacity = k === estado.destino ? 1 : 0; });
    },
    _estado: estado
  };
})();
