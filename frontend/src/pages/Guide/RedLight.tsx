// A LUZ VERMELHA: os olhos levam uns 20 minutos para se acostumar ao escuro, e o vermelho não atrapalha
import { useRedLight } from "../../hooks/redLight";

export default function RedLight() {
  const { on, toggle } = useRedLight();
  return (
    <button type="button" className="btn red-light" aria-pressed={on} onClick={toggle}>
      <i aria-hidden="true" />
      Luz vermelha
    </button>
  );
}
