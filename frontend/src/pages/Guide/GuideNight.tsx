/*
 * A NOITE DO GUIA, para usar em campo: grupo, roteiro, material e relatório, uma aba de cada vez.
 * Tudo o que se toca durante o passeio tem botão grande, ao alcance do polegar.
 */
import { useState } from "react";
import { useSearchParams } from "react-router";
import Schedule from "../../components/agency/Schedule";
import Score from "../../components/agency/Score";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { TOURS } from "../../content/tours";
import { useWithdrawSwap } from "../../hooks/guide";
import { capitalize, formatHour, formatLongDate } from "../../lib/format";
import { REASONS } from "../../lib/reschedule";
import type { NightDetail, Person } from "../../services/types";
import Tabs from "../Account/Tabs";
import TripSky from "../Account/TripSky";
import CancelNight from "../Office/CancelNight";
import OfficePage from "../Office/OfficePage";
import PrintList from "../Office/PrintList";
import AskSwap from "./AskSwap";
import Group from "./Group";
import GroupMessage from "./GroupMessage";
import Prep from "./Prep";
import RedLight from "./RedLight";
import Report from "./Report";
import "./guide.css";

const PARTS = [
  { value: "grupo", label: "Grupo" },
  { value: "roteiro", label: "Roteiro" },
  { value: "preparo", label: "Material" },
  { value: "relatorio", label: "Relatório" },
] as const;
type Part = (typeof PARTS)[number]["value"];
const choosePart = (asked: string | null): Part =>
  PARTS.find(({ value }) => value === asked)?.value ?? "grupo";

function SwapNote({ me, night }: { me: Person; night: NightDetail }) {
  const { mutate, isPending, error } = useWithdrawSwap(me, night.id);
  const { swap } = night.work;
  if (!swap || !night.editable) return null;
  return (
    <section className="card swap-note" aria-label="Troca de guia">
      {swap.status === "refused" ? (
        <p>
          <b>Desta vez não deu para trocar.</b> A noite continua com você. Se precisar, fale com a
          dona.
        </p>
      ) : (
        <>
          <p>
            <b>Você pediu a troca desta noite.</b> Enquanto a dona não responder, ela continua sua.
          </p>
          <button
            type="button"
            className="btn"
            disabled={isPending}
            onClick={() => mutate(undefined)}
          >
            {isPending ? "Desistindo…" : "Desistir do pedido"}
          </button>
        </>
      )}
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </section>
  );
}

function Itinerary({ night }: { night: NightDetail }) {
  const tour = TOURS.find(({ slug }) => slug === night.tour.slug);
  if (!tour) return <p className="card empty">Este passeio ainda não tem um roteiro escrito.</p>;
  return (
    <div className="office-pair">
      <section className="card">
        <h2>Roteiro da noite</h2>
        <Schedule items={tour.schedule} startsAt={night.startsAt} now={new Date()} />
      </section>
      <div className="office-stack">
        <section className="card">
          <h2>Ponto de encontro</h2>
          <p>
            <b>{tour.meeting.place}.</b> {tour.meeting.text}
          </p>
        </section>
        {night.sky?.status === "available" && (
          <div className="card">
            <TripSky place={tour.place} date={night.date} />
          </div>
        )}
      </div>
    </div>
  );
}

type Open = "message" | "swap" | "cancel" | null;

export default function GuideNight({ me, night }: { me: Person; night: NightDetail }) {
  const [params, setParams] = useSearchParams();
  const part = choosePart(params.get("parte"));
  const [open, setOpen] = useState<Open>(null);
  const [saved, setSaved] = useState("");
  const close = () => setOpen(null);
  const start = (what: Open) => {
    setSaved("");
    setOpen(what);
  };
  const cancelled = night.status === "cancelled";
  const when = `${capitalize(formatLongDate(night.date))}, às ${formatHour(night.startsAt)}`;

  return (
    <OfficePage
      title={night.tour.name}
      subtitle={`${when}. ${night.place.name}`}
      action={<RedLight />}
    >
      {open === "message" && <GroupMessage me={me} night={night} onClose={close} />}
      {open === "swap" && (
        <AskSwap
          me={me}
          night={night}
          onClose={close}
          onDone={() => {
            close();
            setSaved("Pedido enviado. A dona responde por aqui.");
          }}
        />
      )}
      {open === "cancel" && (
        <CancelNight
          me={me}
          night={night}
          onClose={close}
          onDone={({ notified }) => {
            close();
            setSaved(
              notified === 0 ? "Noite cancelada." : "Noite cancelada. Os clientes serão avisados.",
            );
          }}
        />
      )}
      <PrintList night={night} />
      <div className="night-top">
        <SiteLink to={LINKS.account} className="link">
          ← Suas noites
        </SiteLink>
        {night.sky && <Score sky={night.sky} />}
        {cancelled && <span className="status status--cancelled">Cancelada</span>}
      </div>
      <p className="saved" role="status">
        {saved}
      </p>
      {cancelled ? (
        <p className="card">
          Esta noite foi cancelada.{night.cancelReason && ` ${REASONS[night.cancelReason]}.`}
        </p>
      ) : (
        <>
          <SwapNote me={me} night={night} />
          <Tabs
            label="Partes da noite"
            options={PARTS}
            selected={part}
            onSelect={(value) =>
              setParams(
                { noite: night.id, parte: value },
                { replace: true, preventScrollReset: true },
              )
            }
          />
          {part === "grupo" && <Group me={me} night={night} onMessage={() => start("message")} />}
          {part === "roteiro" && <Itinerary night={night} />}
          {part === "preparo" && <Prep me={me} night={night} />}
          {part === "relatorio" && <Report me={me} night={night} />}
          {part === "grupo" && (
            <section className="field-actions" aria-label="Outras ações">
              {night.bookings.length > 0 && (
                <button type="button" className="btn" onClick={() => window.print()}>
                  Imprimir lista
                </button>
              )}
              {night.editable && night.work.swap?.status !== "waiting" && (
                <button type="button" className="btn" onClick={() => start("swap")}>
                  Pedir troca de guia
                </button>
              )}
              {night.editable && (
                <button type="button" className="btn btn--danger" onClick={() => start("cancel")}>
                  Cancelar ou remarcar
                </button>
              )}
            </section>
          )}
        </>
      )}
    </OfficePage>
  );
}
