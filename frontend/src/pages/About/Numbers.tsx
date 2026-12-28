// OS NÚMEROS: as noites e as pessoas vêm da agenda de verdade. Sem o servidor, ficam só os fixos
import { useEffect, useRef, useState } from "react";
import { placesIn } from "../../content/places";
import { ABOUT } from "../../content/texts/about";
import { useNextNightsQuery } from "../../hooks/queries";
import { useSiteLanguage } from "../../hooks/useSite";
import { everyFrame, prefersReducedMotion } from "../../scenes/motion";

const TELESCOPE_INCHES = 10;
const COUNT_FOR = 1200; // milissegundos

// Conta de zero até o valor quando aparece na tela
function CountUp({ value }: { value: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let stop = () => {};
    const arrival = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        arrival.disconnect();
        const start = performance.now();
        stop = everyFrame((now) => {
          const k = Math.min(1, Math.max(0, (now - start) / COUNT_FOR));
          setShown(Math.round(value * (1 - (1 - k) ** 4)));
          if (k === 1) stop();
        });
      },
      { threshold: 0.3 },
    );
    arrival.observe(box.current!);
    return () => {
      arrival.disconnect();
      stop();
    };
  }, [value]);

  return (
    <>
      <span ref={box} aria-hidden="true">
        {shown}
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}

export default function Numbers() {
  const language = useSiteLanguage();
  const t = ABOUT[language].numbers;
  const { data: nights } = useNextNightsQuery();
  const people = nights?.reduce((sum, night) => sum + night.seats - night.freeSeats, 0);
  const numbers = [
    { value: nights?.length, label: t.nights },
    { value: people, label: t.people },
    { value: placesIn(language).length, label: t.places },
    { value: TELESCOPE_INCHES, label: t.inches },
  ].filter(({ value }) => value); // zero não conta história nenhuma

  return (
    <dl className="about-numbers">
      {numbers.map(({ value, label }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <CountUp key={value} value={value!} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
