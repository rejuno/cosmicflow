/*
 * Página de uma viagem (#/cliente/viagem/:id) e o comprovante para mostrar no dia.
 * Recebe de cliente.js os dados e as funções de apoio em `h`. Cliques usam data-vg.
 */
(function () {
  var C = window.Ceu, R = window.Regras;
  var calmo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var h = null, atual = null, alvo = null, ultima = null, aba = "roteiro";

  function codigo(r) { return "TC-" + r.id.split("-").pop().toUpperCase().padStart(5, "0"); }
  function minutos(dur) { var m = /(\d+)h(\d*)/.exec(dur); return m ? m[1] * 60 + Number(m[2] || 0) : 120; }
  function mais(s, min) { return new Date(R.inicioSessao(s).getTime() + min * 6e4); }
  function relogio(dt) { return dt.getHours() + "h" + (dt.getMinutes() ? String(dt.getMinutes()).padStart(2, "0") : ""); }
  function linha(t, v) { return "<div><dt>" + t + "</dt><dd>" + v + "</dd></div>"; }
  function painel(id, titulo, corpo) { return '<section class="sis-painel"' + (id ? ' id="vg-' + id + '" tabindex="-1"' : "") + "><h2>" + titulo + "</h2>" + corpo + "</section>"; }

  // ---------- pedaços ----------
  function resposta(r) {
    var d = h.d, s = h.sessao(r), espera = r.status === "aguardando_cliente", orig = r.proposta && R.achar(d.E.sessoes, r.proposta.deSessaoId);
    return '<div class="cl-resposta"><p><b>' + (espera ? "A agência remarcou para " + d.fmtData(s.data, true) + ", " + h.hora(s.hora) + "." : "A noite de " + (orig ? d.fmtData(orig.data, true) : "") + " foi cancelada.") + "</b> Motivo: " + d.esc(orig && orig.motivo || "previsão de céu fechado") + ". Responda até " + d.fmtHora(r.proposta.expiraEm) + ".</p>" +
      '<form data-form="responder" data-reserva="' + r.id + '">' + (espera ? '<button class="btn btn--pri" type="submit" name="acao" value="aceitar">Confirmar nova data</button>' : "") +
      '<div class="campo"><label for="cl-nova">' + (espera ? "Ou escolha outra noite" : "Escolha a nova noite") + '</label><select id="cl-nova" name="sessao">' + (d.opcoesNovaData(r) || '<option value="">Sem datas com vaga</option>') + "</select></div>" +
      '<div class="acoes"><button class="btn' + (espera ? "" : " btn--pri") + '" type="submit" name="acao" value="escolher">Mudar para esta noite</button><button class="btn btn--perigo" type="submit" name="acao" value="cancelar">Prefiro cancelar</button></div><p class="erro" data-erro role="alert" hidden></p></form></div>';
  }
  function levar(r, p) {
    var itens = h.itensMala(p), mala = r.mala || {}, n = itens.filter(function (x) { return mala[x]; }).length;
    return '<p class="muted small" data-vg-conta>' + n + " de " + itens.length + " separados</p>" + '<ul class="vg-mala">' + itens.map(function (x) { return '<li><label><input type="checkbox" data-vg-item="' + h.d.esc(x) + '"' + (mala[x] ? " checked" : "") + "><span>" + h.d.esc(x) + "</span></label></li>"; }).join("") + "</ul>";
  }
  function quem(r) {
    var campos = "", d = h.d;
    for (var i = 0; i < r.pessoas; i++) campos += '<div class="campo"><label for="vg-n' + i + '">' + (i ? "Pessoa " + (i + 1) : "Responsável") + '</label><input id="vg-n' + i + '" name="nome" autocomplete="off" value="' + d.esc(r.viajantes ? r.viajantes[i] || "" : i ? "" : d.u.nome) + '"></div>';
    return '<form data-form="viajantes" data-reserva="' + r.id + '" novalidate>' + campos + '<div class="campo"><label for="vg-recado">Recado para o guia (opcional)</label><textarea id="vg-recado" name="recado" rows="2" maxlength="300" placeholder="Ex.: vamos com uma criança de 7 anos">' + d.esc(r.recado || "") + '</textarea></div><p class="erro" data-erro role="alert" hidden></p><button class="btn' + (r.viajantes ? "" : " btn--pri") + '" type="submit">' + (r.viajantes ? "Atualizar" : "Salvar quem vai") + "</button></form>";
  }
  function ceu(s) {
    var data = C.deIso(s.data), l = C.lua(data), nv = C.nuvensPorHora(s.destino, data);
    return '<p class="vg-ceu">' + h.notaHtml(s) + "</p><p>" + (C.nivel(h.nota(s)) === "ruim" ? "Se continuar assim, a agência oferece outra data sem custo" : C.FRASE[C.nivel(h.nota(s))]) + ".</p>" +
      '<div class="vg-nuvens" role="img" aria-label="Nuvens por hora: ' + nv.map(function (v, i) { return (18 + i) % 24 + "h " + v + "%"; }).join(", ") + '">' + nv.map(function (v, i) { return '<span><i style="height:' + Math.max(4, v) + '%"></i><small>' + (i % 3 ? "" : (18 + i) % 24 + "h") + "</small></span>"; }).join("") + '</div><p class="muted small">Nuvens por hora: quanto menor a barra, melhor.</p>' +
      '<p class="vg-lua">' + C.luaSvg(data, 30) + "<span><b>" + l.nome + "</b><br><small>" + Math.round(l.iluminacao * 100) + "% iluminada</small></span></p>";
  }
  function cancelar(r, s) {
    var horas = R.PRAZO_CANCELAMENTO_H, prazo = mais(s, -horas * 60);
    if (R.horasAte(s, new Date()) < horas && h.nota(s) < R.NOTA_RUIM) return '<p>O prazo normal acabou, mas com a previsão ruim você ainda pode cancelar sem custo.</p><button class="btn" type="button" data-cl="cancelar-ceu" data-id="' + r.id + '">Cancelar por causa do céu</button>';
    if (R.horasAte(s, new Date()) < horas) return "<p>O prazo para cancelar pelo sistema acabou. Para mudar algo, fale com a gente.</p><button class=\"btn\" type=\"button\" data-acao=\"zap-agencia\">" + h.d.iconeZap + "Falar no WhatsApp</button>";
    return "<p>Grátis até <b>" + prazo.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) + ", às " + relogio(prazo) + '</b>.</p><div data-vg-cancelar><button class="btn" type="button" data-vg="cancelar">Cancelar reserva</button></div>';
  }

  // ---------- página ----------
  function tela(ajuda, id) {
    h = ajuda;
    var d = h.d, r = h.minhas().filter(function (x) { return x.id === id; })[0]; // só as da própria conta
    atual = r || null;
    if (!r) return null;
    var s = h.sessao(r), p = h.passeio(s.passeioId), espera = h.pedeResposta(r), semData = r.status === "escolher_data", viva = r.status === "confirmada" && d.futura(s);
    if (id !== ultima) { ultima = id; aba = "roteiro"; }
    if (alvo) { aba = alvo === "ceu" ? "ceu" : "preparar"; var a = alvo; alvo = null; setTimeout(function () { var el = document.getElementById("vg-" + a); if (el) { el.scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "nearest" }); el.focus({ preventScroll: true }); } }, 550); }
    var acoes = viva ? '<button class="btn btn--pri" type="button" data-cl="comprovante" data-id="' + r.id + '">Ver comprovante</button><button class="btn" type="button" data-vg="agenda">Pôr na agenda</button>' : espera ? "" : '<a class="btn btn--pri" href="#/cliente/reservar">' + (r.status === "cancelada" ? "Marcar outra data" : "Viajar de novo") + "</a>";
    var foto = '<div class="sis-foto">' + h.fotoHtml(h.FOTO[p.id] || "ceu-parque", '<div class="sis-marcas">' + (viva ? '<b class="sis-conta-dias">' + h.contagem(s) + "</b>" : "") + h.situacao(r) + "</div><h1>" + d.esc(p.nome) + "</h1><p><em>" + d.esc(d.destinos[s.destino].nome) + "</em></p>",
      h.marcaGuia(s) + (semData ? "<p>Data a escolher.</p>" : h.fatos(h.fatosDe(s, r.pessoas, viva, R.valor(d.E, r)))) + '<div class="acoes">' + acoes + "</div>") + "</div>";
    return h.quadro("foto", foto, '<div class="vg-cabeca"><a class="link small" href="#/cliente/viagens">← Minhas viagens</a><span class="muted small">Reserva ' + codigo(r) + "</span></div>" + (espera ? resposta(r) : "") + (viva ? h.avisoCeu(r, "viagem") : "") + '<div class="vg-area" data-vg-area>' + area() + "</div>");
  }

  // ---------- abas da viagem ----------
  function area() {
    var d = h.d, r = atual, s = h.sessao(r), p = h.passeio(s.passeioId), f = Passeios.ficha(p.id) || { roteiro: [] }, g = h.guiaDe(s), semData = r.status === "escolher_data", viva = r.status === "confirmada" && d.futura(s);
    var encontro = f.encontro || d.esc(d.destinos[s.destino].nome), mapa = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(encontro + ", " + d.destinos[s.destino].cidade);
    var abas = [["roteiro", "Roteiro"]].concat(viva ? [["preparar", "Preparar"], ["ceu", "Céu"]] : [], [["reserva", "Reserva"]]);
    if (!abas.some(function (a) { return a[0] === aba; })) aba = "roteiro";
    var CORPO = {
      roteiro: function () {
        return painel("", "Roteiro da noite", '<ol class="ps-roteiro">' + f.roteiro.map(function (x) { return "<li><time>" + (semData ? "+" + Math.floor(x[0] / 60) + "h" + (x[0] % 60 || "") : relogio(mais(s, x[0]))) + "</time><h3>" + x[1] + "</h3><p>" + x[2] + "</p></li>"; }).join("") + "</ol>") + '<div class="sis-pilha">' +
          (g ? painel("", viva ? "Quem guia você" : "Quem guia este passeio", '<div class="vg-guia"><span data-perfil="' + g.id + '">' + h.rosto(g, 84) + "</span>" + "<div><b>" + d.esc(g.nome) + "</b><p>" + (g.perfil ? g.perfil.sobre : "Guia da Trilha Celeste.") + '</p><button class="ac-link" type="button" data-perfil="' + g.id + '">Ver perfil completo</button></div></div>') : "") +
          painel("", "Ponto de encontro", "<p><b>" + encontro + "</b><br><span class=\"muted\">" + (f.chegar || "") + '</span></p><a class="btn" href="' + mapa + '" target="_blank" rel="noopener noreferrer">' + h.icone("lugar") + "Abrir no mapa</a>") +
          painel("", "O que está incluído", '<ul class="vg-inclui">' + Passeios.inclui.map(function (x) { return "<li>" + h.icone("certo") + x + "</li>"; }).join("") + '</ul><p class="muted small">Não inclui: ' + Passeios.naoInclui.charAt(0).toLowerCase() + Passeios.naoInclui.slice(1) + "</p>") + "</div>";
      },
      preparar: function () { return painel("quem", "Quem vai", quem(r)) + painel("levar", "O que levar", levar(r, p)); },
      ceu: function () { return painel("ceu", "Céu da sua noite", ceu(s)); },
      reserva: function () {
        return '<div class="sis-pilha">' + (semData ? "" : painel("", "Resumo", '<dl class="sis-linhas">' + linha("Encontro", h.hora(s.hora)) + linha("Volta prevista", relogio(mais(s, minutos(p.duracao)))) + linha("Duração", p.duracao) + linha("Nível", d.esc(p.nivel)) + linha("Sua reserva", h.pessoas(r.pessoas)) + (viva ? linha("Grupo", R.ocupadas(d.E, s.id) + " de " + s.vagas + " vagas ocupadas") : "") + (r.viajantes ? linha("Quem vai", r.viajantes.map(d.esc).join(", ")) : "") + "</dl>")) +
          painel("", "Histórico da reserva", '<ol class="vg-historico">' + r.historico.slice().reverse().map(function (x) { return "<li><time>" + d.fmtHora(x.em) + "</time>" + d.esc(h.semIso(x.texto)) + "</li>"; }).join("") + "</ol>") + '</div><div class="sis-pilha">' +
          painel("", "Pagamento", '<dl class="sis-linhas">' + linha(h.pessoas(r.pessoas) + " × " + d.reais(R.valor(d.E, r) / r.pessoas), d.reais(R.valor(d.E, r))) + '</dl><p class="muted small">' + (r.status === "cancelada" ? "Reserva cancelada. Nada foi cobrado." : viva || h.pedeResposta(r) ? "Você paga só no dia, em dinheiro, Pix ou cartão." : r.pagamento ? "Pago no local, em " + R.FORMAS[r.pagamento.forma] + "." : "O pagamento é feito no local, no dia do passeio.") + "</p>") +
          (viva ? painel("", "Cancelamento", cancelar(r, s)) + painel("", "Precisa de ajuda?", '<button class="btn" type="button" data-acao="zap-agencia">' + d.iconeZap + "Falar com a equipe</button>") : "") + "</div>";
      }
    };
    return '<div class="cl-abas vg-abas" role="group" aria-label="Partes da viagem">' + abas.map(function (a) { return '<button type="button" data-vg="aba" data-valor="' + a[0] + '" aria-pressed="' + (aba === a[0]) + '">' + a[1] + "</button>"; }).join("") + '</div><div class="vg-corpo vg-corpo--' + aba + '">' + CORPO[aba]() + "</div>";
  }

  // ---------- comprovante e agenda ----------
  function comprovante(ajuda, id) {
    h = ajuda;
    var d = h.d, r = h.minhas().filter(function (x) { return x.id === id; })[0], j = document.getElementById("janela");
    if (!r) return;
    var s = h.sessao(r), p = h.passeio(s.passeioId), f = Passeios.ficha(p.id) || {}, g = h.guiaDe(s);
    j.innerHTML = '<div class="vg-comprovante"><p class="logo"><svg aria-hidden="true"><use href="#simbolo"/></svg>Trilha Celeste</p><h2 id="vg-comprovante-t">Comprovante de reserva</h2><p class="vg-codigo">' + codigo(r) + "</p>" +
      '<dl class="sis-linhas">' + linha("Passeio", d.esc(p.nome)) + linha("Data", d.fmtData(s.data, true) + ", às " + h.hora(s.hora)) + linha("Encontro", f.encontro || d.esc(d.destinos[s.destino].nome)) + (g ? linha("Guia", d.esc(g.nome)) : "") + linha("Responsável", d.esc(d.u.nome)) + linha("Quem vai", r.viajantes ? r.viajantes.map(d.esc).join(", ") : h.pessoas(r.pessoas)) + linha(r.pagamento ? "Pago" : "A pagar no dia", d.reais(R.valor(d.E, r))) + "</dl>" +
      '<p class="small">Mostre esta tela ou o código ao guia na chegada.</p><div class="acoes"><button class="btn btn--pri" type="button" data-vg="imprimir">Imprimir ou salvar em PDF</button><button class="btn" type="button" data-vg="fechar">Fechar</button></div></div>';
    j.setAttribute("aria-labelledby", "vg-comprovante-t");
    j.showModal();
    if (window.Movimento) Movimento.abrirJanela(j);
  }
  function agenda() { // arquivo .ics: abre no Google Agenda, Outlook e no celular
    var s = h.sessao(atual), p = h.passeio(s.passeioId), f = Passeios.ficha(p.id) || {};
    function dt(x) { return x.toISOString().replace(/[-:]|\.\d+/g, ""); }
    function txt(x) { return x.replace(/([,;\\])/g, "\\$1"); }
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Trilha Celeste//Reservas//PT", "BEGIN:VEVENT", "UID:" + atual.id + "@trilhaceleste.example", "DTSTAMP:" + dt(new Date()), "DTSTART:" + dt(mais(s, 0)), "DTEND:" + dt(mais(s, minutos(p.duracao))), "SUMMARY:" + txt(p.nome), "LOCATION:" + txt(f.encontro || h.d.destinos[s.destino].nome), "DESCRIPTION:" + txt("Reserva " + codigo(atual) + ". Levar: " + p.leva + "."), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "trilha-celeste-" + s.data + ".ics"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    h.d.toast("Arquivo criado. Abra para pôr a viagem na sua agenda.");
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-vg]");
    if (!b) return;
    var a = b.dataset.vg, caixa = document.querySelector("[data-vg-cancelar]");
    if (a === "fechar") document.getElementById("janela").close();
    else if (a === "imprimir") window.print();
    else if (a === "agenda") agenda();
    else if (a === "aba") { aba = b.dataset.valor; document.querySelector("[data-vg-area]").innerHTML = area(); document.querySelector('[data-vg="aba"][aria-pressed="true"]').focus({ preventScroll: true }); }
    else if (a === "cancelar") { caixa.innerHTML = '<p><b>Cancelar esta viagem?</b> Sua vaga volta para a agenda.</p><div class="acoes"><button class="btn btn--perigo" type="button" data-acao="cancelar-reserva" data-id="' + atual.id + '">Sim, cancelar</button><button class="btn" type="button" data-vg="desistir">Voltar</button></div>'; caixa.querySelector('[data-vg="desistir"]').focus(); }
    else if (a === "desistir") { caixa.innerHTML = '<button class="btn" type="button" data-vg="cancelar">Cancelar reserva</button>'; caixa.firstChild.focus(); }
  });
  document.addEventListener("change", function (e) {
    var item = e.target.dataset.vgItem;
    if (!item || !atual) return;
    (atual.mala = atual.mala || {})[item] = e.target.checked;
    h.d.salvar();
    var l = document.querySelectorAll("[data-vg-item]");
    document.querySelector("[data-vg-conta]").textContent = document.querySelectorAll("[data-vg-item]:checked").length + " de " + l.length + " separados";
  });

  window.Viagem = { codigo: codigo, tela: tela, comprovante: comprovante, irAte: function (onde) { alvo = onde; } };
})();
