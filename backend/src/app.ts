/*
 * MONTA O EXPRESS: middlewares + rotas. Não liga o servidor (isso é o server.ts),
 * para os testes poderem importar o app sem abrir uma porta.
 */
import express from "express";
import helmet from "helmet";
import deskRouter from "./routes/desk.ts";
import financeRouter from "./routes/finance.ts";
import healthRouter from "./routes/health.ts";
import apodRouter from "./routes/apod.ts";
import moonRouter from "./routes/moon.ts";
import astronautRouter from "./routes/astronaut.ts";
import skyRouter from "./routes/sky.ts";
import skyScoreRouter from "./routes/skyScore.ts";
import teamRouter from "./routes/team.ts";
import toursRouter from "./routes/tours.ts";
import nightsRouter from "./routes/nights.ts";
import openapiRouter from "./routes/openapi.ts";
import accountRouter from "./routes/account.ts";
import bookingsRouter from "./routes/bookings.ts";
import agendaRouter from "./routes/agenda.ts";
import guideRouter from "./routes/guide.ts";
import privacyRouter from "./routes/privacy.ts";
import rescheduleRouter from "./routes/reschedule.ts";
import jobsRouter from "./routes/jobs.ts";
import watchesRouter from "./routes/watches.ts";
import messagesRouter from "./routes/messages.ts";
import twoFactorRouter from "./routes/twoFactor.ts";
import { accountLimits } from "./middlewares/accountLimits.ts";
import { neverStore, onlyFromOurSite } from "./middlewares/auth.ts";
import { notFound, errorHandler } from "./middlewares/errors.ts";
import { corsMiddleware } from "./middlewares/cors.ts";
import { createApiLimiter } from "./middlewares/rateLimit.ts";
import { requestNumber } from "./middlewares/requestNumber.ts";

const app = express();
// O Render fica atrás de um proxy: sem isto, todo visitante pareceria ter o mesmo IP
app.set("trust proxy", 1);
// Antes de todos: até um pedido recusado logo na entrada tem número
app.use(requestNumber);
// Cabeçalhos de segurança em toda resposta (e esconde o "X-Powered-By: Express")
app.use(helmet());
// Só o nosso site (e os previews) lê as respostas no navegador
app.use(corsMiddleware);
app.use(express.json());

app.use("/health", healthRouter);
// As rotas de conta têm limites próprios: elas chegam pelo endereço do site (decisão 0010)
app.use(
  [
    "/v1/auth",
    "/v1/me",
    "/v1/team",
    "/v1/activities",
    "/v1/agenda",
    "/v1/guide",
    "/v1/bookings",
    "/v1/messages",
    "/v1/reschedule",
    "/v1/watches",
  ],
  ...accountLimits,
  onlyFromOurSite,
  neverStore,
);
app.use(
  ["/api", "/v1/sky-score", "/v1/tours", "/v1/nights", "/v1/openapi.json"],
  createApiLimiter(),
);
// O robô chega direto aqui, duas vezes por dia. Quem tenta adivinhar o segredo para no limite
app.use("/v1/jobs", createApiLimiter(10), neverStore, jobsRouter);
app.use("/api/apod", apodRouter);
app.use("/api/moon", moonRouter);
app.use("/api/astronaut", astronautRouter);
app.use("/api/sky", skyRouter);
app.use("/v1/sky-score", skyScoreRouter);
app.use("/v1/tours", toursRouter);
app.use("/v1/nights", nightsRouter);
app.use("/v1/openapi.json", openapiRouter);
app.use("/v1", accountRouter);
app.use("/v1/me", privacyRouter);
app.use("/v1", teamRouter);
app.use("/v1/agenda/finance", financeRouter);
app.use("/v1/agenda", deskRouter);
app.use("/v1/agenda", agendaRouter);
app.use("/v1/guide", guideRouter);
app.use("/v1/bookings", bookingsRouter);
app.use("/v1/reschedule", rescheduleRouter);
app.use("/v1/messages", messagesRouter);
app.use("/v1/watches", watchesRouter);
app.use("/v1/auth/two-factor", twoFactorRouter);
app.use(notFound);
app.use(errorHandler);

export default app;
