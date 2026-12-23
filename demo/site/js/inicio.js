/*
 * Página inicial, no layout desenhado para o projeto:
 *  1 e 2. dois blocos de título, com a transição de nuvens entre eles (nuvens.js)
 *  3. passeios: o telescópio fica parado de um lado e os passeios passam do outro (luneta.js)
 *  4. guias: três colunas que abrem ao passar o mouse, tocar ou chegar com o teclado
 *  5. depoimentos: duas fileiras andando em sentidos opostos
 *  6. galeria de fotos
 *  7. chamada final
 */
(function () {
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var notaAberta = false, foto = 0;

  // ---------- constelações dos guias (desenho simplificado) ----------
  var CONSTELACOES = {
    serpente: [[[30, 14], [39, 9], [41, 20], [30, 14]], [[41, 20], [36, 31], [45, 41], [40, 53], [52, 61], [63, 58], [71, 69], [66, 83], [53, 89]]],
    pegaso: [[[36, 70], [38, 40], [70, 38], [71, 70], [36, 70]], [[36, 70], [24, 77], [14, 71], [8, 57]], [[38, 40], [27, 29], [15, 22]], [[38, 40], [24, 43], [12, 38]]],
    centauro: [[[18, 88], [38, 66], [29, 50], [46, 44], [40, 27], [52, 22], [60, 40], [46, 44]], [[38, 66], [60, 61], [76, 47], [87, 58], [81, 76]], [[60, 61], [60, 40]], [[30, 86], [38, 66]]]
  };
  function constelacao(nome) {
    var vistos = {}, pontos = "";
    var linhas = CONSTELACOES[nome].map(function (l) {
      l.forEach(function (p, i) {
        var k = p.join(); if (vistos[k]) return; vistos[k] = 1;
        pontos += '<circle class="constelacao__halo" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 3 ? 2.2 : 3.2) + '"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 3 ? 0.65 : 1) + '"/>';
      });
      return '<polyline pathLength="1" points="' + l.map(function (p) { return p.join(","); }).join(" ") + '"/>';
    }).join("");
    return '<svg class="constelacao" viewBox="0 0 100 100" aria-hidden="true">' + linhas + pontos + "</svg>";
  }

  // Nota de 0 a 10 em cada atributo, na mesma ordem para todos os guias
  var ATRIBUTOS = ["Diversão", "Aventura", "Astronomia", "Fotografia", "Cuidado", "Orientação"];
  var GUIAS = {
    "u-caio": { titulo: "Serpente do Espaço", desenho: "serpente", jeito: "O engraçado que se perde",
      fotos: [["guia-caio-perdido", 1160, 1160], ["guia-caio-animado", 880, 1200]], rosto: "rosto-caio",
      sobre: "Caio faz todo mundo rir. Às vezes se perde no meio da explicação, e é aí que o passeio fica ainda mais divertido.",
      extra: "Frase favorita", extraTexto: "“Calma, eu sei onde fica o norte. Acho.”", notas: [10, 7, 7, 5, 8, 3] },
    "u-marina": { titulo: "Cavaleira de&nbsp;Pégaso", desenho: "pegaso", jeito: "A exploradora curiosa",
      fotos: [["guia-marina-curiosa", 1160, 985], ["guia-marina-animada", 740, 985]], rosto: "rosto-marina",
      sobre: "Marina quer ver de perto tudo o que existe. Conhece cada trilha e sempre acha um lugar novo para olhar o céu.",
      extra: "Curiosidade", extraTexto: "É fã de anime, e o favorito é Naruto.", notas: [7, 10, 10, 6, 6, 9] },
    "u-bia": { titulo: "Guerreira de&nbsp;Centauro", desenho: "centauro", jeito: "A mãezona do grupo",
      fotos: [["guia-bia-tranquila", 670, 710], ["guia-bia-animada", 670, 720]], rosto: "rosto-bia",
      sobre: "Bia é madura, calma e cuida de todo mundo. Com ela ninguém passa frio, fome ou fica para trás.",
      extra: "Pergunta de sempre", extraTexto: "“Trouxe casaco? Então leva o meu.”", notas: [6, 6, 8, 9, 10, 9] }
  };

  // ---------- gráfico de teia ----------
  var TX = 150, TY = 112, TR = 78;
  function pontoTeia(i, n) { var a = -Math.PI / 2 + i * Math.PI * 2 / ATRIBUTOS.length; return [TX + Math.cos(a) * TR * n / 10, TY + Math.sin(a) * TR * n / 10]; }
  function formaTeia(notas) { return notas.map(function (n, i) { return pontoTeia(i, n).map(function (v) { return v.toFixed(1); }).join(","); }).join(" "); }
  function teia(g) {
    var maior = Math.max.apply(null, g.notas);
    return '<svg class="teia" viewBox="-22 0 344 224" role="img" aria-label="Atributos, de 0 a 10: ' + ATRIBUTOS.map(function (a, i) { return a + " " + g.notas[i]; }).join(", ") + '">' +
      [10, 7.5, 5, 2.5].map(function (n) { return '<polygon class="teia__anel" points="' + formaTeia(ATRIBUTOS.map(function () { return n; })) + '"/>'; }).join("") +
      ATRIBUTOS.map(function (a, i) { var p = pontoTeia(i, 10); return '<line class="teia__eixo" x1="' + TX + '" y1="' + TY + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"/>'; }).join("") +
      '<polygon class="teia__forma" data-notas="' + g.notas.join(",") + '" points="' + formaTeia(g.notas) + '"/>' +
      g.notas.map(function (n, i) { var p = pontoTeia(i, n); return '<circle class="teia__ponto" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.4"/>'; }).join("") +
      ATRIBUTOS.map(function (a, i) {
        var p = pontoTeia(i, 11.5), lado = i === 0 || i === 3 ? "middle" : i < 3 ? "start" : "end", y = p[1] + (i === 0 ? -2 : i === 3 ? 10 : 4);
        return '<text class="teia__nome' + (g.notas[i] === maior ? " teia__nome--forte" : "") + '" x="' + p[0].toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + lado + '">' + a + " <tspan>" + g.notas[i] + "</tspan></text>";
      }).join("") + "</svg>";
  }
  // Cada ponta sai do centro e estica até a nota, uma depois da outra, passando um tiquinho e voltando
  var vezTeia = 0;
  function esticarTeia(el) {
    var f = el.querySelector(".teia__forma"); if (!f || calmo) return;
    var notas = f.dataset.notas.split(",").map(Number), pontos = el.querySelectorAll(".teia__ponto"), comeco = performance.now() + 220, minha = ++vezTeia;
    (function quadro(t) {
      var fim = true, agora = notas.map(function (n, i) {
        var k = Math.max(0, Math.min(1, (t - comeco - i * 90) / 850)); if (k < 1) fim = false;
        if (minha !== vezTeia) k = fim = 1;
        var v = k - 1; return Math.min(10.6, n * (1 + 2.4 * v * v * v + 1.4 * v * v));
      });
      f.setAttribute("points", formaTeia(agora));
      pontos.forEach(function (c, i) { var p = pontoTeia(i, agora[i]); c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); });
      if (!fim) requestAnimationFrame(quadro);
    })(performance.now());
  }

  function guias(lista) {
    return '<section class="guias" data-guias aria-label="Guias"><h2 class="sr">Quem vai com você</h2>' + lista.map(function (g) {
      var x = GUIAS[g.id];
      return '<article class="guia guia--' + x.desenho + '" data-guia>' + constelacao(x.desenho) +
        '<div class="guia__pessoa" aria-hidden="true">' + x.fotos.map(function (f, i) { return '<img class="guia__foto' + (i ? " guia__foto--aberto" : "") + '" src="img/' + f[0] + '.webp" alt="" width="' + f[1] + '" height="' + f[2] + '" loading="lazy">'; }).join("") + "</div>" +
        '<button class="guia__nome" type="button" aria-expanded="false" aria-controls="guia-' + g.id + '"><small>' + esc(g.nome) + "</small><b>" + x.titulo + '</b><span class="guia__jeito">' + x.jeito + "</span></button>" +
        '<div class="guia__mais" id="guia-' + g.id + '" inert><div class="guia__bloco guia__ficha"><p>' + x.sobre + "</p><p><b>" + x.extra + ":</b> " + x.extraTexto + "</p></div>" +
        '<div class="guia__bloco guia__atributos">' + teia(x) + "</div>" +
        '<div class="guia__bloco guia__lista">' + g.cartoes.map(function (c) {
          return '<div class="guia__cartao"><div><small>' + esc(c.rotulo) + "</small><b>" + esc(c.texto) + "</b></div>" +
            (c.href ? '<a class="btn btn--sm guia__btn" href="' + c.href + '">' + c.botao + "</a>" : '<button class="btn btn--sm guia__btn" type="button" data-acao="zap-agencia">' + c.botao + "</button>") + "</div>";
        }).join("") + "</div></div></article>";
    }).join("") + "</section>";
  }
  function abrirGuia(el) {
    document.querySelectorAll("[data-guia]").forEach(function (g) {
      var sim = g === el;
      if (sim && !g.classList.contains("aberto")) esticarTeia(g);
      g.classList.toggle("aberto", sim);
      g.querySelector(".guia__nome").setAttribute("aria-expanded", String(sim));
      g.querySelector(".guia__mais").inert = !sim;
    });
    var s = document.querySelector("[data-guias]"); if (s) s.classList.toggle("com-aberto", !!el);
  }
  var dica = { tipo: "", aberto: false };
  document.addEventListener("pointerover", function (e) {
    if (e.pointerType !== "mouse") return;
    var g = e.target.closest("[data-guia]");
    if (g) { if (!g.classList.contains("aberto")) abrirGuia(g); }
    else if (document.querySelector(".guia.aberto") && !e.target.closest("[data-guias]")) abrirGuia(null);
  });
  document.addEventListener("pointerdown", function (e) { var g = e.target.closest("[data-guia]"); dica = { tipo: e.pointerType, aberto: !!g && g.classList.contains("aberto") }; });
  document.addEventListener("focusin", function (e) { var g = e.target.closest("[data-guia]"); if (g) { if (!g.classList.contains("aberto")) abrirGuia(g); } });

  // ---------- depoimentos ----------
  var DEPOIMENTOS = [
    ["Escolhemos a noite pela nota e foi a mais estrelada da viagem. A guia mostrou Saturno no telescópio.", "Lívia, de Brasília"],
    ["Choveu na data marcada, e a agência remarcou antes de a gente sair do hotel. Só confirmei pelo e-mail.", "Rafael, de Goiânia"],
    ["As crianças adoraram as histórias das constelações. Levem casaco, esfria muito.", "Helena, de São Paulo"],
    ["Saí com a minha primeira foto da Via Láctea. O grupo pequeno fez toda a diferença.", "Otávio, de Uberlândia"],
    ["Nunca tinha visto o céu sem luz de cidade. Fiquei dez minutos sem falar nada.", "Nádia, de Anápolis"],
    ["O aviso de céu fechado chegou dois dias antes. Deu tempo de trocar sem estresse.", "Igor, de Palmas"],
    ["Meu pai tem 74 anos e foi no ritmo dele. Cadeira, cobertor e chocolate quente.", "Clara, de Belo Horizonte"],
    ["Vim pela cachoeira e voltei falando de Júpiter. Já marquei de novo.", "Teo, de Cuiabá"]
  ];
  function fila(lista, sentido) {
    var itens = lista.map(function (d) { return '<li><figure class="depo"><blockquote>“' + d[0] + '”</blockquote><figcaption>' + d[1] + "</figcaption></figure></li>"; }).join("");
    return '<div class="fila fila--' + sentido + '"><ul class="fila__trilho">' + itens + '</ul><ul class="fila__trilho" aria-hidden="true">' + itens + "</ul></div>";
  }
  function depoimentos() {
    return '<section class="depoimentos" aria-label="Depoimentos"><div class="cometa" aria-hidden="true"></div><div class="wrap"><h2 class="titulo-secao">Quem já olhou para cima</h2></div>' +
      fila(DEPOIMENTOS.slice(0, 4), "ida") + fila(DEPOIMENTOS.slice(4), "volta") + "</section>";
  }

  // ---------- galeria ----------
  // Ordem de propósito: uma paisagem, duas com pessoas, e assim por diante.
  var FOTOS = [
    { arq: "via-lactea", titulo: "A Via Láctea sobre o cerrado", alt: "A Via Láctea atravessando o céu sobre um morro, com uma árvore iluminada", credito: "Renata Rocha, CC BY-SA 4.0, via Wikimedia Commons", l: 960, a: 641 },
    { arq: "casal-fogueira", titulo: "Noite de acampamento", alt: "Um casal na porta da barraca, com ukulele e caneca quente, ao lado de uma fogueira", credito: "Freepik (imagem ilustrativa)", l: 1600, a: 1067 },
    { arq: "grupo-estrelas", titulo: "Todo mundo olhando para cima", alt: "Grupo com mantas sentado no chão, sob a Via Láctea", credito: "Akbar Nemati, Pexels (imagem ilustrativa)", l: 1600, a: 1066 },
    { arq: "ceu-sao-jorge", titulo: "O céu de São Jorge", alt: "A Via Láctea acima das árvores na Vila de São Jorge", credito: "Wmrocha, CC BY-SA 4.0, via Wikimedia Commons", l: 1280, a: 1920 },
    { arq: "selfie-barraca", titulo: "A foto da turma", alt: "Amigos sorrindo para uma selfie à luz da fogueira, em frente a uma barraca", credito: "Kindel Media, Pexels (imagem ilustrativa)", l: 1600, a: 902 },
    { arq: "tripe-via-lactea", titulo: "Ajustando a câmera", alt: "Três pessoas em volta de um tripé, com a Via Láctea colorida ao fundo", credito: "Martin Marthadinata, Pexels (imagem ilustrativa)", l: 1600, a: 1068 },
    { arq: "glamping", titulo: "Barracas iluminadas", alt: "Barracas grandes acesas sobre um deque de madeira, no começo da noite", credito: "Freepik (imagem ilustrativa)", l: 1480, a: 833 },
    { arq: "barraca-lua", titulo: "A Lua em cima da barraca", alt: "Duas pessoas em sacos de dormir ao lado de uma barraca acesa, com a Lua brilhando no céu", credito: "Freepik (imagem ilustrativa)", l: 1100, a: 1650 },
    { arq: "violao", titulo: "Violão e fogueira", alt: "Três amigos em volta da fogueira, um deles tocando violão", credito: "Bertelli Fotografia, Pexels (imagem ilustrativa)", l: 1600, a: 1066 },
    { arq: "lua-cheia", titulo: "A Lua bem de perto", alt: "Lua cheia em preto e branco, com as crateras visíveis", credito: "svbvrsv, Pexels (imagem ilustrativa)", l: 1100, a: 1650 },
    { arq: "astronauta", titulo: "Astronauta por uma noite", alt: "Pessoa vestida de astronauta, apoiada em um muro de pedra, sob a Via Láctea", credito: "Freepik (imagem ilustrativa)", l: 1480, a: 985 },
    { arq: "amigos-luzes", titulo: "Roda de música", alt: "Amigos sentados em volta do fogo, com ukulele, tambor e varal de luzes", credito: "Ivan S, Pexels (imagem ilustrativa)", l: 1600, a: 1068 },
    { arq: "ceu-parque", titulo: "O céu do Parque Nacional", alt: "A Via Láctea e muitas estrelas atrás de uma árvore no Parque Nacional da Chapada dos Veadeiros", credito: "Junio Antunes, CC BY-SA 4.0, via Wikimedia Commons", l: 1280, a: 853 },
    { arq: "silhuetas", titulo: "Família no horizonte", alt: "Silhuetas de uma família caminhando sob a Via Láctea", credito: "Jaipur Ka Chokra, Pexels (imagem ilustrativa)", l: 1600, a: 1200 },
    { arq: "fogueira-serra", titulo: "Conversa ao pé da serra", alt: "Três pessoas em cadeiras de acampamento perto do fogo, ao pé de uma montanha", credito: "Deniz Ozgur, Pexels (imagem ilustrativa)", l: 1600, a: 1066 },
    { arq: "barracas-serra", titulo: "Luar na serra", alt: "Duas barracas no campo sob a Lua, com montanhas ao fundo", credito: "Freepik (imagem ilustrativa)", l: 1600, a: 1067 },
    { arq: "luz-vermelha", titulo: "Fotografando no escuro", alt: "Fotógrafos com tripés e lanternas vermelhas sob um céu cheio de estrelas", credito: "Amar, Pexels (imagem ilustrativa)", l: 1600, a: 1066 },
    { arq: "selfie-grupo", titulo: "Sorriso para a câmera", alt: "Grupo de amigos fazendo uma selfie ao lado da barraca iluminada", credito: "Kindel Media, Pexels (imagem ilustrativa)", l: 1600, a: 902 },
    { arq: "via-lactea-parque", titulo: "O coração da Via Láctea", alt: "O centro da Via Láctea em tons de rosa e roxo", credito: "Jairo Valverde, CC BY-SA 4.0, via Wikimedia Commons", l: 1280, a: 853 },
    { arq: "ceu-estrada", titulo: "Parada na estrada para Alto Paraíso", alt: "Pessoas sentadas na estrada olhando o céu cheio de estrelas", credito: "Aline Fortuna, CC BY-SA 4.0, via Wikimedia Commons", l: 1280, a: 853 },
    { arq: "acampamento-luar", titulo: "Acampamento ao luar", alt: "Barraca acesa e três pessoas perto do fogo, com a Lua no alto", credito: "Mehmet Karaca, Pexels (imagem ilustrativa)", l: 1100, a: 1956 },
    { arq: "glamping-luzes", titulo: "Luzes de noite", alt: "Varal de lâmpadas e tochas acesas na entrada das barracas", credito: "Freepik (imagem ilustrativa)", l: 1480, a: 988 },
    { arq: "duas-silhuetas", titulo: "Parados no tempo", alt: "Duas pessoas de costas olhando o céu estrelado", credito: "Bert Christiaens, Pexels (imagem ilustrativa)", l: 1100, a: 1376 }
  ];
  function legenda(f) { return "<b>" + f.titulo + '</b><span class="small muted">Foto: ' + f.credito + "</span>"; }
  // Só a foto da vez é baixada em tamanho grande; as miniaturas são arquivos pequenos (img/mini).
  function galeria() {
    return '<section class="galeria" aria-label="Galeria de fotos"><div class="galeria__texto"><h2 class="titulo-secao">Galeria de fotos</h2><p class="galeria__legenda" aria-live="polite">' + legenda(FOTOS[foto]) + "</p></div>" +
      '<div class="galeria__grande">' + FOTOS.map(function (f, i) { return "<img " + (i === foto ? "" : "data-") + 'src="img/' + f.arq + '.webp" alt="' + f.alt + '" class="' + (f.a > f.l && f.arq !== "lua-cheia" ? "em-pe" : "") + (i === foto ? ' ativa"' : '" aria-hidden="true"') + ' width="' + f.l + '" height="' + f.a + '">'; }).join("") + "</div>" +
      '<div class="galeria__faixa"><button class="btn btn--sm" type="button" data-ini="foto-passo" data-d="-1" aria-label="Foto anterior">←</button><button class="btn btn--sm" type="button" data-ini="foto-passo" data-d="1" aria-label="Próxima foto">→</button>' +
      '<div class="galeria__mini">' + FOTOS.map(function (f, i) { return '<button type="button" data-ini="foto" data-i="' + i + '" aria-label="Ver foto: ' + f.titulo + '" aria-pressed="' + (i === foto) + '"><img src="img/mini/' + f.arq + '.webp" alt="" loading="lazy" width="150" height="100"></button>'; }).join("") + "</div></div></section>";
  }
  function buscarFoto(im) { if (im && im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } return im; }
  var pedidoFoto = 0;
  function trocarFoto(i) {
    i = (i + FOTOS.length) % FOTOS.length;
    if (i === foto) return;
    var imgs = document.querySelectorAll(".galeria__grande img"), velha = imgs[foto], nova = buscarFoto(imgs[i]), meu = ++pedidoFoto;
    foto = i;
    document.querySelectorAll('[data-ini="foto"]').forEach(function (b, k) {
      b.setAttribute("aria-pressed", String(k === i));
      if (k === i) { var fx = b.parentNode; fx.scrollTo({ left: b.offsetLeft - fx.offsetLeft - (fx.clientWidth - b.offsetWidth) / 2, behavior: calmo ? "auto" : "smooth" }); }
    });
    document.querySelector(".galeria__legenda").innerHTML = legenda(FOTOS[i]);
    function mostrar() {
      if (meu !== pedidoFoto) return;
      velha = document.querySelector(".galeria__grande .ativa") || velha;
      imgs.forEach(function (m) { m.classList.remove("ativa", "saindo"); m.setAttribute("aria-hidden", "true"); });
      velha.classList.add("saindo"); nova.classList.add("ativa"); nova.removeAttribute("aria-hidden");
      if (!calmo && nova.animate) nova.animate([{ clipPath: "inset(0 0 0 100%)", transform: "scale(1.08)" }, { clipPath: "inset(0 0 0 0)", transform: "scale(1)" }], { duration: 900, easing: "cubic-bezier(.22,1,.36,1)" });
      buscarFoto(imgs[(i + 1) % imgs.length]); // já deixa a próxima pronta
    }
    if (nova.decode) nova.decode().then(mostrar, mostrar); else mostrar();
  }

  // ---------- chamada final ----------
  var REDES = [
    ["Instagram", '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.6 7.4h.01"/>', "rede"],
    ["YouTube", '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="m10.5 9.5 4 2.5-4 2.5Z"/>', "rede"],
    ["WhatsApp", '<path d="M4 20l1.4-4.2A8 8 0 1 1 8.5 19Z"/><path d="M9.5 9.5c0 3 2 5 5 5"/>', "zap"],
    ["E-mail", '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', "email"]
  ];
  function final() {
    return '<section class="final"><div class="wrap final__centro"><h2 class="final__titulo">Marque uma data e <em>venha ver de perto</em></h2><a class="btn btn--pri final__btn" href="#/passeios">Marcar uma data</a></div>' +
      '<div class="final__pe"><p class="small">Desenvolvido por Renata<br><span class="muted">Trilha Celeste é uma agência fictícia, criada para portfólio</span></p><div class="redes">' + REDES.map(function (r) {
        var svg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + r[1] + "</svg>";
        return r[2] === "email" ? '<a class="rede" href="#/sobre#contato" aria-label="E-mail">' + svg + "</a>"
          : '<button class="rede" type="button" aria-label="' + r[0] + '" data-acao="' + (r[2] === "zap" ? "zap-agencia" : "rede") + '" data-nome="' + r[0] + '">' + svg + "</button>";
      }).join("") + "</div></div></section>";
  }

  // ---------- os dois blocos de título ----------
  var SERRAS = '<svg class="serras" data-serra viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#1a1440" d="M0 210 80 196 150 150 300 142 340 168 430 176 520 120 700 112 742 150 860 168 960 134 1120 126 1170 160 1300 172 1440 140V320H0Z"/></svg>' +
    '<svg class="serras" data-serra viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#0b0820" d="M0 268 120 258 210 226 360 220 410 250 560 262 700 256 840 268 980 252 1060 214 1250 206 1310 236 1440 246V320H0Z"/>' +
    '<g transform="translate(700 257)"><path d="M-70 4 -44 -32 -18 4Z" fill="#f2c77a"/><path d="M-44 -32 -18 4H-36Z" fill="#c98a5c"/><g data-luneta-2d transform="translate(-150 2)"><path d="M20 4 30 -20 40 4M30 -20V4" stroke="#0b0820" stroke-width="3" fill="none"/><path d="M14 -10 48 -36" stroke="#0b0820" stroke-width="8" stroke-linecap="round"/></g></g></svg>';
  function blocos(d) {
    return '<section class="palco" data-palco aria-label="Apresentação"><div class="palco__fixo">' +
      '<div class="cena cena--1">' + Filme.html() + '<div class="horizonte" aria-hidden="true"></div><div class="cena__texto"><h1 class="titulo-gigante">Passeios para ver <em>estrelas</em>, na noite certa</h1><p>Astroturismo na Chapada dos Veadeiros</p></div>' + Filme.botao() + '</div>' +
      '<div class="cena cena--2">' + SERRAS + '<div class="cena__texto"><h2 class="titulo-gigante">Acima das nuvens, <em>o céu inteiro</em></h2><p>A gente lê as nuvens, o escuro e a Lua para levar você na melhor noite.</p></div></div>' +
      '<button class="nota-botao" type="button" data-ini="nota" aria-expanded="' + notaAberta + '" aria-controls="nota-painel" aria-label="Nota do céu de hoje: ' + d.nota + ' de 10"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 1.5 14.6 9.4 22.5 12l-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6Z"/></svg><span>' + d.nota + "</span></button>" +
      '<div class="nota-painel" id="nota-painel"' + (notaAberta ? "" : " hidden") + '><div data-widget="inicio">' + d.widget + "</div></div>" +
      "</div></section>";
  }
  // ---------- passeios ao lado do telescópio ----------
  function visita(lista) {
    return '<section class="visita" data-visita data-portal aria-label="Passeios mais procurados"><div class="visita__palco" aria-hidden="true"></div><div class="visita__lista">' +
      '<h2 class="visita__titulo titulo-secao">Os passeios mais <em>procurados</em></h2>' + lista.map(function (p) {
      return '<article class="visita__item"><div class="visita__foto"><img src="' + p.foto + '" alt="' + esc(p.alt) + '" loading="lazy" width="960" height="640"></div>' +
        '<p class="visita__credito">Foto: ' + esc(p.credito) + '</p><div class="visita__texto"><p class="visita__lugar">' + esc(p.lugar) + "</p><h3>" + esc(p.nome) + "</h3><p>" + esc(p.resumo) + "</p>" +
        '<dl class="visita__dados">' + p.dados.map(function (x) { return "<div><dt>" + esc(x[0]) + "</dt><dd>" + esc(x[1]) + "</dd></div>"; }).join("") + "</dl>" +
        '<div class="acoes"><a class="btn btn--pri" href="#/passeio/' + p.id + '">Marcar uma data</a><a class="btn" href="#/explorar/local">Previsão do céu</a></div></div></article>';
    }).join("") + "</div></section>";
  }
  function abrirNota(sim) {
    var p = document.getElementById("nota-painel"), b = document.querySelector('[data-ini="nota"]');
    if (!p) return;
    notaAberta = sim; p.hidden = !sim; b.setAttribute("aria-expanded", String(sim));
    if (sim && !calmo && p.animate) p.animate([{ opacity: 0, transform: "translateY(-50%) translateX(24px)" }, { opacity: 1, transform: "translateY(-50%)" }], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" });
  }

  document.addEventListener("click", function (e) {
    var nome = e.target.closest(".guia__nome");
    if (nome) {
      var g = nome.closest("[data-guia]"), teclado = e.detail === 0;
      if (teclado) abrirGuia(g.classList.contains("aberto") ? null : g);
      else if (dica.tipo !== "mouse") abrirGuia(dica.aberto ? null : g);
      return;
    }
    var b = e.target.closest("[data-ini]");
    if (b) { if (b.dataset.ini === "nota") abrirNota(!notaAberta); else if (b.dataset.ini === "foto") trocarFoto(Number(b.dataset.i)); else if (b.dataset.ini === "foto-passo") trocarFoto(foto + Number(b.dataset.d)); }
    else if (notaAberta && !e.target.closest(".nota-painel") && !e.target.closest("[data-acao]")) abrirNota(false);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && notaAberta) { abrirNota(false); document.querySelector('[data-ini="nota"]').focus(); } });

  addEventListener("hashchange", function () { notaAberta = false; });

  window.Inicio = {
    perfis: GUIAS,
    atributos: ATRIBUTOS,
    teia: teia,
    fotos: FOTOS,
    serras: SERRAS,
    constelacao: constelacao,
    html: function (d) { return blocos(d) + visita(d.passeios) + guias(d.guias) + depoimentos() + galeria() + final(); }
  };
})();
