import { z } from "zod";
import { ageOn, agencyToday } from "../domain/agencyDay.ts";
import { isoDate } from "./common.ts";

const MIN_AGE = 18;

export const text = (max: number) =>
  z.string({ error: "Preencha este campo" }).trim().max(max, `Use no máximo ${max} letras`);

const email = z
  .string({ error: "Escreva o e-mail" })
  .trim()
  .toLowerCase()
  .max(254, "O e-mail é longo demais")
  .pipe(z.email({ error: "Escreva um e-mail com @, como nome@exemplo.com" }));

const isPhone = (value: string) => /^\d{10,11}$/.test(value.replace(/\D/g, ""));
export const phone = text(20).refine(isPhone, "Escreva o telefone com DDD");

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

const currentPassword = signInBody.shape.password;

// 6 números do aplicativo, ou um código reserva: abcde-FGHIJ
const code = z
  .string({ error: "Escreva o código" })
  .transform((value) => value.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^(\d{6}|[A-Za-z0-9]{10})$/, "O código tem 6 números"))
  .transform((value) => (value.length === 10 ? `${value.slice(0, 5)}-${value.slice(5)}` : value));

export const passwordBody = z.object({ password: currentPassword });
export const codeBody = z.object({ code });
export const removeTwoFactorBody = z.object({ password: currentPassword, code });

export const emailBody = z.object({ email });

// O código que chega no link do e-mail
const linkCode = z
  .string({ error: "Abra o link que chegou no seu e-mail" })
  .regex(/^[\w-]{32}$/, "Este link está incompleto. Abra de novo o que chegou no seu e-mail");
export const linkBody = z.object({ code: linkCode });
export const newPasswordBody = z.object({ code: linkCode, password: newPassword });

export const emailRequest = z.object({
  canSend: z.boolean().describe("false: este site ainda não envia e-mails, e nada foi pedido"),
});

export const role = z.enum(["customer", "guide", "owner"]);

export const demoBody = z.object({
  role: z.enum(["customer", "guide", "owner"], { error: "Escolha cliente, guia ou dona" }),
});

export const me = z.object({
  user: z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.string(),
    role,
    emailConfirmed: z.boolean().describe("A pessoa abriu o link que chegou no e-mail"),
    twoFactor: z.boolean().describe("O código do celular está ativo"),
    demoUntil: z.iso
      .datetime()
      .nullable()
      .describe("Quando a cópia de demonstração se apaga. null em uma conta de verdade"),
  }),
});

// Senha certa em uma conta com o código ativo: ainda não entrou
export const signInResult = z.union([me, z.object({ needsCode: z.literal(true) })]);

export const twoFactorSetup = z.object({
  uri: z.string().describe("O que vai dentro do QR Code"),
  backupCodes: z.array(z.string()).describe("Cada um vale uma vez, para quem ficar sem o celular"),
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
export type RemoveTwoFactorBody = z.infer<typeof removeTwoFactorBody>;
export type NewPasswordBody = z.infer<typeof newPasswordBody>;
export type DemoBody = z.infer<typeof demoBody>;
export type SignInResult = z.infer<typeof signInResult>;
export type TwoFactorSetup = z.infer<typeof twoFactorSetup>;
export type Me = z.infer<typeof me>["user"];
