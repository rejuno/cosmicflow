/*
 * MOLDURA DE ENTRAR E CRIAR CONTA: a foto de um lado, o formulário do outro.
 * Quem já entrou não precisa destas telas e segue para a conta. É assim também que a pessoa
 * sai daqui depois de entrar. Quem veio no meio de uma reserva volta para ela.
 * As páginas abertas pelo e-mail são a exceção: servem também para quem já entrou.
 */
import { Navigate, Outlet, ScrollRestoration, useLocation } from "react-router";
import { LogoMark } from "../components/agency/Logo";
import Photo from "../components/agency/Photo";
import SiteLink from "../components/agency/SiteLink";
import { LINKS } from "../content/links";
import { photoUrl } from "../content/photos";
import { useMe } from "../hooks/session";
import { useBookingChoice } from "../hooks/useBookingChoice";
import { withChoice } from "../lib/bookingChoice";
import "../styles/agency.css";
import "../styles/access.css";

export { handle, links } from "./AgencyLayout";

const FROM_EMAIL = [LINKS.newPassword, LINKS.confirmEmail, LINKS.reschedule];

export default function AccessLayout() {
  const fromEmail = FROM_EMAIL.includes(useLocation().pathname.replace(/\/$/, ""));
  const { data: me } = useMe();
  const choice = useBookingChoice();
  if (me && !fromEmail) {
    return <Navigate to={choice ? withChoice(LINKS.book, choice) : LINKS.account} replace />;
  }

  return (
    <div className="trilha access">
      <div className="access__photo">
        <Photo src={photoUrl("ceu-parque")} alt="" />
        <SiteLink to={LINKS.home} className="logo">
          <LogoMark />
          Trilha Celeste
        </SiteLink>
        <div>
          <p className="access__phrase">
            Sua viagem inteira <em>num lugar só</em>
          </p>
          <p>Data, guia, roteiro, previsão do céu e comprovante de cada noite reservada.</p>
        </div>
      </div>
      <main className="access__side">
        <SiteLink to={LINKS.home} className="link access__back">
          ← Voltar ao site
        </SiteLink>
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  );
}
