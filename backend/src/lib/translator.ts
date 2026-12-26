/*
 * ADAPTER DE TRADUÇÃO
 * O resto do backend só conhece translate(text, lang).
 * Para trocar de provedor, basta mudar este arquivo.
 * Provedor atual: Google Apps Script (LanguageApp), publicado como App da Web.
 */

import { errorMessage } from "./errors.ts";
import { log } from "./log.ts";

export const SUPPORTED_LANGUAGES = ["pt", "es", "ja"];

// Traduz de inglês para lang. Devolve o texto traduzido ou null se falhar.
export async function translate(text: string, lang: string): Promise<string | null> {
  const url = process.env.TRANSLATE_SCRIPT_URL;
  if (!url) {
    log.error("Tradução: TRANSLATE_SCRIPT_URL não configurada");
    return null;
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      log.error(`Tradução: script respondeu ${response.status}`);
      return null;
    }

    const json = (await response.json()) as { translated?: string; error?: unknown };
    if (json.error) {
      log.error("Tradução: erro no script:", json.error);
      return null;
    }
    return json.translated || null;
  } catch (err) {
    log.error("Tradução falhou:", errorMessage(err));
    return null;
  }
}
