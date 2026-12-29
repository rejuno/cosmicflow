/*
 * SERVIÇO DO VIGIA DO CÉU: confere as noites, avisa quem precisa e monta a tela da dona.
 * Não conhece o Express. A nota vem do servidor: ninguém consegue inventar uma no pedido.
 */
import { addDays, agencyToday } from "../domain/agencyDay.ts";
import { decisionFor } from "../domain/agenda.ts";
import { isBadSky, isLate } from "../domain/skyWatch.ts";
import { findAgenda } from "../lib/agenda.ts";
// eslint-disable-next-line no-restricted-imports -- apagar as cópias vencidas é de todas elas
import { getDb } from "../lib/db.ts";
import { HttpError } from "../lib/errors.ts";
import { FORECAST_DAYS } from "../lib/night.ts";
import {
  addWatch,
  findAlertPeople,
  findAlerts,
  findNightsToCheck,
  findOpenNight,
  findPlaces,
  findWatches,
  removeWatch,
  setAlertEmail,
  setAlertLimit,
  settleNight,
} from "../lib/skyWatch.ts";
import {
  clearOldDemos,
  MAIN_WORKSPACE,
  markSkyChecked,
  readSkySettings,
} from "../lib/workspaces.ts";
import type { DailyJob, SkyChecked, SkyOffice, WatchList } from "../schemas/skyWatch.ts";
import { toNight } from "./agenda.ts";
import { canSendEmail, wakeCourier } from "./courier.ts";
import { getNightSky } from "./nightSky.ts";
import { cleanOldData } from "./privacy.ts";
import { renewSampleNights } from "./sampleNights.ts";

const dateOf = (nightDate: Date) => nightDate.toISOString().slice(0, 10);

interface Where {
  nightDate: Date;
  tour: { place: { latitude: unknown; longitude: unknown } };
}
const skyOf = ({ nightDate, tour: { place } }: Where) =>
  getNightSky(Number(place.latitude), Number(place.longitude), dateOf(nightDate));

// Só saem de verdade os da cópia principal, e só se houver um serviço de e-mail
const emails = (workspaceId: string) => workspaceId === MAIN_WORKSPACE && canSendEmail();

/* A VERIFICAÇÃO */

export async function checkSky(workspaceId: string, now = new Date()): Promise<SkyChecked> {
  const { limit } = await readSkySettings(workspaceId);
  const nights = await findNightsToCheck(
    workspaceId,
    now,
    addDays(agencyToday(now), FORECAST_DAYS),
  );
  const result = { nights: 0, alerts: 0, improved: 0, unavailable: 0 };
  // A previsão vem antes das transações: nenhuma noite fica trancada esperando a internet
  const skies = await Promise.all(nights.map(skyOf));
  for (const [i, { id }] of nights.entries()) {
    const sky = skies[i];
    if (sky?.status !== "available") {
      result.unavailable++;
      continue;
    }
    const settled = await settleNight({ workspaceId, nightId: id, score: sky.score, limit, now });
    result.nights++;
    result.alerts += settled.alerts;
    result.improved += settled.improved;
  }
  // Sem nenhuma previsão, não houve verificação: a tela da dona não pode dizer que houve
  if (result.nights > 0 || result.unavailable === 0) await markSkyChecked(workspaceId, now);
  if (result.alerts + result.improved > 0) wakeCourier();
  return result;
}

const NO_FORECAST = "A previsão do tempo não respondeu. Tente de novo em alguns minutos.";
const failed = ({ nights, unavailable }: SkyChecked) => nights === 0 && unavailable > 0;

export async function checkNow(workspaceId: string): Promise<SkyChecked> {
  const result = await checkSky(workspaceId);
  if (failed(result)) throw new HttpError(503, NO_FORECAST);
  return result;
}

// O que o robô chama. As demonstrações ficam de fora: vivem um dia, e a visitante pode verificar na tela
export async function runDailyJob(): Promise<DailyJob> {
  const openDemos = await clearOldDemos(getDb(), new Date());
  const cleaned = await cleanOldData();
  await renewSampleNights();
  const result = await checkSky(MAIN_WORKSPACE);
  if (failed(result)) throw new HttpError(503, NO_FORECAST); // o robô tenta de novo
  return { ...result, openDemos, cleaned };
}

/* A TELA DA DONA */

export async function getSkyOffice(workspaceId: string): Promise<SkyOffice> {
  const now = new Date();
  const today = agencyToday(now);
  const [{ limit, checkedAt }, rows, tours, people, alerts] = await Promise.all([
    readSkySettings(workspaceId),
    findAgenda(workspaceId, today, addDays(today, FORECAST_DAYS)),
    findPlaces(workspaceId),
    findAlertPeople(workspaceId),
    findAlerts(workspaceId, 10),
  ]);
  const open = rows.filter(({ status, startsAt }) => status === "open" && startsAt > now);
  const nights = await Promise.all(open.map((row) => toNight(row, now)));
  const days = Array.from({ length: FORECAST_DAYS + 1 }, (_, i) => addDays(today, i));
  const places = [...new Map(tours.map(({ place }) => [place.slug, place])).values()];

  return {
    limit,
    checkedAt: checkedAt?.toISOString() ?? null,
    // O robô não visita as demonstrações, então nunca está atrasado nelas
    late: workspaceId === MAIN_WORKSPACE && isLate(checkedAt, now),
    emailed: emails(workspaceId),
    risky: nights.filter((night) => decisionFor(night, now, limit) === "closed_sky"),
    places: await Promise.all(
      places.map(async (place) => {
        const here = tours.filter((tour) => tour.place.slug === place.slug).map((t) => t.slug);
        return {
          name: place.name,
          days: await Promise.all(
            days.map(async (date) => {
              const night = nights.find((n) => n.date === date && here.includes(n.tour.slug));
              return {
                date,
                sky: await getNightSky(Number(place.latitude), Number(place.longitude), date),
                night: night ? { id: night.id, tour: night.tour.name } : null,
              };
            }),
          ),
        };
      }),
    ),
    people: people.map(({ notifyByEmail, role, ...person }) => ({
      ...person,
      role: role === "owner" ? role : "guide",
      byEmail: notifyByEmail,
    })),
    alerts: alerts.map(({ id, score, people: group, createdAt, night, messages }) => ({
      id,
      date: createdAt.toISOString(),
      score: Number(score),
      people: group,
      night: { id: night.id, date: dateOf(night.nightDate), tour: night.tour.name },
      to: messages.map(({ user }) => user.name),
    })),
  };
}

export async function changeLimit(
  workspaceId: string,
  actorId: string,
  limit: number,
): Promise<SkyOffice> {
  await setAlertLimit(workspaceId, actorId, limit);
  return getSkyOffice(workspaceId);
}

export async function changeAlertEmail(
  workspaceId: string,
  actorId: string,
  personId: string,
  on: boolean,
): Promise<SkyOffice> {
  if (!(await setAlertEmail(workspaceId, actorId, personId, on))) {
    throw new HttpError(404, "Pessoa não encontrada na equipe");
  }
  return getSkyOffice(workspaceId);
}

/* O PEDIDO DO CLIENTE */

export async function listWatches(workspaceId: string, userId: string): Promise<WatchList> {
  const rows = await findWatches(workspaceId, userId, new Date());
  return {
    emailed: emails(workspaceId),
    data: await Promise.all(
      rows.map(async ({ night }) => ({
        id: night.id,
        date: dateOf(night.nightDate),
        startsAt: night.startsAt.toISOString(),
        tour: { slug: night.tour.slug, name: night.tour.name },
        sky: await skyOf(night),
      })),
    ),
  };
}

export async function watchNight(
  workspaceId: string,
  userId: string,
  nightId: string,
): Promise<WatchList> {
  const night = await findOpenNight(workspaceId, nightId, new Date());
  if (!night) throw new HttpError(404, "Essa noite não está mais disponível");
  const sky = await skyOf(night);
  if (sky.status === "too_early") throw new HttpError(409, "A previsão desta noite ainda não saiu");
  if (sky.status === "unavailable") throw new HttpError(503, NO_FORECAST);
  if (!isBadSky(sky.score)) throw new HttpError(409, "O céu dessa noite já está melhor");
  await addWatch(workspaceId, { userId, nightId, scoreBefore: sky.score });
  return listWatches(workspaceId, userId);
}

export async function stopWatching(
  workspaceId: string,
  userId: string,
  nightId: string,
): Promise<WatchList> {
  await removeWatch(workspaceId, userId, nightId);
  return listWatches(workspaceId, userId);
}
