import { useState } from "react";
import { useLocation } from "react-router";
import { LINKS } from "../../content/links";
import { useMe } from "../../hooks/session";
import { LogoMark } from "./Logo";
import SiteLink from "./SiteLink";

const MENU = [
  { to: LINKS.home, label: "Início" },
  { to: LINKS.tours, label: "Passeios" },
  { to: LINKS.explore, label: "Explorar o céu" },
  { to: LINKS.about, label: "Sobre" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { data: me } = useMe();
  const menu = [
    ...MENU,
    me
      ? { to: LINKS.account, label: `Olá, ${me.name.split(" ")[0]}` }
      : { to: LINKS.signIn, label: "Entrar" },
  ];
  // Ao gerar a página pronta, o endereço vem com uma barra no fim
  const pathname = useLocation().pathname.replace(/(.)\/$/, "$1");

  return (
    // A classe header--stage (transparente sobre a cena) é ligada e desligada por scenes/clouds.ts
    <header className="header" data-open={open}>
      <div className="wrap header__bar">
        <SiteLink
          to={LINKS.home}
          className="inline-flex items-center gap-2.5 whitespace-nowrap font-display text-2xl font-bold leading-none no-underline"
        >
          <LogoMark className="h-7 w-7 flex-none" />
          Trilha Celeste
        </SiteLink>
        <button
          type="button"
          className="btn btn--sm menu-button"
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen(!open)}
        >
          Menu
        </button>
        <nav className="menu" id="menu" aria-label="Principal">
          {menu.map(({ to, label }) => (
            <SiteLink
              key={to}
              to={to}
              aria-current={to === pathname ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </SiteLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
