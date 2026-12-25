// Em JavaScript dá para lançar qualquer coisa, não só Error: aqui sai sempre um texto
export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

// Um erro com resposta certa para quem pediu: o status, a mensagem e o problema de cada campo
export class HttpError extends Error {
  readonly status: number;
  readonly details: Record<string, string> | undefined;

  constructor(status: number, message: string, details?: Record<string, string>) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}
