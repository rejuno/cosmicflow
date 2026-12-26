/*
 * CORS: QUAIS SITES (NO NAVEGADOR) PODEM LER AS RESPOSTAS DA API
 * Não bloqueia curl nem scripts; quem segura abuso é o limite de pedidos.
 */
import cors from "cors";
import { REQUEST_NUMBER } from "./requestNumber.ts";

// Previews da Vercel deste projeto: cosmicflow-<código>-es4a4s-projects.vercel.app
// Presa ao usuário da Vercel (es4a4s-projects): ninguém mais cria um endereço assim.
const VERCEL_PREVIEW = /^https:\/\/cosmicflow-[a-z0-9-]+-es4a4s-projects\.vercel\.app$/;

// Lista vinda da variável ALLOWED_ORIGINS, separada por vírgula
function allowedOrigins(): string[] {
  return (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function isAllowedOrigin(origin: string): boolean {
  return allowedOrigins().includes(origin) || VERCEL_PREVIEW.test(origin);
}

export const corsMiddleware = cors({
  // Sem origin = não veio de um navegador (curl, Render, testes): o CORS não se aplica
  origin: (origin, callback) => callback(null, !origin || isAllowedOrigin(origin)),
  // Sem isto, o navegador esconde do site o número do pedido
  exposedHeaders: [REQUEST_NUMBER],
});
