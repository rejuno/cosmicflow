import ErrorMessage from "../../components/ErrorMessage/ErrorMessage";
import { useAstronautQuery } from "../../hooks/queries";

export default function Astronauts() {
  const { data: astronaut, isError, isFetching, refetch } = useAstronautQuery();
  const loading = isFetching && !astronaut;

  return (
    <div
      className="group cursor-pointer flex flex-col items-center justify-center transition-all"
      onClick={() =>
        astronaut &&
        window.open(
          `https://www.google.com/search?q=${encodeURIComponent(astronaut.name)}`,
          "_blank",
        )
      }
    >
      <div className="w-64 h-64 relative">
        {/* --- CARREGAMENTO BONITO --- */}
        {loading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-primary/5 rounded-full border border-primary/10 backdrop-blur-sm">
            <div className="relative w-20 h-20">
              {/* Anel Externo */}
              <div className="absolute inset-0 border-2 border-primary/20 rounded-full"></div>
              {/* Órbita Animada */}
              <div className="absolute inset-0 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              {/* Ponto Central (Astronauta em órbita) */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-primary rounded-full animate-pulse shadow-[0_0_15px_rgba(var(--primary-rgb),0.5)]"></div>
            </div>
            <p className="mt-4 text-primary font-cinzel text-[10px] tracking-[0.3em] animate-pulse">
              Buscando Contato...
            </p>
          </div>
        )}

        {/* --- ERRO --- */}
        {!loading && isError && (
          <div
            className="absolute inset-0 rounded-full bg-primary/5 border border-primary/10"
            // O card inteiro abre o Google ao clicar; o botão não deve fazer isso
            onClick={(e) => e.stopPropagation()}
          >
            <ErrorMessage onRetry={() => refetch()} className="h-full" />
          </div>
        )}

        {/* --- CONTEÚDO (IMAGEM + OVERLAY) --- */}
        {astronaut && (
          <>
            {/* IMAGEM COM TRANSICÃO FADE-IN */}
            <img
              src={astronaut.profile_image ?? ""}
              alt={astronaut.name}
              className={`w-full h-full rounded-full object-cover object-top-left transition-opacity duration-1000 ${loading ? "opacity-0" : "opacity-100"}`}
            />

            {/* OVERLAY (Seu Design Original) */}
            {!loading && (
              <div
                className="
                  absolute inset-0
                  rounded-full
                  bg-primary/70
                  flex items-center justify-center
                  text-secondary text-3xl font-bold font-cinzel text-center
                  opacity-0
                  transition-opacity duration-300
                  group-hover:opacity-100
                  px-4
                "
              >
                {astronaut.name}
              </div>
            )}
          </>
        )}
      </div>

      {astronaut && !loading && (
        <a
          href={astronaut.image_credit_url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="mt-3 text-xs font-sora text-primary/70 underline hover:text-primary"
        >
          Foto: Wikimedia Commons
        </a>
      )}
    </div>
  );
}
