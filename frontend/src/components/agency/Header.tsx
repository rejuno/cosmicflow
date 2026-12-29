import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { COMMON } from "../../content/texts/common";
import { useMe } from "../../hooks/session";
import { useLinks, useTexts } from "../../hooks/useSite";
import LanguageSwitch from "./LanguageSwitch";
import { LogoMark } from "./Logo";
import SiteLink from "./SiteLink";

export default function Header() {
  const [open, setOpen] = useState(false);
  const { data: me } = useMe();
  const links = useLinks();
  const t = useTexts(COMMON).header;
  const menu = [
    { to: links.home, label: t.home },
    { to: links.tours, label: t.tours },
    { to: links.explore, label: t.explore },
    { to: links.about, label: t.about },
    me
      ? { to: links.account, label: t.hello(me.name.split(" ")[0]) }
      : { to: links.signIn, label: t.signIn },
  ];
  // Ao gerar a página pronta, o endereço vem com uma barra no fim
  const pathname = useLocation().pathname.replace(/(.)\/$/, "$1");

  // Quem usa letra grande no celular tem um topo mais alto: o resto da página precisa saber disso
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = header.current;
    if (!el || open || typeof ResizeObserver === "undefined") return;
    const watcher = new ResizeObserver(() =>
      el.closest<HTMLElement>(".trilha")?.style.setProperty("--header", `${el.offsetHeight}px`),
    );
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [open]);

  return (
    // A classe header--stage (transparente sobre a cena) é ligada e desligada por scenes/clouds.ts
    <header ref={header} className="header" data-open={open}>
      <div className="wrap header__bar">
        <SiteLink to={links.home} className="logo">
          <LogoMark />
          Trilha Celeste
        </SiteLink>
        <button
          type="button"
          className="btn btn--sm menu-button"
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen(!open)}
        >
          {t.menu}
        </button>
        <nav className="menu" id="menu" aria-label={t.label}>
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
        <LanguageSwitch />
      </div>
    </header>
  );
}
