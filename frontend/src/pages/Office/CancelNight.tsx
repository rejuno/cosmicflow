/*
 * CANCELAR UMA NOITE INTEIRA: mover o grupo para outra ou pedir a cada cliente que escolha.
 * É tudo ou nada: se um cliente não couber na noite nova, o servidor não move ninguém.
 */
import { useState } from "react";
import type { FormEvent } from "react";
import SelectField from "../../components/agency/SelectField";
import { useCancelNight, useNightTargetsQuery } from "../../hooks/reschedule";
import { formatShortDate, plural } from "../../lib/format";
import { nightLabel, REASONS, whyNot } from "../../lib/reschedule";
import { FormError } from "../../services/account";
import type { NightCancelled, NightCancelReason, NightDetail, Person } from "../../services/types";
import OfficeDialog from "./OfficeDialog";
import OfficeState from "./OfficeState";

type Props = {
  me: Person;
  night: NightDetail;
  onClose: () => void;
  onDone: (result: NightCancelled) => void;
};

export default function CancelNight({ me, night, onClose, onDone }: Props) {
  const targets = useNightTargetsQuery(me, night.id);
  const { mutate, isPending, error } = useCancelNight(me, night.id);
  const [reason, setReason] = useState<NightCancelReason>("sky");
  const [moving, setMoving] = useState(false);
  const [picked, setPicked] = useState("");
  const booked = night.bookings.length;
  const nights = targets.data?.data ?? [];
  const fitting = nights.filter(({ fits }) => fits);
  const target = fitting.find(({ id }) => id === picked)?.id ?? fitting[0]?.id ?? "";
  const fields = error instanceof FormError ? error.fields : {};
  const group = plural(night.takenSeats, "pessoa", "pessoas");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutate({ reason, ...(moving && target && { moveTo: target }) }, { onSuccess: onDone });
  }

  return (
    <OfficeDialog title="Cancelar esta noite?" onClose={onClose}>
      <p>
        {night.tour.name}, {formatShortDate(night.date)}.{" "}
        {booked === 0
          ? "Ninguém reservou, então ninguém precisa ser avisado."
          : `${plural(booked, "reserva", "reservas")}, ${group}.`}
      </p>
      <form className="form" method="post" onSubmit={submit}>
        <SelectField
          name="reason"
          label="Motivo"
          value={reason}
          onSelect={(value) => setReason(value as NightCancelReason)}
          error={fields.reason}
        >
          {Object.entries(REASONS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        {booked > 0 && (
          <>
            <fieldset className="choices">
              <legend>O que fazer com as reservas</legend>
              <label>
                <input
                  type="radio"
                  name="mode"
                  checked={!moving}
                  onChange={() => setMoving(false)}
                />
                <span>
                  <b>Cada cliente escolhe a data</b>
                  <small>Eles recebem um link com as noites em que cabem.</small>
                </span>
              </label>
              <label>
                <input
                  type="radio"
                  name="mode"
                  checked={moving}
                  disabled={fitting.length === 0}
                  onChange={() => setMoving(true)}
                />
                <span>
                  <b>Mover todos para outra noite</b>
                  <small>
                    {targets.data && fitting.length === 0
                      ? `Nenhuma das próximas noites recebe o grupo inteiro: ${group}.`
                      : "As vagas ficam guardadas, e cada cliente só confirma."}
                  </small>
                </span>
              </label>
            </fieldset>
            {!targets.data && (
              <OfficeState
                failed={targets.isError && !targets.isFetching}
                error={targets.error}
                onRetry={targets.refetch}
              />
            )}
            {moving && (
              <SelectField
                name="moveTo"
                label="Nova noite"
                value={target}
                onSelect={setPicked}
                error={fields.moveTo}
              >
                {nights.map((option) => (
                  <option key={option.id} value={option.id} disabled={!option.fits}>
                    {nightLabel(option)}
                    {option.fits
                      ? `, ${plural(option.freeSeats, "vaga", "vagas")}`
                      : ` (${whyNot(option)})`}
                  </option>
                ))}
              </SelectField>
            )}
            <p className="office-dialog__note">
              O preço combinado não muda. Quem não responder em 7 dias, ou até o passeio começar,
              perde a vaga e é avisado.
            </p>
          </>
        )}
        {error && (
          <p className="form__error" role="alert">
            {error.message}
          </p>
        )}
        <div className="form__buttons">
          <button type="button" className="btn" onClick={onClose}>
            Voltar
          </button>
          <button type="submit" className="btn btn--danger" disabled={isPending}>
            {isPending
              ? "Cancelando…"
              : booked === 0
                ? "Cancelar noite"
                : "Cancelar noite e avisar"}
          </button>
        </div>
      </form>
    </OfficeDialog>
  );
}
