// A foto real da Lua, com a sombra da fase por cima. O mesmo desenho de components/agency/Moon.tsx
import { useId } from "react";
import { photoUrl } from "../../content/photos";
import { useSiteLanguage } from "../../hooks/useSite";
import { litShape, moonName } from "../../lib/moon";

export default function MoonPhoto({ phase }: { phase: number }) {
  const id = `moon-${useId().replace(/\W/g, "")}`;
  const language = useSiteLanguage();
  const photo = { href: photoUrl("lua-perto"), x: 1.9, y: 1.9, width: 40.2, height: 40.2 };
  return (
    <svg
      className="explore-moon"
      viewBox="0 0 44 44"
      role="img"
      aria-label={moonName(phase, language)}
    >
      <defs>
        <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation=".55" />
        </filter>
        <clipPath id={`${id}-disc`}>
          <circle cx="22" cy="22" r="19.8" />
        </clipPath>
        <mask id={`${id}-lit`} maskUnits="userSpaceOnUse" x="0" y="0" width="44" height="44">
          <path
            d={litShape(phase)}
            fill="#fff"
            transform="matrix(-1 0 0 1 44 0)"
            filter={`url(#${id}-blur)`}
          />
        </mask>
      </defs>
      <g clipPath={`url(#${id}-disc)`}>
        <image {...photo} opacity=".14" />
        <g mask={`url(#${id}-lit)`}>
          <image {...photo} />
        </g>
      </g>
    </svg>
  );
}
