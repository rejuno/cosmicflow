/*
 * Planetas: onde cada planeta está hoje e se dá para ver à noite.
 * Usa os elementos orbitais médios publicados pela NASA/JPL ("Approximate Positions of the Planets",
 * válidos de 1800 a 2050, erro de poucos minutos de arco). Resolve a equação de Kepler para cada
 * planeta, calcula a posição em volta do Sol e compara com a da Terra.
 */
(function () {
  var RAD = Math.PI / 180;
  // [a (UA), e, I, L, longitude do periélio, nó ascendente] e as variações por século
  var ELEMENTOS = {
    mercurio: { nome: "Mercúrio", cor: "#b9b3c4", tam: 5, el: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], taxa: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081] },
    venus: { nome: "Vênus", cor: "#f2dcb3", tam: 8, el: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], taxa: [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418] },
    terra: { nome: "Terra", cor: "#7fb4ff", tam: 8, el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], taxa: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0] },
    marte: { nome: "Marte", cor: "#ef8a6f", tam: 6, el: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], taxa: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343] },
    jupiter: { nome: "Júpiter", cor: "#e9c9a0", tam: 13, el: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], taxa: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106] },
    saturno: { nome: "Saturno", cor: "#f2d58a", tam: 11, anel: true, el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], taxa: [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794] }
  };
  var ORDEM = ["mercurio", "venus", "terra", "marte", "jupiter", "saturno"];

  function seculosDesdeJ2000(data) { return (data.getTime() / 864e5 + 2440587.5 - 2451545.0) / 36525; }

  // Posição em volta do Sol (x, y, z em UA, no plano da órbita da Terra).
  function posicao(chave, data) {
    var p = ELEMENTOS[chave], T = seculosDesdeJ2000(data), k = p.el.map(function (v, i) { return v + p.taxa[i] * T; });
    var a = k[0], e = k[1], I = k[2] * RAD, L = k[3], peri = k[4], no = k[5];
    var M = ((L - peri) % 360 + 540) % 360 - 180; // anomalia média entre -180 e 180
    var w = (peri - no) * RAD, O = no * RAD;
    M *= RAD;
    var E = M + e * Math.sin(M);
    for (var i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); // Kepler por Newton
    var xo = a * (Math.cos(E) - e), yo = a * Math.sqrt(1 - e * e) * Math.sin(E);
    var cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I);
    return {
      x: (cw * cO - sw * sO * cI) * xo + (-sw * cO - cw * sO * cI) * yo,
      y: (cw * sO + sw * cO * cI) * xo + (-sw * sO + cw * cO * cI) * yo,
      z: (sw * sI) * xo + (cw * sI) * yo
    };
  }

  // Para cada planeta: posição, distância do Sol no céu (elongação) e quando dá para ver.
  function hoje(data) {
    var t = posicao("terra", data);
    var lonSol = Math.atan2(-t.y, -t.x);
    return ORDEM.map(function (chave) {
      var p = ELEMENTOS[chave], pos = posicao(chave, data), r = { chave: chave, nome: p.nome, cor: p.cor, tam: p.tam, anel: !!p.anel, a: p.el[0], lon: Math.atan2(pos.y, pos.x) };
      if (chave === "terra") return r;
      var g = { x: pos.x - t.x, y: pos.y - t.y, z: pos.z - t.z };
      var s = { x: -t.x, y: -t.y, z: -t.z };
      var cos = (g.x * s.x + g.y * s.y + g.z * s.z) / (Math.hypot(g.x, g.y, g.z) * Math.hypot(s.x, s.y, s.z));
      r.elongacao = Math.acos(Math.max(-1, Math.min(1, cos))) / RAD;
      var dif = ((Math.atan2(g.y, g.x) - lonSol) / RAD + 720) % 360; // < 180: a leste do Sol (céu do fim da tarde)
      r.leste = dif < 180;
      // Hora aproximada: o céu gira 15° por hora; o Sol se põe por volta das 18h30 e nasce às 5h30.
      var minimo = chave === "mercurio" ? 18 : 15, hora;
      if (r.elongacao < minimo) { r.visivel = false; r.quando = "Perto do Sol, não dá para ver"; }
      else if (r.elongacao > 150) { r.visivel = true; r.quando = "A noite toda"; }
      else if (r.leste) { hora = Math.min(23.9, 18.5 + r.elongacao / 15); r.visivel = true; r.quando = "Do anoitecer até umas " + Math.floor(hora) + "h"; }
      else { hora = (5.5 - r.elongacao / 15 + 24) % 24; r.visivel = hora >= 18 || hora <= 2; r.quando = "Nasce por volta das " + Math.floor(hora) + "h, a leste"; }
      return r;
    });
  }

  window.Planetas = { hoje: hoje, posicao: posicao };
})();
