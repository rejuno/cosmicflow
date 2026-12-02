import { useEffect, useState } from "react";
import ErrorMessage from "../../components/ErrorMessage/ErrorMessage";
import { useLanguage } from "../../hooks/useLanguage";
import { useSkyChartQuery } from "../../hooks/queries";

const geoTexts = {
  pt: { unsupported: "Geolocalização não suportada", denied: "Localização negada" },
  en: { unsupported: "Geolocation not supported", denied: "Location denied" },
  es: { unsupported: "Geolocalización no compatible", denied: "Ubicación denegada" },
  ja: { unsupported: "位置情報に対応していません", denied: "位置情報が拒否されました" },
};

// Arredonda para 2 casas (~1 km): o céu é o mesmo e a chave do cache fica estável
const round = (n: number) => Math.round(n * 100) / 100;

export default function CeuLocal() {
  const language = useLanguage();
  // A localização vem do navegador, não do backend: continua com useEffect
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [geoError, setGeoError] = useState<"unsupported" | "denied" | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoError("unsupported");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) =>
        setCoords({ lat: round(position.coords.latitude), lon: round(position.coords.longitude) }),
      (err) => {
        console.error(err);
        setGeoError("denied");
      },
    );
  }, []);

  // O mapa do céu, sim, é dado do backend: TanStack Query
  const { data, isError, isFetching, refetch } = useSkyChartQuery(coords);
  const imageUrl = data?.imageUrl ?? null;
  const loading = !geoError && (coords === null || (isFetching && !imageUrl));
  // O backend respondeu, mas sem imagem: também é erro, com nova tentativa
  const apiError = !isFetching && (isError || (data !== undefined && !imageUrl));

  return (
    <div className="relative w-full h-60 overflow-hidden rounded-xl bg-primary/10 border border-white/20 shadow-inner">
      {/* --- ESTADO: CARREGANDO (ÓRBITA) --- */}
      {loading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/20 backdrop-blur-sm transition-all duration-500">
          <div className="relative flex items-center justify-center">
            {/* Órbita */}
            <div className="absolute w-12 h-12 border border-primary/20 rounded-full"></div>
            {/* Planeta Girando */}
            <div className="absolute w-12 h-12 border-t-2 border-primary rounded-full animate-spin"></div>
            {/* Núcleo Pulsante */}
            <div className="w-3 h-3 bg-primary rounded-full shadow-[0_0_12px_#your-primary-color] animate-pulse"></div>
          </div>
        </div>
      )}

      {/* --- ESTADO: ERRO --- */}
      {/* Localização negada: tentar de novo não resolve, então sem botão */}
      {geoError && (
        <ErrorMessage message={geoTexts[language][geoError]} className="absolute inset-0" />
      )}
      {apiError && <ErrorMessage onRetry={() => refetch()} className="absolute inset-0" />}

      {/* --- ESTADO: SUCESSO --- */}
      {imageUrl && (
        <img
          src={imageUrl}
          alt="Céu local"
          className={`w-full h-full object-cover transition-opacity duration-1000 ${loading ? "opacity-0" : "opacity-100"}`}
        />
      )}

      {/* Overlay de gradiente para dar profundidade à imagem */}
      {!loading && imageUrl && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
      )}
    </div>
  );
}
