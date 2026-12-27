/*
 * O RECADO AO GRUPO (regra 17): o texto pronto, e um botão que abre o WhatsApp de cada pessoa.
 * O sistema não envia nada. Um robô de envio custa caro e pede o cadastro da agência na Meta.
 */
import { useState } from "react";
import { TOURS } from "../../content/tours";
import { formatHour } from "../../lib/format";
import { MESSAGE_SIZE, TEMPLATES, whatsappLink } from "../../lib/whatsapp";
import type { NightDetail, Person } from "../../services/types";
import OfficeDialog from "../Office/OfficeDialog";
import SelectField from "../../components/agency/SelectField";

type Props = { me: Person; night: NightDetail; onClose: () => void };

export default function GroupMessage({ me, night, onClose }: Props) {
  const meeting = TOURS.find(({ slug }) => slug === night.tour.slug)?.meeting;
  const facts = {
    guide: me.name.split(" ")[0]!,
    tour: night.tour.name,
    hour: formatHour(night.startsAt),
    meeting: meeting ? `${meeting.place}. ${meeting.text}` : `${night.place.name}.`,
  };
  const [template, setTemplate] = useState<string>(TEMPLATES[0].id);
  const [text, setText] = useState(() => TEMPLATES[0].write(facts));
  const [opened, setOpened] = useState<string[]>([]);
  // Na demonstração os telefones são inventados, e poderiam ser de alguém: o WhatsApp abre sem número
  const demo = me.demoUntil !== null;
  const ready = text.trim() !== "";

  return (
    <OfficeDialog title="Recado ao grupo" onClose={onClose}>
      <SelectField
        name="template"
        label="Modelo"
        value={template}
        onSelect={(id) => {
          setTemplate(id);
          setText(TEMPLATES.find((option) => option.id === id)!.write(facts));
        }}
      >
        {TEMPLATES.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </SelectField>
      <div className="field">
        <label htmlFor="group-text">Mensagem</label>
        <textarea
          id="group-text"
          rows={6}
          maxLength={MESSAGE_SIZE}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <p className="office-dialog__note">
        {demo
          ? "Na demonstração os telefones são inventados: o WhatsApp abre sem escolher a pessoa."
          : "O WhatsApp abre com o texto pronto. Quem envia é você, uma conversa de cada vez."}
      </p>
      <ul className="message-list">
        {night.bookings.map(({ id, customer }) => (
          <li key={id}>
            <b>{customer.name}</b>
            {!customer.phone ? (
              <span>Sem telefone</span>
            ) : ready ? (
              <a
                className="btn"
                href={whatsappLink(demo ? "" : customer.phone, text.trim())}
                target="_blank"
                rel="noreferrer"
                aria-label={`Abrir o WhatsApp de ${customer.name}${opened.includes(id) ? ", já aberto" : ""}`}
                onClick={() => setOpened([...opened, id])}
              >
                {opened.includes(id) ? "Aberto ✓" : "Abrir o WhatsApp"}
              </a>
            ) : (
              <span>Escreva o recado</span>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="btn" onClick={onClose}>
        Fechar
      </button>
    </OfficeDialog>
  );
}
