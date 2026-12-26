/*
 * QUANDO OS DADOS NÃO CHEGAM: o que falhou, o código do erro e o botão de tentar de novo.
 * O código é o número do pedido: com ele, dá para achar o problema no registro do servidor.
 */
import { ApiError } from "../../services/api";

export function ErrorCode({ error }: { error: Error | null }) {
  if (!(error instanceof ApiError) || !error.code) return null;
  return (
    <small className="error-code">
      Código do erro: <b>{error.code}</b>
    </small>
  );
}

export default function LoadError({
  message,
  error,
  onRetry,
}: {
  message: string;
  error: Error | null;
  onRetry: () => void;
}) {
  return (
    <>
      <p>{message}</p>
      <ErrorCode error={error} />
      <button type="button" className="btn" onClick={onRetry}>
        Tentar de novo
      </button>
    </>
  );
}
