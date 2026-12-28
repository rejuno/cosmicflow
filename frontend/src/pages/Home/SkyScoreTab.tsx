/*
 * A NOTA DO CÉU de hoje, na lateral da tela, e o painel com as próximas noites.
 * O servidor grátis dorme e pode levar 1 minuto para acordar: o painel explica a espera.
 */
import { ErrorCode } from "../../components/agency/LoadError";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "../../components/agency/Logo";
import Moon from "../../components/agency/Moon";
import { HOME } from "../../content/texts/home";
import { COMMON } from "../../content/texts/common";
import { SAO_JORGE, toursIn } from "../../content/tours";
import { useNextSkyScores, useSkyScoreQuery } from "../../hooks/queries";
import { useFormat, useSiteLanguage, useTexts } from "../../hooks/useSite";
import { moonName, moonPhase } from "../../lib/moon";
import { LEVEL_DOTS, LEVEL_PHRASES } from "../../lib/sky";
import type { SkyScore } from "../../services/types";

function SkyPanel({ today }: { today: SkyScore }) {
  const language = useSiteLanguage();
  const t = HOME[language].sky;
  const format = useFormat();
  const place = toursIn(language).find(({ slug }) => slug === "familia")!.place.name;
  const next = useNextSkyScores(SAO_JORGE, today.date, 6);
  const [selected, setSelected] = useState(0);
  const nights = [today, ...next.map((query) => query.data)];
  const night = nights[selected] ?? today;
  const phase = moonPhase(night.date);

  return (
    <section className="sky" aria-label={t.title}>
      <p className="sky__top">
        <LogoMark className="h-5 w-5" />
        {selected === 0 ? t.today : t.of(format.day(night.date))} · {place}
      </p>
      <div aria-live="polite" className="grid gap-3.5">
        <p className="sky__score">
          <b>{night.score === null ? "–" : format.score(night.score)}</b>
          <span className="text-lilac">{night.score === null ? t.noScore : t.outOf}</span>
        </p>
        <p className="sky__phrase">
          {night.score === null ? (
            (t.neverDark ?? night.reason)
          ) : (
            <>
              <i className={LEVEL_DOTS[night.level]} aria-hidden="true" />
              {LEVEL_PHRASES[language][night.level]}
            </>
          )}
        </p>
        <p className="flex items-center gap-2 text-sm text-lilac">
          <Moon phase={phase} />
          {moonName(phase, language)}
          {night.score !== null &&
            ` · ${t.lit(night.moonIllumination, format.time(night.darkStart))}`}
        </p>
      </div>
      <div className="nights" role="group" aria-label={t.next}>
        {nights.map((item, i) => {
          const day = i === 0 ? t.todayShort : item ? format.weekday(item.date) : "…";
          const score = item?.score ?? null;
          return (
            <button
              key={i}
              type="button"
              className="night"
              disabled={!item}
              aria-pressed={i === selected}
              aria-label={
                item ? t.night(day, score === null ? null : format.score(score)) : t.waiting
              }
              onClick={() => setSelected(i)}
            >
              <span className="night__value">{score === null ? "–" : format.score(score)}</span>
              <span className="night__track">
                {item && item.score !== null && (
                  <i
                    className={`night__bar ${LEVEL_DOTS[item.level]}`}
                    style={{ height: `${Math.max(8, item.score * 10)}%` }}
                  />
                )}
              </span>
              <span className="night__day">{day}</span>
            </button>
          );
        })}
      </div>
      <p className="sky__foot">
        {t.foot}{" "}
        <a href="https://www.met.no/en" className="underline">
          MET Norway
        </a>
        .
      </p>
    </section>
  );
}

export default function SkyScoreTab() {
  const t = useTexts(HOME).sky;
  const common = useTexts(COMMON);
  const format = useFormat();
  const [open, setOpen] = useState(false);
  const { data, error, isError, isFetching, refetch } = useSkyScoreQuery(SAO_JORGE);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // Clicar fora ou apertar Esc fecha
  useEffect(() => {
    if (!open) return;
    const events = new AbortController();
    document.addEventListener(
      "click",
      ({ target }) => {
        const inside = [panel, button].some((ref) => ref.current?.contains(target as Node));
        if (!inside) setOpen(false);
      },
      events,
    );
    document.addEventListener(
      "keydown",
      ({ key }) => {
        if (key !== "Escape") return;
        setOpen(false);
        button.current?.focus();
      },
      events,
    );
    return () => events.abort();
  }, [open]);

  const score = data?.score ?? null;
  const label = data ? (score === null ? t.tabNoScore : t.tabScore(format.score(score))) : t.tab;

  return (
    <>
      <button
        ref={button}
        type="button"
        className="score-button"
        aria-expanded={open}
        aria-controls="score-panel"
        aria-label={label}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 1.5 14.6 9.4 22.5 12l-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6Z"
          />
        </svg>
        <span>{score !== null ? format.score(score) : data || isError ? "–" : "…"}</span>
      </button>
      <div ref={panel} id="score-panel" className="score-panel" hidden={!open}>
        {open &&
          (data ? (
            <SkyPanel today={data} />
          ) : (
            <section className="sky" aria-label={t.title} aria-live="polite">
              {isError && !isFetching ? (
                <>
                  <p className="sky__phrase">{t.failed}</p>
                  <ErrorCode error={error} />
                  <button
                    type="button"
                    className="btn justify-self-start"
                    onClick={() => refetch()}
                  >
                    {common.retry}
                  </button>
                </>
              ) : (
                <>
                  <p className="sky__phrase">{t.reading}</p>
                  <p className="text-sm text-lilac">{t.patience}</p>
                </>
              )}
            </section>
          ))}
      </div>
    </>
  );
}
