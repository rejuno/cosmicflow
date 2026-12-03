/*
 * MONTA O EXPRESS: middlewares + rotas. Não liga o servidor (isso é o server.js),
 * para os testes poderem importar o app sem abrir uma porta.
 */
import express from "express";
import helmet from "helmet";
import cors from "cors";
import healthRouter from "./routes/health.js";
import apodRouter from "./routes/apod.js";
import moonRouter from "./routes/moon.js";
import astronautRouter from "./routes/astronaut.js";
import skyRouter from "./routes/sky.js";
import { notFound, errorHandler } from "./middlewares/errors.js";

const app = express();
// Cabeçalhos de segurança em toda resposta (e esconde o "X-Powered-By: Express")
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use("/health", healthRouter);
app.use("/api/apod", apodRouter);
app.use("/api/moon", moonRouter);
app.use("/api/astronaut", astronautRouter);
app.use("/api/sky", skyRouter);
app.use(notFound);
app.use(errorHandler);

export default app;
