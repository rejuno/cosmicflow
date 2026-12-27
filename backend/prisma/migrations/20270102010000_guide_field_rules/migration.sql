-- Escrito à mão, em uma migração separada: o PostgreSQL não deixa usar um valor novo na
-- transação que o criou
ALTER TABLE "messages" DROP CONSTRAINT "messages_booking_matches_kind";
ALTER TABLE "messages" ADD CONSTRAINT "messages_booking_matches_kind"
    CHECK (("kind" IN ('password_reset', 'password_changed', 'email_confirmation', 'team_invite', 'sky_alert', 'sky_improved', 'swap_requested', 'swap_accepted', 'swap_refused', 'night_assigned', 'night_updated')) = ("booking_id" IS NULL));
ALTER TABLE "messages" ADD CONSTRAINT "messages_swap_matches_kind"
    CHECK (("kind" IN ('swap_requested', 'swap_accepted', 'swap_refused')) = ("swap_id" IS NOT NULL));
ALTER TABLE "messages" ADD CONSTRAINT "messages_night_matches_kind"
    CHECK (("kind" IN ('night_assigned', 'night_updated')) = ("night_id" IS NOT NULL));

ALTER TABLE "swap_requests" ADD CONSTRAINT "swap_requests_closed_complete"
    CHECK (("closed_at" IS NULL) = ("outcome" IS NULL));
ALTER TABLE "swap_requests" ADD CONSTRAINT "swap_requests_reason_size"
    CHECK (char_length("reason") BETWEEN 5 AND 300);
ALTER TABLE "night_reports" ADD CONSTRAINT "night_reports_text_size"
    CHECK (char_length("seen") BETWEEN 5 AND 500 AND char_length("issue") BETWEEN 1 AND 500);
