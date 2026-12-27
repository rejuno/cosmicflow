import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../services/api";
import {
  cancelBooking,
  createBooking,
  getBooking,
  getBookings,
  saveTravelers,
} from "../services/bookings";
import { messagesKey } from "./messages";
import type { Booking, BookingDetail, Person, TravelersData } from "../services/types";

// O id de quem entrou faz parte da chave: trocar de conta nunca mostra a reserva de outra
export const bookingsKey = (me?: Person | null) => ["bookings", me?.id];

// Só clientes têm reservas: para a equipe, o servidor responderia 403
export function useBookingsQuery(me?: Person | null) {
  return useQuery({
    queryKey: bookingsKey(me),
    queryFn: getBookings,
    enabled: me?.role === "customer",
  });
}

export function useBookingQuery(me: Person | null | undefined, id: string) {
  return useQuery({
    queryKey: [...bookingsKey(me), id],
    queryFn: () => getBooking(id),
    enabled: me?.role === "customer" && Boolean(id),
  });
}

// Reservar, cancelar e dizer quem vai: o que muda na tela depois de cada um
function useBookingAction<T, R extends Booking>(
  me: Person | null | undefined,
  action: (data: T) => Promise<R>,
  remember: (queryClient: ReturnType<typeof useQueryClient>, booking: R) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: (booking) => remember(queryClient, booking),
    onError: (error) => {
      // O login venceu no meio: a página pergunta de novo quem é e oferece entrar
      if (error instanceof ApiError && error.status === 401) {
        queryClient.invalidateQueries({ queryKey: ["me"] });
      }
      // A tela estava desatualizada: busca as reservas de novo, inclusive a que está aberta
      if (error instanceof ApiError && error.status === 409) {
        queryClient.invalidateQueries({ queryKey: bookingsKey(me) });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: bookingsKey(me), exact: true });
      queryClient.invalidateQueries({ queryKey: ["nights"] });
      queryClient.invalidateQueries({ queryKey: messagesKey(me) });
    },
  });
}

export function useBook(me?: Person | null) {
  // Entra na lista na hora: o comprovante abre sem esperar outra busca
  return useBookingAction(me, createBooking, (queryClient, booking) =>
    queryClient.setQueryData<Booking[]>(bookingsKey(me), (list) => [
      booking,
      ...(list ?? []).filter(({ id }) => id !== booking.id),
    ]),
  );
}

const keepDetail =
  (me: Person) => (queryClient: ReturnType<typeof useQueryClient>, booking: BookingDetail) =>
    queryClient.setQueryData([...bookingsKey(me), booking.id], booking);

export const useCancelBooking = (me: Person) => useBookingAction(me, cancelBooking, keepDetail(me));

export const useSaveTravelers = (me: Person, id: string) =>
  useBookingAction(me, (data: TravelersData) => saveTravelers(id, data), keepDetail(me));
