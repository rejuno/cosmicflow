import Astronautas from "./pages/Astronautas";
import Lua from "./pages/Lua";
import CeuLocal from "./pages/CeuLocal";
import DataComemorativa from "./pages/DataComemorativa";
import CalendarioLunar from "./pages/CalendarioLunar";
import { NOINDEX } from "./lib/meta";

// Mostra de onde o projeto veio, mas não disputa a busca com a Trilha Celeste
export const meta = () => [{ title: "Cosmic Day" }, NOINDEX];

// O dashboard depende de quem visita (idioma, data de hoje, localização), então é montado no
// navegador. O HTML pronto leva a moldura, e esta área fica reservada até o JavaScript chegar.
export async function clientLoader() {
  return null;
}
clientLoader.hydrate = true as const;

export function HydrateFallback() {
  return <div className="min-h-screen" />;
}

export default function Dashboard() {
  return (
    <div className="containerDashboard flex flex-col 2xl:flex-col-reverse justify-center p-3 lg:justify-end items-center w-full lg:px-12">
      <div className="flex flex-col 2xl:flex-row w-full gap-x-20 gap-y-8 pb-10 2xl:pb-0">
        <div className="flex flex-col gap-x-8 gap-y-8 2xl:gap-y-5 order-2 2xl:order-1">
          <Astronautas />
          <Lua />
          <CeuLocal />
        </div>

        <div className="container-infos-2 w-full flex flex-col justify-between gap-8 2xl:gap-4 2xl:pb-0 order-1 2xl:order-2">
          <DataComemorativa />
          <CalendarioLunar />
        </div>
      </div>
    </div>
  );
}
