// RECEBER NO LOCAL: a forma de pagamento é o botão. O valor é o da reserva
import { useReceiveInField } from "../../hooks/guide";
import { METHODS } from "../../lib/desk";
import { formatPrice } from "../../lib/format";
import type { PaymentMethod, Person } from "../../services/types";
import OfficeDialog from "../Office/OfficeDialog";
import type { Guest } from "./Group";

type Props = { me: Person; nightId: string; guest: Guest; onClose: () => void };

export default function Receive({ me, nightId, guest, onClose }: Props) {
  const { mutate, isPending, error } = useReceiveInField(me, nightId);
  return (
    <OfficeDialog title={`Receber ${formatPrice(guest.totalCents)}`} onClose={onClose}>
      <p>
        De {guest.customer.name}. Toque na forma de pagamento depois de conferir que o valor chegou.
      </p>
      <div className="big-choices">
        {(Object.keys(METHODS) as PaymentMethod[]).map((method) => (
          <button
            key={method}
            type="button"
            className="big-button"
            disabled={isPending}
            onClick={() => mutate({ bookingId: guest.id, method }, { onSuccess: onClose })}
          >
            {METHODS[method]}
          </button>
        ))}
      </div>
      <p role="status">{isPending && "Salvando…"}</p>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
      <button type="button" className="btn" onClick={onClose}>
        Voltar
      </button>
    </OfficeDialog>
  );
}
