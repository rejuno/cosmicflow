import { z } from "zod";
import { ageOn, agencyToday } from "../domain/agencyDay.ts";
import { isoDate } from "./common.ts";

const MIN_AGE = 18;

const text = (max: number) =>
  z.string({ error: "Preencha este campo" }).trim().max(max, `Use no máximo ${max} letras`);

const email = z
  .string({ error: "Escreva o e-mail" })
  .trim()
  .toLowerCase()
  .max(254, "O e-mail é longo demais")
  .pipe(z.email({ error: "Escreva um e-mail com @, como nome@exemplo.com" }));

const isPhone = (value: string) => /^\d{10,11}$/.test(value.replace(/\D/g, ""));
const phone = text(20).refine(isPhone, "Escreva o telefone com DDD");

const birthDate = isoDate.refine((date) => {
  const age = ageOn(date, agencyToday(new Date()));
  return age >= MIN_AGE && age <= 120;
}, `A conta precisa ser de alguém com ${MIN_AGE} anos ou mais`);

const newPassword = z
  .string({ error: "Crie uma senha" })
  .min(8, "Use 8 caracteres ou mais")
  .max(128, "Use no máximo 128 caracteres")
  .regex(/\p{L}/u, "Use pelo menos uma letra")
  .regex(/\d/, "Use pelo menos um número");

// O papel não está aqui de propósito: quem se cadastra é sempre cliente
export const signUpBody = z
  .object({
    name: text(120).refine((name) => /\S\s+\S/.test(name), "Escreva nome e sobrenome"),
    birthDate,
    phone,
    city: text(120).optional(),
    email,
    password: newPassword,
    emergencyContactName: text(120).min(1, "Escreva o nome do contato").optional(),
    emergencyContactPhone: phone.optional(),
    notifyByEmail: z.boolean({ error: "Escolha sim ou não" }).default(true),
    notifyByWhatsapp: z.boolean({ error: "Escolha sim ou não" }).default(false),
    acceptedTerms: z.literal(true, {
      error: "Para criar a conta, é preciso aceitar as regras",
    }),
  })
  // when: confere mesmo com outro campo errado, para todos os erros saírem juntos
  .refine((body) => body.emergencyContactName || !body.emergencyContactPhone, {
    path: ["emergencyContactName"],
    error: "Escreva o nome do contato",
    when: ({ value }) => typeof value === "object",
  })
  .refine((body) => body.emergencyContactPhone || !body.emergencyContactName, {
    path: ["emergencyContactPhone"],
    error: "Escreva o telefone com DDD",
    when: ({ value }) => typeof value === "object",
  });

export const signInBody = z.object({
  email,
  // Aqui não dizemos as regras da senha: basta ela não ser vazia
  password: z
    .string({ error: "Escreva a senha" })
    .min(1, "Escreva a senha")
    .max(128, "A senha é longa demais"),
});

export const role = z.enum(["customer", "guide", "owner"]);

export const me = z.object({
  user: z.object({ id: z.uuid(), name: z.string(), email: z.string(), role }),
});

export const team = z.object({
  data: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      email: z.string(),
      phone: z.string().nullable(),
      role,
      active: z.boolean(),
    }),
  ),
});

export type SignUpBody = z.infer<typeof signUpBody>;
export type SignInBody = z.infer<typeof signInBody>;
export type Me = z.infer<typeof me>["user"];
