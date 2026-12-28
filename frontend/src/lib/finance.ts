// AS CONTAS DO DESENHO DO GRÁFICO. O dinheiro vem somado do servidor; aqui só se mede a altura
import type { Money } from "../services/types";

export const totalOf = ({ receivedCents, toCheckCents, forecastCents }: Money) =>
  receivedCents + toCheckCents + forecastCents;

// O topo do gráfico: o primeiro valor redondo que cabe tudo, para a régua ter números fáceis
export function roundTop(cents: number): number {
  const reais = Math.max(cents / 100, 100);
  const size = 10 ** Math.floor(Math.log10(reais));
  const step = [1, 2, 4, 6, 8, 10].find((times) => times * size >= reais) ?? 10;
  return step * size * 100;
}

// "R$ 2 mil" cabe ao lado do gráfico; "R$ 2.000,00", não
export const shortPrice = (cents: number) => {
  const reais = cents / 100;
  return reais < 1000
    ? `R$ ${reais.toLocaleString("pt-BR")}`
    : `R$ ${(reais / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
};

export const SERIES = [
  { key: "receivedCents", name: "Recebido", className: "is-received" },
  { key: "toCheckCents", name: "A conferir", className: "is-to-check" },
  { key: "forecastCents", name: "Previsto", className: "is-forecast" },
] as const;

const GAP = 2; // o fundo aparece entre duas cores vizinhas

// Os pedaços de uma barra, empilhados na ordem de SERIES. Cada um diz onde começa e quanto mede
export function stack(money: Money, top: number, length: number) {
  let start = 0;
  const pieces = [];
  for (const { key, className } of SERIES) {
    if (money[key] === 0) continue;
    const full = (money[key] / top) * length;
    pieces.push({ key, className, start, size: Math.max(full - GAP, 1) });
    start += full;
  }
  return pieces;
}
