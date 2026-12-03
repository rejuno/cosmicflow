/*
 * BACKEND DE MENTIRA (MSW) para os testes.
 * Intercepta as chamadas de rede do front e responde o que cada teste mandar.
 * Nenhum servidor precisa estar ligado e nada sai para a internet.
 */
import { setupServer } from "msw/node";

// Mesmo endereço que o vite.config.ts coloca em VITE_BACKEND_URL durante os testes
export const API = "http://api.test";

// Começa sem respostas: cada teste diz o que o "backend" responde com server.use(...)
export const server = setupServer();
