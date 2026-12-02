/*
 * MENSAGEM DE ERRO AMIGÁVEL, igual em todos os cards.
 * Com onRetry, mostra o botão "Tentar de novo", que busca só aquele dado,
 * sem recarregar a página inteira.
 */
import { useLanguage } from "../../hooks/useLanguage";

const texts = {
  pt: { message: "Não conseguimos carregar agora.", retry: "Tentar de novo" },
  en: { message: "We couldn't load this right now.", retry: "Try again" },
  es: { message: "No pudimos cargarlo ahora.", retry: "Intentar de nuevo" },
  ja: { message: "現在読み込めませんでした。", retry: "もう一度試す" },
};

type Props = {
  onRetry?: () => void;
  message?: string;
  className?: string;
};

export default function ErrorMessage({ onRetry, message, className = "" }: Props) {
  const language = useLanguage();
  const t = texts[language];

  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center gap-3 p-4 text-center ${className}`}
    >
      <span className="text-3xl">🔭</span>
      <p className="font-sora text-sm text-primary/80">{message ?? t.message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-xs uppercase tracking-widest text-primary border border-primary/40 px-3 py-1 rounded hover:bg-primary hover:text-white transition-all"
        >
          {t.retry}
        </button>
      )}
    </div>
  );
}
