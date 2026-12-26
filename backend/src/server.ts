import "dotenv/config";
import app from "./app.ts";
import { mailpitSender } from "./lib/mailpit.ts";
import { startCourier } from "./services/courier.ts";
import { log } from "./lib/log.ts";

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  log.info(`🌌 Backend rodando em http://localhost:${PORT}`);
  // Sem o Mailpit, como no site no ar, as mensagens ficam simuladas: só aparecem na conta da pessoa.
  // No arranque, sai o que uma queda do servidor deixou para trás
  const { DATABASE_URL, MAILPIT_URL } = process.env;
  if (DATABASE_URL) startCourier(MAILPIT_URL ? mailpitSender(MAILPIT_URL) : null);
});
