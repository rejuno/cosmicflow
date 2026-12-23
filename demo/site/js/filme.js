/*
 * Filme: os vídeos atrás do título da página inicial (trilha e gente olhando as estrelas).
 * - Só o primeiro vídeo baixa junto com a página; cada um dos outros baixa quando está perto da vez dele.
 * - Para de tocar quando as nuvens cobrem a cena ou a aba fica escondida (poupa bateria).
 * - Com "menos movimento" ou "economia de dados" ligados, mostra só uma foto parada.
 */
(function () {
  var CENAS = ["fogueira", "via-lactea", "amigos", "barracas", "montanha"], TEMPO = 6200;
  var parado = (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || (navigator.connection && navigator.connection.saveData);
  var vez = 0, pausado = false;

  function html() {
    return '<div class="filme" aria-hidden="true">' + CENAS.map(function (n, i) {
      return parado ? (i ? "" : '<img class="ativo" src="video/fogueira.jpg" alt="">')
        : '<video muted playsinline loop tabindex="-1" preload="' + (i ? "none" : "auto") + '"' + (i ? "" : ' class="ativo" poster="video/' + n + '.jpg"') + ' src="video/' + n + '.mp4"></video>';
    }).join("") + "</div>";
  }
  function botao() {
    return parado ? "" : '<button class="filme__pausa" type="button" data-filme aria-pressed="' + pausado + '" aria-label="Pausar vídeos de fundo"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path class="i-pausa" d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/><path class="i-toca" d="M8 5v14l11-7z"/></svg></button>';
  }
  function tocar(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } // o navegador pode recusar: fica o pôster

  // deixa o vídeo no começo para a próxima volta; se o servidor não deixa pular no vídeo, carrega de novo
  function rebobinar(v) {
    v.pause();
    if (v.seekable.length && v.seekable.end(0) > 0) v.currentTime = 0; else v.load();
  }

  function ativar() {
    var minha = ++vez, caixa = document.querySelector(".filme");
    if (!caixa) return;
    // a faixa de cima empurra o banner: desconta isso para o vídeo ficar no meio do que se vê
    function medir() { caixa.style.setProperty("--baixo", Math.max(0, Math.min(140, caixa.closest(".palco").getBoundingClientRect().top + window.scrollY)) + "px"); }
    medir();
    window.addEventListener("resize", function r() { if (minha !== vez) window.removeEventListener("resize", r); else medir(); });
    if (parado) return;
    var vs = Array.prototype.slice.call(caixa.querySelectorAll("video")), cena = caixa.closest(".cena"), i = 0, desde = performance.now();
    vs.forEach(function (v) { v.muted = true; });
    (function passo() {
      if (minha !== vez || !caixa.isConnected) return;
      setTimeout(passo, 250);
      var r = caixa.getBoundingClientRect();
      var visivel = !document.hidden && getComputedStyle(cena).visibility === "visible" && r.bottom > 0 && r.top < innerHeight;
      if (!visivel || pausado) { vs.forEach(function (v) { if (!v.paused) v.pause(); }); desde = performance.now(); return; }
      if (vs[i].paused) tocar(vs[i]);
      var prox = vs[(i + 1) % vs.length], passou = performance.now() - desde;
      if (passou > 500 && prox.preload !== "auto") { prox.preload = "auto"; prox.load(); }
      if (passou > Math.max(2400, Math.min(TEMPO, (vs[i].duration || 9) * 1000 - 1700)) && prox.readyState >= 3) { // só troca quando o próximo já pode tocar: sem tela preta
        var velho = vs[i];
        i = (i + 1) % vs.length; desde = performance.now();
        tocar(prox);
        vs.forEach(function (v) { v.classList.toggle("ativo", v === prox); });
        setTimeout(function () { if (!velho.classList.contains("ativo")) rebobinar(velho); }, 1800);
      }
    })();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-filme]");
    if (!b) return;
    pausado = !pausado; b.setAttribute("aria-pressed", String(pausado));
  });
  window.Filme = { html: html, botao: botao, ativar: ativar };
})();
