/*
 * SERVIÇO DO CÉU LOCAL
 * Hoje só repassa para o cliente da AstronomyAPI. Existe para a rota não falar
 * direto com o lib/ e para ser o lugar de um cache do mapa, se um dia for preciso.
 */
import { fetchStarChart } from "../lib/astronomyApi.js";

// Mapa estelar do céu acima de (lat, lon). Devolve { imageUrl } ou null se falhar
export function getSkyChart(lat, lon) {
  return fetchStarChart(lat, lon);
}
