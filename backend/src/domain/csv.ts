/*
 * A PLANILHA. Regra pura.
 * Ponto e vírgula e a marca do início (BOM) fazem o Excel em português abrir com colunas e acentos.
 */
type Cell = string | number | null;

/*
 * Uma célula que começa com = + - @ vira fórmula na planilha. Um cliente que se cadastrasse como
 * =HYPERLINK(...) rodaria a fórmula dele no computador da dona. O apóstrofo na frente a torna texto
 */
const FORMULA = /^\s*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]|^[\t\r\n]/;

function toCell(value: Cell): string {
  if (typeof value === "number") return String(value);
  const text = value ?? "";
  const safe = FORMULA.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export const toCsv = (rows: Cell[][]) =>
  "\uFEFF" + rows.map((row) => row.map(toCell).join(";")).join("\r\n") + "\r\n";

// 36050 → "360,50", que a planilha em português lê como número
export const moneyCell = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");
