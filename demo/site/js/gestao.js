/*
 * Sistema da agência (#/painel): visão geral, agenda, reservas, clientes, passeios, financeiro, equipe, céu e registros.
 * A dona vê tudo. O guia vê só as noites que ele guia, sem valores do negócio.
 * As regras ficam em regras.js e regras-gestao.js. Cliques usam data-gt, formulários data-gtf e filtros data-gtx.
 */
(function () {
  var C = window.Ceu, R = window.Regras, d = null, aba = "", params = null;
  var ZERO = { busca: "", status: "todas", passeio: "", periodo: "proximas", pagina: 1, mes: 0, modo: "mes", guia: "", cliente: "", ordem: "recente", fin: "mes", canal: "", msg: "", area: "" };
  var f = Object.assign({}, ZERO), POR_PAGINA = 12;
  var FOTO = { observacao: "grupo-estrelas", astrofoto: "tripe-via-lactea", familia: "ceu-sao-jorge" };
  var CURTO = { observacao: "Observação", astrofoto: "Astrofoto", familia: "Família" };

  var ICONES = {
    visao: '<path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z"/>',
    agenda: '<path d="M5 6h14v14H5zM5 10.500h14M9 3.500v4M15 3.500v4"/>',
    reservas: '<path d="M6 3.500h12v17l-3-2-3 2-3-2-3 2ZM9 8.500h6M9 12.500h6"/>',
    clientes: '<circle cx="9" cy="9" r="3"/><path d="M3.500 19c.3-3.200 2.500-5 5.500-5s5.200 1.800 5.500 5M15.500 6.500a2.700 2.700 0 0 1 0 5.200M17 14.500c2 .5 3.200 2 3.500 4.500"/>',
    passeios: '<circle cx="12" cy="12" r="8.500"/><path d="m15.500 8.500-2 5-5 2 2-5Z"/>',
    financeiro: '<path d="M4 20h16M7 20v-7M12 20V5M17 20v-10"/>',
    equipe: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20c.4-4 3.200-6 7-6s6.600 2 7 6"/>',
    alertas: '<path d="M7 18a4 4 0 0 1 .4-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17.500 18Z"/>',
    mensagens: '<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="m4 7.500 8 5.500 8-5.500"/>',
    atividades: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
    ajustes: '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>',
    mais: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
    busca: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
    novo: '<path d="M12 5v14M5 12h14"/>',
    site: '<path d="M10 6 4 12l6 6M4 12h16"/>', sair: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    baixar: '<path d="M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14"/>', imprimir: '<path d="M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z"/>',
    zap: '<path d="M3 21l1.600-4.800A8.500 8.500 0 1 1 7.800 19.400Z"/>', certo: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', editar: '<path d="M4 20l1-4L16 5l3 3L8 19Z"/>'
  };
  function icone(n) { return '<svg class="cl-icone" viewBox="0 0 24 24" aria-hidden="true">' + ICONES[n] + "</svg>"; }

  // Menu: [endereço, nome, ícone, grupo, 1 = só a dona, 2 = só o guia]
  var MENU = [["", "Visão geral", "visao", "Operação"], ["agenda", "Agenda", "agenda", "Operação"], ["reservas", "Reservas", "reservas", "Operação"], ["clientes", "Clientes", "clientes", "Operação", 1],
    ["passeios", "Passeios", "passeios", "Negócio", 1], ["financeiro", "Financeiro", "financeiro", "Negócio", 1], ["equipe", "Equipe", "equipe", "Negócio", 1],
    ["alertas", "Céu e alertas", "alertas", "Avisos"], ["mensagens", "Mensagens", "mensagens", "Avisos", 1], ["atividades", "Atividades", "atividades", "Sistema", 1], ["ajustes", "Configurações", "ajustes", "Sistema", 1],
    ["historico", "Noites feitas", "atividades", "Meu trabalho", 2], ["perfil", "Meu perfil", "equipe", "Meu trabalho", 2]];

  // ---------- dados ----------
  function dona() { return d.u.papel === "dono"; }
  function sessao(r) { return R.achar(d.E.sessoes, r.sessaoId); }
  function passeio(s) { return R.achar(d.E.passeios, s.passeioId); }
  function pessoa(id) { return R.achar(d.E.usuarios, id); }
  function nota(s) { return C.nota(s.destino, C.deIso(s.data)); }
  function hoje() { return C.iso(C.dia(new Date())); }
  function dias(n) { return C.iso(C.somaDias(C.dia(new Date()), n)); }
  function n1(iso, o) { return C.deIso(iso).toLocaleDateString("pt-BR", o).replace(/\./g, ""); }
  function curta(iso) { return n1(iso, { weekday: "short" }) + ", " + C.deIso(iso).getDate() + " " + n1(iso, { month: "short" }); }
  function dm(iso) { return iso.slice(8) + "/" + iso.slice(5, 7); }
  function hora(h) { var p = h.split(":"); return Number(p[0]) + "h" + (p[1] === "00" ? "" : p[1]); }
  function pes(n) { return n + (n === 1 ? " pessoa" : " pessoas"); }
  function pct(x) { return Math.round(x * 100) + "%"; }
  function nome1(u) { return u.nome.split(" ")[0]; }
  function maiuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function semIso(t) { return t.replace(/(\d{4})-(\d\d)-(\d\d)/g, "$3/$2"); }
  function minha(s) { return dona() || s.guiaId === d.u.id; }
  function sessoes(cond) { return d.E.sessoes.filter(function (s) { return minha(s) && cond(s); }); }
  function das(s) { return d.E.reservas.filter(function (r) { return r.sessaoId === s.id && R.ativa(r); }); }
  function ruins() { return sessoes(function (s) { return s.status === "aberta" && d.futura(s) && R.horasAte(s, new Date()) <= 168 && R.ocupadas(d.E, s.id) > 0 && nota(s) < d.E.config.limite; }); }
  function link(s) { return "#/painel/sessao/" + s.id; }
  function achaTexto(t, q) { function n(x) { return x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } return n(t).indexOf(n(q.trim())) >= 0; }

  // ---------- peças ----------
  function rosto(u, tam) { var p = window.Inicio && Inicio.perfis[u.id]; return p ? '<img class="sis-rosto" src="img/mini/' + p.rosto + '.webp" alt="" width="' + tam + '" height="' + tam + '">' : '<span class="sis-rosto sis-rosto--letra" style="width:' + tam + "px;height:" + tam + 'px" aria-hidden="true">' + d.esc(u.nome.charAt(0)) + "</span>"; }
  function ceu(s, longo) { var n = nota(s), lv = C.nivel(n); return '<span class="cl-nota chip--' + lv + '"><i class="ponto-' + lv + '" aria-hidden="true"></i><b>' + C.fmt(n) + "</b>" + (longo === false ? '<span class="sr">' + C.PALAVRA[lv] + "</span>" : C.PALAVRA[lv]) + "</span>"; }
  function medidor(x, total, texto) { return '<span class="gt-medidor"><span>' + (texto || x + " de " + total) + '</span><i style="--v:' + (total ? Math.min(100, x / total * 100) : 0) + '%"></i></span>'; }
  function botao(gt, texto, o) { o = o || {}; return '<button class="btn ' + (o.classe || "") + '" type="button" data-gt="' + gt + '"' + (o.id ? ' data-id="' + o.id + '"' : "") + (o.valor ? ' data-valor="' + o.valor + '"' : "") + ">" + (o.icone ? icone(o.icone) : "") + texto + "</button>"; }
  function vazio(titulo, texto) { return '<div class="gt-vazio"><b>' + titulo + "</b><p>" + texto + "</p></div>"; }
  function bloco(titulo, corpo, extra, classe) { return '<section class="gt-bloco ' + (classe || "") + '"><div class="gt-bloco__topo"><h2>' + titulo + "</h2>" + (extra || "") + "</div>" + corpo + "</section>"; }
  function campo(nome, rot, controle) { return '<div class="campo"><label for="gt-' + nome + '">' + rot + "</label>" + controle + "</div>"; }
  function texto(nome, rot, valor, extra) { return campo(nome, rot, '<input id="gt-' + nome + '" name="' + nome + '" value="' + d.esc(valor == null ? "" : valor) + '" ' + (extra || "") + ">"); }
  function opcoes(lista, atual) { return lista.map(function (o) { return '<option value="' + d.esc(o[0]) + '"' + (String(o[0]) === String(atual) ? " selected" : "") + ">" + d.esc(o[1]) + "</option>"; }).join(""); }
  function escolha(nome, rot, lista, atual, extra) { return campo(nome, rot, '<select id="gt-' + nome + '" name="' + nome + '" ' + (extra || "") + ">" + opcoes(lista, atual) + "</select>"); }
  function filtro(nome, rot, lista) { return escolha("f-" + nome, rot, lista, f[nome], 'data-gtx="' + nome + '"'); }
  function filtroBusca(nome, rot, dica) { return texto("f-" + nome, rot, f[nome], 'type="search" data-gtx="' + nome + '" placeholder="' + dica + '" autocomplete="off"'); }
  function equipe() { return d.E.usuarios.filter(R.ehEquipe); }
  function opGuias() { return equipe().map(function (u) { return [u.id, u.nome]; }); }
  function opPasseios(todos) { return (todos ? [["", "Todos"]] : []).concat(d.E.passeios.map(function (p) { return [p.id, p.nome]; })); }
  // Tabela que vira cartões no celular: cada célula leva o nome da coluna.
  function tabela(cols, linhas, legenda) {
    return '<table class="gt-tabela"><caption class="sr">' + legenda + "</caption><thead><tr>" + cols.map(function (c) { return '<th scope="col">' + (c || '<span class="sr">Ações</span>') + "</th>"; }).join("") + "</tr></thead><tbody>" +
      linhas.map(function (l) { return "<tr>" + l.map(function (c, i) { return '<td data-rotulo="' + cols[i] + '">' + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
  }
  function duas(a, b) { return '<span class="gt-duas"><b>' + a + "</b><small>" + b + "</small></span>"; }
  function pagamento(r) {
    if (r.pagamento) return '<span class="gt-pago">' + icone("certo") + R.FORMAS[r.pagamento.forma] + "</span>";
    if (r.status === "cancelada") return '<span class="gt-fraco">Sem cobrança</span>';
    if (r.presenca === "faltou") return '<span class="gt-fraco">Faltou</span>';
    return d.futura(sessao(r)) ? '<span class="gt-fraco">No dia</span>' : '<span class="gt-falta">A conferir</span>';
  }
  function situacao(r) { return '<span class="status status--' + d.statusDe(r) + '">' + ({ aguardando_cliente: "Esperando cliente", escolher_data: "Escolhendo data" }[d.statusDe(r)] || d.STATUS[d.statusDe(r)]) + "</span>"; }

  // ---------- menu ----------
  function permitido(m) { return !m[4] || m[4] === (dona() ? 1 : 2); }
  function lateral() {
    var n = { "": tarefas().length, alertas: ruins().length }, grupos = [], base = { sessao: "agenda", cliente: "clientes" }[aba] || aba;
    function item(m) { return '<a href="#/painel' + (m[0] ? "/" + m[0] : "") + '"' + (m[0] === base ? ' aria-current="page"' : "") + ">" + icone(m[2]) + "<span>" + m[1] + "</span>" + (n[m[0]] ? '<b aria-label="' + n[m[0]] + ' pendências">' + n[m[0]] + "</b>" : "") + "</a>"; }
    var itens = MENU.filter(permitido);
    itens.forEach(function (m) { if (grupos.indexOf(m[3]) < 0) grupos.push(m[3]); });
    var baixo = itens.slice(0, 3).concat([MENU[7]]), curto = { "": "Início", alertas: "Céu" };
    return '<a class="sis-marca gt-marca" href="#/painel" aria-label="Trilha Celeste, início do sistema"><svg aria-hidden="true"><use href="#simbolo"/></svg><span>Trilha Celeste<small>' + (dona() ? "Gestão da agência" : "Área do guia") + '</small></span></a>' +
      '<nav class="gt-menu" aria-label="Sistema da agência">' + grupos.map(function (g) { return "<div><p>" + g + "</p>" + itens.filter(function (m) { return m[3] === g; }).map(item).join("") + "</div>"; }).join("") + "</nav>" +
      '<nav class="sis-menu gt-baixo" aria-label="Atalhos do sistema">' + baixo.map(function (m) { return item([m[0], curto[m[0]] || m[1], m[2]]); }).join("") + '<a href="#/painel/mais"' + (baixo.every(function (m) { return m[0] !== base; }) ? ' aria-current="page"' : "") + ">" + icone("mais") + "<span>Mais</span></a></nav>" +
      '<div class="gt-conta">' + rosto(d.u, 40) + "<span><b>" + d.esc(d.u.nome) + "</b><small>" + (dona() ? "Dona" : "Guia") + '</small></span><a href="#/" aria-label="Ver o site" title="Ver o site">' + icone("site") + '</a><button type="button" data-acao="sair" aria-label="Sair da conta" title="Sair da conta">' + icone("sair") + "</button></div>";
  }
  function pagina(titulo, sub, acoes, corpo) {
    return '<div class="sis sis--faixa gt"><div class="sis-foto" aria-hidden="true"><img class="sis-foto__img" src="img/via-lactea-parque.webp" alt=""></div><div class="gt-corpo">' +
      '<div class="gt-barra"><button class="gt-buscar" type="button" data-gt="buscar">' + icone("busca") + "<span>Buscar" + (dona() ? " cliente, reserva ou tela" : " noite ou tela") + "</span><kbd>Ctrl K</kbd></button>" + botao("nova-reserva", "Nova reserva", { classe: "btn--pri", icone: "novo" }) + "</div>" +
      '<header class="gt-cabeca"><div><h1>' + titulo + "</h1>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>" + (acoes ? '<div class="acoes">' + acoes + "</div>" : "") + "</header>" + corpo + "</div></div>";
  }
  function parte(nome) { return '<div data-gt-parte="' + nome + '">' + PARTES[nome]() + "</div>"; }
  function atualizar(nome) { var el = document.querySelector('[data-gt-parte="' + nome + '"]'); if (el) el.innerHTML = PARTES[nome](); }

  // ---------- visão geral ----------
  // O que pede uma decisão hoje, do mais urgente para o menos.
  function tarefas() {
    var l = [], agora = new Date();
    ruins().forEach(function (s) { l.push(["ruim", "Céu fechado em " + curta(s.data), d.esc(passeio(s).nome) + ", " + pes(R.ocupadas(d.E, s.id)) + ". Remarcar ou manter?", link(s)]); });
    sessoes(function (s) { return s.status === "aberta" && !d.futura(s); }).forEach(function (s) {
      var falta = das(s).filter(function (r) { return r.status === "confirmada" && !r.pagamento && r.presenca !== "faltou"; }).length;
      if (falta) l.push(["medio", "Conferir a noite de " + curta(s.data), d.esc(passeio(s).nome) + ", " + falta + (falta === 1 ? " pagamento" : " pagamentos") + " sem registro", link(s)]);
    });
    sessoes(function (s) { return s.status === "aberta" && !d.futura(s) && s.guiaId === d.u.id && !s.relatorio && R.ocupadas(d.E, s.id) > 0; }).forEach(function (s) { l.push(["medio", "Fazer o relatório de " + curta(s.data), d.esc(passeio(s).nome), link(s) + (dona() ? "" : "?aba=relatorio")]); });
    if (dona()) {
      sessoes(function (s) { return s.pedidoTroca && s.status === "aberta" && d.futura(s); }).reverse().forEach(function (s) { l.unshift(["ruim", d.esc(nome1(pessoa(s.guiaId))) + " pediu troca em " + curta(s.data), d.esc(passeio(s).nome) + ". Escolha outro guia ou mantenha", link(s)]); });
      var esperando = d.E.reservas.filter(function (r) { return r.status === "aguardando_cliente" || r.status === "escolher_data"; }).length;
      if (esperando) l.push(["medio", esperando + (esperando === 1 ? " cliente não respondeu" : " clientes não responderam") + " à remarcação", "Um lembrete no WhatsApp costuma resolver", "#/painel/reservas?status=pendentes"]);
      sessoes(function (s) { return s.status === "aberta" && d.futura(s) && R.horasAte(s, agora) <= 120 && nota(s) >= d.E.config.limite && R.ocupadas(d.E, s.id) / s.vagas < 0.4; }).forEach(function (s) {
        l.push(["", "Poucas reservas em " + curta(s.data), d.esc(passeio(s).nome) + ", " + R.vagasLivres(d.E, s) + " vagas livres e céu " + C.fmt(nota(s)), link(s)]);
      });
    }
    return l;
  }
  function kpi(rot, valor, nota) { return "<div><dt>" + rot + "</dt><dd>" + valor + "</dd>" + (nota ? "<p>" + nota + "</p>" : "") + "</div>"; }
  function mesDe(n) { var h = new Date(), a = new Date(h.getFullYear(), h.getMonth() + n, 1), b = new Date(h.getFullYear(), h.getMonth() + n + 1, 0); return [C.iso(a), C.iso(b)]; }
  function proxima() {
    var s = sessoes(function (x) { return x.status === "aberta" && d.futura(x) && R.ocupadas(d.E, x.id) > 0; })[0];
    if (!s) return bloco("Próxima saída", vazio("Nenhuma saída com reserva", "Quando alguém reservar, ela aparece aqui."));
    var p = passeio(s), g = pessoa(s.guiaId), n = Math.round((C.deIso(s.data) - C.dia(new Date())) / 864e5), ficha = Passeios.ficha(p.id) || {};
    return '<section class="gt-proxima"><img src="img/' + (FOTO[p.id] || "via-lactea") + '.webp" alt=""><div class="gt-proxima__topo"><span class="sis-conta-dias">' + (n === 0 ? "É hoje" : n === 1 ? "É amanhã" : "Em " + n + " dias") + "</span>" + ceu(s) + "</div><div><p>Próxima saída</p><h2>" + d.esc(p.nome) + "</h2><p>" + curta(s.data) + ", às " + hora(s.hora) + ". " + d.esc(ficha.encontro || d.destinos[s.destino].nome) + '.</p><div class="gt-proxima__pe">' +
      (g ? '<span class="gt-guia">' + rosto(g, 36) + d.esc(g.nome) + "</span>" : "") + medidor(R.ocupadas(d.E, s.id), s.vagas, R.ocupadas(d.E, s.id) + " de " + s.vagas + " vagas") + '<a class="btn btn--pri" href="' + link(s) + '">Abrir lista de passageiros</a></div></div></section>';
  }
  function listaTarefas(t) { return t.length ? '<ul class="gt-tarefas">' + t.slice(0, 5).map(function (x) { return '<li><a href="' + x[3] + '"><i class="gt-tarefa--' + (x[0] || "calmo") + '"></i><span><b>' + x[1] + "</b><small>" + x[2] + '</small></span><span aria-hidden="true">→</span></a></li>'; }).join("") + "</ul>" + (t.length > 5 ? '<p class="gt-fraco">E mais ' + (t.length - 5) + ".</p>" : "") : vazio("Tudo em dia", "Nenhuma decisão esperando por você."); }
  function visao() {
    if (!dona()) return Campo.inicio();
    var agora = new Date(), h = agora.getHours(), t = tarefas(), semana = sessoes(function (s) { return s.status === "aberta" && d.futura(s) && R.horasAte(s, agora) <= 168; });
    var gente = semana.reduce(function (x, s) { return x + R.ocupadas(d.E, s.id); }, 0), numeros;
    var m = mesDe(0), este = R.resumo(d.E, m[0], m[1], agora), ate = R.resumo(d.E, m[0], hoje(), agora), ant = mesDe(-1), diaMes = Math.min(agora.getDate(), Number(ant[1].slice(8)));
      var antes = R.resumo(d.E, ant[0], ant[0].slice(0, 8) + String(diaMes).padStart(2, "0"), agora), prox = R.resumo(d.E, hoje(), dias(30), agora), dif = antes.recebido ? ate.recebido / antes.recebido - 1 : null;
      var nomeAnt = n1(ant[0], { month: "long" });
      numeros = kpi("Recebido em " + n1(m[0], { month: "long" }), d.reais(este.recebido), dif == null ? "Sem comparação ainda" : '<b class="' + (dif >= 0 ? "ok" : "gt-falta") + '">' + (dif >= 0 ? "+" : "−") + pct(Math.abs(dif)) + "</b> contra o mesmo período de " + nomeAnt) +
        kpi("A receber em 30 dias", d.reais(prox.previsto), prox.noites + " noites na agenda") + kpi("Vagas vendidas em 30 dias", pct(prox.ocupacao), prox.pessoas + " de " + prox.vagas + " vagas") + kpi("Pessoas nesta semana", gente, semana.length + (semana.length === 1 ? " saída" : " saídas"));
    return pagina((h < 5 || h >= 18 ? "Boa noite" : h < 12 ? "Bom dia" : "Boa tarde") + ", " + d.esc(nome1(d.u)), maiuscula(n1(hoje(), { weekday: "long", day: "numeric", month: "long" })), botao("nova-noite", "Abrir nova noite", { icone: "agenda" }),
      '<dl class="gt-kpis">' + numeros + '</dl><div class="gt-grade gt-grade--meio">' + proxima() +
      bloco("Precisa de você", t.length ? '<ul class="gt-tarefas">' + t.slice(0, 5).map(function (x) { return '<li><a href="' + x[3] + '"><i class="gt-tarefa--' + (x[0] || "calmo") + '"></i><span><b>' + x[1] + "</b><small>" + x[2] + '</small></span><span aria-hidden="true">→</span></a></li>'; }).join("") + "</ul>" + (t.length > 5 ? '<p class="gt-fraco">E mais ' + (t.length - 5) + ".</p>" : "") : vazio("Tudo em dia", "Nenhuma decisão esperando por você.")) + "</div>" +
      '<div class="gt-grade">' + bloco("Receita por semana", graficoSemanas(), '<a class="link small" href="#/painel/financeiro">Ver financeiro</a>') + bloco("Próximas saídas", listaCurta(semana), '<a class="link small" href="#/painel/agenda">Ver agenda</a>') + "</div>" + bloco("Últimas atividades", listaAtividades(d.E.auditoria.slice(0, 5)), '<a class="link small" href="#/painel/atividades">Ver todas</a>'));
  }
  function listaCurta(l) {
    return l.length ? '<ul class="gt-saidas">' + l.slice(0, 6).map(function (s) { return '<li><a href="' + link(s) + '">' + duas(curta(s.data), hora(s.hora)) + duas(d.esc(passeio(s).nome), d.esc(dona() ? (pessoa(s.guiaId) || { nome: "Sem guia" }).nome : d.destinos[s.destino].nome)) + ceu(s, false) + medidor(R.ocupadas(d.E, s.id), s.vagas) + "</a></li>"; }).join("") + "</ul>" : vazio("Nenhuma saída marcada", dona() ? "Abra uma nova noite na agenda." : "Quando a dona marcar uma noite para você, ela aparece aqui.");
  }

  // ---------- gráficos ----------
  // Colunas por semana: recebido, e por cima o que falta (previsto ou a conferir). Um eixo só, em reais.
  function graficoSemanas() {
    var base = C.dia(new Date()), ini = C.somaDias(base, -((base.getDay() + 6) % 7)), l = [], agora = new Date();
    for (var i = -7; i <= 3; i++) { var a = C.somaDias(ini, i * 7), x = R.resumo(d.E, C.iso(a), C.iso(C.somaDias(a, 6)), agora); l.push({ de: C.iso(a), ate: C.iso(C.somaDias(a, 6)), ok: x.recebido, falta: x.previsto + x.conferir, atual: i === 0 }); }
    var maior = Math.max.apply(null, l.map(function (x) { return x.ok + x.falta; })), passo = [500, 1000, 2000, 2500, 5000, 10000, 20000].filter(function (p) { return maior / p <= 4; })[0] || 50000, topo = Math.max(passo, Math.ceil(maior / passo) * passo), marcas = [];
    for (var y = 0; y <= topo; y += passo) marcas.push(y);
    return '<ul class="gt-legenda"><li><i class="gt-cor1"></i>Recebido</li><li><i class="gt-cor2"></i>A receber</li></ul>' +
      '<div class="gt-colunas"><div class="gt-eixo" aria-hidden="true">' + marcas.map(function (v) { return '<span style="bottom:' + v / topo * 100 + '%">' + (v ? (v / 1000).toLocaleString("pt-BR") + " mil" : "0") + "</span>"; }).join("") + "</div><ol>" +
      l.map(function (x) {
        return '<li tabindex="0" class="' + (x.atual ? "atual" : "") + '" aria-label="Semana de ' + dm(x.de) + " a " + dm(x.ate) + ": recebido " + d.reais(x.ok) + ", a receber " + d.reais(x.falta) + '"><span class="gt-coluna">' + (x.falta ? '<i class="gt-cor2" style="height:' + x.falta / topo * 100 + '%"></i>' : "") + (x.ok ? '<i class="gt-cor1" style="height:' + x.ok / topo * 100 + '%"></i>' : "") + "</span><small>" + (x.atual ? "Agora" : dm(x.de)) + '</small><span class="gt-dica"><b>' + dm(x.de) + " a " + dm(x.ate) + "</b><span>Recebido <b>" + d.reais(x.ok) + "</b></span><span>A receber <b>" + d.reais(x.falta) + "</b></span></span></li>";
      }).join("") + '</ol></div><details class="gt-tabelinha"><summary>Ver os números em tabela</summary>' + tabela(["Semana", "Recebido", "A receber"], l.map(function (x) { return [dm(x.de) + " a " + dm(x.ate), d.reais(x.ok), d.reais(x.falta)]; }), "Receita por semana") + "</details>";
  }
  function barras(linhas) { // [nome, valor, detalhe]; o número vai escrito, então não precisa de eixo
    var m = Math.max.apply(null, linhas.map(function (l) { return l[1]; })) || 1;
    return '<ul class="gt-barras">' + linhas.map(function (l) { return "<li><span>" + l[0] + "<b>" + d.reais(l[1]) + '</b></span><i class="gt-cor1" style="width:' + l[1] / m * 100 + '%"></i>' + (l[2] ? "<small>" + l[2] + "</small>" : "") + "</li>"; }).join("") + "</ul>";
  }

  // ---------- agenda ----------
  function agendaCorpo() {
    var h = new Date(), ini = new Date(h.getFullYear(), h.getMonth() + f.mes, 1), fim = new Date(h.getFullYear(), h.getMonth() + f.mes + 1, 0), a = C.iso(ini), b = C.iso(fim);
    var l = sessoes(function (s) { return s.data >= a && s.data <= b && (!f.passeio || s.passeioId === f.passeio) && (!f.guia || s.guiaId === f.guia); });
    var topo = '<div class="gt-mes"><h2>' + ini.toLocaleDateString("pt-BR", { month: "long" }) + " <em>" + ini.getFullYear() + '</em></h2><div class="cl-setas"><button type="button" data-gt="mes" data-valor="-1" aria-label="Mês anterior"' + (f.mes <= -2 ? " disabled" : "") + '>←</button><button type="button" data-gt="mes" data-valor="1" aria-label="Próximo mês"' + (f.mes >= 6 ? " disabled" : "") + '>→</button></div><div class="cl-abas" role="group" aria-label="Formato">' +
      [["mes", "Mês"], ["lista", "Lista"]].map(function (o) { return '<button type="button" data-gt="modo" data-valor="' + o[0] + '" aria-pressed="' + (f.modo === o[0]) + '">' + o[1] + "</button>"; }).join("") + "</div></div>";
    var lista = l.length ? tabela(["Data", "Passeio", dona() ? "Guia" : "Lugar", "Céu", "Vagas"], l.map(function (s) { var g = pessoa(s.guiaId); return [duas(curta(s.data), hora(s.hora)), '<a class="gt-abre" href="' + link(s) + '">' + d.esc(passeio(s).nome) + "</a>", d.esc(!dona() ? d.destinos[s.destino].nome : g ? g.nome : "A definir"), s.status === "cancelada" ? '<span class="status status--cancelada">Cancelada</span>' : ceu(s), medidor(R.ocupadas(d.E, s.id), s.vagas)]; }), "Noites do mês") : vazio("Nenhuma noite neste mês", "Mude os filtros ou abra uma nova noite.");
    if (f.modo === "lista") return topo + lista;
    var cel = ""; for (var v = 0; v < ini.getDay(); v++) cel += '<li class="fora" aria-hidden="true"></li>';
    for (var n = 1; n <= fim.getDate(); n++) {
      var iso = a.slice(0, 8) + String(n).padStart(2, "0"), doDia = l.filter(function (s) { return s.data === iso; });
      cel += '<li class="' + (iso === hoje() ? "hoje " : "") + (iso < hoje() ? "foi" : "") + '"><span class="gt-dia">' + n + "</span>" + doDia.map(function (s) {
        var oc = R.ocupadas(d.E, s.id), lv = C.nivel(nota(s)), x = s.status === "cancelada";
        return '<a href="' + link(s) + '" class="gt-evento' + (x ? " cancelado" : "") + '" aria-label="' + d.esc(passeio(s).nome) + ", " + curta(iso) + " às " + hora(s.hora) + (x ? ", cancelada" : ", " + oc + " de " + s.vagas + " vagas, " + C.PALAVRA[lv]) + '"><i class="ponto-' + lv + '"></i><b>' + (CURTO[s.passeioId] || d.esc(passeio(s).nome)) + "</b><small>" + (x ? "Cancelada" : hora(s.hora) + ", " + oc + "/" + s.vagas) + "</small></a>";
      }).join("") + (dona() && iso >= hoje() && !doDia.length ? '<button type="button" data-gt="nova-noite" data-valor="' + iso + '" aria-label="Abrir uma noite em ' + curta(iso) + '">+</button>' : "") + folgaDia(iso, doDia.length) + "</li>";
    }
    return topo + '<div class="gt-cal"><div class="gt-semana" aria-hidden="true">' + ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</div><ol>" + cel + '</ol><p class="gt-pontos"><span><i class="ponto-bom"></i>Céu bom</span><span><i class="ponto-medio"></i>Céu médio</span><span><i class="ponto-ruim"></i>Céu fechado</span></p></div><div class="gt-so-celular">' + lista + "</div>";
  }
  function folgaDia(iso, ocupado) { // o guia marca folga num toque; a dona vê quem está fora
    var fora = equipe().filter(function (u) { return (dona() || u.id === d.u.id) && (u.folgas || []).indexOf(iso) >= 0; });
    if (fora.length) return '<span class="cp-folga">Folga' + (dona() ? ": " + d.esc(fora.map(nome1).join(", ")) : "") + "</span>";
    return !dona() && !ocupado && iso > hoje() ? '<button type="button" data-cp="folga" data-valor="' + iso + '" aria-label="Marcar folga em ' + curta(iso) + '">+</button>' : "";
  }
  function agenda() {
    return pagina("Agenda", dona() ? "Todas as noites, com guia, vagas e previsão do céu." : "As noites que você guia. Clique num dia livre para marcar folga.", dona() ? botao("nova-noite", "Abrir nova noite", { icone: "novo" }) : '<button class="btn" type="button" data-cp="folga">Marcar folga</button>',
      '<div class="gt-filtros">' + filtro("passeio", "Passeio", opPasseios(true)) + (dona() ? filtro("guia", "Guia", [["", "Toda a equipe"]].concat(opGuias())) : "") + "</div>" + parte("agenda"));
  }

  // ---------- uma noite ----------
  function noite(id) {
    var s = R.achar(d.E.sessoes, id);
    if (!s || !minha(s)) return pagina("Não encontramos essa noite", "Ela pode ser de outro guia ou ter sido apagada.", '<a class="btn" href="#/painel/agenda">Ir para a agenda</a>', "");
    if (!dona()) return Campo.noite(s);
    var p = passeio(s), g = pessoa(s.guiaId), l = d.E.reservas.filter(function (r) { return r.sessaoId === s.id; }).sort(function (a, b) { return R.ativa(b) - R.ativa(a) || (pessoa(a.clienteId).nome < pessoa(b.clienteId).nome ? -1 : 1); });
    var vivas = l.filter(R.ativa), oc = R.ocupadas(d.E, s.id), futura = d.futura(s), aberta = s.status === "aberta", chegou = s.data <= hoje(), ficha = Passeios.ficha(p.id) || {}, lua = C.lua(C.deIso(s.data));
    var hs = C.nuvensPorHora(s.destino, C.deIso(s.data)), esc = hs.slice(2, 9), nuvem = Math.round(esc.reduce(function (a, b) { return a + b; }, 0) / esc.length);
    var pago = vivas.reduce(function (t, r) { return t + (r.pagamento ? r.pagamento.valor : 0); }, 0), total = vivas.reduce(function (t, r) { return t + (r.presenca === "faltou" ? 0 : R.valor(d.E, r)); }, 0);
    var linhas = l.map(function (r) {
      var c = pessoa(r.clienteId), viva = R.ativa(r), acao = "";
      if (viva && r.status === "confirmada" && chegou) acao = r.pagamento ? pagamento(r) + (dona() ? '<button class="ac-link" type="button" data-gt="desfazer" data-id="' + r.id + '">Desfazer</button>' : "") : r.presenca === "faltou" ? '<button class="ac-link" type="button" data-gt="presenca" data-valor="veio" data-id="' + r.id + '">Marcar que veio</button>' :
        botao("receber", "Receber", { id: r.id, classe: "btn--sm btn--pri" }) + '<button class="ac-link" type="button" data-gt="presenca" data-valor="faltou" data-id="' + r.id + '">Marcar falta</button>';
      else acao = pagamento(r);
      return ['<button class="gt-abre" type="button" data-gt="reserva" data-id="' + r.id + '">' + d.esc(c.nome) + "</button><small>" + d.esc(c.telefone) + "</small>",
        "<b>" + r.pessoas + "</b>", r.viajantes ? d.esc(r.viajantes.join(", ")) + (r.recado ? "<small>" + d.esc(r.recado) + "</small>" : "") : '<span class="gt-fraco">Nomes não informados</span>',
        c.emergencia ? duas(d.esc(c.emergencia.nome), d.esc(c.emergencia.telefone)) : '<span class="gt-fraco">Não informado</span>', viva && r.status === "confirmada" ? d.reais(R.valor(d.E, r)) : situacao(r), '<span class="gt-acoes">' + acao + "</span>"];
    });
    return pagina(d.esc(p.nome), maiuscula(curta(s.data)) + ", às " + hora(s.hora) + ". " + d.esc(ficha.encontro || d.destinos[s.destino].nome), '<button class="btn" type="button" data-gt="imprimir">' + icone("imprimir") + "Imprimir lista</button>" + (dona() && aberta && futura ? botao("editar-noite", "Editar noite", { id: s.id, icone: "editar" }) : ""),
      '<p class="gt-papel">' + d.esc(d.E.config.agencia.nome) + ", " + d.esc(d.E.config.agencia.telefone) + ", " + d.esc(d.E.config.agencia.email) + ". Guia: " + d.esc(g ? g.nome : "a definir") + ".</p>" + '<a class="link small gt-volta" href="#/painel/agenda">← Agenda</a>' + (aberta ? "" : '<p class="gt-faixa">Noite cancelada: ' + d.esc(s.motivo || "previsão de céu fechado") + ".</p>") +
      (s.pedidoTroca && aberta && futura ? '<div class="gt-faixa cp-troca"><span>' + d.esc(nome1(g)) + " pediu para trocar esta noite: “" + d.esc(s.pedidoTroca.motivo) + "”</span>" + botao("editar-noite", "Escolher outro guia", { id: s.id, classe: "btn--sm btn--pri" }) + botao("recusar-troca", "Manter " + d.esc(nome1(g)), { id: s.id, classe: "btn--sm" }) + "</div>" : "") +
      '<div class="gt-grade gt-grade--noite"><div class="gt-pilha">' + bloco("Lista de passageiros", linhas.length ? tabela(["Responsável", "Pessoas", "Quem vai", "Emergência", "Valor", "Pagamento"], linhas, "Passageiros desta noite") : vazio("Ninguém reservou ainda", "As reservas do site aparecem aqui na hora."), '<span class="gt-fraco">' + pes(oc) + "</span>") + (aberta && !futura && oc ? bloco("Relatório da noite", s.relatorio ? Campo.leitura(s) : s.guiaId === d.u.id ? Campo.relatorio(s) : '<p class="gt-fraco">' + d.esc(g ? g.nome : "O guia") + " ainda não enviou.</p>") : "") + '</div><div class="gt-pilha">' +
      bloco("Céu da noite", '<div class="gt-ceu">' + ceu(s) + '<div class="gt-nuvens" role="img" aria-label="Nuvens das 18h às 3h, média de ' + nuvem + '% nas horas escuras">' + hs.map(function (x) { return '<i style="height:' + Math.max(4, x) + '%"></i>'; }).join("") + '</div><p class="gt-horas" aria-hidden="true"><span>18h</span><span>Nuvens por hora</span><span>3h</span></p></div><p>' + nuvem + "% de nuvens em média. " + lua.nome + ", " + Math.round(lua.iluminacao * 100) + "% iluminada.</p>" + (aberta && futura && nota(s) < d.E.config.limite ? '<p class="gt-falta">Abaixo do limite de ' + C.fmt(d.E.config.limite) + ".</p>" : "")) +
      bloco("Resumo", '<dl class="sis-linhas"><div><dt>Guia</dt><dd>' + d.esc(g ? g.nome : "A definir") + "</dd></div><div><dt>Vagas</dt><dd>" + medidor(oc, s.vagas) + "</dd></div><div><dt>Duração</dt><dd>" + d.esc(p.duracao) + "</dd></div><div><dt>Recebido</dt><dd>" + d.reais(pago) + " de " + d.reais(total) + "</dd></div></dl>") +
      (aberta && futura ? '<div class="gt-botoes">' + (oc ? '<button class="btn btn--zap" type="button" data-acao="zap-equipe" data-id="' + s.id + '">' + icone("zap") + "Avisar a equipe</button>" : "") + '<button class="btn btn--perigo" type="button" data-acao="abrir-cancelar" data-id="' + s.id + '">Cancelar esta noite</button></div>' : "") + "</div></div>");
  }

  // ---------- reservas ----------
  function reservasFiltradas() {
    return d.E.reservas.filter(function (r) {
      var s = sessao(r), c = pessoa(r.clienteId), st = d.statusDe(r);
      if (!minha(s)) return false;
      if (f.periodo === "proximas" ? !d.futura(s) : f.periodo === "passadas" ? d.futura(s) : false) return false;
      if (f.status === "pendentes" ? st !== "aguardando_cliente" && st !== "escolher_data" : f.status === "conferir" ? !(st === "aconteceu" && !r.pagamento && r.presenca !== "faltou") : f.status !== "todas" && st !== f.status) return false;
      if (f.passeio && s.passeioId !== f.passeio) return false;
      return !f.busca.trim() || achaTexto(c.nome + " " + c.email + " " + c.telefone, f.busca);
    }).sort(function (a, b) { var x = sessao(a), y = sessao(b), o = x.data + x.hora < y.data + y.hora ? -1 : 1; return f.periodo === "proximas" ? o : -o; });
  }
  function paginas(total) {
    var n = Math.max(1, Math.ceil(total / POR_PAGINA)); f.pagina = Math.min(f.pagina, n);
    return '<div class="gt-paginas"><p aria-live="polite">' + (total ? (f.pagina - 1) * POR_PAGINA + 1 + " a " + Math.min(total, f.pagina * POR_PAGINA) + " de " + total : "Nenhum resultado") + '</p><div class="cl-setas"><button type="button" data-gt="pagina" data-valor="-1" aria-label="Página anterior"' + (f.pagina === 1 ? " disabled" : "") + '>←</button><button type="button" data-gt="pagina" data-valor="1" aria-label="Próxima página"' + (f.pagina === n ? " disabled" : "") + ">→</button></div></div>";
  }
  function fatia(l) { f.pagina = Math.min(f.pagina, Math.max(1, Math.ceil(l.length / POR_PAGINA))); return l.slice((f.pagina - 1) * POR_PAGINA, f.pagina * POR_PAGINA); }
  function reservasCorpo() {
    var l = reservasFiltradas();
    return (l.length ? tabela(["Cliente", "Passeio", "Data", "Pessoas", "Valor", "Pagamento", "Situação"], fatia(l).map(function (r) {
      var c = pessoa(r.clienteId), s = sessao(r);
      return ['<button class="gt-abre" type="button" data-gt="reserva" data-id="' + r.id + '">' + d.esc(c.nome) + "</button><small>" + d.esc(c.email) + "</small>", d.esc(passeio(s).nome), duas(curta(s.data), hora(s.hora)), r.pessoas, d.reais(R.valor(d.E, r)), pagamento(r), situacao(r)];
    }), "Reservas") : vazio("Nenhuma reserva com esses filtros", "Tente outro período ou limpe a busca.")) + paginas(l.length);
  }
  function reservas() {
    var st = params && params.get("status");
    if (st) { f = Object.assign({}, ZERO, { status: st, periodo: "todas" }); params = null; }
    return pagina("Reservas", "Clique no nome para ver o histórico, falar com o cliente ou cancelar.", dona() ? botao("csv-reservas", "Exportar planilha", { icone: "baixar" }) : "",
      '<div class="gt-filtros gt-filtros--4">' + filtroBusca("busca", "Buscar cliente", "Nome, e-mail ou telefone") + filtro("periodo", "Período", [["proximas", "Próximas noites"], ["passadas", "Já aconteceram"], ["todas", "Todas"]]) + filtro("status", "Situação", [["todas", "Todas"], ["confirmada", "Confirmadas"], ["pendentes", "Esperando o cliente"], ["conferir", "Pagamento a conferir"], ["aconteceu", "Aconteceram"], ["cancelada", "Canceladas"]]) + filtro("passeio", "Passeio", opPasseios(true)) + "</div>" + parte("reservas"));
  }
  function historico(r) { return '<ol class="vg-historico">' + r.historico.slice().reverse().map(function (x) { return "<li><time>" + d.fmtHora(x.em) + "</time>" + d.esc(semIso(x.texto).replace(/^Você /, "Cliente ").replace("Falta você confirmar", "Falta o cliente confirmar").replace("por você", "pelo cliente")) + "</li>"; }).join("") + "</ol>"; }
  function janelaReserva(id) {
    var r = R.achar(d.E.reservas, id);
    if (!r || !minha(sessao(r))) return;
    var c = pessoa(r.clienteId), s = sessao(r), viva = R.ativa(r) || r.status === "escolher_data", podeCancelar = viva && d.futura(s);
    janela('<p class="gt-fraco">Reserva ' + d.esc(Viagem.codigo(r)) + (r.origem === "equipe" ? ", feita pela equipe" : ", feita no site") + '</p><h2 id="gt-jt">' + d.esc(c.nome) + "</h2><p>" + situacao(r) + '</p><dl class="sis-linhas"><div><dt>Passeio</dt><dd>' + d.esc(passeio(s).nome) + "</dd></div><div><dt>Data</dt><dd>" + curta(s.data) + ", " + hora(s.hora) + "</dd></div><div><dt>Pessoas</dt><dd>" + r.pessoas + "</dd></div><div><dt>Valor</dt><dd>" + d.reais(R.valor(d.E, r)) + "</dd></div><div><dt>Pagamento</dt><dd>" + pagamento(r) + "</dd></div><div><dt>WhatsApp</dt><dd>" + d.esc(c.telefone) + "</dd></div>" + (r.viajantes ? "<div><dt>Quem vai</dt><dd>" + d.esc(r.viajantes.join(", ")) + "</dd></div>" : "") + (r.recado ? "<div><dt>Recado</dt><dd>" + d.esc(r.recado) + "</dd></div>" : "") + "</dl><h3>Histórico</h3>" + historico(r) +
      '<div class="acoes"><button class="btn btn--zap" type="button" data-acao="zap-cliente" data-id="' + r.id + '">' + icone("zap") + "Falar no WhatsApp</button>" + (dona() ? '<a class="btn" data-gt="fechar-link" href="#/painel/cliente/' + c.id + '">Ver cliente</a>' : "") + (podeCancelar ? botao("cancelar-reserva", "Cancelar reserva", { id: r.id, classe: "btn--perigo" }) : "") + botao("fechar", "Fechar") + "</div>");
  }

  // ---------- clientes ----------
  function fichaCliente(c) {
    var l = d.E.reservas.filter(function (r) { return r.clienteId === c.id; }), x = { feitas: 0, gasto: 0, faltas: 0, prox: null, ult: null, todas: l };
    l.forEach(function (r) {
      var s = sessao(r), st = d.statusDe(r);
      if (r.pagamento) x.gasto += r.pagamento.valor;
      if (r.presenca === "faltou") x.faltas++; else if (st === "aconteceu") { x.feitas++; if (!x.ult || s.data > x.ult) x.ult = s.data; }
      if (R.ativa(r) && d.futura(s) && (!x.prox || s.data < x.prox)) x.prox = s.data;
    });
    return x;
  }
  function clientesCorpo() {
    var l = d.E.usuarios.filter(function (u) { return u.papel === "cliente" && (!f.cliente.trim() || achaTexto(u.nome + " " + u.email + " " + u.telefone, f.cliente)); }).map(function (c) { return { c: c, x: fichaCliente(c) }; });
    l.sort(function (a, b) { return f.ordem === "gasto" ? b.x.gasto - a.x.gasto : f.ordem === "nome" ? a.c.nome.localeCompare(b.c.nome, "pt-BR") : (b.x.prox || b.x.ult || "") < (a.x.prox || a.x.ult || "") ? -1 : 1; });
    return (l.length ? tabela(["Cliente", "WhatsApp", "Passeios", "Já pagou", "Última visita", "Próxima"], fatia(l).map(function (y) {
      return ['<a class="gt-abre" href="#/painel/cliente/' + y.c.id + '">' + d.esc(y.c.nome) + "</a><small>" + d.esc(y.c.email) + "</small>", d.esc(y.c.telefone), y.x.feitas, d.reais(y.x.gasto), y.x.ult ? curta(y.x.ult) : '<span class="gt-fraco">Ainda não veio</span>', y.x.prox ? curta(y.x.prox) : '<span class="gt-fraco">Nada marcado</span>'];
    }), "Clientes") : vazio("Nenhum cliente encontrado", "Confira a escrita ou limpe a busca.")) + paginas(l.length);
  }
  function clientes() {
    return pagina("Clientes", "Quem já viajou com a agência e quem está chegando.", botao("csv-clientes", "Exportar planilha", { icone: "baixar" }), '<div class="gt-filtros">' + filtroBusca("cliente", "Buscar", "Nome, e-mail ou telefone") + filtro("ordem", "Ordenar por", [["recente", "Mais recentes"], ["gasto", "Quem mais pagou"], ["nome", "Nome"]]) + "</div>" + parte("clientes"));
  }
  function cliente(id) {
    var c = pessoa(id);
    if (!c || c.papel !== "cliente") return pagina("Não encontramos esse cliente", "", '<a class="btn" href="#/painel/clientes">Ver clientes</a>', "");
    var x = fichaCliente(c), l = x.todas.slice().sort(function (a, b) { return sessao(a).data < sessao(b).data ? 1 : -1; });
    return pagina(d.esc(c.nome), d.esc(c.email) + ", " + d.esc(c.telefone), botao("nova-reserva", "Reservar para " + d.esc(nome1(c)), { id: c.id }), '<a class="link small gt-volta" href="#/painel/clientes">← Clientes</a><dl class="gt-kpis">' + kpi("Passeios feitos", x.feitas) + kpi("Já pagou", d.reais(x.gasto)) + kpi("Faltas", x.faltas) + kpi("Próximo passeio", x.prox ? dm(x.prox) : "Nenhum") + '</dl><div class="gt-grade gt-grade--noite">' +
      bloco("Reservas", l.length ? tabela(["Passeio", "Data", "Pessoas", "Valor", "Situação"], l.map(function (r) { var s = sessao(r); return ['<button class="gt-abre" type="button" data-gt="reserva" data-id="' + r.id + '">' + d.esc(passeio(s).nome) + "</button>", curta(s.data), r.pessoas, d.reais(R.valor(d.E, r)), situacao(r)]; }), "Reservas do cliente") : vazio("Nenhuma reserva", "Esse cliente só criou a conta.")) + '<div class="gt-pilha">' +
      bloco("Contato de emergência", c.emergencia ? "<p><b>" + d.esc(c.emergencia.nome) + "</b><br>" + d.esc(c.emergencia.telefone) + "</p>" : '<p class="gt-fraco">Não informado.</p>') +
      bloco("Anotação da equipe", '<form data-gtf="nota" data-id="' + c.id + '"><div class="campo"><label for="gt-nota">Só a dona vê</label><textarea id="gt-nota" name="nota" rows="4" maxlength="500" placeholder="Ex.: prefere noites sem Lua">' + d.esc(c.nota || "") + '</textarea></div><p class="erro" data-erro hidden></p><button class="btn" type="submit">Salvar anotação</button></form>') + "</div></div>");
  }

  // ---------- passeios ----------
  function passeios() {
    var r = R.resumo(d.E, dias(-60), dias(-1), new Date());
    return pagina("Passeios", "O que a agência vende. As mudanças aparecem no site na hora.", "", '<ul class="gt-passeios">' + d.E.passeios.map(function (p) {
      var x = r.passeios[p.id], g = pessoa(p.guiaId), prox = d.E.sessoes.filter(function (s) { return s.passeioId === p.id && s.status === "aberta" && d.futura(s); }).length;
      return '<li><img src="img/' + (FOTO[p.id] || "via-lactea") + '.webp" alt="" loading="lazy"><div><h2>' + d.esc(p.nome) + "</h2><p>" + d.esc(p.resumo) + '</p><dl class="sis-linhas"><div><dt>Preço por pessoa</dt><dd>' + d.reais(p.preco) + "</dd></div><div><dt>Vagas por noite</dt><dd>" + p.vagas + "</dd></div><div><dt>Guia</dt><dd>" + d.esc(g ? g.nome : "A definir") + "</dd></div><div><dt>Próximas noites</dt><dd>" + prox + "</dd></div><div><dt>Vendas em 60 dias</dt><dd>" + d.reais(x.recebido) + "</dd></div><div><dt>Vagas ocupadas</dt><dd>" + medidor(x.pessoas, x.vagas, pct(x.vagas ? x.pessoas / x.vagas : 0)) + '</dd></div></dl><div class="acoes">' + botao("editar-passeio", "Editar", { id: p.id, icone: "editar" }) + '<a class="btn" href="#/passeio/' + p.id + '">Ver no site</a></div></div></li>';
    }).join("") + "</ul>");
  }

  // ---------- financeiro ----------
  var PERIODOS = [["mes", "Este mês"], ["anterior", "Mês passado"], ["60", "Últimos 60 dias"], ["futuro", "Próximos 30 dias"]];
  function intervalo() { return f.fin === "mes" ? mesDe(0) : f.fin === "anterior" ? mesDe(-1) : f.fin === "60" ? [dias(-60), hoje()] : [hoje(), dias(30)]; }
  function financeiroCorpo() {
    var i = intervalo(), x = R.resumo(d.E, i[0], i[1], new Date()), tot = x.recebido || 1, pg = x.pessoas - x.faltas;
    var pend = x.pendentes.sort(function (a, b) { return sessao(a).data < sessao(b).data ? -1 : 1; });
    return '<dl class="gt-kpis">' + kpi("Recebido", d.reais(x.recebido)) + kpi("A conferir", d.reais(x.conferir), pend.length + (pend.length === 1 ? " reserva" : " reservas") + " sem registro") + kpi("Previsto", d.reais(x.previsto), "Reservas que ainda vão acontecer") + kpi("Valor médio por pessoa", pg ? d.reais((x.recebido + x.conferir + x.previsto) / pg) : "R$ 0") + '</dl><div class="gt-grade gt-grade--tres">' +
      bloco("Por passeio", barras(d.E.passeios.map(function (p) { var y = x.passeios[p.id]; return [d.esc(p.nome), y.recebido + (f.fin === "futuro" ? y.previsto : 0), y.noites + " noites, " + pes(y.pessoas)]; })), '<span class="gt-fraco">' + (f.fin === "futuro" ? "Previsto" : "Recebido") + "</span>") +
      (f.fin === "futuro" ? "" : bloco("Por forma de pagamento", barras(Object.keys(R.FORMAS).map(function (k) { return [R.FORMAS[k], x.formas[k], pct(x.formas[k] / tot) + " do recebido"]; })))) +
      bloco("Noites do período", '<dl class="sis-linhas"><div><dt>Noites abertas</dt><dd>' + x.noites + "</dd></div><div><dt>Noites canceladas</dt><dd>" + x.canceladas + "</dd></div><div><dt>Reservas canceladas</dt><dd>" + x.desistencias + " de " + x.reservas + "</dd></div><div><dt>Pessoas que faltaram</dt><dd>" + x.faltas + "</dd></div></dl>") + "</div>" +
      (pend.length ? bloco("Pagamentos a conferir", tabela(["Cliente", "Passeio", "Data", "Valor", ""], pend.map(function (r) { var s = sessao(r); return ['<button class="gt-abre" type="button" data-gt="reserva" data-id="' + r.id + '">' + d.esc(pessoa(r.clienteId).nome) + "</button>", d.esc(passeio(s).nome), curta(s.data), d.reais(R.valor(d.E, r)), '<span class="gt-acoes">' + botao("receber", "Receber", { id: r.id, classe: "btn--sm btn--pri" }) + "</span>"]; }), "Pagamentos a conferir")) : "");
  }
  function financeiro() {
    return pagina("Financeiro", "Tudo é pago no local. Os valores contam pela data do passeio.", botao("csv-financeiro", "Exportar planilha", { icone: "baixar" }), bloco("Receita por semana", graficoSemanas()) + '<div class="gt-filtros">' + filtro("fin", "Período", PERIODOS) + "</div>" + parte("financeiro"));
  }

  // ---------- equipe ----------
  function paginaEquipe() {
    var l = d.E.usuarios.filter(function (u) { return u.papel !== "cliente"; });
    var PODE = [["Ver a agenda e a lista de passageiros", "Tudo", "Só as próprias noites"], ["Marcar presença e receber", "Sim", "Só nas próprias noites"], ["Fazer e cancelar reservas", "Sim", "Só nas próprias noites"], ["Cancelar ou remarcar uma noite", "Sim", "Só as próprias noites"], ["Fazer relatório e mandar recado ao grupo", "Sim", "Só nas próprias noites"], ["Trocar o guia de uma noite", "Sim", "Pede para a dona"], ["Abrir noites, mudar preços e vagas", "Sim", "Não"], ["Ver clientes, financeiro e registros", "Sim", "Não"], ["Desfazer pagamento", "Sim", "Não"]];
    return pagina("Equipe", "Quem trabalha na agência e o que cada pessoa pode fazer.", botao("novo-guia", "Convidar guia", { icone: "novo" }), '<ul class="gt-equipe">' + l.map(function (u) {
      var prox = d.E.sessoes.filter(function (s) { return s.guiaId === u.id && s.status === "aberta" && d.futura(s); }), fora = u.ativo === false;
      return '<li class="' + (fora ? "fora" : "") + '"><div class="gt-guia">' + rosto(u, 64) + "<div><h2>" + d.esc(u.nome) + "</h2><p>" + (u.papel === "dono" ? "Dona" : "Guia") + (fora ? ", sem acesso" : "") + "</p></div></div><p>" + d.esc(u.email) + "<br>" + d.esc(u.telefone) + '</p><dl class="sis-linhas"><div><dt>Noites na agenda</dt><dd>' + prox.length + "</dd></div><div><dt>Próxima</dt><dd>" + (prox[0] ? '<a href="' + link(prox[0]) + '">' + curta(prox[0].data) + "</a>" : "Nenhuma") + "</dd></div><div><dt>Folgas</dt><dd>" + (Campo.folgas(u).map(dm).join(", ") || "Nenhuma") + "</dd></div></dl>" + (u.papel === "guia" ? '<div class="acoes">' + (fora ? botao("acesso", "Devolver acesso", { id: u.id, valor: "sim" }) : botao("acesso", "Retirar acesso", { id: u.id, classe: "btn--perigo" })) + "</div>" : "") + "</li>";
    }).join("") + "</ul>" + bloco("Últimos relatórios", ultimosRelatorios()) + bloco("Permissões", tabela(["Ação", "Dona", "Guia"], PODE, "Permissões por papel")));
  }

  function ultimosRelatorios() {
    var l = d.E.sessoes.filter(function (s) { return s.relatorio; }).sort(function (a, b) { return a.data < b.data ? 1 : -1; }).slice(0, 5);
    return l.length ? tabela(["Noite", "Guia", "Céu", "O que o grupo viu"], l.map(function (s) { var g = pessoa(s.relatorio.por); return ['<a class="gt-abre" href="' + link(s) + '">' + curta(s.data) + "</a><small>" + d.esc(passeio(s).nome) + "</small>", d.esc(g ? g.nome : ""), R.CEU_REAL[s.relatorio.ceu], d.esc(s.relatorio.visto) + (s.relatorio.ocorrencia ? '<small class="gt-falta">Atenção: ' + d.esc(s.relatorio.ocorrencia) + "</small>" : "")]; }), "Últimos relatórios") : vazio("Nenhum relatório ainda", "Os guias enviam depois de cada noite.");
  }

  // ---------- céu ----------
  function alertas() {
    var l = ruins(), ds = []; for (var i = 0; i < 10; i++) ds.push(dias(i));
    return pagina("Céu e alertas", "As próximas dez noites em cada lugar. Os quadros com contorno têm saída marcada.", '<button class="btn" type="button" data-acao="rodar-alertas">Verificar agora</button>',
      bloco("Previsão por lugar", '<div class="gt-mapa" tabindex="0" role="region" aria-label="Previsão das próximas dez noites"><table><thead><tr><th scope="col">Lugar</th>' + ds.map(function (x) { return '<th scope="col">' + n1(x, { weekday: "short" }) + "<small>" + dm(x) + "</small></th>"; }).join("") + "</tr></thead><tbody>" + Object.keys(d.destinos).map(function (k) {
        return '<tr><th scope="row">' + d.esc(d.destinos[k].nome) + "</th>" + ds.map(function (x) { var n = C.nota(k, C.deIso(x)), lv = C.nivel(n), s = sessoes(function (y) { return y.data === x && y.destino === k && y.status === "aberta"; })[0], dentro = "<b>" + C.fmt(n) + "</b><small>" + { bom: "Bom", medio: "Médio", ruim: "Fechado" }[lv] + "</small>"; return '<td class="' + lv + '">' + (s ? '<a href="' + link(s) + '" aria-label="' + d.esc(passeio(s).nome) + ", " + curta(x) + ", nota " + C.fmt(n) + '">' + dentro + "</a>" : "<span>" + dentro + "</span>") + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>") +
      bloco("Noites abaixo do limite", l.length ? '<ul class="gt-tarefas gt-ruins">' + l.map(function (s) { return "<li><div>" + ceu(s) + "<span><b>" + d.esc(passeio(s).nome) + "</b><small>" + curta(s.data) + ", " + pes(R.ocupadas(d.E, s.id)) + '</small></span><span class="gt-acoes"><a class="btn btn--sm" href="' + link(s) + '">Ver a noite</a><button class="btn btn--sm btn--perigo" type="button" data-acao="abrir-cancelar" data-id="' + s.id + '">Cancelar ou remarcar</button></span></div></li>'; }).join("") + "</ul>" : vazio("Nenhuma noite em risco", "Nos próximos 7 dias, as noites com reserva estão acima de " + C.fmt(d.E.config.limite) + ".")) +
      '<div class="gt-grade">' + bloco("Limite do alerta", dona() ? '<form data-gtf="limite">' + texto("limite", "Avisar quando a nota ficar abaixo de", d.E.config.limite, 'type="number" min="1" max="9" step="0.5" required') + '<p class="erro" data-erro hidden></p><button class="btn" type="submit">Salvar limite</button></form>' : "<p>A dona definiu o limite em " + C.fmt(d.E.config.limite) + ".</p>") +
      bloco("Quem recebe os alertas", '<ul class="gt-canais">' + equipe().filter(function (m) { return dona() || m.id === d.u.id; }).map(function (m) { return "<li><b>" + d.esc(m.nome) + "</b>" + [["email", "E-mail"], ["whatsapp", "WhatsApp"]].map(function (c) { return '<label class="sis-chave"><span>' + c[1] + '</span><input type="checkbox" data-acao="alerta-canal" data-id="' + m.id + '" data-canal="' + c[0] + '"' + (m.alertas[c[0]] ? " checked" : "") + ' aria-label="' + c[1] + " para " + d.esc(m.nome) + '"></label>'; }).join("") + "</li>"; }).join("") + "</ul>") + "</div>");
  }

  // ---------- mensagens, atividades, configurações ----------
  function mensagensCorpo() {
    var l = d.E.mensagens.filter(function (m) { return (!f.canal || m.canal === f.canal) && (!f.msg.trim() || achaTexto(m.para + " " + m.assunto + " " + m.texto, f.msg)); });
    return (l.length ? '<ul class="gt-mensagens">' + fatia(l).map(function (m) { return "<li><details><summary>" + icone(m.canal === "email" ? "mensagens" : "zap") + duas(d.esc(semIso(m.assunto)), "Para " + d.esc(m.para)) + "<time>" + d.fmtHora(m.em) + "</time></summary><p>" + d.esc(semIso(m.texto)) + "</p></details></li>"; }).join("") + "</ul>" : vazio("Nenhuma mensagem", "Confirmações, lembretes e alertas aparecem aqui.")) + paginas(l.length);
  }
  function mensagens() { return pagina("Mensagens", "Tudo que o sistema enviou. Na demonstração, nada sai de verdade.", "", '<div class="gt-filtros">' + filtroBusca("msg", "Buscar", "Cliente ou assunto") + filtro("canal", "Canal", [["", "Todos"], ["email", "E-mail"], ["whatsapp", "WhatsApp"]]) + "</div>" + parte("mensagens")); }
  function listaAtividades(l) {
    return l.length ? '<ul class="gt-registro">' + l.map(function (a) { var u = pessoa(a.usuarioId); return "<li>" + (u ? rosto(u, 36) : "") + duas(d.esc(a.texto), d.esc(u ? u.nome : "Sistema") + ", " + d.esc(a.area.toLowerCase())) + "<time>" + d.fmtHora(a.em) + "</time></li>"; }).join("") + "</ul>" : vazio("Nada registrado ainda", "Cada mudança feita pela equipe fica guardada aqui, com nome e hora.");
  }
  function atividadesCorpo() { var l = d.E.auditoria.filter(function (a) { return !f.area || a.area === f.area; }); return listaAtividades(fatia(l)) + paginas(l.length); }
  function atividades() { return pagina("Atividades", "Quem mudou o quê e quando. Ninguém consegue apagar.", "", '<div class="gt-filtros">' + filtro("area", "Assunto", [["", "Todos"]].concat(["Agenda", "Reservas", "Pagamento", "Presença", "Passeios", "Clientes", "Equipe", "Configurações"].map(function (x) { return [x, x]; }))) + "</div>" + parte("atividades")); }
  function ajustes() {
    var a = d.E.config.agencia;
    return pagina("Configurações", "Dados da agência, regras em vigor e cópia dos dados.", "", '<div class="gt-grade">' + bloco("Dados da agência", '<form data-gtf="agencia">' + texto("nome", "Nome", a.nome, 'required maxlength="60"') + texto("telefone", "WhatsApp", a.telefone, 'type="tel" required') + texto("email", "E-mail de contato", a.email, 'type="email" required') + '<p class="gt-fraco">Aparecem no topo da lista de passageiros impressa.</p><p class="erro" data-erro hidden></p><button class="btn btn--pri" type="submit">Salvar dados</button></form>') +
      bloco("Regras em vigor", '<dl class="sis-linhas"><div><dt>Cancelamento grátis</dt><dd>Até ' + R.PRAZO_CANCELAMENTO_H + "h antes</dd></div><div><dt>Com céu abaixo de " + R.NOTA_RUIM + "</dt><dd>Até a hora do passeio</dd></div><div><dt>Pessoas por reserva</dt><dd>Até " + R.MAX_PESSOAS + "</dd></div><div><dt>Link de remarcação</dt><dd>Vale " + R.VALIDADE_LINK_DIAS + " dias</dd></div><div><dt>Alerta de céu</dt><dd>Abaixo de " + C.fmt(d.E.config.limite) + "</dd></div></dl>") + "</div>" +
      '<div class="gt-grade">' + bloco("Cópia dos dados", "<p>Um arquivo com passeios, agenda, reservas e clientes. Tem dados pessoais: guarde em lugar seguro.</p>" + botao("copia", "Baixar cópia", { icone: "baixar" })) + bloco("Demonstração", '<p>Duas pessoas disputam a última vaga: só uma consegue. Os dados de verdade não mudam.</p><div class="acoes"><button class="btn" type="button" data-acao="teste-vaga">Testar última vaga</button><button class="btn btn--perigo" type="button" data-gt="zerar">Recomeçar demonstração</button></div><div data-teste aria-live="polite"></div>') + "</div>");
  }
  function mais() { return pagina("Todas as telas", "", "", '<ul class="gt-mais">' + MENU.filter(permitido).map(function (m) { return '<li><a href="#/painel' + (m[0] ? "/" + m[0] : "") + '">' + icone(m[2]) + m[1] + "</a></li>"; }).join("") + '</ul><div class="acoes"><a class="btn" href="#/">Ver o site</a><button class="btn" type="button" data-acao="sair">Sair da conta</button></div>'); }

  // ---------- janelas ----------
  function janela(html, foco) {
    var j = document.getElementById("janela");
    j.innerHTML = '<div class="gt-janela">' + html + "</div>"; j.setAttribute("aria-labelledby", "gt-jt");
    if (!j.open) { j.showModal(); if (window.Movimento) Movimento.abrirJanela(j); }
    j.scrollTop = 0;
    if (foco) { var el = j.querySelector(foco); if (el) el.focus(); }
  }
  function fechar() { var j = document.getElementById("janela"); if (j.open) j.close(); }
  function formulario(tipo, titulo, campos, enviar, id, campo) { janela('<form ' + (campo ? 'data-cpf="' + campo : 'data-gtf="' + tipo) + '"' + (id ? ' data-id="' + id + '"' : "") + ' novalidate><h2 id="gt-jt">' + titulo + "</h2>" + campos + '<p class="erro" role="alert" data-erro hidden></p><div class="acoes"><button class="btn btn--pri" type="submit">' + enviar + "</button>" + botao("fechar", "Voltar") + "</div></form>"); }
  function novaNoite(data) {
    var p = d.E.passeios[0];
    formulario("noite", "Abrir nova noite", escolha("passeioId", "Passeio", opPasseios(), p.id) + '<div class="gt-par">' + texto("data", "Data", data || "", 'type="date" min="' + hoje() + '" required') + texto("hora", "Horário", p.hora, 'type="time" required') + texto("vagas", "Vagas", p.vagas, 'type="number" min="1" max="30" required') + escolha("semanas", "Repetir", [[1, "Só esta noite"], [4, "Toda semana, 4 vezes"], [8, "Toda semana, 8 vezes"], [12, "Toda semana, 12 vezes"]], 1) + "</div>" + escolha("guiaId", "Guia", opGuias(), p.guiaId) + '<div data-previa aria-live="polite"></div>', "Abrir noite");
    previa();
  }
  function previa() { // mostra o céu e o conflito de guia antes de enviar
    var fm = document.querySelector('[data-gtf="noite"]'), cx = fm && fm.querySelector("[data-previa]");
    if (!cx) return;
    var p = R.achar(d.E.passeios, fm.passeioId.value), dt = fm.data.value;
    if (!dt) { cx.innerHTML = ""; return; }
    var o = R.erroGuia(d.E, fm.guiaId.value, dt);
    cx.innerHTML = '<p class="gt-previa">' + ceu({ destino: p.destino, data: dt }) + "<span>Previsão para " + curta(dt) + "</span></p>" + (o ? '<p class="gt-falta">' + d.esc(o) + "</p>" : "");
  }
  function editarNoite(id) {
    var s = R.achar(d.E.sessoes, id), oc = R.ocupadas(d.E, id);
    formulario("editar-noite", "Editar noite", "<p>" + d.esc(passeio(s).nome) + ", " + curta(s.data) + '</p><div class="gt-par">' + texto("hora", "Horário", s.hora, 'type="time" required') + texto("vagas", "Vagas", s.vagas, 'type="number" min="' + Math.max(1, oc) + '" max="30" required') + "</div>" + escolha("guiaId", "Guia", opGuias(), s.guiaId) + '<p class="gt-fraco">' + (oc ? "Mudar o horário avisa as " + oc + " pessoas por e-mail. " : "") + (oc ? "Para parar de vender, deixe " + oc + " vagas." : "") + "</p>", "Salvar", id);
  }
  function editarPasseio(id) {
    var p = R.achar(d.E.passeios, id);
    formulario("passeio", d.esc(p.nome), '<div class="gt-par">' + texto("preco", "Preço por pessoa (R$)", p.preco, 'type="number" min="1" max="5000" step="1" required') + texto("vagas", "Vagas por noite", p.vagas, 'type="number" min="1" max="30" required') + "</div>" + escolha("guiaId", "Guia principal", opGuias(), p.guiaId) + campo("resumo", "Descrição no site", '<textarea id="gt-resumo" name="resumo" rows="3" maxlength="200" required>' + d.esc(p.resumo) + "</textarea>") + '<p class="gt-fraco">O preço novo vale só para reservas novas. Vagas e guia valem para as noites que você abrir daqui em diante.</p>', "Salvar", id);
  }
  function novaReserva(clienteId) {
    var l = sessoes(function (s) { return s.status === "aberta" && d.futura(s) && R.vagasLivres(d.E, s) > 0; });
    if (!l.length) return d.toast("Não há noites com vaga. Abra uma na agenda.", true);
    var cs = d.E.usuarios.filter(function (u) { return u.papel === "cliente" && (dona() || d.E.reservas.some(function (r) { return r.clienteId === u.id && minha(sessao(r)); })); }).sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt-BR"); });
    var aqui = aba === "sessao" && location.hash.split("/")[3];
    formulario("reserva", "Nova reserva", escolha("sessaoId", "Noite", l.map(function (s) { var v = R.vagasLivres(d.E, s); return [s.id, curta(s.data) + ", " + passeio(s).nome + " (" + v + (v === 1 ? " vaga" : " vagas") + ")"]; }), aqui) + escolha("clienteId", "Cliente", [["", "Cliente novo"]].concat(cs.map(function (c) { return [c.id, c.nome]; })), clienteId || "") +
      '<div class="gt-novo"' + (clienteId ? " hidden" : "") + ">" + texto("nome", "Nome completo", "", 'autocomplete="off"') + '<div class="gt-par">' + texto("email", "E-mail", "", 'type="email" autocomplete="off"') + texto("telefone", "WhatsApp", "", 'type="tel" placeholder="(62) 99999-0000" autocomplete="off"') + "</div></div>" + escolha("pessoas", "Pessoas", [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return [n, n]; }), 1) + '<p class="gt-fraco">A confirmação vai por e-mail. O pagamento é no local.</p>', "Confirmar reserva");
  }
  function receber(id) {
    var r = R.achar(d.E.reservas, id);
    formulario("receber", "Receber pagamento", "<p>" + d.esc(pessoa(r.clienteId).nome) + ", " + pes(r.pessoas) + '</p><p class="sis-total">' + d.reais(R.valor(d.E, r)) + '</p><fieldset class="gt-formas"><legend>Como pagou</legend>' + Object.keys(R.FORMAS).map(function (k, i) { return '<label><input type="radio" name="forma" value="' + k + '"' + (i ? "" : " checked") + "><span>" + R.FORMAS[k] + "</span></label>"; }).join("") + "</fieldset>", "Registrar pagamento", id);
  }
  function confirmar(titulo, textoP, gt, id, rot) { janela('<h2 id="gt-jt">' + titulo + "</h2><p>" + textoP + '</p><div class="acoes">' + botao(gt, rot, { id: id, classe: "btn--perigo" }) + botao("fechar", "Voltar") + "</div>"); }
  function buscar() {
    janela('<h2 id="gt-jt" class="sr">Buscar no sistema</h2><div class="campo"><label for="gt-palavra">Buscar no sistema</label><input id="gt-palavra" type="search" autocomplete="off" placeholder="' + (dona() ? "Nome do cliente, data ou tela" : "Data ou tela") + '" data-gt-palavra></div><div data-gt-achados aria-live="polite">' + achados("") + "</div>", "[data-gt-palavra]");
  }
  function achados(q) {
    var l = [];
    MENU.filter(permitido).forEach(function (m) { if (!q.trim() || achaTexto(m[1], q)) l.push([m[2], m[1], "Tela", "#/painel" + (m[0] ? "/" + m[0] : "")]); });
    if (q.trim().length > 1) {
      if (dona()) d.E.usuarios.forEach(function (u) { if (u.papel === "cliente" && achaTexto(u.nome + " " + u.email + " " + u.telefone, q)) l.push(["clientes", d.esc(u.nome), "Cliente, " + d.esc(u.email), "#/painel/cliente/" + u.id]); });
      sessoes(d.futura).forEach(function (s) { if (achaTexto(passeio(s).nome + " " + curta(s.data) + " " + dm(s.data), q)) l.push(["agenda", d.esc(passeio(s).nome), "Noite de " + curta(s.data), link(s)]); });
    }
    return l.length ? '<ul class="gt-achados">' + l.slice(0, 8).map(function (x) { return '<li><a data-gt="fechar-link" href="' + x[3] + '">' + icone(x[0]) + duas(x[1], x[2]) + "</a></li>"; }).join("") + "</ul>" : vazio("Nada encontrado", "Tente parte do nome ou a data, como 25/12.");
  }

  // ---------- arquivos ----------
  function baixar(nome, conteudo, tipo) {
    var a = document.createElement("a"), u = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  }
  // Planilha para Excel em português. Texto que começa com = + - @ ganha um apóstrofo, para nunca virar fórmula.
  function celula(v) { v = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }
  function planilha(nome, linhas) { baixar("trilha-celeste-" + nome + "-" + hoje() + ".csv", "\ufeff" + linhas.map(function (l) { return l.map(celula).join(";"); }).join("\r\n"), "text/csv;charset=utf-8"); d.toast("Planilha com " + (linhas.length - 1) + " linhas baixada."); }
  function linhaReserva(r) { var c = pessoa(r.clienteId), s = sessao(r); return [c.nome, c.email, c.telefone, passeio(s).nome, dm(s.data) + "/" + s.data.slice(0, 4), s.hora, r.pessoas, R.valor(d.E, r), r.pagamento ? R.FORMAS[r.pagamento.forma] : "", d.STATUS[d.statusDe(r)]]; }
  var TITULOS = ["Cliente", "E-mail", "WhatsApp", "Passeio", "Data", "Hora", "Pessoas", "Valor (R$)", "Pagamento", "Situação"];

  // ---------- telas ----------
  var PARTES = { agenda: agendaCorpo, reservas: reservasCorpo, clientes: clientesCorpo, financeiro: financeiroCorpo, mensagens: mensagensCorpo, atividades: atividadesCorpo };
  var TELAS = { "": visao, agenda: agenda, sessao: noite, reservas: reservas, clientes: clientes, cliente: cliente, passeios: passeios, financeiro: financeiro, equipe: paginaEquipe, alertas: alertas, mensagens: mensagens, atividades: atividades, ajustes: ajustes, mais: mais, historico: function () { return Campo.historico(); }, perfil: function () { return Campo.perfil(); } };
  // O que a área do guia (campo.js) usa daqui.
  var AJUDA = { dados: function () { return d; }, pedido: function (k) { return params && params.get(k); }, hoje: hoje, dias: dias, curta: curta, hora: hora, pes: pes, maiuscula: maiuscula, passeio: passeio, pessoa: pessoa, sessoes: sessoes, das: das, link: link, tarefas: tarefas,
    icone: icone, duas: duas, medidor: medidor, vazio: vazio, bloco: bloco, campo: campo, texto: texto, escolha: escolha, botao: botao, tabela: tabela, kpi: kpi, ceu: ceu, situacao: situacao, pagamento: pagamento, pagina: pagina, proxima: proxima, listaCurta: listaCurta, listaTarefas: listaTarefas, formulario: formulario, feito: feito };
  function tela(dados, partes, p) {
    d = dados; params = p;
    var nova = { sessoes: "agenda" }[partes[1]] || partes[1] || "", item = MENU.filter(function (m) { return m[0] === nova; })[0];
    if (!Object.prototype.hasOwnProperty.call(TELAS, nova)) return null;
    if (nova !== aba) f = Object.assign({}, ZERO); // cada tela começa com os filtros limpos
    aba = nova;
    Campo.usar(AJUDA);
    if (dona() && item && item[4] === 2) return pagina("Esta tela é dos guias", "Os relatórios da equipe ficam em Equipe.", '<a class="btn" href="#/painel/equipe">Ver equipe</a>', "");
    if (!dona() && ((item && !permitido(item)) || nova === "cliente")) return pagina("Só a dona abre esta tela", "Você vê as suas noites, reservas e alertas.", '<a class="btn" href="#/painel">Voltar ao início</a>', "");
    return TELAS[nova](partes[2]);
  }

  // Depois de uma ação: salva, avisa, redesenha e devolve o foco para perto de onde a pessoa estava.
  function feito(res, texto, form) {
    if (!res.ok) { if (form) { var e = form.querySelector("[data-erro]"); e.textContent = res.erro; e.hidden = false; } else d.toast(res.erro, true); return false; }
    fechar(); d.salvar(); d.toast(texto); d.redesenhar();
    return true;
  }
  function noSistema() { return d && document.body.classList.contains("modo-gestao"); }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-gt]");
    if (!b || !noSistema()) return;
    var a = b.dataset.gt, id = b.dataset.id, v = b.dataset.valor, eu = d.u.id;
    if (a === "fechar" || a === "fechar-link") fechar();
    else if (a === "buscar") buscar();
    else if (a === "nova-reserva") novaReserva(id);
    else if (a === "nova-noite") novaNoite(v);
    else if (a === "editar-noite") editarNoite(id);
    else if (a === "editar-passeio") editarPasseio(id);
    else if (a === "novo-guia") formulario("guia", "Convidar guia", texto("nome", "Nome completo", "", "required") + texto("email", "E-mail", "", 'type="email" required') + texto("telefone", "WhatsApp", "", 'type="tel" placeholder="(62) 99999-0000" required') + '<p class="gt-fraco">A pessoa recebe um link para criar a própria senha.</p>', "Enviar convite");
    else if (a === "reserva") janelaReserva(id);
    else if (a === "receber") receber(id);
    else if (a === "presenca") feito(R.marcarPresenca(d.E, { reservaId: id, usuarioId: eu, presenca: v }), "Presença atualizada.");
    else if (a === "desfazer") confirmar("Desfazer o pagamento?", "A reserva volta para a lista de pagamentos a conferir. A mudança fica registrada em Atividades.", "desfazer-sim", id, "Desfazer pagamento");
    else if (a === "desfazer-sim") feito(R.desfazerPagamento(d.E, { reservaId: id, usuarioId: eu }), "Pagamento desfeito.");
    else if (a === "cancelar-reserva") { var r = R.achar(d.E.reservas, id); confirmar("Cancelar a reserva de " + d.esc(pessoa(r.clienteId).nome) + "?", pes(r.pessoas) + " em " + curta(sessao(r).data) + ". As vagas voltam para a agenda. Não dá para desfazer.", "cancelar-sim", id, "Cancelar reserva"); }
    else if (a === "cancelar-sim") {
      var rc = R.achar(d.E.reservas, id), cli = pessoa(rc.clienteId), sc = sessao(rc), res = R.cancelarReserva(d.E, { reservaId: id, usuarioId: eu });
      if (res.ok) R.mensagem(d.E, "email", cli.email, "Reserva cancelada", "A agência cancelou sua reserva de " + dm(sc.data) + ". Nada foi cobrado. Se tiver dúvida, fale com a gente.", new Date());
      feito(res, "Reserva cancelada. " + nome1(cli) + " vai receber o aviso por e-mail.");
    }
    else if (a === "acesso") { if (v) feito(R.mudarAcesso(d.E, { guiaId: id, usuarioId: eu, ativo: true }), "Acesso devolvido."); else confirmar("Retirar o acesso de " + d.esc(pessoa(id).nome) + "?", "A pessoa não entra mais no sistema. O histórico dela continua guardado.", "acesso-nao", id, "Retirar acesso"); }
    else if (a === "acesso-nao") { var ra = R.mudarAcesso(d.E, { guiaId: id, usuarioId: eu, ativo: false }); if (!ra.ok) fechar(); feito(ra, "Acesso retirado."); }
    else if (a === "recusar-troca") feito(R.recusarTroca(d.E, { sessaoId: id, usuarioId: eu }), "Pedido recusado. O guia recebe o aviso por e-mail.");
    else if (a === "zerar") janela('<h2 id="gt-jt">Recomeçar a demonstração?</h2><p>Tudo que você mudou neste navegador volta ao começo.</p><div class="acoes"><button class="btn btn--perigo" type="button" data-acao="recomecar" data-gt="fechar">Recomeçar</button>' + botao("fechar", "Voltar") + "</div>");
    else if (a === "imprimir") window.print();
    else if (a === "mes") { f.mes = Math.max(-2, Math.min(6, f.mes + Number(v))); atualizar("agenda"); refocar(a, v); }
    else if (a === "modo") { f.modo = v; atualizar("agenda"); refocar(a, v); }
    else if (a === "pagina") { f.pagina = Math.max(1, f.pagina + Number(v)); atualizar(aba); refocar(a, v); var topo = document.querySelector("[data-gt-parte]").getBoundingClientRect().top; if (topo < 0) window.scrollBy({ top: topo - 24, behavior: "instant" }); }
    else if (!R.ehDona(d.E, eu)) return; // daqui para baixo só a dona: arquivos com dados do negócio
    else if (a === "csv-reservas") planilha("reservas", [TITULOS].concat(reservasFiltradas().map(linhaReserva)));
    else if (a === "csv-financeiro") { var i = intervalo(); planilha("financeiro", [TITULOS].concat(d.E.reservas.filter(function (x) { var s = sessao(x); return s.data >= i[0] && s.data <= i[1] && R.ativa(x); }).map(linhaReserva))); }
    else if (a === "csv-clientes") planilha("clientes", [["Cliente", "E-mail", "WhatsApp", "Passeios feitos", "Já pagou (R$)", "Última visita"]].concat(d.E.usuarios.filter(function (u) { return u.papel === "cliente"; }).map(function (c) { var x = fichaCliente(c); return [c.nome, c.email, c.telefone, x.feitas, x.gasto, x.ult ? dm(x.ult) + "/" + x.ult.slice(0, 4) : ""]; })));
    else if (a === "copia") {
      baixar("trilha-celeste-copia-" + hoje() + ".json", JSON.stringify({ geradaEm: new Date().toISOString(), passeios: d.E.passeios, sessoes: d.E.sessoes, reservas: d.E.reservas.map(function (x) { var y = Object.assign({}, x); delete y.proposta; return y; }), usuarios: d.E.usuarios }, null, 2), "application/json");
      R.auditar(d.E, eu, "Configurações", "Baixou uma cópia dos dados"); d.salvar(); d.toast("Cópia baixada.");
    }
  });
  function refocar(a, v) { var el = document.querySelector('[data-gt="' + a + '"][data-valor="' + v + '"]'); if (el && el.disabled) el = el.parentElement.querySelector("button:not(:disabled)"); if (el) el.focus(); }

  document.addEventListener("input", function (e) {
    if (!noSistema()) return;
    var t = e.target;
    if (t.hasAttribute("data-gt-palavra")) { document.querySelector("[data-gt-achados]").innerHTML = achados(t.value); return; }
    if (t.dataset.gtx) { f[t.dataset.gtx] = t.value; f.pagina = 1; atualizar(aba); }
  });
  document.addEventListener("change", function (e) {
    var fm = noSistema() && e.target.form, tipo = fm && fm.dataset.gtf;
    if (tipo === "noite") {
      if (e.target.name === "passeioId") { var p = R.achar(d.E.passeios, e.target.value); fm.hora.value = p.hora; fm.vagas.value = p.vagas; fm.guiaId.value = p.guiaId; }
      previa();
    } else if (tipo === "reserva" && e.target.name === "clienteId") fm.querySelector(".gt-novo").hidden = !!e.target.value;
  });
  document.addEventListener("keydown", function (e) {
    if (!noSistema()) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (!document.getElementById("janela").open) buscar(); }
    else if (e.key === "Enter" && e.target.hasAttribute("data-gt-palavra")) { var um = document.querySelector(".gt-achados a"); if (um) um.click(); }
  });

  document.addEventListener("submit", function (e) {
    var fm = e.target, tipo = fm.dataset.gtf, res;
    if (!tipo || !noSistema()) return;
    e.preventDefault();
    var c = { usuarioId: d.u.id, agora: new Date() }, id = fm.dataset.id;
    new FormData(fm).forEach(function (v, k) { c[k] = String(v); });
    if (tipo === "noite") {
      res = R.criarSessoes(d.E, c);
      feito(res, res.ok && (res.criadas.length === 1 ? "Noite aberta." : res.criadas.length + " noites abertas.") + (res.puladas && res.puladas.length ? " Puladas por conflito: " + res.puladas.map(dm).join(", ") + "." : ""), fm);
    } else if (tipo === "editar-noite") { c.sessaoId = id; res = R.editarSessao(d.E, c); feito(res, res.mudou ? "Noite atualizada." + (res.avisados ? " " + res.avisados + (res.avisados === 1 ? " cliente avisado" : " clientes avisados") + " do novo horário." : "") : "Nada mudou.", fm); }
    else if (tipo === "passeio") { c.passeioId = id; feito(R.editarPasseio(d.E, c), "Passeio atualizado no site.", fm); }
    else if (tipo === "reserva") {
      if (!sessoes(function (s) { return s.id === c.sessaoId; }).length) return;
      res = R.reservarPelaEquipe(d.E, c); feito(res, res.ok && "Reserva confirmada para " + res.cliente.nome + ".", fm);
    }
    else if (tipo === "receber") { c.reservaId = id; feito(R.registrarPagamento(d.E, c), "Pagamento registrado.", fm); }
    else if (tipo === "nota") { c.clienteId = id; feito(R.salvarNota(d.E, c), "Anotação salva.", fm); }
    else if (tipo === "guia") feito(R.convidarGuia(d.E, c), "Convite enviado.", fm);
    else if (tipo === "limite" || tipo === "agencia") {
      res = { ok: true };
      var lim = Number(c.limite);
      if (!R.ehDona(d.E, d.u.id)) res = { ok: false, erro: "Só a dona muda isso." };
      else if (tipo === "limite" && !(lim >= 1 && lim <= 9)) res = { ok: false, erro: "O limite vai de 1 a 9." };
      else if (tipo === "agencia" && (c.nome.trim().length < 3 || !R.telefoneOk(c.telefone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim()))) res = { ok: false, erro: "Confira o nome, o WhatsApp com DDD e o e-mail." };
      if (res.ok && tipo === "limite") { d.E.config.limite = lim; R.auditar(d.E, d.u.id, "Configurações", "Mudou o limite do alerta para " + C.fmt(lim)); }
      if (res.ok && tipo === "agencia") { d.E.config.agencia = { nome: c.nome.trim(), telefone: c.telefone.trim(), email: c.email.trim() }; R.auditar(d.E, d.u.id, "Configurações", "Atualizou os dados da agência"); }
      feito(res, "Salvo.", fm);
    }
  });

  window.Gestao = { tela: tela, lateral: lateral };
})();
