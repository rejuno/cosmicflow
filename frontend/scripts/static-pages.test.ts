// @vitest-environment node
import { describe, it, expect } from "vitest";
import { extractInlineScripts, findBlockedByCsp } from "./static-pages.ts";

describe("Páginas prontas: scripts fora do HTML, por causa da CSP", () => {
  it("move o script para um arquivo, no mesmo lugar, e tira o async", () => {
    const { html, files } = extractInlineScripts(
      '<p>antes</p><script type="module" async="">import "/a.js";</script><p>depois</p>',
    );

    expect(files).toHaveLength(1);
    expect(files[0].content).toBe('import "/a.js";');
    expect(html).toBe(
      `<p>antes</p><script type="module" src="/assets/${files[0].name}"></script><p>depois</p>`,
    );
  });

  it("o nome do arquivo muda quando o código muda", () => {
    const [first] = extractInlineScripts("<script>a()</script>").files;
    const [second] = extractInlineScripts("<script>b()</script>").files;

    expect(first.name).not.toBe(second.name);
  });

  it("não mexe em script que já é arquivo nem nos dados para o Google", () => {
    const page =
      '<script src="/theme.js"></script><script type="application/ld+json">{"a":1}</script>';

    expect(extractInlineScripts(page)).toEqual({ html: page, files: [] });
  });

  it("aponta estilo e evento escritos no HTML, que a CSP recusaria", () => {
    expect(findBlockedByCsp('<div style="color:red">a</div>')).toHaveLength(1);
    expect(findBlockedByCsp('<button onclick="x()">a</button>')).toHaveLength(1);
    expect(findBlockedByCsp("<style>p{}</style>")).toHaveLength(1);
    expect(findBlockedByCsp('<div class="style">style="só texto"</div>')).toEqual([]);
  });
});
