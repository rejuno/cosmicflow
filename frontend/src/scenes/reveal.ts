/*
 * ENTRADA AO ROLAR: cada bloco sobe um pouco quando chega à tela, um depois do outro.
 * Só mexe no que ainda está abaixo da tela: o que a pessoa já vê nunca some.
 * Usa um atributo, e não uma classe, porque as classes são do React.
 */
import { prefersReducedMotion } from "./motion";

const DELAY = 110; // milissegundos entre um bloco e o próximo do mesmo grupo

export function startReveal(root: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {};
  const blocks = [...root.querySelectorAll<HTMLElement>("[data-reveal-group]")]
    .flatMap((group) => [...group.children] as HTMLElement[])
    .filter((block) => block.getBoundingClientRect().top > innerHeight);

  function finish(block: HTMLElement) {
    delete block.dataset.reveal;
    block.style.animationDelay = "";
  }

  const arrivals = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        const block = target as HTMLElement;
        arrivals.unobserve(block);
        const order = [...(block.parentElement?.children ?? [])].indexOf(block);
        block.style.animationDelay = `${Math.min(order, 6) * DELAY}ms`;
        block.dataset.reveal = "in";
        block.addEventListener("animationend", ({ target: ended }) => {
          if (ended === block) finish(block);
        });
      }
    },
    { threshold: 0.1 },
  );
  for (const block of blocks) {
    block.dataset.reveal = "waiting";
    arrivals.observe(block);
  }

  return () => {
    arrivals.disconnect();
    blocks.forEach(finish);
  };
}
