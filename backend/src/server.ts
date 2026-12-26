import "dotenv/config";
import app from "./app.ts";
import { startCourier } from "./services/courier.ts";

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🌌 Backend rodando em http://localhost:${PORT}`);
  // Ainda sem serviço de e-mail: as mensagens ficam guardadas como simuladas.
  // No arranque, sai o que uma queda do servidor deixou para trás
  if (process.env.DATABASE_URL) startCourier(null);
});
