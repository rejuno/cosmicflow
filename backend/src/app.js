/*
 * MONTA O EXPRESS: middlewares + rotas. Não liga o servidor (isso é o server.js),
 * para os testes poderem importar o app sem abrir uma porta.
 */
import express from "express";
import helmet from "helmet";
import healthRouter from "./routes/health.js";
import apodRouter from "./routes/apod.js";
import moonRouter from "./routes/moon.js";
import astronautRouter from "./routes/astronaut.js";
import skyRouter from "./routes/sky.js";
import skyScoreRouter from "./routes/skyScore.js";
import { notFound, errorHandler } from "./middlewares/errors.js";
import { corsMiddleware } from "./middlewares/cors.js";
import { createApiLimiter } from "./middlewares/rateLimit.js";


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
app.use(notFound);
app.use(errorHandler);

export default app;
