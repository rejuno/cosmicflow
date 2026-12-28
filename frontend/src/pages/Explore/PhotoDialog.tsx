// A FOTO DO DIA DA NASA em tamanho grande, com o texto inteiro. date vazia: a de hoje
import LoadError from "../../components/agency/LoadError";
import Photo from "../../components/agency/Photo";
import { EXPLORE } from "../../content/texts/explore";
import { useApodQuery } from "../../hooks/queries";
import { useFormat, useSiteLanguage } from "../../hooks/useSite";
import SkyDialog from "./SkyDialog";

// "2010-03-03" → a página daquele dia no site da NASA
const originalPage = (date: string) =>
  `https://apod.nasa.gov/apod/ap${date.slice(2).replaceAll("-", "")}.html`;

export default function PhotoDialog({ date, onClose }: { date?: string; onClose: () => void }) {
  const language = useSiteLanguage();
  const t = EXPLORE[language].photo;
  const format = useFormat();
  const { data, error, isFetching, refetch } = useApodQuery(language, date);

  if (!data) {
    return (
      <SkyDialog title={t.label} onClose={onClose}>
        {error && !isFetching ? (
          <LoadError message={t.failed} error={error} onRetry={() => refetch()} />
        ) : (
          <p role="status">{t.loading}</p>
        )}
      </SkyDialog>
    );
  }
  const isImage = data.media_type !== "video" && data.url;
  return (
    <SkyDialog
      title={data.title}
      image={isImage && <Photo src={data.url} alt={data.title} />}
      onClose={onClose}
    >
      <p className="explore-note">{format.longDate(data.date)}</p>
      {data.media_type === "video" && data.url && (
        <p>
          {t.video}{" "}
          <a className="link" href={data.url} target="_blank" rel="noopener noreferrer">
            {t.watch}
          </a>
        </p>
      )}
      <p>{data.explanation}</p>
      <p className="explore-note">
        {t.source} {t.translated}{" "}
        <a href={originalPage(data.date)} target="_blank" rel="noopener noreferrer">
          {t.original}
        </a>
      </p>
    </SkyDialog>
  );
}
