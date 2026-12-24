// O símbolo da agência: a trilha pontilhada que sobe a serra até uma estrela
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M6 52 Q32 40 58 52"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity=".55"
      />
      <path
        d="M14 56 C22 46 28 42 32 34 S40 20 45 16"
        fill="none"
        stroke="var(--pink)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray="0.1 6.2"
      />
      <path
        d="M48 4 L50.2 10.8 L57 13 L50.2 15.2 L48 22 L45.8 15.2 L39 13 L45.8 10.8Z"
        fill="currentColor"
      />
    </svg>
  );
}
