// @vitest-environment node
import { expect, it } from "vitest";
import { sitemapOf } from "./search-files.ts";

it("o mapa do site traz cada página com o endereço completo", () => {
  const map = sitemapOf("https://site.example", ["/", "/en/tours"]);
  expect(map.match(/<loc>[^<]+/g)).toEqual([
    "<loc>https://site.example/",
    "<loc>https://site.example/en/tours",
  ]);
});
