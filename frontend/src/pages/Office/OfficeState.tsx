import LoadError from "../../components/agency/LoadError";

type Props = { failed: boolean; error: Error | null; onRetry: () => void };

// Enquanto a agenda não chega, ou quando não chega
export default function OfficeState({ failed, error, onRetry }: Props) {
  return failed ? (
    <div className="card" role="alert">
      <LoadError message="Não conseguimos buscar a agenda agora." error={error} onRetry={onRetry} />
    </div>
  ) : (
    <p className="card" role="status">
      Buscando a agenda…
    </p>
  );
}
