/*
 * BAIXA AS FOTOS QUE NÃO PODEM IR PARA O GIT, antes de ligar ou publicar o site.
 * Depois disso o site usa a cópia dele, e a demonstração pode até sair do ar.
 */
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { LICENSED_FILES } from "../src/content/licensedPhotos.ts";

// Dois lugares: se a demonstração sair do ar, vale a cópia do próprio site já publicado
const SOURCES = [
  "https://trilha-celeste.vercel.app/img",
  "https://cosmicflow-eta.vercel.app/agency/licensed",
];

const exists = (file: string) =>
  access(file).then(
    () => true,
    () => false,
  );

// Todo arquivo WebP começa com "RIFF", o tamanho e "WEBP". Uma página de erro não passa
export function isWebp(content: Uint8Array): boolean {
  const text = (start: number, end: number) => String.fromCharCode(...content.slice(start, end));
  return text(0, 4) === "RIFF" && text(8, 12) === "WEBP";
}

async function download(name: string): Promise<Uint8Array | null> {
  for (const source of SOURCES) {
    try {
      const response = await fetch(`${source}/${name}`, { signal: AbortSignal.timeout(20_000) });
      const content = new Uint8Array(await response.arrayBuffer());
      if (response.ok && isWebp(content)) return content;
    } catch {
      // Sem resposta: tenta o próximo lugar
    }
  }
  return null;
}

// Devolve o nome das que faltaram. As que já estão na pasta não são baixadas de novo
export async function downloadLicensedPhotos(directory: string): Promise<string[]> {
  const results = await Promise.all(
    LICENSED_FILES.map(async (name) => {
      const file = path.join(directory, name);
      if (await exists(file)) return null;
      const content = await download(name);
      if (!content) return name;
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, content);
      return null;
    }),
  );
  return results.filter((name) => name !== null);
}

if (import.meta.main) {
  const missing = await downloadLicensedPhotos(
    path.join(import.meta.dirname, "../public/agency/licensed"),
  );
  if (missing.length > 0) {
    console.warn(`Fotos que não baixaram: ${missing.join(", ")}`);
    // Na Vercel, parar aqui mantém no ar a versão anterior, que tem todas as fotos.
    // No computador e no CI o site funciona: no lugar da foto aparece um desenho
    if (process.env.VERCEL) process.exitCode = 1;
  }
}
