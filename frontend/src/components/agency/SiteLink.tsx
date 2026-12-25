import { Link } from "react-router";
import type { ComponentProps } from "react";

// Página deste site: troca sem recarregar. Endereço de fora: link comum
export default function SiteLink({
  to,
  ...props
}: { to: string } & Omit<ComponentProps<"a">, "href">) {
  return to.startsWith("http") ? <a href={to} {...props} /> : <Link to={to} {...props} />;
}
