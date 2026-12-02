/*
 * REDE DE SEGURANÇA: aparece se alguma página "quebrar" (erro inesperado no React).
 * Substitui a tela inteira, então é simples de propósito: não depende do layout.
 * Sem ela, um erro deixaria a tela em branco.
 */
import { useEffect } from "react";
import { useRouteError } from "react-router";
import { useLanguage } from "../../hooks/useLanguage";

const texts = {
  pt: { title: "Algo deu errado", message: "Tente recarregar a página.", reload: "Recarregar" },
  en: { title: "Something went wrong", message: "Try reloading the page.", reload: "Reload" },
  es: { title: "Algo salió mal", message: "Intenta recargar la página.", reload: "Recargar" },
  ja: {
    title: "問題が発生しました",
    message: "ページを再読み込みしてください。",
    reload: "再読み込み",
  },
};

export default function RouteError() {
  const error = useRouteError();
  const t = texts[useLanguage()];

  // O detalhe técnico vai para o console (para quem desenvolve), não para a tela
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section
      role="alert"
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-primary px-6 text-center text-white"
    >
      <span className="text-6xl" aria-hidden="true">
        ☄️
      </span>
      <h1 className="font-cinzel text-3xl font-bold">{t.title}</h1>
      <p className="font-sora text-lg">{t.message}</p>
      <button
        type="button"
        onClick={() => window.location.assign("/")}
        className="mt-2 rounded-lg border border-white px-5 py-2 font-sora hover:bg-white hover:text-primary transition-colors"
      >
        {t.reload}
      </button>
    </section>
  );
}
