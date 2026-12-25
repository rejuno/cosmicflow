import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../services/api";
import { createBooking, getBooking, getBookings } from "../services/bookings";
import type { Person } from "../services/types";

// O id de quem entrou faz parte da chave: trocar de conta nunca mostra a reserva de outra
const keyOf = (me?: Person | null) => ["bookings", me?.id];

// Só clientes têm reservas: para a equipe, o servidor responderia 403
export function useBookingsQuery(me?: Person | null) {
  return useQuery({
    queryKey: keyOf(me),
    queryFn: getBookings,
    enabled: me?.role === "customer",
  });
}

export function useBookingQuery(me: Person | null | undefined, id: string) {
  return useQuery({
    queryKey: [...keyOf(me), id],
    queryFn: () => getBooking(id),
    enabled: Boolean(me && id),
  });
}

export function useBook(me?: Person | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBooking,
    onSuccess: (booking) => {
      queryClient.setQueryData([...keyOf(me), booking.id], booking);
    },
    // O login venceu no meio: a página pergunta de novo quem é e oferece entrar
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        queryClient.invalidateQueries({ queryKey: ["me"] });
      }
    },
    // Deu certo, lotou ou a pessoa já tinha reservado: a tela estava desatualizada
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: keyOf(me), exact: true });
      queryClient.invalidateQueries({ queryKey: ["nights"] });
    },
  });
}
