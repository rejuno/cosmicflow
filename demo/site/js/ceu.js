/*
 * Céu: fase da Lua (cálculo astronômico de verdade) e nota do céu.
 * A Lua é calculada a partir de uma Lua nova conhecida e do mês sinódico (29,53 dias).
 * As nuvens são DADOS DE EXEMPLO (no sistema real vêm da previsão do MET Norway pelo backend).
 */
(function () {
  var SINODICO = 29.530588853;
  var LUA_NOVA_REF = Date.UTC(2000, 0, 6, 18, 14); // 6 jan 2000, 18h14 UTC

  function dia(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function deIso(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function somaDias(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }

  function lua(data) {
    var noite = new Date(data.getFullYear(), data.getMonth(), data.getDate(), 22); // a Lua às 22h, hora do passeio
    var f = (((noite.getTime() - LUA_NOVA_REF) / 864e5) % SINODICO) / SINODICO;
    if (f < 0) f += 1;
    var ilum = (1 - Math.cos(2 * Math.PI * f)) / 2;
    var nome = f < 0.03 || f > 0.97 ? "Lua nova" : f < 0.22 ? "Lua crescente" : f < 0.28 ? "Quarto crescente" : f < 0.47 ? "Crescente gibosa"
      : f < 0.53 ? "Lua cheia" : f < 0.72 ? "Minguante gibosa" : f < 0.78 ? "Quarto minguante" : "Lua minguante";
    var dica = ilum < 0.25 ? "Ótima para ver a Via Láctea" : ilum < 0.6 ? "A Lua atrapalha um pouco" : "A Lua clareia muito o céu";
    return { fracao: f, iluminacao: ilum, nome: nome, dica: dica };
  }

  // Desenho da Lua em SVG: a parte clara muda com a fase. Espelhado porque, do hemisfério sul,
  // a Lua crescente aparece iluminada do lado esquerdo.
  function luaSvg(data, tam) {
    var f = lua(data).fracao, r = 20, c = 22, k = Math.cos(2 * Math.PI * f), rx = Math.abs(k) * r;
    var crescente = f < 0.5, fina = k > 0, d;
    if (crescente) d = "M" + c + " " + (c - r) + " A" + r + " " + r + " 0 0 1 " + c + " " + (c + r) + " A" + rx + " " + r + " 0 0 " + (fina ? 0 : 1) + " " + c + " " + (c - r) + "Z";
    else d = "M" + c + " " + (c - r) + " A" + r + " " + r + " 0 0 0 " + c + " " + (c + r) + " A" + rx + " " + r + " 0 0 " + (fina ? 1 : 0) + " " + c + " " + (c - r) + "Z";
    return '<svg class="lua" viewBox="0 0 44 44" width="' + (tam || 44) + '" height="' + (tam || 44) + '" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="#2a2150"/><path d="' + d + '" fill="#f6eef3" transform="matrix(-1 0 0 1 44 0)"/></svg>';
  }

  // Número pseudoaleatório estável: o mesmo dia e lugar dão sempre a mesma nuvem.
  function semente(texto) { var h = 2166136261; for (var i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }

  function chave(destino, data) { return destino + "|" + iso(data); }
  function nuvensPorHora(destino, data) {
    var abriu = window.Ceu.melhoras[chave(destino, data)] ? 0.1 : 1; // só na demonstração: noite em que simulamos o céu abrindo
    var base = semente(destino + iso(data));
    var media = base < 0.45 ? base * 40 : base < 0.75 ? 25 + base * 40 : 60 + base * 40; // dezembro é época de chuva na Chapada
    var horas = [];
    for (var h = 0; h < 10; h++) {
      var v = media + (semente(destino + iso(data) + h) - 0.5) * 30;
      horas.push(Math.round(Math.max(0, Math.min(100, v)) * abriu));
    }
    return horas; // 18h, 19h ... 3h
  }

  function nota(destino, data) {
    var horas = nuvensPorHora(destino, data).slice(2, 9); // só as horas de céu escuro (20h às 2h)
    var nuvem = horas.reduce(function (a, b) { return a + b; }, 0) / horas.length;
    var l = lua(data).iluminacao;
    var n = 10 * Math.pow(1 - nuvem / 100, 0.8) * (1 - 0.45 * l);
    return Math.round(Math.max(0, Math.min(10, n)) * 10) / 10;
  }

  function nivel(n) { return n >= 7 ? "bom" : n >= 4 ? "medio" : "ruim"; }
  var FRASE = { bom: "Noite linda para ver estrelas", medio: "Dá para ver as estrelas mais fortes", ruim: "Céu fechado. Melhor outra noite" };
  var PALAVRA = { bom: "Céu bom", medio: "Céu médio", ruim: "Céu fechado" };
  function fmt(n) { return n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }

  window.Ceu = { melhoras: {}, chave: chave, lua: lua, luaSvg: luaSvg, nuvensPorHora: nuvensPorHora, nota: nota, nivel: nivel, FRASE: FRASE, PALAVRA: PALAVRA, fmt: fmt,
    dia: dia, iso: iso, deIso: deIso, somaDias: somaDias };
})();
