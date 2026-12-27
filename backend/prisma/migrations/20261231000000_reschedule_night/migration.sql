-- Cancelar ou remarcar uma noite inteira: os avisos, o registro e o link de resposta
ALTER TYPE "message_kind" ADD VALUE 'night_moved';
ALTER TYPE "message_kind" ADD VALUE 'night_cancelled';
ALTER TYPE "message_kind" ADD VALUE 'date_confirmed';
ALTER TYPE "message_kind" ADD VALUE 'reschedule_expired';
ALTER TYPE "audit_kind" ADD VALUE 'night_cancelled';
ALTER TYPE "audit_kind" ADD VALUE 'link_sent';

CREATE TYPE "night_cancel_reason" AS ENUM ('sky', 'rain', 'guide', 'road');
CREATE TYPE "link_outcome" AS ENUM ('accepted', 'chosen', 'cancelled', 'expired', 'replaced');

ALTER TABLE "nights" ADD COLUMN "cancel_reason" "night_cancel_reason";
-- Escrito à mão: noite aberta não tem motivo de cancelamento
ALTER TABLE "nights" ADD CONSTRAINT "nights_reason_only_cancelled"
    CHECK ("cancel_reason" IS NULL OR "status" = 'cancelled');

CREATE TABLE "reschedule_links" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "booking_id" UUID NOT NULL,
    "from_night_id" UUID NOT NULL,
    "to_night_id" UUID,
    "token_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "closed_at" TIMESTAMPTZ(3),
    "outcome" "link_outcome",
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "reschedule_links_pkey" PRIMARY KEY ("id"),
    -- Escrito à mão: quem fechou tem resultado, e quem está aberto não tem
    CONSTRAINT "reschedule_links_closed_complete" CHECK (("closed_at" IS NULL) = ("outcome" IS NULL))
);

CREATE UNIQUE INDEX "reschedule_links_token_hash_key" ON "reschedule_links"("token_hash");
-- Cada reserva espera uma resposta só
CREATE UNIQUE INDEX "reschedule_links_one_open" ON "reschedule_links"("booking_id") WHERE (closed_at IS NULL);
CREATE INDEX "reschedule_links_workspace_id_booking_id_idx" ON "reschedule_links"("workspace_id", "booking_id");

ALTER TABLE "reschedule_links" ADD CONSTRAINT "reschedule_links_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reschedule_links" ADD CONSTRAINT "reschedule_links_workspace_id_booking_id_fkey" FOREIGN KEY ("workspace_id", "booking_id") REFERENCES "bookings"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reschedule_links" ADD CONSTRAINT "reschedule_links_workspace_id_from_night_id_fkey" FOREIGN KEY ("workspace_id", "from_night_id") REFERENCES "nights"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;
ALTER TABLE "reschedule_links" ADD CONSTRAINT "reschedule_links_workspace_id_to_night_id_fkey" FOREIGN KEY ("workspace_id", "to_night_id") REFERENCES "nights"("workspace_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;
