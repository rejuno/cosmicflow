/*
 * A NOTA DO CÉU de hoje, na lateral da tela, e o painel com as próximas noites.
 * O servidor grátis dorme e pode levar 1 minuto para acordar: o painel explica a espera.
 */
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "../../components/agency/Logo";
import { SAO_JORGE } from "../../content/tours";
import { useNextSkyScores, useSkyScoreQuery } from "../../hooks/queries";
import { formatDay, formatScore, formatTime, formatWeekday } from "../../lib/format";
import { moonName, moonPhase } from "../../lib/moon";
import type { SkyLevel, SkyScore } from "../../services/types";

const PHRASES: Record<SkyLevel, string> = {
  good: "Noite linda para ver estrelas",
  fair: "Dá para ver as estrelas mais fortes",
  poor: "Céu fechado. Melhor outra noite",
};
const DOTS: Record<SkyLevel, string> = { good: "dot-good", fair: "dot-fair", poor: "dot-poor" };

// A parte clara muda com a fase. Espelhada: no hemisfério sul, a Lua crescente acende do lado esquerdo
function Moon({ phase }: { phase: number }) {
  const bulge = Math.cos(2 * Math.PI * phase);
  const [outer, thin] = phase < 0.5 ? [1, bulge > 0 ? 0 : 1] : [0, bulge > 0 ? 1 : 0];
  const lit = `M22 2 A20 20 0 0 ${outer} 22 42 A${Math.abs(bulge) * 20} 20 0 0 ${thin} 22 2Z`;
  return (
    <svg viewBox="0 0 44 44" width="22" height="22" className="flex-none" aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="#2a2150" />
      <path d={lit} fill="var(--star)" transform="matrix(-1 0 0 1 44 0)" />
    </svg>
  );
}

function SkyPanel({ today }: { today: SkyScore }) {
  const next = useNextSkyScores(SAO_JORGE, today.date, 6);
  const [selected, setSelected] = useState(0);
  const nights = [today, ...next.map((query) => query.data)];
  const night = nights[selected] ?? today;
  const phase = moonPhase(night.date);

  return (
    <section className="sky" aria-label="Nota do céu">
      <p className="sky__top">
        <LogoMark className="h-5 w-5" />
        Céu {selected === 0 ? "de hoje" : `de ${formatDay(night.date)}`} · {SAO_JORGE.name}
      </p>
      <div aria-live="polite" className="grid gap-3.5">
        <p className="sky__score">
          <b>{night.score === null ? "–" : formatScore(night.score)}</b>
          <span className="text-lilac">{night.score === null ? "sem nota" : "de 10"}</span>
        </p>
        <p className="sky__phrase">
          {night.score === null ? (
            night.reason
          ) : (
            <>
              <i className={DOTS[night.level]} aria-hidden="true" />
              {PHRASES[night.level]}
            </>
          )}
        </p>
        <p className="flex items-center gap-2 text-sm text-lilac">
          <Moon phase={phase} />
          {moonName(phase)}
          {night.score !== null &&
            ` · ${night.moonIllumination}% iluminada · escurece às ${formatTime(night.darkStart)}`}
        </p>
      </div>
      <div className="nights" role="group" aria-label="Próximas noites">
        {nights.map((item, i) => {
          const day = i === 0 ? "Hoje" : item ? formatWeekday(item.date) : "…";
          const score = item?.score ?? null;
          return (
            <button
              key={i}
              type="button"
              className="night"
              disabled={!item}
              aria-pressed={i === selected}
              aria-label={
                item
                  ? `${day}, ${score === null ? "sem nota" : `nota ${formatScore(score)}`}`
                  : "Carregando"
              }
              onClick={() => setSelected(i)}
            >
              <span className="night__value">{score === null ? "–" : formatScore(score)}</span>
              <span className="night__track">
                {item && item.score !== null && (
                  <i
                    className={`night__bar ${DOTS[item.level]}`}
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
        A nota junta nuvens, horário do escuro e a Lua. Previsão do{" "}
        <a href="https://www.met.no/en" className="underline">
          MET Norway
        </a>
        .
      </p>
    </section>
  );
}

export default function SkyScoreTab() {
  const [open, setOpen] = useState(false);
  const { data, isError, isFetching, refetch } = useSkyScoreQuery(SAO_JORGE);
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
  const label = data
    ? score === null
      ? "Nota do céu de hoje: sem nota"
      : `Nota do céu de hoje: ${formatScore(score)} de 10`
    : "Nota do céu de hoje";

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
        <span>{score !== null ? formatScore(score) : data || isError ? "–" : "…"}</span>
      </button>
      <div ref={panel} id="score-panel" className="score-panel" hidden={!open}>
        {open &&
          (data ? (
            <SkyPanel today={data} />
          ) : (
            <section className="sky" aria-label="Nota do céu" aria-live="polite">
              {isError && !isFetching ? (
                <>
                  <p className="sky__phrase">Não conseguimos ler o céu agora.</p>
                  <button
                    type="button"
                    className="btn justify-self-start"
                    onClick={() => refetch()}
                  >
                    Tentar de novo
                  </button>
                </>
              ) : (
                <>
                  <p className="sky__phrase">Lendo o céu de hoje…</p>
                  <p className="text-sm text-lilac">
                    Se for a primeira visita do dia, pode levar até 1 minuto.
                  </p>
                </>
              )}
            </section>
          ))}
      </div>
    </>
  );
}
