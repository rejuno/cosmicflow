/*
 * PÁGINA 404: endereço que não existe.
 * Fica DENTRO da moldura, então o cabeçalho e o tema continuam aparecendo.
 */
import { Link } from "react-router";
import { useLanguage } from "../../hooks/useLanguage";
import { useTheme } from "../../contexts/ThemeContext";

const texts = {
  pt: {
    title: "Perdido no espaço",
    message: "Esta página não existe ou mudou de órbita.",
    back: "Voltar ao início",
  },
  en: {
    title: "Lost in space",
    message: "This page doesn't exist or has changed orbit.",
    back: "Back to home",
  },
  es: {
    title: "Perdido en el espacio",
    message: "Esta página no existe o cambió de órbita.",
    back: "Volver al inicio",
  },
  ja: {
    title: "宇宙で迷子",
    message: "このページは存在しないか、軌道が変わりました。",
    back: "ホームに戻る",
  },
};

export default function NotFound() {
  const t = texts[useLanguage()];
  const { isDark } = useTheme();
  const color = isDark ? "text-secondary" : "text-primary";

  return (
    <section className="flex flex-col items-center justify-center gap-5 px-6 py-24 text-center">
      <span className="text-6xl" aria-hidden="true">
        🛰️
      </span>
      <h1 className={`font-cinzel text-3xl font-bold ${color}`}>{t.title}</h1>
      <p className={`font-sora text-lg ${color}`}>{t.message}</p>
      <Link
        to="/"
        className="mt-2 rounded-lg bg-primary px-5 py-2 font-sora text-white hover:opacity-90 transition-opacity"
      >
        {t.back}
      </Link>
    </section>
  );
}
