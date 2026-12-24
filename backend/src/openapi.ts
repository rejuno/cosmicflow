/*
 * A DOCUMENTAÇÃO DA API, no formato OpenAPI
 * Sai dos mesmos esquemas que conferem os pedidos: mudou a regra, mudou a documentação.
 */
import { z } from "zod";
import { nightList, nightsQuery, tourList, tourSchema } from "./schemas/catalog.ts";
import { errorBody, slug } from "./schemas/common.ts";
import { skyScoreParams, skyScoreResult } from "./schemas/skyScore.ts";

function toSchema(schema: z.ZodType, io: "input" | "output" = "output") {
  const json = z.toJSONSchema(schema, {
    io,
    // "format": "date" já diz tudo; a expressão regular gigante só atrapalha a leitura
    override: ({ jsonSchema }) => {
      if (jsonSchema.format) delete jsonSchema.pattern;
    },
  });
  delete json.$schema; // só faz sentido em um arquivo solto
  return json;
}

function queryParameters(schema: z.ZodType) {
  const { properties = {}, required = [] } = toSchema(schema, "input");
  return Object.entries(properties).map(([name, property]) => ({
    name,
    in: "query",
    required: required.includes(name),
    schema: property,
  }));
}

const ok = (description: string, schema: z.ZodType) => ({
  description,
  content: { "application/json": { schema: toSchema(schema) } },
});

const error = (description: string) => ({
  description,
  content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
});

const TOO_MANY = { 429: error("Muitos pedidos: o limite é de 60 por minuto") };
const INTERNAL = { 500: error("Erro interno no servidor") };

export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "Trilha Celeste",
    version: "1.0.0",
    description:
      "Passeios para ver estrelas, com a nota do céu de cada noite. A agência é fictícia, e os dados são de exemplo.",
  },
  servers: [{ url: "https://cosmicflow.onrender.com" }, { url: "http://localhost:3000" }],
  paths: {
    "/v1/tours": {
      get: {
        operationId: "listTours",
        summary: "Todos os passeios",
        responses: {
          200: ok("Os passeios, em ordem alfabética", tourList),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/tours/{slug}": {
      get: {
        operationId: "getTour",
        summary: "Um passeio",
        parameters: [
          {
            name: "slug",
            in: "path",
            required: true,
            description: "O nome do passeio no endereço, como observacao",
            schema: toSchema(slug),
          },
        ],
        responses: {
          200: ok("O passeio", tourSchema),
          404: error("Passeio não encontrado"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/nights": {
      get: {
        operationId: "listNights",
        summary: "As próximas noites, com a nota do céu",
        description:
          "Mostra só as noites abertas que ainda não começaram. Se a previsão do tempo falhar, a lista sai do mesmo jeito, sem a nota.",
        parameters: queryParameters(nightsQuery),
        responses: {
          200: ok("As noites, da mais próxima para a mais distante", nightList),
          400: error("Algum parâmetro está errado"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/sky-score": {
      get: {
        operationId: "getSkyScore",
        summary: "A nota do céu de um lugar qualquer",
        parameters: queryParameters(skyScoreParams),
        responses: {
          200: ok("A nota, ou o motivo de não haver uma", skyScoreResult),
          400: error("Algum parâmetro está errado"),
          ...TOO_MANY,
          ...INTERNAL,
          502: error("A previsão do tempo não respondeu"),
        },
      },
    },
  },
  components: { schemas: { Error: toSchema(errorBody) } },
};
