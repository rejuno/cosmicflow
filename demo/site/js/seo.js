/*
 * SEO: cada tela ganha título, descrição, endereço "oficial" (canonical), prévia de link
 * (Open Graph, usada pelo WhatsApp e pelas redes) e dados estruturados (JSON-LD, schema.org)
 * para o Google entender que aqui tem uma agência, passeios com preço e perguntas frequentes.
 *
 * Limite do protótipo: as rotas usam "#/", e o Google enxerga tudo como UMA página.
 * No projeto real (React), cada rota vira um endereço próprio, pré-renderizado em HTML.
 */
(function () {
  var SITE = "https://trilhaceleste.example"; // domínio fictício (.example é reservado para exemplos)
  var NOME = "Trilha Celeste";
  var PADRAO = "Agência de astroturismo na Chapada dos Veadeiros. Escolha a noite com a melhor nota do céu e reserve seu passeio para ver estrelas.";

  // Telas privadas (conta, painel) não devem aparecer no Google.
  var PRIVADAS = ["entrar", "reservar", "minhas-reservas", "cliente", "painel"];

  var DESCRICOES = {
    "": PADRAO,
    passeios: "Passeios noturnos na Chapada dos Veadeiros: observação guiada, astrofotografia da Via Láctea e noite das constelações em família. Pagamento no local.",
    explorar: "Foto astronômica do dia, fase da Lua, calendário lunar, astronauta do dia e o céu de uma data especial. Ferramentas gratuitas da Trilha Celeste.",
    "explorar/local": "Previsão do céu para as próximas sete noites em Alto Paraíso, no Parque Nacional e em São Jorge, com nuvens hora a hora e fase da Lua.",
    bastidores: "Decisões técnicas, regras testadas e limites da Trilha Celeste, um projeto de portfólio.",
    sobre: "Conheça a Trilha Celeste, agência de astroturismo de Alto Paraíso de Goiás: nossos guias, perguntas frequentes e contato."
  };

  function meta(attr, chave, valor) {
    var el = document.head.querySelector("meta[" + attr + '="' + chave + '"]');
    if (!el) { el = document.createElement("meta"); el.setAttribute(attr, chave); document.head.appendChild(el); }
    el.setAttribute("content", valor);
  }
  function link(rel, href) {
    var el = document.head.querySelector('link[rel="' + rel + '"]');
    if (!el) { el = document.createElement("link"); el.rel = rel; document.head.appendChild(el); }
    el.href = href;
  }
  function jsonLd(id, dados) {
    var el = document.getElementById(id);
    if (!dados) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("script"); el.type = "application/ld+json"; el.id = id; document.head.appendChild(el); }
    el.textContent = JSON.stringify(dados);
  }

  var AGENCIA = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    "@id": SITE + "/#agencia",
    name: NOME,
    description: PADRAO,
    url: SITE + "/",
    image: SITE + "/img/via-lactea.webp",
    logo: SITE + "/favicon.svg",
    priceRange: "R$ 120 a R$ 260",
    currenciesAccepted: "BRL",
    paymentAccepted: "Dinheiro, Pix, cartão (no local)",
    address: { "@type": "PostalAddress", addressLocality: "Alto Paraíso de Goiás", addressRegion: "GO", addressCountry: "BR" },
    geo: { "@type": "GeoCoordinates", latitude: -14.1325, longitude: -47.5103 },
    areaServed: { "@type": "Place", name: "Chapada dos Veadeiros" },
    knowsLanguage: "pt-BR"
  };

  function dadosDaPagina(partes, estado) {
    var rota = partes[0] || "";
    if (rota === "passeio" && estado) {
      var p = estado.passeios.filter(function (x) { return x.id === partes[1]; })[0];
      if (!p) return null;
      return {
        "@context": "https://schema.org",
        "@type": "TouristTrip",
        name: p.nome,
        description: p.resumo,
        touristType: p.nivel,
        provider: { "@id": SITE + "/#agencia" },
        offers: { "@type": "Offer", price: p.preco, priceCurrency: "BRL", availability: "https://schema.org/InStock", url: SITE + "/passeio/" + p.id }
      };
    }
    if (rota === "passeios" && estado) {
      return {
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: estado.passeios.map(function (p, i) {
          return { "@type": "ListItem", position: i + 1, url: SITE + "/passeio/" + p.id, name: p.nome };
        })
      };
    }
    if (rota === "sobre") {
      var perguntas = Array.prototype.map.call(document.querySelectorAll("#perguntas details"), function (d) {
        var s = d.querySelector("summary");
        var resposta = d.textContent.replace(s.textContent, "").trim();
        return { "@type": "Question", name: s.textContent.trim(), acceptedAnswer: { "@type": "Answer", text: resposta } };
      });
      return perguntas.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: perguntas } : null;
    }
    return null;
  }

  window.Seo = {
    // Chamado pelo roteador depois de desenhar a tela.
    atualizar: function (caminho, partes, estado) {
      var rota = partes[0] || "";
      var privada = PRIVADAS.indexOf(rota) >= 0;
      var h1 = document.querySelector("#conteudo h1");
      var titulo = rota === "" ? NOME + ": passeios para ver estrelas na Chapada dos Veadeiros" : (h1 ? h1.textContent.trim() + " · " : "") + NOME;
      var descricao = DESCRICOES[caminho] || DESCRICOES[rota];
      if (!descricao) {
        var p = document.querySelector("#conteudo h1 ~ p, #conteudo .cabeca p");
        descricao = p ? p.textContent.trim() : PADRAO;
      }
      var url = SITE + "/" + caminho;

      document.title = titulo;
      meta("name", "description", descricao);
      meta("name", "robots", "noindex, nofollow"); // a agência é fictícia: não deve aparecer na busca como empresa de verdade
      link("canonical", url);
      meta("property", "og:title", titulo);
      meta("property", "og:description", descricao);
      meta("property", "og:url", url);
      meta("name", "twitter:title", titulo);
      meta("name", "twitter:description", descricao);
      jsonLd("ld-agencia", AGENCIA);
      jsonLd("ld-pagina", privada ? null : dadosDaPagina(partes, estado));
    }
  };
})();
