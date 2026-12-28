import { litShape } from "../../lib/moon";

// A parte clara muda com a fase. Espelhada: no hemisfério sul, a Lua crescente acende do lado esquerdo
export default function Moon({ phase, size = 22 }: { phase: number; size?: number }) {
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} className="flex-none" aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="#2a2150" />
      <path d={litShape(phase)} fill="var(--star)" transform="matrix(-1 0 0 1 44 0)" />
    </svg>
  );
}
