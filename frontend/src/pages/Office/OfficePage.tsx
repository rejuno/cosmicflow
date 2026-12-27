// A MOLDURA DAS TELAS DA AGÊNCIA: foto de fundo, título e conteúdo
import type { ReactNode } from "react";
import Photo from "../../components/agency/Photo";
import { photoUrl } from "../../content/photos";
import "./office.css";

type Props = { title: string; subtitle: string; action?: ReactNode; children?: ReactNode };

export default function OfficePage({ title, subtitle, action, children }: Props) {
  return (
    <div className="screen screen--office">
      <Photo src={photoUrl("via-lactea-parque")} alt="" className="screen__banner" />
      <div className="screen__side">
        <header className="screen__title">
          <h1>{title}</h1>
          <p>{subtitle}</p>
          {action}
        </header>
        {children}
      </div>
    </div>
  );
}
