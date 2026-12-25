/*
 * CONFERÊNCIA DO CADASTRO, etapa por etapa, para a pessoa saber do erro antes de enviar.
 * É só conforto: o servidor confere tudo de novo (backend/src/schemas/account.ts).
 */
import type { SignUpData } from "../services/types";

export type Field =
  Exclude<keyof SignUpData, "notifyByEmail" | "notifyByWhatsapp"> | "repeatPassword";
export type Fields = Partial<Record<Field, string>>;

// Os campos de cada etapa, na ordem em que aparecem
export const STEPS: { title: string; fields: Field[] }[] = [
  { title: "Seus dados", fields: ["name", "birthDate", "phone", "city"] },
  { title: "Acesso", fields: ["email", "password", "repeatPassword"] },
  {
    title: "Segurança",
    fields: ["emergencyContactName", "emergencyContactPhone", "acceptedTerms"],
  },
];

export const PASSWORD_RULES: { text: string; ok: (password: string) => boolean }[] = [
  { text: "8 caracteres ou mais", ok: (password) => password.length >= 8 },
  { text: "Uma letra", ok: (password) => /\p{L}/u.test(password) },
  { text: "Um número", ok: (password) => /\d/.test(password) },
];

const digits = (text = "") => text.replace(/\D/g, "");
const isPhone = (text?: string) => [10, 11].includes(digits(text).length);

// "61999990000" → "(61) 99999-0000", enquanto a pessoa digita
export function formatPhone(text: string): string {
  const all = digits(text).slice(0, 11);
  const split = all.length > 10 ? 7 : 6;
  if (all.length < 3) return all;
  const end = all.length > split ? `-${all.slice(split)}` : "";
  return `(${all.slice(0, 2)}) ${all.slice(2, split)}${end}`;
}

export function ageOn(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

// today: AAAA-MM-DD. Devolve só os campos com erro
export function checkSignUp(values: Fields, today: string): Fields {
  const { name = "", birthDate = "", email = "", password = "", repeatPassword } = values;
  const contactName = values.emergencyContactName?.trim();
  const contactPhone = values.emergencyContactPhone?.trim();
  const age = birthDate ? ageOn(birthDate, today) : NaN;
  const errors: Fields = {};

  if (!/\S\s+\S/.test(name.trim())) errors.name = "Escreva nome e sobrenome.";
  if (!(age >= 0 && age <= 120)) errors.birthDate = "Informe sua data de nascimento.";
  else if (age < 18) errors.birthDate = "A conta precisa ser de alguém com 18 anos ou mais.";
  if (!isPhone(values.phone)) errors.phone = "Escreva o WhatsApp com DDD.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = "Escreva um e-mail com @, como nome@exemplo.com.";
  }
  if (!PASSWORD_RULES.every(({ ok }) => ok(password))) {
    errors.password = "A senha ainda não cumpre os três itens abaixo.";
  }
  if (!password || repeatPassword !== password) {
    errors.repeatPassword = "As duas senhas precisam ser iguais.";
  }
  if (contactPhone && !contactName) errors.emergencyContactName = "Escreva o nome do contato.";
  if ((contactName || contactPhone) && !isPhone(contactPhone)) {
    errors.emergencyContactPhone = "Escreva o telefone com DDD.";
  }
  if (!values.acceptedTerms) {
    errors.acceptedTerms = "Para criar a conta, é preciso aceitar as regras.";
  }
  return errors;
}

// A primeira etapa que tem erro, contando a partir de 0. -1: nenhuma
export const firstStepWithError = (errors: Fields) =>
  STEPS.findIndex(({ fields }) => fields.some((field) => errors[field]));
