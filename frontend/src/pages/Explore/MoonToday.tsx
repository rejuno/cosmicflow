import { EXPLORE } from "../../content/texts/explore";
import { useSiteLanguage } from "../../hooks/useSite";
import { moonHint, moonLight, moonName, moonPhase } from "../../lib/moon";
import MoonPhoto from "./MoonPhoto";
import Panel from "./Panel";

type Props = { today: string; onMonth: () => void };

export default function MoonToday({ today, onMonth }: Props) {
  const language = useSiteLanguage();
  const t = EXPLORE[language].moon;
  const phase = moonPhase(today);
  return (
    <Panel id="lua" kind="explore-wide" icon="moon" label={t.label}>
      <div className="explore-wide__text">
        <h2>{moonName(phase, language)}</h2>
        <p>
          {t.lit(Math.round(moonLight(phase) * 100))}. {moonHint(phase, language)}.
        </p>
        <button type="button" className="explore-link" onClick={onMonth}>
          {t.month} <span aria-hidden="true">→</span>
        </button>
      </div>
      <div className="explore-wide__moon">
        <MoonPhoto phase={phase} />
      </div>
    </Panel>
  );
}
