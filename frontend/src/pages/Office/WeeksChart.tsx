/*
 * O GRÁFICO DAS SEMANAS: uma coluna por semana, com o recebido embaixo.
 * Passar o mouse ou tocar numa coluna mostra os valores dela na legenda. Os mesmos números estão
 * na tabela, que serve para o teclado e para o leitor de tela.
 */
import { useState } from "react";
import { formatDay, formatPrice } from "../../lib/format";
import { roundTop, SERIES, shortPrice, stack, totalOf } from "../../lib/finance";
import type { FinanceWeek } from "../../services/types";

const HEIGHT = 200;
const WIDTH = 24;

// Só a ponta de cima é redonda: a base fica apoiada na linha do zero
function column(start: number, size: number, isTop: boolean): string {
  const bottom = HEIGHT - start;
  const top = bottom - size;
  const r = isTop ? Math.min(4, size) : 0;
  return `M0 ${bottom}V${top + r}Q0 ${top} ${r} ${top}H${WIDTH - r}Q${WIDTH} ${top} ${WIDTH} ${top + r}V${bottom}Z`;
}

const weekName = ({ from, to }: FinanceWeek) => `${formatDay(from)} a ${formatDay(to)}`;

export default function WeeksChart({ weeks }: { weeks: FinanceWeek[] }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const current = weeks.find((week) => week.current);
  const shown = weeks.find(({ from }) => from === chosen) ?? current ?? weeks[0]!;
  const top = roundTop(Math.max(...weeks.map(totalOf)));
  const best = weeks.reduce((a, b) => (totalOf(b) > totalOf(a) ? b : a));

  return (
    <section className="card" aria-labelledby="weeks-title">
      <h2 id="weeks-title">Semana a semana</h2>
      <p className="finance__shown" role="presentation">
        {shown.current ? "Esta semana" : "Semana de"} <b>{weekName(shown)}</b>
      </p>
      <dl className="finance__legend">
        {SERIES.map(({ key, name, className }) => (
          <div key={key}>
            <dt>
              <i className={className} aria-hidden="true" />
              {name}
            </dt>
            <dd>{formatPrice(shown[key])}</dd>
          </div>
        ))}
      </dl>
      <div
        className="weeks-chart"
        role="img"
        aria-label={`Gráfico de colunas com ${weeks.length} semanas. A maior é a de ${weekName(best)}, com ${formatPrice(totalOf(best))}. Os valores estão na tabela abaixo.`}
        onPointerLeave={() => setChosen(null)}
      >
        <div className="weeks-chart__ruler" aria-hidden="true">
          {[top, top / 2, 0].map((value) => (
            <span key={value}>{shortPrice(value)}</span>
          ))}
        </div>
        <ol aria-hidden="true">
          {weeks.map((week) => {
            const pieces = stack(week, top, HEIGHT);
            return (
              <li
                key={week.from}
                className={week === shown ? "is-shown" : undefined}
                onPointerEnter={() => setChosen(week.from)}
              >
                <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
                  {pieces.map(({ key, className, start, size }, i) => (
                    <path
                      key={key}
                      className={className}
                      d={column(start, size, i === pieces.length - 1)}
                    />
                  ))}
                </svg>
                <span>{formatDay(week.from)}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <details className="finance__table">
        <summary>Ver os valores em tabela</summary>
        <table>
          <caption className="sr-only">Valores de cada semana</caption>
          <thead>
            <tr>
              <th scope="col">Semana</th>
              {SERIES.map(({ key, name }) => (
                <th key={key} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week.from}>
                <th scope="row">
                  {weekName(week)}
                  {week.current && <small>esta semana</small>}
                </th>
                {SERIES.map(({ key }) => (
                  <td key={key}>{formatPrice(week[key])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
