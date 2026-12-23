/*
 * Cartão do guia: aparece ao passar o mouse em qualquer elemento com data-perfil="id".
 * Clicar (ou tocar, no celular) em um botão com data-perfil abre o perfil completo.
 * Os dados chegam de app.js por Guia.ligar().
 */
(function () {
  var C = window.Ceu, R = window.Regras, ler = null, cartao = null, tempo = 0, dono = null;
  function esc(t) { return ler().esc(t); }
  function dados(id) { var g = R.achar(ler().E.usuarios, id), p = Inicio.perfis[id]; return g && { g: g, p: p, papel: g.papel === "dono" ? "Fundadora e astrônoma" : "Guia de observação" }; }
  function noites(id) { // próximas saídas com vaga desse guia
    var E = ler().E, agora = new Date();
    return E.sessoes.filter(function (s) { return s.status === "aberta" && s.guiaId === id && R.inicioSessao(s) > agora && R.vagasLivres(E, s) > 0; });
  }
  function dia(iso) { var x = C.deIso(iso); return x.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "") + ", " + x.getDate() + " " + x.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""); }
  function fortes(p) { // os três atributos mais altos
    return Inicio.atributos.map(function (a, i) { return [a, p.notas[i]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
  }

  // ---------- cartão do mouse ----------
  function mostrar(el) {
    var x = dados(el.dataset.perfil);
    if (!x || !x.p) return;
    dono = el;
    if (!cartao) { cartao = document.createElement("div"); cartao.className = "gp"; document.body.appendChild(cartao); }
    cartao.innerHTML = '<div class="gp__topo"><img src="img/mini/' + x.p.rosto + '.webp" alt="" width="76" height="76"><div><b>' + esc(x.g.nome) + "</b><span>" + x.papel + "</span></div></div><p>" + x.p.sobre + '</p><dl class="gp__fortes">' +
      fortes(x.p).map(function (f) { return "<div><dt>" + f[0] + '</dt><dd><i style="width:' + f[1] * 10 + '%"></i></dd></div>'; }).join("") + '</dl><button class="btn btn--pri" type="button" data-perfil="' + x.g.id + '">Ver perfil completo</button>';
    cartao.classList.add("aberto");
    var r = el.getBoundingClientRect(), l = cartao.offsetWidth, a = cartao.offsetHeight;
    cartao.style.left = Math.max(12, Math.min(innerWidth - l - 12, r.left)) + "px";
    cartao.style.top = Math.max(12, r.bottom + 10 + a > innerHeight - 12 ? r.top - a - 10 : r.bottom + 10) + "px";
  }
  function esconder() { clearTimeout(tempo); dono = null; if (cartao) cartao.classList.remove("aberto"); }

  // ---------- perfil completo ----------
  function perfil(id) {
    var x = dados(id), j = document.getElementById("janela");
    if (!x || !x.p) return;
    esconder();
    var E = ler().E, l = noites(id), faz = E.passeios.filter(function (p) { return p.guiaId === id; });
    if (j.open) j.close();
    j.innerHTML = '<div class="gp-perfil"><div class="gp-perfil__foto guia--' + x.p.desenho + '">' + Inicio.constelacao(x.p.desenho) + '<img src="img/' + x.p.fotos[1][0] + '.webp" alt="Retrato de ' + esc(x.g.nome) + '"></div>' +
      '<div class="gp-perfil__texto"><header><h2 id="gp-t" tabindex="-1" autofocus>' + esc(x.g.nome) + "</h2><p>" + x.papel + ", <em>" + x.p.titulo + "</em></p></header><p>" + x.p.sobre + "</p><p><b>" + x.p.extra + ":</b> " + x.p.extraTexto + "</p>" + Inicio.teia(x.p) +
      (faz.length ? "<p><b>Conduz:</b> " + faz.map(function (p) { return esc(p.nome); }).join("; ") + ".</p>" : "") +
      (l.length ? '<div><h3>Próximas noites com vaga</h3><ul class="gp-noites">' + l.slice(0, 3).map(function (s) {
        var n = C.nota(s.destino, C.deIso(s.data)), lv = C.nivel(n);
        return '<li><a href="#/reservar/' + s.id + '"><b>' + dia(s.data) + "</b><span>" + esc(R.achar(E.passeios, s.passeioId).nome) + '</span><span class="cl-nota chip--' + lv + '"><i class="ponto-' + lv + '" aria-hidden="true"></i>' + C.PALAVRA[lv] + "</span></a></li>";
      }).join("") + "</ul></div>" : "") + '<button class="btn" type="button" data-vg="fechar">Fechar</button></div></div>';
    j.setAttribute("aria-labelledby", "gp-t");
    j.showModal(); j.scrollTop = 0;
    if (window.Movimento) Movimento.abrirJanela(j);
  }

  document.addEventListener("pointerover", function (e) {
    if (e.pointerType !== "mouse" || !ler) return;
    var el = e.target.closest("[data-perfil]");
    if (cartao && cartao.contains(e.target)) return clearTimeout(tempo); // o mouse entrou no cartão: ele fica
    clearTimeout(tempo);
    if (el && el !== dono) tempo = setTimeout(function () { if (el.isConnected) mostrar(el); }, 160);
    else if (!el && dono) tempo = setTimeout(esconder, 220);
  });
  document.addEventListener("click", function (e) { var b = e.target.closest("button[data-perfil]"); if (b && ler) perfil(b.dataset.perfil); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") esconder(); });
  window.addEventListener("scroll", esconder, { passive: true });
  window.addEventListener("hashchange", function () { esconder(); var j = document.getElementById("janela"); if (j.open && j.querySelector(".gp-perfil")) j.close(); });

  window.Guia = { ligar: function (f) { ler = f; } };
})();
