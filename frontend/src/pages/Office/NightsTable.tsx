// AS NOITES EM LISTA. No celular, cada linha vira um cartão
import Score from "../../components/agency/Score";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { formatHour, formatShortDate } from "../../lib/format";
import type { AgendaNight } from "../../services/types";
import Seats from "./Seats";

function Sky({ night }: { night: AgendaNight }) {
  if (night.status === "cancelled") {
    return <span className="status status--cancelled">Cancelada</span>;
  }
  return night.sky ? <Score sky={night.sky} /> : <span className="score__none">Já aconteceu</span>;
}

export default function NightsTable({
  nights,
  filtered,
}: {
  nights: AgendaNight[];
  filtered: boolean;
}) {
  if (nights.length === 0) {
    return (
      <div className="card">
        <h2>Nenhuma noite neste mês</h2>
        <p>{filtered ? "Mude os filtros ou veja outro mês." : "Veja outro mês pelas setas."}</p>
      </div>
    );
  }
  return (
    <table className="office-table">
      <caption className="sr-only">Noites do mês</caption>
      <thead>
        <tr>
          <th scope="col">Data</th>
          <th scope="col">Passeio</th>
          <th scope="col">Guia</th>
          <th scope="col">Céu</th>
          <th scope="col">Vagas</th>
        </tr>
      </thead>
      <tbody>
        {nights.map((night) => (
          <tr key={night.id}>
            <td>
              <span className="two-lines">
                <b>{formatShortDate(night.date)}</b>
                <small>{formatHour(night.startsAt)}</small>
              </span>
            </td>
            <td>
              <SiteLink to={LINKS.night(night.id)}>{night.tour.name}</SiteLink>
            </td>
            <td>{night.guide.name}</td>
            <td>
              <Sky night={night} />
            </td>
            <td>
              <Seats taken={night.takenSeats} total={night.seats} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
