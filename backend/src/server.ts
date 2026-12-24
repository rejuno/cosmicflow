import "dotenv/config";
import app from "./app.ts";

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🌌 Backend rodando em http://localhost:${PORT}`);
});
