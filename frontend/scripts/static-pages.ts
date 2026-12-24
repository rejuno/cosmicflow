/*
 * AJUSTE DAS PÁGINAS PRONTAS, no fim da publicação
 *
 * O React Router escreve pequenos scripts dentro do HTML. A nossa CSP só aceita script que venha
 * de um arquivo do próprio site. Em vez de afrouxar a CSP, movemos cada um para um arquivo.
 */
import { createHash } from "node:crypto";
import { readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export type ExtractedFile = { name: string; content: string };

// Troca cada <script>código</script> por <script src="...">, no mesmo lugar: o React confere a
// posição dos elementos quando assume a página. Só o "async" sai. Com ele, o arquivo rodaria antes de
// o HTML terminar de chegar, e o React acusaria diferença e refaria a página (erro 418).
export function extractInlineScripts(html: string): { html: string; files: ExtractedFile[] } {
  const files = new Map<string, ExtractedFile>();

  const result = html.replace(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/g,
    (tag, attributes: string, content: string) => {
      // Já é um arquivo, ou é só dado (as informações para o Google), que não roda
      if (/\ssrc=/.test(attributes) || /type="application\/ld\+json"/.test(attributes)) return tag;

      // O nome sai do conteúdo: mudou o código, muda o arquivo, e o cache nunca serve o antigo
      const hash = createHash("sha256").update(content).digest("hex").slice(0, 12);
      const name = `inline-${hash}.js`;
      files.set(name, { name, content });
      return `<script${attributes.replace(/\sasync(?:="")?/, "")} src="/assets/${name}"></script>`;
    },
  );

  return { html: result, files: [...files.values()] };
}

// O que a CSP recusaria sem avisar: a página sairia sem estilo ou com botão que não responde
export function findBlockedByCsp(html: string): string[] {
  const withoutScripts = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  return [
    ...(withoutScripts.match(/<[a-z][^>]*\s(?:style|on[a-z]+)=[^>]*>/gi) ?? []),
    ...(withoutScripts.match(/<style\b[^>]*>/gi) ?? []),
  ];
}

export async function prepareStaticPages(clientDirectory: string) {
  // A Vercel entrega o 404.html, com o status 404, em todo endereço que não existe
  await rename(
    path.join(clientDirectory, "__spa-fallback.html"),
    path.join(clientDirectory, "404.html"),
  );

  const entries = await readdir(clientDirectory, { recursive: true });
  for (const entry of entries.filter((name) => name.endsWith(".html"))) {
    const file = path.join(clientDirectory, entry);
    const { html, files } = extractInlineScripts(await readFile(file, "utf8"));

    const blocked = findBlockedByCsp(html);
    if (blocked.length > 0) {
      throw new Error(
        `A CSP recusaria isto em ${entry}. Use uma classe do CSS no lugar:\n${blocked.join("\n")}`,
      );
    }

    await writeFile(file, html);
    for (const { name, content } of files) {
      await writeFile(path.join(clientDirectory, "assets", name), content);
    }
  }
}
