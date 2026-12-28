/*
 * QUANDO OS DADOS NÃO CHEGAM: o que falhou, o código do erro e o botão de tentar de novo.
 * O código é o número do pedido: com ele, dá para achar o problema no registro do servidor.
 */
import { COMMON } from "../../content/texts/common";
import { useTexts } from "../../hooks/useSite";
import { ApiError } from "../../services/api";

export function ErrorCode({ error }: { error: Error | null }) {
  const t = useTexts(COMMON);
  if (!(error instanceof ApiError) || !error.code) return null;
  return (
    <small className="error-code">
      {t.errorCode} <b>{error.code}</b>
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
  const t = useTexts(COMMON);
  return (
    <>
      <p>{message}</p>
      <ErrorCode error={error} />
      <button type="button" className="btn" onClick={onRetry}>
        {t.retry}
      </button>
    </>
  );
}
