/* Os dois títulos grandes. scenes/clouds.ts troca um pelo outro atrás das nuvens. */
import Film from "./Film";
import Emphasis, { RisingTitle } from "../../components/agency/Emphasis";
import Ridges from "../../components/agency/Ridges";
import { HOME } from "../../content/texts/home";
import { useTexts } from "../../hooks/useSite";
import SkyScoreTab from "./SkyScoreTab";

export default function Stage() {
  const t = useTexts(HOME).stage;
  return (
    <section className="stage" aria-label={t.label}>
      <div className="stage__pin">
        <div className="scene scene--1">
          <Film />
          <div className="scene__text">
            <h1 className="giant-title">
              <RisingTitle text={t.title} />
            </h1>
            <p>{t.text}</p>
          </div>
        </div>
        <div className="scene scene--2">
          <Ridges />
          <div className="scene__text">
            <h2 className="giant-title">
              <Emphasis text={t.above} />
            </h2>
            <p>{t.aboveText}</p>
          </div>
        </div>
        <SkyScoreTab />
      </div>
    </section>
  );
}
