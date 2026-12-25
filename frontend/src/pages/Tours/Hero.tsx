/* O topo com a foto e a busca de saídas. */
import Photo from "../../components/agency/Photo";
import RisingWords from "../../components/agency/RisingWords";
import { findPhoto, photoUrl } from "../../content/photos";
import { TOURS } from "../../content/tours";
import { useToursQuery } from "../../hooks/queries";
import { MAX_PEOPLE, type Search, type When } from "../../lib/departures";
import { plural } from "../../lib/format";

const COVER = findPhoto("tripe-via-lactea");
const PEOPLE = Array.from({ length: MAX_PEOPLE }, (_, i) => i + 1);

export default function Hero({ onSearch }: { onSearch: (search: Search) => void }) {
  const tours = useToursQuery().data ?? TOURS;

  return (
    <section className="tours-hero">
      <Photo
        src={photoUrl(COVER.file)}
        alt=""
        className="tours-hero__photo"
        fetchPriority="high"
        width={COVER.width}
        height={COVER.height}
      />
      <div className="wrap">
        <h1 className="giant-title">
          <RisingWords text="Escolha a sua" />{" "}
          <em>
            <RisingWords text="noite de estrelas" from={3} />
          </em>
        </h1>
        <p className="tours-hero__text">
          Passeios em grupos pequenos na Chapada dos Veadeiros. Você reserva agora e paga só no dia.
        </p>
        <form
          className="tour-search"
          aria-label="Buscar saídas"
          onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            onSearch({
              when: fields.get("when") as When,
              people: Number(fields.get("people")),
              tour: String(fields.get("tour")),
            });
          }}
        >
          <div className="field">
            <label htmlFor="when">Quando</label>
            <select id="when" name="when">
              <option value="any">Qualquer data</option>
              <option value="week">Próximos 7 dias</option>
              <option value="weekend">Fim de semana</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="people">Quem vai</label>
            <select id="people" name="people">
              {PEOPLE.map((count) => (
                <option key={count} value={count}>
                  {plural(count, "pessoa", "pessoas")}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tour">Passeio</label>
            <select id="tour" name="tour">
              <option value="all">Todos os passeios</option>
              {tours.map(({ slug, name }) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn--primary" type="submit">
            Ver saídas
          </button>
        </form>
      </div>
    </section>
  );
}
