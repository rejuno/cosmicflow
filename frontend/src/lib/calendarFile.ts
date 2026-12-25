/*
 * O ARQUIVO .ics, que o Google Agenda, o Outlook e o celular sabem abrir.
 * O formato pede linhas separadas por CRLF e uma barra antes de vírgula, ponto e vírgula e barra.
 */
type Event = {
  id: string;
  title: string;
  place: string;
  description: string;
  start: string;
  end: string;
};

const stamp = (instant: string) => new Date(instant).toISOString().replace(/[-:]|\.\d+/g, "");
const escape = (text: string) => text.replace(/[,;\\]/g, "\\$&").replace(/\n/g, "\\n");

export const calendarFile = ({ id, title, place, description, start, end }: Event, now: string) =>
  [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Trilha Celeste//Reservas//PT",
    "BEGIN:VEVENT",
    `UID:${id}@trilhaceleste.example`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(title)}`,
    `LOCATION:${escape(place)}`,
    `DESCRIPTION:${escape(description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");

export function downloadCalendarFile(name: string, content: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type: "text/calendar" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
