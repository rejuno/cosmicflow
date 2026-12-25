// A parte clara muda com a fase. Espelhada: no hemisfério sul, a Lua crescente acende do lado esquerdo
export default function Moon({ phase, size = 22 }: { phase: number; size?: number }) {
  const bulge = Math.cos(2 * Math.PI * phase);
  const [outer, thin] = phase < 0.5 ? [1, bulge > 0 ? 0 : 1] : [0, bulge > 0 ? 1 : 0];
  const lit = `M22 2 A20 20 0 0 ${outer} 22 42 A${Math.abs(bulge) * 20} 20 0 0 ${thin} 22 2Z`;
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} className="flex-none" aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="#2a2150" />
      <path d={lit} fill="var(--star)" transform="matrix(-1 0 0 1 44 0)" />
    </svg>
  );
}
