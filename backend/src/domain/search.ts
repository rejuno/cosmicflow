// O texto da busca, do mesmo jeito que o banco guarda em users.search_text:
// sem acento, sem maiúscula e, se for um telefone, só com os números
export function normalizeSearch(text: string): string {
  const plain = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  return /^[\d\s()+.-]+$/.test(plain) ? plain.replace(/\D/g, "") : plain;
}
