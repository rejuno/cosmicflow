/*
 * Provas das regras de negócio. O mesmo arquivo roda em dois lugares:
 *  - no navegador, na página "Como foi feito" (botão "Conferir as regras agora");
 *  - no terminal, com "npm test" (testes/regras.test.mjs).
 * Cada prova começa com dados novos e cria as próprias noites, então nunca mexe na sua demonstração
 * nem depende do dia em que roda.
 */
(function () {
  var R = window.Regras, C = window.Ceu, D = window.Dados;
  var ANA = "u-ana", LUCAS = "u-c0", MARINA = "u-marina", CAIO = "u-caio", BIA = "u-bia";

  function cenario() {
    var E = D.novo(), k = { E: E, agora: new Date(), n: 0 };
    k.dia = function (n) { return C.iso(C.somaDias(C.dia(k.agora), n)); };
    // Cada noite cai num dia só dela, longe da agenda de exemplo.
    k.noite = function (o) {
      o = o || {};
      var s = { id: "prova-" + (++k.n), passeioId: o.passeio || "observacao", data: k.dia(o.dias || 100 + k.n), hora: "20:00", vagas: o.vagas || 4, destino: "alto-paraiso", status: "aberta", guiaId: o.guia || CAIO };
      E.sessoes.push(s); return s;
    };
    k.reserva = function (s, quem, pessoas) { return R.reservar(E, { sessaoId: s.id, clienteId: quem || ANA, pessoas: pessoas || 1, agora: k.agora }).reserva; };
    // "Horas antes do passeio" sem esperar o relógio: a regra recebe o "agora" como parâmetro.
    k.antes = function (s, horas) { return new Date(R.inicioSessao(s).getTime() - horas * 36e5); };
    k.depois = function (s, horas) { return k.antes(s, -horas); };
    k.ultimaMensagem = function () { return E.mensagens[0]; };
    return k;
  }
  function nega(x) { return x.ok === false && !!x.erro; }

  var L = [];
  function prova(regra, nome, roda) { L.push({ regra: regra, nome: nome, roda: function () { return roda(cenario()) === true; } }); }

  prova(1, "a última vaga só pode ser vendida uma vez", function (k) {
    var s = k.noite({ vagas: 1 });
    return !!k.reserva(s, ANA) && nega(R.reservar(k.E, { sessaoId: s.id, clienteId: LUCAS, pessoas: 1 })) && R.ocupadas(k.E, s.id) === 1;
  });
  prova(1, "a mesma pessoa não reserva a mesma noite duas vezes", function (k) {
    var s = k.noite(); k.reserva(s); return nega(R.reservar(k.E, { sessaoId: s.id, clienteId: ANA, pessoas: 1 }));
  });
  prova(1, "recusa quantidade inválida: zero, metade e acima do limite", function (k) {
    var s = k.noite({ vagas: 30 });
    return [0, 1.5, R.MAX_PESSOAS + 1].every(function (n) { return nega(R.reservar(k.E, { sessaoId: s.id, clienteId: ANA, pessoas: n })); });
  });
  prova(2, "cliente cancela com 49h de antecedência, mas não com 47h", function (k) {
    var a = k.noite(), b = k.noite(), ra = k.reserva(a), rb = k.reserva(b);
    return R.cancelarReserva(k.E, { reservaId: ra.id, usuarioId: ANA, agora: k.antes(a, 49) }).ok && nega(R.cancelarReserva(k.E, { reservaId: rb.id, usuarioId: ANA, agora: k.antes(b, 47) }));
  });
  prova(2, "com previsão ruim, dá para cancelar até a hora do passeio", function (k) {
    var s = k.noite(), r = k.reserva(s);
    return R.cancelarReserva(k.E, { reservaId: r.id, usuarioId: ANA, motivo: "ceu", nota: 2, agora: k.antes(s, 1) }).ok;
  });
  prova(2, "ninguém cancela a reserva de outra pessoa", function (k) {
    var r = k.reserva(k.noite()); return nega(R.cancelarReserva(k.E, { reservaId: r.id, usuarioId: LUCAS })) && r.status === "confirmada";
  });
  prova(3, "se o grupo não cabe na nova noite, nada muda", function (k) {
    var s = k.noite(), cheia = k.noite({ vagas: 1 }); k.reserva(s, ANA, 2);
    return nega(R.cancelarSessao(k.E, { sessaoId: s.id, usuarioId: MARINA, modo: "mover", destinoId: cheia.id })) && s.status === "aberta";
  });
  prova(3, "um guia não cancela a noite de outro", function (k) {
    return nega(R.cancelarSessao(k.E, { sessaoId: k.noite({ guia: CAIO }).id, usuarioId: BIA }));
  });
  prova(4, "o link de remarcação funciona uma vez só", function (k) {
    var s = k.noite(), r = k.reserva(s); R.cancelarSessao(k.E, { sessaoId: s.id, usuarioId: MARINA, modo: "mover", destinoId: k.noite().id });
    var p = { reservaId: r.id, token: r.proposta.token, acao: "aceitar" };
    return R.responderRemarcacao(k.E, p).ok && nega(R.responderRemarcacao(k.E, p));
  });
  prova(4, "o link de remarcação expira", function (k) {
    var s = k.noite(), r = k.reserva(s); R.cancelarSessao(k.E, { sessaoId: s.id, usuarioId: MARINA, modo: "pedir", agora: k.agora });
    return nega(R.responderRemarcacao(k.E, { reservaId: r.id, token: r.proposta.token, acao: "cancelar", agora: new Date(k.agora.getTime() + (R.VALIDADE_LINK_DIAS * 24 + 1) * 36e5) }));
  });
  prova(5, "rodar o alerta duas vezes não repete o aviso", function (k) {
    k.E.sessoes = []; k.E.reservas = []; var s = k.noite({ dias: 3 }); k.reserva(s);
    function ruim() { return 1; }
    return R.verificarAlertas(k.E, k.agora, ruim) > 0 && R.verificarAlertas(k.E, k.agora, ruim) === 0;
  });
  prova(6, "exige um nome para cada vaga reservada", function (k) {
    var r = k.reserva(k.noite(), ANA, 2);
    return nega(R.informarViajantes(k.E, { reservaId: r.id, usuarioId: ANA, nomes: ["Ana Souza"] })) && R.informarViajantes(k.E, { reservaId: r.id, usuarioId: ANA, nomes: ["Ana Souza", "Davi Souza"] }).ok;
  });
  prova(7, "o cadastro mostra todos os erros de uma vez", function (k) {
    return R.validarCadastro(k.E, {}, k.agora).length >= 5;
  });
  prova(7, "não aceita menor de 18 nem e-mail repetido", function (k) {
    var campos = R.validarCadastro(k.E, { nome: "Nina Luz", nascimento: k.dia(-17 * 365), tel: "61999990000", email: "ANA@exemplo.com", senha: "estrela123", senha2: "estrela123", aceite: true }, k.agora).map(function (e) { return e.campo; });
    return campos.join() === "nascimento,email";
  });
  prova(8, "avisa que o céu melhorou, e só uma vez", function (k) {
    var s = k.noite(); R.vigiarCeu(k.E, { sessaoId: s.id, usuarioId: ANA, nota: 2 });
    function bom() { return 8; }
    return R.verificarMelhoras(k.E, k.agora, bom) === 1 && R.verificarMelhoras(k.E, k.agora, bom) === 0;
  });
  prova(8, "não chama ninguém para uma noite lotada", function (k) {
    var s = k.noite({ vagas: 1 }); k.reserva(s, LUCAS); R.vigiarCeu(k.E, { sessaoId: s.id, usuarioId: ANA, nota: 2 });
    return R.verificarMelhoras(k.E, k.agora, function () { return 8; }) === 0;
  });
  prova(9, "só recebe a partir do dia do passeio, e uma vez", function (k) {
    var s = k.noite(), r = k.reserva(s), p = { reservaId: r.id, usuarioId: CAIO, forma: "pix" }, noDia = Object.assign({ agora: k.depois(s, 1) }, p);
    return nega(R.registrarPagamento(k.E, p)) && R.registrarPagamento(k.E, noDia).ok && nega(R.registrarPagamento(k.E, noDia));
  });
  prova(9, "só a dona desfaz um pagamento", function (k) {
    var s = k.noite(), r = k.reserva(s); R.registrarPagamento(k.E, { reservaId: r.id, usuarioId: CAIO, forma: "pix", agora: k.depois(s, 1) });
    return nega(R.desfazerPagamento(k.E, { reservaId: r.id, usuarioId: CAIO })) && R.desfazerPagamento(k.E, { reservaId: r.id, usuarioId: MARINA }).ok;
  });
  prova(10, "ao repetir por semanas, pula os conflitos e diz quais foram", function (k) {
    k.noite({ dias: 157 });
    var x = R.criarSessoes(k.E, { usuarioId: MARINA, passeioId: "familia", data: k.dia(150), hora: "19:00", vagas: 5, guiaId: CAIO, semanas: "3" });
    return x.ok && x.criadas.length === 2 && x.puladas.length === 1;
  });
  prova(11, "o preço novo não muda uma reserva antiga", function (k) {
    var r = k.reserva(k.noite(), ANA, 2), antes = R.valor(k.E, r), p = R.achar(k.E.passeios, "observacao");
    return R.editarPasseio(k.E, { usuarioId: MARINA, passeioId: p.id, preco: "999", vagas: 10, guiaId: CAIO, resumo: p.resumo }).ok && p.preco === 999 && R.valor(k.E, r) === antes;
  });
  prova(12, "a reserva feita pela equipe passa pelo mesmo limite de vagas", function (k) {
    var s = k.noite({ vagas: 1 }), contas = k.E.usuarios.length;
    return nega(R.reservarPelaEquipe(k.E, { usuarioId: MARINA, sessaoId: s.id, pessoas: 2, nome: "Nina Luz", email: "nina@exemplo.com", telefone: "61999990000" })) && k.E.usuarios.length === contas;
  });
  prova(13, "quem sai da equipe perde o acesso, e guia com noites marcadas não sai", function (k) {
    k.noite({ guia: BIA }); R.convidarGuia(k.E, { usuarioId: MARINA, nome: "Nina Luz", email: "nina@exemplo.com", telefone: "62999990000" });
    var nova = k.E.usuarios[k.E.usuarios.length - 1];
    return nega(R.mudarAcesso(k.E, { usuarioId: MARINA, guiaId: BIA, ativo: false })) && R.mudarAcesso(k.E, { usuarioId: MARINA, guiaId: nova.id, ativo: false }).ok && !R.ehEquipe(nova);
  });
  prova(14, "só aceita itens da lista daquele passeio", function (k) {
    var s = k.noite({ passeio: "astrofoto" });
    return nega(R.marcarPreparo(k.E, { sessaoId: s.id, usuarioId: CAIO, item: "Telescópio e oculares", feito: true })) && R.marcarPreparo(k.E, { sessaoId: s.id, usuarioId: CAIO, item: "Tripé reserva", feito: true }).ok;
  });
  prova(15, "o relatório só abre depois que o passeio começa", function (k) {
    var s = k.noite(), p = { sessaoId: s.id, usuarioId: CAIO, ceu: "bom", visto: "Júpiter e Saturno" };
    return nega(R.salvarRelatorio(k.E, p)) && R.salvarRelatorio(k.E, Object.assign({ agora: k.depois(s, 2) }, p)).ok;
  });
  prova(16, "o guia não marca folga num dia com passeio", function (k) {
    var s = k.noite(); return nega(R.marcarFolga(k.E, { usuarioId: CAIO, data: s.data })) && R.marcarFolga(k.E, { usuarioId: CAIO, data: k.dia(180) }).ok;
  });
  prova(16, "pedir troca não tira o guia da noite antes da resposta da dona", function (k) {
    var s = k.noite(); return R.pedirTroca(k.E, { sessaoId: s.id, usuarioId: CAIO, motivo: "Consulta médica" }).ok && s.guiaId === CAIO && k.ultimaMensagem().assunto === "Pedido de troca de guia";
  });
  prova(17, "o recado vai para cada reserva ativa da noite", function (k) {
    var s = k.noite(); k.reserva(s, ANA); k.reserva(s, LUCAS);
    return R.avisarGrupo(k.E, { sessaoId: s.id, usuarioId: CAIO, texto: "Levem casaco!" }).enviados === 2 && nega(R.avisarGrupo(k.E, { sessaoId: s.id, usuarioId: BIA, texto: "Levem casaco!" }));
  });

  window.Provas = { lista: L };
})();
