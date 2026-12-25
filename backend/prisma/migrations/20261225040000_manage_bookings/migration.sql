-- CreateEnum
CREATE TYPE "cancel_reason" AS ENUM ('customer', 'sky');

-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "cancel_reason" "cancel_reason",
ADD COLUMN     "cancelled_at" TIMESTAMPTZ(3),
ADD COLUMN     "guide_note" TEXT;

-- CreateTable
CREATE TABLE "travelers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "booking_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "travelers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "travelers_workspace_id_idx" ON "travelers"("workspace_id");

-- CreateIndex
CREATE UNIQUE INDEX "travelers_booking_id_position_key" ON "travelers"("booking_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_workspace_id_id_key" ON "bookings"("workspace_id", "id");

-- AddForeignKey
ALTER TABLE "travelers" ADD CONSTRAINT "travelers_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "travelers" ADD CONSTRAINT "travelers_workspace_id_booking_id_fkey" FOREIGN KEY ("workspace_id", "booking_id") REFERENCES "bookings"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Escrito à mão: cancelada tem data, e as outras não. O motivo só existe com a data
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_cancelled_has_date"
    CHECK (("status" = 'cancelled') = ("cancelled_at" IS NOT NULL));
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_reason_only_when_cancelled"
    CHECK ("cancel_reason" IS NULL OR "cancelled_at" IS NOT NULL);
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_guide_note_length"
    CHECK (char_length("guide_note") BETWEEN 1 AND 300);
-- No máximo 8 pessoas por reserva, da posição 0 à 7
ALTER TABLE "travelers" ADD CONSTRAINT "travelers_position_range" CHECK ("position" BETWEEN 0 AND 7);
