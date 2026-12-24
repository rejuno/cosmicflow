/*
 * SERVIÇO DO CÉU LOCAL
 * Hoje só repassa para o cliente da AstronomyAPI. Existe para a rota não falar
 * direto com o lib/ e para ser o lugar de um cache do mapa, se um dia for preciso.
 */
import { fetchStarChart, type StarChart } from "../lib/astronomyApi.ts";

// Mapa estelar do céu acima de (lat, lon). Devolve { imageUrl } ou null se falhar
export function getSkyChart(lat: number, lon: number): Promise<StarChart | null> {
  return fetchStarChart(lat, lon);
}
