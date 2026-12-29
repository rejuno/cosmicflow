/*
 * MENSAGENS: os e-mails da agência, para ler aqui mesmo. A escolhida fica no endereço.
 * No celular, aparece a lista ou a mensagem, uma de cada vez.
 */
import LoadError from "../../components/agency/LoadError";
import { useEffect, useRef } from "react";
import { Navigate } from "react-router";
import { LineIcon } from "../../components/agency/icons";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { useMessagesQuery } from "../../hooks/messages";
import { useAccount } from "../../hooks/useAccount";
import { useUrlParams } from "../../hooks/useUrlParams";
import { formatHour, formatShortDate, toBrasiliaDate } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import type { Message } from "../../services/types";
import "./messages.css";

export const meta = () =>
  agencyMeta({
    title: "Mensagens · Trilha Celeste",
    description: "Os e-mails da Trilha Celeste para você.",
    image: "ceu-parque",
  });

const STATUS: Record<Message["status"], string> = {
  pending: "A caminho",
  sent: "Enviado",
  simulated: "Simulado",
  failed: "Não enviado",
};
const NOTICES: Partial<Record<Message["status"], string>> = {
  simulated: "Este é o e-mail que você receberia. Ele só aparece aqui: nada foi enviado.",
  failed: "Não conseguimos entregar no seu e-mail. A mensagem continua aqui.",
};

const formatWhen = (instant: string) =>
  `${formatShortDate(toBrasiliaDate(instant))}, ${formatHour(instant)}`;

// O texto chega sem formatação, como no e-mail. Aqui, os endereços viram links
function Text({ children }: { children: string }) {
  return children.split("\n\n").map((paragraph) => (
    <p key={paragraph}>
      {paragraph.split(/(https?:\/\/\S+)/).map((part, i) =>
        i % 2 ? (
          <a key={part} href={part} className="text-link">
            {part.replace(/^https?:\/\/|\?.*$/g, "")}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  ));
}

function Letter({ message, to, chosen }: { message: Message; to: string; chosen: boolean }) {
  const title = useRef<HTMLHeadingElement>(null);
  // No celular, a lista some ao abrir uma mensagem: o foco vai junto para ela
  useEffect(() => {
    const list = document.querySelector<HTMLElement>(".inbox__list");
    if (chosen && !list?.offsetParent) title.current?.focus();
  }, [chosen, message.id]);

  const { status, subject, date, text } = message;
  return (
    <article className="inbox__letter card">
      <SiteLink to={LINKS.messages} className="inbox__back">
        <LineIcon name="site" />
        Todas as mensagens
      </SiteLink>
      <header>
        <h2 ref={title} tabIndex={-1}>
          {subject}
        </h2>
        <p>
          Para {to}
          <br />
          <time dateTime={date}>{formatWhen(date)}</time>
        </p>
      </header>
      {NOTICES[status] && <p className="inbox__notice">{NOTICES[status]}</p>}
      <div className="inbox__text">
        <Text>{text}</Text>
      </div>
    </article>
  );
}

export default function Messages() {
  const { me } = useAccount();
  const id = useUrlParams()?.get("mensagem");
  const { data: messages, error, isError, isFetching, refetch } = useMessagesQuery(me);
  if (me.role !== "customer") return <Navigate to={LINKS.account} replace />;

  const chosen = messages?.find((message) => message.id === id);
  const open = chosen ?? messages?.[0];
  let content;
  if (open) {
    content = (
      <div className={`inbox${chosen ? " inbox--open" : ""}`}>
        <ul className="inbox__list">
          {messages!.map((message) => (
            <li key={message.id}>
              <SiteLink
                to={LINKS.message(message.id)}
                aria-current={message === open ? "true" : undefined}
              >
                <b>{message.subject}</b>
                <span>
                  <time dateTime={message.date}>{formatWhen(message.date)}</time>
                  <span className={`inbox__status inbox__status--${message.status}`}>
                    {STATUS[message.status]}
                  </span>
                </span>
              </SiteLink>
            </li>
          ))}
        </ul>
        <Letter message={open} to={me.email} chosen={Boolean(chosen)} />
      </div>
    );
  } else if (messages) {
    content = (
      <div className="card">
        <h2>Nenhuma mensagem ainda</h2>
        <p>Reserve um passeio, e a confirmação aparece aqui em instantes.</p>
        <SiteLink to={LINKS.tours} className="btn btn--primary">
          Reservar passeio
        </SiteLink>
      </div>
    );
  } else if (isError && !isFetching) {
    content = (
      <div className="card" role="alert">
        <LoadError
          message="Não conseguimos buscar as suas mensagens agora."
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );
  } else {
    content = (
      <p className="card" role="status">
        Buscando as suas mensagens…
      </p>
    );
  }

  return (
    <div className="screen screen--banner">
      <Photo src={photoUrl("ceu-parque")} alt="" className="screen__banner" />
      <div className="screen__side">
        <header className="screen__title">
          <h1>Mensagens</h1>
          <p>Os e-mails da agência para você, em um lugar só.</p>
        </header>
        {content}
      </div>
    </div>
  );
}
