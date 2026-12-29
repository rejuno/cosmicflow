/*
 * FILME: os vídeos atrás do título.
 * - A foto do começo vem com a página. O primeiro vídeo só baixa depois que ela terminou de carregar,
 *   e cada um dos outros, quando está perto da vez dele.
 * - O celular recebe uma versão menor de cada vídeo.
 * - Para de tocar quando as nuvens cobrem a cena ou a aba fica escondida, para poupar bateria.
 * - Com "menos movimento" ou "economia de dados", fica só a foto parada.
 */
import { useEffect, useRef, useState } from "react";
import { HOME } from "../../content/texts/home";
import { useTexts } from "../../hooks/useSite";
import { prefersReducedMotion } from "../../scenes/motion";

const CLIPS = ["fogueira", "via-lactea", "amigos", "barracas", "montanha"];
const CLIP_TIME = 9000;
const AHEAD = 3500; // quanto antes da troca o próximo começa a baixar

function wantsStill(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return prefersReducedMotion() || !!connection?.saveData;
}

// Deixa o vídeo no começo para a próxima volta
function rewind(video: HTMLVideoElement) {
  video.pause();
  if (video.seekable.length && video.seekable.end(0) > 0) video.currentTime = 0;
  else video.load();
}

export default function Film() {
  const t = useTexts(HOME).stage;
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const isPaused = useRef(false);

  useEffect(() => {
    const scene = box.current?.closest(".scene");
    if (!box.current || !scene || wantsStill()) return;
    const videos = [...box.current.querySelectorAll("video")];
    let index = 0;
    let since = performance.now();
    const folder = innerWidth < 900 ? "video/mini" : "video";
    videos.forEach((video, i) => {
      video.muted = true; // sem isso o navegador não deixa tocar sozinho
      video.src = `/agency/${folder}/${CLIPS[i]}.mp4`;
    });

    const timer = setInterval(() => {
      const area = scene.getBoundingClientRect();
      const visible =
        !document.hidden &&
        document.readyState === "complete" &&
        getComputedStyle(scene).visibility === "visible" &&
        area.bottom > 0 &&
        area.top < innerHeight;
      if (!visible || isPaused.current) {
        for (const video of videos) if (!video.paused) video.pause();
        since = performance.now();
        return;
      }
      const current = videos[index];
      const next = videos[(index + 1) % videos.length];
      // O navegador pode recusar: fica a foto do primeiro vídeo
      if (current.paused) current.play().catch(() => {});

      const passed = performance.now() - since;
      const enough = Math.max(2400, Math.min(CLIP_TIME, (current.duration || 9) * 1000 - 2700));
      if (passed > enough - AHEAD && passed > 500 && next.preload !== "auto") {
        next.preload = "auto";
        next.load();
      }
      // Só troca quando o próximo já pode tocar: nunca aparece uma tela preta
      if (passed > enough && next.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
        index = (index + 1) % videos.length;
        since = performance.now();
        next.play().catch(() => {});
        setActive(index);
        setTimeout(() => {
          if (videos[index] !== current) rewind(current);
        }, 2800);
      }
    }, 250);

    return () => {
      clearInterval(timer);
      for (const video of videos) video.pause();
    };
  }, []);

  return (
    <>
      <div ref={box} className="film" aria-hidden="true">
        {CLIPS.map((name, i) => (
          <video
            key={name}
            className={i === active ? "active" : ""}
            poster={i === 0 ? `/agency/video/${name}.jpg` : undefined}
            preload="none"
            tabIndex={-1}
            muted
            playsInline
            loop
          />
        ))}
      </div>
      <button
        type="button"
        className="film__pause motion-reduce:!hidden"
        aria-pressed={paused}
        aria-label={t.pause}
        onClick={() => {
          isPaused.current = !paused;
          setPaused(!paused);
        }}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path className="i-pause" d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" />
          <path className="i-play" d="M8 5v14l11-7z" />
        </svg>
      </button>
    </>
  );
}
