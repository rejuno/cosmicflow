import LoadError from "../../components/agency/LoadError";

// Enquanto as reservas não chegam, ou quando não chegam
export default function BookingsState({
  failed,
  error,
  onRetry,
}: {
  failed: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  return failed ? (
    <div className="card" role="alert">
      <LoadError
        message="Não conseguimos buscar as suas reservas agora."
        error={error}
        onRetry={onRetry}
      />
    </div>
  ) : (
    <p className="card" role="status">
      Buscando as suas reservas…
    </p>
  );
}
