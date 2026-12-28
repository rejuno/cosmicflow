import { useState } from "react";
import Photo from "../../components/agency/Photo";
import { photoUrl } from "../../content/photos";
import { EXPLORE } from "../../content/texts/explore";
import { useFormat, useSiteLanguage } from "../../hooks/useSite";
import { FIRST_PHOTO, moonLight, moonName, moonPhase } from "../../lib/moon";
import MoonPhoto from "./MoonPhoto";
import Panel from "./Panel";
import PhotoDialog from "./PhotoDialog";

export default function SpecialDate({ today }: { today: string }) {
  const language = useSiteLanguage();
  const t = EXPLORE[language];
  const format = useFormat();
  const [date, setDate] = useState<string>();
  const [open, setOpen] = useState(false);
  const phase = date ? moonPhase(date) : 0;

  return (
    <Panel
      id="data-especial"
      kind="explore-wide explore-wide--date"
      icon="date"
      label={t.special.label}
    >
      <Photo
        className="explore-wide__photo"
        src={photoUrl("via-lactea-parque")}
        alt=""
        loading="lazy"
      />
      <div className="explore-wide__text">
        <h2>{t.special.title}</h2>
        <div aria-live="polite">
          {date ? (
            <p>
              <b>{format.datePart(date, { day: "numeric", month: "long", year: "numeric" })}</b>
              <br />
              {t.special.night} {moonName(phase, language).toLowerCase()},{" "}
              {t.moon.lit(Math.round(moonLight(phase) * 100))}.
            </p>
          ) : (
            <p>{t.special.text}</p>
          )}
        </div>
        <form
          method="post"
          onSubmit={(event) => {
            event.preventDefault();
            setDate(String(new FormData(event.currentTarget).get("date")));
          }}
        >
          <label className="sr-only" htmlFor="special-date">
            {t.special.field}
          </label>
          <input id="special-date" name="date" type="date" min={FIRST_PHOTO} max={today} required />
          <button className="btn btn--primary" type="submit">
            {t.special.submit}
          </button>
        </form>
        {date && (
          <button type="button" className="explore-link" onClick={() => setOpen(true)}>
            {t.photo.ofDay} <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
      {date && (
        <div className="explore-wide__moon">
          <MoonPhoto phase={phase} />
        </div>
      )}
      {open && <PhotoDialog date={date} onClose={() => setOpen(false)} />}
    </Panel>
  );
}
