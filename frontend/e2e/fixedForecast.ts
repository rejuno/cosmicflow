/*
 * PREVISÃO FIXA para o robô: céu quase sem nuvens, hora a hora, por 10 dias.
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
  const timeseries = Array.from({ length: 240 }, (_, hour) => ({
    time: new Date(now + hour * HOUR).toISOString(),
    data: { instant: { details: { cloud_area_fraction: 8 } } },
  }));
  return Response.json({ properties: { timeseries } });
};
