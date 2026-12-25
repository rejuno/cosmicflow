import { useEffect, useState } from "react";

const SLOW_MS = 5000;

function SlowNotice() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, []);
  return slow && "O servidor estava descansando. Pode levar até 1 minuto.";
}

// O botão que envia. Enquanto espera, não aceita outro clique; se demorar, explica por quê
export default function SubmitButton({
  pending,
  label,
  waiting,
}: {
  pending: boolean;
  label: string;
  waiting: string;
}) {
  return (
    <>
      <button className="btn btn--primary" type="submit" disabled={pending}>
        {pending ? waiting : label}
      </button>
      <p className="form__slow" role="status">
        {pending && <SlowNotice />}
      </p>
    </>
  );
}
