-- Escrito à mão, em uma migração separada: o PostgreSQL não deixa usar um valor novo na
-- transação que o criou. Cada mensagem diz sobre o quê ela é, e só sobre uma coisa
ALTER TABLE "messages" DROP CONSTRAINT "messages_booking_matches_kind";
ALTER TABLE "messages" ADD CONSTRAINT "messages_booking_matches_kind"
    CHECK (("kind" IN ('password_reset', 'password_changed', 'email_confirmation', 'team_invite', 'sky_alert', 'sky_improved')) = ("booking_id" IS NULL));
ALTER TABLE "messages" ADD CONSTRAINT "messages_alert_matches_kind"
    CHECK (("kind" = 'sky_alert') = ("alert_id" IS NOT NULL));
ALTER TABLE "messages" ADD CONSTRAINT "messages_watch_matches_kind"
    CHECK (("kind" = 'sky_improved') = ("watch_id" IS NOT NULL));
