-- CreateEnum
CREATE TYPE "message_kind" AS ENUM ('booking_confirmed', 'booking_cancelled');

-- CreateEnum
CREATE TYPE "message_status" AS ENUM ('pending', 'sent', 'simulated', 'skipped', 'failed');

-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "kind" "message_kind" NOT NULL,
    "user_id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "status" "message_status" NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "next_attempt_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(3),
    "workspace_id" UUID NOT NULL DEFAULT '00000000-0000-4000-8000-000000000001'::uuid,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "messages_waiting" ON "messages"("next_attempt_at") WHERE (status = 'pending'::message_status);

-- CreateIndex
CREATE INDEX "messages_workspace_id_user_id_idx" ON "messages"("workspace_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "messages_booking_id_kind_key" ON "messages"("booking_id", "kind");

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_workspace_id_user_id_fkey" FOREIGN KEY ("workspace_id", "user_id") REFERENCES "users"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_workspace_id_booking_id_fkey" FOREIGN KEY ("workspace_id", "booking_id") REFERENCES "bookings"("workspace_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Escrito à mão: só a que espera não tem data de fim, e as tentativas nunca são negativas
ALTER TABLE "messages" ADD CONSTRAINT "messages_finished_has_date"
    CHECK (("status" = 'pending') = ("finished_at" IS NULL));
ALTER TABLE "messages" ADD CONSTRAINT "messages_attempts_not_negative" CHECK ("attempts" >= 0);
