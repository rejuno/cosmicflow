/*
 * PARA O GOOGLE: o mapa do site (só as páginas públicas) e o robots.txt, que diz onde ele está.
 * O robots.txt não esconde o login nem a conta: quem faz isso é o "noindex" de cada página, e o
 * Google precisa conseguir abri-la para ler esse aviso.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";

export const sitemapOf = (site: string, addresses: string[]) =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...addresses.map((address) => `  <url><loc>${site}${address}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");

export async function writeSearchFiles(clientDirectory: string, site: string, addresses: string[]) {
  await writeFile(path.join(clientDirectory, "sitemap.xml"), sitemapOf(site, addresses));
  await writeFile(
    path.join(clientDirectory, "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`,
  );
}
