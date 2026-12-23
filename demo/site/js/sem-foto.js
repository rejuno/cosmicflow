/*
 * Na versão para baixar, as fotos do Freepik não vêm junto (a licença não permite distribuir os arquivos).
 * Quando uma foto do site não existe, um desenho entra no lugar e o resto da página segue igual.
 *  - guias: a foto sai e fica a constelação que já existe atrás dela
 *  - astronautas (fotos do Wikimedia): a foto sai e fica a inicial do nome
 */
window.addEventListener("error", function (e) {
  var i = e.target;
  if (!i || i.tagName !== "IMG") return;
  var src = i.getAttribute("src") || "";
  if (i.closest(".ex-retrato")) i.remove();
  else if (/^img\/guia-/.test(src)) i.style.visibility = "hidden";
  else if (/^img\/(?!sem-foto)/.test(src)) i.src = "img/sem-foto.svg";
}, true);
