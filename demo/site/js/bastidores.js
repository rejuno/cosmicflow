/*
 * "Como foi feito": a página técnica, para quem quer entender as decisões por trás do sistema.
 *  - o código mostrado em cada regra é lido da própria função em uso, então nunca fica desatualizado
 *  - "Conferir as regras agora" roda aqui as mesmas provas do "npm test"
 */
(function () {
  var REAL = "https://github.com/rejuno/cosmicflow", REPO = REAL + "/tree/main/demo", BAIXAR = REAL + "/archive/refs/heads/main.zip",
    GUIA = REAL + "#1-instale", REGISTRO = REAL + "/tree/main/docs/decisoes";
  var d;

  var COMPARA = [
    ["Onde ficam os dados", "No seu navegador (<code>localStorage</code>). Ninguém mais vê o que você digita aqui.", "PostgreSQL 18, com regras também no banco. As primeiras tabelas já existem: lugares, passeios, equipe e noites."],
    ["Onde as regras rodam", "No navegador. Quem abre o console consegue burlar.", "No servidor. A tela só pede, e o servidor decide."],
    ["Login", "Simulado, com um clique. Nenhuma senha é guardada.", "Sessão em cookie e permissão conferida em cada pedido."],
    ["Nota do céu", "Nuvens de exemplo. A fase da Lua é calculada de verdade.", "Previsão real do MET Norway. Essa parte já existe no projeto real."],
    ["E-mail e WhatsApp", "Aparecem na tela Mensagens. Nada é enviado.", "E-mail por uma fila com novas tentativas. WhatsApp por botão."],
    ["Duas pessoas na última vaga", "Não acontece: cada visitante tem a própria cópia.", "Transação com trava no banco, provada com pedidos ao mesmo tempo."]
  ];

  var ROTEIRO = [
    ["u-ana", "Entrar como cliente", "A cliente Ana", ["Veja a próxima viagem e a nota do céu daquela noite.", "Reserve outra noite e confira o comprovante.", "Peça para ser avisada se o céu melhorar."]],
    ["u-marina", "Entrar como dona", "A dona Marina", ["Abra a agenda e repita uma noite por algumas semanas.", "Mude o preço de um passeio: as reservas antigas não mudam.", "Cancele uma noite e remarque o grupo."]],
    ["u-caio", "Entrar como guia", "O guia Caio", ["Abra uma noite e confira o material.", "Peça troca de guia e depois entre como Marina para responder.", "Ligue a luz vermelha, que não atrapalha a visão no escuro."]]
  ];

  // [título, problema, escolha e motivo, o que se perde]
  var DECISOES = [
    ["Uma cópia particular por visitante", "Uma demonstração compartilhada vira bagunça, e uma só de leitura esconde metade do sistema.", "Cada pessoa usa a própria cópia, guardada no navegador dela. Pode reservar como cliente e conferir como dona, sem afetar mais ninguém.", "A cópia não passa para outro aparelho. No projeto real, vai exigir cópias temporárias, com prazo e limite por visitante."],
    ["Protótipo completo antes do banco de dados", "Mudar uma regra depois que existem tabelas e API custa caro.", "Validar telas e regras no navegador primeiro. As regras já testadas viram os critérios de aceite do servidor.", "Uma parte do código é descartável. As telas serão refeitas em React."],
    ["Regra que não pode falhar fica no banco", "Dois pedidos ao mesmo tempo podem passar pela mesma conferência do servidor.", "No projeto real, o próprio PostgreSQL recusa dois passeios do mesmo guia na mesma noite. Um teste envia os dois pedidos juntos e confere que só um entra.", "A regra existe em dois lugares, e mudar o banco exige uma migração."],
    ["Regras separadas das telas", "Regra escrita dentro do botão se repete e fica diferente em cada tela.", "Cada regra é uma função que recebe os dados e devolve <code>{ ok }</code> ou <code>{ ok: false, erro }</code>. O site e o sistema da equipe usam a mesma conferência de vagas.", "Mais arquivos, e cada tela precisa tratar a resposta."],
    ["O horário entra como parâmetro", "Como testar “até 48 horas antes” sem esperar dias?", "A regra recebe o “agora”. O teste simula 49h e 47h em milissegundos.", "Quem chama a regra precisa lembrar de passar o horário certo nos testes."],
    ["Permissão dentro da regra", "Esconder um botão não impede ninguém de fazer o pedido.", "Toda regra da equipe confere quem está pedindo. O guia só mexe nas noites dele, e só a dona vê o financeiro completo.", "Nesta demonstração isso ainda roda no navegador, então serve como modelo, não como segurança."],
    ["Preço guardado na reserva", "Se o preço do passeio muda, quanto deve quem já reservou?", "O valor combinado fica salvo na reserva. A tabela nova vale só para as próximas.", "O mesmo dado aparece em dois lugares, de propósito."],
    ["Aviso que não se repete", "Uma tarefa diária pode rodar duas vezes e encher a caixa de e-mail.", "Cada aviso enviado deixa uma marca. Rodar de novo dá o mesmo resultado (idempotência).", "É preciso guardar e um dia limpar essas marcas."],
    ["Remarcar por link", "O cliente precisa responder rápido, sem procurar a senha.", "Link com código, que vale 7 dias e funciona uma vez só.", "Quem tiver o link pode responder. No projeto real, só o <em>hash</em> do código fica no banco."],
    ["Céu ruim muda o prazo", "Cobrar 48 horas de antecedência parece injusto quando a previsão fecha.", "Com nota abaixo de 4, dá para cancelar até a hora do passeio.", "A agência pode perder reservas em cima da hora. É uma escolha de produto, a favor da confiança."],
    ["Nuvem e Lua se multiplicam na nota", "Somando os dois, um céu todo fechado ainda ganhava 3 pontos.", "Multiplicar: se as nuvens cobrem tudo, a nota é zero, com ou sem Lua.", "Continua sendo um modelo simples. Não considera vento, umidade nem poluição luminosa."],
    ["Pagamento no local", "Pagamento online traz taxas, estorno e dados sensíveis.", "A equipe registra Pix, cartão ou dinheiro no dia. Só a dona desfaz, e tudo fica no histórico.", "Sem sinal pago, a chance de falta é maior."],
    ["JavaScript sem framework, só aqui", "O protótipo precisava abrir com dois cliques, sem instalar nada.", "HTML, CSS e JavaScript puros, com Three.js para o 3D e Motion para as animações. O projeto real usa React e TypeScript.", "Montar telas com texto exige cuidado manual com segurança e com o foco do teclado."]
  ];

  // [título, o que faz, função]
  var REGRAS = [
    ["Reservar", "Nunca passa das vagas nem repete a reserva da mesma pessoa.", "reservar"],
    ["Cancelar", "Cliente até 48h antes, ou até a hora do passeio se o céu estiver ruim.", "cancelarReserva"],
    ["Cancelar uma noite inteira", "A equipe move o grupo ou deixa cada pessoa escolher outra data.", "cancelarSessao"],
    ["Responder à remarcação", "O link vale 7 dias e uma vez só.", "responderRemarcacao"],
    ["Alerta de céu ruim", "Avisa a equipe sem repetir.", "verificarAlertas"],
    ["Quem vai na viagem", "Um nome para cada vaga.", "informarViajantes"],
    ["Criar conta", "Mostra todos os erros de uma vez, cada um no seu campo.", "validarCadastro"],
    ["Avise se o céu melhorar", "Um e-mail por pedido, e só se ainda houver vaga.", "verificarMelhoras"],
    ["Pagamento no local", "A partir do dia do passeio, uma vez por reserva.", "registrarPagamento"],
    ["Agenda", "Repete por semanas e pula os dias em conflito.", "criarSessoes"],
    ["Preço do passeio", "O preço novo só vale para reservas novas.", "editarPasseio"],
    ["Reserva pela equipe", "Passa pelas mesmas travas da reserva do site.", "reservarPelaEquipe"],
    ["Acesso da equipe", "Quem sai perde o acesso, e o histórico fica.", "mudarAcesso"],
    ["Preparo da noite", "A lista de material muda com o passeio.", "marcarPreparo"],
    ["Relatório da noite", "Abre quando o passeio começa.", "salvarRelatorio"],
    ["Folga e troca", "Dia livre o guia marca. Noite com passeio passa pela dona.", "pedirTroca"],
    ["Recado ao grupo", "Uma mensagem por reserva ativa.", "avisarGrupo"]
  ];

  var CAMINHO = [["Tela", "Mostra os dados e envia o pedido"], ["Regra", "Confere quem pede e se pode"], ["Dados", "Guarda a mudança e o histórico"], ["Tela", "Redesenha com a resposta"]];

  function fora(url, texto, classe) { return '<a class="' + (classe || "link") + '" href="' + url + '" target="_blank" rel="noopener noreferrer">' + texto + "</a>"; }

  function topo() {
    return '<section class="ba-topo"><div class="wrap"><h1>Como a Trilha Celeste <em>foi feita</em></h1><p>As decisões, as regras e os limites deste sistema, para quem quer olhar por dentro.</p>' +
      '<div class="acoes">' + fora(REPO, "Ver o código", "btn btn--pri") + '<a class="btn" href="#/bastidores#baixar">Testar no seu computador</a></div></div></section>';
  }
  function resumo() {
    return '<section class="secao ba-resumo"><div class="wrap ba-duas"><h2>O que é este projeto</h2><div class="ba-texto"><p>Uma agência fictícia de passeios para ver estrelas na Chapada dos Veadeiros. O cliente escolhe a noite pela previsão do céu, a dona cuida da agência e o guia trabalha em campo.</p>' +
      "<p>Você está numa <strong>demonstração navegável</strong>. As telas e as regras funcionam, mas tudo acontece no seu navegador. O " + fora(REAL, "projeto real") + ", com React, TypeScript e servidor em Node.js, está em construção. Ele já calcula a nota do céu com previsão de verdade e já tem o banco de dados no ar.</p></div></div></section>";
  }
  function compara() {
    return '<section class="secao"><div class="wrap"><h2>O que é demonstração e <em>o que muda no projeto real</em></h2><table class="ba-tabela"><thead><tr><th scope="col">Parte</th><th scope="col">Nesta demonstração</th><th scope="col">No projeto real (em construção)</th></tr></thead><tbody>' +
      COMPARA.map(function (l) { return '<tr><th scope="row">' + l[0] + '</th><td data-t="Nesta demonstração">' + l[1] + '</td><td data-t="No projeto real">' + l[2] + "</td></tr>"; }).join("") + "</tbody></table></div></section>";
  }
  function roteiro() {
    return '<section class="secao"><div class="wrap"><h2>Experimente os <em>três lados</em></h2><p class="ba-intro">Uma ação de uma pessoa aparece para as outras. Troque de conta pela barra no alto do site.</p><div class="ba-lados">' + ROTEIRO.map(function (r) {
      return "<section><h3>" + r[2] + "</h3><ol>" + r[3].map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ol><button class="btn" type="button" data-acao="como" data-id="' + r[0] + '">' + r[1] + "</button></section>";
    }).join("") + "</div></div></section>";
  }
  function caminho() {
    return '<section class="secao"><div class="wrap"><h2>O caminho de <em>um clique</em></h2><ol class="ba-caminho">' + CAMINHO.map(function (c) { return "<li><b>" + c[0] + "</b><span>" + c[1] + "</span></li>"; }).join("") +
      '</ol><p class="ba-intro">A tela nunca muda uma reserva direto. Ela chama a regra, e só a regra mexe nos dados. Por isso as regras podem ir para o servidor sem redesenhar o raciocínio.</p></div></section>';
  }
  function decisoes() {
    return '<section class="secao" id="decisoes"><div class="wrap ba-duas"><div><h2>Decisões e <em>o que cada uma custa</em></h2><p class="ba-intro">Toda escolha perde alguma coisa. Aqui estão os dois lados.</p></div><div>' + DECISOES.map(function (x, i) {
      return "<details" + (i ? "" : " open") + "><summary>" + x[0] + '</summary><dl class="ba-decisao"><div><dt>Problema</dt><dd>' + x[1] + "</dd></div><div><dt>Escolha</dt><dd>" + x[2] + "</dd></div><div><dt>O que se perde</dt><dd>" + x[3] + "</dd></div></dl></details>";
    }).join("") + "</div></div></section>";
  }
  function regras() {
    return '<section class="secao" id="regras"><div class="wrap"><div class="cabeca--linha"><h2>As regras, <em>conferidas na hora</em></h2><button class="btn btn--pri" type="button" data-ba="conferir">Conferir as regras agora</button></div>' +
      '<p class="ba-intro" role="status" data-ba-resultado>São ' + window.Provas.lista.length + " provas automáticas. Elas usam dados separados e não mexem na sua demonstração.</p>" +
      '<div class="ba-regras">' + REGRAS.map(function (r, i) {
        var n = i + 1;
        return '<details data-regra="' + n + '"><summary><span>' + r[0] + "<small>" + r[1] + '</small></span><i data-selo></i></summary><ul class="ba-provas">' +
          window.Provas.lista.map(function (p, j) { return p.regra === n ? '<li data-prova="' + j + '">' + d.esc(p.nome) + "</li>" : ""; }).join("") +
          '</ul><button class="btn btn--sm" type="button" data-ba="codigo" data-f="' + r[2] + '" aria-expanded="false">Ver o código desta regra</button></details>';
      }).join("") + "</div></div></section>";
  }
  function ia() {
    return '<section class="secao" id="ia"><div class="wrap ba-duas"><h2>Como a <em>IA foi usada</em></h2><div class="ba-texto"><p>Esta demonstração foi construída com ajuda de IA (Claude Code). A direção foi minha: o que o sistema faz, para quem, como deve parecer e o que não estava bom e precisou ser refeito.</p>' +
      "<p>Código escrito com IA só entra depois de conferido. Por isso cada regra tem prova automática e esta página mostra os limites. No projeto real, " + fora(REGISTRO, "cada decisão importante fica registrada") + " junto do código.</p></div></div></section>";
  }
  function baixar() {
    return '<section class="secao" id="baixar"><div class="wrap ba-duas"><div><h2>Teste no <em>seu computador</em></h2><div class="acoes">' + fora(BAIXAR, "Baixar o projeto (ZIP)", "btn btn--pri") + '</div></div><div class="ba-texto"><h3>Esta demonstração, do jeito rápido</h3><p>Extraia o ZIP, entre na pasta <code>demo</code> e abra <code>site/index.html</code> com dois cliques. Não precisa instalar nada nem conectar banco ou chaves.</p>' +
      "<h3>Esta demonstração, com Node.js 22 ou mais novo</h3><p>Abra o terminal na pasta extraída. Também não precisa de <code>npm install</code>.</p>" +
      '<pre><code>cd demo\nnpm start   # abre em http://localhost:4321\nnpm test    # roda as provas das regras</code></pre><p>As fontes, as animações e o 3D vêm da internet. Algumas fotos aparecem só na versão online, porque a licença não permite distribuir os arquivos.</p>' +
      "<h3>O projeto real, com o seu banco</h3><p>Você precisa do Node.js 24 e do Docker Desktop aberto. O banco e as chaves são seus: nada se conecta ao site no ar.</p>" +
      '<pre><code>cd backend\nnpm install\ncp .env.example .env\nnpm run db:up      # liga o PostgreSQL\nnpm run db:setup   # cria as tabelas e os dados de exemplo\nnpm run check      # diz o que falta, sem mostrar as chaves</code></pre>' +
      "<p>O " + fora(GUIA, "guia completo") + " mostra como abrir o site, usar um banco sem Docker e resolver os erros comuns.</p></div></div></section>";
  }
  function creditos() {
    var vistos = {}, lista = window.Inicio.fotos.map(function (f) { return f.credito.replace(" (imagem ilustrativa)", ""); }).filter(function (c) { if (vistos[c]) return false; vistos[c] = 1; return true; }).sort();
    return '<section class="secao" id="creditos"><div class="wrap ba-duas"><h2>Créditos</h2><div class="ba-texto"><p>Agência, pessoas, preços e depoimentos são fictícios. As fotos foram recortadas e convertidas para carregar mais rápido.</p><ul class="ba-creditos">' + lista.map(function (c) { return "<li>" + c + "</li>"; }).join("") +
      "</ul><p>Vídeos: Pexels. Retratos dos guias: Freepik. Astronautas: Wikimedia Commons, com a página de cada foto na própria tela. Licença das fotos do Wikimedia: " + fora("https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br", "CC BY-SA 4.0") + ".</p></div></div></section>";
  }

  function tela(dados) { d = dados; return '<div class="ba">' + topo() + resumo() + compara() + roteiro() + caminho() + decisoes() + regras() + ia() + baixar() + creditos() + "</div>"; }

  function conferir() {
    var passou = 0, porRegra = {}, inicio = performance.now();
    window.Provas.lista.forEach(function (p, i) {
      var ok = false;
      try { ok = p.roda(); } catch (e) { console.error(p.nome, e); }
      if (ok) passou++;
      porRegra[p.regra] = porRegra[p.regra] !== false && ok;
      var li = document.querySelector('[data-prova="' + i + '"]');
      li.className = ok ? "ok" : "falhou"; li.innerHTML = d.esc(p.nome) + "<b>" + (ok ? "passou" : "falhou") + "</b>";
    });
    Object.keys(porRegra).forEach(function (n) {
      var s = document.querySelector('[data-regra="' + n + '"] [data-selo]');
      s.className = porRegra[n] ? "ok" : "falhou"; s.textContent = porRegra[n] ? "passou" : "falhou";
    });
    var total = window.Provas.lista.length;
    document.querySelector("[data-ba-resultado]").textContent = (passou === total ? "Tudo certo: " : "Atenção: ") + passou + " de " + total + " provas passaram, em " + Math.round(performance.now() - inicio) + " ms, no seu navegador.";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ba]");
    if (!b) return;
    if (b.dataset.ba === "conferir") return conferir();
    var pre = b.nextElementSibling;
    if (!pre) {
      pre = document.createElement("pre"); pre.tabIndex = 0;
      var c = document.createElement("code"); c.textContent = String(window.Regras[b.dataset.f]).replace(/^ {2}/gm, "");
      pre.appendChild(c); b.after(pre); pre.hidden = true;
    }
    pre.hidden = !pre.hidden;
    b.setAttribute("aria-expanded", String(!pre.hidden)); b.textContent = pre.hidden ? "Ver o código desta regra" : "Esconder o código";
  });

  window.Bastidores = { tela: tela };
})();
