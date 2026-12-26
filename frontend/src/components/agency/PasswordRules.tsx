import { PASSWORD_RULES } from "../../lib/signUp";
import { CheckIcon } from "./icons";

// O que a senha precisa ter, marcado enquanto a pessoa digita
export default function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="password-rules" id="password-rules">
      {PASSWORD_RULES.map(({ text, ok }) => (
        <li key={text} className={ok(password) ? "password-rules__ok" : undefined}>
          <CheckIcon />
          {text}
          {ok(password) && <span className="sr-only">: certo</span>}
        </li>
      ))}
    </ul>
  );
}
