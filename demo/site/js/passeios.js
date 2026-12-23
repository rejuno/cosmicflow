/*
 * Passeios: a vitrine da agência (#/passeios) e a página de cada passeio (#/passeio/...).
 *  - vitrine: busca, os três passeios, próximas saídas com ordem e filtro, o que inclui, como funciona, grupos
 *  - passeio: galeria, roteiro com os horários calculados, ponto de encontro, guia e a caixa de reserva
 * Vagas, preços e notas vêm sempre do estado, pelo objeto `d` que o app.js entrega. Aqui ficam só os textos e o desenho.
 * Os cliques usam data-ps (separado do data-acao do app.js).
 */
(function () {
  var C = window.Ceu, R = window.Regras;
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var d = null; // o que o app.js entregou no último desenho
  var LOTE = 6, NOITES = 9;
  var busca = { quando: "todas", pessoas: 1, passeio: "todos" }, ordem = "data", mostrar = LOTE;
  var reserva = { passeio: null, sessao: null, pessoas: 2 };

  var ICONES = {
    guia: '<circle cx="12" cy="7.5" r="3.2"/><path d="M5 20c.4-4.2 3.2-6.5 7-6.5s6.600 2.300 7 6.500"/>',
    luneta: '<path d="m4 12.5 11.5-6 2.2 4.2-11.500 6ZM15.500 6.500l2.600-1.300 2.200 4.200-2.600 1.300M11.500 13.500 8.500 20M11.500 13.500 15 20"/>',
    cha: '<path d="M5 9h11v5.500a4.500 4.500 0 0 1-4.500 4.500h-2A4.500 4.500 0 0 1 5 14.500ZM16 10.500h1.500a2.300 2.300 0 0 1 0 4.600H16M8.500 3.500c-.8 1 .8 1.800 0 3M12.500 3.500c-.8 1 .8 1.800 0 3"/>',
    foto: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4Z"/><circle cx="12" cy="13" r="3.300"/>',
    data: '<path d="M5 6h14v14H5zM5 10.500h14M9 3.500v4M15 3.500v4M9.500 15.300l1.800 1.700 3.400-3.500"/>'
  };
  function icone(n) { return '<svg class="ps-icone" viewBox="0 0 24 24" aria-hidden="true">' + ICONES[n] + "</svg>"; }

  // Textos de cada passeio. `roteiro` é [minutos depois da saída, título, texto].
  var FICHA = {
    observacao: {
      capa: "grupo-estrelas", hover: "ceu-estrada", fotos: ["grupo-estrelas", "via-lactea", "lua-cheia", "ceu-estrada"],
      chamada: "Aprenda a se achar no céu, com guia e telescópio.", ideal: "Primeira vez olhando estrelas",
      sobre: ["Você chega sem saber nada e sai apontando constelações. Começamos a olho nu, para os olhos se acostumarem ao escuro, e depois vamos ao telescópio.",
        "Cada noite é diferente: tem dia de planeta, dia de Lua e dia de Via Láctea inteira. O guia monta a conversa com o que o céu mostrar."],
      roteiro: [[0, "Encontro e apresentação", "O grupo se conhece e recebe um chá quente."], [20, "O céu a olho nu", "Constelações, planetas e a Via Láctea, quando a Lua deixa."], [60, "Hora do telescópio", "Cada pessoa olha com calma, uma de cada vez."], [120, "Histórias e fotos", "Perguntas, curiosidades e a foto do grupo sob as estrelas."], [150, "Fim do passeio", "Voltamos juntos ao ponto de encontro."]],
      encontro: "Centro de Alto Paraíso de Goiás", chegar: "O endereço exato vai no e-mail da reserva. Chegue 10 minutos antes."
    },
    astrofoto: {
      capa: "luz-vermelha", hover: "tripe-via-lactea", fotos: ["luz-vermelha", "ceu-parque", "via-lactea-parque", "tripe-via-lactea"],
      chamada: "Volte para casa com a sua foto da Via Láctea.", ideal: "Quem já usa câmera no modo manual",
      sobre: ["Um grupo de no máximo seis pessoas, longe das luzes da cidade. A guia ajuda cada um com foco, tempo de exposição e enquadramento.",
        "Dá tempo de errar, ajustar e tentar de novo. No fim, mostramos como tratar a imagem no celular ou no computador."],
      roteiro: [[0, "Encontro e ajustes", "Conferimos câmera, lente e tripé antes de escurecer de vez."], [30, "Primeiras fotos", "Foco nas estrelas e tempo de exposição, passo a passo."], [90, "Via Láctea e paisagem", "Composição com árvores, pedras e silhuetas."], [150, "Pausa quente", "Café, chá e uma olhada nas fotos do grupo."], [180, "Luz pintada", "Lanternas para iluminar a cena durante a foto."], [240, "Fim do passeio", "Voltamos juntos ao ponto de encontro."]],
      encontro: "Entrada do Parque Nacional, em São Jorge", chegar: "O endereço exato vai no e-mail da reserva. Chegue 15 minutos antes."
    },
    familia: {
      capa: "silhuetas", hover: "violao", fotos: ["silhuetas", "ceu-sao-jorge", "fogueira-serra", "violao"],
      chamada: "Histórias do céu para crianças e adultos ouvirem juntos.", ideal: "Famílias com crianças a partir de 6 anos",
      sobre: ["Deitados na canga, a gente liga os pontos e conta as histórias: a mitologia grega e também o que povos indígenas enxergam no mesmo céu.",
        "É mais curto e começa mais cedo, no ritmo das crianças. Elas podem perguntar tudo, e perguntam mesmo."],
      roteiro: [[0, "Encontro na vila", "Cada criança escolhe a sua estrela da noite."], [15, "Histórias do céu", "Constelações contadas em roda, com participação de todos."], [60, "A Lua e os planetas", "Uma olhada no telescópio, com banquinho para os menores."], [100, "Lanche e perguntas", "Chá quente e a famosa rodada de porquês."], [120, "Fim do passeio", "Voltamos juntos ao ponto de encontro."]],
      encontro: "Praça da Vila de São Jorge", chegar: "O endereço exato vai no e-mail da reserva. Chegue 10 minutos antes."
    }
  };
  var INCLUI = [["guia", "Guia a noite toda"], ["luneta", "Telescópio de 10 polegadas"], ["cha", "Chá e café quentes"], ["foto", "Foto do grupo sob as estrelas"], ["data", "Outra data sem custo se o céu fechar"]];
  var NAO_INCLUI = "Transporte até o ponto de encontro, jantar e hospedagem.";
  var PASSOS = [["Escolha a noite", "Compare a nota do céu, a Lua e as vagas de cada data."], ["Reserve sem pagar", "A vaga fica no seu nome. O pagamento é só no dia."], ["A gente cuida do céu", "Se a previsão piorar, avisamos e oferecemos outra data."], ["Venha ver estrelas", "Traga um casaco. O resto está com a gente."]];

  // ---------- utilidades ----------
  function achar(arq) { return Inicio.fotos.filter(function (f) { return f.arq === arq; })[0]; }
  function img(arq, extra, alt) { var f = achar(arq); return '<img src="img/' + arq + '.webp" alt="' + (alt == null ? f.alt : alt) + '" width="' + f.l + '" height="' + f.a + '"' + (extra || "") + ">"; }
  function passeio(id) { return R.achar(d.E.passeios, id); }
  function nota(s) { return C.nota(s.destino, C.deIso(s.data)); }
  function livres(s) { return R.vagasLivres(d.E, s); }
  function plural(n, um, varios) { return n + " " + (n === 1 ? um : varios); }
  function dataParte(iso, o) { return C.deIso(iso).toLocaleDateString("pt-BR", o).replace(".", ""); }
  function abertas(id) {
    return d.E.sessoes.filter(function (s) { return s.status === "aberta" && d.futura(s) && (!id || s.passeioId === id); })
      .sort(function (a, b) { return a.data + a.hora < b.data + b.hora ? -1 : 1; });
  }
  function melhor(lista) { return lista.reduce(function (m, s) { return !m || nota(s) > nota(m) ? s : m; }, null); }
  function horario(hora, minutos) { // "20:30" + 150 min = "23h"
    var p = hora.split(":"), t = (+p[0] * 60 + +p[1] + minutos) % 1440, m = t % 60;
    return Math.floor(t / 60) + "h" + (m ? String(m).padStart(2, "0") : "");
  }
  function notaHtml(n) { var lv = C.nivel(n); return '<span class="ps-nota chip--' + lv + '"><i class="ponto-' + lv + '" aria-hidden="true"></i><b>' + C.fmt(n) + "</b> <span>" + C.PALAVRA[lv] + "</span></span>"; }
  function opcoes(lista, atual) { return lista.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(atual) ? " selected" : "") + ">" + o[1] + "</option>"; }).join(""); }

  // ---------- vitrine ----------
  function topo() {
    return '<section class="ps-topo">' + img("tripe-via-lactea", ' class="ps-topo__foto" fetchpriority="high"', "") +
      '<div class="wrap"><h1 class="titulo-gigante">Escolha a sua <em>noite de estrelas</em></h1><p class="ps-topo__texto">Passeios em grupos pequenos na Chapada dos Veadeiros. Você reserva agora e paga só no dia.</p>' +
      formBusca() + "</div></section>";
  }
  function formBusca() {
    var pessoas = []; for (var i = 1; i <= R.MAX_PESSOAS; i++) pessoas.push([i, plural(i, "pessoa", "pessoas")]);
    return '<form class="ps-busca" data-ps-busca><div class="campo"><label for="ps-quando">Quando</label><select id="ps-quando" name="quando">' + opcoes([["todas", "Qualquer data"], ["semana", "Próximos 7 dias"], ["fds", "Fim de semana"]], busca.quando) + "</select></div>" +
      '<div class="campo"><label for="ps-pessoas">Quem vai</label><select id="ps-pessoas" name="pessoas">' + opcoes(pessoas, busca.pessoas) + "</select></div>" +
      '<div class="campo"><label for="ps-passeio">Passeio</label><select id="ps-passeio" name="passeio">' + opcoes([["todos", "Todos os passeios"]].concat(d.E.passeios.map(function (p) { return [p.id, d.esc(p.nome)]; })), busca.passeio) + "</select></div>" +
      '<button class="btn btn--pri" type="submit">Ver saídas</button></form>';
  }

  function cartao(p) {
    var f = FICHA[p.id], prox = abertas(p.id).filter(function (s) { return livres(s) > 0; })[0];
    return '<li class="ps-cartao"><a href="#/passeio/' + p.id + '"><div class="ps-cartao__foto">' + img(f.capa, ' loading="lazy"') + img(f.hover, ' loading="lazy"', "") + '<span class="ps-cartao__lugar">' + d.esc(d.destinos[p.destino].nome.replace(" da Chapada dos Veadeiros", "")) + "</span></div>" +
      '<div class="ps-cartao__corpo"><h3>' + d.esc(p.nome) + "</h3><p>" + f.chamada + "</p>" +
      '<dl><div><dt>Ideal para</dt><dd>' + f.ideal + "</dd></div><div><dt>Duração</dt><dd>" + p.duracao + ", até " + p.vagas + " pessoas</dd></div><div><dt>Próxima vaga</dt><dd>" + (prox ? dataParte(prox.data, { weekday: "short" }) + ", " + C.deIso(prox.data).getDate() + " " + dataParte(prox.data, { month: "short" }) + ", " + horario(prox.hora, 0) : "Sem datas agora") + "</dd></div></dl>" +
      '<div class="ps-cartao__pe"><p><b class="ps-preco">' + d.reais(p.preco) + '</b> <span>por pessoa</span></p><span class="btn">Ver o passeio</span></div></div></a></li>';
  }
  function tres() {
    return '<section class="ps-tres"><div class="wrap"><h2 class="titulo-secao">Três jeitos de <em>ver o céu</em></h2><ul class="ps-cartoes grade-3">' + d.E.passeios.map(cartao).join("") + "</ul></div></section>";
  }

  function saidas() {
    var limite = C.iso(C.somaDias(C.dia(new Date()), 7));
    var l = abertas(busca.passeio === "todos" ? null : busca.passeio).filter(function (s) {
      var dia = C.deIso(s.data).getDay();
      return livres(s) >= busca.pessoas && (busca.quando !== "semana" || s.data <= limite) && (busca.quando !== "fds" || dia === 0 || dia === 5 || dia === 6);
    });
    return ordem === "ceu" ? l.sort(function (a, b) { return nota(b) - nota(a); }) : l;
  }
  function saida(s, destaque) {
    var p = passeio(s.passeioId), l = C.lua(C.deIso(s.data)), v = livres(s), minha = jaReservada(s);
    return '<li class="ps-saida"><p class="ps-saida__dia"><b>' + C.deIso(s.data).getDate() + "</b><span>" + dataParte(s.data, { month: "short" }) + "<br>" + dataParte(s.data, { weekday: "short" }) + "</span></p>" +
      '<div class="ps-saida__que"><h3><a href="' + (d.sistema ? linkReserva(s, busca.pessoas) : "#/passeio/" + p.id) + '">' + d.esc(p.nome) + "</a></h3><p>" + horario(s.hora, 0) + ", " + d.esc(d.destinos[s.destino].nome) + "</p></div>" +
      '<div class="ps-saida__ceu">' + notaHtml(nota(s)) + '<span class="ps-lua">' + C.luaSvg(C.deIso(s.data), 16) + l.nome + (destaque ? ' <b class="ps-melhor">Melhor céu</b>' : "") + "</span></div>" +
      '<p class="ps-saida__preco"><b>' + d.reais(p.preco * busca.pessoas) + "</b><span" + (v <= 2 ? ' class="ps-pouco"' : "") + ">" + (v === 1 ? "Última vaga" : v + " vagas") + "</span></p>" +
      (minha ? '<a class="btn" href="#/cliente/viagem/' + minha.id + '">Ver viagem</a></li>' : '<a class="btn btn--pri" href="' + linkReserva(s, busca.pessoas) + '" aria-label="Reservar ' + d.esc(p.nome) + ", " + d.fmtData(s.data, true) + '">Reservar</a></li>');
  }
  // Se quem está logado já reservou esta saída, o botão leva para a viagem em vez de reservar de novo.
  function jaReservada(s) { return d.E.logado && d.E.reservas.filter(function (r) { return r.sessaoId === s.id && r.clienteId === d.E.logado && R.ativa(r); })[0]; }
  function linkReserva(s, pessoas) { return "#/reservar/" + s.id + "?pessoas=" + pessoas; }
  function listaSaidas() {
    var l = saidas(), top = melhor(l), filtrada = busca.quando !== "todas" || busca.pessoas > 1 || busca.passeio !== "todos";
    return '<div class="ps-saidas__barra"><p aria-live="polite">' + (l.length ? plural(l.length, "saída", "saídas") + " com vaga para " + plural(busca.pessoas, "pessoa", "pessoas") : "Nenhuma saída com esses filtros") +
      (filtrada ? ' <button class="ps-limpar" type="button" data-ps="limpar">Limpar busca</button>' : "") + "</p>" +
      '<div class="ps-ordem" role="group" aria-label="Ordenar saídas">' + [["data", "Data mais próxima"], ["ceu", "Melhor céu"]].map(function (o) { return '<button type="button" data-ps="ordem" data-valor="' + o[0] + '" aria-pressed="' + (ordem === o[0]) + '">' + o[1] + "</button>"; }).join("") + "</div></div>" +
      (l.length ? '<ul class="ps-lista">' + l.slice(0, mostrar).map(function (s) { return saida(s, s === top); }).join("") + "</ul>" : '<div class="vazio"><p>Tente outra data ou menos pessoas. Para grupos maiores, a gente monta uma noite só para vocês.</p><button class="btn" type="button" data-acao="zap-agencia">' + d.iconeZap + "Falar com a agência</button></div>") +
      (l.length > mostrar ? '<button class="btn ps-mais" type="button" data-ps="mais">Ver mais ' + Math.min(LOTE, l.length - mostrar) + "</button>" : "");
  }
  function agenda() {
    return '<section class="ps-agenda" id="saidas"><div class="wrap"><h2 class="titulo-secao">Próximas <em>saídas</em></h2><div class="ps-agenda__lista" data-ps-saidas>' + listaSaidas() + "</div></div></section>";
  }

  function inclui() {
    return '<section class="ps-inclui"><div class="wrap ps-inclui__grade"><figure>' + img("fogueira-serra", ' loading="lazy"') + "<figcaption>Foto: " + achar("fogueira-serra").credito + "</figcaption></figure>" +
      '<div><h2 class="titulo-secao">Tudo isso já está <em>no preço</em></h2><ul class="ps-itens">' + INCLUI.map(function (x) { return "<li>" + icone(x[0]) + x[1] + "</li>"; }).join("") + '</ul><p class="ps-nao"><b>Não inclui:</b> ' + NAO_INCLUI + "</p></div></div></section>";
  }
  function comoFunciona() {
    return '<section class="ps-passos"><div class="wrap"><h2 class="titulo-secao">Da reserva <em>até a noite</em></h2><ol class="grade-3">' + PASSOS.map(function (x) { return "<li><i aria-hidden=\"true\"></i><h3>" + x[0] + "</h3><p>" + x[1] + "</p></li>"; }).join("") + "</ol></div></section>";
  }
  function grupos() {
    return '<section class="ps-grupo">' + img("amigos-luzes", ' loading="lazy"', "") + '<div class="wrap"><h2 class="titulo-secao">Uma noite só <em>para o seu grupo</em></h2><p>Aniversário, pedido de casamento, escola ou empresa. Conte a ideia e a gente monta o passeio.</p><button class="btn btn--pri" type="button" data-acao="zap-agencia">' + d.iconeZap + "Falar no WhatsApp</button></div></section>";
  }

  function tela(dados) {
    d = dados; mostrar = LOTE;
    return topo() + tres() + agenda() + inclui() + comoFunciona() + d.destinosHtml + grupos();
  }

  // ---------- página de um passeio ----------
  function cabe(s) { return livres(s) >= reserva.pessoas; }
  function noitesDoPasseio(p) { return abertas(p.id).slice(0, NOITES); }
  function escolherNoite(p) { // mantém a escolha se ainda servir; senão, sugere a noite de melhor céu
    var l = noitesDoPasseio(p).filter(cabe);
    reserva.sessao = l.filter(function (s) { return s.id === reserva.sessao; })[0] ? reserva.sessao : (melhor(l) || {}).id || null;
  }
  function caixa(p) {
    escolherNoite(p);
    var l = noitesDoPasseio(p), s = R.achar(l, reserva.sessao), top = melhor(l.filter(cabe)), lua = s && C.lua(C.deIso(s.data)), n = reserva.pessoas;
    return '<p class="ps-caixa__preco"><b class="ps-preco">' + d.reais(p.preco) + "</b> por pessoa</p>" +
      '<div class="ps-pessoas"><span id="ps-rot-pessoas">Pessoas</span><div role="group" aria-labelledby="ps-rot-pessoas"><button type="button" data-ps="pessoas" data-n="-1" aria-label="Menos uma pessoa"' + (n <= 1 ? " disabled" : "") + '>−</button><output aria-live="polite">' + n + '</output><button type="button" data-ps="pessoas" data-n="1" aria-label="Mais uma pessoa"' + (n >= Math.min(R.MAX_PESSOAS, p.vagas) ? " disabled" : "") + ">+</button></div></div>" +
      (l.length ? '<fieldset class="ps-noites"><legend>Escolha a noite</legend><div>' + l.map(function (x) {
        var v = livres(x), ok = cabe(x), nt = nota(x);
        return '<label class="ps-noite"><input type="radio" name="ps-noite" value="' + x.id + '"' + (x.id === reserva.sessao ? " checked" : "") + (ok ? "" : " disabled") + ' aria-label="' + d.fmtData(x.data, true) + (ok ? ", nota do céu " + C.fmt(nt) : ", sem vagas suficientes") + '"><span>' + dataParte(x.data, { weekday: "short" }) + "</span><b>" + dataParte(x.data, { day: "numeric", month: "short" }).replace(" de ", " ") + "</b><small>" + (ok ? '<i class="ponto-' + C.nivel(nt) + '"></i>' + C.fmt(nt) + (x === top ? " melhor" : "") : v ? plural(v, "vaga", "vagas") : "Lotada") + "</small></label>";
      }).join("") + "</div></fieldset>" : '<p class="vazio">Sem datas abertas agora.</p>') +
      (s ? '<div class="ps-escolha" aria-live="polite">' + C.luaSvg(C.deIso(s.data), 34) + "<p><b>" + d.fmtData(s.data, true) + ", " + horario(s.hora, 0) + "</b>" + lua.nome + ". " + lua.dica + ". " + (livres(s) === 1 ? "Última vaga." : livres(s) + " vagas.") + "</p></div>" +
        '<p class="ps-total"><span>Total no dia</span><b>' + d.reais(p.preco * n) + '</b></p><a class="btn btn--pri" href="' + linkReserva(s, n) + '">Reservar esta noite</a><p class="ps-caixa__nota">Você não paga nada agora. Cancele grátis até ' + R.PRAZO_CANCELAMENTO_H + "h antes.</p>"
        : l.length ? '<p class="ps-caixa__nota">Nenhuma noite com vaga para ' + plural(n, "pessoa", "pessoas") + '. Tente um grupo menor ou fale com a gente.</p><button class="btn" type="button" data-acao="zap-agencia">' + d.iconeZap + "Falar no WhatsApp</button>" : "");
  }

  function galeria(f) {
    return '<div class="ps-galeria" data-ps-galeria><figure>' + img(f.fotos[0], ' fetchpriority="high"') + '<figcaption>Foto: <span>' + achar(f.fotos[0]).credito + "</span></figcaption></figure><div>" + f.fotos.map(function (a, i) {
      return '<button type="button" data-ps="foto" data-arq="' + a + '" aria-pressed="' + !i + '" aria-label="Ver foto: ' + achar(a).titulo + '">' + img(a, "", "").replace("img/", "img/mini/") + "</button>";
    }).join("") + "</div></div>";
  }
  function detalhe(id, dados) {
    d = dados;
    var p = passeio(id), f = p && FICHA[id];
    if (!f) return null;
    if (reserva.passeio !== id) reserva = { passeio: id, sessao: null, pessoas: Math.min(p.vagas, busca.pessoas > 1 ? busca.pessoas : 2) };
    var g = R.achar(d.E.usuarios, p.guiaId), perfil = Inicio.perfis[p.guiaId], lugar = d.esc(d.destinos[p.destino].nome);
    return '<section class="ps-cabeca"><div class="wrap"><a class="link small" href="#/passeios">← Todos os passeios</a><h1 class="titulo-secao">' + d.esc(p.nome) + '</h1><p class="ps-cabeca__texto">' + f.chamada + "</p>" + galeria(f) + "</div></section>" +
      '<section class="ps-corpo"><div class="wrap ps-corpo__grade"><aside class="ps-caixa cartao" id="reserva" data-ps-caixa aria-label="Reservar">' + caixa(p) + "</aside>" +
      '<div class="ps-texto"><dl class="ps-fatos"><div><dt>Duração</dt><dd>' + p.duracao + "</dd></div><div><dt>Saída</dt><dd>" + horario(p.hora, 0) + "</dd></div><div><dt>Grupo</dt><dd>Até " + p.vagas + "</dd></div><div><dt>Nível</dt><dd>" + p.nivel + "</dd></div></dl>" +
      "<div><h2>Como é a noite</h2>" + f.sobre.map(function (t) { return "<p>" + t + "</p>"; }).join("") + '<p><b>Ideal para:</b> ' + f.ideal.charAt(0).toLowerCase() + f.ideal.slice(1) + ".</p></div>" +
      '<div><h2>Roteiro</h2><ol class="ps-roteiro">' + f.roteiro.map(function (r) { return "<li><time>" + horario(p.hora, r[0]) + "</time><h3>" + r[1] + "</h3><p>" + r[2] + "</p></li>"; }).join("") + "</ol></div>" +
      '<div><h2>O que está incluído</h2><ul class="ps-itens">' + INCLUI.map(function (x) { return "<li>" + icone(x[0]) + x[1] + "</li>"; }).join("") + '</ul><p class="ps-nao"><b>Não inclui:</b> ' + NAO_INCLUI + "</p></div>" +
      '<div class="ps-duplo"><div><h2>O que levar</h2><p>' + d.esc(p.leva) + '.</p></div><div><h2>Ponto de encontro</h2><p><b>' + f.encontro + "</b><br>" + f.chegar + '</p></div></div>' +
      (g && perfil ? '<div class="ps-guia"><img data-perfil="' + g.id + '" src="img/mini/' + perfil.rosto + '.webp" alt="" width="96" height="96" loading="lazy"><div><h2>' + d.esc(g.nome) + " leva você</h2><p>" + perfil.sobre + '</p><button class="btn" type="button" data-perfil="' + g.id + '">Ver perfil completo</button></div></div>' : "") +
      '<p class="ps-barra"><span><b class="ps-preco">' + d.reais(p.preco) + '</b> por pessoa</span><button class="btn btn--pri" type="button" data-ps="ir-reserva">Escolher a noite</button></p></div></div></section>' +
      '<section class="ps-tres ps-outros"><div class="wrap"><h2 class="titulo-secao">Outros jeitos de <em>ver o céu</em></h2><ul class="ps-cartoes ps-cartoes--dois grade-3">' + d.E.passeios.filter(function (x) { return x.id !== id; }).map(cartao).join("") + "</ul></div></section>";
  }

  // ---------- eventos ----------
  function $(s) { return document.querySelector(s); }
  function redesenharSaidas() { var a = $("[data-ps-saidas]"); if (a) a.innerHTML = listaSaidas(); }
  function redesenharCaixa() { var a = $("[data-ps-caixa]"); if (a) a.innerHTML = caixa(passeio(reserva.passeio)); }
  function rolarAte(el) { if (el) el.scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "start" }); }
  function focar(sel) { var e = $(sel); if (e) e.focus({ preventScroll: true }); }

  document.addEventListener("submit", function (e) {
    var f = e.target.closest("[data-ps-busca]");
    if (!f) return;
    e.preventDefault();
    var v = new FormData(f);
    busca = { quando: v.get("quando"), pessoas: Number(v.get("pessoas")), passeio: v.get("passeio") }; mostrar = LOTE;
    redesenharSaidas(); rolarAte($("#saidas"));
  });
  document.addEventListener("change", function (e) {
    if (e.target.name !== "ps-noite") return;
    reserva.sessao = e.target.value; redesenharCaixa(); focar('[name="ps-noite"]:checked');
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ps]");
    if (!b) return;
    var a = b.dataset.ps;
    if (a === "ordem") { ordem = b.dataset.valor; mostrar = LOTE; redesenharSaidas(); focar('[data-ps="ordem"][data-valor="' + ordem + '"]'); }
    else if (a === "mais") { var antes = mostrar; mostrar += LOTE; redesenharSaidas(); var novo = document.querySelectorAll(".ps-saida h3 a")[antes]; if (novo) novo.focus({ preventScroll: true }); }
    else if (a === "limpar") { busca = { quando: "todas", pessoas: 1, passeio: "todos" }; mostrar = LOTE; var f = $("[data-ps-busca]"); f.quando.value = "todas"; f.pessoas.value = "1"; f.passeio.value = "todos"; redesenharSaidas(); focar('[data-ps="ordem"]'); }
    else if (a === "pessoas") { reserva.pessoas += Number(b.dataset.n); redesenharCaixa(); focar('[data-ps="pessoas"][data-n="' + b.dataset.n + '"]:not(:disabled)'); }
    else if (a === "ir-reserva") rolarAte($("#reserva"));
    else if (a === "foto") {
      var g = b.closest("[data-ps-galeria]"), foto = achar(b.dataset.arq), grande = g.querySelector("figure img");
      g.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      grande.src = "img/" + foto.arq + ".webp"; grande.alt = foto.alt;
      g.querySelector("figcaption span").textContent = foto.credito;
      if (!calmo && grande.animate) grande.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 450, easing: "ease-out" });
    }
  });

  // Busca e lista de saídas para dentro da área do cliente.
  function saidasNoSistema(dados) { d = dados; mostrar = LOTE; return formBusca() + '<div id="saidas" data-ps-saidas>' + listaSaidas() + "</div>"; }

  window.Passeios = { tela: tela, detalhe: detalhe, saidasNoSistema: saidasNoSistema, inclui: INCLUI.map(function (x) { return x[1]; }), naoInclui: NAO_INCLUI, ficha: function (id) { return FICHA[id]; } };
})();
