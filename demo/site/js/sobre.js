/*
 * Sobre a agência, com o mesmo clima da página inicial: título gigante, céu ao fundo, serras e fotos grandes.
 *  - nossa história: cada capítulo é uma estrela; a rolagem liga uma à outra e troca a foto
 *  - frase grande sobre uma foto de tela inteira
 *  - cuidados, números calculados na hora, guias com a sua constelação, perguntas e contato
 * Com "menos movimento" ligado no sistema, tudo já aparece pronto.
 */
(function () {
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var observador = null, historiaViva = null, pedido = 0;
  function $(s) { return document.querySelector(s); }

  var ICONES = {
    nota: '<path d="m12 4 2.3 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.8 2.7 1.1-5.4-4-3.7 5.4-.6Z"/>',
    luneta: '<path d="m4 12.5 11.5-6 2.2 4.2-11.5 6ZM15.5 6.5l2.6-1.3 2.2 4.2-2.6 1.3M11.5 13.5 8.5 20M11.5 13.5 15 20"/>',
    grupo: '<circle cx="8.5" cy="9" r="2.7"/><circle cx="16" cy="10" r="2.2"/><path d="M3.5 18.5c.3-3 2.3-4.7 5-4.7s4.7 1.7 5 4.7M15 14.2c2.8-.5 5 1 5.5 4.3"/>',
    data: '<path d="M5 6h14v14H5zM5 10.5h14M9 3.5v4M15 3.5v4M9.5 15.3l1.8 1.7 3.4-3.5"/>',
    pagar: '<path d="M4 7.5h16v10H4z"/><circle cx="12" cy="12.5" r="2.4"/><path d="M7 10.2v.01M17 14.8v.01"/>',
    crianca: '<circle cx="12" cy="7" r="3"/><path d="M6 11.5 12 13l6-1.5M12 13v3.5M12 16.5 9 21M12 16.5 15 21"/>'
  };
  var DESTAQUES = [
    ["nota", "Nota do céu", "Nuvens, Lua e escuro viram uma nota de 0 a 10."],
    ["luneta", "Telescópio de 10 polegadas", "Para ver crateras da Lua e os anéis de Saturno."],
    ["grupo", "Grupos pequenos", "No máximo 12 pessoas por noite."],
    ["data", "Outra data sem custo", "Se o céu fechar, a gente remarca com você."],
    ["pagar", "Pague no local", "Em dinheiro, Pix ou cartão, só no dia."],
    ["crianca", "Para crianças também", "Uma noite em família, a partir de 6 anos."]
  ];
  var CAPITULOS = [
    ["ceu-estrada", "Um telescópio e os vizinhos", "Tudo começou com a Marina, astrônoma, e um telescópio apontado para o céu de Alto Paraíso. Os vizinhos foram chegando para olhar também."],
    ["fogueira-serra", "Chegaram o Caio e a Bia", "O Caio transforma constelação em piada. A Bia não deixa ninguém passar frio. Com os três juntos, viramos uma agência."],
    ["grupo-estrelas", "Três lugares, a noite certa", "Hoje levamos grupos pequenos para três lugares da Chapada dos Veadeiros, sempre de olho na noite com mais chance de céu aberto."]
  ];
  // As estrelas da história, em porcentagem da coluna. As três maiores marcam os capítulos.
  var ESTRELAS = [[62, 3], [28, 16.67, 1], [74, 33], [60, 50, 1], [16, 66], [46, 83.33, 1], [70, 97]];
  var FAQ = [
    ["Como funciona a nota do céu?", "Juntamos a previsão de nuvens das horas escuras, o horário em que escurece e quanto a Lua ilumina. Acima de 7 é noite ótima."],
    ["E se o céu fechar no dia?", "A gente acompanha a previsão todo dia. Se a nota cair, avisamos por e-mail e oferecemos outra data sem custo."],
    ["Até quando posso cancelar?", "Até 48 horas antes, direto na área do cliente. Se a previsão ficar ruim, você pode cancelar até a hora do passeio. Fora disso, fale com a gente pelo WhatsApp."],
    ["Como pago?", "No local, em dinheiro, Pix ou cartão. A reserva garante sua vaga."],
    ["Crianças podem ir?", "Sim. A Noite das constelações em família é pensada para crianças a partir de 6 anos."]
  ];
  function achar(arq) { return Inicio.fotos.filter(function (f) { return f.arq === arq; })[0]; }
  function img(f, extra) { return '<img src="img/' + f.arq + '.webp" alt="' + f.alt + '" width="' + f.l + '" height="' + f.a + '"' + (extra || "") + ">"; }

  function topo() {
    return '<section class="so-topo"><div class="cena__texto"><h1 class="titulo-gigante">Levamos você para ver <em>o céu do cerrado</em></h1><p>A Trilha Celeste nasceu em Alto Paraíso de Goiás, debaixo de um dos céus mais estrelados do Brasil.</p></div>' + Inicio.serras + "</section>";
  }

  function historia() {
    var linha = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="' + ESTRELAS.map(function (e) { return e[0] + "," + e[1]; }).join(" ") + '"/></svg>';
    return '<section class="so-historia" aria-label="Nossa história"><div class="wrap"><h2 class="titulo-secao">Nossa <em>história</em></h2><div class="so-historia__grade" data-so-historia>' +
      '<div class="so-fotos" aria-hidden="true"><div class="so-fotos__palco">' + CAPITULOS.map(function (c, i) { return img(achar(c[0]), i ? "" : ' class="ativa"').replace(/alt="[^"]*"/, 'alt=""'); }).join("") + "</div></div>" +
      '<div class="so-linha" aria-hidden="true">' + linha + '<div class="so-linha__acesa">' + linha + "</div>" + ESTRELAS.map(function (e) { return '<i class="' + (e[2] ? "grande" : "") + '" style="left:' + e[0] + "%;top:" + e[1] + '%"></i>'; }).join("") + "</div>" +
      '<ol class="so-capitulos">' + CAPITULOS.map(function (c, i) {
        var f = achar(c[0]);
        return '<li class="' + (i ? "" : "ativo") + '">' + img(f, ' loading="lazy"') + "<h3>" + c[1] + "</h3><p>" + c[2] + '</p><p class="so-credito">Foto: ' + f.credito + "</p></li>";
      }).join("") + "</ol></div></div></section>";
  }

  function frase() {
    var f = achar("silhuetas");
    return '<section class="so-frase">' + img(f, ' loading="lazy"') + '<div class="cena__texto"><h2 class="titulo-gigante">A gente prefere adiar a levar você <em>para olhar nuvem</em></h2></div><p class="so-credito">Foto: ' + f.credito + "</p></section>";
  }

  function cuidados(d) {
    return '<section class="so-cuidados"><div class="wrap"><h2 class="titulo-secao">Como é uma noite <em>com a gente</em></h2><ul class="so-lista">' + DESTAQUES.map(function (x) {
      return '<li><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES[x[0]] + "</svg><h3>" + x[1] + "</h3><p>" + x[2] + "</p></li>";
    }).join("") + '</ul><dl class="so-numeros" aria-label="A agência em números">' + d.numeros.map(function (n) {
      return "<div><dt>" + n[1] + '</dt><dd data-so-conta="' + n[0] + '">' + n[0] + "</dd></div>";
    }).join("") + "</dl></div></section>";
  }

  function guias(d) {
    return '<section class="so-guias"><div class="wrap"><h2 class="titulo-secao">Quem leva <em>você</em></h2><ul class="so-guias__lista">' + d.equipe.map(function (u) {
      var x = Inicio.perfis[u.id];
      return '<li class="so-guia' + (x ? " so-guia--" + x.desenho : "") + '">' + (x ? '<div class="so-guia__ceu">' + Inicio.constelacao(x.desenho) + x.fotos.map(function (f, i) { return '<img src="img/' + f[0] + '.webp" alt="' + (i ? "" : "Retrato de " + d.esc(u.nome)) + '" width="' + f[1] + '" height="' + f[2] + '" loading="lazy">'; }).join("") + "</div>" : "") + "<h3>" + d.esc(u.nome) + '</h3><p class="so-papel">' + (u.papel === "dono" ? "Fundadora e astrônoma" : "Guia de observação") + (x ? ", " + x.titulo : "") + "</p>" + (x ? "<p>" + x.sobre + "</p>" : "") + "</li>";
    }).join("") + '</ul><p class="so-credito">Fotos dos guias: Freepik (imagens ilustrativas).</p></div></section>';
  }

  function perguntas() {
    return '<section class="so-perguntas"><div class="wrap so-dupla"><h2 class="titulo-secao">Perguntas <em>frequentes</em></h2><div id="perguntas">' + FAQ.map(function (f) { return "<details><summary>" + f[0] + "</summary><p>" + f[1] + "</p></details>"; }).join("") + "</div></div></section>";
  }

  function contato(d) {
    return '<section class="so-contato"><div class="wrap so-dupla" id="contato"><div class="so-contato__texto"><h2 class="final__titulo">Fale com <em>a gente</em></h2><p>Alto Paraíso de Goiás, Chapada dos Veadeiros<br>contato@trilhaceleste.example</p>' +
      '<button class="btn btn--zap" type="button" data-acao="zap-agencia">' + d.iconeZap + "WhatsApp</button></div>" +
      '<form class="cartao" data-form="contato" novalidate><div class="campo"><label for="f-cnome">Nome</label><input id="f-cnome" name="nome" autocomplete="name" required></div><div class="campo"><label for="f-cemail">E-mail</label><input id="f-cemail" name="email" type="email" autocomplete="email" required></div><div class="campo"><label for="f-cmsg">Mensagem</label><textarea id="f-cmsg" name="msg" rows="4" required></textarea></div><p class="erro" data-erro hidden></p><button class="btn btn--pri" type="submit">Enviar mensagem</button></form></div></section>';
  }

  function tela(d) { return '<div class="so" data-sobre>' + topo() + historia() + frase() + cuidados(d) + guias(d) + perguntas() + contato(d) + "</div>"; }

  function contar(el) {
    var alvo = Number(el.dataset.soConta), comeco = performance.now();
    (function quadro(t) {
      var k = Math.min(1, Math.max(0, (t - comeco) / 1200));
      el.textContent = Math.round(alvo * (1 - Math.pow(1 - k, 4)));
      if (k < 1 && el.isConnected) requestAnimationFrame(quadro);
    })(comeco);
  }

  // A rolagem acende a linha de estrela em estrela; o capítulo mais perto do meio da tela escolhe a foto.
  function acompanhar() {
    pedido = 0;
    if (!historiaViva || !historiaViva.isConnected) return;
    var r = historiaViva.getBoundingClientRect(), p = calmo ? 1 : Math.max(0, Math.min(1, (innerHeight * .55 - r.top) / r.height));
    historiaViva.style.setProperty("--p", p.toFixed(4));
    Array.prototype.forEach.call(historiaViva.querySelectorAll(".so-linha i"), function (s, i) { s.classList.toggle("acesa", p * 100 >= ESTRELAS[i][1] - .5); });
    var meio = Math.max(0, Math.min(CAPITULOS.length - 1, Math.floor((innerHeight * .55 - r.top) / r.height * CAPITULOS.length)));
    [".so-fotos__palco img", ".so-capitulos li"].forEach(function (s, k) {
      Array.prototype.forEach.call(historiaViva.querySelectorAll(s), function (el, i) { el.classList.toggle(k ? "ativo" : "ativa", i === meio); });
    });
  }
  function pedir() { if (historiaViva && !pedido) pedido = requestAnimationFrame(acompanhar); }
  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", pedir);

  // Chamado pelo roteador depois de desenhar qualquer tela.
  function ativar() {
    if (observador) { observador.disconnect(); observador = null; }
    historiaViva = $("[data-so-historia]");
    if (!historiaViva) return;
    pedir();
    if (calmo) return;
    observador = new IntersectionObserver(function (lista) {
      lista.forEach(function (x) {
        if (!x.isIntersecting) return;
        observador.unobserve(x.target);
        if (x.target.dataset.soConta) contar(x.target); else x.target.classList.add("tracada");
      });
    }, { threshold: .3 });
    Array.prototype.forEach.call(document.querySelectorAll("[data-so-conta], .so-guia"), function (n) { observador.observe(n); });
  }

  window.Sobre = { tela: tela, ativar: ativar };
})();
