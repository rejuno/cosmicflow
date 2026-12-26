// Quantas vagas já têm dono, em número e em barra
export default function Seats({
  taken,
  total,
  unit,
}: {
  taken: number;
  total: number;
  unit?: string;
}) {
  return (
    <span className="seats">
      <span>
        {taken} de {total} {unit}
      </span>
      <svg viewBox="0 0 100 5" preserveAspectRatio="none" aria-hidden="true">
        <rect width="100" height="5" />
        <rect width={Math.min((taken / total) * 100, 100)} height="5" />
      </svg>
    </span>
  );
}
