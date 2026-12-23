/*
 * Tela de acesso (#/entrar, #/cliente sem login): entrar, criar conta em 3 etapas e recuperar a senha.
 * Ocupa a tela toda, sem o menu do site. Os envios são conferidos em app.js (data-form).
 * Quem estava reservando vê a noite escolhida e volta para ela depois de entrar.
 */
(function () {
  var C = window.Ceu, R = window.Regras;
  var d = null, volta = "", aba = "entrar", etapa = 1;
  var ETAPAS = ["Seus dados", "Acesso", "Segurança"];
  var OLHO = '<svg class="cl-icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="3"/></svg>';

  function campo(id, rotulo, nome, tipo, extra) { return '<div class="campo"><label for="' + id + '">' + rotulo + '</label><input id="' + id + '" name="' + nome + '" type="' + tipo + '" ' + extra + "></div>"; }
  function senha(id, rotulo, extra) {
    return '<div class="campo"><label for="' + id + '">' + rotulo + '</label><span class="ac-senha"><input id="' + id + '" name="senha" type="password" ' + extra + '><button type="button" data-ac="olho" aria-label="Mostrar senha" aria-pressed="false">' + OLHO + "</button></span></div>";
  }
  function formulario(tipo, corpo, botao) { return '<form data-form="' + tipo + '" data-volta="' + d.esc(volta) + '" novalidate>' + corpo + '<p class="erro" data-erro role="alert" hidden></p><button class="btn btn--pri" type="submit">' + botao + "</button></form>"; }

  // ---------- cadastro em etapas ----------
  var CERTO = '<svg class="cl-icone" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.500 4.500L19 7.500"/></svg>';
  function campoC(nome, rotulo, tipo, extra, classe, olho) {
    var i = '<input id="cad-' + nome + '" name="' + nome + '" type="' + tipo + '" ' + (/aria-describedby/.test(extra) ? extra : extra + ' aria-describedby="cad-e-' + nome + '"') + ">";
    return '<div class="campo ' + (classe || "") + '"><label for="cad-' + nome + '">' + rotulo + "</label>" + (olho ? '<span class="ac-senha">' + i + '<button type="button" data-ac="olho" aria-label="Mostrar senha" aria-pressed="false">' + OLHO + "</button></span>" : i) + '<p class="cad__erro" id="cad-e-' + nome + '" data-erro-de="' + nome + '" hidden></p></div>';
  }
  function bloco(n, titulo, texto, corpo) { return '<section data-etapa="' + n + '"' + (n > 1 ? " hidden" : "") + '><h2 tabindex="-1">' + titulo + "</h2><p class=\"muted\">" + texto + "</p>" + corpo + "</section>"; }
  function passos() { return '<ol class="cad__passos" data-cad-passos>' + ETAPAS.map(function (t, i) { return "<li" + (i + 1 === etapa ? ' aria-current="step"' : i + 1 < etapa ? ' class="feito"' : "") + "><i>" + (i + 1 < etapa ? CERTO : i + 1) + "</i><span>" + t + "</span></li>"; }).join("") + "</ol>"; }
  function irEtapa(n) {
    etapa = n;
    var f = document.querySelector(".cad");
    Array.prototype.forEach.call(f.querySelectorAll("[data-etapa]"), function (s) { s.hidden = Number(s.dataset.etapa) !== n; });
    document.querySelector("[data-cad-passos]").outerHTML = passos();
    f.querySelector('[data-ac="voltar"]').hidden = n === 1;
    f.querySelector('[type="submit"]').textContent = n === 3 ? "Criar minha conta" : "Continuar";
    f.querySelector("[data-erro]").hidden = true;
    f.querySelector('[data-etapa="' + n + '"] h2').focus();
  }
  function valores(f) { var o = {}; new FormData(f).forEach(function (v, k) { o[k] = String(v); }); return o; }
  function mostrarErros(f, l) {
    Array.prototype.forEach.call(f.querySelectorAll("[data-erro-de]"), function (p) {
      var x = l.filter(function (e) { return e.campo === p.dataset.erroDe; })[0];
      p.textContent = x ? x.erro : ""; p.hidden = !x;
      if (x) f[x.campo].setAttribute("aria-invalid", "true"); else f[p.dataset.erroDe].removeAttribute("aria-invalid");
    });
    if (l[0]) f[l[0].campo].focus();
  }
  // Antes do envio chegar em app.js: confere a etapa atual e só deixa passar na última.
  window.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f.classList.contains("cad")) return;
    var l = R.validarCadastro(d.E, valores(f), new Date()).filter(function (x) { return x.etapa <= etapa; });
    if (l.length && l[0].etapa < etapa) irEtapa(l[0].etapa);
    mostrarErros(f, l);
    if (!l.length && etapa === 3) return;
    e.preventDefault(); e.stopPropagation();
    if (!l.length) irEtapa(etapa + 1);
  }, true);
  document.addEventListener("input", function (e) {
    var i = e.target;
    if (i.hasAttribute("data-telefone") && i.selectionStart === i.value.length) { // (61) 99999-0000
      var n = i.value.replace(/\D/g, "").slice(0, 11), corte = n.length > 10 ? 7 : 6;
      i.value = n.length < 3 ? n : "(" + n.slice(0, 2) + ") " + n.slice(2, corte) + (n.length > corte ? "-" + n.slice(corte) : "");
    }
    if (!i.closest(".cad")) return;
    if (i.name === "senha") Array.prototype.forEach.call(document.querySelectorAll(".cad__regras li"), function (li, k) { li.classList.toggle("ok", R.SENHA[k][1](i.value)); });
    var p = document.querySelector('[data-erro-de="' + i.name + '"]');
    if (p && !p.hidden) { p.hidden = true; i.removeAttribute("aria-invalid"); }
  });

  var CORPO = {
    entrar: function () {
      return formulario("entrar", campo("f-email", "E-mail", "email", "email", 'autocomplete="email" placeholder="nome@exemplo.com" required') + senha("f-senha", "Senha", 'autocomplete="current-password" required') +
        '<button class="ac-link" type="button" data-ac="esqueci">Esqueci minha senha</button>', "Entrar");
    },
    cadastro: function () { // as três etapas ficam no mesmo formulário, então nada se perde ao voltar
      return '<form class="cad" data-form="cadastro" data-volta="' + d.esc(volta) + '" novalidate>' +
        bloco(1, "Quem vai viajar com a gente?", "Usamos estes dados na sua reserva e para falar com você.", '<div class="cad__campos">' + campoC("nome", "Nome completo", "text", 'autocomplete="name" placeholder="Como no documento"', "largo") +
          campoC("nascimento", "Data de nascimento", "date", 'autocomplete="bday" max="' + window.Ceu.iso(new Date()) + '"') + campoC("tel", "WhatsApp", "tel", 'autocomplete="tel-national" inputmode="numeric" placeholder="(61) 99999-0000" data-telefone') + campoC("cidade", "Cidade e estado (opcional)", "text", 'autocomplete="address-level2" placeholder="Brasília, DF"', "largo") + "</div>") +
        bloco(2, "Como você vai entrar?", "O comprovante e os avisos chegam neste e-mail.", '<div class="cad__campos">' + campoC("email", "E-mail", "email", 'autocomplete="email" placeholder="nome@exemplo.com"', "largo") +
          campoC("senha", "Crie uma senha", "password", 'autocomplete="new-password" aria-describedby="cad-regras"', "", true) + campoC("senha2", "Repita a senha", "password", 'autocomplete="new-password"', "", true) + '</div><ul class="cad__regras" id="cad-regras">' + R.SENHA.map(function (x) { return "<li>" + CERTO + x[0] + "</li>"; }).join("") + "</ul>") +
        bloco(3, "Para uma noite tranquila", "Quem devemos avisar em uma emergência? Pode deixar para depois.", '<div class="cad__campos">' + campoC("contatoNome", "Nome do contato (opcional)", "text", 'autocomplete="off"') + campoC("contatoTel", "Telefone do contato (opcional)", "tel", 'autocomplete="off" inputmode="numeric" placeholder="(61) 99999-0000" data-telefone') + "</div>" +
          '<fieldset class="cad__avisos"><legend>Avisar mudanças no céu e na data por</legend><label class="sis-chave"><span>E-mail</span><input type="checkbox" role="switch" name="avisoEmail" checked></label><label class="sis-chave"><span>WhatsApp</span><input type="checkbox" role="switch" name="avisoZap"></label></fieldset>' +
          '<div class="campo"><label class="cad__aceite"><input type="checkbox" name="aceite" aria-describedby="cad-e-aceite"><span>Li e aceito as regras de reserva e o uso dos meus dados.</span></label><p class="cad__erro" id="cad-e-aceite" data-erro-de="aceite" hidden></p></div>' +
          '<details class="cad__regra"><summary>Ler as regras</summary><p>O pagamento é feito no dia. Você cancela sem custo até ' + R.PRAZO_CANCELAMENTO_H + " horas antes ou, se a previsão do céu ficar ruim, até a hora do passeio. Seus dados servem só para a reserva e a sua segurança, e você pode pedir para apagar tudo.</p></details>") +
        '<p class="erro" data-erro role="alert" hidden></p><div class="cad__pe"><button class="btn" type="button" data-ac="voltar" hidden>Voltar</button><button class="btn btn--pri" type="submit">Continuar</button></div></form>';
    },
    esqueci: function () {
      return formulario("esqueci", '<p class="muted">Escreva o e-mail da sua conta e enviaremos um link para criar outra senha.</p>' + campo("f-eemail", "E-mail", "email", "email", 'autocomplete="email" required'), "Enviar link") +
        '<button class="ac-link" type="button" data-ac="entrar">Voltar para o login</button>';
    }
  };

  function escolhida() { // a noite que a pessoa estava reservando, se houver
    var m = /^\/(?:cliente\/)?reservar\/([^/?]+)(?:\?pessoas=(\d+))?/.exec(volta), s = m && R.achar(d.E.sessoes, m[1]);
    if (!s) return "";
    var p = R.achar(d.E.passeios, s.passeioId);
    return '<p class="ac-escolha"><span>Falta só ' + (aba === "cadastro" ? "criar a conta" : "entrar") + ' para reservar</span><b>' + d.esc(p.nome) + "</b>" + d.fmtData(s.data, true) + ", às " + s.hora + "</p>";
  }
  function painel() {
    var titulo = aba === "cadastro" ? "Cadastro de cliente" : aba === "esqueci" ? "Recupere sua senha" : "Entre na sua conta";
    return "<h1>" + titulo + "</h1>" + escolhida() + (aba === "cadastro" ? passos() : "") +
      (aba !== "entrar" ? "" : '<div class="ac-abas" role="group" aria-label="Entrar ou criar conta">' + [["entrar", "Já sou cliente"], ["cadastro", "Criar conta"]].map(function (a) { return '<button type="button" data-ac="' + a[0] + '" aria-pressed="' + (aba === a[0]) + '">' + a[1] + "</button>"; }).join("") + "</div>") +
      CORPO[aba]() +
      (aba === "entrar" ? '<div class="ac-demo"><p><b>Isto é uma demonstração.</b> A cópia é só sua: mexa à vontade, tudo fica neste navegador. Entre com uma conta de exemplo, sem senha:</p><div class="acoes"><button class="btn btn--sm" type="button" data-acao="como" data-id="u-ana" data-volta="' + d.esc(volta) + '">Cliente Ana</button><button class="btn btn--sm" type="button" data-acao="como" data-id="u-marina">Dona Marina</button><button class="btn btn--sm" type="button" data-acao="como" data-id="u-caio">Guia Caio</button></div></div>'
        : aba === "cadastro" ? '<p class="cad__entrar">Já tem conta? <button class="ac-link" type="button" data-ac="entrar">Entrar</button></p><p class="ac-demo">Demonstração: use dados inventados. A cópia é só sua, fica neste navegador, e a senha não é guardada.</p>' : "");
  }

  function tela(dados, para) {
    if (para !== volta || !document.querySelector("[data-ac-painel]")) { aba = "entrar"; etapa = 1; }
    d = dados; volta = para || "";
    return '<section class="ac"><div class="ac-foto"><img src="img/ceu-parque.webp" alt=""><a class="logo" href="#/"><svg aria-hidden="true"><use href="#simbolo"/></svg>Trilha Celeste</a>' +
      '<div><p class="ac-frase">Sua viagem inteira <em>num lugar só</em></p><p>Data, guia, roteiro, previsão do céu e comprovante de cada noite reservada.</p></div></div>' +
      '<div class="ac-lado"><a class="link small" href="#/">← Voltar ao site</a><div class="ac-painel' + (aba === "cadastro" ? " ac-painel--largo" : "") + '" data-ac-painel>' + painel() + "</div></div></section>";
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ac]");
    if (!b) return;
    if (b.dataset.ac === "olho") {
      var i = b.parentElement.querySelector("input"), ver = i.type === "password";
      i.type = ver ? "text" : "password"; b.setAttribute("aria-pressed", String(ver)); b.setAttribute("aria-label", ver ? "Esconder senha" : "Mostrar senha");
      return;
    }
    if (b.dataset.ac === "voltar") return irEtapa(etapa - 1);
    aba = b.dataset.ac; etapa = 1;
    var p = document.querySelector("[data-ac-painel]"); p.innerHTML = painel(); p.classList.toggle("ac-painel--largo", aba === "cadastro"); scrollTo({ top: 0, behavior: "instant" });
    var campo1 = p.querySelector("input"); if (campo1) campo1.focus();
  });

  window.Acesso = { tela: tela };
})();
