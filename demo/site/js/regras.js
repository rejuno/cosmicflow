/*
 * Regras de negócio da Trilha Celeste.
 * Funções puras: recebem o estado e devolvem { ok, erro } ou { ok, ... }, sem mexer na tela.
 * No sistema real estas regras rodam no backend, dentro de uma transação do banco
 * (assim duas pessoas nunca ficam com a mesma última vaga).
 */
(function () {
  var PRAZO_CANCELAMENTO_H = 48;
  var VALIDADE_LINK_DIAS = 7;
  var MAX_PESSOAS = 8;
  var NOTA_RUIM = 4;
  var ATIVAS = ["confirmada", "aguardando_cliente"];

  function inicioSessao(s) { return new Date(s.data + "T" + s.hora + ":00"); }
  function horasAte(s, agora) { return (inicioSessao(s) - agora) / 36e5; }
  function achar(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; }
  function novoId(prefixo) { return prefixo + "-" + Math.random().toString(36).slice(2, 9); }
  function novoToken() { return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); }
  function ativa(r) { return ATIVAS.indexOf(r.status) >= 0; }
  function ehEquipe(u) { return !!u && u.ativo !== false && (u.papel === "dono" || u.papel === "guia"); }
  // Registro de atividades: quem da equipe fez o quê e quando. Só cresce, ninguém edita.
  function auditar(estado, usuarioId, area, texto, agora) {
    estado.auditoria = estado.auditoria || [];
    estado.auditoria.unshift({ id: novoId("aud"), em: (agora || new Date()).toISOString(), usuarioId: usuarioId, area: area, texto: texto });
    if (estado.auditoria.length > 500) estado.auditoria.length = 500;
  }

  function ocupadas(estado, sessaoId) {
    return estado.reservas.reduce(function (t, r) { return r.sessaoId === sessaoId && ativa(r) ? t + r.pessoas : t; }, 0);
  }
  function vagasLivres(estado, sessao) { return Math.max(0, sessao.vagas - ocupadas(estado, sessao.id)); }

  function registrar(reserva, texto, agora) { reserva.historico.push({ em: agora.toISOString(), texto: texto }); }

  function mensagem(estado, canal, para, assunto, texto, agora) {
    estado.mensagens.unshift({ id: novoId("msg"), em: agora.toISOString(), canal: canal, para: para, assunto: assunto, texto: texto });
  }

  // Verifica se uma sessão aceita `pessoas` novas reservas agora.
  function podeReceber(estado, sessao, pessoas, agora) {
    if (!sessao) return "Essa sessão não existe.";
    if (sessao.status === "cancelada") return "Essa sessão foi cancelada.";
    if (inicioSessao(sessao) <= agora) return "Essa sessão já aconteceu.";
    var livres = vagasLivres(estado, sessao);
    if (livres === 0) return "Essa sessão está lotada.";
    if (pessoas > livres) return "Só " + (livres === 1 ? "resta 1 vaga" : "restam " + livres + " vagas") + " nessa sessão.";
    return null;
  }

  // REGRA 1: reservar. Nunca passa do limite de vagas nem reserva duas vezes a mesma sessão.
  function reservar(estado, p) {
    var agora = p.agora || new Date();
    var sessao = achar(estado.sessoes, p.sessaoId);
    var cliente = achar(estado.usuarios, p.clienteId);
    if (!cliente) return { ok: false, erro: "Entre na sua conta para reservar." };
    var pessoas = Number(p.pessoas);
    if (!Number.isInteger(pessoas) || pessoas < 1 || pessoas > MAX_PESSOAS) return { ok: false, erro: "Escolha de 1 a " + MAX_PESSOAS + " pessoas." };
    var erro = podeReceber(estado, sessao, pessoas, agora);
    if (erro) return { ok: false, erro: erro };
    var repetida = estado.reservas.some(function (r) { return r.sessaoId === sessao.id && r.clienteId === cliente.id && ativa(r); });
    if (repetida) return { ok: false, erro: "Você já tem uma reserva nessa sessão. Altere a que já existe." };

    var reserva = { id: novoId("res"), sessaoId: sessao.id, clienteId: cliente.id, pessoas: pessoas, precoUnit: achar(estado.passeios, sessao.passeioId).preco, status: "confirmada", criadaEm: agora.toISOString(), historico: [], proposta: null };
    registrar(reserva, "Reserva feita para " + pessoas + (pessoas === 1 ? " pessoa" : " pessoas"), agora);
    estado.reservas.push(reserva);
    mensagem(estado, "email", cliente.email, "Reserva confirmada", "Sua reserva para " + sessao.data + " às " + sessao.hora + " está confirmada. Pagamento no local.", agora);
    return { ok: true, reserva: reserva };
  }

  // REGRA 2: cancelar. O cliente só cancela a própria reserva e até 48h antes; a equipe cancela sempre.
  // Exceção: com previsão ruim (nota abaixo de NOTA_RUIM), o prazo de 48h não vale e dá para cancelar até a hora do passeio.
  // Quem calcula a nota (p.nota) é o sistema, nunca o navegador do cliente.
  function cancelarReserva(estado, p) {
    var agora = p.agora || new Date();
    var reserva = achar(estado.reservas, p.reservaId);
    var usuario = achar(estado.usuarios, p.usuarioId);
    if (!reserva || !usuario) return { ok: false, erro: "Reserva não encontrada." };
    if (!ehEquipe(usuario) && reserva.clienteId !== usuario.id) return { ok: false, erro: "Você só pode cancelar as suas reservas." };
    if (usuario.papel === "guia" && achar(estado.sessoes, reserva.sessaoId).guiaId !== usuario.id) return { ok: false, erro: "Essa noite é de outro guia." };
    if (reserva.status === "cancelada") return { ok: false, erro: "Essa reserva já estava cancelada." };
    var sessao = achar(estado.sessoes, reserva.sessaoId);
    var peloCeu = p.motivo === "ceu" && p.nota < NOTA_RUIM;
    if (!ehEquipe(usuario) && reserva.status === "confirmada" && horasAte(sessao, agora) <= 0) return { ok: false, erro: "Esse passeio já começou." };
    if (!ehEquipe(usuario) && !peloCeu && reserva.status === "confirmada" && horasAte(sessao, agora) < PRAZO_CANCELAMENTO_H) {
      return { ok: false, erro: "Faltam menos de " + PRAZO_CANCELAMENTO_H + "h para o passeio. Fale com a agência para cancelar." };
    }
    reserva.status = "cancelada";
    reserva.proposta = null;
    registrar(reserva, "Cancelada por " + (ehEquipe(usuario) ? "a agência" : peloCeu ? "você, por causa da previsão do céu" : "você"), agora);
    if (ehEquipe(usuario)) auditar(estado, usuario.id, "Reservas", "Cancelou a reserva de " + achar(estado.usuarios, reserva.clienteId).nome + " em " + sessao.data.slice(8) + "/" + sessao.data.slice(5, 7), agora);
    if (peloCeu) mensagem(estado, "email", usuario.email, "Passeio cancelado", "Cancelamos sua reserva de " + sessao.data + " por causa da previsão do céu. Nada foi cobrado.", agora);
    return { ok: true };
  }

  // REGRA 3: a equipe cancela uma sessão inteira (céu ruim, chuva) e escolhe:
  //  "pedir": cada cliente recebe um link para escolher outra data;
  //  "mover": a equipe já escolhe a nova sessão e o cliente só confirma.
  function cancelarSessao(estado, p) {
    var agora = p.agora || new Date();
    var usuario = achar(estado.usuarios, p.usuarioId);
    if (!ehEquipe(usuario)) return { ok: false, erro: "Só a equipe da agência pode cancelar uma sessão." };
    var sessao = achar(estado.sessoes, p.sessaoId);
    if (!sessao || sessao.status === "cancelada") return { ok: false, erro: "Essa sessão já estava cancelada." };
    if (usuario.papel === "guia" && sessao.guiaId !== usuario.id) return { ok: false, erro: "Essa noite é de outro guia." };
    var afetadas = estado.reservas.filter(function (r) { return r.sessaoId === sessao.id && ativa(r); });
    var destino = null;
    if (p.modo === "mover") {
      destino = achar(estado.sessoes, p.destinoId);
      if (!destino || destino.id === sessao.id) return { ok: false, erro: "Escolha a nova sessão." };
      var total = afetadas.reduce(function (t, r) { return t + r.pessoas; }, 0);
      var erro = podeReceber(estado, destino, total, agora);
      if (erro) return { ok: false, erro: erro + " São " + total + " pessoas para mudar." };
    }
    sessao.status = "cancelada";
    sessao.motivo = p.motivo || "Previsão de céu fechado";
    var passeio = achar(estado.passeios, sessao.passeioId);
    afetadas.forEach(function (r) {
      var cliente = achar(estado.usuarios, r.clienteId);
      var expira = new Date(agora.getTime() + VALIDADE_LINK_DIAS * 864e5);
      r.proposta = { token: novoToken(), expiraEm: expira.toISOString(), usada: false, deSessaoId: sessao.id };
      if (destino) {
        r.sessaoId = destino.id;
        r.status = "aguardando_cliente";
        registrar(r, "A agência remarcou para " + destino.data + " às " + destino.hora + ". Falta você confirmar.", agora);
        mensagem(estado, "email", cliente.email, "Seu passeio foi remarcado", "O céu de " + sessao.data + " não vai colaborar. Remarcamos " + passeio.nome + " para " + destino.data + " às " + destino.hora + ". Confirme pelo link (vale " + VALIDADE_LINK_DIAS + " dias).", agora);
      } else {
        r.status = "escolher_data";
        registrar(r, "A agência cancelou a sessão de " + sessao.data + ". Escolha uma nova data.", agora);
        mensagem(estado, "email", cliente.email, "Escolha uma nova data", "O céu de " + sessao.data + " não vai colaborar. Escolha outra noite para " + passeio.nome + " pelo link (vale " + VALIDADE_LINK_DIAS + " dias).", agora);
      }
    });
    auditar(estado, usuario.id, "Agenda", "Cancelou " + passeio.nome + " de " + sessao.data.slice(8) + "/" + sessao.data.slice(5, 7) + ": " + sessao.motivo, agora);
    return { ok: true, afetadas: afetadas.length, destino: destino };
  }

  // REGRA 4: o cliente responde a remarcação. O link vale uma vez só e expira.
  function responderRemarcacao(estado, p) {
    var agora = p.agora || new Date();
    var r = achar(estado.reservas, p.reservaId);
    if (!r || !r.proposta) return { ok: false, erro: "Não há remarcação pendente nessa reserva." };
    if (r.proposta.token !== p.token) return { ok: false, erro: "Esse link não é válido." };
    if (r.proposta.usada) return { ok: false, erro: "Esse link já foi usado." };
    if (new Date(r.proposta.expiraEm) < agora) return { ok: false, erro: "Esse link expirou. Fale com a agência." };

    if (p.acao === "aceitar") {
      if (r.status !== "aguardando_cliente") return { ok: false, erro: "Escolha uma data primeiro." };
      r.status = "confirmada";
      registrar(r, "Você confirmou a nova data", agora);
    } else if (p.acao === "escolher") {
      var nova = achar(estado.sessoes, p.sessaoId);
      var estavaSegurando = r.status === "aguardando_cliente";
      if (estavaSegurando) r.status = "escolher_data"; // libera a vaga segurada antes de conferir a nova
      var erro = podeReceber(estado, nova, r.pessoas, agora);
      if (erro) { if (estavaSegurando) r.status = "aguardando_cliente"; return { ok: false, erro: erro }; }
      r.sessaoId = nova.id;
      r.status = "confirmada";
      registrar(r, "Você escolheu " + nova.data + " às " + nova.hora, agora);
    } else if (p.acao === "cancelar") {
      r.status = "cancelada";
      registrar(r, "Você preferiu cancelar", agora);
    } else return { ok: false, erro: "Ação desconhecida." };
    r.proposta.usada = true;
    return { ok: true };
  }

  // REGRA 5: alerta de céu ruim para o dono e os guias. Roda todo dia e é idempotente:
  // rodar duas vezes no mesmo dia não manda o mesmo aviso duas vezes.
  function verificarAlertas(estado, agora, notaDe) {
    var enviados = 0;
    estado.sessoes.forEach(function (s) {
      if (s.status !== "aberta") return;
      var h = horasAte(s, agora);
      if (h < 0 || h > 7 * 24) return;
      if (ocupadas(estado, s.id) === 0) return;
      var nota = notaDe(s);
      if (nota >= estado.config.limite) return;
      var chave = s.id + "@" + nota.toFixed(1);
      if (estado.alertasEnviados[chave]) return;
      estado.alertasEnviados[chave] = agora.toISOString();
      var passeio = achar(estado.passeios, s.passeioId);
      estado.usuarios.filter(ehEquipe).forEach(function (u) {
        if (u.alertas.email) {
          mensagem(estado, "email", u.email, "Céu ruim: " + passeio.nome + " em " + s.data, "A nota do céu para " + s.data + " às " + s.hora + " caiu para " + nota.toFixed(1).replace(".", ",") + ". Há " + ocupadas(estado, s.id) + " pessoas reservadas. Avalie remarcar.", agora);
          enviados++;
        }
      });
    });
    return enviados;
  }

  // REGRA 6: quem vai na viagem. Só o dono da reserva informa, com um nome por vaga reservada.
  function informarViajantes(estado, p) {
    var r = achar(estado.reservas, p.reservaId);
    if (!r || r.clienteId !== p.usuarioId) return { ok: false, erro: "Reserva não encontrada." };
    if (!ativa(r)) return { ok: false, erro: "Essa reserva não está ativa." };
    if (inicioSessao(achar(estado.sessoes, r.sessaoId)) <= (p.agora || new Date())) return { ok: false, erro: "Essa viagem já aconteceu." };
    var nomes = (p.nomes || []).map(function (n) { return String(n).trim().slice(0, 80); });
    if (nomes.length !== r.pessoas || nomes.some(function (n) { return n.length < 3; })) return { ok: false, erro: "Escreva o nome de " + (r.pessoas === 1 ? "quem vai." : "todas as " + r.pessoas + " pessoas.") };
    r.viajantes = nomes;
    r.recado = String(p.recado || "").trim().slice(0, 300);
    return { ok: true };
  }

  // REGRA 8: "avise se o céu melhorar". O cliente pede para uma noite ruim, com ou sem reserva nela.
  // A verificação roda junto com a dos alertas e manda um e-mail só por pedido, para o endereço atual da conta.
  function vigiaDe(estado, usuarioId, sessaoId) { return (estado.vigias || []).filter(function (v) { return v.usuarioId === usuarioId && v.sessaoId === sessaoId; })[0] || null; }
  function vigiarCeu(estado, p) {
    var agora = p.agora || new Date(), s = achar(estado.sessoes, p.sessaoId), u = achar(estado.usuarios, p.usuarioId);
    if (!u) return { ok: false, erro: "Entre na sua conta para receber o aviso." };
    if (!s || s.status !== "aberta" || inicioSessao(s) <= agora) return { ok: false, erro: "Essa noite não está mais disponível." };
    if (p.nota >= NOTA_RUIM) return { ok: false, erro: "O céu dessa noite já está melhor." };
    pararVigia(estado, p);
    estado.vigias.push({ id: novoId("vig"), usuarioId: u.id, sessaoId: s.id, notaAntes: p.nota, criadaEm: agora.toISOString(), avisadaEm: null });
    return { ok: true };
  }
  function pararVigia(estado, p) {
    estado.vigias = (estado.vigias || []).filter(function (v) { return v.usuarioId !== p.usuarioId || v.sessaoId !== p.sessaoId; });
    return { ok: true };
  }
  function verificarMelhoras(estado, agora, notaDe) {
    var enviados = 0;
    function num(n) { return n.toFixed(1).replace(".", ","); }
    (estado.vigias || []).forEach(function (v) {
      var s = achar(estado.sessoes, v.sessaoId), u = achar(estado.usuarios, v.usuarioId);
      if (v.avisadaEm || !s || !u || s.status !== "aberta" || inicioSessao(s) <= agora) return;
      var nota = notaDe(s), livres = vagasLivres(estado, s);
      if (nota < NOTA_RUIM) return;
      var vai = estado.reservas.some(function (r) { return r.clienteId === u.id && r.sessaoId === s.id && ativa(r); });
      if (!vai && !livres) return; // sem vaga não adianta chamar: espera alguém desistir
      var dia = s.data.slice(8) + "/" + s.data.slice(5, 7);
      mensagem(estado, "email", u.email, "O céu de " + dia + " melhorou!", "Boa notícia: a nota do céu para " + achar(estado.passeios, s.passeioId).nome + ", em " + dia + " às " + s.hora + ", subiu de " + num(v.notaAntes) + " para " + num(nota) + ". " +
        (vai ? "Sua reserva continua confirmada. Até lá!" : (livres === 1 ? "Resta 1 vaga." : "Restam " + livres + " vagas.") + " Entre na sua conta para reservar."), agora);
      v.avisadaEm = agora.toISOString(); v.notaNova = nota; v.mensagemId = estado.mensagens[0].id;
      enviados++;
    });
    return enviados;
  }

  // REGRA 7: conta nova. Devolve todos os erros de uma vez, cada um com o campo e a etapa do cadastro.
  // A tela usa para avisar na hora; o backend confere tudo de novo antes de salvar.
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var SENHA = [["8 caracteres ou mais", function (s) { return s.length >= 8; }], ["Uma letra", function (s) { return /[a-zà-ú]/i.test(s); }], ["Um número", function (s) { return /\d/.test(s); }]];
  function idade(iso, agora) {
    var n = new Date(iso + "T00:00:00"), a = agora.getFullYear() - n.getFullYear();
    return agora < new Date(agora.getFullYear(), n.getMonth(), n.getDate()) ? a - 1 : a;
  }
  function telefoneOk(t) { var n = String(t || "").replace(/\D/g, "").length; return n === 10 || n === 11; }
  function validarCadastro(estado, p, agora) {
    var l = [], email = String(p.email || "").trim().toLowerCase(), senha = String(p.senha || ""), anos = p.nascimento ? idade(p.nascimento, agora || new Date()) : NaN;
    function erro(etapa, campo, texto) { l.push({ etapa: etapa, campo: campo, erro: texto }); }
    if (String(p.nome || "").trim().split(/\s+/).length < 2) erro(1, "nome", "Escreva nome e sobrenome.");
    if (isNaN(anos) || anos > 120) erro(1, "nascimento", "Informe sua data de nascimento.");
    else if (anos < 18) erro(1, "nascimento", "A conta precisa ser de alguém com 18 anos ou mais.");
    if (!telefoneOk(p.tel)) erro(1, "tel", "Escreva o WhatsApp com DDD.");
    if (!EMAIL.test(email)) erro(2, "email", "Escreva um e-mail com @, como nome@exemplo.com.");
    else if (estado.usuarios.some(function (u) { return u.email === email; })) erro(2, "email", "Esse e-mail já tem conta. Use Entrar.");
    if (!SENHA.every(function (r) { return r[1](senha); })) erro(2, "senha", "A senha ainda não cumpre os três itens abaixo.");
    if (p.senha2 !== senha || !senha) erro(2, "senha2", "As duas senhas precisam ser iguais.");
    var cn = String(p.contatoNome || "").trim(), ct = String(p.contatoTel || "").trim();
    if (ct && !cn) erro(3, "contatoNome", "Escreva o nome do contato.");
    if (cn && !telefoneOk(ct)) erro(3, "contatoTel", "Escreva o telefone com DDD.");
    if (!p.aceite) erro(3, "aceite", "Para criar a conta, é preciso aceitar as regras.");
    return l;
  }

  window.Regras = {
    auditar: auditar, telefoneOk: telefoneOk, VALIDADE_LINK_DIAS: VALIDADE_LINK_DIAS,
    vigiaDe: vigiaDe, vigiarCeu: vigiarCeu, pararVigia: pararVigia, verificarMelhoras: verificarMelhoras,
    validarCadastro: validarCadastro, SENHA: SENHA, idade: idade, NOTA_RUIM: NOTA_RUIM,
    informarViajantes: informarViajantes,
    PRAZO_CANCELAMENTO_H: PRAZO_CANCELAMENTO_H, MAX_PESSOAS: MAX_PESSOAS,
    reservar: reservar, cancelarReserva: cancelarReserva, cancelarSessao: cancelarSessao,
    responderRemarcacao: responderRemarcacao, verificarAlertas: verificarAlertas,
    vagasLivres: vagasLivres, ocupadas: ocupadas, ativa: ativa, ehEquipe: ehEquipe,
    inicioSessao: inicioSessao, horasAte: horasAte, achar: achar, mensagem: mensagem, novoId: novoId
  };
})();
