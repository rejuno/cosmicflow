/*
 * MONTA O EXPRESS: middlewares + rotas. Não liga o servidor (isso é o server.ts),
 * para os testes poderem importar o app sem abrir uma porta.
 */
import express from "express";
import helmet from "helmet";
import healthRouter from "./routes/health.ts";
import apodRouter from "./routes/apod.ts";
import moonRouter from "./routes/moon.ts";
import astronautRouter from "./routes/astronaut.ts";
import skyRouter from "./routes/sky.ts";
import skyScoreRouter from "./routes/skyScore.ts";
import toursRouter from "./routes/tours.ts";
import nightsRouter from "./routes/nights.ts";
import openapiRouter from "./routes/openapi.ts";
import { notFound, errorHandler } from "./middlewares/errors.ts";
import { corsMiddleware } from "./middlewares/cors.ts";
import { createApiLimiter } from "./middlewares/rateLimit.ts";

const app = express();
// O Render fica atrás de um proxy: sem isto, todo visitante pareceria ter o mesmo IP
app.set("trust proxy", 1);
// Cabeçalhos de segurança em toda resposta (e esconde o "X-Powered-By: Express")
app.use(helmet());
// Só o nosso site (e os previews) lê as respostas no navegador
app.use(corsMiddleware);
app.use(express.json());

app.use("/health", healthRouter);
app.use(["/api", "/v1"], createApiLimiter());
app.use("/api/apod", apodRouter);
app.use("/api/moon", moonRouter);
app.use("/api/astronaut", astronautRouter);
app.use("/api/sky", skyRouter);
app.use("/v1/sky-score", skyScoreRouter);
app.use("/v1/tours", toursRouter);
app.use("/v1/nights", nightsRouter);
app.use("/v1/openapi.json", openapiRouter);
app.use(notFound);
app.use(errorHandler);

export default app;
