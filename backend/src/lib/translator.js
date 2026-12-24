/*
 * ADAPTER DE TRADUÇÃO
 * O resto do backend só conhece translate(text, lang).
 * Para trocar de provedor, basta mudar este arquivo.
 * Provedor atual: Google Apps Script (LanguageApp), publicado como App da Web.
 */

export const SUPPORTED_LANGUAGES = ["pt", "es", "ja"];

// Traduz de inglês para lang. Devolve o texto traduzido ou null se falhar.
export async function translate(text, lang) {
  const url = process.env.TRANSLATE_SCRIPT_URL;
  if (!url) {
    console.error("Tradução: TRANSLATE_SCRIPT_URL não configurada");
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
      console.error(`Tradução: script respondeu ${response.status}`);
      return null;
    }

    const json = await response.json();
    if (json.error) {
      console.error("Tradução: erro no script:", json.error);
      return null;
    }
    return json.translated || null;
  } catch (err) {
    console.error("Tradução falhou:", err.message);
    return null;
  }
}
