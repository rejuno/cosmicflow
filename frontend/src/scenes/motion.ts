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

/*
 * Espera a pessoa mexer na página (rolar, tocar, usar o mouse ou o teclado) para ligar um enfeite.
 * Preparar uma cena 3D ocupa o processador: assim, quem acabou de chegar já lê e clica sem travar.
 */
export function onFirstMove(start: () => void): () => void {
  const wait = new AbortController();
  function go() {
    if (wait.signal.aborted) return;
    wait.abort();
    start();
  }
  for (const name of ["scroll", "pointermove", "pointerdown", "touchstart", "keydown"]) {
    addEventListener(name, go, { passive: true, signal: wait.signal });
  }
  // Voltou para o meio da página: os enfeites já fazem falta
  if (scrollY > 0) go();
  return () => wait.abort();
}

// Repete a função a cada quadro da tela, até alguém chamar o que ela devolve
export function everyFrame(draw: (now: number) => void): () => void {
  let frame = requestAnimationFrame(function step(now) {
    frame = requestAnimationFrame(step);
    draw(now);
  });
  return () => cancelAnimationFrame(frame);
}
