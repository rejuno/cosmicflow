// Gera data/astronauts.json (a lista reserva). Rode com: npm run update:astronauts
import { mkdir, writeFile } from "node:fs/promises";
import { fetchWomenAstronauts } from "../astronauts.js";

const list = await fetchWomenAstronauts();

const dataDir = new URL("../data/", import.meta.url);
await mkdir(dataDir, { recursive: true });
await writeFile(new URL("astronauts.json", dataDir), JSON.stringify(list, null, 2) + "\n");

console.log(`✅ ${list.length} astronautas salvas em data/astronauts.json`);