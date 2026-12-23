/*
 * Explorar o céu: a página de revista com as ferramentas do CosmicDay.
 *  - topo com um planeta 3D (planeta3d.js) que a pessoa escolhe
 *  - "Hoje no céu": faixa com filtros e setas
 *  - quadros: foto do dia, Lua, astronauta do dia, céu local e data especial
 *  - calendário lunar clicável
 *  - mapa dos planetas (posição real, Planetas.hoje) com controle de tempo
 * Cada clique redesenha só o seu pedaço, sem recarregar a página. Os cliques usam data-ex.
 */
(function () {
  var C = window.Ceu;
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var relogios = [], tocando = false;
  function zerar() { return { planeta: null, filtro: "tudo", foto: 0, destino: "sao-jorge", mes: 0, dia: null, especial: "", astro: 0, dias: 0 }; }
  var estado = zerar();

  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function hoje() { return C.dia(new Date()); }
  function maiuscula(s) { return s[0].toUpperCase() + s.slice(1); }
  function data(d, op) { return d.toLocaleDateString("pt-BR", op || { day: "numeric", month: "long" }); }
  function pct(l) { return Math.round(l.iluminacao * 100) + "%"; }
  function destinos() { return Object.keys(Dados.DESTINOS); }
  function nomeDestino(k) { return Dados.DESTINOS[k].nome; }
  function pequeno(k) { return { "alto-paraiso": "Alto Paraíso", "parque-nacional": "Parque", "sao-jorge": "São Jorge" }[k] || nomeDestino(k); }

  var ICONES = {
    foto: '<path d="M4 7h4l1.5-2h5L16 7h4v12H4z"/><circle cx="12" cy="13" r="3.4"/>',
    lua: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5 7.5 7.5 0 1 0 19 14.5Z"/>',
    astro: '<circle cx="12" cy="10" r="6"/><path d="M8.5 10a3.5 2.6 0 0 1 7 0 3.5 2.6 0 0 1-7 0ZM6 20c.6-2.6 2-4 3-4.6M18 20c-.6-2.6-2-4-3-4.6"/>',
    nuvem: '<path d="M7 18a4 4 0 0 1 .4-8 5.5 5.5 0 0 1 10.5 1.5A3.3 3.3 0 0 1 17.5 18Z"/>',
    data: '<path d="M5 6h14v14H5zM5 10.500h14M9 3.500v4M15 3.500v4"/>'
  };
  function icone(n) { return '<svg class="ex-icone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + ICONES[n] + "</svg>"; }
  function rotulo(ic, texto, direita) { return '<div class="ex-barra"><span class="ex-rotulo">' + icone(ic) + texto + "</span>" + (direita || "") + "</div>"; }
  function setas(acao, antes, depois) {
    return '<div class="ex-setas"><button type="button" data-ex="' + acao + '" data-d="-1" aria-label="' + antes + '">←</button><button type="button" data-ex="' + acao + '" data-d="1" aria-label="' + depois + '">→</button></div>';
  }
  function cabeca(titulo, meio, direita) { return '<div class="ex-cabeca"><h2 class="titulo-secao">' + titulo + "</h2>" + (meio || "") + (direita || "") + "</div>"; }

  // Foto real da Lua com a sombra da fase do dia por cima (a forma clara vem do mesmo cálculo da luaSvg).
  var idLua = 0;
  function luaFoto(d) {
    var id = "ex-fase-" + (++idLua), forma = C.luaSvg(d).match(/ d="([^"]+)"/)[1], l = C.lua(d);
    var foto = '<image href="img/lua-perto.webp" x="1.9" y="1.9" width="40.2" height="40.2"';
    return '<svg class="ex-lua" viewBox="0 0 44 44" role="img" aria-label="' + l.nome + ", " + pct(l) + ' iluminada"><defs>' +
      '<filter id="' + id + 'f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".55"/></filter>' +
      '<clipPath id="' + id + 'c"><circle cx="22" cy="22" r="19.8"/></clipPath>' +
      '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="44" height="44"><path d="' + forma + '" fill="#fff" transform="matrix(-1 0 0 1 44 0)" filter="url(#' + id + 'f)"/></mask></defs>' +
      '<g clip-path="url(#' + id + 'c)">' + foto + ' opacity=".14"/><g mask="url(#' + id + ')">' + foto + "/></g></g></svg>";
  }

  // ---------- dados da página ----------
  var FOTOS = [
    { arq: "via-lactea", titulo: "A Via Láctea sobre o cerrado", alt: "A Via Láctea atravessando o céu sobre um morro, com uma árvore iluminada", texto: "O centro da nossa galáxia fica bem visível no inverno do hemisfério sul, entre maio e setembro, longe das luzes da cidade.", credito: "Renata Rocha, CC BY-SA 4.0, via Wikimedia Commons" },
    { arq: "ceu-parque", titulo: "Estrelas atrás da árvore", alt: "A Via Láctea e muitas estrelas atrás de uma árvore no Parque Nacional da Chapada dos Veadeiros", texto: "O céu do Parque Nacional, bem longe das luzes da cidade.", credito: "Junio Antunes, CC BY-SA 4.0, via Wikimedia Commons" },
    { arq: "ceu-sao-jorge", titulo: "A galáxia em São Jorge", alt: "A Via Láctea acima das árvores na Vila de São Jorge", texto: "As manchas escuras no meio da faixa são nuvens de poeira entre as estrelas.", credito: "Wmrocha, CC BY-SA 4.0, via Wikimedia Commons" }
  ];
  var FOTO_DESTINO = { "alto-paraiso": "via-lactea", "parque-nacional": "ceu-parque", "sao-jorge": "ceu-sao-jorge" };

  function semTerra(ps) { return ps.filter(function (p) { return p.chave !== "terra"; }); }
  function planetasHoje() { return semTerra(Planetas.hoje(new Date())); }
  function melhorNoite() {
    var m = null;
    destinos().forEach(function (k) {
      for (var i = 0; i < 7; i++) { var d = C.somaDias(hoje(), i), n = C.nota(k, d); if (!m || n > m.nota) m = { nota: n, data: d, destino: k, i: i }; }
    });
    return m;
  }
  function proximaFase(alvo) { // "nova": a fração da fase volta a zero; "cheia": ela passa da metade
    for (var i = 1; i < 32; i++) {
      var a = C.lua(C.somaDias(hoje(), i - 1)).fracao, b = C.lua(C.somaDias(hoje(), i)).fracao;
      if (alvo === "nova" ? b < a : a < 0.5 && b >= 0.5) return { data: C.somaDias(hoje(), i), dias: i };
    }
  }
  function emDias(n) { return n === 1 ? "amanhã" : "em " + n + " dias"; }

  // Relógio da Chapada (horário de Brasília, UTC-3), valha o que valer o relógio de quem visita.
  var ESCURECE = 19 * 3600 + 40 * 60, CLAREIA = 4 * 3600 + 20 * 60;
  function contagem() {
    var s = Math.floor((Date.now() / 1000 - 3 * 3600) % 86400);
    if (s >= ESCURECE || s < CLAREIA) return { titulo: "O céu já está escuro", texto: "Hora de olhar para cima, até umas 4h20." };
    var f = ESCURECE - s, dois = function (n) { return String(n).padStart(2, "0"); };
    return { titulo: "Escurece em " + dois(Math.floor(f / 3600)) + ":" + dois(Math.floor(f / 60) % 60) + ":" + dois(f % 60), texto: "Às 19h40 o céu da Chapada já fica bem escuro." };
  }

  // ---------- topo ----------
  function escolhaPlaneta() {
    var ps = planetasHoje(), p = ps.filter(function (x) { return x.chave === estado.planeta; })[0];
    return '<div class="ex-escolha" data-parte="escolha"><div class="ex-planetas" role="group" aria-label="Escolher o planeta">' + ps.map(function (x) {
      return '<button type="button" data-ex="planeta" data-p="' + x.chave + '" aria-pressed="' + (x.chave === p.chave) + '">' + x.nome + "</button>";
    }).join("") + '</div><p aria-live="polite"><i class="' + (p.visivel ? "ponto-bom" : "ponto-ruim") + '" aria-hidden="true"></i>' + (p.visivel ? "Dá para ver hoje. " : "") + p.quando + ".</p></div>";
  }

  // ---------- faixa "Hoje no céu" ----------
  var FILTROS = [["tudo", "Tudo"], ["noite", "Noite"], ["lua", "Lua"], ["planetas", "Planetas"], ["espaco", "Astronautas"]];
  function itens() {
    var l = C.lua(hoje()), m = melhorNoite(), nova = proximaFase("nova"), cheia = proximaFase("cheia"), c = contagem(), lista = [];
    lista.push({ t: "noite", titulo: "<span data-relogio>" + c.titulo + "</span>", texto: "<span data-relogio-texto>" + c.texto + "</span>", alvo: "local" });
    lista.push({ t: "lua", titulo: l.nome, texto: pct(l) + " iluminada. " + l.dica + ".", alvo: "lua" });
    planetasHoje().filter(function (p) { return p.visivel; }).forEach(function (p) { lista.push({ t: "planetas", titulo: p.nome + " no céu", texto: p.quando + ".", alvo: "planetas", dados: { p: p.chave } }); });
    lista.push({ t: "noite", titulo: "Melhor noite: " + (m.i === 0 ? "hoje" : data(m.data, { weekday: "long" }).replace("-feira", "")), texto: "Nota " + C.fmt(m.nota) + " em " + nomeDestino(m.destino) + ".", alvo: "local", dados: { k: m.destino } });
    if (nova) lista.push({ t: "lua", titulo: "Lua nova " + emDias(nova.dias), texto: "Perto de " + data(nova.data) + ", o melhor céu para a Via Láctea.", alvo: "calendario", dados: { dia: C.iso(nova.data) } });
    if (cheia) lista.push({ t: "lua", titulo: "Lua cheia " + emDias(cheia.dias), texto: "Perto de " + data(cheia.data) + ", linda para passear ao luar.", alvo: "calendario", dados: { dia: C.iso(cheia.data) } });
    [0, 1, 2].forEach(function (i) { lista.push({ t: "espaco", titulo: Astronautas.doDia(i).nome, texto: quando(i) + ".", alvo: "astronautas", dados: { i: i } }); });
    return lista.filter(function (x) { return estado.filtro === "tudo" || x.t === estado.filtro; });
  }
  function pista() {
    return itens().map(function (x, i) {
      var extra = Object.keys(x.dados || {}).map(function (k) { return " data-" + k + '="' + x.dados[k] + '"'; }).join("");
      return '<button class="ex-item" type="button" data-ex="ir" data-alvo="' + x.alvo + '"' + extra + ' style="--i:' + i + '"><b>' + x.titulo + "</b><span>" + x.texto + "</span></button>";
    }).join("");
  }
  function faixa() {
    var abas = '<div class="ex-abas" role="group" aria-label="Filtrar">' + FILTROS.map(function (f) { return '<button type="button" data-ex="filtro" data-f="' + f[0] + '" aria-pressed="' + (f[0] === estado.filtro) + '">' + f[1] + "</button>"; }).join("") + "</div>";
    return '<section class="ex-faixa" aria-label="Hoje no céu"><div class="wrap">' + cabeca("Hoje <em>no céu</em>", abas, setas("rolar", "Ver itens anteriores", "Ver mais itens")) + '<div class="ex-quadro">' +
      '<div class="ex-pista" data-parte="pista" tabindex="0" role="region" aria-label="Destaques de hoje">' + pista() + "</div></div></div></section>";
  }

  // ---------- quadros ----------
  function quadroFoto() {
    var f = FOTOS[estado.foto], d = C.somaDias(hoje(), -estado.foto);
    return '<article class="ex-quadro ex-foto" id="foto" data-parte="foto"><div class="ex-foto__imagens">' +
      FOTOS.map(function (x, i) { var on = i === estado.foto; return '<img src="img/' + x.arq + '.webp" alt="' + (on ? x.alt : "") + '" class="' + (on ? "ativa" : "") + '"' + (i ? ' loading="lazy"' : "") + ">"; }).join("") + "</div>" +
      rotulo("foto", "Foto do dia (exemplo)", setas("foto", "Foto anterior", "Próxima foto")) +
      '<div class="ex-foto__texto" aria-live="polite"><h2>' + f.titulo + "</h2><p>" + f.texto + '</p></div><div class="ex-foto__pe"><span>' + data(d, { day: "numeric", month: "long", year: "numeric" }) +
      '</span><button type="button" class="ex-ler" data-ex="abrir-foto">Ver a foto <span aria-hidden="true">→</span></button></div></article>';
  }
  function quadroLua() {
    var l = C.lua(hoje());
    return '<article class="ex-quadro ex-lado" id="lua">' + rotulo("lua", "Lua de hoje") + '<div class="ex-lado__texto"><h2>' + l.nome + "</h2><p>" + pct(l) + " iluminada. " + l.dica +
      '.</p><button type="button" class="ex-ler" data-ex="ir" data-alvo="calendario">Ver o mês <span aria-hidden="true">→</span></button></div><div class="ex-lado__lua">' + luaFoto(hoje()) + "</div></article>";
  }
  function quando(i) { return i === 0 ? "Astronauta do dia" : i === 1 ? "Astronauta de ontem" : "Dia " + data(C.somaDias(hoje(), -i), { day: "numeric", month: "short" }); }
  function quadroAstro() {
    var a = Astronautas.doDia(estado.astro);
    return '<article class="ex-quadro ex-alto" id="astronautas" data-parte="astro">' + rotulo("astro", quando(estado.astro), setas("astro", "Astronauta do dia anterior", "Astronauta do dia seguinte")) +
      '<div class="ex-alto__imagem ex-retrato"><span aria-hidden="true">' + a.nome[0] + '</span><img src="' + a.foto + '" alt="Retrato de ' + a.nome + '"></div>' +
      '<div class="ex-alto__texto"><h2>' + a.nome + '</h2><p>Todo dia, uma mulher da exploração espacial.</p><a class="ex-ler" href="' + a.busca + '" target="_blank" rel="noopener noreferrer">Conhecer a história <span aria-hidden="true">→</span></a>' +
      '<p class="ex-nota"><a href="' + a.credito + '" target="_blank" rel="noopener noreferrer">Foto: Wikimedia Commons</a></p></div></article>';
  }
  function quadroLocal() {
    var k = estado.destino, n = C.nota(k, hoje()), dias = ["D", "S", "T", "Q", "Q", "S", "S"], barras = "";
    for (var i = 0; i < 7; i++) {
      var d = C.somaDias(hoje(), i), v = C.nota(k, d);
      barras += '<span title="' + data(d) + ": " + C.fmt(v) + '"><i class="ponto-' + C.nivel(v) + '" style="height:' + Math.max(8, v * 10) + "%;--i:" + i + '"></i>' + dias[d.getDay()] + "</span>";
    }
    return '<article class="ex-quadro ex-alto" id="local" data-parte="local">' + rotulo("nuvem", "Céu local") + '<div class="ex-alto__imagem"><img src="img/' + FOTO_DESTINO[k] + '.webp" alt=""></div><div class="ex-alto__texto"><h2>Nota ' + C.fmt(n) + " em " + pequeno(k) + "</h2><p>" + C.FRASE[C.nivel(n)] +
      '.</p><div class="ex-barras" role="img" aria-label="Notas das próximas sete noites (dados de exemplo)">' + barras + '</div><div class="ex-trocas" role="group" aria-label="Escolher destino">' +
      destinos().map(function (x) { return '<button type="button" data-ex="destino" data-k="' + x + '" aria-pressed="' + (x === k) + '">' + pequeno(x) + "</button>"; }).join("") +
      '</div><a class="ex-ler" href="#/explorar/local">Ver hora a hora <span aria-hidden="true">→</span></a></div></article>';
  }
  function respostaEspecial() {
    if (!estado.especial) return "<p>Como estava a Lua no dia que importa para você? Escolha a partir de 1995.</p>";
    var d = C.deIso(estado.especial), l = C.lua(d);
    return "<p><b>" + data(d, { day: "numeric", month: "long", year: "numeric" }) + "</b><br>Nessa noite: " + l.nome.toLowerCase() + ", " + pct(l) + " iluminada.</p>";
  }
  function quadroEspecial() {
    return '<article class="ex-quadro ex-lado" id="especial"><img class="ex-lado__fundo" src="img/via-lactea-parque.webp" alt="" loading="lazy">' + rotulo("data", "Data especial") +
      '<div class="ex-lado__texto"><h2>A Lua do seu dia</h2><div aria-live="polite" data-parte="especial">' + respostaEspecial() + '</div><form data-form="especial"><label class="sr" for="f-especial">Data</label><input id="f-especial" name="data" type="date" min="1995-06-16" max="' + C.iso(hoje()) +
      '" required><button class="ex-botao" type="submit">Ver</button></form></div><div class="ex-lado__lua" data-parte="especial-lua"></div></article>';
  }

  // ---------- calendário ----------
  function calendario() {
    var h = hoje(), base = new Date(h.getFullYear(), h.getMonth() + estado.mes, 1), n = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate(), sel = estado.dia || C.iso(h), cal = "";
    ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].forEach(function (d) { cal += '<span class="ex-cal__cab" aria-hidden="true">' + d + "</span>"; });
    for (var v = 0; v < base.getDay(); v++) cal += "<span></span>";
    for (var i = 1; i <= n; i++) {
      var d = new Date(base.getFullYear(), base.getMonth(), i), iso = C.iso(d), l = C.lua(d);
      cal += '<button type="button" class="ex-dia' + (iso === C.iso(h) ? " hoje" : "") + (l.iluminacao < 0.25 ? " bom" : "") + '" data-ex="dia" data-dia="' + iso + '" aria-pressed="' + (iso === sel) + '" aria-label="' + data(d) + ", " + l.nome + '"><b>' + i + "</b>" + C.luaSvg(d, 24) + "</button>";
    }
    var ds = C.deIso(sel), ls = C.lua(ds), em = Math.round((ds - h) / 864e5);
    var nota = em >= 0 && em < 7 ? "<p>Nota do céu em " + nomeDestino(estado.destino) + ": <b>" + C.fmt(C.nota(estado.destino, ds)) + "</b></p>" : "";
    return '<div id="calendario" data-parte="calendario">' + cabeca("Calendário <em>lunar</em>", '<p class="ex-mes" aria-live="polite">' + maiuscula(data(base, { month: "long", year: "numeric" })) + "</p>", setas("mes", "Mês anterior", "Próximo mês")) +
      '<div class="ex-quadro ex-cal"><div class="ex-cal__grade">' + cal + '</div><div class="ex-cal__lado" aria-live="polite">' + luaFoto(ds) + "<div><h3>" + maiuscula(data(ds, { weekday: "long", day: "numeric", month: "long" })) + "</h3><p>" + ls.nome + ", " + pct(ls) + " iluminada. " + ls.dica + ".</p>" + nota +
      '<p class="ex-nota"><i class="ex-cal__exemplo" aria-hidden="true"></i>Pouca Lua: noites boas para ver a Via Láctea.</p></div></div></div></div>';
  }

  // ---------- mapa dos planetas ----------
  var CX = 372, CY = 208, ACHATA = 0.5, RAIO = { mercurio: 48, venus: 80, terra: 116, marte: 156, jupiter: 228, saturno: 318 };
  function dataMapa() { var d = new Date(); d.setDate(d.getDate() + estado.dias); return d; }
  function ponto(p) { var r = RAIO[p.chave]; return { x: CX + r * Math.cos(p.lon), y: CY - ACHATA * r * Math.sin(p.lon) }; }
  function distancia(chave, d) { var a = Planetas.posicao(chave, d), t = Planetas.posicao("terra", d); return Math.hypot(a.x - t.x, a.y - t.y, a.z - t.z); }
  function desenhoMapa() {
    var ps = Planetas.hoje(dataMapa()), t = ponto(ps.filter(function (p) { return p.chave === "terra"; })[0]), s = "";
    ps.forEach(function (p) { s += '<ellipse class="ex-orbita" cx="' + CX + '" cy="' + CY + '" rx="' + RAIO[p.chave] + '" ry="' + RAIO[p.chave] * ACHATA + '"/>'; });
    semTerra(ps).forEach(function (p) { // linha pontilhada da Terra até cada planeta visível (e até o escolhido)
      var sel = p.chave === estado.planeta; if (!p.visivel && !sel) return;
      var q = ponto(p), mx = (t.x + q.x) / 2, my = Math.max(14, (t.y + q.y) / 2 - Math.hypot(q.x - t.x, q.y - t.y) * 0.28);
      s += '<path class="ex-arco' + (sel ? " ativo" : "") + (p.visivel ? "" : " apagado") + '" d="M' + t.x.toFixed(1) + " " + t.y.toFixed(1) + " Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + q.x.toFixed(1) + " " + q.y.toFixed(1) + '"/>';
    });
    s += '<circle cx="' + CX + '" cy="' + CY + '" r="26" fill="url(#ex-sol)"/><circle cx="' + CX + '" cy="' + CY + '" r="7" fill="#fff3dc"/>';
    ps.forEach(function (p) {
      var q = ponto(p), terra = p.chave === "terra", r = p.tam * 0.7;
      s += '<g class="ex-ponto' + (p.chave === estado.planeta ? " ativo" : "") + (terra ? " terra" : "") + '"' + (terra ? "" : ' data-ex="planeta" data-p="' + p.chave + '"') + ' transform="translate(' + q.x.toFixed(1) + " " + q.y.toFixed(1) + ')"><circle r="22" fill="transparent"/><circle class="ex-aro" r="' + (r + 5) + '"/>' +
        (p.anel ? '<ellipse rx="' + p.tam * 1.5 + '" ry="' + p.tam * 0.45 + '" fill="none" stroke="' + p.cor + '" stroke-width="1.5"/>' : "") + '<circle r="' + r + '" fill="' + p.cor + '"/><text y="' + (p.chave === "mercurio" ? r + 21 : -r - 11) + '">' + (terra ? "Você" : p.nome) + "</text></g>";
    });
    return s;
  }
  function listaMapa() {
    return semTerra(Planetas.hoje(dataMapa())).map(function (p) {
      return '<button type="button" data-ex="planeta" data-p="' + p.chave + '" aria-pressed="' + (p.chave === estado.planeta) + '"><span>' + p.nome + '</span><small class="' + (p.visivel ? "sim" : "") + '">' + (p.visivel ? "Dá para ver" : "Não aparece") + "</small></button>";
    }).join("");
  }
  function fichaMapa() {
    var d = dataMapa(), p = Planetas.hoje(d).filter(function (x) { return x.chave === estado.planeta; })[0], ua = distancia(p.chave, d);
    return "<b>" + p.nome + "</b><span>" + p.quando + ".</span><span>A " + Math.round(ua * 149.6).toLocaleString("pt-BR") + " milhões de km daqui. A luz leva " + Math.round(ua * 8.317) + " minutos para chegar.</span>";
  }
  function rotuloTempo() { return estado.dias === 0 ? "Hoje" : data(dataMapa(), { day: "numeric", month: "short", year: "numeric" }); }

  function expedicoes() {
    return '<section class="ex-exped" id="planetas"><div class="wrap">' + cabeca("Planetas <em>de hoje</em>") +
      '<div class="ex-quadro ex-mapa"><div class="ex-mapa__corpo"><div class="ex-mapa__lista" data-parte="lista" role="group" aria-label="Planetas">' + listaMapa() + "</div>" +
      '<div class="ex-mapa__palco"><svg viewBox="0 0 744 400" role="img" aria-label="Posição dos planetas em volta do Sol"><defs><radialGradient id="ex-sol"><stop offset="0" stop-color="#ffe7c2"/><stop offset=".4" stop-color="#f4a6a0" stop-opacity=".5"/><stop offset="1" stop-color="#f4a6a0" stop-opacity="0"/></radialGradient></defs><g data-parte="mapa">' + desenhoMapa() + "</g></svg></div></div>" +
      '<div class="ex-mapa__pe"><div class="ex-mapa__ficha" data-parte="ficha">' + fichaMapa() + '</div><div class="ex-tempo"><button type="button" class="ex-botao" data-ex="tocar" aria-pressed="false">Passar o tempo</button><div><label for="ex-dias" data-parte="tempo">' + rotuloTempo() + '</label><input id="ex-dias" type="range" min="0" max="730" step="1" value="0"></div><button type="button" class="ex-ler" data-ex="voltar-hoje" style="visibility:hidden">Voltar para hoje</button></div></div></div>' +
      '<p class="ex-nota ex-exped__nota">Posições calculadas com as órbitas publicadas pela NASA/JPL. Tamanhos e distâncias do desenho não estão em escala.</p></div></section>';
  }

  function tela() {
    estado = zerar();
    var visiveis = planetasHoje().filter(function (p) { return p.visivel; }).map(function (p) { return p.chave; });
    estado.planeta = ["jupiter", "saturno", "marte", "venus", "mercurio"].filter(function (k) { return visiveis.indexOf(k) >= 0; })[0] || "jupiter";
    return '<div class="ex" data-explorar><section class="ex-topo" data-planeta-3d><div class="wrap"><div class="ex-topo__texto"><h1 class="titulo-gigante">Olhe mais longe. <em>Descubra o céu</em></h1><p>O que dá para ver hoje na Chapada, e a astronauta do dia para inspirar.</p><button type="button" class="ex-botao ex-botao--grande" data-ex="ir" data-alvo="quadros">Explorar agora <span aria-hidden="true">→</span></button>' + escolhaPlaneta() + "</div></div></section>" +
      faixa() + '<section class="ex-quadros" id="quadros" aria-label="Ferramentas do céu"><div class="wrap"><div class="ex-grade">' + quadroFoto() + quadroLua() + quadroAstro() + quadroLocal() + quadroEspecial() + "</div></div></section>" +
      '<section class="ex-calendario" aria-label="Calendário lunar"><div class="wrap">' + calendario() + "</div></section>" + expedicoes() + "</div>";
  }

  // ---------- atualizações ----------
  // Troca um pedaço da tela e devolve o foco para o mesmo botão (importante para quem usa teclado).
  function parte(nome, html, dentro) {
    var el = $('[data-parte="' + nome + '"]'); if (!el) return;
    var f = document.activeElement, seletor = null;
    if (f && el.contains(f) && f.dataset.ex) seletor = '[data-ex="' + f.dataset.ex + '"]' + ["d", "p", "k", "i", "dia"].map(function (k) { return f.dataset[k] != null ? "[data-" + k + '="' + f.dataset[k] + '"]' : ""; }).join("");
    if (dentro) el.innerHTML = html;
    else { var d = document.createElement("div"); d.innerHTML = html; var novo = d.firstChild; novo.classList.add("trocou"); el.replaceWith(novo); el = novo; }
    var b = seletor && el.querySelector(seletor); if (b) b.focus({ preventScroll: true });
  }
  function atualizarMapa() { parte("lista", listaMapa(), true); parte("mapa", desenhoMapa(), true); parte("ficha", fichaMapa(), true); parte("tempo", rotuloTempo(), true); $('[data-ex="voltar-hoje"]').style.visibility = estado.dias ? "" : "hidden"; }
  function escolherPlaneta(p) { estado.planeta = p; parte("escolha", escolhaPlaneta()); atualizarMapa(); Planeta3D.trocar(p); }
  function escolherDestino(k) { estado.destino = k; parte("local", quadroLocal()); }
  function escolherAstro(i) { // não passa de hoje: a de amanhã é surpresa
    estado.astro = Math.max(0, i); parte("astro", quadroAstro()); setaAstro();
  }
  function setaAstro() { $('[data-ex="astro"][data-d="1"]').disabled = estado.astro === 0; }
  function escolherDia(iso) {
    var d = C.deIso(iso), h = hoje(); estado.dia = iso;
    estado.mes = (d.getFullYear() - h.getFullYear()) * 12 + d.getMonth() - h.getMonth();
    parte("calendario", calendario());
  }
  function trocarFoto(i) {
    estado.foto = (i + FOTOS.length) % FOTOS.length;
    var el = $('[data-parte="foto"]'), d = document.createElement("div"); d.innerHTML = quadroFoto();
    // as imagens ficam na página para uma se dissolver na outra; só o texto é trocado
    Array.prototype.forEach.call(el.querySelectorAll(".ex-foto__imagens img"), function (im, k) { var on = k === estado.foto; im.loading = "eager"; im.classList.toggle("ativa", on); im.alt = on ? FOTOS[k].alt : ""; });
    [".ex-foto__texto", ".ex-foto__pe"].forEach(function (s) { var n = d.querySelector(s); n.classList.add("trocou"); el.querySelector(s).replaceWith(n); });
  }
  function abrirFoto() {
    var f = FOTOS[estado.foto], j = $("#janela");
    j.classList.add("janela-foto");
    j.innerHTML = '<img src="img/' + f.arq + '.webp" alt="' + f.alt + '"><div><h2>' + f.titulo + "</h2><p>" + f.texto + '</p><p class="small muted">Foto: ' + f.credito + '. No sistema real, aqui entra a foto do dia da NASA (APOD), buscada pelo backend.</p><button type="button" class="btn" data-ex="fechar">Fechar</button></div>';
    j.addEventListener("close", function () { j.classList.remove("janela-foto"); j.innerHTML = ""; }, { once: true });
    j.showModal();
  }
  function ir(d) {
    if (d.p) escolherPlaneta(d.p);
    if (d.k) escolherDestino(d.k);
    if (d.dia) escolherDia(d.dia);
    if (d.i) escolherAstro(Number(d.i));
    var alvo = document.getElementById(d.alvo); if (!alvo) return;
    alvo.scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "start" });
    if (d.alvo !== "quadros") { alvo.classList.remove("chamou"); void alvo.offsetWidth; alvo.classList.add("chamou"); }
  }
  function tocar(liga) { // o tempo passa sozinho no mapa: 45 dias por segundo
    tocando = liga;
    var b = $('[data-ex="tocar"]'); b.textContent = liga ? "Pausar" : "Passar o tempo"; b.setAttribute("aria-pressed", String(liga));
    if (!liga) return;
    var antes = performance.now(), acumulado = estado.dias;
    requestAnimationFrame(function passo(t) {
      if (!tocando || !b.isConnected) return;
      acumulado = (acumulado + Math.min(0.1, Math.max(0, (t - antes) / 1000)) * 45) % 730; antes = t;
      if (Math.floor(acumulado) !== estado.dias) { estado.dias = Math.floor(acumulado); $("#ex-dias").value = estado.dias; atualizarMapa(); }
      requestAnimationFrame(passo);
    });
  }
  function setasDaFaixa() { // apaga a seta quando não há mais para onde ir
    var p = $(".ex-pista"), s = $$('[data-ex="rolar"]'); if (!p) return;
    s[0].disabled = p.scrollLeft < 4; s[1].disabled = p.scrollLeft + p.clientWidth > p.scrollWidth - 4;
  }

  // ---------- eventos ----------
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ex]"); if (!b) return;
    var d = b.dataset, a = d.ex;
    if (a === "ir") ir(d);
    else if (a === "planeta") escolherPlaneta(d.p);
    else if (a === "filtro") {
      estado.filtro = d.f;
      $$('[data-ex="filtro"]').forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      parte("pista", pista(), true); $(".ex-pista").scrollLeft = 0; setasDaFaixa();
    } else if (a === "rolar") {
      var p = $(".ex-pista"), larg = p.firstElementChild.offsetWidth;
      p.scrollBy({ left: Number(d.d) * Math.max(1, Math.floor(p.clientWidth / larg)) * larg, behavior: calmo ? "auto" : "smooth" });
    } else if (a === "foto") trocarFoto(estado.foto + Number(d.d));
    else if (a === "abrir-foto") abrirFoto();
    else if (a === "fechar") $("#janela").close();
    else if (a === "astro") escolherAstro(estado.astro - Number(d.d));
    else if (a === "destino") escolherDestino(d.k);
    else if (a === "mes") { estado.mes += Number(d.d); parte("calendario", calendario()); }
    else if (a === "dia") escolherDia(d.dia);
    else if (a === "tocar") tocar(!tocando);
    else if (a === "voltar-hoje") { tocar(false); estado.dias = 0; $("#ex-dias").value = 0; atualizarMapa(); }
  });
  document.addEventListener("input", function (e) {
    if (e.target.id === "ex-dias") { tocar(false); estado.dias = Number(e.target.value); atualizarMapa(); }
  });
  document.addEventListener("pointermove", function (e) { // a borda do quadro acende perto do mouse
    var q = e.pointerType === "mouse" && e.target.closest && e.target.closest(".ex-quadro"); if (!q) return;
    var r = q.getBoundingClientRect();
    q.style.setProperty("--mx", Math.round(e.clientX - r.left) + "px"); q.style.setProperty("--my", Math.round(e.clientY - r.top) + "px");
  }, { passive: true });
  addEventListener("resize", setasDaFaixa);

  // Chamado pelo roteador depois de desenhar qualquer tela.
  function ativar() {
    relogios.forEach(clearInterval); relogios = []; tocando = false;
    var raiz = $("[data-explorar]");
    document.body.classList.toggle("pag-explorar", !!raiz);
    if (!raiz) return;
    // O planeta é pesado para desenhar: a página entra primeiro e ele surge em seguida.
    var topo = $("[data-planeta-3d]");
    setTimeout(function () { if (topo.isConnected) Planeta3D.montar(topo, estado.planeta); }, calmo ? 0 : 700);
    $(".ex-pista").addEventListener("scroll", setasDaFaixa, { passive: true }); setasDaFaixa(); setaAstro();
    relogios.push(setInterval(function () {
      var r = $("[data-relogio]"), c = contagem(); if (!r) return;
      r.textContent = c.titulo; $("[data-relogio-texto]").textContent = c.texto;
    }, 1000));
  }

  window.Explorar = {
    tela: tela,
    ativar: ativar,
    especial: function (iso) { estado.especial = iso; parte("especial", respostaEspecial(), true); parte("especial-lua", luaFoto(C.deIso(iso)), true); }
  };
})();
