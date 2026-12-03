import { useEffect, useState } from "react";
import Modal from "../../components/Modal/Modal";
import Button from "../../components/Buttons/Buttons";
import ErrorMessage from "../../components/ErrorMessage/ErrorMessage";
import { useLanguage } from "../../hooks/useLanguage";
import { useApodQuery } from "../../hooks/queries";
import { useTheme } from "../../contexts/ThemeContext";

const i18n = {
  pt: {
    weekDays: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"],
    months: [
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
      "Maio",
      "Junho",
      "Julho",
      "Agosto",
      "Setembro",
      "Outubro",
      "Novembro",
      "Dezembro",
    ],
    btnFechar: "Fechar",
    loadingDay: "Carregando",
    cancel: "Cancelar",
    escHint: "ou tecle Esc",
    monthLabel: "Mês",
    yearLabel: "Ano",
    locale: "pt-BR",
    prev: "Mês anterior",
    next: "Próximo mês",
    connector: "de",
    unavailable:
      "Conteúdo indisponível para esta data. A NASA está com instabilidade; tente outra data ou volte mais tarde.",
  },
  en: {
    weekDays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    months: [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],
    btnFechar: "Close",
    loadingDay: "Loading",
    cancel: "Cancel",
    escHint: "or press Esc",
    monthLabel: "Month",
    yearLabel: "Year",
    locale: "en-US",
    prev: "Previous month",
    next: "Next month",
    connector: "",
    unavailable:
      "Content unavailable for this date. NASA is having issues; try another date or come back later.",
  },
  es: {
    weekDays: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"],
    months: [
      "Enero",
      "Febrero",
      "Marzo",
      "Abril",
      "Mayo",
      "Junio",
      "Julio",
      "Agosto",
      "Septiembre",
      "Octubre",
      "Noviembre",
      "Diciembre",
    ],
    btnFechar: "Cerrar",
    loadingDay: "Cargando",
    cancel: "Cancelar",
    escHint: "o pulsa Esc",
    monthLabel: "Mes",
    yearLabel: "Año",
    locale: "es-ES",
    prev: "Mes anterior",
    next: "Próximo mes",
    connector: "de",
    unavailable:
      "Contenido no disponible para esta fecha. La NASA tiene problemas; prueba otra fecha o vuelve más tarde.",
  },
  ja: {
    weekDays: ["日", "月", "火", "水", "木", "金", "土"],
    months: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
    btnFechar: "閉じる",
    loadingDay: "読み込み中",
    cancel: "キャンセル",
    escHint: "またはEscキー",
    monthLabel: "月",
    yearLabel: "年",
    locale: "ja-JP",
    prev: "前月",
    next: "来月",
    connector: "",
    unavailable:
      "この日のコンテンツは利用できません。NASA側で問題が発生しています。別の日付を試すか、後でもう一度お試しください。",
  },
};

function getMonthInfo(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return { firstDay, daysInMonth };
}

function createLocalDate(year: number, month: number, day: number) {
  return new Date(year, month, day, 12);
}

// Primeiro APOD da história. Antes disso não há conteúdo (o backend responde 400).
const FIRST_APOD = "1995-06-16";
const FIRST_YEAR = 1995;
const FIRST_MONTH = 5; // junho (os meses do JavaScript começam em 0)

// Mês como número único (ano * 12 + mês): facilita comparar e somar meses
const monthIndex = (year: number, month: number) => year * 12 + month;

export default function CalendarioLunar() {
  const today = new Date();
  const todayLocal = createLocalDate(today.getFullYear(), today.getMonth(), today.getDate());

  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  // Dia escolhido (AAAA-MM-DD). null = modal fechado e nada para buscar.
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const language = useLanguage();
  const texts = i18n[language];
  const { isDark } = useTheme();

  // Dia já visto vem do cache na hora; dia novo é buscado no backend
  const { data, isPending, isFetching, isError, refetch } = useApodQuery(language, selectedDate);
  const loading = selectedDate !== null && (isPending || (isError && isFetching));
  const openModal = selectedDate !== null && !loading;
  // Fechar o modal e cancelar o carregamento são a mesma coisa: "não quero mais esse dia".
  // A busca termina em segundo plano e fica no cache; se voltar ao dia, abre na hora.
  const closeModal = () => setSelectedDate(null);

  // Esc cancela enquanto carrega (com o modal aberto, o próprio modal cuida do Esc)
  useEffect(() => {
    if (!loading) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedDate(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [loading]);

  // Clicar num dia: escolhe esse dia, ou cancela se ele já estava carregando
  function handleDayClick(date: string) {
    setSelectedDate((current) => (current === date && loading ? null : date));
  }

  // "14 de jul." / "Jul 14" / "7月14日", para a linha de status
  const loadingLabel = selectedDate
    ? new Date(`${selectedDate}T12:00:00Z`).toLocaleDateString(texts.locale, {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })
    : "";

  const { firstDay, daysInMonth } = getMonthInfo(year, month);

  // Limites do calendário: de junho/1995 até o mês atual
  const minIndex = monthIndex(FIRST_YEAR, FIRST_MONTH);
  const maxIndex = monthIndex(today.getFullYear(), today.getMonth());
  const currentIndex = monthIndex(year, month);
  const yearsRange = Array.from(
    { length: today.getFullYear() - FIRST_YEAR + 1 },
    (_, i) => FIRST_YEAR + i,
  );

  // Vai para um mês (como número único), respeitando os limites.
  // Calcula ano e mês JUNTOS e atualiza os dois uma vez só. Antes, o setYear ficava
  // dentro do setMonth; o StrictMode roda essas funções 2x e o ano pulava 2 vezes.
  function goTo(index: number) {
    const clamped = Math.min(Math.max(index, minIndex), maxIndex);
    setYear(Math.floor(clamped / 12));
    setMonth(clamped % 12);
  }

  return (
    <>
      {/* --- CONTAINER PRINCIPAL --- */}
      <section className="relative w-full mx-auto p-5 rounded-2xl space-y-6 bg-primary/20 backdrop-blur-lg border border-white/30 shadow-lg transition-all duration-500">
        {/* HEADER */}
        <div className="flex flex-col p-0 2xl:flex-row items-center gap-4 2xl:gap-2 justify-between 2xl:px-14">
          <h1
            className={`text-2xl 2xl:text-3xl font-bold font-cinzel transition-colors duration-500 ${isDark ? "text-secondary" : "text-primary"}`}
          >
            {texts.months[month]} {texts.connector} {year}
          </h1>

          <div className="flex items-center gap-0 2xl:gap-2">
            <button
              type="button"
              onClick={() => goTo(currentIndex - 1)}
              disabled={currentIndex <= minIndex}
              aria-label={texts.prev}
              className={`bg-transparent text-lg border-none cursor-pointer hover:scale-125 transition-transform disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:scale-100 ${isDark ? "text-secondary" : "text-primary"}`}
            >
              ◀
            </button>
            <select
              value={month}
              aria-label={texts.monthLabel}
              onChange={(e) => goTo(monthIndex(year, Number(e.target.value)))}
              className={`text-2xl bg-transparent font-sora rounded-lg px-3 py-2 border-none focus:ring-0 outline-none ${isDark ? "text-secondary" : "text-primary"}`}
            >
              {texts.months.map((m, i) => {
                // Meses fora do limite (antes de jun/1995 ou no futuro) ficam desabilitados
                const index = monthIndex(year, i);
                return (
                  <option
                    key={m}
                    value={i}
                    disabled={index < minIndex || index > maxIndex}
                    className="text-black"
                  >
                    {m}
                  </option>
                );
              })}
            </select>
            <select
              value={year}
              aria-label={texts.yearLabel}
              // Trocar o ano mantém o mês; se ele sair do limite, ajusta para o mais próximo
              onChange={(e) => goTo(monthIndex(Number(e.target.value), month))}
              className={`bg-transparent text-2xl font-sora rounded-lg px-3 py-2 border-none focus:ring-0 outline-none ${isDark ? "text-secondary" : "text-primary"}`}
            >
              {yearsRange.map((y) => (
                <option key={y} value={y} className="text-black">
                  {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => goTo(currentIndex + 1)}
              disabled={currentIndex >= maxIndex}
              aria-label={texts.next}
              className={`bg-transparent text-lg border-none cursor-pointer hover:scale-125 transition-transform disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:scale-100 ${isDark ? "text-secondary" : "text-primary"}`}
            >
              ▶
            </button>
          </div>
        </div>

        {/* LINHA DE STATUS: altura fixa, para o calendário não "pular" quando ela aparece.
            aria-live avisa leitores de tela que começou a carregar. */}
        <div
          aria-live="polite"
          className={`h-6 -my-3 flex items-center justify-center gap-3 font-sora text-sm ${isDark ? "text-secondary" : "text-primary"}`}
        >
          {loading && (
            <>
              <span className="animate-pulse">
                {texts.loadingDay} {loadingLabel}…
              </span>
              <button
                type="button"
                onClick={closeModal}
                className="underline underline-offset-2 hover:opacity-70"
              >
                {texts.cancel}
              </button>
              <span className="hidden md:inline opacity-60">{texts.escHint}</span>
            </>
          )}
        </div>

        {/* DIAS DA SEMANA */}
        <div className="grid grid-cols-7 text-center font-bold text-xl 2xl:text-2xl text-primary font-sora bg-light p-2 rounded-t-lg">
          {texts.weekDays.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        {/* CALENDÁRIO GRID */}
        <div className="grid grid-cols-7 gap-y-6 gap-x-2 min-h-[330px] text-xl 2xl:text-3xl font-sora font-extrabold">
          {Array.from({ length: 42 }).map((_, index) => {
            const dayNumber = index - firstDay + 1;
            if (dayNumber < 1 || dayNumber > daysInMonth) return <div key={index} />;

            const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNumber).padStart(2, "0")}`;
            const isToday =
              year === today.getFullYear() &&
              month === today.getMonth() &&
              dayNumber === today.getDate();
            // Sem conteúdo: dias futuros e dias antes do primeiro APOD
            const isFuture = createLocalDate(year, month, dayNumber) > todayLocal;
            const isUnavailable = isFuture || dateStr < FIRST_APOD;

            // --- Lógica de Estilo: Totalmente transparente por padrão ---
            let dayStyle = isDark
              ? "bg-transparent text-white hover:bg-secondary hover:text-primary"
              : "bg-transparent text-primary hover:bg-primary hover:text-white";

            if (isToday) {
              dayStyle = "bg-light text-primary font-bold shadow-md scale-110";
            }
            if (isUnavailable) {
              dayStyle = isDark
                ? "bg-transparent text-white/20 cursor-not-allowed"
                : "bg-transparent text-primary/30 cursor-not-allowed";
            }

            // Só o dia clicado mostra que está carregando; os outros continuam clicáveis
            const isLoadingDay = loading && selectedDate === dateStr;

            return (
              <button
                key={dateStr}
                onClick={() => handleDayClick(dateStr)}
                disabled={isUnavailable}
                aria-busy={isLoadingDay}
                className={`relative h-10 w-10 mx-auto rounded-xl flex items-center justify-center transition-all duration-300 border-none outline-none focus:ring-0 ${dayStyle}`}
              >
                {dayNumber}
                {isLoadingDay && (
                  <span
                    aria-hidden="true"
                    className={`absolute -inset-1.5 rounded-full border-2 border-t-transparent animate-spin pointer-events-none ${isDark ? "border-secondary" : "border-primary"}`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* --- MODAL --- */}
      <Modal
        isOpen={openModal}
        onClose={closeModal}
        title={isError ? undefined : data?.title}
        footer={<Button onClick={closeModal} text={texts.btnFechar} />}
      >
        {isError && (
          <ErrorMessage message={texts.unavailable} onRetry={() => refetch()} className="mt-4" />
        )}
        {!isError && data && (
          <>
            {data.media_type === "image" && data.url && (
              <img
                src={data.url}
                alt={data.title}
                className="w-full rounded-lg h-96 object-cover shadow-inner"
              />
            )}
            <p className={`mt-4 font-sora text-xl font-normal whitespace-pre-line text-primary`}>
              {data.explanation}
            </p>
          </>
        )}
      </Modal>
    </>
  );
}
