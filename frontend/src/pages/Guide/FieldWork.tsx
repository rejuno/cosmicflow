/*
 * O TRABALHO DE CAMPO NA PÁGINA DA DONA: o pedido de troca para responder e o relatório para ler.
 * Quando é ela quem guia, o material e o relatório aparecem como na tela do guia.
 */
import { useRefuseSwap } from "../../hooks/guide";
import { formatMoment } from "../../lib/format";
import { REAL_SKY } from "../../lib/realSky";
import type { NightDetail, Person } from "../../services/types";
import Prep from "./Prep";
import Report from "./Report";
import "./guide.css";

type Props = { me: Person; night: NightDetail; onChooseGuide: () => void };

function SwapRequest({ me, night, onChooseGuide }: Props) {
  const { mutate, isPending, error } = useRefuseSwap(me, night.id);
  const { swap } = night.work;
  if (swap?.status !== "waiting" || !night.editable) return null;
  const first = swap.guide.split(" ")[0];
  return (
    <section className="card swap-request">
      <h2>{first} pediu troca</h2>
      <p>“{swap.reason}”</p>
      <p className="empty">Enquanto você não responder, a noite continua com {first}.</p>
      <div className="form__buttons">
        <button type="button" className="btn btn--primary" onClick={onChooseGuide}>
          Escolher outro guia
        </button>
        <button
          type="button"
          className="btn"
          disabled={isPending}
          onClick={() => mutate(undefined)}
        >
          {isPending ? "Salvando…" : `Manter ${first}`}
        </button>
      </div>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </section>
  );
}

function ReportCard({ night }: { night: NightDetail }) {
  const { report } = night.work;
  if (!report) return null;
  return (
    <section className="card">
      <h2>Relatório do guia</h2>
      <dl className="rows">
        <div>
          <dt>Céu</dt>
          <dd>{REAL_SKY[report.sky]}</dd>
        </div>
      </dl>
      <p>{report.seen}</p>
      {report.issue && (
        <p className="skipped">
          <b>Para você saber</b>
          {report.issue}
        </p>
      )}
      <p className="empty">
        {report.author}, em {formatMoment(report.date)}
      </p>
    </section>
  );
}

export default function FieldWork(props: Props) {
  const { me, night } = props;
  if (night.status !== "open") return null;
  if (night.guide.id === me.id) {
    return night.work.reportOpen ? (
      <Report me={me} night={night} />
    ) : (
      <Prep me={me} night={night} />
    );
  }
  return (
    <>
      <SwapRequest {...props} />
      <ReportCard night={night} />
    </>
  );
}
