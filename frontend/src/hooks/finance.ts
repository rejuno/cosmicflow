import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getFinance } from "../services/finance";
import type { FinancePeriod, Person } from "../services/types";
import { FRESH, keyOf, runsAgency } from "./agenda";

// Dentro das chaves da agenda: marcar um pagamento já atualiza o financeiro
export function useFinanceQuery(me: Person, period: FinancePeriod) {
  return useQuery({
    queryKey: [...keyOf(me), "finance", period],
    queryFn: () => getFinance(period),
    enabled: runsAgency(me),
    staleTime: FRESH,
    placeholderData: keepPreviousData,
  });
}
