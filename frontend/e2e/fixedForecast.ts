/*
 * PREVISÃO FIXA para o robô: céu quase sem nuvens, hora a hora, por 10 dias.
 * As sextas são nubladas (de sexta ao meio-dia até sábado ao meio-dia): sempre há uma na semana.
 * Entra antes do servidor (node --import). Sem ela, o teste dependeria do tempo de hoje e
 * incomodaria um serviço gratuito a cada Pull Request.
 */
const HOUR = 60 * 60 * 1000;
const realFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  const { hostname } = new URL(input instanceof Request ? input.url : input);
  if (hostname === "localhost") return realFetch(input, init);
  if (hostname !== "api.met.no") throw new Error(`O robô não acessa ${hostname}`);

  const now = Date.now();
  const timeseries = Array.from({ length: 240 }, (_, hour) => {
    const time = new Date(now + hour * HOUR);
    const friday = new Date(time.getTime() - 15 * HOUR).getUTCDay() === 5; // meio-dia em Brasília
    return {
      time: time.toISOString(),
      data: { instant: { details: { cloud_area_fraction: friday ? 97 : 8 } } },
    };
  });
  return Response.json({ properties: { timeseries } });
};
