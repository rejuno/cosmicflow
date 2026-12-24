import { useState } from "react";
import type { ComponentProps } from "react";

const PLACEHOLDER = "/agency/no-photo.svg";

// Uma foto que não carrega vira um desenho da serra, e a página segue igual
export default function Photo({ src, ...props }: ComponentProps<"img">) {
  const [failed, setFailed] = useState<string>();
  return (
    <img
      {...props}
      src={src && src === failed ? PLACEHOLDER : src}
      onError={() => setFailed(src)}
    />
  );
}
