import { readChoice } from "../lib/bookingChoice";
import { useUrlParams } from "./useUrlParams";

export function useBookingChoice() {
  const params = useUrlParams();
  return params && readChoice(params);
}
