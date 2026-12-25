/*
 * QR CODE, desenhado aqui mesmo no navegador: o que vai dentro dele não passa por outro site.
 * Fundo claro e quadrados escuros, sempre: vários leitores não entendem o contrário.
 */
import { useMemo } from "react";
import { encode } from "uqr";

export default function QrCode({ text, label }: { text: string; label: string }) {
  const { size, path } = useMemo(() => {
    const { size, data } = encode(text, { border: 4 });
    const path = data
      .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
      .join("");
    return { size, path };
  }, [text]);

  return (
    <svg className="qr-code" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#1b0f30" shapeRendering="crispEdges" />
    </svg>
  );
}
