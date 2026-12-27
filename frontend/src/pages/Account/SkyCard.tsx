// VALE A PENA IR? A nota do céu da noite, em palavras
import type { ReactNode } from "react";
import { formatScore, formatShortDate } from "../../lib/format";
import { moonHint, moonName, moonPhase } from "../../lib/moon";
import type { NightSky, SkyLevel } from "../../services/types";

const VERDICTS: Record<SkyLevel, string> = {
  good: "Boa noite para observar",
  fair: "Dá para observar, com ressalvas",
  poor: "Noite ruim para observar",
};
const TIPS: Record<SkyLevel, string> = {
  good: "Pode se animar!",
  fair: "Dá para ver as estrelas mais fortes e os planetas.",
  poor: "Você pode cancelar sem custo até a hora do passeio.",
};

type Props = { sky: NightSky; date: string; children?: ReactNode };

export default function SkyCard({ sky, date, children }: Props) {
  if (sky.status !== "available") {
    const early = sky.status === "too_early";
    return (
      <section className="sky-card">
        <div>
          <small>Céu de {formatShortDate(date)}</small>
          <h2>{early ? "A previsão ainda não saiu" : "Previsão fora do ar"}</h2>
          <p>
            {early
              ? "A nota do céu aparece aqui 7 dias antes do passeio."
              : "A sua reserva continua igual. Volte daqui a pouco para ver a nota."}
          </p>
        </div>
      </section>
    );
  }

  const { level, score } = sky;
  const phase = moonPhase(date);
  return (
    <section className={`sky-card sky-card--${level}`}>
      <svg
        viewBox="0 0 72 72"
        role="img"
        aria-label={`Nota do céu: ${formatScore(score)} de 10`}
        className="sky-card__score"
      >
        <circle cx="36" cy="36" r="32" />
        {score > 0 && (
          <circle cx="36" cy="36" r="32" pathLength="10" strokeDasharray={`${score} 10`} />
        )}
        <text x="36" y="37">
          {formatScore(score)}
        </text>
      </svg>
      <div>
        <small>Céu de {formatShortDate(date)}</small>
        <h2>{VERDICTS[level]}</h2>
        <p>
          {moonName(phase)}. {moonHint(phase)}. {TIPS[level]}
        </p>
      </div>
      {children && <div className="sky-card__actions">{children}</div>}
    </section>
  );
}
