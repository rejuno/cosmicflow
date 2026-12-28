/* O topo com a foto e a busca de saídas. */
import { RisingTitle } from "../../components/agency/Emphasis";
import Photo from "../../components/agency/Photo";
import { findPhoto, photoUrl } from "../../content/photos";
import { COMMON } from "../../content/texts/common";
import { TOURS_PAGE } from "../../content/texts/tours";
import { toursIn } from "../../content/tours";
import { useToursQuery } from "../../hooks/queries";
import { useSiteLanguage } from "../../hooks/useSite";
import { MAX_PEOPLE, type Search, type When } from "../../lib/departures";

const COVER = findPhoto("tripe-via-lactea");
const PEOPLE = Array.from({ length: MAX_PEOPLE }, (_, i) => i + 1);

export default function Hero({ onSearch }: { onSearch: (search: Search) => void }) {
  const language = useSiteLanguage();
  const t = TOURS_PAGE[language].hero;
  const common = COMMON[language];
  const tours = useToursQuery().data ?? toursIn(language);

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
          <RisingTitle text={t.title} />
        </h1>
        <p className="tours-hero__text">{t.text}</p>
        <form
          className="tour-search"
          aria-label={t.search}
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
            <label htmlFor="when">{t.when}</label>
            <select id="when" name="when">
              {t.whenOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="people">{t.people}</label>
            <select id="people" name="people">
              {PEOPLE.map((count) => (
                <option key={count} value={count}>
                  {common.people(count)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tour">{t.tour}</label>
            <select id="tour" name="tour">
              <option value="all">{t.allTours}</option>
              {tours.map(({ slug, name }) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn--primary" type="submit">
            {t.submit}
          </button>
        </form>
      </div>
    </section>
  );
}
