/*
 * CLIENTE DA NASA (APOD)
 * Só sabe falar com a API da NASA: não tem cache nem regra de negócio.
 */
import fetch from "node-fetch";
import { ONE_DAY } from "./time.js";

export const FIRST_APOD = "1995-06-16"; // primeiro APOD da história

// Data no fuso da NASA (horário de Nova York), no formato AAAA-MM-DD
export function nasaDate(daysAgo = 0) {
  const d = new Date(Date.now() - daysAgo * ONE_DAY);
  return d.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
}

// Formato AAAA-MM-DD, data que existe no calendário e entre o primeiro APOD e hoje
export function isValidApodDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;

  // O JavaScript "conserta" datas impossíveis (2024-02-30 vira 2024-03-01)
  // e recusa outras (mês 13). A data só existe se voltar igual.
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    return false;
  }

  return date >= FIRST_APOD && date <= nasaDate(0);
}

// A NASA passou a devolver, para várias datas, um texto genérico do science.nasa.gov
// em vez do APOD real. Esse texto sempre começa com esta frase.
const NASA_PLACEHOLDER = "Discover the cosmos!";

// Resposta sem explicação ou com o texto genérico não serve
function isInvalidApod(json) {
  return !json.explanation || json.explanation.trim().startsWith(NASA_PLACEHOLDER);
}

// Busca o APOD de uma data. Devolve os dados ou null se falhar
export async function fetchApod(date) {
  const response = await fetch(
    `https://api.nasa.gov/planetary/apod?api_key=${process.env.NASA_API_KEY}&date=${date}`
  );
  if (!response.ok) {
    console.error(`NASA respondeu ${response.status} para ${date}`);
    return null;
  }

  const json = await response.json();
  if (isInvalidApod(json)) {
    console.error(`NASA devolveu conteúdo genérico para ${date}`);
    return null;
  }
  return json;
}
