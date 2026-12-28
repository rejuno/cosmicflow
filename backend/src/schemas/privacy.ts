/* OS DADOS DE QUEM ENTROU: ver, corrigir e apagar */
import { z } from "zod";
import { birthDate, fullName, passwordBody, phone, text } from "./account.ts";

// null: a pessoa deixou em branco, ou retirou o que tinha escrito
export const profileBody = z
  .object({
    name: fullName,
    phone,
    birthDate: birthDate.nullable(),
    city: text(120).nullable(),
    emergencyContactName: text(120).min(1, "Escreva o nome do contato").nullable(),
    emergencyContactPhone: phone.nullable(),
    notifyByEmail: z.boolean({ error: "Escolha sim ou não" }),
    notifyByWhatsapp: z.boolean({ error: "Escolha sim ou não" }),
  })
  .refine((body) => body.emergencyContactName || !body.emergencyContactPhone, {
    path: ["emergencyContactName"],
    error: "Escreva o nome do contato",
  })
  .refine((body) => body.emergencyContactPhone || !body.emergencyContactName, {
    path: ["emergencyContactPhone"],
    error: "Escreva o telefone com DDD",
  });
export type ProfileBody = z.infer<typeof profileBody>;

export const profile = z.object({
  name: z.string(),
  email: z.string().describe("É com ele que a pessoa entra, e não muda por aqui"),
  phone: z.string().nullable(),
  birthDate: z.iso.date().nullable(),
  city: z.string().nullable(),
  emergencyContactName: z.string().nullable(),
  emergencyContactPhone: z.string().nullable(),
  notifyByEmail: z.boolean(),
  notifyByWhatsapp: z.boolean(),
});
export type Profile = z.infer<typeof profile>;

export const eraseBody = passwordBody;
