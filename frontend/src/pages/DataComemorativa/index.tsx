import { useState } from "react";
import Button from "../../components/Buttons/Buttons";
import Modal from "../../components/Modal/Modal";
import ErrorMessage from "../../components/ErrorMessage/ErrorMessage";
import type { Language } from "../../services/types";
import { useLanguage } from "../../hooks/useLanguage";
import { useApodQuery } from "../../hooks/queries";
import { useTheme } from "../../contexts/ThemeContext";

export default function DataComemorativa() {
  const [open, setOpen] = useState(false);

  const language = useLanguage();
  const { isDark: isDarkMode } = useTheme();
  const { data, isPending, isError, refetch, isFetching } = useApodQuery(language);

  function formatDate(date: string) {
    const [year, month, day] = date.split("-").map(Number);
    const d = new Date(Date.UTC(year, month - 1, day));
    const langMap: Record<Language, string> = {
      pt: "pt-BR",
      en: "en-US",
      es: "es-ES",
      ja: "ja-JP",
    };

    return {
      day: d.toLocaleDateString(langMap[language], { day: "2-digit", timeZone: "UTC" }),
      month: d
        .toLocaleDateString(langMap[language], { month: "short", timeZone: "UTC" })
        .replace(".", "")
        .toUpperCase(),
    };
  }

  const uiLabels = {
    pt: { loading: "Carregando...", btnOpen: "Leia mais", btnClose: "Fechar" },
    en: { loading: "Loading...", btnOpen: "Read more", btnClose: "Close" },
    es: { loading: "Cargando...", btnOpen: "Leer más", btnClose: "Cerrar" },
    ja: { loading: "読み込み中...", btnOpen: "もっと読む", btnClose: "閉じる" },
  };

  // isFetching: enquanto o "Tentar de novo" busca, mostra carregando de novo
  if (isPending || (isError && isFetching)) return <p>{uiLabels[language].loading}</p>;
  if (isError)
    return (
      <ErrorMessage
        onRetry={() => refetch()}
        className="w-full rounded-3xl bg-primary/10 border border-primary/20 py-12"
      />
    );

  const { day, month } = formatDate(data.date);

  return (
    <>
      <section
        className="relative flex items-end w-full rounded-3xl overflow-hidden bg-cover bg-center shadow-[0_4px_12.6px_0_rgba(0,0,0,0.25)]"
        style={{ backgroundImage: data.media_type === "image" ? `url(${data.url})` : "none" }}
      >
        {/* O DESIGN QUE VOCÊ ENVIOU, AGORA REAGINDO AO ESTADO isDarkMode */}
        <div
          className={`w-full backdrop-blur-sm backdrop-brightness-75 px-7 py-12 2xl:p-14 gap-5 flex flex-col items-start transition-all duration-500 ${isDarkMode ? "bg-primary/80" : "bg-primary/70"}`}
        >
          <div
            className={`absolute top-3 right-4 p-3 2xl:top-8 2xl:right-8 2xl:p-4 rounded-lg text-center shadow-[0_4px_12.6px_0_rgba(0,0,0,0.25)] transition-all duration-500 ${isDarkMode ? "bg-primary" : "bg-light"}`}
          >
            <span
              className={`block text-xl 2xl:text-5xl font-sora font-bold ${isDarkMode ? "text-white" : "text-primary"}`}
            >
              {day}
            </span>
            <span
              className={`block text-lg 2xl:text-xl font-sora font-bold tracking-widest ${isDarkMode ? "text-white" : "text-primary"}`}
            >
              {month}
            </span>
          </div>

          <h2 className="text-2xl w-4/5 2xl:w-full 2xl:text-3xl mt-1 font-cinzel font-bold text-secondary line-clamp-2">
            {data.title}
          </h2>

          <p className="mt-2 text-sm 2xl:text-2xl font-semibold font-sora max-w-7xl text-secondary line-clamp-3">
            {data.explanation}
          </p>

          <Button onClick={() => setOpen(true)} text={uiLabels[language].btnOpen} />
        </div>
      </section>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={data.title}
        footer={<Button onClick={() => setOpen(false)} text={uiLabels[language].btnClose} />}
      >
        {data.media_type === "image" && (
          <img src={data.url} alt={data.title} className="w-full rounded-lg h-96 object-cover" />
        )}
        <p className={`mt-4 font-sora text-xl font-normal whitespace-pre-line text-primary`}>
          {data.explanation}
        </p>
      </Modal>
    </>
  );
}
