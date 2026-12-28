import { includedIn } from "../../content/included";
import { COMMON } from "../../content/texts/common";
import { useSiteLanguage } from "../../hooks/useSite";

export default function IncludedList() {
  const language = useSiteLanguage();
  const t = COMMON[language];
  return (
    <>
      <ul className="included__items">
        {includedIn(language).map(({ label, icon }) => (
          <li key={label}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
            {label}
          </li>
        ))}
      </ul>
      <p className="included__not">
        <b>{t.notIncluded}</b> {t.notIncludedList}
      </p>
    </>
  );
}
