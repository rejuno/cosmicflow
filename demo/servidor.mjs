// Servidor local, sem dependências: npm start
// Usa os mesmos cabeçalhos de segurança do vercel.json, para o teste daqui valer para o site no ar.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("./site/", import.meta.url));
const PORTA = Number(process.env.PORT) || 4321;
const CABECALHOS = JSON.parse(fs.readFileSync(new URL("./vercel.json", import.meta.url), "utf8")).headers[0].headers;
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".mp4": "video/mp4" };

http.createServer((req, res) => {
  for (const c of CABECALHOS) res.setHeader(c.key, c.value);
  let arquivo;
  try { arquivo = path.join(RAIZ, decodeURIComponent(new URL(req.url, "http://localhost").pathname)); } catch { res.writeHead(400); return res.end(); }
  if (arquivo === RAIZ) arquivo = path.join(RAIZ, "index.html");
  // Nada fora da pasta "site" pode ser lido.
  if (!arquivo.startsWith(RAIZ) || !fs.statSync(arquivo, { throwIfNoEntry: false })?.isFile()) { res.writeHead(404); return res.end("Não encontrado"); }

  const tamanho = fs.statSync(arquivo).size;
  res.setHeader("Content-Type", TIPOS[path.extname(arquivo)] || "application/octet-stream");
  res.setHeader("Accept-Ranges", "bytes");
  const faixa = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ""); // os vídeos pedem pedaços do arquivo
  if (faixa && Number(faixa[1]) < tamanho) {
    const de = Number(faixa[1]), ate = Math.min(faixa[2] ? Number(faixa[2]) : tamanho - 1, tamanho - 1);
    res.writeHead(206, { "Content-Range": `bytes ${de}-${ate}/${tamanho}`, "Content-Length": Math.max(0, ate - de + 1) });
    return fs.createReadStream(arquivo, { start: de, end: Math.max(de, ate) }).pipe(res);
  }
  res.writeHead(200, { "Content-Length": tamanho });
  fs.createReadStream(arquivo).pipe(res);
}).listen(PORTA, "127.0.0.1", () => console.log(`Trilha Celeste em http://localhost:${PORTA}  (Ctrl + C para parar)`));
