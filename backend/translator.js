/*
 * ADAPTER DE TRADUÇÃO
 * O resto do backend só conhece translate(text, lang).
 * Para trocar de provedor (ex.: DeepL), basta mudar este arquivo.
 * Provedor atual: endpoint NÃO oficial do Google (pode parar sem aviso).
 */

export const SUPPORTED_LANGUAGES = ["pt", "es", "ja"];

// Traduz de inglês para lang. Devolve o texto traduzido ou null se falhar.
export async function translate(text, lang) {
  try {
    const url =
      "https://translate.googleapis.com/translate_a/single" +
      `?client=gtx&sl=en&tl=${lang}&dt=t&q=${encodeURIComponent(text)}`;

    const response = await fetch(url);
    if (!response.ok) return null;

    const json = await response.json();
    // O Google devolve o texto em pedaços: [[["Olá", "Hello"], ...]]
    const translated = json?.[0]?.map((part) => part[0]).join("");
    return translated || null;
  } catch (err) {
    console.error("Tradução falhou:", err.message);
    return null;
  }
}