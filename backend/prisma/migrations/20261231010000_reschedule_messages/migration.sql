-- Escrito à mão, em uma migração separada: o PostgreSQL não deixa usar um valor novo na
-- transação que o criou. Agora a regra cita os tipos da conta, que não têm reserva: uma mensagem
-- de reserva nova não precisa mais entrar aqui
ALTER TABLE "messages" DROP CONSTRAINT "messages_booking_matches_kind";
ALTER TABLE "messages" ADD CONSTRAINT "messages_booking_matches_kind"
    CHECK (("kind" IN ('password_reset', 'password_changed', 'email_confirmation', 'team_invite')) = ("booking_id" IS NULL));
