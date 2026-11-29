import { useEffect, useState } from "react";
import Button from "../../components/Buttons/Buttons";
import Modal from "../../components/Modal/Modal";

type NasaApod = {
  date: string;
  title: string;
  explanation: string;
  url: string;
  media_type: "image" | "video";
};

type Language = "pt" | "en" | "es" | "ja";

export default function DataComemorativa() {
  const [data, setData] = useState<NasaApod | null>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");

  // ESTADO PARA FORÇAR O COMPONENTE A ATUALIZAR QUANDO O BOTÃO FOR CLICADO
  const [isDarkMode, setIsDarkMode] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const [language] = useState<Language>(() => {
    const browserLang = navigator.language.split("-")[0];
    const supported: Language[] = ["pt", "en", "es", "ja"];
    return supported.includes(browserLang as Language) ? (browserLang as Language) : "en";
  });

  // Listener para detectar quando o seu botão no Header muda a classe do HTML
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDarkMode(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_BACKEND_URL}/api/apod?lang=${language}`,
        );
        if (!response.ok) {
          throw new Error(`Backend respondeu ${response.status}`);
        }
        const json: NasaApod = await response.json();
        setData(json);
        setStatus("success");
      } catch (err) {
        console.error(err);
        setStatus("error");
      }
    }

    fetchData();
  }, [language]);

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
    pt: { loading: "Carregando...", error: "Erro 🚀", btnOpen: "Leia mais", btnClose: "Fechar" },
    en: { loading: "Loading...", error: "Error 🚀", btnOpen: "Read more", btnClose: "Close" },
    es: { loading: "Cargando...", error: "Error 🚀", btnOpen: "Leer más", btnClose: "Cerrar" },
    ja: { loading: "読み込み中...", error: "エラー 🚀", btnOpen: "もっと読む", btnClose: "閉じる" },
  };

  if (status === "loading") return <p>{uiLabels[language].loading}</p>;
  if (status === "error" || !data) return <p>{uiLabels[language].error}</p>;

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
