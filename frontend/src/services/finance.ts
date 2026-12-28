// O FINANCEIRO. Só a dona recebe resposta
import { getOwn } from "./account";
import type { Finance, FinancePeriod } from "./types";

const FINANCE = "/v1/agenda/finance";
export const getFinance = (period: FinancePeriod) => getOwn<Finance>(`${FINANCE}?period=${period}`);
export const financeSheet = (period: FinancePeriod) => `${FINANCE}/sheet?period=${period}`;
