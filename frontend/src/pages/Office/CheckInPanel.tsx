/*
 * RECEBER NO LOCAL E MARCAR PRESENÇA. O valor é o da reserva, e quem confere tudo é o servidor.
 * Aparece a partir do dia do passeio.
 */
import { useRef } from "react";
import { useCheckIn } from "../../hooks/desk";
import { METHODS } from "../../lib/desk";
import { formatMoment, formatPrice } from "../../lib/format";
import type { Attendance, CheckIn, Payment, PaymentMethod, Person } from "../../services/types";

type Props = {
  me: Person;
  booking: {
    id: string;
    totalCents: number;
    attendance: Attendance | null;
    payment: Payment | null;
    customer: { name: string };
  };
};

function stateText({ attendance, payment }: Props["booking"]) {
  if (payment) {
    const { amountCents, method, receivedBy, date } = payment;
    return `Pago: ${formatPrice(amountCents)}, ${METHODS[method]}. Recebido por ${receivedBy} em ${formatMoment(date)}`;
  }
  if (attendance === "missed") return "Faltou";
  return attendance === "came" ? "Chegou, falta pagar" : "Ainda não marcado";
}

export default function CheckInPanel({ me, booking }: Props) {
  const { id, totalCents, attendance, payment, customer } = booking;
  const { mutate, isPending, error } = useCheckIn(me, id);
  const state = useRef<HTMLParagraphElement>(null);

  const act = (label: string, action: CheckIn, tone = "") => (
    <button
      type="button"
      className={`btn ${tone}`}
      disabled={isPending}
      // O botão some quando dá certo: o foco vai para o texto que conta como ficou
      onClick={() => mutate(action, { onSuccess: () => state.current?.focus() })}
    >
      {label}
    </button>
  );

  return (
    <div className="check-in" role="group" aria-label={`Pagamento e presença de ${customer.name}`}>
      <p ref={state} tabIndex={-1} className="check-in__state">
        {isPending ? "Salvando…" : stateText(booking)}
      </p>
      {payment ? (
        <div className="check-in__buttons">{act("Desfazer pagamento", { kind: "undo" })}</div>
      ) : (
        <>
          {attendance !== "missed" && (
            <div className="check-in__buttons">
              <span>Receber {formatPrice(totalCents)} em</span>
              {(Object.keys(METHODS) as PaymentMethod[]).map((method) => (
                <span key={method}>
                  {act(METHODS[method], { kind: "receive", method }, "btn--primary")}
                </span>
              ))}
            </div>
          )}
          <div className="check-in__buttons">
            {attendance !== "came" && act("Marcar chegada", { kind: "mark", attendance: "came" })}
            {attendance !== "missed" && act("Marcar falta", { kind: "mark", attendance: "missed" })}
            {attendance && act("Apagar marca", { kind: "mark", attendance: null })}
          </div>
        </>
      )}
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </div>
  );
}
