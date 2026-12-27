-- Escrito à mão, em uma migração separada: o PostgreSQL não deixa usar um valor novo na
-- transação que o criou. A mensagem de horário novo também é sobre uma reserva
ALTER TABLE "messages" DROP CONSTRAINT "messages_booking_matches_kind";
ALTER TABLE "messages" ADD CONSTRAINT "messages_booking_matches_kind"
    CHECK (("kind" IN ('booking_confirmed', 'booking_cancelled', 'night_changed')) = ("booking_id" IS NOT NULL));
