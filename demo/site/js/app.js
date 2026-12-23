/*
 * Trilha Celeste: o site da agência, a área do cliente e o sistema da agência num sistema só.
 * Roteamento por hash (#/passeios, #/painel...). Cada tela é uma função que devolve HTML.
 * Os cliques e formulários são tratados por delegação, com data-acao e data-form.
 */
(function () {
  var C = window.Ceu, R = window.Regras, D = window.Dados;
  var E = D.carregar();
  var ui = { noiteSel: 0, destinoLocal: "sao-jorge", noiteLocal: 0 };

  // Confere o céu: avisa a equipe das noites ruins e os clientes que pediram para saber se melhorou.
  function conferirCeu() {
    E.vigias = E.vigias || []; E.melhoras = E.melhoras || {}; C.melhoras = E.melhoras;
    return R.verificarAlertas(E, agora(), notaSessao) + R.verificarMelhoras(E, agora(), notaSessao);
  }

  // ---------- utilidades ----------
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel) { return document.querySelector(sel); }
  function salvar() { D.salvar(E); }
  function eu() { var u = E.logado ? R.achar(E.usuarios, E.logado) : null; return u && u.ativo !== false ? u : null; } // quem perdeu o acesso sai na hora
  function agora() { return new Date(); }
  function hojeIso() { return C.iso(C.dia(agora())); }
  function fmtData(iso, longo) { return C.deIso(iso).toLocaleDateString("pt-BR", longo ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric", month: "short" }); }
  function fmtHora(isoCompleto) { return new Date(isoCompleto).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); }
  function reais(v) { return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }); }
  function notaSessao(s) { return C.nota(s.destino, C.deIso(s.data)); }
  function passeioDe(s) { return R.achar(E.passeios, s.passeioId); }
  function futura(s) { return R.inicioSessao(s) > agora(); }
  function chipNota(n) { var lv = C.nivel(n); return '<span class="chip chip--' + lv + '"><i class="ponto-' + lv + '" aria-hidden="true"></i><span class="nota">' + C.fmt(n) + "</span>" + C.PALAVRA[lv] + "</span>"; }
  function chipVagas(s) {
    if (s.status === "cancelada") return '<span class="chip chip--ruim">Cancelada</span>';
    var l = R.vagasLivres(E, s);
    return l === 0 ? '<span class="chip chip--ruim">Lotado</span>' : '<span class="chip ' + (l <= 2 ? "chip--medio" : "chip--bom") + '">' + (l === 1 ? "Última vaga" : l + " vagas") + "</span>";
  }
  function primeiroNome(u) { return u.nome.split(" ")[0]; }
  function icone(nome) {
    var P = {
      alerta: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
      zap: '<path d="M3 21l1.6-4.8A8.5 8.5 0 1 1 7.8 19.4Z"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
      email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/>'
    };
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[nome] + "</svg>";
  }
  function toast(texto, erro) {
    var t = document.createElement("div");
    t.className = "toast" + (erro ? " toast--erro" : "");
    t.textContent = texto;
    $("#toasts").appendChild(t);
    if (window.Movimento) Movimento.entrarAviso(t);
    setTimeout(function () { if (window.Movimento) Movimento.sairAviso(t); else t.remove(); }, 4200);
  }
  function zap(usuario, texto) {
    R.mensagem(E, "whatsapp", usuario.telefone + " (" + usuario.nome + ")", "WhatsApp", texto, agora());
    salvar();
    toast("Mensagem pronta para o WhatsApp de " + primeiroNome(usuario) + ". Na versão real, abre o WhatsApp.");
  }

  // ---------- widget da nota do céu ----------
  function noitesDe(destino) {
    var base = C.dia(agora()), dias = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    return [0, 1, 2, 3, 4, 5, 6].map(function (i) {
      var d = C.somaDias(base, i);
      return { data: d, dia: i === 0 ? "Hoje" : dias[d.getDay()], nota: C.nota(destino, d), lua: C.lua(d) };
    });
  }
  function widget(destino, chaveSel) {
    var ns = noitesDe(destino), sel = ui[chaveSel] || 0, n = ns[sel], lv = C.nivel(n.nota);
    return '<section class="ceu" aria-label="Nota do céu" aria-live="polite">' +
      '<p class="ceu__topo"><svg width="20" height="20" aria-hidden="true"><use href="#simbolo"/></svg>Céu ' + (sel === 0 ? "de hoje" : "de " + n.dia.toLowerCase()) + " · " + esc(D.DESTINOS[destino].nome) + "</p>" +
      '<p class="ceu__nota"><b>' + C.fmt(n.nota) + '</b><span class="muted">de 10</span></p>' +
      '<p class="ceu__frase"><i class="ponto-' + lv + '" aria-hidden="true"></i>' + C.FRASE[lv] + "</p>" +
      '<p class="small muted" style="display:flex;align-items:center;gap:8px">' + C.luaSvg(n.data, 22) + n.lua.nome + " · " + Math.round(n.lua.iluminacao * 100) + "% iluminada · escurece às 19h40</p>" +
      '<div class="noites" role="group" aria-label="Próximas noites">' + ns.map(function (x, i) {
        return '<button class="noite" type="button" data-acao="noite" data-chave="' + chaveSel + '" data-i="' + i + '" aria-pressed="' + (i === sel) + '" aria-label="' + x.dia + ", nota " + C.fmt(x.nota) + '"><span class="noite__v">' + C.fmt(x.nota) + '</span><span class="noite__t"><i class="noite__b ponto-' + C.nivel(x.nota) + '" style="height:' + Math.max(8, x.nota * 10) + '%"></i></span><span class="noite__d">' + x.dia + "</span></button>";
      }).join("") + "</div>" +
      '<p class="ceu__rodape">A nota junta nuvens, horário do escuro e a Lua. Dados de exemplo.</p></section>';
  }

  // ---------- menu, faixa da demonstração ----------
  function desenharTopo(rota) {
    var u = eu(), links = [["#/", "Início"], ["#/passeios", "Passeios"], ["#/explorar", "Explorar o céu"], ["#/sobre", "Sobre"]];
    if (!u || u.papel === "cliente") links.push(["#/cliente", "Área do cliente"]);
    if (R.ehEquipe(u)) links.push(["#/painel", "Sistema da agência"]);
    $("#menu").innerHTML = links.map(function (l) {
      var atual = l[0] === "#/" ? rota === "" : ("#/" + rota).indexOf(l[0]) === 0;
      return '<a href="' + l[0] + '"' + (atual ? ' aria-current="page"' : "") + ">" + l[1] + "</a>";
    }).join("");
    $("#topo-acoes").innerHTML = u
      ? '<span class="small muted">' + esc(primeiroNome(u)) + (R.ehEquipe(u) ? " · " + (u.papel === "dono" ? "dona" : "guia") : "") + '</span><button class="btn btn--sm" type="button" data-acao="sair">Sair</button>'
      : "";
    $("#faixa-demo").innerHTML = '<div class="wrap"><span><b>Esta cópia é só sua.</b> Mexa à vontade.</span><span class="entrar-como">Entrar como: ' +
      '<button class="btn btn--sm" type="button" data-acao="como" data-id="u-ana">Cliente Ana</button>' +
      '<button class="btn btn--sm" type="button" data-acao="como" data-id="u-marina">Dona Marina</button>' +
      '<button class="btn btn--sm" type="button" data-acao="como" data-id="u-caio">Guia Caio</button>' +
      '<button class="btn btn--sm" type="button" data-acao="ver-login">Tela de login</button>' +
      '<a class="btn btn--sm" href="#/bastidores">Como foi feito</a>' +
      '<button class="btn btn--sm" type="button" data-acao="recomecar">Recomeçar</button></span></div>';
  }

  // ---------- telas públicas ----------
  // Página inicial: a montagem fica em inicio.js; aqui só juntamos os dados de verdade.
  function telaInicio() {
    var ordem = ["u-caio", "u-marina", "u-bia"];
    return Inicio.html({
      nota: C.fmt(C.nota("sao-jorge", C.dia(agora()))),
      widget: widget("sao-jorge", "noiteSel"),
      passeios: Vitrine.lugares.map(function (l) {
        var p = R.achar(E.passeios, l.passeio);
        return p && { id: p.id, nome: p.nome, resumo: p.resumo, foto: l.foto, alt: l.alt, credito: l.credito, lugar: l.lugar,
          dados: [["Duração", p.duracao], ["Por pessoa", "R$ " + p.preco], ["Nota do céu hoje", C.fmt(C.nota(l.id, C.dia(agora())))]] };
      }).filter(Boolean),
      guias: ordem.map(function (id) { return R.achar(E.usuarios, id); }).filter(Boolean).map(function (u) {
        var passeio = E.passeios.filter(function (p) { return p.guiaId === u.id; })[0];
        var saida = E.sessoes.filter(function (s) { return s.guiaId === u.id && s.status === "aberta" && futura(s) && R.vagasLivres(E, s) > 0; })
          .sort(function (a, b) { return a.data + a.hora < b.data + b.hora ? -1 : 1; })[0];
        var cartoes = [];
        if (passeio) cartoes.push({ rotulo: "Passeio que guia", texto: passeio.nome, href: "#/passeio/" + passeio.id, botao: "Ver o passeio" });
        if (saida) cartoes.push({ rotulo: "Próxima saída com vaga", texto: saida.data.split("-").reverse().slice(0, 2).join("/") + ", às " + saida.hora, href: "#/reservar/" + saida.id, botao: "Reservar" });
        if (!passeio) cartoes.push({ rotulo: "Fundação da agência", texto: "Conheça a nossa história", href: "#/sobre", botao: "Conhecer" },
          { rotulo: "Astronomia", texto: "Quais planetas dá para ver hoje", href: "#/explorar#planetas", botao: "Ver planetas" });
        cartoes.push({ rotulo: "Ficou com dúvida?", texto: "Fale com " + primeiroNome(u), botao: "Entre em contato" });
        return { id: u.id, nome: u.nome, cartoes: cartoes };
      })
    });
  }

  // Passeios: as páginas são montadas em passeios.js com os dados de verdade.
  function dadosPasseios() {
    return { E: E, destinos: D.DESTINOS, esc: esc, reais: reais, fmtData: fmtData, futura: futura, iconeZap: icone("zap") };
  }
  function telaPasseios() {
    var d = dadosPasseios();
    d.destinosHtml = Vitrine.destinos(function (id) { return C.fmt(C.nota(id, C.dia(agora()))); });
    return Passeios.tela(d);
  }

  // ---------- Céu local (a página "Explorar o céu" fica em explorar.js) ----------
  function telaLocal() {
    var dest = ui.destinoLocal, ns = noitesDe(dest), sel = ui.noiteLocal || 0, horas = C.nuvensPorHora(dest, ns[sel].data);
    var opcoes = Object.keys(D.DESTINOS).map(function (k) { return '<option value="' + k + '"' + (k === dest ? " selected" : "") + ">" + D.DESTINOS[k].nome + "</option>"; }).join("");
    return '<section class="secao secao--topo"><div class="wrap"><a class="link small" href="#/explorar">← Explorar o céu</a><div class="cabeca" style="margin-top:16px"><h1>Céu local</h1><p class="muted">A previsão das próximas sete noites em cada destino dos nossos passeios.</p></div>' +
      '<div class="campo" style="max-width:360px;margin-bottom:32px"><label for="f-destino">Destino</label><select id="f-destino" data-acao="destino">' + opcoes + "</select></div>" +
      '<div class="grade-2"><div data-widget="local">' + widget(dest, "noiteLocal") + '</div><div class="cartao"><span class="rotulo">Nuvens hora a hora · ' + ns[sel].dia + '</span><div class="grafico" role="img" aria-label="Nuvens de 18h às 3h, de ' + Math.min.apply(null, horas) + " a " + Math.max.apply(null, horas) + '%">' +
      horas.map(function (h, i) { return '<span class="' + (i >= 2 && i <= 8 ? "escuro" : "") + '" style="height:' + Math.max(3, h) + '%"></span>'; }).join("") +
      '</div><div class="fatos" style="justify-content:space-between"><span>18h</span><span>22h</span><span>2h</span></div><p class="small muted">Barras claras: horas de céu escuro, as que contam para a nota. Dados de exemplo; no sistema real vêm do MET Norway pelo backend.</p></div></div></div></section>';
  }

  function telaSobre() {
    var noites = E.sessoes.filter(function (x) { return x.status === "aberta" && futura(x); });
    var pessoas = noites.reduce(function (t, x) { return t + x.vagas - R.vagasLivres(E, x); }, 0);
    return Sobre.tela({ equipe: E.usuarios.filter(R.ehEquipe), esc: esc, iconeZap: icone("zap"),
      numeros: [[noites.length, "noites já marcadas"], [pessoas, "pessoas com vaga garantida"], [Object.keys(Dados.DESTINOS).length, "lugares na Chapada"], [10, "polegadas de telescópio"]] });
  }

  // ---------- conta ----------
  function telaAcesso(volta) { return Acesso.tela({ E: E, esc: esc, fmtData: fmtData }, volta); }

  // ---------- área do cliente ----------
  // As telas são montadas em cliente.js e viagem.js; as regras e os envios continuam aqui.
  function telaCliente(partes, pessoas, caminho) {
    var u = eu();
    if (!u) return telaAcesso(caminho);
    if (u.papel !== "cliente") return '<section class="secao"><div class="wrap"><div class="vazio"><h1 style="font-size:40px">Esta é a área do cliente</h1><p class="muted">Você entrou com uma conta da equipe.</p><a class="btn btn--pri" href="#/painel">Ir para o sistema da agência</a></div></div></section>';
    return Cliente.tela({ E: E, u: u, destinos: D.DESTINOS, esc: esc, reais: reais, fmtData: fmtData, fmtHora: fmtHora, futura: futura, statusDe: statusDe, STATUS: STATUS, opcoesNovaData: opcoesNovaData, iconeZap: icone("zap"), salvar: salvar, toast: toast, sistema: true }, partes, pessoas) || telaNaoAchou();
  }
  function irPara(caminho) { if (location.hash === "#" + caminho) redesenhar(); else location.hash = "#" + caminho; }

  var STATUS = { confirmada: "Confirmada", cancelada: "Cancelada", aguardando_cliente: "Remarcada: confirme", escolher_data: "Escolha nova data", aconteceu: "Aconteceu" };
  function statusDe(r) { var s = R.achar(E.sessoes, r.sessaoId); return r.status === "confirmada" && !futura(s) ? "aconteceu" : r.status; }
  function pillStatus(r) { var st = statusDe(r); return '<span class="status status--' + st + '">' + STATUS[st] + "</span>"; }

  function opcoesNovaData(r) {
    var s = R.achar(E.sessoes, r.sessaoId);
    var lista = E.sessoes.filter(function (x) { return x.passeioId === s.passeioId && x.status === "aberta" && futura(x) && x.id !== r.sessaoId && R.vagasLivres(E, x) >= r.pessoas; }).slice(0, 8);
    return lista.map(function (x) { return '<option value="' + x.id + '">' + fmtData(x.data) + " · nota " + C.fmt(notaSessao(x)) + " · " + R.vagasLivres(E, x) + " vagas</option>"; }).join("");
  }

  // ---------- sistema da agência ----------
  // As telas da dona e dos guias ficam em gestao.js; cancelar uma noite inteira continua aqui.
  function telaPainel(partes, params) {
    var u = eu();
    if (!u) return telaAcesso("");
    if (!R.ehEquipe(u)) return '<section class="secao"><div class="wrap"><div class="vazio"><h1 style="font-size:40px">Área só para a equipe</h1><p class="muted">Você entrou com uma conta de cliente.</p><a class="btn btn--pri" href="#/cliente">Ir para a área do cliente</a></div></div></section>';
    return Gestao.tela({ E: E, u: u, destinos: D.DESTINOS, esc: esc, reais: reais, fmtHora: fmtHora, futura: futura, statusDe: statusDe, STATUS: STATUS, salvar: salvar, toast: toast, redesenhar: redesenhar }, partes, params) || telaNaoAchou();
  }

  function telaNaoAchou() { return '<section class="secao"><div class="wrap"><div class="vazio"><h1>Essa página se perdeu no céu</h1><a class="btn btn--pri" href="#/">Voltar ao início</a></div></div></section>'; }

  // ---------- janela de cancelar sessão ----------
  function abrirCancelar(sid) {
    var s = R.achar(E.sessoes, sid), p = passeioDe(s), pessoas = R.ocupadas(E, s.id);
    var clientes = E.reservas.filter(function (r) { return r.sessaoId === s.id && R.ativa(r); }).length;
    var destinos = E.sessoes.filter(function (x) { return x.passeioId === s.passeioId && x.id !== s.id && x.status === "aberta" && futura(x); }).slice(0, 8);
    var opts = destinos.map(function (x) { var l = R.vagasLivres(E, x); return '<option value="' + x.id + '"' + (l < pessoas ? " disabled" : "") + ">" + fmtData(x.data) + " · nota " + C.fmt(notaSessao(x)) + " · " + l + " vagas" + (l < pessoas ? " (não cabe)" : "") + "</option>"; }).join("");
    var cabe = destinos.some(function (x) { return R.vagasLivres(E, x) >= pessoas; });
    var j = $("#janela");
    j.innerHTML = '<form data-form="cancelar-sessao" data-sessao="' + s.id + '"><div><span class="rotulo">Cancelar sessão</span><h2>' + esc(p.nome) + '</h2><p class="muted">' + fmtData(s.data, true) + " às " + s.hora + " · " + clientes + " clientes, " + pessoas + " pessoas</p></div>" +
      '<div class="campo"><label for="f-motivo">Motivo</label><select id="f-motivo" name="motivo"><option>Previsão de céu fechado</option><option>Chuva forte prevista</option><option>Guia indisponível</option><option>Problema na estrada</option></select></div>' +
      '<fieldset class="opcoes" style="border:0;padding:0;margin:0"><legend class="small" style="font-weight:600;margin-bottom:8px">O que fazer com as reservas</legend>' +
      '<label class="opcao"><input type="radio" name="modo" value="pedir" checked><span><b>Pedir para cada cliente escolher</b><br><span class="small muted">Cada um recebe um e-mail com um link para escolher outra noite.</span></span></label>' +
      '<label class="opcao"><input type="radio" name="modo" value="mover"' + (cabe ? "" : " disabled") + '><span><b>Já remarcar para outra noite</b><br><span class="small muted">' + (cabe ? "As vagas ficam seguras na nova data e o cliente só confirma pelo e-mail." : "Nenhuma das próximas noites tem " + pessoas + " vagas livres. Peça para cada cliente escolher.") + '</span></span></label></fieldset>' +
      '<div class="campo"><label for="f-dest">Nova noite (se for remarcar)</label><select id="f-dest" name="destino">' + (opts || '<option value="">Nenhuma sessão com vaga</option>') + "</select></div>" +
      '<p class="erro" data-erro hidden></p><div class="acoes"><button class="btn btn--perigo" type="submit">Cancelar sessão e avisar</button><button class="btn" type="button" data-acao="fechar">Voltar</button></div></form>';
    j.showModal();
    if (window.Movimento) Movimento.abrirJanela(j);
  }

  function mostrarResultadoCancel(sid) {
    var afetadas = E.reservas.filter(function (r) { return r.proposta && r.proposta.deSessaoId === sid; });
    var j = $("#janela");
    j.innerHTML = '<div class="pilha"><span class="rotulo">Sessão cancelada</span><h2 style="font-size:32px">' + afetadas.length + " clientes avisados por e-mail</h2>" +
      '<p class="muted small">Quer avisar também pelo WhatsApp? A mensagem já vai pronta.</p><div class="lista">' + afetadas.map(function (r) {
        var c = R.achar(E.usuarios, r.clienteId);
        return '<div class="linha"><div class="linha__info"><b>' + esc(c.nome) + '</b><span class="small muted">' + esc(c.telefone) + " · " + STATUS[r.status] + '</span></div><button class="btn btn--sm btn--zap" type="button" data-acao="zap-cliente" data-id="' + r.id + '">' + icone("zap") + "WhatsApp</button></div>";
      }).join("") + '</div><div class="acoes"><button class="btn btn--pri" type="button" data-acao="fechar">Pronto</button><a class="btn" href="#/painel/mensagens" data-acao="fechar">Ver e-mails enviados</a></div></div>';
    if (window.Movimento) Movimento.abrirJanela(j);
  }

  // ---------- roteador ----------
  function rotear() {
    var h = location.hash.replace(/^#\/?/, ""), ancora = "";
    var k = h.indexOf("#"); if (k >= 0) { ancora = h.slice(k + 1); h = h.slice(0, k); }
    var q = h.indexOf("?"), params = new URLSearchParams(q >= 0 ? h.slice(q + 1) : ""); if (q >= 0) h = h.slice(0, q);
    var partes = h.split("/").filter(Boolean), html;
    switch (partes[0] || "") {
      case "": html = telaInicio(); break;
      case "passeios": html = telaPasseios(); break;
      case "passeio": html = Passeios.detalhe(partes[1], dadosPasseios()) || telaNaoAchou(); break;
      case "explorar": html = partes[1] === "local" ? telaLocal() : Explorar.tela(); break;
      case "sobre": html = telaSobre(); break;
      case "bastidores": html = Bastidores.tela({ esc: esc }); break;
      case "entrar": html = eu() ? (location.replace("#" + (params.get("volta") || (R.ehEquipe(eu()) ? "/painel" : "/cliente"))), "") : telaAcesso(params.get("volta")); break;
      case "reservar": html = telaCliente(["cliente", "reservar", partes[1]], Number(params.get("pessoas")), "/reservar/" + partes[1] + (params.get("pessoas") ? "?pessoas=" + Number(params.get("pessoas")) : "")); break;
      case "cliente": html = telaCliente(partes, Number(params.get("pessoas")), "/" + h); break;
      case "minhas-reservas": location.replace("#/cliente"); return; // endereço antigo
      case "painel": html = telaPainel(partes, params); break;
      default: html = telaNaoAchou();
    }
    if (html === "") return;
    desenharTopo(h);
    var acesso = html.indexOf('class="ac"') >= 0, sistema = html.indexOf('class="sis ') >= 0, gestao = sistema && partes[0] === "painel";
    document.body.classList.toggle("modo-acesso", acesso);
    document.body.classList.toggle("modo-sistema", sistema);
    document.body.classList.toggle("modo-gestao", gestao);
    $("#lateral").innerHTML = gestao ? Gestao.lateral() : sistema ? Cliente.lateral() : "";
    $("#conteudo").innerHTML = html;
    $("#topo").classList.remove("aberto");
    $("#menu-botao").setAttribute("aria-expanded", "false");
    if (window.Seo) Seo.atualizar(h, partes, E);
    document.body.classList.toggle("pag-inicio", !partes.length);
    Explorar.ativar();
    Sobre.ativar();
    if (window.Vitrine) Vitrine.ativar();
    if (window.Nuvens) Nuvens.ativar();
    if (window.Filme) Filme.ativar();
    if (window.Luneta) Luneta.ativar();
    var outraPagina = rotear.ultima !== h; rotear.ultima = h; // âncora em outra página: já abre no lugar, sem rolar tudo
    if (window.Passagens) Passagens.ativar(partes.join("/"));
    if (window.Movimento) Movimento.tela(rotear.mesmaTela);
    if (ancora) { var alvo = document.getElementById(ancora); if (alvo) { alvo.scrollIntoView({ behavior: outraPagina ? "instant" : "auto" }); return; } }
    if (!rotear.mesmaTela) window.scrollTo({ top: 0, behavior: "instant" });
    rotear.mesmaTela = false;
  }
  function redesenhar() { rotear.mesmaTela = true; var y = window.scrollY; rotear(); window.scrollTo(0, y); }

  Guia.ligar(function () { return { E: E, esc: esc }; });

  // ---------- ações ----------
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-acao]");
    if (!b) return;
    var a = b.dataset.acao, u = eu();
    if (a === "noite") { ui[b.dataset.chave] = Number(b.dataset.i); redesenhar(); var nb = document.querySelector('[data-acao="noite"][data-chave="' + b.dataset.chave + '"][data-i="' + b.dataset.i + '"]'); if (nb) nb.focus(); }
    else if (a === "como") { E.logado = b.dataset.id; salvar(); var nu = eu(); toast("Você entrou como " + nu.nome + "."); irPara(nu.papel === "cliente" ? b.dataset.volta || "/cliente" : "/painel"); }
    else if (a === "sair") { var noSistema = document.body.classList.contains("modo-sistema"); E.logado = null; salvar(); toast("Você saiu da sua conta."); irPara(document.body.classList.contains("modo-gestao") ? "/painel" : noSistema ? "/cliente" : "/"); }
    else if (a === "ver-login") { E.logado = null; salvar(); irPara("/cliente"); }
    else if (a === "recomecar") { E = D.recomecar(); conferirCeu(); salvar(); toast("Demonstração recomeçada."); location.hash = "#/"; redesenhar(); }
    else if (a === "cancelar-reserva") {
      var alvoR = R.achar(E.reservas, b.dataset.id), alvoS = alvoR && R.achar(E.sessoes, alvoR.sessaoId), jc = $("#janela"), querAviso = jc.querySelector("[name=vigiar]:checked");
      var res = R.cancelarReserva(E, { reservaId: b.dataset.id, usuarioId: u && u.id, motivo: b.dataset.motivo, nota: alvoS && notaSessao(alvoS), agora: agora() });
      if (jc.open) jc.close();
      if (!res.ok) return toast(res.erro, true);
      if (querAviso) R.vigiarCeu(E, { usuarioId: u.id, sessaoId: alvoS.id, nota: notaSessao(alvoS), agora: agora() });
      salvar(); toast("Reserva cancelada." + (querAviso ? " Avisaremos por e-mail se o céu melhorar." : " A vaga voltou para a agenda.")); redesenhar();
    }
    else if (a === "simular-melhora") { // só na demonstração: faz o céu dessa noite abrir e roda a verificação de verdade
      var sm = R.achar(E.sessoes, b.dataset.id);
      E.melhoras[C.chave(sm.destino, C.deIso(sm.data))] = true;
      var env = conferirCeu(); salvar(); redesenhar();
      toast(env ? "O céu abriu! E-mail enviado para " + u.email + " (demonstração)." : "O céu abriu, mas a noite está sem vaga.");
    }
    else if (a === "abrir-cancelar") abrirCancelar(b.dataset.id);
    else if (a === "fechar") { $("#janela").close(); redesenhar(); }
    else if (a === "zap-cliente") { var r = R.achar(E.reservas, b.dataset.id), c = R.achar(E.usuarios, r.clienteId), s = R.achar(E.sessoes, r.sessaoId); zap(c, "Olá, " + primeiroNome(c) + "! Aqui é da Trilha Celeste, sobre o passeio de " + fmtData(s.data) + ". " + (r.status === "cancelada" ? "Sua reserva foi cancelada." : r.status === "confirmada" ? "Está tudo certo, te esperamos!" : "Mandamos um e-mail para você confirmar a nova data.")); if ($("#janela").open) return; redesenhar(); }
    else if (a === "zap-equipe") { var se = R.achar(E.sessoes, b.dataset.id); E.usuarios.filter(function (m) { return R.ehEquipe(m) && m.alertas.whatsapp; }).forEach(function (m) { R.mensagem(E, "whatsapp", m.telefone + " (" + m.nome + ")", "WhatsApp", "Céu ruim em " + fmtData(se.data) + " (nota " + C.fmt(notaSessao(se)) + "). Vamos remarcar?", agora()); }); salvar(); toast("Mensagem pronta para o WhatsApp da equipe. Na versão real, abre o WhatsApp."); }
    else if (a === "rede") toast("Abriria o perfil da agência (demonstração).");
    else if (a === "zap-agencia") toast("Abriria o WhatsApp da agência com a mensagem pronta (demonstração).");
    else if (a === "rodar-alertas") { var n = conferirCeu(); salvar(); toast(n ? n + (n === 1 ? " aviso enviado" : " avisos enviados") + " por e-mail." : "Nenhum aviso novo: as noites ruins já foram avisadas."); redesenhar(); }
    else if (a === "teste-vaga") testeUltimaVaga(b);
  });

  document.addEventListener("change", function (e) {
    var t = e.target, a = t.dataset.acao, u = eu();
    if (a === "destino") { ui.destinoLocal = t.value; ui.noiteLocal = 0; redesenhar(); }
    else if (a === "alerta-canal") { var m = R.achar(E.usuarios, t.dataset.id); if (!u || (u.papel !== "dono" && u.id !== m.id)) return; m.alertas[t.dataset.canal] = t.checked; salvar(); toast("Preferência de " + primeiroNome(m) + " salva."); }
    else if (t.id === "f-pessoas") { var f = t.form, s = R.achar(E.sessoes, f.dataset.sessao); f.querySelector("[data-total]").textContent = "Total: " + reais(passeioDe(s).preco * Number(t.value)) + " no local"; }
  });
  function mostrarErro(form, texto) { var p = form.querySelector("[data-erro]"); p.textContent = texto; p.hidden = false; }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  document.addEventListener("submit", function (e) {
    var f = e.target, tipo = f.dataset.form;
    if (!tipo) return;
    e.preventDefault();
    var d = new FormData(f), u = eu();
    if (tipo === "reservar") {
      var res = R.reservar(E, { sessaoId: f.dataset.sessao, clienteId: u.id, pessoas: d.get("pessoas"), agora: agora() });
      if (!res.ok) return mostrarErro(f, res.erro);
      salvar(); toast("Reserva confirmada. Mandamos os detalhes para " + u.email + "."); location.hash = "#/cliente/viagem/" + res.reserva.id;
    } else if (tipo === "responder") {
      var acao = e.submitter ? e.submitter.value : "aceitar", r = R.achar(E.reservas, f.dataset.reserva);
      var resp = R.responderRemarcacao(E, { reservaId: r.id, token: r.proposta && r.proposta.token, acao: acao, sessaoId: d.get("sessao"), agora: agora() });
      if (!resp.ok) return mostrarErro(f, resp.erro);
      salvar(); toast(acao === "cancelar" ? "Reserva cancelada. A vaga foi liberada." : "Pronto! Sua nova data está confirmada."); redesenhar();
    } else if (tipo === "cancelar-sessao") {
      var rc = R.cancelarSessao(E, { sessaoId: f.dataset.sessao, usuarioId: u.id, modo: d.get("modo"), destinoId: d.get("destino"), motivo: d.get("motivo"), agora: agora() });
      if (!rc.ok) return mostrarErro(f, rc.erro);
      salvar(); mostrarResultadoCancel(f.dataset.sessao);
    } else if (tipo === "entrar") {
      var email = String(d.get("email")).trim().toLowerCase(), achado = E.usuarios.filter(function (x) { return x.email === email; })[0];
      if (!EMAIL.test(email)) return mostrarErro(f, "Escreva um e-mail com @, como nome@exemplo.com.");
      if (String(d.get("senha")).length < 4) return mostrarErro(f, "Escreva a senha (na demonstração, qualquer uma com 4 letras ou mais).");
      if (!achado || achado.ativo === false) return mostrarErro(f, "E-mail ou senha não conferem. Confira ou crie uma conta.");
      E.logado = achado.id; salvar(); toast("Olá, " + primeiroNome(achado) + "!");
      irPara(achado.papel === "cliente" ? f.dataset.volta || "/cliente" : "/painel");
    } else if (tipo === "esqueci") {
      // A resposta é igual com ou sem conta, para ninguém descobrir quais e-mails estão cadastrados.
      if (!EMAIL.test(String(d.get("email")).trim())) return mostrarErro(f, "Escreva um e-mail com @, como nome@exemplo.com.");
      f.outerHTML = '<p class="aviso" role="status">Se esse e-mail tiver conta, o link chega em alguns minutos. Na demonstração, nada é enviado.</p>';
    } else if (tipo === "viajantes") {
      var rv = R.informarViajantes(E, { reservaId: f.dataset.reserva, usuarioId: u.id, nomes: d.getAll("nome"), recado: d.get("recado"), agora: agora() });
      if (!rv.ok) return mostrarErro(f, rv.erro);
      salvar(); toast("Pronto, o guia já sabe quem vai."); redesenhar();
    } else if (tipo === "perfil") {
      var pn = String(d.get("nome")).trim(), pt = String(d.get("tel")).trim(), cn2 = String(d.get("contatoNome")).trim(), ct2 = String(d.get("contatoTel")).trim();
      if (pn.length < 3) return mostrarErro(f, "Escreva seu nome completo.");
      if (pt.replace(/\D/g, "").length < 10) return mostrarErro(f, "Escreva o WhatsApp com DDD.");
      if (!!cn2 !== !!ct2 || (ct2 && ct2.replace(/\D/g, "").length < 10)) return mostrarErro(f, "No contato de emergência, preencha o nome e o telefone com DDD.");
      if (d.get("nascimento") && !(R.idade(d.get("nascimento"), agora()) >= 18)) return mostrarErro(f, "A conta precisa ser de alguém com 18 anos ou mais.");
      u.nascimento = d.get("nascimento") || u.nascimento || ""; u.cidade = String(d.get("cidade")).trim().slice(0, 80);
      u.nome = pn; u.telefone = pt; u.emergencia = cn2 ? { nome: cn2, telefone: ct2 } : null;
      salvar(); toast("Seus dados foram salvos."); redesenhar();
    } else if (tipo === "cadastro") {
      var c = {}; d.forEach(function (v, k) { c[k] = String(v); });
      var errosC = R.validarCadastro(E, c, agora());
      if (errosC.length) return mostrarErro(f, errosC[0].erro);
      var novo = { id: R.novoId("u"), nome: c.nome.trim(), email: c.email.trim().toLowerCase(), telefone: c.tel.trim(), nascimento: c.nascimento, cidade: c.cidade.trim().slice(0, 80), papel: "cliente", alertas: { email: !!c.avisoEmail, whatsapp: !!c.avisoZap },
        emergencia: c.contatoNome.trim() ? { nome: c.contatoNome.trim().slice(0, 80), telefone: c.contatoTel.trim() } : null, aceiteEm: agora().toISOString() };
      E.usuarios.push(novo); E.logado = novo.id; salvar(); toast("Conta criada. Boas-vindas, " + primeiroNome(novo) + "!");
      irPara(f.dataset.volta || "/cliente");
    } else if (tipo === "contato") {
      var cn = String(d.get("nome")).trim(), ce = String(d.get("email")).trim(), cm = String(d.get("msg")).trim();
      if (!cn || !EMAIL.test(ce) || cm.length < 5) return mostrarErro(f, "Preencha nome, um e-mail válido e a mensagem.");
      R.mensagem(E, "email", "contato@trilhaceleste.example", "Contato de " + cn, cm, agora()); salvar(); f.reset(); toast("Mensagem enviada. Respondemos em até um dia.");
    } else if (tipo === "especial") { Explorar.especial(d.get("data")); }
  });

  // Demonstração da regra da última vaga numa cópia do estado (não mexe na agenda real).
  function testeUltimaVaga(botao) {
    var copia = JSON.parse(JSON.stringify(E));
    var s = copia.sessoes.filter(function (x) { return x.status === "aberta" && R.inicioSessao(x) > agora() && R.vagasLivres(copia, x) > 0; })[0];
    var caixa = botao.closest(".gt-bloco").querySelector("[data-teste]");
    if (!s) { caixa.innerHTML = '<p class="erro">Nenhuma sessão aberta para testar.</p>'; return; }
    s.vagas = R.ocupadas(copia, s.id) + 1; // deixa exatamente 1 vaga
    var fora = copia.usuarios.filter(function (u) { return u.papel === "cliente" && !copia.reservas.some(function (r) { return r.clienteId === u.id && r.sessaoId === s.id; }); }), c1 = fora[0], c2 = fora[1];
    var r1 = R.reservar(copia, { sessaoId: s.id, clienteId: c1.id, pessoas: 1, agora: agora() });
    var r2 = R.reservar(copia, { sessaoId: s.id, clienteId: c2.id, pessoas: 1, agora: agora() });
    caixa.innerHTML = '<div class="lista" style="margin-top:8px"><div class="linha"><span>' + esc(c1.nome) + '</span><span class="' + (r1.ok ? "ok" : "erro") + '">' + (r1.ok ? "Reservou a última vaga" : esc(r1.erro)) + '</span></div><div class="linha"><span>' + esc(c2.nome) + '</span><span class="' + (r2.ok ? "ok" : "erro") + '">' + (r2.ok ? "Reservou" : esc(r2.erro)) + "</span></div></div>" +
      '<p class="small muted">Sessão usada: ' + esc(R.achar(copia.passeios, s.passeioId).nome) + " em " + fmtData(s.data) + ". Ocupação final: " + R.ocupadas(copia, s.id) + " de " + s.vagas + ". A agenda real não mudou.</p>";
  }

  $("#menu-botao").addEventListener("click", function () { var t = $("#topo"), ab = t.classList.toggle("aberto"); this.setAttribute("aria-expanded", String(ab)); });
  window.addEventListener("hashchange", function () {
    Passagens.trocar(location.hash.replace(/^#\/?/, "").split(/[?#]/)[0].split("/").filter(Boolean).join("/"), rotear);
  });

  // O "job diário" de alertas roda ao abrir o sistema (no real é um agendamento no servidor).
  conferirCeu();
  salvar();
  rotear();
})();
