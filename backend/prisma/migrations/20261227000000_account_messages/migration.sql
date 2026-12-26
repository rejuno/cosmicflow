-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "message_kind" ADD VALUE 'password_reset';
ALTER TYPE "message_kind" ADD VALUE 'password_changed';
ALTER TYPE "message_kind" ADD VALUE 'email_confirmation';

-- AlterTable
ALTER TABLE "messages" ALTER COLUMN "booking_id" DROP NOT NULL;


-- Escrito à mão: mensagem de reserva tem reserva, e as da conta não têm.
-- Cita só os tipos antigos: o PostgreSQL não deixa usar um valor novo na transação que o criou
ALTER TABLE "messages" ADD CONSTRAINT "messages_booking_matches_kind"
    CHECK (("kind" IN ('booking_confirmed', 'booking_cancelled')) = ("booking_id" IS NOT NULL));
