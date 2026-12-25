// Enquanto as reservas não chegam, ou quando não chegam
export default function BookingsState({
  failed,
  onRetry,
}: {
  failed: boolean;
  onRetry: () => void;
}) {
  return failed ? (
    <div className="card" role="alert">
      <p>Não conseguimos buscar as suas reservas agora.</p>
      <button type="button" className="btn" onClick={onRetry}>
        Tentar de novo
      </button>
    </div>
  ) : (
    <p className="card" role="status">
      Buscando as suas reservas…
    </p>
  );
}
