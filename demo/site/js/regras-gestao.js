/*
 * Regras de negócio do sistema da agência (o lado da dona e dos guias).
 * Mesmo jeito de regras.js: funções puras que recebem o estado e devolvem { ok, erro } ou { ok, ... }.
 * Toda regra confere quem está pedindo. No sistema real isso roda no backend: esconder o botão não protege nada.
 */
(function () {
  var R = window.Regras, FORMAS = { pix: "Pix", cartao: "Cartão", dinheiro: "Dinheiro" };

  function dona(E, id) { var u = R.achar(E.usuarios, id); return !!u && u.papel === "dono"; }
  function equipe(E, id) { return R.ehEquipe(R.achar(E.usuarios, id)); }
  // O guia só mexe nas noites que ele guia; a dona, em todas.
  function naNoite(E, id, s) { return !!s && equipe(E, id) && (dona(E, id) || s.guiaId === id); }
  var OUTRA = "Essa noite é de outro guia.";
  function nega(erro) { return { ok: false, erro: erro }; }
  function dm(iso) { return iso.slice(8) + "/" + iso.slice(5, 7); }
  function hojeDe(agora) { return window.Ceu.iso(window.Ceu.dia(agora)); }
  function valor(E, r) { // o preço fica guardado na reserva: mudar a tabela não muda o que já foi combinado
    var p = R.achar(E.passeios, R.achar(E.sessoes, r.sessaoId).passeioId);
    return (r.precoUnit == null ? p.preco : r.precoUnit) * r.pessoas;
  }
  function rotulo(E, s) { return R.achar(E.passeios, s.passeioId).nome + " de " + dm(s.data); }

  // Cada guia faz uma saída por noite (os lugares são distantes entre si).
  function guiaOcupado(E, guiaId, data, menosEsta) {
    return E.sessoes.filter(function (s) { return s.guiaId === guiaId && s.data === data && s.status === "aberta" && s.id !== menosEsta; })[0] || null;
  }
  function erroGuia(E, guiaId, data, menosEsta) {
    var g = R.achar(E.usuarios, guiaId);
    if (!R.ehEquipe(g)) return "Escolha quem vai guiar.";
    var outra = guiaOcupado(E, guiaId, data, menosEsta);
    if ((g.folgas || []).indexOf(data) >= 0) return g.nome.split(" ")[0] + " marcou folga em " + dm(data) + ".";
    return outra ? g.nome.split(" ")[0] + " já guia " + R.achar(E.passeios, outra.passeioId).nome + " em " + dm(data) + "." : null;
  }

  // REGRA 9: pagamento no local. Só a partir do dia do passeio, uma vez por reserva, e só a dona desfaz.
  function registrarPagamento(E, p) {
    var agora = p.agora || new Date(), r = R.achar(E.reservas, p.reservaId);
    if (!equipe(E, p.usuarioId)) return nega("Só a equipe registra pagamentos.");
    if (!r || r.status !== "confirmada") return nega("Só dá para receber de uma reserva confirmada.");
    if (!Object.prototype.hasOwnProperty.call(FORMAS, p.forma)) return nega("Escolha Pix, cartão ou dinheiro.");
    if (!naNoite(E, p.usuarioId, R.achar(E.sessoes, r.sessaoId))) return nega(OUTRA);
    if (r.pagamento) return nega("Essa reserva já está paga.");
    if (r.presenca === "faltou") return nega("Quem faltou não paga. Mude a presença antes.");
    var s = R.achar(E.sessoes, r.sessaoId);
    if (s.data > hojeDe(agora)) return nega("O pagamento é no dia do passeio, " + dm(s.data) + ".");
    r.pagamento = { valor: valor(E, r), forma: p.forma, em: agora.toISOString(), por: p.usuarioId };
    if (!r.presenca) r.presenca = "veio";
    R.auditar(E, p.usuarioId, "Pagamento", "Recebeu R$ " + r.pagamento.valor + " de " + R.achar(E.usuarios, r.clienteId).nome + " (" + FORMAS[p.forma] + ")", agora);
    return { ok: true };
  }
  function desfazerPagamento(E, p) {
    var r = R.achar(E.reservas, p.reservaId);
    if (!dona(E, p.usuarioId)) return nega("Só a dona desfaz um pagamento.");
    if (!r || !r.pagamento) return nega("Essa reserva não tem pagamento.");
    R.auditar(E, p.usuarioId, "Pagamento", "Desfez o pagamento de R$ " + r.pagamento.valor + " de " + R.achar(E.usuarios, r.clienteId).nome, p.agora);
    r.pagamento = null;
    return { ok: true };
  }
  function marcarPresenca(E, p) {
    var agora = p.agora || new Date(), r = R.achar(E.reservas, p.reservaId);
    if (!equipe(E, p.usuarioId)) return nega("Só a equipe marca presença.");
    if (!r || r.status !== "confirmada") return nega("Essa reserva não está confirmada.");
    if (!naNoite(E, p.usuarioId, R.achar(E.sessoes, r.sessaoId))) return nega(OUTRA);
    if (p.presenca !== "veio" && p.presenca !== "faltou") return nega("Escolha se a pessoa veio ou faltou.");
    if (R.achar(E.sessoes, r.sessaoId).data > hojeDe(agora)) return nega("A presença é marcada no dia do passeio.");
    if (r.pagamento && p.presenca === "faltou") return nega("Essa reserva já foi paga. Desfaça o pagamento antes.");
    r.presenca = p.presenca;
    R.auditar(E, p.usuarioId, "Presença", R.achar(E.usuarios, r.clienteId).nome + (p.presenca === "veio" ? " veio" : " faltou"), agora);
    return { ok: true };
  }

  // REGRA 10: agenda. Cria uma noite ou repete por semanas; pula as que dariam conflito e diz quais foram.
  function criarSessoes(E, p) {
    var C = window.Ceu, agora = p.agora || new Date(), pas = R.achar(E.passeios, p.passeioId), vagas = Number(p.vagas), n = Number(p.semanas || 1);
    if (!dona(E, p.usuarioId)) return nega("Só a dona abre novas noites.");
    if (!pas) return nega("Escolha o passeio.");
    if (!/^\d{4}-\d\d-\d\d$/.test(p.data || "")) return nega("Escolha a data.");
    if (!/^\d\d:\d\d$/.test(p.hora || "")) return nega("Escolha o horário.");
    if (!Number.isInteger(vagas) || vagas < 1 || vagas > 30) return nega("As vagas vão de 1 a 30.");
    if (!Number.isInteger(n) || n < 1 || n > 12) return nega("Repita por até 12 semanas.");
    if (R.inicioSessao({ data: p.data, hora: p.hora }) <= agora) return nega("A noite precisa ser no futuro.");
    var criadas = [], puladas = [], motivo = "";
    for (var i = 0; i < n; i++) {
      var data = C.iso(C.somaDias(C.deIso(p.data), i * 7)), erro = erroGuia(E, p.guiaId, data);
      if (!erro && E.sessoes.some(function (s) { return s.passeioId === pas.id && s.data === data && s.status === "aberta"; })) erro = "Já existe " + pas.nome + " em " + dm(data) + ".";
      if (erro) { puladas.push(data); motivo = motivo || erro; continue; }
      var nova = { id: R.novoId("s"), passeioId: pas.id, data: data, hora: p.hora, vagas: vagas, destino: pas.destino, status: "aberta", guiaId: p.guiaId };
      E.sessoes.push(nova); criadas.push(nova);
    }
    if (!criadas.length) return nega(motivo);
    E.sessoes.sort(function (a, b) { return a.data + a.hora < b.data + b.hora ? -1 : 1; });
    R.auditar(E, p.usuarioId, "Agenda", "Abriu " + (criadas.length === 1 ? rotulo(E, criadas[0]) : criadas.length + " noites de " + pas.nome), agora);
    return { ok: true, criadas: criadas, puladas: puladas };
  }
  function editarSessao(E, p) {
    var agora = p.agora || new Date(), s = R.achar(E.sessoes, p.sessaoId), vagas = Number(p.vagas), oc = s ? R.ocupadas(E, s.id) : 0;
    if (!dona(E, p.usuarioId)) return nega("Só a dona muda a agenda.");
    if (!s || s.status !== "aberta" || R.inicioSessao(s) <= agora) return nega("Só dá para mudar noites que ainda vão acontecer.");
    if (!/^\d\d:\d\d$/.test(p.hora || "")) return nega("Escolha o horário.");
    if (R.inicioSessao({ data: s.data, hora: p.hora }) <= agora) return nega("Esse horário já passou.");
    if (!Number.isInteger(vagas) || vagas < 1 || vagas > 30) return nega("As vagas vão de 1 a 30.");
    if (vagas < oc) return nega("Já há " + oc + " pessoas reservadas. As vagas não podem ficar abaixo disso.");
    var erro = erroGuia(E, p.guiaId, s.data, s.id);
    if (erro) return nega(erro);
    var mudou = [], avisados = 0;
    if (p.hora !== s.hora) {
      E.reservas.forEach(function (r) {
        if (r.sessaoId !== s.id || !R.ativa(r)) return;
        var c = R.achar(E.usuarios, r.clienteId);
        r.historico.push({ em: agora.toISOString(), texto: "O horário mudou de " + s.hora + " para " + p.hora });
        R.mensagem(E, "email", c.email, "Novo horário do seu passeio", "O passeio de " + dm(s.data) + " agora começa às " + p.hora + " (antes, " + s.hora + ").", agora);
        avisados++;
      });
      mudou.push("horário " + p.hora); s.hora = p.hora;
    }
    if (vagas !== s.vagas) { mudou.push(vagas + " vagas"); s.vagas = vagas; }
    if (p.guiaId !== s.guiaId) {
      var novoG = R.achar(E.usuarios, p.guiaId), antigo = R.achar(E.usuarios, s.guiaId);
      mudou.push("guia " + novoG.nome); s.guiaId = p.guiaId; s.pedidoTroca = null;
      R.mensagem(E, "email", novoG.email, "Você tem uma nova noite", "Você vai guiar " + rotulo(E, s) + ", às " + s.hora + ". Veja o grupo no sistema.", agora);
      if (antigo) R.mensagem(E, "email", antigo.email, "Troca de guia confirmada", novoG.nome + " vai guiar " + rotulo(E, s) + " no seu lugar.", agora);
    }
    if (mudou.length) R.auditar(E, p.usuarioId, "Agenda", "Mudou " + rotulo(E, s) + ": " + mudou.join(", "), agora);
    return { ok: true, mudou: mudou.length > 0, avisados: avisados };
  }

  // REGRA 11: o preço novo vale só para reservas novas.
  function editarPasseio(E, p) {
    var x = R.achar(E.passeios, p.passeioId), preco = Number(p.preco), vagas = Number(p.vagas), resumo = String(p.resumo || "").trim();
    if (!dona(E, p.usuarioId)) return nega("Só a dona muda os passeios.");
    if (!x) return nega("Passeio não encontrado.");
    if (!Number.isInteger(preco) || preco < 1 || preco > 5000) return nega("O preço vai de R$ 1 a R$ 5.000, sem centavos.");
    if (!Number.isInteger(vagas) || vagas < 1 || vagas > 30) return nega("As vagas vão de 1 a 30.");
    if (resumo.length < 20 || resumo.length > 200) return nega("A descrição precisa ter de 20 a 200 letras.");
    var g = R.achar(E.usuarios, p.guiaId);
    if (!R.ehEquipe(g)) return nega("Escolha quem vai guiar.");
    var antes = x.preco;
    x.preco = preco; x.vagas = vagas; x.resumo = resumo; x.guiaId = g.id;
    R.auditar(E, p.usuarioId, "Passeios", "Editou " + x.nome + (antes !== preco ? ": preço de R$ " + antes + " para R$ " + preco : ""), p.agora);
    return { ok: true };
  }

  // REGRA 12: reserva feita pela equipe (telefone, WhatsApp). Passa pelas mesmas travas da reserva do site.
  function reservarPelaEquipe(E, p) {
    if (!equipe(E, p.usuarioId)) return nega("Só a equipe usa essa tela.");
    if (!naNoite(E, p.usuarioId, R.achar(E.sessoes, p.sessaoId))) return nega(OUTRA);
    var c = R.achar(E.usuarios, p.clienteId), novo = null;
    if (!c) {
      var nome = String(p.nome || "").trim(), email = String(p.email || "").trim().toLowerCase(), tel = String(p.telefone || "").trim();
      if (nome.split(/\s+/).length < 2) return nega("Escreva nome e sobrenome do cliente.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return nega("Escreva um e-mail com @, como nome@exemplo.com.");
      if (E.usuarios.some(function (u) { return u.email === email; })) return nega("Esse e-mail já tem cadastro. Escolha o cliente na lista.");
      if (!R.telefoneOk(tel)) return nega("Escreva o WhatsApp com DDD.");
      c = novo = { id: R.novoId("u"), nome: nome.slice(0, 80), email: email, telefone: tel, papel: "cliente", alertas: { email: true, whatsapp: false } };
      E.usuarios.push(novo);
    } else if (c.papel !== "cliente") return nega("Escolha um cliente.");
    var res = R.reservar(E, { sessaoId: p.sessaoId, clienteId: c.id, pessoas: p.pessoas, agora: p.agora });
    if (!res.ok) { if (novo) E.usuarios.pop(); return nega(res.erro.replace("Você já tem uma reserva nessa sessão. Altere a que já existe.", c.nome + " já tem reserva nessa noite.")); }
    res.reserva.origem = "equipe";
    R.auditar(E, p.usuarioId, "Reservas", "Reservou " + rotulo(E, R.achar(E.sessoes, p.sessaoId)) + " para " + c.nome, p.agora);
    return { ok: true, reserva: res.reserva, cliente: c, novo: !!novo };
  }
  function salvarNota(E, p) {
    var c = R.achar(E.usuarios, p.clienteId);
    if (!dona(E, p.usuarioId) || !c) return nega("Cliente não encontrado.");
    c.nota = String(p.nota || "").trim().slice(0, 500);
    R.auditar(E, p.usuarioId, "Clientes", "Atualizou a anotação de " + c.nome, p.agora);
    return { ok: true };
  }

  // REGRA 13: equipe. Quem sai perde o acesso, mas o histórico continua com o nome da pessoa.
  function convidarGuia(E, p) {
    var nome = String(p.nome || "").trim(), email = String(p.email || "").trim().toLowerCase();
    if (!dona(E, p.usuarioId)) return nega("Só a dona mexe na equipe.");
    if (nome.length < 3) return nega("Escreva o nome.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return nega("Escreva um e-mail válido.");
    if (E.usuarios.some(function (u) { return u.email === email; })) return nega("Esse e-mail já está cadastrado.");
    if (!R.telefoneOk(p.telefone)) return nega("Escreva o WhatsApp com DDD.");
    E.usuarios.push({ id: R.novoId("u"), nome: nome.slice(0, 80), email: email, telefone: String(p.telefone).trim(), papel: "guia", alertas: { email: true, whatsapp: true } });
    R.mensagem(E, "email", email, "Convite para a equipe", "Você recebeu um convite para a equipe da Trilha Celeste. Crie sua senha pelo link.", p.agora || new Date());
    R.auditar(E, p.usuarioId, "Equipe", "Convidou " + nome, p.agora);
    return { ok: true };
  }
  function mudarAcesso(E, p) {
    var agora = p.agora || new Date(), g = R.achar(E.usuarios, p.guiaId);
    if (!dona(E, p.usuarioId)) return nega("Só a dona mexe na equipe.");
    if (!g || g.papel !== "guia") return nega("Só dá para mudar o acesso de guias.");
    if (!p.ativo) {
      var n = E.sessoes.filter(function (s) { return s.guiaId === g.id && s.status === "aberta" && R.inicioSessao(s) > agora; }).length;
      if (n) return nega(g.nome.split(" ")[0] + " ainda guia " + (n === 1 ? "1 noite" : n + " noites") + ". Troque o guia dessas noites antes.");
    }
    g.ativo = !!p.ativo;
    R.auditar(E, p.usuarioId, "Equipe", (p.ativo ? "Devolveu" : "Retirou") + " o acesso de " + g.nome, agora);
    return { ok: true };
  }

  // ---------- o trabalho do guia ----------
  // REGRA 14: material conferido antes de sair. A lista muda com o passeio.
  var PREPARO = { todos: ["Lanternas de luz vermelha", "Kit de primeiros socorros", "Chá, café e copos", "Celular carregado e rádio", "Agasalho extra"],
    observacao: ["Telescópio e oculares", "Caneta laser verde"], astrofoto: ["Tripé reserva", "Baterias extras", "Lanternas para a luz pintada"], familia: ["Telescópio e banquinho", "Cangas extras", "Lanche das crianças"] };
  function listaPreparo(s) { return (Object.prototype.hasOwnProperty.call(PREPARO, s.passeioId) ? PREPARO[s.passeioId] : []).concat(PREPARO.todos); }
  function marcarPreparo(E, p) {
    var s = R.achar(E.sessoes, p.sessaoId);
    if (!naNoite(E, p.usuarioId, s)) return nega(OUTRA);
    if (listaPreparo(s).indexOf(p.item) < 0) return nega("Esse item não está na lista.");
    s.preparo = (s.preparo || []).filter(function (x) { return x !== p.item; });
    if (p.feito) s.preparo.push(p.item);
    return { ok: true };
  }
  // REGRA 15: relatório da noite. Só depois que o passeio começou; dá para corrigir, e a data da correção fica.
  var CEU_REAL = { otimo: "Limpo", bom: "Algumas nuvens", fraco: "Muitas nuvens", fechado: "Fechado" };
  function salvarRelatorio(E, p) {
    var agora = p.agora || new Date(), s = R.achar(E.sessoes, p.sessaoId);
    if (!naNoite(E, p.usuarioId, s)) return nega(OUTRA);
    if (s.status !== "aberta" || R.inicioSessao(s) > agora) return nega("O relatório abre quando o passeio começar.");
    if (!Object.prototype.hasOwnProperty.call(CEU_REAL, p.ceu)) return nega("Diga como estava o céu.");
    var visto = String(p.visto || "").trim().slice(0, 500);
    if (visto.length < 5) return nega("Conte o que deu para ver, em poucas palavras.");
    s.relatorio = { ceu: p.ceu, visto: visto, ocorrencia: String(p.ocorrencia || "").trim().slice(0, 500), em: agora.toISOString(), por: p.usuarioId };
    R.auditar(E, p.usuarioId, "Agenda", "Fez o relatório de " + rotulo(E, s), agora);
    return { ok: true };
  }
  // REGRA 16: folga e troca. Dia livre o guia marca sozinho; noite com passeio precisa da dona.
  function marcarFolga(E, p) {
    var g = R.achar(E.usuarios, p.usuarioId), agora = p.agora || new Date();
    if (!equipe(E, p.usuarioId)) return nega("Só a equipe marca folga.");
    if (!/^\d{4}-\d\d-\d\d$/.test(p.data || "") || p.data <= hojeDe(agora)) return nega("Escolha um dia a partir de amanhã.");
    var tem = (g.folgas || []).indexOf(p.data) >= 0, s = guiaOcupado(E, g.id, p.data);
    if (p.tirar) g.folgas = (g.folgas || []).filter(function (x) { return x !== p.data; });
    else if (tem) return nega("Esse dia já está marcado.");
    else if (s) return nega("Você guia " + R.achar(E.passeios, s.passeioId).nome + " nesse dia. Abra a noite e peça a troca.");
    else g.folgas = (g.folgas || []).concat(p.data).sort();
    R.auditar(E, p.usuarioId, "Equipe", (p.tirar ? "Tirou a folga de " : "Marcou folga em ") + dm(p.data), agora);
    return { ok: true };
  }
  function pedirTroca(E, p) {
    var agora = p.agora || new Date(), s = R.achar(E.sessoes, p.sessaoId), motivo = String(p.motivo || "").trim().slice(0, 300);
    if (!s || !equipe(E, p.usuarioId) || s.guiaId !== p.usuarioId) return nega(OUTRA);
    if (s.status !== "aberta" || R.inicioSessao(s) <= agora) return nega("Só dá para trocar noites que ainda vão acontecer.");
    if (p.desistir) { s.pedidoTroca = null; R.auditar(E, p.usuarioId, "Agenda", "Desistiu da troca em " + rotulo(E, s), agora); return { ok: true }; }
    if (s.pedidoTroca) return nega("Você já pediu a troca dessa noite.");
    if (motivo.length < 5) return nega("Conte o motivo para a dona.");
    s.pedidoTroca = { motivo: motivo, em: agora.toISOString(), por: p.usuarioId };
    E.usuarios.forEach(function (u) { if (u.papel === "dono") R.mensagem(E, "email", u.email, "Pedido de troca de guia", R.achar(E.usuarios, p.usuarioId).nome + " pediu troca em " + rotulo(E, s) + ": " + motivo, agora); });
    R.auditar(E, p.usuarioId, "Agenda", "Pediu troca de guia em " + rotulo(E, s), agora);
    return { ok: true };
  }
  function recusarTroca(E, p) {
    var agora = p.agora || new Date(), s = R.achar(E.sessoes, p.sessaoId), g = s && R.achar(E.usuarios, s.guiaId);
    if (!dona(E, p.usuarioId)) return nega("Só a dona responde pedidos de troca.");
    if (!s || !s.pedidoTroca) return nega("Esse pedido já foi respondido.");
    s.pedidoTroca = null;
    if (g) R.mensagem(E, "email", g.email, "Sobre seu pedido de troca", "Desta vez não deu para trocar. " + rotulo(E, s) + " continua com você. Se precisar, fale com a dona.", agora);
    R.auditar(E, p.usuarioId, "Agenda", "Manteve o guia em " + rotulo(E, s), agora);
    return { ok: true };
  }
  // REGRA 17: recado para o grupo todo, um por reserva ativa.
  function avisarGrupo(E, p) {
    var agora = p.agora || new Date(), s = R.achar(E.sessoes, p.sessaoId), t = String(p.texto || "").trim().slice(0, 400), n = 0;
    if (!naNoite(E, p.usuarioId, s)) return nega(OUTRA);
    if (s.data < hojeDe(agora) || s.status !== "aberta") return nega("Essa noite já passou.");
    if (t.length < 5) return nega("Escreva o recado.");
    E.reservas.forEach(function (r) { if (r.sessaoId === s.id && R.ativa(r)) { var c = R.achar(E.usuarios, r.clienteId); R.mensagem(E, "whatsapp", c.telefone + " (" + c.nome + ")", "Recado do guia", t, agora); n++; } });
    if (!n) return nega("Ninguém reservou essa noite ainda.");
    R.auditar(E, p.usuarioId, "Agenda", "Mandou recado para o grupo de " + rotulo(E, s), agora);
    return { ok: true, enviados: n };
  }
  function salvarPerfilGuia(E, p) {
    var u = R.achar(E.usuarios, p.usuarioId), nome = String(p.nome || "").trim(), cn = String(p.contatoNome || "").trim(), ct = String(p.contatoTel || "").trim();
    if (!equipe(E, p.usuarioId)) return nega("Entre com uma conta da equipe.");
    if (nome.length < 3) return nega("Escreva seu nome.");
    if (!R.telefoneOk(p.telefone)) return nega("Escreva o WhatsApp com DDD.");
    if (!!cn !== !!ct || (ct && !R.telefoneOk(ct))) return nega("No contato de emergência, preencha o nome e o telefone com DDD.");
    u.nome = nome.slice(0, 80); u.telefone = String(p.telefone).trim(); u.emergencia = cn ? { nome: cn.slice(0, 80), telefone: ct } : null;
    return { ok: true };
  }

  // Números de um período (datas ISO, as duas pontas incluídas). Tudo conta pela data do passeio.
  function resumo(E, de, ate, agora) {
    var x = { recebido: 0, previsto: 0, conferir: 0, pessoas: 0, vagas: 0, noites: 0, canceladas: 0, reservas: 0, desistencias: 0, faltas: 0, passeios: {}, formas: { pix: 0, cartao: 0, dinheiro: 0 }, pendentes: [] };
    E.passeios.forEach(function (p) { x.passeios[p.id] = { recebido: 0, previsto: 0, pessoas: 0, vagas: 0, noites: 0 }; });
    var noites = {};
    E.sessoes.forEach(function (s) {
      if (s.data < de || s.data > ate) return;
      noites[s.id] = s;
      if (s.status === "cancelada") { x.canceladas++; return; }
      x.noites++; x.vagas += s.vagas; x.passeios[s.passeioId].vagas += s.vagas; x.passeios[s.passeioId].noites++;
    });
    E.reservas.forEach(function (r) {
      var s = noites[r.sessaoId], p, v;
      if (!s) return;
      x.reservas++;
      if (r.status === "cancelada") x.desistencias++;
      if (!R.ativa(r) || s.status === "cancelada") return;
      p = x.passeios[s.passeioId]; v = valor(E, r);
      x.pessoas += r.pessoas; p.pessoas += r.pessoas;
      if (r.pagamento) { x.recebido += r.pagamento.valor; p.recebido += r.pagamento.valor; x.formas[r.pagamento.forma] += r.pagamento.valor; }
      else if (r.presenca === "faltou") x.faltas += r.pessoas;
      else if (R.inicioSessao(s) > agora) { x.previsto += v; p.previsto += v; }
      else { x.conferir += v; x.pendentes.push(r); }
    });
    x.ocupacao = x.vagas ? x.pessoas / x.vagas : 0;
    return x;
  }

  [["FORMAS", FORMAS], ["valor", valor], ["ehDona", dona], ["guiaOcupado", guiaOcupado], ["erroGuia", erroGuia], ["naNoite", naNoite], ["listaPreparo", listaPreparo], ["marcarPreparo", marcarPreparo], ["CEU_REAL", CEU_REAL], ["salvarRelatorio", salvarRelatorio], ["marcarFolga", marcarFolga], ["pedirTroca", pedirTroca], ["recusarTroca", recusarTroca], ["avisarGrupo", avisarGrupo], ["salvarPerfilGuia", salvarPerfilGuia], ["registrarPagamento", registrarPagamento], ["desfazerPagamento", desfazerPagamento], ["marcarPresenca", marcarPresenca],
    ["criarSessoes", criarSessoes], ["editarSessao", editarSessao], ["editarPasseio", editarPasseio], ["reservarPelaEquipe", reservarPelaEquipe], ["salvarNota", salvarNota],
    ["convidarGuia", convidarGuia], ["mudarAcesso", mudarAcesso], ["resumo", resumo]].forEach(function (f) { R[f[0]] = f[1]; });
})();
