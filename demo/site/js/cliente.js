/*
 * Sistema do cliente (#/cliente): menu próprio e páginas Início, Minhas viagens, Reservar, Avisos e Meus dados.
 * Início e viagem: foto à esquerda e blocos à direita. As outras páginas têm uma foto de capa no alto.
 * A página de cada viagem fica em viagem.js. As regras continuam em regras.js e os envios em app.js.
 * Cliques usam data-cl; cada um redesenha só o seu pedaço (data-cl-parte).
 */
(function () {
  var C = window.Ceu, R = window.Regras;
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var d = null, pagina = "";
  var ui = { viagem: null, lista: "proximas", mes: 0, noites: "ceu", dia: null };
  var FOTO = { observacao: "grupo-estrelas", astrofoto: "tripe-via-lactea", familia: "ceu-sao-jorge" };

  var ICONES = {
    viagens: '<path d="M4 8.500h16V19H4zM9 8.500V5.500h6v3M4 13h16"/>',
    passeios: '<circle cx="12" cy="12" r="8.500"/><path d="m15.500 8.500-2 5-5 2 2-5Z"/>',
    ceu: '<path d="M7 18a4 4 0 0 1 .4-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17.500 18Z"/>',
    lua: '<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5 7.500 7.500 0 1 0 19 14.500Z"/>',
    zap: '<path d="M3 21l1.600-4.800A8.500 8.500 0 1 1 7.800 19.400Z"/>',
    sair: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    data: '<path d="M5 6h14v14H5zM5 10.500h14M9 3.500v4M15 3.500v4"/>',
    lugar: '<path d="M12 21s6.500-6 6.500-11a6.500 6.500 0 0 0-13 0c0 5 6.500 11 6.500 11Z"/><circle cx="12" cy="10" r="2.300"/>',
    pessoas: '<circle cx="9" cy="9" r="3"/><path d="M3.500 19c.3-3.200 2.500-5 5.500-5s5.200 1.800 5.500 5M15.500 6.500a2.700 2.700 0 0 1 0 5.200M17 14.500c2 .5 3.200 2 3.500 4.500"/>',
    mala: '<path d="M7 8h10l1.500 12h-13ZM9 8V6.500a3 3 0 0 1 6 0V8M9 13h6"/>',
    inicio: '<path d="m4 11 8-7 8 7M6 9.500V20h12V9.500M10 20v-6h4v6"/>',
    reservar: '<circle cx="12" cy="12" r="8.500"/><path d="M12 8v8M8 12h8"/>',
    avisos: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15ZM10 20.500h4"/>',
    dados: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20c.4-4 3.200-6 7-6s6.600 2 7 6"/>',
    site: '<path d="M10 6 4 12l6 6M4 12h16"/>',
    certo: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    recibo: '<path d="M6 3.500h12v17l-3-2-3 2-3-2-3 2ZM9 8.500h6M9 12.500h6"/>',
    relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>'
  };
  function icone(n) { return '<svg class="cl-icone" viewBox="0 0 24 24" aria-hidden="true">' + ICONES[n] + "</svg>"; }

  // ---------- dados ----------
  function sessao(r) { return R.achar(d.E.sessoes, r.sessaoId); }
  function passeio(id) { return R.achar(d.E.passeios, id); }
  function nota(s) { return C.nota(s.destino, C.deIso(s.data)); }
  function parte(iso, o) { return C.deIso(iso).toLocaleDateString("pt-BR", o).replace(".", ""); }
  function curta(iso) { return parte(iso, { weekday: "short" }) + ", " + C.deIso(iso).getDate() + " " + parte(iso, { month: "short" }); }
  function hora(h) { var p = h.split(":"); return Number(p[0]) + "h" + (p[1] === "00" ? "" : p[1]); }
  function pessoas(n) { return n + (n === 1 ? " pessoa" : " pessoas"); }
  function pedeResposta(r) { return r.status === "aguardando_cliente" || r.status === "escolher_data"; }
  function minhas() { return d.E.reservas.filter(function (r) { return r.clienteId === d.u.id; }); }
  function porData(a, b) { a = sessao(a); b = sessao(b); return a.data + a.hora < b.data + b.hora ? -1 : 1; }
  function proximas() { // pedidos de resposta primeiro
    return minhas().filter(function (r) { return pedeResposta(r) || (r.status === "confirmada" && d.futura(sessao(r))); })
      .sort(function (a, b) { return pedeResposta(b) - pedeResposta(a) || porData(a, b); });
  }
  function historico() { var p = proximas(); return minhas().filter(function (r) { return p.indexOf(r) < 0; }).sort(porData).reverse(); }
  function livresParaMim() { // saídas futuras com vaga em que a pessoa ainda não está
    var ja = minhas().filter(R.ativa).map(function (r) { return r.sessaoId; });
    return d.E.sessoes.filter(function (s) { return s.status === "aberta" && d.futura(s) && R.vagasLivres(d.E, s) > 0 && ja.indexOf(s.id) < 0; });
  }
  function contagem(s) {
    var n = Math.round((C.deIso(s.data) - C.dia(new Date())) / 864e5);
    return n === 0 ? "É hoje" : n === 1 ? "É amanhã" : "Faltam " + n + " dias";
  }
  function situacao(r) { return '<span class="status status--' + d.statusDe(r) + '">' + d.STATUS[d.statusDe(r)] + "</span>"; }
  function notaHtml(s) { var n = nota(s), lv = C.nivel(n); return '<span class="cl-nota chip--' + lv + '"><i class="ponto-' + lv + '" aria-hidden="true"></i><b>' + C.fmt(n) + "</b>" + C.PALAVRA[lv] + "</span>"; }

  function guiaDe(s) { var g = R.achar(d.E.usuarios, s.guiaId || passeio(s.passeioId).guiaId); return g && { id: g.id, nome: g.nome, perfil: Inicio.perfis[g.id] }; }
  function rosto(g, tam) { return g.perfil ? '<img class="sis-rosto" src="img/mini/' + g.perfil.rosto + '.webp" alt="" width="' + tam + '" height="' + tam + '">' : '<span class="sis-rosto sis-rosto--letra" aria-hidden="true">' + d.esc(g.nome.charAt(0)) + "</span>"; }
  function itensMala(p) { return p.leva.split(/, | e /).map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }); }
  function linkViagem(r) { return "#/cliente/viagem/" + r.id; }
  function semIso(t) { return t.replace(/(\d{4})-(\d\d)-(\d\d)/g, "$3/$2"); }

  // O que falta fazer em cada viagem marcada. É calculado na hora, então nunca fica desatualizado.
  function pendencias(r) {
    var s = sessao(r), p = passeio(s.passeioId), quando = "para " + curta(s.data), l = [];
    if (r.status === "escolher_data") return [{ urgente: true, t: "Escolher uma nova data", s: p.nome + ": a noite anterior foi cancelada", r: r }];
    if (r.status === "aguardando_cliente") return [{ urgente: true, t: "Confirmar a nova data", s: p.nome + ", " + curta(s.data), r: r }];
    if (!r.viajantes) l.push({ t: r.pessoas > 1 ? "Dizer quem vai com você" : "Confirmar o nome de quem vai", s: quando.charAt(0).toUpperCase() + quando.slice(1), r: r, alvo: "quem" });
    var feitos = Object.keys(r.mala || {}).filter(function (k) { return r.mala[k]; }).length, itens = itensMala(p).length;
    if (feitos < itens) l.push({ t: "Separar o que levar", s: feitos + " de " + itens + " itens, " + quando, r: r, alvo: "levar" });
    return l;
  }
  function todasPendencias() {
    var l = proximas().reduce(function (a, r) { return a.concat(pendencias(r)); }, []);
    if (!d.u.emergencia) l.push({ t: "Informar um contato de emergência", s: "Vale para todas as suas viagens", href: "#/cliente/dados" });
    return l;
  }
  function vigias() { return (d.E.vigias || []).filter(function (v) { return v.usuarioId === d.u.id; }); }
  function reservaEm(sid) { return minhas().filter(function (r) { return r.sessaoId === sid && R.ativa(r); })[0] || null; }
  function atividade() {
    return minhas().reduce(function (a, r) { return a.concat(r.historico.map(function (h) { return { em: h.em, t: semIso(h.texto), s: sessao(r), href: linkViagem(r) }; })); }, [])
      .concat(vigias().filter(function (v) { return v.avisadaEm; }).map(function (v) { var s = R.achar(d.E.sessoes, v.sessaoId), r = reservaEm(s.id); return { em: v.avisadaEm, t: "O céu melhorou: nota de " + C.fmt(v.notaAntes) + " para " + C.fmt(v.notaNova), s: s, href: r ? linkViagem(r) : "#/cliente/reservar/" + s.id }; }))
      .sort(function (a, b) { return a.em < b.em ? 1 : -1; });
  }
  function novos() { var visto = d.u.avisosVistos || ""; return atividade().filter(function (a) { return a.em > visto; }).length; }

  // ---------- menu do sistema ----------
  function lateral() {
    var n = novos(), itens = [["", "inicio", "Início"], ["viagens", "viagens", "Viagens"], ["reservar", "reservar", "Reservar"], ["avisos", "avisos", "Avisos"], ["dados", "dados", "Conta", "Conta: meus dados"]];
    var atual = pagina === "viagem" ? "viagens" : pagina;
    return '<a class="sis-marca" href="#/cliente" aria-label="Trilha Celeste, área do cliente"><svg aria-hidden="true"><use href="#simbolo"/></svg><span>Trilha Celeste</span></a>' +
      '<nav class="sis-menu" aria-label="Área do cliente">' + itens.map(function (i) {
        var nome = i[3] || i[2];
        return '<a href="#/cliente' + (i[0] ? "/" + i[0] : "") + '"' + (i[0] === atual ? ' aria-current="page"' : "") + ' aria-label="' + nome + (i[0] === "avisos" && n ? ", " + n + (n === 1 ? " novo" : " novos") : "") + '">' + icone(i[1]) + "<span>" + i[2] + "</span>" + (i[0] === "avisos" && n ? "<b>" + n + "</b>" : "") + "</a>";
      }).join("") + "</nav>" +
      '<div class="sis-pe"><button type="button" data-acao="zap-agencia" aria-label="Ajuda: falar com a agência">' + icone("zap") + '<span>Ajuda</span></button><a href="#/" aria-label="Site: voltar ao site">' + icone("site") + '<span>Site</span></a><button type="button" data-acao="sair" aria-label="Sair da conta">' + icone("sair") + "<span>Sair</span></button></div>";
  }

  // ---------- a foto da esquerda ----------
  function fotoHtml(arq, topo, pe) { return '<img class="sis-foto__img" src="img/' + arq + '.webp" alt=""><div class="sis-foto__topo">' + topo + '</div><div class="sis-foto__pe">' + (pe || "") + "</div>"; }
  function marcaGuia(s) { var g = guiaDe(s); return g ? '<button class="sis-guia" type="button" data-perfil="' + g.id + '" aria-label="Guia ' + d.esc(g.nome) + ': ver perfil">' + rosto(g, 40) + "<span>Com <b>" + d.esc(g.nome) + "</b></span></button>" : ""; }
  function fatos(l) { return '<ul class="cl-dados">' + l.filter(Boolean).map(function (x) { return "<li>" + icone(x[0]) + "<span>" + x[1] + "</span></li>"; }).join("") + "</ul>"; }
  function fatosDe(s, n, semCeu, total) { // o essencial de uma noite, igual em todas as telas
    var p = passeio(s.passeioId), f = Passeios.ficha(p.id) || {};
    return [["data", "<b>" + curta(s.data) + "</b>, às " + hora(s.hora)], ["lugar", f.encontro || d.esc(d.destinos[s.destino].nome)], n ? ["pessoas", "<b>" + pessoas(n) + "</b>, " + d.reais(total == null ? p.preco * n : total) + " no dia"] : ["relogio", "Duração de " + p.duracao], d.futura(s) && !semCeu ? ["ceu", notaHtml(s)] : null];
  }
  function escolhida() {
    var r = minhas().filter(function (x) { return x.id === ui.viagem && !(x.status === "cancelada" && ui.lista === "proximas"); })[0] || proximas()[0] || null;
    ui.viagem = r && r.id;
    return r;
  }
  function foto() {
    var r = escolhida();
    if (!r) return fotoHtml("ceu-parque", '<h2>Sua ' + (minhas().length ? "próxima" : "primeira") + ' <em>noite de estrelas</em></h2><p>Ela ainda não está marcada. Você reserva agora e paga só no dia.</p><a class="btn btn--pri" href="#/cliente/reservar">Escolher uma noite</a>');
    var s = sessao(r), p = passeio(s.passeioId), espera = pedeResposta(r), viva = r.status === "confirmada" && d.futura(s);
    return fotoHtml(FOTO[p.id] || "ceu-parque", '<div class="sis-marcas">' + (viva ? '<b class="sis-conta-dias">' + contagem(s) + "</b>" : situacao(r)) + marcaGuia(s) + "</div><h2>" + d.esc(p.nome) + "</h2><p><em>" + d.esc(d.destinos[s.destino].nome) + "</em></p>",
      (r.status === "escolher_data" ? "<p>A noite marcada foi cancelada pela agência. Escolha outra data para manter a sua vaga.</p>" : fatos(fatosDe(s, r.pessoas, viva, R.valor(d.E, r)))) +
      '<div class="acoes"><a class="btn btn--pri" href="' + linkViagem(r) + '">' + (espera ? "Responder agora" : "Ver a viagem") + "</a>" + (viva ? '<button class="btn" type="button" data-cl="comprovante" data-id="' + r.id + '">Comprovante</button>' : "") + "</div>");
  }

  // ---------- céu: vale a pena ir? ----------
  var VEREDITO = { bom: "Boa noite para observar", medio: "Dá para observar, com ressalvas", ruim: "Noite ruim para observar" };
  function motivoCeu(s) { // explica a nota: nuvens nas horas do passeio e brilho da Lua
    var data = C.deIso(s.data), ini = Math.max(0, Number(s.hora.split(":")[0]) - 18), nv = C.nuvensPorHora(s.destino, data).slice(ini, ini + 4), lua = Math.round(C.lua(data).iluminacao * 100);
    var nuvem = Math.round(nv.reduce(function (a, b) { return a + b; }, 0) / nv.length);
    return (nuvem ? nuvem + "% de nuvens previstas" : "Nenhuma nuvem prevista") + (lua >= 60 ? " e Lua " + lua + "% iluminada, que clareia o céu" : lua <= 25 ? " e céu escuro, quase sem Lua" : "") + ".";
  }
  // Pedido de aviso: o botão vira a confirmação com o e-mail da conta. Só existe em noite ruim.
  function vigiaHtml(s) {
    if (C.nivel(nota(s)) !== "ruim" || !d.futura(s) || s.status !== "aberta") return "";
    var v = R.vigiaDe(d.E, d.u.id, s.id), ativa = v && !v.avisadaEm;
    return '<div class="cl-vigia" data-vigia="' + s.id + '">' + (ativa ? '<p role="status">' + icone("certo") + "<span>Avisaremos em <b>" + d.esc(d.u.email) + '</b> se melhorar.</span></p><button type="button" class="ac-link" data-cl="vigiar" data-id="' + s.id + '">Não avisar mais</button><button type="button" class="ac-link cl-vigia__demo" data-acao="simular-melhora" data-id="' + s.id + '">Demonstração: simular melhora</button>'
      : '<button type="button" class="btn" data-cl="vigiar" data-id="' + s.id + '">' + icone("avisos") + "Avisar por e-mail se melhorar</button>") + "</div>";
  }
  function deOlho() { // noites sem reserva que a pessoa pediu para acompanhar
    var html = vigias().map(function (v) { return { v: v, s: R.achar(d.E.sessoes, v.sessaoId) }; }).filter(function (x) { return d.futura(x.s) && x.s.status === "aberta" && !reservaEm(x.s.id); }).map(function (x) {
      var s = x.s, n = nota(s), lv = C.nivel(n), abriu = x.v.avisadaEm && lv !== "ruim", livres = R.vagasLivres(d.E, s);
      if (x.v.avisadaEm && !abriu) return "";
      return '<section class="cl-ceu cl-ceu--' + (abriu ? "bom" : lv) + '"><span class="cl-ceu__nota" style="--n:' + n * 10 + '%" role="img" aria-label="Nota do céu: ' + C.fmt(n) + ' de 10"><b>' + C.fmt(n) + '</b></span><div class="cl-ceu__texto"><small>' + d.esc(passeio(s.passeioId).nome) + ", " + curta(s.data) + "</small><h2>" + (abriu ? "O céu melhorou!" : "De olho nesta noite") + "</h2><p>" +
        (abriu ? "A nota subiu de " + C.fmt(x.v.notaAntes) + " para " + C.fmt(n) + ". " + (livres ? livres === 1 ? "Resta 1 vaga." : "Restam " + livres + " vagas." : "As vagas acabaram.") : "Por enquanto: " + motivoCeu(s)) + "</p>" + vigiaHtml(s) + '</div><div class="acoes">' +
        (abriu ? (livres ? '<a class="btn btn--pri" href="#/cliente/reservar/' + s.id + '">Reservar esta noite</a>' : "") + '<button class="btn" type="button" data-cl="ver-email" data-id="' + x.v.mensagemId + '">Ver o e-mail</button>' : "") + "</div></section>";
    }).join("");
    return html && '<div class="cl-ceus">' + html + "</div>";
  }
  function janelaEmail(id) { // prévia do e-mail que o sistema mandaria
    var m = R.achar(d.E.mensagens, id), j = document.getElementById("janela");
    if (!m) return;
    j.innerHTML = '<div class="vg-comprovante"><p class="muted small">E-mail enviado (demonstração)</p><h2 id="cl-em-t">' + d.esc(m.assunto) + '</h2><dl class="sis-linhas"><div><dt>Para</dt><dd>' + d.esc(m.para) + "</dd></div><div><dt>Enviado</dt><dd>" + d.fmtHora(m.em) + "</dd></div></dl><p>" + d.esc(m.texto) + '</p><div class="acoes"><button class="btn" type="button" data-vg="fechar">Fechar</button></div></div>';
    j.setAttribute("aria-labelledby", "cl-em-t");
    j.showModal();
    if (window.Movimento) Movimento.abrirJanela(j);
  }
  function avisoCeu(r, onde) {
    var s = sessao(r);
    if (r.status !== "confirmada" || !d.futura(s)) return "";
    var n = nota(s), lv = C.nivel(n), prazo = R.horasAte(s, new Date()) >= R.PRAZO_CANCELAMENTO_H;
    var dica = lv === "ruim" ? "Você pode cancelar sem custo até a hora do passeio." : lv === "medio" ? "Dá para ver as estrelas mais fortes e os planetas." : "Pode se animar!";
    var ver = onde === "viagem" ? '<button class="btn" type="button" data-vg="aba" data-valor="ceu">Ver previsão</button>' : '<a class="btn" href="' + linkViagem(r) + '" data-cl="alvo" data-alvo="ceu">Ver previsão</a>';
    return '<section class="cl-ceu cl-ceu--' + lv + '"><span class="cl-ceu__nota" style="--n:' + n * 10 + '%" role="img" aria-label="Nota do céu: ' + C.fmt(n) + ' de 10"><b>' + C.fmt(n) + '</b></span><div class="cl-ceu__texto"><small>' + (onde === "avisos" ? d.esc(passeio(s.passeioId).nome) + ", " : "Céu de ") + curta(s.data) + "</small><h2>" + VEREDITO[lv] + "</h2><p>" + motivoCeu(s) + " " + dica + "</p>" + vigiaHtml(s) + '</div><div class="acoes">' + ver +
      (lv === "ruim" || (lv === "medio" && prazo) ? '<button class="btn btn--perigo" type="button" data-cl="cancelar-ceu" data-id="' + r.id + '">Cancelar pelo céu</button>' : "") + "</div></section>";
  }
  function ceuDaEscolhida() { var r = escolhida(); return r ? avisoCeu(r, "inicio") : ""; }
  function janelaCancelar(id) {
    var r = minhas().filter(function (x) { return x.id === id; })[0], j = document.getElementById("janela");
    if (!r) return;
    var s = sessao(r), p = passeio(s.passeioId);
    j.innerHTML = '<div class="vg-comprovante"><h2 id="cl-canc-t">Cancelar por causa do céu?</h2><dl class="sis-linhas"><div><dt>Passeio</dt><dd>' + d.esc(p.nome) + "</dd></div><div><dt>Data</dt><dd>" + d.fmtData(s.data, true) + ", às " + hora(s.hora) + "</dd></div><div><dt>Previsão</dt><dd>" + notaHtml(s) + '</dd></div></dl><p>Nada foi cobrado, e sua vaga volta para a agenda. A previsão ainda pode mudar até o dia.</p>' + (C.nivel(nota(s)) === "ruim" ? '<label class="cl-pedir"><input type="checkbox" name="vigiar"><span>Avisar em <b>' + d.esc(d.u.email) + "</b> se o céu dessa noite melhorar</span></label>" : "") + '<div class="acoes"><button class="btn btn--perigo" type="button" data-acao="cancelar-reserva" data-motivo="ceu" data-id="' + r.id + '">Sim, cancelar passeio</button><button class="btn" type="button" data-vg="fechar">Manter passeio</button></div></div>';
    j.setAttribute("aria-labelledby", "cl-canc-t");
    j.showModal();
    if (window.Movimento) Movimento.abrirJanela(j);
  }

  // ---------- Início ----------
  function abasLista(comNumero) {
    return '<div class="cl-abas" role="group" aria-label="Mostrar viagens">' + [["proximas", "Próximas", proximas().length], ["historico", "Histórico", historico().length]].map(function (a) { return '<button type="button" data-cl="lista" data-valor="' + a[0] + '" aria-pressed="' + (ui.lista === a[0]) + '">' + a[1] + (comNumero ? " (" + a[2] + ")" : "") + "</button>"; }).join("") + "</div>";
  }
  function lista() {
    var l = ui.lista === "proximas" ? proximas() : historico(), atual = escolhida();
    return '<div class="cl-cabeca"><h2>Minhas viagens</h2>' + abasLista() + "</div>" + (l.length ? '<ul class="cl-lista">' + l.map(function (r) {
      var s = sessao(r), p = passeio(s.passeioId), st = d.statusDe(r);
      return '<li><button type="button" data-cl="viagem" data-id="' + r.id + '" aria-pressed="' + (r === atual) + '"><img src="img/mini/' + (FOTO[p.id] || "ceu-parque") + '.webp" alt="" width="60" height="60"><span><b>' + d.esc(p.nome) + "</b><small>" + curta(s.data) + ", " + hora(s.hora) + "</small>" + (st === "confirmada" ? "" : '<small class="cl-st cl-st--' + st + '">' + d.STATUS[st] + "</small>") + "</span></button></li>";
    }).join("") + "</ul>" : '<p class="cl-vazio">' + (ui.lista === "proximas" ? "Nenhuma viagem marcada. Os dias com ponto no calendário têm vaga." : "Suas viagens passadas e canceladas vão aparecer aqui.") + "</p>");
  }
  function fazer() {
    var l = todasPendencias();
    return '<h2>Antes da viagem</h2>' + (l.length ? '<ul class="sis-fazer">' + l.slice(0, 3).map(function (x) {
      return '<li><a href="' + (x.href || linkViagem(x.r)) + '"' + (x.alvo ? ' data-cl="alvo" data-alvo="' + x.alvo + '"' : "") + (x.urgente ? ' class="urgente"' : "") + "><i aria-hidden=\"true\"></i><span><b>" + x.t + "</b><small>" + d.esc(x.s) + '</small></span><span aria-hidden="true">→</span></a></li>';
    }).join("") + "</ul>" : '<p class="sis-ok">' + icone("certo") + "Tudo pronto. Agora é só esperar a noite.</p>");
  }
  function linhaViagem(r) {
    var s = sessao(r), p = passeio(s.passeioId), g = guiaDe(s);
    return '<li><a class="sis-viagem" href="' + linkViagem(r) + '"><img src="img/mini/' + (FOTO[p.id] || "ceu-parque") + '.webp" alt="" width="72" height="72" loading="lazy"><span class="sis-viagem__que"><b>' + d.esc(p.nome) + "</b><small>" + d.esc(d.destinos[s.destino].nome) + "</small></span>" +
      '<span class="sis-viagem__info"><small>Data</small>' + curta(s.data) + ", " + hora(s.hora) + '</span><span class="sis-viagem__info"' + (g ? ' data-perfil="' + g.id + '"' : "") + '><small>Guia</small>' + (g ? d.esc(g.nome) : "A definir") + '</span><span class="sis-viagem__info"><small>' + pessoas(r.pessoas) + "</small>" + d.reais(R.valor(d.E, r)) + "</span>" + situacao(r) + "</a></li>";
  }
  function calendario() {
    var h = C.dia(new Date()), base = new Date(h.getFullYear(), h.getMonth() + ui.mes, 1), dias = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate(), html = "";
    var reservas = {}, vagas = {};
    minhas().filter(function (r) { return r.status !== "cancelada" && r.status !== "escolher_data"; }).forEach(function (r) { reservas[sessao(r).data] = r; });
    livresParaMim().forEach(function (s) { (vagas[s.data] = vagas[s.data] || []).push(s); });
    ["D", "S", "T", "Q", "Q", "S", "S"].forEach(function (x) { html += '<span class="cl-cal__cab" aria-hidden="true">' + x + "</span>"; });
    for (var i = 1; i <= dias; i++) {
      var dt = new Date(base.getFullYear(), base.getMonth(), i), iso = C.iso(dt), r = reservas[iso], v = vagas[iso];
      var classe = (r ? d.futura(sessao(r)) ? " minha" : " foi" : "") + (r && pedeResposta(r) ? " pede" : "") + (iso === C.iso(h) ? " hoje" : "");
      var fala = dt.toLocaleDateString("pt-BR", { day: "numeric", month: "long" }) + (r ? ", sua viagem: " + passeio(sessao(r).passeioId).nome : "") + (v ? ", " + v.length + (v.length === 1 ? " saída com vaga" : " saídas com vaga") : "");
      html += '<button type="button" class="cl-dia' + classe + '"' + (i === 1 ? ' style="grid-column-start:' + (dt.getDay() + 1) + '"' : "") + (r || v ? ' data-cl="dia" data-dia="' + iso + '"' + (r ? "" : ' aria-pressed="' + (ui.dia === iso) + '"') : " disabled") + ' aria-label="' + fala + '">' + i +
        (v ? '<i class="ponto-' + C.nivel(Math.max.apply(null, v.map(nota))) + '" aria-hidden="true"></i>' : "") + "</button>";
    }
    var nome = base.toLocaleDateString("pt-BR", { month: "long" });
    return '<div class="cl-cabeca"><h2 aria-live="polite">' + nome.charAt(0).toUpperCase() + nome.slice(1) + " <em>" + base.getFullYear() + '</em></h2><div class="cl-setas"><button type="button" data-cl="mes" data-d="-1" aria-label="Mês anterior"' + (ui.mes <= -1 ? " disabled" : "") + '>←</button><button type="button" data-cl="mes" data-d="1" aria-label="Próximo mês"' + (ui.mes >= 1 ? " disabled" : "") + ">→</button></div></div>" +
      '<div class="cl-cal">' + html + '</div><p class="cl-legenda"><span><i class="cl-legenda__minha"></i>Sua viagem</span><span><i class="ponto-bom"></i><i class="ponto-medio"></i><i class="ponto-ruim"></i>Saída com vaga, pela nota do céu</span></p>';
  }
  function noites() {
    var l = livresParaMim(), limite = C.iso(C.somaDias(C.dia(new Date()), 7)), abas = [["ceu", "Melhor céu"], ["semana", "Esta semana"], ["fds", "Fim de semana"]];
    if (ui.dia) abas.push(["dia", curta(ui.dia)]);
    if (ui.noites === "dia") l = l.filter(function (s) { return s.data === ui.dia; });
    else if (ui.noites === "semana") l = l.filter(function (s) { return s.data <= limite; });
    else if (ui.noites === "fds") l = l.filter(function (s) { return [0, 5, 6].indexOf(C.deIso(s.data).getDay()) >= 0; });
    else l = l.sort(function (a, b) { return nota(b) - nota(a); });
    return '<div class="cl-cabeca"><h2>Reserve outra noite</h2><div class="cl-abas" role="group" aria-label="Novas noites para reservar">' + abas.map(function (a) { return '<button type="button" data-cl="noites" data-valor="' + a[0] + '" aria-pressed="' + (ui.noites === a[0]) + '">' + a[1] + "</button>"; }).join("") + '</div><div class="cl-setas"><button type="button" data-cl="rolar" data-d="-1" aria-label="Noites anteriores">←</button><button type="button" data-cl="rolar" data-d="1" aria-label="Mais noites">→</button></div></div>' +
      (l.length ? '<ul class="cl-fita" data-cl-fita>' + l.slice(0, 8).map(function (s, i) {
        var p = passeio(s.passeioId), fotos = (Passeios.ficha(p.id) || { fotos: ["ceu-parque"] }).fotos.filter(function (a) { return a !== "lua-cheia"; });
        return '<li><a class="cl-noite" href="#/cliente/reservar/' + s.id + '"><img src="img/' + fotos[i % fotos.length] + '.webp" alt="" loading="lazy"><span class="cl-noite__preco">Reservar ' + d.reais(p.preco) + "</span><span class=\"cl-noite__texto\"><b>" + d.esc(p.nome) + "</b><small>" + curta(s.data) + ", " + hora(s.hora) + "</small>" + notaHtml(s) + "</span></a></li>";
      }).join("") + "</ul>" : '<p class="cl-vazio">Nenhuma saída nova com vaga nesse período.</p>');
  }


  function paginaInicio() {
    var n = proximas().length, r = proximas().filter(pedeResposta).length;
    return quadro("inicio", parteHtml("div", "foto", "sis-foto"), '<header class="sis-ola"><span class="cl-avatar" aria-hidden="true">' + d.esc(d.u.nome.charAt(0)) + "</span><div><h1>Olá, " + d.esc(d.u.nome.split(" ")[0]) + "</h1><p>" + (r ? (r === 1 ? "1 viagem espera" : r + " viagens esperam") + " a sua resposta." : n ? "Você tem " + (n === 1 ? "1 viagem marcada." : n + " viagens marcadas.") : "Que tal marcar uma noite?") + '</p></div><a class="btn btn--pri" href="#/cliente/reservar">' + icone("reservar") + "Reservar passeio</a></header>" + parteHtml("div", "ceu", "cl-ceu-parte") + parteHtml("div", "olho", "cl-ceu-parte") +
      '<div class="sis-meio"><div class="sis-coluna">' + parteHtml("div", "lista", "sis-cartao") + '<div class="sis-cartao">' + fazer() + "</div></div>" + parteHtml("div", "calendario", "sis-cartao cl-calendario") + "</div>" + parteHtml("section", "noites", "cl-noites"));
  }

  // ---------- Minhas viagens ----------
  function viagens() {
    var l = ui.lista === "proximas" ? proximas() : historico();
    return abasLista(true) +
      (l.length ? '<ul class="sis-lista">' + l.map(linhaViagem).join("") + "</ul>" : '<div class="vazio"><p>' + (ui.lista === "proximas" ? "Nenhuma viagem marcada." : "Suas viagens passadas e canceladas vão aparecer aqui.") + '</p><a class="btn btn--pri" href="#/cliente/reservar">Reservar passeio</a></div>');
  }

  // ---------- Reservar ----------
  function confirmar(sid, querem) {
    var s = R.achar(d.E.sessoes, sid);
    if (!s) return null;
    var p = passeio(s.passeioId), f = Passeios.ficha(p.id) || {}, l = C.lua(C.deIso(s.data)), livres = d.futura(s) && s.status === "aberta" ? R.vagasLivres(d.E, s) : 0, max = Math.min(R.MAX_PESSOAS, Math.max(1, livres));
    var n0 = Math.min(max, Math.max(1, Math.floor(querem) || 1)), opts = "", ja = minhas().filter(function (r) { return r.sessaoId === sid && R.ativa(r); })[0];
    for (var i = 1; i <= max; i++) opts += '<option value="' + i + '"' + (i === n0 ? " selected" : "") + ">" + pessoas(i) + "</option>";
    var img = '<div class="sis-foto">' + fotoHtml(FOTO[p.id] || "ceu-parque", '<div class="sis-marcas">' + marcaGuia(s) + "</div><h1>" + d.esc(p.nome) + "</h1><p>" + (f.chamada || d.esc(p.resumo)) + "</p>",
      fatos(fatosDe(s).concat([["lua", l.nome]])) + (C.nivel(nota(s)) === "ruim" ? "<p>A previsão está fraca. Se preferir, espere: a gente avisa se o céu abrir.</p>" + vigiaHtml(s) : "")) + "</div>";
    return quadro("foto", img, '<a class="link small" href="#/cliente/reservar">← Outras noites</a>' +
      '<div class="sis-painel sis-confirmar"><h2>Confirmar reserva</h2>' + (ja ? '<p>Você já tem uma reserva nesta noite.</p><a class="btn btn--pri" href="' + linkViagem(ja) + '">Ver a viagem</a>' :
        '<form data-form="reservar" data-sessao="' + s.id + '" novalidate><div class="campo"><label for="f-pessoas">Quantas pessoas</label><select id="f-pessoas" name="pessoas"' + (livres ? "" : " disabled") + ">" + opts + '</select><small class="muted">' + (livres ? (livres === 1 ? "Última vaga" : livres + " vagas nesta noite") : "Sem vagas nesta noite") + '</small></div><dl class="sis-linhas"><div><dt>Valor por pessoa</dt><dd>' + d.reais(p.preco) + "</dd></div><div><dt>Em nome de</dt><dd>" + d.esc(d.u.nome) + '</dd></div><div><dt>Pagamento</dt><dd>No dia, em dinheiro, Pix ou cartão</dd></div></dl><p class="sis-total" data-total>Total: ' + d.reais(p.preco * n0) + ' no local</p><p class="erro" data-erro role="alert" hidden></p><button class="btn btn--pri" type="submit"' + (livres ? "" : " disabled") + ">" + (livres ? "Confirmar reserva" : "Indisponível") + '</button><p class="muted small">Você não paga nada agora. Cancele grátis até ' + R.PRAZO_CANCELAMENTO_H + "h antes.</p></form>") + "</div>");
  }

  // ---------- Avisos ----------
  function paginaAvisos() {
    var visto = d.u.avisosVistos || "", l = atividade(), urgentes = proximas().filter(pedeResposta), ceus = proximas().map(function (r) { return avisoCeu(r, "avisos"); }).join("");
    var html = cabeca("Avisos", "Previsão do céu e tudo o que aconteceu com as suas reservas.") + urgentes.map(function (r) {
      return '<div class="aviso aviso--medio">' + icone("avisos") + '<div class="aviso__corpo"><b>' + d.esc(passeio(sessao(r).passeioId).nome) + ': precisamos da sua resposta</b><span>Responda até ' + d.fmtHora(r.proposta.expiraEm) + '.</span></div><a class="btn btn--sm" href="' + linkViagem(r) + '">Responder</a></div>';
    }).join("") + (ceus ? '<div class="cl-ceus">' + ceus + "</div>" : "") + parteHtml("div", "olho", "cl-ceu-parte") + (l.length ? '<ol class="sis-avisos">' + l.map(function (a) {
      return "<li" + (a.em > visto ? ' class="novo"' : "") + '><a href="' + a.href + '"><time>' + d.fmtHora(a.em) + "</time><span><b>" + d.esc(a.t) + "</b><small>" + d.esc(passeio(a.s.passeioId).nome) + ", " + curta(a.s.data) + "</small></span>" + (a.em > visto ? "<em>Novo</em>" : "") + "</a></li>";
    }).join("") + "</ol>" : '<div class="vazio"><p>Nenhum aviso ainda. As confirmações das suas reservas aparecem aqui.</p></div>');
    if (l.length) { d.u.avisosVistos = l[0].em; d.salvar(); } // abriu a página: tudo visto
    return html;
  }

  // ---------- Meus dados ----------
  function campo(id, rotulo, nome, tipo, valor, extra) { return '<div class="campo"><label for="' + id + '">' + rotulo + '</label><input id="' + id + '" name="' + nome + '" type="' + tipo + '" value="' + d.esc(valor) + '" ' + (extra || "") + "></div>"; }
  function paginaDados() {
    var u = d.u, em = u.emergencia || { nome: "", telefone: "" };
    return cabeca("Meus dados", "O guia usa estas informações para falar com você no dia da viagem.") + '<div class="sis-duas"><form class="sis-painel" data-form="perfil" novalidate><h2>Dados pessoais</h2><div class="sis-campos">' +
      campo("p-nome", "Nome completo", "nome", "text", u.nome, 'autocomplete="name"') + campo("p-email", "E-mail de acesso", "email", "email", u.email, "readonly") + campo("p-tel", "WhatsApp", "tel", "tel", u.telefone, 'autocomplete="tel" data-telefone') + campo("p-nasc", "Data de nascimento", "nascimento", "date", u.nascimento || "", 'autocomplete="bday"') + campo("p-cidade", "Cidade e estado", "cidade", "text", u.cidade || "", 'placeholder="Brasília, DF"') + "</div><h2>Contato de emergência</h2><p class=\"muted small\">Alguém que não vai com você no passeio.</p><div class=\"sis-campos\">" +
      campo("p-cnome", "Nome", "contatoNome", "text", em.nome) + campo("p-ctel", "Telefone com DDD", "contatoTel", "tel", em.telefone, "data-telefone") + '</div><p class="erro" data-erro role="alert" hidden></p><button class="btn btn--pri" type="submit">Salvar dados</button></form>' +
      '<div class="sis-pilha"><div class="sis-painel"><h2>Como avisar você</h2><p class="muted small">Mudanças de data e previsão do céu.</p>' + [["email", "E-mail"], ["whatsapp", "WhatsApp"]].map(function (c) { return '<label class="sis-chave"><span>' + c[1] + '</span><input type="checkbox" role="switch" data-acao="alerta-canal" data-id="' + u.id + '" data-canal="' + c[0] + '"' + (u.alertas[c[0]] ? " checked" : "") + "></label>"; }).join("") + "</div>" +
      '<div class="sis-painel"><h2>Senha</h2><p class="muted small">Enviamos um link para o seu e-mail.</p><button class="btn" type="button" data-cl="senha">Trocar senha</button></div>' +
      '<div class="sis-sair"><button class="btn" type="button" data-acao="zap-agencia">Falar com a agência</button><a class="btn" href="#/">Voltar ao site</a><button class="btn" type="button" data-acao="sair">Sair da conta</button></div></div></div>';
  }

  // ---------- montagem ----------
  function cabeca(titulo, texto) { return '<header class="sis-cabeca"><div><h1>' + titulo + "</h1><p>" + texto + "</p></div></header>"; }
  var PARTES = { foto: foto, ceu: ceuDaEscolhida, olho: deOlho, lista: lista, calendario: calendario, noites: noites, viagens: viagens };
  // "inicio" e "foto" têm a foto grande; "faixa" usa a foto só como capa, e sobra espaço para listas.
  function quadro(modo, esquerda, direita) { return '<div class="sis sis--' + modo + '">' + esquerda + '<div class="sis-lado">' + direita + "</div></div>"; }
  function faixa(arq, html) { return quadro("faixa", '<div class="sis-foto"><img class="sis-foto__img" src="img/' + arq + '.webp" alt=""></div>', html); }
  function parteHtml(tag, nome, classe) { return "<" + tag + ' class="' + classe + '" data-cl-parte="' + nome + '">' + PARTES[nome]() + "</" + tag + ">"; }
  function tela(dados, partes, querem) {
    d = dados; pagina = partes[1] || "";
    var html = pagina === "" ? paginaInicio()
      : pagina === "viagens" ? faixa("tripe-via-lactea", cabeca("Minhas viagens", "Próximas noites e tudo o que você já viveu com a gente.") + parteHtml("div", "viagens", "sis-viagens") + parteHtml("section", "noites", "cl-noites"))
      : pagina === "viagem" ? Viagem.tela(base(), partes[2])
      : pagina === "reservar" ? (partes[2] ? confirmar(partes[2], querem) : faixa("via-lactea-parque", cabeca("Reservar passeio", "Escolha a noite pela previsão do céu. O pagamento é só no dia.") + Passeios.saidasNoSistema(d)))
      : pagina === "avisos" ? faixa("ceu-sao-jorge", paginaAvisos()) : pagina === "dados" ? faixa("ceu-parque", paginaDados()) : null;
    return html || faixa("ceu-parque", '<div class="vazio"><h1 style="font-size:36px">Não encontramos esta página</h1><p class="muted">O endereço pode ter mudado ou não ser da sua conta.</p><a class="btn btn--pri" href="#/cliente">Voltar ao início</a></div>');
  }
  function base() { // o que viagem.js precisa daqui
    return { d: d, minhas: minhas, sessao: sessao, passeio: passeio, nota: nota, curta: curta, hora: hora, pessoas: pessoas, pedeResposta: pedeResposta, contagem: contagem, situacao: situacao, notaHtml: notaHtml, guiaDe: guiaDe, avisoCeu: avisoCeu, rosto: rosto, itensMala: itensMala, semIso: semIso, icone: icone, FOTO: FOTO, quadro: quadro, fotoHtml: fotoHtml, marcaGuia: marcaGuia, fatos: fatos, fatosDe: fatosDe };
  }

  // ---------- cliques ----------
  function $(s) { return document.querySelector(s); }
  function atualizar() { Array.prototype.forEach.call(arguments, function (n) { var el = $('[data-cl-parte="' + n + '"]'); if (el) el.innerHTML = PARTES[n](); }); }
  function abrir(id, foco) { // troca a viagem da foto grande
    ui.viagem = id; atualizar("foto", "ceu", "lista");
    var im = $(".sis-foto__img");
    if (!calmo && im.animate) im.animate([{ opacity: .2, transform: "scale(1.05)" }, { opacity: 1, transform: "none" }], { duration: 800, easing: "cubic-bezier(.22, 1, .36, 1)" });
    if (foco) focar('[data-cl="viagem"][data-id="' + id + '"]');
    if (innerWidth < 900) $(".sis-foto").scrollIntoView({ behavior: calmo ? "auto" : "smooth" });
  }
  function focar(sel) { var e = $(sel); if (e) e.focus({ preventScroll: true }); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-cl]");
    if (!b || !d) return;
    var a = b.dataset.cl;
    if (a === "lista") { ui.lista = b.dataset.valor; atualizar("viagens", "lista"); focar('[data-cl="lista"][data-valor="' + ui.lista + '"]'); }
    else if (a === "viagem") abrir(b.dataset.id, true);
    else if (a === "mes") { ui.mes += Number(b.dataset.d); atualizar("calendario"); focar('[data-cl="mes"][data-d="' + b.dataset.d + '"]:not(:disabled), [data-cl="mes"]:not(:disabled)'); }
    else if (a === "noites") { ui.noites = b.dataset.valor; if (ui.noites !== "dia") ui.dia = null; atualizar("noites", "calendario"); focar('[data-cl="noites"][data-valor="' + ui.noites + '"]'); }
    else if (a === "rolar") $("[data-cl-fita]") && $("[data-cl-fita]").scrollBy({ left: Number(b.dataset.d) * 250, behavior: calmo ? "auto" : "smooth" });
    else if (a === "senha") d.toast("Na versão real, o link iria para " + d.u.email + ".");
    else if (a === "comprovante") Viagem.comprovante(base(), b.dataset.id);
    else if (a === "ver-email") janelaEmail(b.dataset.id);
    else if (a === "vigiar") {
      var sv = R.achar(d.E.sessoes, b.dataset.id), v = R.vigiaDe(d.E, d.u.id, sv.id), pedido = { usuarioId: d.u.id, sessaoId: sv.id, nota: nota(sv) };
      var rv = v && !v.avisadaEm ? R.pararVigia(d.E, pedido) : R.vigiarCeu(d.E, pedido);
      if (!rv.ok) return d.toast(rv.erro, true);
      d.salvar();
      Array.prototype.forEach.call(document.querySelectorAll('[data-vigia="' + sv.id + '"]'), function (x) { x.outerHTML = vigiaHtml(sv); });
      atualizar("olho"); focar('[data-cl="vigiar"][data-id="' + sv.id + '"]');
    }
    else if (a === "cancelar-ceu") janelaCancelar(b.dataset.id);
    else if (a === "alvo") Viagem.irAte(b.dataset.alvo);
    else if (a === "dia") {
      var iso = b.dataset.dia, minha = minhas().filter(function (r) { return r.status !== "cancelada" && r.status !== "escolher_data" && sessao(r).data === iso; })[0];
      if (minha) { ui.lista = proximas().indexOf(minha) >= 0 ? "proximas" : "historico"; abrir(minha.id); focar('[data-dia="' + iso + '"]'); return; }
      ui.dia = iso; ui.noites = "dia";
      atualizar("calendario", "noites"); focar('[data-dia="' + iso + '"]');
      $(".cl-noites").scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "nearest" });
    }
  });

  window.Cliente = { tela: tela, lateral: lateral };
})();
