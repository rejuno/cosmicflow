/*
 * CLIENTE DA OPEN-METEO (previsão do tempo, grátis e sem chave)
 * Só busca as nuvens hora a hora; quem decide o que fazer com elas é o serviço.
 */
const FORECAST_API = "https://api.open-meteo.com/v1/forecast";
const TIMEOUT_MS = 15000;

// Nuvens (%) hora a hora nos próximos 8 dias (hoje + 7 noites).
// Devolve [{ time, cloudCover }] com time em milissegundos (UTC), ou null se falhar.
export async function fetchCloudCover(lat, lon) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    hourly: "cloud_cover",
    timeformat: "unixtime", // horário como número: sem confusão de fuso horário
    forecast_days: "8",
  });

  try {
    const response = await fetch(`${FORECAST_API}?${params}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`Open-Meteo respondeu ${response.status}`);
      return null;
    }

    const { hourly } = await response.json();
    return hourly.time.map((seconds, i) => ({
      time: seconds * 1000,
      cloudCover: hourly.cloud_cover[i],
    }));
  } catch (err) {
    console.error(`Falha ao buscar a previsão na Open-Meteo: ${err.message}`);
    return null;
  }
}