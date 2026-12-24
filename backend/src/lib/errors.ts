// Em JavaScript dá para lançar qualquer coisa, não só Error: aqui sai sempre um texto
export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
