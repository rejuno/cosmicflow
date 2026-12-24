/*
 * TELESCÓPIO: sai da serra ("Acima das nuvens"), vira 3D e fica parado ao lado dos passeios.
 * Uma tela transparente fica por cima da página. O número p (0 a 1) diz o ponto da passagem:
 * 0 = silhueta pequena na serra, 1 = telescópio grande e iluminado ao lado da lista.
 * Só redesenha quando algo muda: parado, não gasta placa de vídeo.
 */
import * as T from "three";
import { clamp, everyFrame, prefersReducedMotion, smooth } from "./motion";
import { buildTelescope, studioLight } from "./telescopeModel";

const FIELD_OF_VIEW = 24;
const MODEL_HEIGHT = 4.75; // nas unidades do modelo

function createEngine(root: HTMLElement) {
  T.ColorManagement.enabled = false; // as cores já estão como no CSS
  const canvas = document.createElement("canvas");
  canvas.className = "telescope";
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FIELD_OF_VIEW, 1, 10, 20000);
  scene.environment = studioLight(renderer);
  const front = new T.DirectionalLight("#ffd2c8", 1);
  const back = new T.DirectionalLight("#7f6cff", 1);
  front.position.set(-3, 5, 6);
  back.position.set(5, 2, -5);
  const { model, beamLight, floor } = buildTelescope();
  scene.add(front, back, model);
  root.append(canvas);

  let width = 0;
  let height = 0;
  function measure() {
    if (width === innerWidth && height === innerHeight) return;
    width = innerWidth;
    height = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Nesta distância, 1 unidade da cena vale 1 pixel da tela
    camera.position.set(0, 0, height / 2 / Math.tan((FIELD_OF_VIEW * Math.PI) / 360));
    camera.updateProjectionMatrix();
  }

  return {
    canvas,
    // x, y: onde o tripé pisa, em pixels. size: altura em pixels. light: 0 a 1. turn: em radianos
    draw(x: number, y: number, size: number, light: number, turn: number) {
      measure();
      model.position.set(x - width / 2, height / 2 - y, 0);
      model.scale.setScalar(size / MODEL_HEIGHT);
      model.rotation.set(0.1 * light, turn, 0);
      scene.environmentIntensity = 0.75 * light;
      front.intensity = 1.5 * light;
      back.intensity = 1.6 * light;
      beamLight.uniforms.uF.value = floor.uniforms.uF.value = smooth(0.6, 1, light);
      renderer.render(scene, camera);
    },
    stop() {
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

export function startTelescope(root: HTMLElement): () => void {
  const showcase = root.querySelector<HTMLElement>(".showcase");
  const spot = root.querySelector<HTMLElement>(".showcase__stage");
  if (!showcase || !spot) return () => {};

  const engine = createEngine(root);
  const outline = root.querySelector<SVGGElement>("[data-telescope-outline]");
  const calm = prefersReducedMotion();
  let p: number | null = null;
  let before = performance.now();
  let last = "";

  const stopFrames = everyFrame((now) => {
    const screen = innerHeight;
    const area = showcase.getBoundingClientRect();
    const place = spot.getBoundingClientRect();
    const elapsed = Math.min(0.05, (now - before) / 1000);
    before = now;

    const target = calm ? Number(area.top < screen) : clamp(1 - area.top / (screen * 1.25));
    if (p === null || calm) p = target;
    p += (target - p) * (1 - Math.pow(0.0008, elapsed));
    if (Math.abs(target - p) < 0.0008) p = target;
    const visible = p > 0.004 && place.bottom > 0;
    engine.canvas.style.visibility = visible ? "visible" : "hidden";
    if (outline) outline.style.opacity = p > 0.004 ? "0" : "1";
    if (!visible) return;

    const travel = calm ? 1 : smooth(0, 1, p);
    const narrow = innerWidth < 900;
    const pinned = parseFloat(getComputedStyle(spot).top) || 0;
    // Chegada: o lugar reservado ao lado da lista. Partida: a silhueta na serra
    const size1 = narrow ? place.height * 0.86 : Math.min(screen * 0.66, place.width * 0.98);
    const x1 = place.left + place.width * (narrow ? 0.5 : 0.48);
    const top = calm ? place.top : Math.min(place.top, pinned);
    const y1 = top + place.height * (narrow ? 0.97 : 0.88);
    const from = outline?.getBoundingClientRect();
    const x0 = from?.width ? from.left + from.width / 2 : innerWidth / 2;
    const y0 = from?.width ? from.bottom : screen * 0.8;
    const size0 = from?.height ? from.height * 1.35 : 50;

    const x = x0 + (x1 - x0) * travel;
    const y = y0 + (y1 - y0) * travel;
    const size = size0 * Math.pow(size1 / size0, travel);
    const light = smooth(0.1, 0.75, p);
    const key = [x.toFixed(1), y.toFixed(1), size.toFixed(1), light.toFixed(3), innerWidth, screen];
    if (key.join() === last) return;
    last = key.join();
    engine.draw(x, y, size, light, -(Math.PI * 2 + 0.5) * travel);
  });

  return () => {
    stopFrames();
    engine.stop();
  };
}
