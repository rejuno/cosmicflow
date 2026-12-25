// Contas usadas por todas as cenas

export const clamp = (x: number) => Math.max(0, Math.min(1, x));

// Vai de 0 a 1 entre a e b, começando e terminando devagar
export function smooth(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

// Quem pediu menos movimento no sistema recebe a página parada
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Repete a função a cada quadro da tela, até alguém chamar o que ela devolve
export function everyFrame(draw: (now: number) => void): () => void {
  let frame = requestAnimationFrame(function step(now) {
    frame = requestAnimationFrame(step);
    draw(now);
  });
  return () => cancelAnimationFrame(frame);
}
