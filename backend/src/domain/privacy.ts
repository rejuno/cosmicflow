/*
 * PRIVACIDADE (decisão 0025): por quanto tempo cada dado fica e como é uma conta apagada.
 * Regra pura. A página de privacidade do site conta estes mesmos prazos: mudou aqui, mude lá.
 */

// Em dias
export const KEEP = {
  // Os nomes de quem foi, o recado para o guia e o motivo de uma troca podem falar de saúde
  tripDetails: 180,
  messages: 365,
};

// Uma reserva nestas situações ainda depende da pessoa. tripDate: a data da noite, AAAA-MM-DD
export function stillAhead(booking: { status: string; tripDate: string }, today: string): boolean {
  if (booking.status === "cancelled") return false;
  // Quem ainda escolhe a data está preso a uma noite cancelada, que pode já ter passado.
  // No dia do passeio, o guia ainda precisa saber quem chega
  return booking.status === "choose_date" || booking.tripDate >= today;
}

// O que sobra no lugar da pessoa. O banco confere cada campo (users_erased_is_empty)
export const erasedPerson = (id: string) => ({
  name: "Conta apagada",
  email: `apagada-${id}@conta.invalid`, // .invalid nunca é um endereço de verdade
  phone: null,
  birthDate: null,
  city: null,
  emergencyContactName: null,
  emergencyContactPhone: null,
  image: null,
  notifyByEmail: false,
  notifyByWhatsapp: false,
  emailVerified: false,
  active: false,
});
