/*
 * FONTE DAS ASTRONAUTAS: Wikidata (dados abertos da Wikipédia, sem chave)
 * Usado pelo servidor (com cache) e pelo script que gera src/data/astronauts.json.
 */

export interface Astronaut {
  id: string;
  name: string;
  profile_image: string;
  image_credit_url: string;
}

// Só a parte da resposta que usamos
interface SparqlResponse {
  results: {
    bindings: Record<"person" | "personLabel" | "image", { value: string }>[];
  };
}

// O que vem depois da última barra: ".../entity/Q123" → "Q123"
function lastSegment(url: string): string {
  return url.slice(url.lastIndexOf("/") + 1);
}

// "Quem é humana, astronauta, do gênero feminino e tem foto?"
const SPARQL = `
SELECT ?person ?personLabel ?image WHERE {
  ?person wdt:P31 wd:Q5;          # é um ser humano (exclui personagens de ficção)
          wdt:P106 wd:Q11631;     # ocupação: astronauta
          wdt:P21 wd:Q6581072;    # gênero: feminino
          wdt:P18 ?image.         # tem foto
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en,mul". }
}`;

export async function fetchWomenAstronauts(): Promise<Astronaut[]> {
  const url = "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(SPARQL);

  const response = await fetch(url, {
    headers: {
      "User-Agent": "CosmicDay/1.0 (portfolio project)", // o Wikidata pede identificação
      Accept: "application/sparql-results+json",
    },
    signal: AbortSignal.timeout(10000), // desiste depois de 10 segundos
  });
  if (!response.ok) {
    throw new Error(`Wikidata respondeu ${response.status}`);
  }

  const json = (await response.json()) as SparqlResponse;

  // Uma pessoa com 2 fotos vem em 2 linhas: o Map guarda só a primeira
  const byId = new Map<string, Astronaut>();
  for (const row of json.results.bindings) {
    const id = lastSegment(row.person.value);
    const name = row.personLabel.value;
    if (byId.has(id) || name === id) continue; // repetida ou sem nome

    const fileName = decodeURIComponent(lastSegment(row.image.value));
    byId.set(id, {
      id,
      name,
      profile_image: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}?width=400`,
      image_credit_url: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileName)}`,
    });
  }

  // Ordem fixa: o "astronauta do dia" depende da posição na lista
  const list = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));

  // Proteção: se a consulta quebrar e vier quase vazia, trata como erro
  if (list.length < 10) {
    throw new Error(`Wikidata devolveu só ${list.length} astronautas`);
  }
  return list;
}
