import "dotenv/config";
import app from "./app.ts";
import { mailpitSender } from "./lib/mailpit.ts";
import { startCourier } from "./services/courier.ts";

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🌌 Backend rodando em http://localhost:${PORT}`);
  // Sem o Mailpit, como no site no ar, as mensagens ficam simuladas: só aparecem na conta da pessoa.
  // No arranque, sai o que uma queda do servidor deixou para trás
  const { DATABASE_URL, MAILPIT_URL } = process.env;
  if (DATABASE_URL) startCourier(MAILPIT_URL ? mailpitSender(MAILPIT_URL) : null);
});
