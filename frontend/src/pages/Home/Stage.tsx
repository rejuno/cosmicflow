/* Os dois títulos grandes. scenes/clouds.ts troca um pelo outro atrás das nuvens. */
import Film from "./Film";
import RisingWords from "../../components/agency/RisingWords";
import SkyScoreTab from "./SkyScoreTab";

function Ridges() {
  return (
    <>
      <svg
        className="ridges"
        viewBox="0 0 1440 320"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <path
          fill="#1a1440"
          d="M0 210 80 196 150 150 300 142 340 168 430 176 520 120 700 112 742 150 860 168 960 134 1120 126 1170 160 1300 172 1440 140V320H0Z"
        />
      </svg>
      <svg
        className="ridges"
        viewBox="0 0 1440 320"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <path
          fill="#0b0820"
          d="M0 268 120 258 210 226 360 220 410 250 560 262 700 256 840 268 980 252 1060 214 1250 206 1310 236 1440 246V320H0Z"
        />
        <g transform="translate(700 257)">
          <path d="M-70 4 -44 -32 -18 4Z" fill="#f2c77a" />
          <path d="M-44 -32 -18 4H-36Z" fill="#c98a5c" />
          {/* A silhueta de onde sai o telescópio 3D */}
          <g data-telescope-outline transform="translate(-150 2)">
            <path d="M20 4 30 -20 40 4M30 -20V4" stroke="#0b0820" strokeWidth="3" fill="none" />
            <path d="M14 -10 48 -36" stroke="#0b0820" strokeWidth="8" strokeLinecap="round" />
          </g>
        </g>
      </svg>
    </>
  );
}

export default function Stage() {
  return (
    <section className="stage" aria-label="Apresentação">
      <div className="stage__pin">
        <div className="scene scene--1">
          <Film />
          <div className="scene__text">
            <h1 className="giant-title">
              <RisingWords text="Passeios para ver" />{" "}
              <em>
                <RisingWords text="estrelas" from={3} />
              </em>
              <RisingWords text=", na noite certa" from={3} />
            </h1>
            <p>Astroturismo na Chapada dos Veadeiros</p>
          </div>
        </div>
        <div className="scene scene--2">
          <Ridges />
          <div className="scene__text">
            <h2 className="giant-title">
              Acima das nuvens, <em>o céu inteiro</em>
            </h2>
            <p>A gente lê as nuvens, o escuro e a Lua para levar você na melhor noite.</p>
          </div>
        </div>
        <SkyScoreTab />
      </div>
    </section>
  );
}
