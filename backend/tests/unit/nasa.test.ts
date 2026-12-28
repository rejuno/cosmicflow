import { describe, it, expect } from "vitest";
import { isValidApodDate, FIRST_APOD, parseApodPost } from "../../src/lib/nasa.js";

describe("isValidApodDate", () => {
  it("aceita uma data válida dentro do período", () => {
    expect(isValidApodDate("2010-03-03")).toBe(true);
  });

  it("aceita o primeiro APOD da história", () => {
    expect(isValidApodDate(FIRST_APOD)).toBe(true);
  });

  it("recusa datas antes do primeiro APOD", () => {
    expect(isValidApodDate("1995-06-15")).toBe(false);
  });

  it("recusa datas no futuro", () => {
    expect(isValidApodDate("2999-01-01")).toBe(false);
  });

  it("recusa formatos errados", () => {
    expect(isValidApodDate("abc")).toBe(false);
    expect(isValidApodDate("03/03/2010")).toBe(false);
    expect(isValidApodDate("2010-3-3")).toBe(false);
  });

  it("recusa datas que não existem no calendário", () => {
    expect(isValidApodDate("2024-13-01")).toBe(false);
    expect(isValidApodDate("2024-02-30")).toBe(false);
    expect(isValidApodDate("2023-02-29")).toBe(false);
  });

  it("aceita 29 de fevereiro em ano bissexto", () => {
    expect(isValidApodDate("2024-02-29")).toBe(true);
  });
});
// Post falso no formato do WordPress do science.nasa.gov (só os campos que usamos)
function fakePost(contentHtml, title = "APOD: 2010 March 3 &#8211; The ISS from Above") {
  return {
    date: "2010-03-03T00:00:00",
    slug: "apod-2010-march-3-the-iss-from-above",
    title: { rendered: title },
    content: { rendered: contentHtml },
  };
}

describe("parseApodPost", () => {
  it("extrai título, texto e imagem de um post com imagem", () => {
    const apod = parseApodPost(
      fakePost(
        "<p>Discover the cosmos! Texto do cabeçalho.</p>" +
          '<img src="https://exemplo.com/iss.jpg?w=100&amp;h=100" />' +
          '<p><strong>Explanation:</strong> The <a href="#">ISS</a> is big&#8217;s .</p>',
      ),
    );

    expect(apod).toEqual({
      date: "2010-03-03",
      title: "The ISS from Above",
      explanation: "The ISS is big’s.",
      url: "https://exemplo.com/iss.jpg?w=100&h=100",
      media_type: "image",
    });
  });

  it("não separa a palavra que tem só um pedaço dentro do link", () => {
    const apod = parseApodPost(
      fakePost(
        '<p><strong>Explanation:</strong> Event <a href="#">horizon</a>s of <b>black</b>\n' +
          '<a href="#">hole</a>s.<br>Next line.</p>',
      ),
    );

    expect(apod.explanation).toBe("Event horizons of black holes. Next line.");
  });

  it("para o texto na linha em branco (ignora 'Tomorrow's picture' e extras)", () => {
    const apod = parseApodPost(
      fakePost(
        "<p><strong>Explanation:</strong> Texto real.<br /><br /> NASA Coverage: link" +
          "<br><br><strong>Tomorrow&#8217;s picture:</strong> open space</p>",
      ),
    );

    expect(apod.explanation).toBe("Texto real.");
  });

  it("reconhece vídeo em mp4 (tag <source>)", () => {
    const apod = parseApodPost(
      fakePost(
        '<video><source src="https://exemplo.com/filme.mp4" type="video/mp4"></video>' +
          "<p><strong>Explanation:</strong> Um vídeo.</p>",
      ),
    );

    expect(apod.media_type).toBe("video");
    expect(apod.url).toBe("https://exemplo.com/filme.mp4");
  });

  it("devolve null quando a página não tem 'Explanation:'", () => {
    expect(parseApodPost(fakePost("<p>Discover the cosmos! Só o cabeçalho.</p>"))).toBeNull();
  });
});
