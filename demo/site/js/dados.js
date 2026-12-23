/*
 * Dados de exemplo da Trilha Celeste (agência fictícia).
 * Tudo é criado a partir de "hoje", para a demonstração sempre ter sessões futuras.
 * O estado fica salvo no navegador (localStorage); "Recomeçar demonstração" volta a este começo.
 */
(function () {
  var CHAVE = "trilha-celeste-demo-v1";

  var DESTINOS = {
    "sao-jorge": { nome: "Vila de São Jorge", cidade: "Alto Paraíso de Goiás, GO" },
    "parque-nacional": { nome: "Parque Nacional da Chapada dos Veadeiros", cidade: "Alto Paraíso de Goiás, GO" },
    "alto-paraiso": { nome: "Alto Paraíso de Goiás", cidade: "Alto Paraíso de Goiás, GO" }
  };

  function inicial() {
    var C = window.Ceu, hoje = C.dia(new Date());
    var usuarios = [
      { id: "u-ana", nome: "Ana Souza", email: "ana@exemplo.com", telefone: "(61) 99999-0001", papel: "cliente", alertas: { email: true, whatsapp: false } },
      { id: "u-marina", nome: "Marina Lopes", email: "marina@trilhaceleste.example", telefone: "(62) 99999-0002", papel: "dono", alertas: { email: true, whatsapp: true } },
      { id: "u-caio", nome: "Caio Reis", email: "caio@trilhaceleste.example", telefone: "(62) 99999-0003", papel: "guia", alertas: { email: true, whatsapp: true } },
      { id: "u-bia", nome: "Bia Santos", email: "bia@trilhaceleste.example", telefone: "(62) 99999-0004", papel: "guia", alertas: { email: false, whatsapp: true } }
    ];
    ["Lucas Prado", "Júlia Matos", "Pedro Alves", "Carla Nunes", "Rafael Dias", "Helena Rocha", "Tiago Melo", "Lívia Torres", "Bruno Lima", "Sofia Ramos"].forEach(function (n, i) {
      usuarios.push({ id: "u-c" + i, nome: n, email: n.split(" ")[0].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") + "@exemplo.com", telefone: "(61) 98888-00" + String(10 + i), papel: "cliente", alertas: { email: true, whatsapp: false } });
    });

    var passeios = [
      { id: "observacao", nome: "Observação guiada no cerrado", resumo: "Constelações, planetas e a Via Láctea a olho nu e no telescópio, com uma guia astrônoma.", preco: 180, duracao: "2h30", vagas: 10, nivel: "Iniciante", destino: "alto-paraiso", guiaId: "u-caio", dias: [4, 5, 6], hora: "20:30", leva: "Casaco, lanterna com luz vermelha e repelente" },
      { id: "astrofoto", nome: "Astrofotografia da Via Láctea", resumo: "Aprenda a fotografar o céu com tripé e câmera. Pequeno grupo, longa exposição.", preco: 260, duracao: "4h", vagas: 6, nivel: "Intermediário", destino: "parque-nacional", guiaId: "u-bia", dias: [6], hora: "21:00", leva: "Câmera com modo manual, tripé e casaco" },
      { id: "familia", nome: "Noite das constelações em família", resumo: "Histórias do céu indígena e mitologia, pensadas para crianças a partir de 6 anos.", preco: 120, duracao: "2h", vagas: 12, nivel: "Todas as idades", destino: "sao-jorge", guiaId: "u-caio", dias: [0, 5], hora: "19:30", leva: "Casaco e uma canga para deitar" }
    ];

    var sessoes = [];
    for (var d = -10; d <= 24; d++) {
      var data = C.somaDias(hoje, d);
      passeios.forEach(function (p) {
        if (p.dias.indexOf(data.getDay()) < 0) return;
        sessoes.push({ id: "s-" + p.id + "-" + C.iso(data), passeioId: p.id, data: C.iso(data), hora: p.hora, vagas: p.vagas, destino: p.destino, status: "aberta", guiaId: p.guiaId });
      });
    }

    // Reservas de outros clientes: enche umas sessões, deixa uma com 1 vaga, outra lotada.
    var reservas = [], n = 0, clientes = usuarios.filter(function (u) { return u.papel === "cliente" && u.id !== "u-ana"; });
    function reserva(s, cli, pessoas, status) {
      var dia = new Date(Math.min(hoje, C.deIso(s.data))), em = new Date(C.somaDias(dia, -5).getTime() + 14.4 * 36e5).toISOString(); // sempre antes do passeio
      reservas.push({ id: "res-seed-" + (n++), sessaoId: s.id, clienteId: cli.id, pessoas: pessoas, status: status || "confirmada", criadaEm: em, historico: [{ em: em, texto: "Reserva feita para " + pessoas + (pessoas === 1 ? " pessoa" : " pessoas") }], proposta: null });
    }
    var futuras = sessoes.filter(function (s) { return s.data >= C.iso(hoje); });
    futuras.forEach(function (s, i) {
      var alvo = i % 5 === 1 ? s.vagas : i % 5 === 2 ? s.vagas - 1 : Math.round(s.vagas * [0.3, 0, 0, 0.6, 0.5][i % 5]);
      var k = 0;
      while (alvo > 0) { var p = Math.min(alvo, 1 + ((i + k) % 3)); reserva(s, clientes[(i + k) % clientes.length], p); alvo -= p; k++; }
    });
    sessoes.filter(function (s) { return s.data < C.iso(hoje); }).forEach(function (s, i) { reserva(s, clientes[i % clientes.length], 2); });

    // Reservas da Ana (a cliente da demonstração)
    var ana = usuarios[0];
    function primeira(cond) { for (var i = 0; i < sessoes.length; i++) if (cond(sessoes[i])) return sessoes[i]; return null; }
    var passada = primeira(function (s) { return s.data < C.iso(hoje) && s.passeioId === "observacao"; });
    var amanha = primeira(function (s) { var h = (new Date(s.data + "T" + s.hora) - new Date()) / 36e5; return h > 2 && h < 46; });
    var futura = primeira(function (s) { return s.passeioId === "astrofoto" && (new Date(s.data + "T" + s.hora) - new Date()) / 36e5 > 72; });
    [[passada, 2], [amanha, 2], [futura, 1]].forEach(function (par) {
      var s = par[0];
      if (!s) return;
      function ocupadas() { return reservas.reduce(function (t, r) { return r.sessaoId === s.id ? t + r.pessoas : t; }, 0); }
      while (ocupadas() + par[1] > s.vagas) { // abre espaço para a Ana sem passar do limite
        var i = reservas.findIndex(function (r) { return r.sessaoId === s.id; });
        reservas.splice(i, 1);
      }
      reserva(s, ana, par[1]);
    });

    return preparar({
      versao: 1, usuarios: usuarios, passeios: passeios, sessoes: sessoes, reservas: reservas,
      mensagens: [], alertasEnviados: {}, vigias: [], melhoras: {}, config: { limite: 4 }, logado: null
    });
  }

  // O que o sistema da dona precisa: dez semanas de histórico, preço guardado em cada reserva, pagamentos e presença.
  // Roda uma vez só, também para quem já tinha a demonstração salva (as reservas da pessoa continuam lá).
  function preparar(E) {
    if (E.gestao === 1) return relatorios(E);
    var C = window.Ceu, hoje = C.dia(new Date()), hojeIso = C.iso(hoje), semente = 7;
    function sorte() { semente = (semente * 16807) % 2147483647; return semente / 2147483647; }
    function passeio(s) { return E.passeios.filter(function (p) { return p.id === s.passeioId; })[0]; }
    E.auditoria = E.auditoria || [];
    E.config.agencia = E.config.agencia || { nome: "Trilha Celeste", telefone: "(62) 99999-0002", email: "contato@trilhaceleste.example" };

    ["Marcos Vieira", "Aline Castro", "Otávio Freitas", "Renan Barros", "Clara Teixeira", "Diego Moura", "Paula Cardoso", "Vitor Sales", "Isabela Pinto", "Gustavo Reis", "Noemi Araújo", "Felipe Cunha", "Teresa Brandão", "Igor Peixoto"].forEach(function (n, i) {
      E.usuarios.push({ id: "u-h" + i, nome: n, email: n.split(" ")[0].toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") + "@exemplo.com", telefone: "(61) 97777-00" + (10 + i), papel: "cliente", alertas: { email: true, whatsapp: i % 2 === 0 } });
    });
    var clientes = E.usuarios.filter(function (u) { return u.papel === "cliente" && /^u-[ch]\d/.test(u.id); }), acompanha = ["Lia", "Davi", "Cecília", "Miguel", "Rosa", "Téo", "Marta"];
    clientes.forEach(function (c, i) { if (i % 3 !== 2 && !c.emergencia) c.emergencia = { nome: acompanha[i % 7] + " " + c.nome.split(" ")[1], telefone: "(61) 96666-00" + (10 + i) }; });

    var antigas = [];
    for (var n = -70; n < -10; n++) {
      var data = C.somaDias(hoje, n), iso = C.iso(data);
      E.passeios.forEach(function (p) {
        if (!p.dias || p.dias.indexOf(data.getDay()) < 0 || E.sessoes.some(function (s) { return s.passeioId === p.id && s.data === iso; })) return;
        var fechou = C.nota(p.destino, data) < 1.2;
        antigas.push({ id: "s-" + p.id + "-" + iso, passeioId: p.id, data: iso, hora: p.hora, vagas: p.vagas, destino: p.destino, status: fechou ? "cancelada" : "aberta", motivo: fechou ? "Previsão de céu fechado" : undefined, guiaId: p.guiaId });
      });
    }
    E.sessoes = antigas.concat(E.sessoes);

    // Duas saídas na mesma noite com o mesmo guia? A noite em família passa para a Marina.
    E.sessoes.forEach(function (s) {
      if (s.passeioId === "familia" && E.sessoes.some(function (o) { return o !== s && o.data === s.data && o.guiaId === s.guiaId; })) s.guiaId = "u-marina";
    });

    var passadas = [];
    E.sessoes.forEach(function (s, i) { // completa as noites que já aconteceram
      if (s.data >= hojeIso) return;
      var ja = E.reservas.filter(function (r) { return r.sessaoId === s.id && r.status === "confirmada"; }), dentro = ja.reduce(function (t, r) { return t + r.pessoas; }, 0);
      var alvo = Math.round(s.vagas * (0.4 + sorte() * 0.55)), k = Math.floor(sorte() * clientes.length);
      while (dentro < alvo) {
        var c = clientes[k++ % clientes.length], q = Math.min(alvo - dentro, 1 + Math.floor(sorte() * 3));
        if (ja.some(function (r) { return r.clienteId === c.id; })) { if (k > 90) break; continue; }
        var em = new Date(C.somaDias(C.deIso(s.data), -3 - Math.floor(sorte() * 9)).getTime() + (9 + sorte() * 11) * 36e5).toISOString(), desistiu = s.status === "cancelada" || sorte() < 0.08;
        var r = { id: "res-h" + i + "x" + k, sessaoId: s.id, clienteId: c.id, pessoas: q, status: desistiu ? "cancelada" : "confirmada", criadaEm: em, historico: [{ em: em, texto: "Reserva feita para " + q + (q === 1 ? " pessoa" : " pessoas") }], proposta: null };
        passadas.push(r); ja.push(r); dentro += q;
      }
    });
    E.reservas = passadas.concat(E.reservas);

    var dia = {}; E.sessoes.forEach(function (s) { dia[s.id] = s; });
    E.reservas.forEach(function (r) {
      var s = dia[r.sessaoId], c = E.usuarios.filter(function (u) { return u.id === r.clienteId; })[0], x = sorte();
      if (r.precoUnit == null) r.precoUnit = passeio(s).preco;
      if (!r.viajantes && r.clienteId !== "u-ana" && x < 0.7) { r.viajantes = [c.nome]; for (var a = 1; a < r.pessoas; a++) r.viajantes.push(acompanha[(a + Math.floor(x * 10)) % 7] + " " + c.nome.split(" ")[1]); }
      // as saídas dos últimos quatro dias ficam para a equipe conferir
      if (r.status !== "confirmada" || s.data >= C.iso(C.somaDias(hoje, -4)) || r.pagamento || r.presenca) return;
      if (x > 0.94 && r.clienteId !== "u-ana") { r.presenca = "faltou"; return; }
      r.presenca = "veio";
      r.pagamento = { valor: r.precoUnit * r.pessoas, forma: x < 0.5 ? "pix" : x < 0.8 ? "cartao" : "dinheiro", em: new Date(s.data + "T" + s.hora).toISOString(), por: s.guiaId };
    });
    // um começo para o registro de atividades: os últimos recebimentos
    E.reservas.filter(function (r) { return r.pagamento; }).sort(function (a, b) { return a.pagamento.em < b.pagamento.em ? 1 : -1; }).slice(0, 18).forEach(function (r, i) {
      var c = E.usuarios.filter(function (u) { return u.id === r.clienteId; })[0];
      E.auditoria.push({ id: "aud-h" + i, em: r.pagamento.em, usuarioId: r.pagamento.por, area: "Pagamento", texto: "Recebeu R$ " + r.pagamento.valor + " de " + c.nome });
    });
    E.gestao = 1;
    return relatorios(E);
  }
  // Relatórios das noites antigas, para o histórico dos guias. As últimas ficam para o guia fazer.
  function relatorios(E) {
    if (E.campo === 1) return E;
    var C = window.Ceu, limite = C.iso(C.somaDias(C.dia(new Date()), -4));
    var VISTO = { otimo: "Via Láctea inteira a olho nu e aglomerados no telescópio.", bom: "Cruzeiro do Sul, Órion e as Plêiades entre as nuvens.", fraco: "Poucas constelações. A Lua salvou a noite no telescópio.", fechado: "Quase nada no céu. Contamos histórias em volta do chá." };
    E.sessoes.forEach(function (s, i) {
      if (s.status !== "aberta" || s.data >= limite || s.relatorio) return;
      var n = C.nota(s.destino, C.deIso(s.data)), c = n >= 7 ? "otimo" : n >= 4 ? "bom" : n >= 2 ? "fraco" : "fechado";
      s.relatorio = { ceu: c, visto: VISTO[c], ocorrencia: i % 9 === 4 ? "Uma lanterna parou de funcionar. Precisa de pilha nova." : "", em: new Date(s.data + "T23:30:00").toISOString(), por: s.guiaId };
    });
    E.campo = 1;
    return E;
  }

  function carregar() {
    try { var s = JSON.parse(localStorage.getItem(CHAVE)); if (s && s.versao === 1) return preparar(atualizarLugares(s)); } catch (e) { /* começa de novo */ }
    return inicial();
  }
  function salvar(estado) { try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) { /* modo privado: segue só na memória */ } }
  // Quem já usava a demonstração tem os lugares antigos salvos no navegador: troca pelos novos sem perder as reservas.
  function atualizarLugares(s) {
    var novo = { observacao: "alto-paraiso", astrofoto: "parque-nacional", familia: "sao-jorge" };
    s.passeios.forEach(function (p) { if (novo[p.id]) p.destino = novo[p.id]; else if (!DESTINOS[p.destino]) p.destino = "sao-jorge"; });
    s.sessoes.forEach(function (x) { if (novo[x.passeioId]) x.destino = novo[x.passeioId]; else if (!DESTINOS[x.destino]) x.destino = "sao-jorge"; });
    return s;
  }
  function recomecar() { try { localStorage.removeItem(CHAVE); } catch (e) { /* nada */ } return inicial(); }

  window.Dados = { DESTINOS: DESTINOS, carregar: carregar, salvar: salvar, recomecar: recomecar, novo: inicial };
})();
