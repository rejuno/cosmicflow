/*
 * Área do guia (dentro de #/painel): o trabalho em campo, à noite, muitas vezes pelo celular.
 * Início, página da noite (grupo, roteiro, preparo e relatório), noites feitas, folgas e perfil.
 * As peças visuais vêm de gestao.js pelo objeto `h`; as regras ficam em regras-gestao.js (14 a 17).
 * Cliques usam data-cp e formulários data-cpf.
 */
(function () {
  var C = window.Ceu, R = window.Regras, h = null, d = null, ui = { id: "", aba: "grupo", pagina: 1 };
  var LUZ = "trilha-celeste-luz-vermelha";
  var RECADOS = [["", "Escrever do zero"], ["confirmado", "Passeio confirmado"], ["atraso", "Vamos atrasar um pouco"], ["agasalho", "Lembrar do agasalho"]];

  function usar(ajuda) { h = ajuda; d = ajuda.dados(); aplicarLuz(); }
  function eu() { return d.u; }
  function ficha(s) { return Passeios.ficha(s.passeioId) || { roteiro: [] }; }
  function relogio(s, min) { var x = new Date(R.inicioSessao(s).getTime() + min * 6e4); return x.getHours() + "h" + (x.getMinutes() ? String(x.getMinutes()).padStart(2, "0") : ""); }
  function duracao(s) { var r = ficha(s).roteiro; return r.length ? r[r.length - 1][0] : 120; }
  function chegou(s) { return s.data <= h.hoje(); }
  function confirmadas(s) { return h.das(s).filter(function (r) { return r.status === "confirmada"; }); }
  function soma(l) { return l.reduce(function (t, r) { return t + r.pessoas; }, 0); }
  function fone(t) { return '<a class="cp-fone" href="tel:' + String(t).replace(/[^\d+]/g, "") + '">' + d.esc(t) + "</a>"; }

  // ---------- luz vermelha ----------
  // Luz branca tira a adaptação dos olhos ao escuro por uns 20 minutos; a vermelha quase não atrapalha.
  function luz() { try { return localStorage.getItem(LUZ) === "1"; } catch (e) { return false; } }
  function aplicarLuz() { document.body.classList.toggle("luz-vermelha", luz() && !!d && eu().papel === "guia"); }
  function botaoLuz() { return '<button class="btn cp-luz" type="button" data-cp="luz" aria-pressed="' + luz() + '"><i aria-hidden="true"></i>Luz vermelha</button>'; }

  // ---------- peças da noite ----------
  function linhaNoite(s) { // nuvens hora a hora, com as horas do passeio em destaque
    var hs = C.nuvensPorHora(s.destino, C.deIso(s.data)), ini = Number(s.hora.slice(0, 2)) + Number(s.hora.slice(3)) / 60, fim = ini + duracao(s) / 60, melhor = null;
    var cols = hs.map(function (n, i) {
      var a = 18 + i, dentro = a + 1 > ini && a < fim;
      if (dentro && (!melhor || n < melhor.n)) melhor = { n: n, a: a % 24 };
      return '<li class="' + (dentro ? "dentro" : "") + '"><b>' + n + '%</b><i style="height:' + Math.max(4, n * 0.8) + 'px"></i><small>' + a % 24 + "h</small></li>";
    }).join("");
    var foi = !d.futura(s), clara = C.lua(C.deIso(s.data)).iluminacao > 0.7;
    return '<ol class="cp-horas" aria-label="Nuvens por hora">' + cols + "</ol><p>" + (!melhor || foi ? "Previsão que valia para essa noite." : melhor.n >= 70 ? "Nuvens em todo o passeio. Leve um plano para céu fechado." : "A melhor janela é por volta das <b>" + melhor.a + "h</b>, com " + melhor.n + "% de nuvens." + (clara && melhor.n < 40 ? " A Lua forte apaga as estrelas fracas: prefira Lua e planetas." : "")) + "</p>";
  }
  function mostrar(s) { // o que apontar nessa noite: Lua e planetas calculados para a data
    var data = R.inicioSessao(s), l = C.lua(C.deIso(s.data));
    return '<ul class="cp-astros"><li>' + C.luaSvg(C.deIso(s.data), 26) + h.duas(/^lua/i.test(l.nome) ? l.nome : "Lua " + l.nome.toLowerCase(), Math.round(l.iluminacao * 100) + "% iluminada") + "</li>" + Planetas.hoje(data).filter(function (p) { return p.visivel; }).map(function (p) { return '<li><i style="background:' + p.cor + '" aria-hidden="true"></i>' + h.duas(p.nome, p.quando) + "</li>"; }).join("") + "</ul>";
  }
  function preparo(s) {
    var l = R.listaPreparo(s), ok = s.preparo || [];
    return '<div class="cp-preparo">' + h.medidor(ok.length, l.length, ok.length === l.length ? "Tudo pronto" : ok.length + " de " + l.length + " itens") + "<ul>" + l.map(function (x) {
      return '<li><label><input type="checkbox" data-cp-item="' + d.esc(x) + '" data-id="' + s.id + '"' + (ok.indexOf(x) >= 0 ? " checked" : "") + "><span>" + d.esc(x) + "</span></label></li>";
    }).join("") + "</ul></div>";
  }
  function roteiro(s) {
    var agora = (new Date() - R.inicioSessao(s)) / 6e4, r = ficha(s).roteiro, vivo = agora >= 0 && agora <= duracao(s);
    if (!r.length) return h.vazio("Sem roteiro", "Esse passeio ainda não tem roteiro.");
    return '<ol class="cp-roteiro">' + r.map(function (x, i) {
      var atual = vivo && agora >= x[0] && (!r[i + 1] || agora < r[i + 1][0]);
      return '<li class="' + (atual ? "agora" : "") + '"' + (atual ? ' aria-current="step"' : "") + "><time>" + relogio(s, x[0]) + "</time><div><h3>" + x[1] + (atual ? "<em>Agora</em>" : "") + "</h3><p>" + x[2] + "</p></div></li>";
    }).join("") + "</ol>";
  }
  function grupo(s) {
    var l = h.das(s).sort(function (a, b) { return h.pessoa(a.clienteId).nome < h.pessoa(b.clienteId).nome ? -1 : 1; }), conf = confirmadas(s), dia = chegou(s);
    var vieram = conf.filter(function (r) { return r.presenca === "veio"; }), pagas = conf.filter(function (r) { return r.pagamento; });
    if (s.status === "cancelada") return h.vazio("Noite cancelada", "Quem tinha reserva já recebeu o aviso.");
    if (!l.length) return h.vazio("Ninguém reservou ainda", "Quando alguém reservar, o nome aparece aqui.");
    return (dia ? '<div class="cp-placar"><p><b>' + soma(vieram) + " de " + soma(conf) + "</b> chegaram</p><p><b>" + pagas.length + " de " + conf.length + "</b> pagamentos</p></div>" : '<p class="gt-fraco">Os botões de chegada e pagamento aparecem no dia do passeio.</p>') +
      '<ul class="cp-grupo">' + l.map(function (r) {
        var c = h.pessoa(r.clienteId), n = d.esc(c.nome);
        return '<li class="' + (r.presenca || "") + '"><div class="cp-grupo__quem"><h3>' + n + "</h3><p>" + h.pes(r.pessoas) + (r.viajantes ? ": " + d.esc(r.viajantes.join(", ")) : ", nomes não informados") + "</p>" + (r.recado ? '<p class="cp-recado">“' + d.esc(r.recado) + "”</p>" : "") +
          '<p class="gt-fraco">' + (c.emergencia ? "Emergência: " + d.esc(c.emergencia.nome) + ", " + fone(c.emergencia.telefone) : "Sem contato de emergência") + '</p></div><button class="cp-zap" type="button" data-acao="zap-cliente" data-id="' + r.id + '" aria-label="WhatsApp de ' + n + '" title="WhatsApp">' + h.icone("zap") + "</button>" +
          (r.status !== "confirmada" ? '<div class="cp-grupo__acoes">' + h.situacao(r) + "</div>" : dia ? '<div class="cp-grupo__acoes"><div class="cp-chave" role="group" aria-label="Presença de ' + n + '">' + [["veio", "Chegou"], ["faltou", "Faltou"]].map(function (o) {
            return '<button type="button" data-cp="presenca" data-valor="' + o[0] + '" data-id="' + r.id + '" aria-pressed="' + (r.presenca === o[0]) + '"' + (r.pagamento && o[0] === "faltou" ? " disabled" : "") + ">" + o[1] + "</button>";
          }).join("") + "</div>" + (r.pagamento ? h.pagamento(r) : r.presenca === "faltou" ? "" : h.botao("receber", "Receber " + d.reais(R.valor(d.E, r)), { id: r.id, classe: "btn--pri" })) + "</div>" : "") + "</li>";
      }).join("") + "</ul>";
  }
  function relatorio(s) {
    var r = s.relatorio || {};
    if (d.futura(s)) return h.vazio("Abre quando o passeio começar", "Aqui você conta como estava o céu, o que o grupo viu e se algo precisa de atenção.");
    return '<form data-cpf="relatorio" data-id="' + s.id + '" novalidate><fieldset class="gt-formas cp-ceus"><legend>Como estava o céu</legend>' + Object.keys(R.CEU_REAL).map(function (k) { return '<label><input type="radio" name="ceu" value="' + k + '"' + (r.ceu === k ? " checked" : "") + "><span>" + R.CEU_REAL[k] + "</span></label>"; }).join("") + "</fieldset>" +
      h.campo("visto", "O que deu para ver", '<textarea id="gt-visto" name="visto" rows="3" maxlength="500" placeholder="Ex.: Júpiter no telescópio e a Via Láctea até as 22h">' + d.esc(r.visto || "") + "</textarea>") + h.campo("ocorrencia", "Algo que a dona precisa saber (opcional)", '<textarea id="gt-ocorrencia" name="ocorrencia" rows="2" maxlength="500" placeholder="Ex.: uma lanterna quebrou">' + d.esc(r.ocorrencia || "") + "</textarea>") +
      '<p class="erro" role="alert" data-erro hidden></p><button class="btn btn--pri" type="submit">' + (s.relatorio ? "Salvar correção" : "Enviar relatório") + "</button>" + (r.em ? '<p class="gt-fraco">Enviado em ' + d.fmtHora(r.em) + ".</p>" : "") + "</form>";
  }
  function leitura(s) { var r = s.relatorio; return '<dl class="sis-linhas"><div><dt>Céu</dt><dd>' + R.CEU_REAL[r.ceu] + "</dd></div></dl><p>" + d.esc(r.visto) + "</p>" + (r.ocorrencia ? '<p class="gt-falta">Atenção: ' + d.esc(r.ocorrencia) + "</p>" : ""); }

  // ---------- telas ----------
  function inicio() {
    var agora = new Date(), hh = agora.getHours(), t = h.tarefas(), l = h.sessoes(function (s) { return s.status === "aberta" && d.futura(s); }), s = l.filter(function (x) { return R.ocupadas(d.E, x.id) > 0; })[0];
    var semana = l.filter(function (x) { return R.horasAte(x, agora) <= 168; });
    return h.pagina((hh < 5 || hh >= 18 ? "Boa noite" : hh < 12 ? "Bom dia" : "Boa tarde") + ", " + d.esc(eu().nome.split(" ")[0]), semana.length ? semana.length + (semana.length === 1 ? " saída" : " saídas") + " e " + h.pes(semana.reduce(function (n, x) { return n + R.ocupadas(d.E, x.id); }, 0)) + " com você nos próximos 7 dias." : "Nenhuma saída sua nos próximos 7 dias.", botaoLuz(),
      '<div class="gt-grade gt-grade--meio">' + h.proxima() + (s ? h.bloco("Antes de sair", '<div data-cp-parte="preparo" data-id="' + s.id + '">' + preparo(s) + "</div>", '<span class="gt-fraco">' + h.curta(s.data) + "</span>") : h.bloco("Precisa de você", h.listaTarefas(t))) + "</div>" +
      (s ? '<div class="gt-grade gt-grade--meio"><div class="gt-pilha">' + h.bloco("Nuvens na sua noite", linhaNoite(s), '<span class="gt-fraco">' + h.curta(s.data) + ", " + h.hora(s.hora) + "</span>") + h.bloco("O que mostrar no céu", mostrar(s), '<span class="gt-fraco">' + h.curta(s.data) + "</span>") + "</div>" + h.bloco("Precisa de você", h.listaTarefas(t)) + "</div>" : "") +
      h.bloco("Próximas saídas", h.listaCurta(l), '<a class="link small" href="#/painel/agenda">Ver agenda</a>'));
  }
  var ABAS = [["grupo", "Grupo"], ["roteiro", "Roteiro"], ["preparo", "Preparo"], ["relatorio", "Relatório"]], CORPO = { grupo: grupo, roteiro: roteiro, preparo: preparo, relatorio: relatorio };
  function noite(s) {
    var pedida = h.pedido("aba");
    if (ui.id !== s.id) ui = { id: s.id, aba: "grupo", pagina: ui.pagina };
    if (pedida) { ui.aba = pedida; history.replaceState(null, "", location.hash.split("?")[0]); } // o link abre na aba certa uma vez só
    if (!Object.prototype.hasOwnProperty.call(CORPO, ui.aba)) ui.aba = "grupo";
    var p = h.passeio(s), viva = s.status === "aberta" && d.futura(s), f = ficha(s), tem = h.das(s).length, t = s.pedidoTroca;
    return h.pagina(d.esc(p.nome), h.maiuscula(h.curta(s.data)) + ", das " + h.hora(s.hora) + " às " + relogio(s, duracao(s)) + ". " + d.esc(f.encontro || d.destinos[s.destino].nome), botaoLuz() + (tem ? '<button class="btn" type="button" data-gt="imprimir">' + h.icone("imprimir") + "Imprimir lista</button>" : ""),
      '<a class="link small gt-volta" href="#/painel/agenda">← Agenda</a>' + (s.status === "cancelada" ? '<p class="gt-faixa">Noite cancelada: ' + d.esc(s.motivo || "previsão de céu fechado") + ".</p>" : "") + (t ? '<p class="gt-faixa cp-troca"><span>Você pediu a troca desta noite. Enquanto a dona não responder, ela continua sua.</span><button class="ac-link" type="button" data-cp="desistir-troca" data-id="' + s.id + '">Desistir do pedido</button></p>' : "") +
      '<div class="gt-grade gt-grade--noite"><div class="gt-pilha"><section class="gt-bloco"><div class="cl-abas cp-abas" role="group" aria-label="Partes da noite">' + ABAS.map(function (a) { return '<button type="button" data-cp="aba" data-valor="' + a[0] + '" aria-pressed="' + (ui.aba === a[0]) + '">' + a[1] + "</button>"; }).join("") + '</div><div data-cp-parte="noite" data-id="' + s.id + '">' + CORPO[ui.aba](s) + '</div></section></div><div class="gt-pilha">' +
      h.bloco("Céu da noite", h.ceu(s) + linhaNoite(s)) + h.bloco("O que mostrar", mostrar(s)) +
      (viva ? '<div class="gt-botoes">' + (tem ? '<button class="btn btn--zap" type="button" data-cp="recado" data-id="' + s.id + '">' + h.icone("zap") + "Mandar recado ao grupo</button>" : "") + (t ? "" : '<button class="btn" type="button" data-cp="troca" data-id="' + s.id + '">Pedir troca de guia</button>') + '<button class="btn btn--perigo" type="button" data-acao="abrir-cancelar" data-id="' + s.id + '">Cancelar ou remarcar a noite</button></div>' : "") + "</div></div>" + papel(s));
  }
  function papel(s) { // versão para imprimir: a tela usa cartões, o papel usa tabela
    var a = d.E.config.agencia;
    return '<div class="cp-papel"><p>' + d.esc(a.nome) + ", " + d.esc(a.telefone) + ". Guia: " + d.esc(eu().nome) + ".</p>" + h.tabela(["Responsável", "Pessoas", "Quem vai", "Emergência", "Chegou"], h.das(s).map(function (r) { var c = h.pessoa(r.clienteId); return [h.duas(d.esc(c.nome), d.esc(c.telefone)), r.pessoas, r.viajantes ? d.esc(r.viajantes.join(", ")) : "", c.emergencia ? h.duas(d.esc(c.emergencia.nome), d.esc(c.emergencia.telefone)) : "", "□"]; }), "Lista de passageiros") + "</div>";
  }
  function feitas() { return h.sessoes(function (s) { return s.status === "aberta" && !d.futura(s) && R.ocupadas(d.E, s.id) > 0; }).reverse(); }
  function historico() {
    var l = feitas(), conf = l.reduce(function (a, s) { return a.concat(confirmadas(s)); }, []), vieram = soma(conf.filter(function (r) { return r.presenca === "veio"; })), marcadas = soma(conf.filter(function (r) { return r.presenca; })), falta = l.filter(function (s) { return !s.relatorio; }).length;
    var n = Math.max(1, Math.ceil(l.length / 10)); ui.pagina = Math.min(ui.pagina, n);
    return h.pagina("Noites feitas", "Seu histórico com a agência e os relatórios de cada noite.", "", '<dl class="gt-kpis">' + h.kpi("Noites guiadas", l.length) + h.kpi("Pessoas que vieram", vieram) + h.kpi("Presença", marcadas ? Math.round(vieram / marcadas * 100) + "%" : "0%") + h.kpi("Relatórios a fazer", falta) + '</dl><div data-gt-parte="historico">' +
      (l.length ? h.tabela(["Noite", "Passeio", "Pessoas", "Céu que fez", "Relatório"], l.slice((ui.pagina - 1) * 10, ui.pagina * 10).map(function (s) {
        return [h.duas(h.curta(s.data), h.hora(s.hora)), '<a class="gt-abre" href="' + h.link(s) + '">' + d.esc(h.passeio(s).nome) + "</a>", R.ocupadas(d.E, s.id), s.relatorio ? R.CEU_REAL[s.relatorio.ceu] : '<span class="gt-fraco">Sem registro</span>', s.relatorio ? '<span class="gt-pago">' + h.icone("certo") + "Enviado</span>" : '<a class="btn btn--sm btn--pri" href="' + h.link(s) + '?aba=relatorio">Fazer relatório</a>'];
      }), "Noites guiadas") + '<div class="gt-paginas"><p aria-live="polite">Página ' + ui.pagina + " de " + n + '</p><div class="cl-setas"><button type="button" data-cp="pagina" data-valor="-1" aria-label="Página anterior"' + (ui.pagina === 1 ? " disabled" : "") + '>←</button><button type="button" data-cp="pagina" data-valor="1" aria-label="Próxima página"' + (ui.pagina === n ? " disabled" : "") + ">→</button></div></div>" : h.vazio("Nenhuma noite ainda", "Depois da primeira saída, ela aparece aqui.")) + "</div>");
  }
  function folgas(u) { return (u.folgas || []).filter(function (x) { return x >= h.hoje(); }); }
  function perfil() {
    var u = eu(), e = u.emergencia || {}, l = folgas(u);
    return h.pagina("Meu perfil", d.esc(u.email), '<button class="btn" type="button" data-perfil="' + u.id + '">Ver como o cliente me vê</button>', '<div class="gt-grade gt-grade--meio">' + h.bloco("Meus dados", '<form data-cpf="perfil" novalidate>' + h.texto("nome", "Nome", u.nome, 'required maxlength="80"') + h.texto("telefone", "WhatsApp", u.telefone, 'type="tel" required') + '<div class="gt-par">' + h.texto("contatoNome", "Contato de emergência", e.nome) + h.texto("contatoTel", "Telefone do contato", e.telefone, 'type="tel"') + '</div><p class="erro" role="alert" data-erro hidden></p><button class="btn btn--pri" type="submit">Salvar</button></form>') + '<div class="gt-pilha">' +
      h.bloco("Folgas", (l.length ? '<ul class="cp-folgas">' + l.map(function (x) { return "<li><span>" + h.maiuscula(h.curta(x)) + '</span><button class="ac-link" type="button" data-cp="tirar-folga" data-valor="' + x + '" aria-label="Tirar a folga de ' + h.curta(x) + '">Tirar</button></li>'; }).join("") + "</ul>" : '<p class="gt-fraco">Nenhum dia marcado.</p>') + '<button class="btn" type="button" data-cp="folga">Marcar folga</button>') +
      h.bloco("Como receber alertas de céu", '<ul class="gt-canais"><li><b>Avisar por</b>' + [["email", "E-mail"], ["whatsapp", "WhatsApp"]].map(function (c) { return '<label class="sis-chave"><span>' + c[1] + '</span><input type="checkbox" data-acao="alerta-canal" data-id="' + u.id + '" data-canal="' + c[0] + '"' + (u.alertas[c[0]] ? " checked" : "") + "></label>"; }).join("") + "</li></ul>") + "</div></div>");
  }

  // ---------- janelas ----------
  function janelaFolga(data) { h.formulario("", "Marcar folga", "<p>A dona não vai conseguir marcar passeio para você nesse dia.</p>" + h.texto("data", "Dia", data || "", 'type="date" min="' + h.dias(1) + '" required'), "Marcar folga", "", "folga"); }
  function textoRecado(k, s) {
    var f = ficha(s), quando = h.curta(s.data) + ", às " + h.hora(s.hora);
    return { confirmado: "Oi! Aqui é " + eu().nome.split(" ")[0] + ", da Trilha Celeste. Nosso passeio está confirmado: " + quando + ". Ponto de encontro: " + (f.encontro || d.destinos[s.destino].nome) + ".", atraso: "Oi, pessoal! Vamos começar uns 15 minutos mais tarde. Esperem no ponto de encontro, por favor.", agasalho: "Oi! À noite faz frio na Chapada. Tragam casaco e calçado fechado para o passeio de " + quando + "." }[k] || "";
  }

  // ---------- ações ----------
  function ligado() { return h && document.body.classList.contains("modo-gestao"); }
  function sessaoAtual() { var el = document.querySelector('[data-cp-parte="noite"]'); return el && R.achar(d.E.sessoes, el.dataset.id); }
  function redesenharAba() { var s = sessaoAtual(); if (s) document.querySelector('[data-cp-parte="noite"]').innerHTML = CORPO[ui.aba](s); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-cp]");
    if (!b || !ligado()) return;
    var a = b.dataset.cp, id = b.dataset.id, v = b.dataset.valor, s = id && R.achar(d.E.sessoes, id);
    if (a === "luz") { try { localStorage.setItem(LUZ, luz() ? "0" : "1"); } catch (x) { /* sem armazenamento, não guarda */ } aplicarLuz(); b.setAttribute("aria-pressed", luz()); }
    else if (a === "aba") { ui.aba = v; redesenharAba(); Array.prototype.forEach.call(b.parentElement.children, function (x) { x.setAttribute("aria-pressed", x === b); }); }
    else if (a === "presenca") {
      var r = R.marcarPresenca(d.E, { reservaId: id, usuarioId: eu().id, presenca: v });
      if (!r.ok) return d.toast(r.erro, true);
      d.salvar(); redesenharAba();
      var volta = document.querySelector('[data-cp="presenca"][data-id="' + id + '"][data-valor="' + v + '"]'); if (volta) volta.focus();
    }
    else if (a === "pagina") { ui.pagina += Number(v); d.redesenhar(); }
    else if (a === "folga") janelaFolga(v);
    else if (a === "tirar-folga") h.feito(R.marcarFolga(d.E, { usuarioId: eu().id, data: v, tirar: true }), "Folga retirada.");
    else if (a === "troca") h.formulario("", "Pedir troca de guia", "<p>" + d.esc(h.passeio(s).nome) + ", " + h.curta(s.data) + ".</p>" + h.campo("motivo", "Motivo", '<textarea id="gt-motivo" name="motivo" rows="3" maxlength="300" required></textarea>') + '<p class="gt-fraco">A dona recebe por e-mail e escolhe quem vai no seu lugar.</p>', "Enviar pedido", id, "troca");
    else if (a === "desistir-troca") h.feito(R.pedirTroca(d.E, { usuarioId: eu().id, sessaoId: id, desistir: true }), "Pedido retirado. A noite continua com você.");
    else if (a === "recado") h.formulario("", "Recado para o grupo", h.escolha("modelo", "Modelo", RECADOS, "confirmado", 'data-cp-modelo="' + id + '"') + h.campo("texto", "Mensagem", '<textarea id="gt-texto" name="texto" rows="5" maxlength="400" required>' + d.esc(textoRecado("confirmado", s)) + "</textarea>") + '<p class="gt-fraco">Vai pelo WhatsApp para ' + h.das(s).length + (h.das(s).length === 1 ? " reserva" : " reservas") + ".</p>", "Enviar recado", id, "recado");
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!ligado()) return;
    if (t.dataset.cpItem) {
      var s = R.achar(d.E.sessoes, t.dataset.id), r = R.marcarPreparo(d.E, { sessaoId: s.id, usuarioId: eu().id, item: t.dataset.cpItem, feito: t.checked }), item = t.dataset.cpItem, caixa = t.closest("[data-cp-parte]");
      if (!r.ok) return d.toast(r.erro, true);
      d.salvar(); caixa.innerHTML = preparo(s);
      Array.prototype.forEach.call(caixa.querySelectorAll("input"), function (x) { if (x.dataset.cpItem === item) x.focus(); });
    } else if (t.dataset.cpModelo) t.form.texto.value = textoRecado(t.value, R.achar(d.E.sessoes, t.dataset.cpModelo));
  });
  document.addEventListener("submit", function (e) {
    var fm = e.target, tipo = fm.dataset.cpf, r;
    if (!tipo || !ligado()) return;
    e.preventDefault();
    var c = { usuarioId: eu().id, sessaoId: fm.dataset.id };
    new FormData(fm).forEach(function (v, k) { c[k] = String(v); });
    if (tipo === "relatorio") h.feito(R.salvarRelatorio(d.E, c), "Relatório enviado. A dona já pode ler.", fm);
    else if (tipo === "folga") h.feito(R.marcarFolga(d.E, c), "Folga marcada.", fm);
    else if (tipo === "troca") h.feito(R.pedirTroca(d.E, c), "Pedido enviado para a dona.", fm);
    else if (tipo === "recado") { r = R.avisarGrupo(d.E, c); h.feito(r, r.ok && "Recado enviado para " + r.enviados + (r.enviados === 1 ? " reserva" : " reservas") + " (demonstração).", fm); }
    else if (tipo === "perfil") h.feito(R.salvarPerfilGuia(d.E, c), "Seus dados foram salvos.", fm);
  });

  window.Campo = { usar: usar, inicio: inicio, noite: noite, historico: historico, perfil: perfil, leitura: leitura, relatorio: relatorio, folgas: folgas };
})();
