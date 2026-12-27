// O BALCÃO: reservas, clientes, pagamento e presença. As chaves ficam dentro das da agenda:
// qualquer mudança da equipe atualiza todas
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  bookForCustomer,
  checkIn,
  getCustomer,
  getCustomers,
  getDeskBooking,
  getDeskBookings,
} from "../services/desk";
import type { BookingsFilter, CheckIn, CustomersFilter, Person } from "../services/types";
import { FRESH, keyOf, runsAgency, useOfficeAction } from "./agenda";

export function useDeskBookingsQuery(me: Person, filter: BookingsFilter, page: number) {
  return useQuery({
    queryKey: [...keyOf(me), "bookings", filter, page],
    queryFn: () => getDeskBookings(filter, page),
    enabled: runsAgency(me),
    staleTime: FRESH,
    placeholderData: keepPreviousData, // filtrar não apaga a lista
  });
}

const bookingKey = (me: Person, id: string) => [...keyOf(me), "booking", id];

export function useDeskBookingQuery(me: Person, id: string) {
  return useQuery({
    queryKey: bookingKey(me, id),
    queryFn: () => getDeskBooking(id),
    enabled: runsAgency(me) && Boolean(id),
  });
}

export function useCustomersQuery(me: Person, filter: CustomersFilter, page: number) {
  return useQuery({
    queryKey: [...keyOf(me), "customers", filter, page],
    queryFn: () => getCustomers(filter, page),
    enabled: runsAgency(me),
    staleTime: FRESH,
    placeholderData: keepPreviousData,
  });
}

export function useCustomerQuery(me: Person, id: string) {
  return useQuery({
    queryKey: [...keyOf(me), "customer", id],
    queryFn: () => getCustomer(id),
    enabled: runsAgency(me) && Boolean(id),
  });
}

export const useBookForCustomer = (me: Person) => useOfficeAction(me, bookForCustomer);

export function useCheckIn(me: Person, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: CheckIn) => checkIn(id, action),
    onSuccess: (booking) => queryClient.setQueryData(bookingKey(me, id), booking),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["nights"] }); // cancelar devolve a vaga ao site
      // Espera as telas se atualizarem: até lá, o botão não aceita outro clique
      return queryClient.invalidateQueries({ queryKey: keyOf(me) });
    },
  });
}
