import { z } from "zod";

// AAAA-MM-DD que existe no calendário: 2026-02-30 é recusado
export const isoDate = z.iso.date({ error: "A data deve existir e estar no formato AAAA-MM-DD" });

// O "apelido" de um passeio no endereço, como "observacao"
export const slug = z
  .string({ error: "O passeio deve ser um texto" })
  .max(60, "O nome do passeio é longo demais")
  .regex(/^[a-z0-9-]+$/, "Use só letras minúsculas, números e hífen");

// Toda resposta de erro tem este formato
export const errorBody = z.object({
  error: z.string(),
  details: z.record(z.string(), z.string()).optional().describe("O problema de cada campo"),
});
